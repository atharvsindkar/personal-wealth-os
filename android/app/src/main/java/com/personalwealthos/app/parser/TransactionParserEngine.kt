package com.personalwealthos.app.parser

import com.personalwealthos.app.model.ParsedTransaction
import com.personalwealthos.app.model.TransactionDirection
import com.personalwealthos.app.model.TransactionSourceType
import java.security.MessageDigest
import java.util.regex.Pattern

object TransactionParserEngine {

    // Bank Sender prefixes commonly assigned by Indian telecom providers (e.g., AD-HDFCBK, VK-SBIINB, etc.)
    private val HDFC_REGEX = Pattern.compile("(?i)(HDFCBK|HDFCBNK|HDFC)")
    private val SBI_REGEX = Pattern.compile("(?i)(SBIINB|SBIPSG|SBISMS|SBIUPI|SBI)")
    private val ICICI_REGEX = Pattern.compile("(?i)(ICICIB|ICICIN|ICICI)")
    private val AXIS_REGEX = Pattern.compile("(?i)(AXISBK|AXISBN|AXIS)")
    private val KOTAK_REGEX = Pattern.compile("(?i)(KOTAKB|KOTAK)")
    private val INDIAN_BANK_REGEX = Pattern.compile("(?i)(INDBNK|INDIANB|INDIAN BANK)")
    private val IPPB_REGEX = Pattern.compile("(?i)(IPPBMB|IPPB|POSTBK|INDIAPOST|INDIA\\s*POST|POST\\s*BANK)")

    // Use word-boundary regexes so standalone "Debit" / "Credit" (e.g. IPPB SMS) work cleanly,
    // while ignoring phrases like "debit card" or "credit card" by themselves.
    private val DEBIT_PATTERN = Pattern.compile("(?i)\\b(?:debited|debit(?!\\s*card)|spent|paid|sent|withdrawn|deducted|dr\\.?)\\b")
    private val CREDIT_PATTERN = Pattern.compile("(?i)\\b(?:credited|credit(?!\\s*card)|received|deposited|refunded|cr\\.?)\\b")
    private val PERSONAL_PHONE_SENDER_REGEX = Pattern.compile("^(?:\\+?91|0)?[6-9]\\d{9}$")

    // Supported UPI App Package Names
    const val PKG_GPAY = "com.google.android.apps.nbu.paisa.user"
    const val PKG_PHONEPE = "com.phonepe.app"
    const val PKG_PAYTM = "net.one97.paytm"
    const val PKG_BHIM = "in.org.npci.upiapp"
    const val PKG_CRED = "com.dreamplug.androidapp"

