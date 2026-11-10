package com.personalwealthos.app.data.local

import androidx.room.*
import kotlinx.coroutines.flow.Flow

@Dao
interface TransactionDao {

    @Insert(onConflict = OnConflictStrategy.IGNORE)
    suspend fun insertTransaction(transaction: TransactionEntity): Long

    @Query("SELECT * FROM transaction_queue WHERE syncStatus = :status ORDER BY transactionDate DESC")
    suspend fun getTransactionsByStatus(status: SyncStatus): List<TransactionEntity>

    @Query("SELECT * FROM transaction_queue WHERE syncStatus = 'PENDING' ORDER BY transactionDate ASC LIMIT :limit")
    suspend fun getPendingTransactions(limit: Int = 50): List<TransactionEntity>

    @Query("SELECT * FROM transaction_queue ORDER BY transactionDate DESC")
    fun getAllTransactionsFlow(): Flow<List<TransactionEntity>>

    @Query("SELECT COUNT(*) FROM transaction_queue WHERE syncStatus = 'PENDING'")
    fun getPendingCountFlow(): Flow<Int>

    @Query("SELECT COUNT(*) FROM transaction_queue WHERE syncStatus = 'FAILED'")
    fun getFailedCountFlow(): Flow<Int>

    @Query("UPDATE transaction_queue SET syncStatus = 'PENDING', lastSyncError = NULL WHERE syncStatus = 'FAILED'")
    suspend fun resetFailedToPending()

    @Query("UPDATE transaction_queue SET description = :description, merchant = :merchant WHERE clientQueueId = :id")
    suspend fun updateTransactionDetails(id: String, description: String, merchant: String?)

    @Query("DELETE FROM transaction_queue")
    suspend fun deleteAll()

    @Query("UPDATE transaction_queue SET syncStatus = :status, syncAttempts = syncAttempts + 1, lastSyncError = :error WHERE clientQueueId = :id")
    suspend fun updateSyncStatus(id: String, status: SyncStatus, error: String? = null)

    @Query("SELECT EXISTS(SELECT 1 FROM transaction_queue WHERE deduplicationHash = :hash)")
    suspend fun existsByHash(hash: String): Boolean

    @Query("DELETE FROM transaction_queue WHERE syncStatus = 'SYNCED' AND createdAt < :cutoffEpoch")
    suspend fun pruneOldSynced(cutoffEpoch: Long)
}
