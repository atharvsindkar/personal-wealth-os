package com.personalwealthos.app.parser

import com.personalwealthos.app.model.TransactionDirection
import org.junit.Assert.*
import org.junit.Test

class TransactionParserEngineTest {

    @Test
    fun testHdfcBankDebitSmsParsing() {
        val sms = "Rs 1,450.00 debited from HDFC Bank A/c **4421 on 09-NOV-26 to SWIGGY BANGALORE UPI: 432109876543"
        val parsed = TransactionParserEngine.parseSms("AD-HDFCBK", sms, 1794220000000L)

        assertNotNull(parsed)
        assertEquals("HDFC Bank", parsed!!.bankName)
        assertEquals("4421", parsed.accountLastFour)
        assertEquals(145000L, parsed.amountPaise) // ₹1,450.00
        assertEquals(TransactionDirection.DEBIT, parsed.direction)
        assertEquals("432109876543", parsed.referenceNumber)
        assertTrue(parsed.deduplicationHash.isNotEmpty())
    }

    @Test
    fun testSbiCreditSmsParsing() {
        val sms = "Dear SBI User, A/C 9876 credited by Rs 25,000.00 on 09Nov26 by transfer from EMPLOYER CORP. Ref 654321."
        val parsed = TransactionParserEngine.parseSms("VK-SBIINB", sms, 1794220000000L)

        assertNotNull(parsed)
        assertEquals("State Bank of India", parsed!!.bankName)
        assertEquals("9876", parsed.accountLastFour)
        assertEquals(2500000L, parsed.amountPaise) // ₹25,000.00
        assertEquals(TransactionDirection.CREDIT, parsed.direction)
    }

    @Test
    fun testIciciBankDebitSmsParsing() {
        val sms = "ICICI Bank Acct XX1234 debited with Rs. 500.50 on 09-Nov-26. Info: UPI*ZOMATO*432198. Bal: Rs. 14,200."
        val parsed = TransactionParserEngine.parseSms("BP-ICICIB", sms, 1794220000000L)

        assertNotNull(parsed)
        assertEquals("ICICI Bank", parsed!!.bankName)
        assertEquals("1234", parsed.accountLastFour)
        assertEquals(50050L, parsed.amountPaise) // ₹500.50
        assertEquals(TransactionDirection.DEBIT, parsed.direction)
    }

    @Test
    fun testAxisBankDebitSmsParsing() {
        val sms = "Axis Bank A/c no. XX5678 debited for Rs 350.00 on 09-11-2026. Info: UPI/BLINKIT. Avail Bal: Rs 4,500.00."
        val parsed = TransactionParserEngine.parseSms("AXISBK", sms, 1794220000000L)

        assertNotNull(parsed)
        assertEquals("Axis Bank", parsed!!.bankName)
        assertEquals("5678", parsed.accountLastFour)
        assertEquals(35000L, parsed.amountPaise) // ₹350.00
        assertEquals(TransactionDirection.DEBIT, parsed.direction)
    }

    @Test
    fun testGooglePayNotificationParsing() {
        val parsed = TransactionParserEngine.parseNotification(
            packageName = TransactionParserEngine.PKG_GPAY,
            title = "Google Pay",
            text = "You paid ₹350.00 to Chai Point",
            timestamp = 1794220000000L
        )

        assertNotNull(parsed)
        assertEquals("Google Pay", parsed!!.bankName)
        assertEquals(35000L, parsed.amountPaise)
        assertEquals(TransactionDirection.DEBIT, parsed.direction)
    }

    @Test
    fun testPhonePeNotificationParsing() {
        val parsed = TransactionParserEngine.parseNotification(
            packageName = TransactionParserEngine.PKG_PHONEPE,
            title = "PhonePe",
            text = "Payment of ₹450 to Swiggy successful.",
            timestamp = 1794220000000L
        )

        assertNotNull(parsed)
        assertEquals("PhonePe", parsed!!.bankName)
        assertEquals(45000L, parsed.amountPaise)
        assertEquals(TransactionDirection.DEBIT, parsed.direction)
    }

    @Test
    fun testPaytmNotificationParsing() {
        val parsed = TransactionParserEngine.parseNotification(
            packageName = TransactionParserEngine.PKG_PAYTM,
            title = "Paytm",
            text = "Paid successfully: ₹120 to Metro Station",
            timestamp = 1794220000000L
        )

        assertNotNull(parsed)
        assertEquals("Paytm", parsed!!.bankName)
        assertEquals(12000L, parsed.amountPaise)
        assertEquals(TransactionDirection.DEBIT, parsed.direction)
    }

    @Test
    fun testIgnoresOtpAndPromotionalSpamMessages() {
        val otpSms = "123456 is your secret OTP for NetBanking login. Do not share with anyone."
        val promoSms = "Congratulations! You are pre-approved for a personal loan of Rs 5,00,000. Apply now!"

        assertNull(TransactionParserEngine.parseSms("HDFCBK", otpSms, 1794220000000L))
        assertNull(TransactionParserEngine.parseSms("SBISMS", promoSms, 1794220000000L))
    }

    @Test
    fun testIgnoresUnrelatedAppNotifications() {
        val whatsappNotif = TransactionParserEngine.parseNotification(
            packageName = "com.whatsapp",
            title = "Alice",
            text = "Hey, are you free for dinner?",
            timestamp = 1794220000000L
        )
        assertNull(whatsappNotif)
    }

    @Test
    fun testIppbPostBankUpiDebitSmsParsing() {
        val sms = "A/C X9470 Debit Rs.1.00 for UPI to atharv sanjay  on 10-11-26 Ref 631496098145. Avl Bal Rs.262.99. If not you? SMS FREEZE \"full a/c\" to 7669034700-IPPB"
        val parsed = TransactionParserEngine.parseSms("AX-IPPBMB-S", sms, 1794300000000L)

        assertNotNull(parsed)
        assertEquals("India Post Payments Bank", parsed!!.bankName)
        assertEquals("9470", parsed.accountLastFour)
        assertEquals(100L, parsed.amountPaise)
        assertEquals(TransactionDirection.DEBIT, parsed.direction)
        assertEquals("631496098145", parsed.referenceNumber)
        assertEquals("atharv sanjay", parsed.merchant)
    }

    @Test
    fun testIgnoresFuturePayoutRequestsAndSpamLinks() {
        val futurePayout = "Dear Client AAAP794765 - Rs.71 of your Funds Payout Request will be credited to Bank A/C no.xxxx3652 by 03 Aug 2026 on 11:30AM subject to credit availability in your ledger. Please contact the Angel One team www.angelone.in/contact-us if you have not requested this funds payout."
        val spamBonus = "Dearstud ent Your account has been credited with a Rs 3,000 bonus, available for withdrawal within 24 hours. Click: cutt.ly/atFnW3KM RegardsLTVPSC"
        val personalNumber = "Rs. 500 credited to your A/c 1234"

        assertNull(TransactionParserEngine.parseSms("ANGELONE", futurePayout, 1794300000000L))
        assertNull(TransactionParserEngine.parseSms("LTVPSC", spamBonus, 1794300000000L))
        assertNull(TransactionParserEngine.parseSms("+919876543210", personalNumber, 1794300000000L))
    }
}