    fun parseSms(sender: String, body: String, timestamp: Long): ParsedTransaction? {
        val cleanBody = body.trim()
        val cleanSender = sender.trim()
        if (cleanBody.isBlank()) return null

        // 0. Ignore SMS from personal 10-digit mobile numbers (real bank alerts use DLT headers)
        if (cleanSender.isNotEmpty() && PERSONAL_PHONE_SENDER_REGEX.matcher(cleanSender.replace(" ", "").replace("-", "")).matches()) {
            return null
        }

        // 1. Filter out OTP, future/pending payout promises, and spam/phishing bait
        val isOtpOrOffer = cleanBody.contains("OTP", ignoreCase = true) ||
            cleanBody.contains("verification code", ignoreCase = true) ||
            cleanBody.contains("pre-approved", ignoreCase = true) ||
            cleanBody.contains("apply now", ignoreCase = true) ||
            cleanBody.contains("congratulations", ignoreCase = true) ||
            (cleanBody.contains("due date", ignoreCase = true) && !hasDebitKeyword(cleanBody) && !hasCreditKeyword(cleanBody))

        val isPendingOrFutureNotice = cleanBody.contains("will be credited", ignoreCase = true) ||
            cleanBody.contains("will be debited", ignoreCase = true) ||
            cleanBody.contains("payout request", ignoreCase = true) ||
            cleanBody.contains("subject to", ignoreCase = true) ||
            cleanBody.contains("scheduled to be", ignoreCase = true) ||
            cleanBody.contains("likely to be", ignoreCase = true) ||
            cleanBody.contains("if approved", ignoreCase = true)

        val isSpamOrPhishing = cleanBody.contains("cutt.ly", ignoreCase = true) ||
            cleanBody.contains("bit.ly", ignoreCase = true) ||
            cleanBody.contains("tinyurl", ignoreCase = true) ||
            cleanBody.contains("rb.gy", ignoreCase = true) ||
            cleanBody.contains("shorturl", ignoreCase = true) ||
            cleanBody.contains("withdrawal within", ignoreCase = true) ||
            cleanBody.contains("bonus", ignoreCase = true) ||
            cleanBody.contains("click:", ignoreCase = true) ||
            cleanBody.contains("click here", ignoreCase = true) ||
            cleanBody.contains("claim now", ignoreCase = true) ||
            cleanBody.contains("lottery", ignoreCase = true) ||
            cleanBody.contains("free gift", ignoreCase = true) ||
            cleanBody.contains("dearstud", ignoreCase = true) ||
            cleanBody.contains("dear student", ignoreCase = true)

        if (isOtpOrOffer || isPendingOrFutureNotice || isSpamOrPhishing) {
            return null
        }

        // Try Bank-specific parsers
        return when {
            HDFC_REGEX.matcher(cleanSender).find() || cleanBody.contains("HDFC Bank", ignoreCase = true) || cleanBody.contains("HDFC", ignoreCase = true) ->
                parseHdfcSms(cleanBody, timestamp)
            SBI_REGEX.matcher(cleanSender).find() || cleanBody.contains("State Bank", ignoreCase = true) || cleanBody.contains("SBI", ignoreCase = true) ->
                parseSbiSms(cleanBody, timestamp)
            ICICI_REGEX.matcher(cleanSender).find() || cleanBody.contains("ICICI Bank", ignoreCase = true) || cleanBody.contains("ICICI", ignoreCase = true) ->
                parseIciciSms(cleanBody, timestamp)
            AXIS_REGEX.matcher(cleanSender).find() || cleanBody.contains("Axis Bank", ignoreCase = true) || cleanBody.contains("Axis", ignoreCase = true) ->
                parseAxisSms(cleanBody, timestamp)
            KOTAK_REGEX.matcher(cleanSender).find() || cleanBody.contains("Kotak", ignoreCase = true) ->
                parseNamedBankSms("Kotak Mahindra Bank", "KOTAK", cleanBody, timestamp)
            INDIAN_BANK_REGEX.matcher(cleanSender).find() || cleanBody.contains("Indian Bank", ignoreCase = true) ->
                parseNamedBankSms("Indian Bank", "INDBNK", cleanBody, timestamp)
            IPPB_REGEX.matcher(cleanSender).find() || IPPB_REGEX.matcher(cleanBody).find() ->
                parseNamedBankSms("India Post Payments Bank", "IPPB", cleanBody, timestamp)
            else -> {
                val detected = detectOtherBankName(cleanSender, cleanBody)
                if (detected != null) parseNamedBankSms(detected.first, detected.second, cleanBody, timestamp)
                else parseGenericBankSms(cleanBody, timestamp)
            }
        }
    }

    private fun hasDebitKeyword(text: String): Boolean = DEBIT_PATTERN.matcher(text).find()

    private fun hasCreditKeyword(text: String): Boolean = CREDIT_PATTERN.matcher(text).find()

