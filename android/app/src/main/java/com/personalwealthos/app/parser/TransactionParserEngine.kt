package com.personalwealthos.app.parser

import com.personalwealthos.app.model.ParsedTransaction
import com.personalwealthos.app.model.TransactionDirection
import com.personalwealthos.app.model.TransactionSourceType
import java.security.MessageDigest
import java.util.regex.Pattern

object TransactionParserEngine {

    // Bank Sender prefixes commonly assigned by Indian telecom providers (e.g., AD-HDFCBK, VK-SBIINB, etc.)
    private val HDFC_REGEX = Pattern.compile("(?i)(HDFCBK|HDFCBNK|HDFC)")
    private val SBI_REGEX = Pattern.compile("(?i)(SBIINB|SBIPSG|SBISMS|SBI)")
    private val ICICI_REGEX = Pattern.compile("(?i)(ICICIB|ICICIN|ICICI)")
    private val AXIS_REGEX = Pattern.compile("(?i)(AXISBK|AXISBN|AXIS)")

    // Supported UPI App Package Names
    const val PKG_GPAY = "com.google.android.apps.nbu.paisa.user"
    const val PKG_PHONEPE = "com.phonepe.app"
    const val PKG_PAYTM = "net.one97.paytm"
    const val PKG_BHIM = "in.org.npci.upiapp"
    const val PKG_CRED = "com.dreamplug.androidapp"

    fun parseSms(sender: String, body: String, timestamp: Long): ParsedTransaction? {
        val cleanBody = body.trim()

        // 1. Filter out non-financial messages (OTP, balance inquiry, loan offers)
        if (cleanBody.contains("OTP", ignoreCase = true) ||
            cleanBody.contains("verification code", ignoreCase = true) ||
            cleanBody.contains("pre-approved", ignoreCase = true) ||
            cleanBody.contains("apply now", ignoreCase = true) ||
            cleanBody.contains("congratulations", ignoreCase = true)
        ) {
            return null
        }

        // Try Bank-specific parsers
        return when {
            HDFC_REGEX.matcher(sender).find() || cleanBody.contains("HDFC Bank", ignoreCase = true) ->
                parseHdfcSms(cleanBody, timestamp)
            SBI_REGEX.matcher(sender).find() || cleanBody.contains("State Bank", ignoreCase = true) || cleanBody.contains("SBI", ignoreCase = true) ->
                parseSbiSms(cleanBody, timestamp)
            ICICI_REGEX.matcher(sender).find() || cleanBody.contains("ICICI Bank", ignoreCase = true) ->
                parseIciciSms(cleanBody, timestamp)
            AXIS_REGEX.matcher(sender).find() || cleanBody.contains("Axis Bank", ignoreCase = true) ->
                parseAxisSms(cleanBody, timestamp)
            else ->
                parseGenericBankSms(cleanBody, timestamp)
        }
    }

    fun parseNotification(packageName: String, title: String, text: String, timestamp: Long): ParsedTransaction? {
        val combined = "$title $text".trim()

        return when (packageName) {
            PKG_GPAY -> parseGooglePayNotification(combined, timestamp)
            PKG_PHONEPE -> parsePhonePeNotification(combined, timestamp)
            PKG_PAYTM -> parsePaytmNotification(combined, timestamp)
            PKG_BHIM, PKG_CRED -> parseGenericUpiNotification("UPI App", combined, timestamp)
            else -> null
        }
    }

    // -----------------------------------------------------------------------------------------
    // BANK SMS PARSERS
    // -----------------------------------------------------------------------------------------

    // Example: "Rs 1,450.00 debited from HDFC Bank A/c **4421 on 09-NOV-26 to SWIGGY BANGALORE UPI: 432109876543"
    private fun parseHdfcSms(body: String, timestamp: Long): ParsedTransaction? {
        val amount = extractAmount(body) ?: return null
        val isDebit = body.contains("debited", ignoreCase = true) || body.contains("spent", ignoreCase = true)
        val isCredit = body.contains("credited", ignoreCase = true) || body.contains("received", ignoreCase = true)
        if (!isDebit && !isCredit) return null

        val accountLastFour = extractAccountLastFour(body)
        val upiRef = extractUpiReference(body)
        val merchant = extractMerchant(body)

        val direction = if (isDebit) TransactionDirection.DEBIT else TransactionDirection.CREDIT
        val deduplicationHash = generateHash("HDFC", accountLastFour, amount, upiRef, timestamp)

        return ParsedTransaction(
            bankName = "HDFC Bank",
            accountLastFour = accountLastFour,
            amountPaise = amount,
            direction = direction,
            transactionDate = timestamp,
            description = if (isDebit) "Debit: $body" else "Credit: $body",
            merchant = merchant,
            referenceNumber = upiRef,
            sourceType = TransactionSourceType.BANK_SMS,
            deduplicationHash = deduplicationHash,
            rawSnippet = sanitizeSnippet(body)
        )
    }

