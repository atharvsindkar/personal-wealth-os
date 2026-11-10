package com.personalwealthos.app.service

import android.content.Context
import androidx.work.CoroutineWorker
import androidx.work.WorkerParameters
import com.personalwealthos.app.data.local.AppDatabase
import com.personalwealthos.app.data.local.SyncStatus
import com.personalwealthos.app.data.remote.ApiClient
import com.personalwealthos.app.data.remote.BatchSyncRequest
import com.personalwealthos.app.data.remote.SyncItemDto
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.TimeZone

class TransactionSyncWorker(
    appContext: Context,
    workerParams: WorkerParameters
) : CoroutineWorker(appContext, workerParams) {

    override suspend fun doWork(): Result {
        val prefs = applicationContext.getSharedPreferences("wealth_os_prefs", Context.MODE_PRIVATE)
        val database = AppDatabase.getInstance(applicationContext)

        // Scan recent SMS inbox first (if permission granted) so missed SMS are included
        SmsInboxScanner.scanRecentSms(applicationContext, daysBack = 30)

        val pendingTransactions = database.transactionDao().getPendingTransactions(limit = 50)
        if (pendingTransactions.isEmpty()) {
            prefs.edit()
                .putString("last_sync_status", "Up to date (0 pending)")
                .putLong("last_sync_epoch", System.currentTimeMillis())
                .apply()
            return Result.success()
        }

        val authToken = prefs.getString("auth_token", null)
        val serverUrl = prefs.getString("server_url", ApiClient.DEFAULT_BASE_URL) ?: ApiClient.DEFAULT_BASE_URL
        val deviceFingerprint = prefs.getString("device_fingerprint", "android-device-fingerprint") ?: "android-device-fingerprint"

        if (authToken.isNullOrBlank()) {
            prefs.edit()
                .putString("last_sync_status", "Sign in required in Settings to sync ${pendingTransactions.size} item(s)")
                .apply()
            return Result.failure()
        }

        val isoFormat = SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", Locale.US).apply {
            timeZone = TimeZone.getTimeZone("UTC")
        }

        val syncItems = pendingTransactions.map { tx ->
            val rupeesDecimal = tx.amountPaise.toDouble() / 100.0
            val txType = if (tx.direction == "CREDIT") "INCOME" else "EXPENSE"
            SyncItemDto(
                clientQueueId = tx.clientQueueId,
                bankName = tx.bankName,
                accountLastFour = tx.accountLastFour,
                amount = String.format(Locale.US, "%.2f", rupeesDecimal),
                direction = tx.direction,
                type = txType,
                transactionDate = isoFormat.format(Date(tx.transactionDate)),
                description = tx.description.take(250),
                merchant = tx.merchant?.take(95),
                paymentMethod = "UPI",
                referenceNumber = tx.referenceNumber,
                sourceType = tx.sourceType,
                deduplicationHash = tx.deduplicationHash,
                rawSnippet = tx.rawSnippet?.take(250)
            )
        }

        return try {
            val api = ApiClient.create(serverUrl)
            val response = api.syncBatch(
                authToken = "Bearer $authToken",
                request = BatchSyncRequest(
                    deviceFingerprint = deviceFingerprint,
                    items = syncItems
                )
            )

            if (response.isSuccessful && response.body()?.success == true) {
                val data = response.body()?.data
                val results = data?.results ?: emptyList()

                for (res in results) {
                    val status = when (res.status) {
                        "SYNCED" -> SyncStatus.SYNCED
                        "DUPLICATE" -> SyncStatus.DUPLICATE
                        else -> SyncStatus.FAILED
                    }
                    database.transactionDao().updateSyncStatus(
                        id = res.clientQueueId,
                        status = status,
                        error = res.reason
                    )
                }

                prefs.edit()
                    .putString(
                        "last_sync_status",
                        "Synced ${data?.syncedCount ?: 0}, Dup ${data?.duplicateCount ?: 0}"
                    )
                    .putLong("last_sync_epoch", System.currentTimeMillis())
                    .apply()

                Result.success()
            } else if (response.code() == 401) {
                prefs.edit()
                    .remove("auth_token")
                    .putString("last_sync_status", "Session expired — please sign in again")
                    .apply()
                Result.failure()
            } else {
                val errMsg = response.errorBody()?.string()?.take(120) ?: "HTTP ${response.code()}"
                prefs.edit()
                    .putString("last_sync_status", "Server waking up / error: $errMsg")
                    .apply()
                Result.retry()
            }
        } catch (e: Exception) {
            prefs.edit()
                .putString("last_sync_status", "Network error: ${e.localizedMessage ?: "Check connection"}")
                .apply()
            Result.retry()
        }
    }
}
