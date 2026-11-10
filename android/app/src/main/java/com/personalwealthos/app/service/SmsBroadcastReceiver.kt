package com.personalwealthos.app.service

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.provider.Telephony
import androidx.work.Constraints
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.WorkManager
import com.personalwealthos.app.data.local.AppDatabase
import com.personalwealthos.app.data.local.TransactionEntity
import com.personalwealthos.app.parser.TransactionParserEngine
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch

class SmsBroadcastReceiver : BroadcastReceiver() {

    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action != Telephony.Sms.Intents.SMS_RECEIVED_ACTION) return

        val messages = Telephony.Sms.Intents.getMessagesFromIntent(intent)
        if (messages.isNullOrEmpty()) return

        val pendingResult = goAsync()
        val appContext = context.applicationContext
        val database = AppDatabase.getInstance(appContext)
        val prefs = appContext.getSharedPreferences("wealth_os_prefs", Context.MODE_PRIVATE)
        val syncStartEpoch = SmsInboxScanner.getOrInitSyncStartEpoch(prefs)

        CoroutineScope(Dispatchers.IO).launch {
            try {
                var insertedAny = false
                for (sms in messages) {
                    val sender = sms.displayOriginatingAddress ?: ""
                    val body = sms.displayMessageBody ?: ""
                    val timestamp = sms.timestampMillis

                    if (timestamp < syncStartEpoch) continue

                    val parsed = TransactionParserEngine.parseSms(sender, body, timestamp) ?: continue

                    val exists = database.transactionDao().existsByHash(parsed.deduplicationHash)
                    if (!exists) {
                        val entity = TransactionEntity(
                            bankName = parsed.bankName,
                            accountLastFour = parsed.accountLastFour,
                            amountPaise = parsed.amountPaise,
                            direction = parsed.direction.name,
                            transactionDate = parsed.transactionDate,
                            description = parsed.description,
                            merchant = parsed.merchant,
                            referenceNumber = parsed.referenceNumber,
                            sourceType = parsed.sourceType.name,
                            deduplicationHash = parsed.deduplicationHash,
                            rawSnippet = parsed.rawSnippet
                        )
                        database.transactionDao().insertTransaction(entity)
                        insertedAny = true
                    }
                }

                if (insertedAny) {
                    enqueueSyncWork(appContext)
                }
            } finally {
                pendingResult.finish()
            }
        }
    }

    private fun enqueueSyncWork(context: Context) {
        val constraints = Constraints.Builder()
            .setRequiredNetworkType(NetworkType.CONNECTED)
            .build()

        val syncRequest = OneTimeWorkRequestBuilder<TransactionSyncWorker>()
            .setConstraints(constraints)
            .build()

        WorkManager.getInstance(context).enqueue(syncRequest)
    }
}
