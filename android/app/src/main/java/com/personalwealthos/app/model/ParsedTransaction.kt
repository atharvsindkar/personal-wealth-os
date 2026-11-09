package com.personalwealthos.app.model

enum class TransactionDirection {
    DEBIT,
    CREDIT
}

enum class TransactionSourceType {
    BANK_SMS,
    UPI_NOTIFICATION
}

data class ParsedTransaction(
    val bankName: String,
    val accountLastFour: String?,
    val amountPaise: Long,
    val direction: TransactionDirection,
    val transactionDate: Long, // Epoch millis
    val description: String,
    val merchant: String?,
    val referenceNumber: String?,
    val sourceType: TransactionSourceType,
    val deduplicationHash: String,
    val rawSnippet: String
)
