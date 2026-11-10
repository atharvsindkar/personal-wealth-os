package com.personalwealthos.app.service

import android.Manifest
import android.content.Context
import android.content.SharedPreferences
import android.content.pm.PackageManager
import android.provider.Telephony
import androidx.core.content.ContextCompat
import com.personalwealthos.app.data.local.AppDatabase
import com.personalwealthos.app.data.local.TransactionEntity
import com.personalwealthos.app.parser.TransactionParserEngine
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

object SmsInboxScanner {

    const val PREF_SYNC_START_EPOCH = "sync_start_epoch"

    /**
     * Ensures sync_start_epoch exists. On first install or after a reset, defaults to "now"
     * so historical SMS before your opening balance are NOT imported automatically.
     */
    fun getOrInitSyncStartEpoch(prefs: SharedPreferences): Long {
        val existing = prefs.getLong(PREF_SYNC_START_EPOCH, 0L)
        if (existing > 0L) return existing
        val now = System.currentTimeMillis()
        prefs.edit().putLong(PREF_SYNC_START_EPOCH, now).apply()
        return now
    }

    /**
     * Resets the Fresh Start anchor to right now and clears local cached queue rows.
     */
    suspend fun resetFreshStartPoint(context: Context): Long = withContext(Dispatchers.IO) {
        val prefs = context.getSharedPreferences("wealth_os_prefs", Context.MODE_PRIVATE)
        val now = System.currentTimeMillis()
        prefs.edit()
            .putLong(PREF_SYNC_START_EPOCH, now)
            .putString("last_sync_status", "Fresh start set — tracking new transactions from now")
            .apply()
        AppDatabase.getInstance(context).transactionDao().deleteAll()
        return@withContext now
    }

    /**
     * Scans the device SMS inbox strictly from [sync_start_epoch] forward (or a specific custom epoch),
     * parses financial bank alerts locally, and stages unseen transactions into Room.
     */
    suspend fun scanRecentSms(context: Context, customStartEpoch: Long? = null): Int = withContext(Dispatchers.IO) {
        val hasReadSms = ContextCompat.checkSelfPermission(
            context,
            Manifest.permission.READ_SMS
        ) == PackageManager.PERMISSION_GRANTED

        if (!hasReadSms) return@withContext 0

        val prefs = context.getSharedPreferences("wealth_os_prefs", Context.MODE_PRIVATE)
        val cutoffMillis = customStartEpoch ?: getOrInitSyncStartEpoch(prefs)
        val database = AppDatabase.getInstance(context)
        var newlyInserted = 0

        try {
            val projection = arrayOf(
                Telephony.Sms.ADDRESS,
                Telephony.Sms.BODY,
                Telephony.Sms.DATE
            )
            val selection = "${Telephony.Sms.DATE} >= ?"
            val selectionArgs = arrayOf(cutoffMillis.toString())
            val sortOrder = "${Telephony.Sms.DATE} DESC"

            context.contentResolver.query(
                Telephony.Sms.Inbox.CONTENT_URI,
                projection,
                selection,
                selectionArgs,
                sortOrder
            )?.use { cursor ->
                val addrIdx = cursor.getColumnIndex(Telephony.Sms.ADDRESS)
                val bodyIdx = cursor.getColumnIndex(Telephony.Sms.BODY)
                val dateIdx = cursor.getColumnIndex(Telephony.Sms.DATE)

                var inspected = 0
                while (cursor.moveToNext() && inspected < 400) {
                    inspected++
                    val sender = if (addrIdx >= 0) cursor.getString(addrIdx) ?: "" else ""
                    val body = if (bodyIdx >= 0) cursor.getString(bodyIdx) ?: "" else ""
                    val timestamp = if (dateIdx >= 0) cursor.getLong(dateIdx) else System.currentTimeMillis()

                    if (timestamp < cutoffMillis) continue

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
                        newlyInserted++
                    }
                }
            }
        } catch (_: SecurityException) {
            return@withContext 0
        } catch (_: Exception) {
            // Ignore malformed rows cleanly
        }

        return@withContext newlyInserted
    }
}
