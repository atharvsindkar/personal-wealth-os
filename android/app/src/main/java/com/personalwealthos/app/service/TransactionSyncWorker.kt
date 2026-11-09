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
        val database = AppDatabase.getInstance(applicationContext)
        val pendingTransactions = database.transactionDao().getPendingTransactions(limit = 50)

        if (pendingTransactions.isEmpty()) {
            return Result.success()
        }

        // Retrieve stored token and server URL
        val prefs = applicationContext.getSharedPreferences("wealth_os_prefs", Context.MODE_PRIVATE)
        val authToken = prefs.getString("auth_token", null)
        val serverUrl = prefs.getString("server_url", "http://10.0.2.2:5000/") ?: "http://10.0.2.2:5000/"
        val deviceFingerprint = prefs.getString("device_fingerprint", "android-device-fingerprint") ?: "android-device-fingerprint"

        if (authToken.isNullOrBlank()) {
            // Unauthenticated: cannot sync yet; will retry once user signs in
            return Result.retry()
        }

        val isoFormat = SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", Locale.US).apply {
            timeZone = TimeZone.getTimeZone("UTC")
        }

        val syncItems = pendingTransactions.map { tx ->
            val rupeesDecimal = tx.amountPaise.toDouble() / 100.0
            SyncItemDto(
                clientQueueId = tx.clientQueueId,
                bankName = tx.bankName,
                accountLastFour = tx.accountLastFour,
                amount = String.format(Locale.US, "%.2f", rupeesDecimal),
                direction = tx.direction,
                type = "EXPENSE",
                transactionDate = isoFormat.format(Date(tx.transactionDate)),
                description = tx.description,
                merchant = tx.merchant,
                paymentMethod = "UPI",
                referenceNumber = tx.referenceNumber,
                sourceType = tx.sourceType,
                deduplicationHash = tx.deduplicationHash,
                rawSnippet = tx.rawSnippet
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
                val results = response.body()?.data?.results ?: emptyList()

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

                Result.success()
            } else {
                // Backend may be sleeping on Render free tier: retry with backoff
                Result.retry()
            }
        } catch (e: Exception) {
            // Network failure or timeout: retry automatically
            Result.retry()
        }
    }
}
