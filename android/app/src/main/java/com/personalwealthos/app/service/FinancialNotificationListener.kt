package com.personalwealthos.app.service

import android.app.Notification
import android.content.Context
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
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

class FinancialNotificationListener : NotificationListenerService() {

    private val supportedPackages = setOf(
        TransactionParserEngine.PKG_GPAY,
        TransactionParserEngine.PKG_PHONEPE,
        TransactionParserEngine.PKG_PAYTM,
        TransactionParserEngine.PKG_BHIM,
        TransactionParserEngine.PKG_CRED
    )

    override fun onNotificationPosted(sbn: StatusBarNotification?) {
        super.onNotificationPosted(sbn)
        if (sbn == null) return

        // Ignore Android group summary notifications so repeated events aren't duplicated
        if ((sbn.notification.flags and Notification.FLAG_GROUP_SUMMARY) != 0) return

        val packageName = sbn.packageName
        if (!supportedPackages.contains(packageName)) return

        val extras = sbn.notification.extras ?: return
        val title = extras.getCharSequence(Notification.EXTRA_TITLE)?.toString() ?: ""
        val text = extras.getCharSequence(Notification.EXTRA_TEXT)?.toString() ?: ""
        val timestamp = sbn.postTime

        // Respect Fresh Start cutoff timestamp
        val prefs = applicationContext.getSharedPreferences("wealth_os_prefs", Context.MODE_PRIVATE)
        val syncStartEpoch = SmsInboxScanner.getOrInitSyncStartEpoch(prefs)
        if (timestamp < syncStartEpoch) return

        val parsed = TransactionParserEngine.parseNotification(packageName, title, text, timestamp) ?: return

        val database = AppDatabase.getInstance(applicationContext)

        CoroutineScope(Dispatchers.IO).launch {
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

                val constraints = Constraints.Builder()
                    .setRequiredNetworkType(NetworkType.CONNECTED)
                    .build()

                val syncRequest = OneTimeWorkRequestBuilder<TransactionSyncWorker>()
                    .setConstraints(constraints)
                    .build()

                WorkManager.getInstance(applicationContext).enqueue(syncRequest)
            }
        }
    }
}