    // Example: "Dear SBI User, A/C 9876 credited by Rs 25,000.00 on 09Nov26 by transfer from EMPLOYER CORP. Ref 654321."
    private fun parseSbiSms(body: String, timestamp: Long): ParsedTransaction? {
        val amount = extractAmount(body) ?: return null
        val isDebit = body.contains("debited", ignoreCase = true)
        val isCredit = body.contains("credited", ignoreCase = true)
        if (!isDebit && !isCredit) return null

        val accountLastFour = extractAccountLastFour(body)
        val upiRef = extractUpiReference(body)
        val merchant = extractMerchant(body)

        val direction = if (isDebit) TransactionDirection.DEBIT else TransactionDirection.CREDIT
        val deduplicationHash = generateHash("SBI", accountLastFour, amount, upiRef, timestamp)

        return ParsedTransaction(
            bankName = "State Bank of India",
            accountLastFour = accountLastFour,
            amountPaise = amount,
            direction = direction,
            transactionDate = timestamp,
            description = if (isDebit) "Debit: $body" else "Credit: $body",
            merchant = merchant,
            referenceNumber = upiRef,
            sourceType = TransactionSourceType.BANK_SMS,
            deduplicationHash = deduplicationHash,
            rawSnippet = sanitizeSnippet(body)
        )
    }

    // Example: "ICICI Bank Acct XX1234 debited with Rs. 500.00 on 09-Nov-26. Info: UPI*ZOMATO*432198. Bal: Rs. 14,200."
    private fun parseIciciSms(body: String, timestamp: Long): ParsedTransaction? {
        val amount = extractAmount(body) ?: return null
        val isDebit = body.contains("debited", ignoreCase = true)
        val isCredit = body.contains("credited", ignoreCase = true)
        if (!isDebit && !isCredit) return null

        val accountLastFour = extractAccountLastFour(body)
        val upiRef = extractUpiReference(body)
        val merchant = extractMerchant(body)

        val direction = if (isDebit) TransactionDirection.DEBIT else TransactionDirection.CREDIT
        val deduplicationHash = generateHash("ICICI", accountLastFour, amount, upiRef, timestamp)

        return ParsedTransaction(
            bankName = "ICICI Bank",
            accountLastFour = accountLastFour,
            amountPaise = amount,
            direction = direction,
            transactionDate = timestamp,
            description = if (isDebit) "Debit: $body" else "Credit: $body",
            merchant = merchant,
            referenceNumber = upiRef,
            sourceType = TransactionSourceType.BANK_SMS,
            deduplicationHash = deduplicationHash,
            rawSnippet = sanitizeSnippet(body)
        )
    }

    // Example: "Axis Bank A/c no. XX5678 debited for Rs 350.00 on 09-11-2026. Info: UPI/BLINKIT. Avail Bal: Rs 4,500.00."
    private fun parseAxisSms(body: String, timestamp: Long): ParsedTransaction? {
        val amount = extractAmount(body) ?: return null
        val isDebit = body.contains("debited", ignoreCase = true)
        val isCredit = body.contains("credited", ignoreCase = true)
        if (!isDebit && !isCredit) return null

        val accountLastFour = extractAccountLastFour(body)
        val upiRef = extractUpiReference(body)
        val merchant = extractMerchant(body)

        val direction = if (isDebit) TransactionDirection.DEBIT else TransactionDirection.CREDIT
        val deduplicationHash = generateHash("AXIS", accountLastFour, amount, upiRef, timestamp)

        return ParsedTransaction(
            bankName = "Axis Bank",
            accountLastFour = accountLastFour,
            amountPaise = amount,
            direction = direction,
            transactionDate = timestamp,
            description = if (isDebit) "Debit: $body" else "Credit: $body",
            merchant = merchant,
            referenceNumber = upiRef,
            sourceType = TransactionSourceType.BANK_SMS,
            deduplicationHash = deduplicationHash,
            rawSnippet = sanitizeSnippet(body)
        )
    }

