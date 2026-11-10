package com.personalwealthos.app.service

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import android.provider.Telephony
import androidx.core.content.ContextCompat
import com.personalwealthos.app.data.local.AppDatabase
import com.personalwealthos.app.data.local.TransactionEntity
import com.personalwealthos.app.parser.TransactionParserEngine
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

object SmsInboxScanner {

    /**
     * Scans the device SMS inbox for the last [daysBack] days, parses financial bank alerts locally,
     * and stages any unseen transactions into the Room offline queue.
     * Returns the count of newly detected transactions.
     */
    suspend fun scanRecentSms(context: Context, daysBack: Int = 30): Int = withContext(Dispatchers.IO) {
        val hasReadSms = ContextCompat.checkSelfPermission(
            context,
            Manifest.permission.READ_SMS
        ) == PackageManager.PERMISSION_GRANTED

        if (!hasReadSms) return@withContext 0

        val database = AppDatabase.getInstance(context)
        val cutoffMillis = System.currentTimeMillis() - (daysBack.toLong() * 24 * 60 * 60 * 1000)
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
