package com.personalwealthos.app.data.local

import androidx.room.Entity
import androidx.room.Index
import androidx.room.PrimaryKey
import java.util.UUID

enum class SyncStatus {
    PENDING,
    SYNCED,
    DUPLICATE,
    FAILED
}

@Entity(
    tableName = "transaction_queue",
    indices = [
        Index(value = ["deduplicationHash"], unique = true),
        Index(value = ["syncStatus"])
    ]
)
data class TransactionEntity(
    @PrimaryKey
    val clientQueueId: String = UUID.randomUUID().toString(),
    val bankName: String,
    val accountLastFour: String?,
    val amountPaise: Long,
    val direction: String, // DEBIT, CREDIT
    val transactionDate: Long,
    val description: String,
    val merchant: String?,
    val referenceNumber: String?,
    val sourceType: String, // BANK_SMS, UPI_NOTIFICATION
    val deduplicationHash: String,
    val rawSnippet: String,
    val syncStatus: SyncStatus = SyncStatus.PENDING,
    val syncAttempts: Int = 0,
    val lastSyncError: String? = null,
    val createdAt: Long = System.currentTimeMillis()
)