    private fun parseGenericBankSms(body: String, timestamp: Long): ParsedTransaction? {
        val amount = extractAmount(body) ?: return null
        val isDebit = body.contains("debited", ignoreCase = true)
        val isCredit = body.contains("credited", ignoreCase = true)
        if (!isDebit && !isCredit) return null

        val accountLastFour = extractAccountLastFour(body)
        val upiRef = extractUpiReference(body)
        val merchant = extractMerchant(body)

        val direction = if (isDebit) TransactionDirection.DEBIT else TransactionDirection.CREDIT
        val deduplicationHash = generateHash("BANK", accountLastFour, amount, upiRef, timestamp)

        return ParsedTransaction(
            bankName = "Bank Account",
            accountLastFour = accountLastFour,
            amountPaise = amount,
            direction = direction,
            transactionDate = timestamp,
            description = body,
            merchant = merchant,
            referenceNumber = upiRef,
            sourceType = TransactionSourceType.BANK_SMS,
            deduplicationHash = deduplicationHash,
            rawSnippet = sanitizeSnippet(body)
        )
    }

    // -----------------------------------------------------------------------------------------
    // UPI NOTIFICATION PARSERS
    // -----------------------------------------------------------------------------------------

    // Example GPay: "You paid ₹350.00 to Chai Point"
    // Example GPay: "Received ₹1,000.00 from John Doe"
    private fun parseGooglePayNotification(text: String, timestamp: Long): ParsedTransaction? {
        val amount = extractAmount(text) ?: return null
        val isDebit = text.contains("You paid", ignoreCase = true) || text.contains("Paid ₹", ignoreCase = true)
        val isCredit = text.contains("Received", ignoreCase = true) || text.contains("credited", ignoreCase = true)
        if (!isDebit && !isCredit) return null

        val merchant = extractMerchant(text)
        val direction = if (isDebit) TransactionDirection.DEBIT else TransactionDirection.CREDIT
        val deduplicationHash = generateHash("GPAY", null, amount, merchant, timestamp)

        return ParsedTransaction(
            bankName = "Google Pay",
            accountLastFour = null,
            amountPaise = amount,
            direction = direction,
            transactionDate = timestamp,
            description = text,
            merchant = merchant,
            referenceNumber = extractUpiReference(text),
            sourceType = TransactionSourceType.UPI_NOTIFICATION,
            deduplicationHash = deduplicationHash,
            rawSnippet = sanitizeSnippet(text)
        )
    }

    // Example PhonePe: "Payment of ₹450 to Swiggy successful."
    private fun parsePhonePeNotification(text: String, timestamp: Long): ParsedTransaction? {
        val amount = extractAmount(text) ?: return null
        val isDebit = text.contains("Payment of", ignoreCase = true) || text.contains("paid", ignoreCase = true)
        val isCredit = text.contains("Received", ignoreCase = true) || text.contains("credited", ignoreCase = true)
        if (!isDebit && !isCredit) return null

        val merchant = extractMerchant(text)
        val direction = if (isDebit) TransactionDirection.DEBIT else TransactionDirection.CREDIT
        val deduplicationHash = generateHash("PHONEPE", null, amount, merchant, timestamp)

        return ParsedTransaction(
            bankName = "PhonePe",
            accountLastFour = null,
            amountPaise = amount,
            direction = direction,
            transactionDate = timestamp,
            description = text,
            merchant = merchant,
            referenceNumber = extractUpiReference(text),
            sourceType = TransactionSourceType.UPI_NOTIFICATION,
            deduplicationHash = deduplicationHash,
            rawSnippet = sanitizeSnippet(text)
        )
    }

    // Example Paytm: "Paid successfully: ₹120 to Metro Station"
    private fun parsePaytmNotification(text: String, timestamp: Long): ParsedTransaction? {
        val amount = extractAmount(text) ?: return null
        val isDebit = text.contains("Paid successfully", ignoreCase = true) || text.contains("paid", ignoreCase = true)
        val isCredit = text.contains("Received", ignoreCase = true)
        if (!isDebit && !isCredit) return null

        val merchant = extractMerchant(text)
        val direction = if (isDebit) TransactionDirection.DEBIT else TransactionDirection.CREDIT
        val deduplicationHash = generateHash("PAYTM", null, amount, merchant, timestamp)

        return ParsedTransaction(
            bankName = "Paytm",
            accountLastFour = null,
            amountPaise = amount,
            direction = direction,
            transactionDate = timestamp,
            description = text,
            merchant = merchant,
            referenceNumber = extractUpiReference(text),
            sourceType = TransactionSourceType.UPI_NOTIFICATION,
            deduplicationHash = deduplicationHash,
            rawSnippet = sanitizeSnippet(text)
        )
    }