    private fun detectOtherBankName(sender: String, body: String): Pair<String, String>? {
        val hay = "$sender $body"
        return when {
            hay.contains("PNB", ignoreCase = true) || hay.contains("Punjab National", ignoreCase = true) -> "Punjab National Bank" to "PNB"
            hay.contains("BARODA", ignoreCase = true) || hay.contains("BOB", ignoreCase = true) -> "Bank of Baroda" to "BOB"
            hay.contains("CANARA", ignoreCase = true) -> "Canara Bank" to "CANARA"
            hay.contains("UNION BANK", ignoreCase = true) || sender.contains("UBOI", ignoreCase = true) -> "Union Bank of India" to "UNION"
            hay.contains("YES BANK", ignoreCase = true) || sender.contains("YESBK", ignoreCase = true) -> "Yes Bank" to "YES"
            hay.contains("INDUSIND", ignoreCase = true) -> "IndusInd Bank" to "INDUS"
            hay.contains("IDFC", ignoreCase = true) -> "IDFC First Bank" to "IDFC"
            hay.contains("FEDERAL", ignoreCase = true) -> "Federal Bank" to "FEDERAL"
            else -> null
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
        return parseNamedBankSms("HDFC Bank", "HDFC", body, timestamp)
    }

    // Example: "Dear SBI User, A/C 9876 credited by Rs 25,000.00 on 09Nov26 by transfer from EMPLOYER CORP. Ref 654321."
    private fun parseSbiSms(body: String, timestamp: Long): ParsedTransaction? {
        return parseNamedBankSms("State Bank of India", "SBI", body, timestamp)
    }

    // Example: "ICICI Bank Acct XX1234 debited with Rs. 500.00 on 09-Nov-26. Info: UPI*ZOMATO*432198. Bal: Rs. 14,200."
    private fun parseIciciSms(body: String, timestamp: Long): ParsedTransaction? {
        return parseNamedBankSms("ICICI Bank", "ICICI", body, timestamp)
    }

    // Example: "Axis Bank A/c no. XX5678 debited for Rs 350.00 on 09-11-2026. Info: UPI/BLINKIT. Avail Bal: Rs 4,500.00."
    private fun parseAxisSms(body: String, timestamp: Long): ParsedTransaction? {
        return parseNamedBankSms("Axis Bank", "AXIS", body, timestamp)
    }

    private fun parseNamedBankSms(bankDisplayName: String, hashPrefix: String, body: String, timestamp: Long): ParsedTransaction? {
        val amount = extractAmount(body) ?: return null
        val isDebit = hasDebitKeyword(body)
        val isCredit = hasCreditKeyword(body)
        if (!isDebit && !isCredit) return null

        val accountLastFour = extractAccountLastFour(body)
        val upiRef = extractUpiReference(body)
        val merchant = extractMerchant(body)

        val direction = if (isDebit) TransactionDirection.DEBIT else TransactionDirection.CREDIT
        val deduplicationHash = generateHash(hashPrefix, accountLastFour, amount, upiRef ?: merchant, timestamp)

        return ParsedTransaction(
            bankName = bankDisplayName,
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
        val isDebit = hasDebitKeyword(body)
        val isCredit = hasCreditKeyword(body)
        if (!isDebit && !isCredit) return null

        // Require at least a bank/account/UPI indicator so random non-bank SMS aren't captured
        val hasBankContext = body.contains("a/c", ignoreCase = true) ||
            body.contains("acct", ignoreCase = true) ||
            body.contains("account", ignoreCase = true) ||
            body.contains("upi", ignoreCase = true) ||
            body.contains("card", ignoreCase = true) ||
            body.contains("bank", ignoreCase = true)
        if (!hasBankContext) return null

        val accountLastFour = extractAccountLastFour(body)
        val upiRef = extractUpiReference(body)
        val merchant = extractMerchant(body)

        val direction = if (isDebit) TransactionDirection.DEBIT else TransactionDirection.CREDIT
        val deduplicationHash = generateHash("BANK", accountLastFour, amount, upiRef ?: merchant, timestamp)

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

    // Extracts monetary amounts like "Rs. 1,450.50", "₹500", "INR 25,000.00" or "debited by 500.0" -> converts to integer paise
    fun extractAmount(text: String): Long? {
        val patterns = listOf(
            Pattern.compile("(?i)(?:rs\\.?|inr|₹)\\s*([0-9,]+(?:\\.[0-9]{1,2})?)"),
            Pattern.compile("(?i)(?:debited|credited|spent|paid|sent|withdrawn|amt|amount|received)\\s*(?:by|for|of|with|:)?\\s*(?:rs\\.?|inr|₹)?\\s*([0-9,]+(?:\\.[0-9]{1,2})?)")
        )
        for (pattern in patterns) {
            val matcher = pattern.matcher(text)
            if (matcher.find()) {
                val amountStr = matcher.group(1)?.replace(",", "") ?: continue
                val parsed = parseDecimalToPaise(amountStr)
                if (parsed != null && parsed > 0L) return parsed
            }
        }
        return null
    }

    private fun parseDecimalToPaise(amountStr: String): Long? {
        return try {
            val parts = amountStr.split(".")
            val rupees = parts[0].toLong()
            val paise = if (parts.size > 1) parts[1].padEnd(2, '0').take(2).toLong() else 0L
            (rupees * 100) + paise
        } catch (e: Exception) {
            null
        }
    }

    // Extracts last 4 digits of bank account e.g. "A/c **4421", "acct 1234", "XX9876", "A/c ...3652"
    fun extractAccountLastFour(text: String): String? {
        val pattern = Pattern.compile("(?i)(?:a/c|acct|account|card)\\s*(?:no\\.?|ending|with)?\\s*[*xX.]*(\\d{4})")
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
        // Use 2-second bucket so repeated payments (even 1 minute apart) are kept distinct,
        // while duplicate OS deliveries of the same event are collapsed.
        val timeBucket = timestamp / 2000L
        val raw = "${prefix}_${account ?: "NONE"}_${amountPaise}_${refOrMerchant ?: "NONE"}_$timeBucket"
        val bytes = MessageDigest.getInstance("SHA-256").digest(raw.toByteArray())
        return bytes.joinToString("") { "%02x".format(it) }.take(32)
    }

    private fun sanitizeSnippet(raw: String): String {
        return raw.take(150).replace("\n", " ").trim()
    }
}