    private fun parseGenericUpiNotification(appName: String, text: String, timestamp: Long): ParsedTransaction? {
        val amount = extractAmount(text) ?: return null
        val isDebit = text.contains("paid", ignoreCase = true) || text.contains("payment", ignoreCase = true)
        val direction = if (isDebit) TransactionDirection.DEBIT else TransactionDirection.CREDIT
        val merchant = extractMerchant(text)
        val deduplicationHash = generateHash(appName, null, amount, merchant, timestamp)

        return ParsedTransaction(
            bankName = appName,
            accountLastFour = null,
            amountPaise = amount,
            direction = direction,
            transactionDate = timestamp,
            description = text,
            merchant = merchant,
            referenceNumber = extractUpiReference(text),
            sourceType = TransactionSourceType.UPI_NOTIFICATION,
            deduplicationHash = deduplicationHash,
            rawSnippet = sanitizeSnippet(text)
        )
    }

    // -----------------------------------------------------------------------------------------
    // EXTRACTION HELPERS
    // -----------------------------------------------------------------------------------------

    // Extracts monetary amounts like "Rs. 1,450.50", "₹500", "INR 25,000.00" -> converts to integer paise
    fun extractAmount(text: String): Long? {
        val pattern = Pattern.compile("(?i)(?:rs\\.?|inr|₹)\\s*([0-9,]+(?:\\.[0-9]{1,2})?)")
        val matcher = pattern.matcher(text)
        if (matcher.find()) {
            val amountStr = matcher.group(1)?.replace(",", "") ?: return null
            return try {
                val parts = amountStr.split(".")
                val rupees = parts[0].toLong()
                val paise = if (parts.size > 1) parts[1].padEnd(2, '0').take(2).toLong() else 0L
                (rupees * 100) + paise
            } catch (e: Exception) {
                null
            }
        }
        return null
    }

    // Extracts last 4 digits of bank account e.g. "A/c **4421", "acct 1234", "XX9876"
    fun extractAccountLastFour(text: String): String? {
        val pattern = Pattern.compile("(?i)(?:a/c|acct|account|card)\\s*(?:no\\.?)?\\s*[*xX]*(\\d{4})")
        val matcher = pattern.matcher(text)
        if (matcher.find()) {
            return matcher.group(1)
        }
        return null
    }

    // Extracts UPI Reference / UTR numbers (typically 12 numeric digits in India)
    fun extractUpiReference(text: String): String? {
        val pattern = Pattern.compile("(?i)(?:upi(?:\\s*ref)?(?:\\s*no)?|utr|ref)\\s*[:/]?\\s*([0-9]{8,16})")
        val matcher = pattern.matcher(text)
        if (matcher.find()) {
            return matcher.group(1)
        }
        return null
    }

    // Extracts merchant / beneficiary name (e.g. "to SWIGGY", "at AMAZON", "to Chai Point")
    fun extractMerchant(text: String): String? {
        val pattern = Pattern.compile("(?i)(?:to|at|info:)\\s+([A-Za-z0-9&\\s]{2,30}?)(?:\\s+(?:on|via|ref|bal|using|through|dated|upi)|$)")
        val matcher = pattern.matcher(text)
        if (matcher.find()) {
            val candidate = matcher.group(1)?.trim()
            if (candidate != null && candidate.length in 2..30 && !candidate.startsWith("A/c")) {
                return candidate
            }
        }
        return null
    }

    // Generates SHA-256 deduplication hash
    fun generateHash(prefix: String, account: String?, amountPaise: Long, refOrMerchant: String?, timestamp: Long): String {
        // Quantize timestamp to 10-minute buckets to handle arrival jitter between SMS and notification
        val timeBucket = timestamp / (10 * 60 * 1000)
        val raw = "${prefix}_${account ?: "NONE"}_${amountPaise}_${refOrMerchant ?: "NONE"}_$timeBucket"
        val bytes = MessageDigest.getInstance("SHA-256").digest(raw.toByteArray())
        return bytes.joinToString("") { "%02x".format(it) }.take(32)
    }

    private fun sanitizeSnippet(raw: String): String {
        return raw.take(150).replace("\n", " ").trim()
    }
}
