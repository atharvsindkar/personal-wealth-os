package com.personalwealthos.app.data.remote

import com.squareup.moshi.Moshi
import com.squareup.moshi.kotlin.reflect.KotlinJsonAdapterFactory
import okhttp3.MultipartBody
import okhttp3.OkHttpClient
import okhttp3.RequestBody
import okhttp3.logging.HttpLoggingInterceptor
import retrofit2.Response
import retrofit2.Retrofit
import retrofit2.converter.moshi.MoshiConverterFactory
import retrofit2.http.Body
import retrofit2.http.DELETE
import retrofit2.http.GET
import retrofit2.http.Header
import retrofit2.http.Multipart
import retrofit2.http.PATCH
import retrofit2.http.POST
import retrofit2.http.Part
import retrofit2.http.Path
import retrofit2.http.Query
import java.util.concurrent.TimeUnit

// ---------------------------------------------------------------------------
// AUTH & SYNC DTOs
// ---------------------------------------------------------------------------
data class LoginRequest(
    val email: String,
    val password: String
)

data class UserDto(
    val id: String,
    val email: String,
    val name: String? = null
)

data class LoginResponseData(
    val user: UserDto,
    val token: String
)

data class RegisterDeviceRequest(
    val deviceName: String,
    val deviceModel: String?,
    val deviceFingerprint: String,
    val androidId: String?
)

data class SyncItemDto(
    val clientQueueId: String,
    val bankName: String,
    val accountLastFour: String?,
    val amount: String,
    val direction: String,
    val type: String,
    val transactionDate: String,
    val description: String,
    val merchant: String?,
    val paymentMethod: String,
    val referenceNumber: String?,
    val sourceType: String,
    val deduplicationHash: String,
    val rawSnippet: String?
)

data class BatchSyncRequest(
    val deviceFingerprint: String,
    val items: List<SyncItemDto>
)

data class SyncResultDto(
    val clientQueueId: String,
    val status: String,
    val transactionId: String? = null,
    val reason: String? = null
)

data class BatchSyncResponse(
    val success: Boolean,
    val message: String? = null,
    val data: BatchSyncData? = null
)

data class BatchSyncData(
    val syncedCount: Int,
    val duplicateCount: Int,
    val totalReceived: Int,
    val results: List<SyncResultDto>
)

data class GenericApiResponse<T>(
    val success: Boolean,
    val message: String? = null,
    val data: T? = null
)

// ---------------------------------------------------------------------------
// DASHBOARD & ACCOUNTS DTOs
// ---------------------------------------------------------------------------
data class FormattedMoneyDto(
    val paise: String = "0",
    val formatted: String = "₹0.00"
)

data class AssetsBreakdownDto(
    val bankBalance: String = "₹0.00",
    val cashBalance: String = "₹0.00",
    val investments: String = "₹0.00",
    val fixedDeposits: String = "₹0.00",
    val otherAssets: String = "₹0.00"
)

data class TotalAssetsDto(
    val paise: String = "0",
    val formatted: String = "₹0.00",
    val breakdown: AssetsBreakdownDto? = null
)

data class CashFlowDto(
    val monthName: String = "",
    val incomePaise: String = "0",
    val incomeFormatted: String = "₹0.00",
    val expensePaise: String = "0",
    val expenseFormatted: String = "₹0.00",
    val savingsPaise: String = "0",
    val savingsFormatted: String = "₹0.00",
    val savingsRatePercentage: Double = 0.0
)

data class BankAccountDto(
    val id: String,
    val bankName: String,
    val accountNickname: String,
    val accountType: String = "SAVINGS",
    val lastFourDigits: String? = null,
    val openingBalanceFormatted: String? = null,
    val currentBalancePaise: String = "0",
    val currentBalanceFormatted: String = "₹0.00",
    val status: String = "ACTIVE"
)

data class RecentTransactionDto(
    val id: String,
    val description: String,
    val merchant: String? = null,
    val amountPaise: String = "0",
    val amountFormatted: String = "₹0.00",
    val direction: String = "DEBIT",
    val type: String = "EXPENSE",
    val transactionDate: String = "",
    val accountNickname: String = "",
    val bankName: String = "",
    val categoryName: String = "Uncategorized",
    val status: String = "VERIFIED"
)

data class DashboardOverviewDto(
    val netWorth: FormattedMoneyDto = FormattedMoneyDto(),
    val totalAssets: TotalAssetsDto = TotalAssetsDto(),
    val totalLiabilities: FormattedMoneyDto = FormattedMoneyDto(),
    val cashFlow: CashFlowDto = CashFlowDto(),
    val accounts: List<BankAccountDto> = emptyList(),
    val recentTransactions: List<RecentTransactionDto> = emptyList()
)

data class CreateAccountRequest(
    val bankName: String,
    val accountNickname: String,
    val lastFourDigits: String?,
    val accountType: String,
    val openingBalance: String,
    val notes: String? = null
)

data class UpdateAccountRequest(
    val bankName: String? = null,
    val accountNickname: String? = null,
    val lastFourDigits: String? = null,
    val accountType: String? = null,
    val status: String? = null,
    val notes: String? = null
)

data class FreshStartRequest(
    val includeAccounts: Boolean
)

// ---------------------------------------------------------------------------
// TRANSACTIONS, TRANSFERS & CATEGORIES DTOs
// ---------------------------------------------------------------------------
data class CategoryDto(
    val id: String,
    val name: String,
    val type: String = "EXPENSE",
    val color: String? = null
)

data class TransactionItemDto(
    val id: String,
    val accountId: String = "",
    val accountNickname: String = "",
    val bankName: String = "",
    val lastFourDigits: String? = null,
    val amountPaise: String = "0",
    val amountFormatted: String = "₹0.00",
    val direction: String = "DEBIT",
    val type: String = "EXPENSE",
    val transactionDate: String = "",
    val description: String = "",
    val merchant: String? = null,
    val categoryId: String? = null,
    val categoryName: String = "Uncategorized",
    val paymentMethod: String = "UPI",
    val referenceNumber: String? = null,
    val notes: String? = null,
    val isReversal: Boolean = false,
    val isTransfer: Boolean = false
)

data class PeriodSummaryDto(
    val totalIncomePaise: String = "0",
    val totalIncomeFormatted: String = "₹0.00",
    val totalExpensePaise: String = "0",
    val totalExpenseFormatted: String = "₹0.00",
    val netFlowPaise: String = "0",
    val netFlowFormatted: String = "₹0.00",
    val totalTransferFormatted: String = "₹0.00",
    val savingsRatePercentage: Double = 0.0
)

data class PaginationDto(
    val totalCount: Int = 0,
    val page: Int = 1,
    val limit: Int = 20,
    val totalPages: Int = 1,
    val hasMore: Boolean = false
)

data class TransactionsListDataDto(
    val items: List<TransactionItemDto> = emptyList(),
    val summary: PeriodSummaryDto? = null,
    val pagination: PaginationDto = PaginationDto()
)

data class CreateTransactionRequest(
    val accountId: String,
    val amount: String,
    val direction: String,
    val type: String,
    val transactionDate: String,
    val description: String,
    val merchant: String? = null,
    val categoryId: String? = null,
    val paymentMethod: String = "UPI",
    val notes: String? = null
)

data class UpdateTransactionRequest(
    val accountId: String? = null,
    val description: String,
    val merchant: String? = null,
    val categoryId: String? = null,
    val notes: String? = null
)

data class ReverseTransactionRequest(
    val reason: String = "Reversed via Android app"
)

data class MobileSettingsDto(
    val defaultUpiAccountId: String? = null
)

data class CreateTransferRequest(
    val sourceAccountId: String,
    val destinationAccountId: String,
    val amount: String,
    val fee: String = "0",
    val transferDate: String,
    val notes: String? = null
)

// ---------------------------------------------------------------------------
// WEALTH & INSIGHTS DTOs
// ---------------------------------------------------------------------------
data class GoldSummaryDto(
    val totalGrams: Double = 0.0,
    val valuationFormatted: String = "₹0.00",
    val holdingsCount: Int = 0
)

data class InvestmentSummaryDto(
    val investedFormatted: String = "₹0.00",
    val valuationFormatted: String = "₹0.00",
    val gainLossFormatted: String = "₹0.00",
    val holdingsCount: Int = 0
)

data class FdSummaryDto(
    val principalFormatted: String = "₹0.00",
    val accruedInterestFormatted: String = "₹0.00",
    val totalValueFormatted: String = "₹0.00",
    val activeCount: Int = 0
)

data class LiabilitySummaryDto(
    val totalOutstandingFormatted: String = "₹0.00",
    val activeLoansCount: Int = 0
)

data class AllocationItemDto(
    val category: String,
    val valueFormatted: String = "₹0.00",
    val percentage: Double = 0.0
)

data class WealthOverviewDto(
    val netWorth: FormattedMoneyDto = FormattedMoneyDto(),
    val grossAssets: FormattedMoneyDto = FormattedMoneyDto(),
    val totalLiabilities: FormattedMoneyDto = FormattedMoneyDto(),
    val goldSummary: GoldSummaryDto = GoldSummaryDto(),
    val investmentSummary: InvestmentSummaryDto = InvestmentSummaryDto(),
    val fdSummary: FdSummaryDto = FdSummaryDto(),
    val liabilitySummary: LiabilitySummaryDto = LiabilitySummaryDto(),
    val allocation: List<AllocationItemDto> = emptyList()
)

data class InsightItemDto(
    val id: String,
    val severity: String = "TIP",
    val category: String = "SAVINGS",
    val title: String = "",
    val description: String = "",
    val actionableRecommendation: String? = null
)

data class FinancialHealthReportDto(
    val healthScore: Int = 50,
    val scoreBand: String = "GOOD",
    val runwayMonths: Double = 0.0,
    val savingsRatePercentage: Double = 0.0,
    val debtToAssetPercentage: Double = 0.0,
    val totalRecurringFormatted: String = "₹0.00",
    val insights: List<InsightItemDto> = emptyList()
)

// ---------------------------------------------------------------------------
// FULL WEALTH CRUD, ANALYTICS & STATEMENT IMPORT DTOs
// ---------------------------------------------------------------------------
data class AssetItemDto(
    val id: String,
    val name: String,
    val type: String = "GOLD",
    val purchaseDate: String = "",
    val purchasePricePaise: String = "0",
    val purchasePriceFormatted: String = "₹0.00",
    val currentValuationPaise: String = "0",
    val currentValuationFormatted: String = "₹0.00",
    val gainLossFormatted: String = "₹0.00",
    val returnPercentage: Double = 0.0,
    val goldWeightGrams: Double? = null,
    val goldPurityKarat: Int? = null,
    val pricePerGramFormatted: String? = null,
    val notes: String? = null
)

data class CreateAssetRequest(
    val name: String,
    val type: String,
    val purchaseDate: String,
    val purchasePricePaise: String,
    val currentValuationPaise: String? = null,
    val goldWeightGrams: Double? = null,
    val goldPurityKarat: Int? = null,
    val notes: String? = null
)

data class UpdateAssetValuationRequest(
    val newValuationPaise: String,
    val notes: String? = null
)

data class FixedDepositItemDto(
    val id: String,
    val bankName: String,
    val fdNumber: String? = null,
    val principalPaise: String = "0",
    val principalFormatted: String = "₹0.00",
    val interestRate: Double = 0.0,
    val compoundingFrequency: String = "QUARTERLY",
    val startDate: String = "",
    val maturityDate: String = "",
    val maturityAmountFormatted: String = "₹0.00",
    val accruedInterestFormatted: String = "₹0.00",
    val accruedValueFormatted: String = "₹0.00",
    val progressPercentage: Int = 0,
    val status: String = "ACTIVE",
    val notes: String? = null
)

data class CreateFdRequest(
    val bankName: String,
    val fdNumber: String? = null,
    val bankAccountId: String? = null,
    val principalPaise: String,
    val interestRate: Double,
    val compoundingFrequency: String = "QUARTERLY",
    val startDate: String,
    val maturityDate: String,
    val notes: String? = null
)

data class UpdateFdStatusRequest(
    val status: String
)

data class InvestmentItemDto(
    val id: String,
    val name: String,
    val symbol: String? = null,
    val type: String = "MUTUAL_FUND",
    val units: Double = 0.0,
    val averageBuyPriceFormatted: String = "₹0.00",
    val totalInvestedFormatted: String = "₹0.00",
    val currentValuationPaise: String = "0",
    val currentValuationFormatted: String = "₹0.00",
    val gainLossFormatted: String = "₹0.00",
    val returnPercentage: Double = 0.0,
    val notes: String? = null
)

data class CreateInvestmentRequest(
    val name: String,
    val symbol: String? = null,
    val type: String,
    val units: Double,
    val averageBuyPricePaise: String,
    val currentValuationPaise: String? = null,
    val notes: String? = null
)

data class RecordInvestmentTxRequest(
    val type: String, // BUY | SELL | DIVIDEND
    val units: Double,
    val unitPricePaise: String,
    val notes: String? = null
)

data class UpdateInvestmentValuationRequest(
    val currentValuationPaise: String
)

data class LiabilityItemDto(
    val id: String,
    val lender: String,
    val type: String = "PERSONAL_LOAN",
    val originalPrincipalFormatted: String = "₹0.00",
    val currentOutstandingPaise: String = "0",
    val currentOutstandingFormatted: String = "₹0.00",
    val paidOffFormatted: String = "₹0.00",
    val payoffPercentage: Double = 0.0,
    val interestRate: Double = 0.0,
    val emiFormatted: String? = null,
    val startDate: String = "",
    val dueDayOfMonth: Int? = null,
    val notes: String? = null
)

data class CreateLiabilityRequest(
    val lender: String,
    val type: String,
    val originalPrincipalPaise: String,
    val currentOutstandingPaise: String? = null,
    val interestRate: Double,
    val emiPaise: String? = null,
    val startDate: String,
    val dueDayOfMonth: Int? = null,
    val notes: String? = null
)

data class RecordLiabilityPaymentRequest(
    val principalPaise: String,
    val interestPaise: String,
    val notes: String? = null
)

data class CategoryBreakdownItemDto(
    val categoryId: String? = null,
    val categoryName: String = "Uncategorized",
    val totalFormatted: String = "₹0.00",
    val percentage: Double = 0.0,
    val transactionCount: Int = 0
)

data class CategoryBreakdownResponseDto(
    val categories: List<CategoryBreakdownItemDto> = emptyList(),
    val totalExpensePaise: String = "0",
    val totalExpenseFormatted: String = "₹0.00"
)

data class StatementPreviewRowDto(
    val index: Int = 0,
    val date: String = "",
    val description: String = "",
    val direction: String = "DEBIT",
    val amountFormatted: String = "₹0.00",
    val suggestedCategoryName: String = "Uncategorized",
    val isDuplicate: Boolean = false
)

data class StatementImportPreviewDto(
    val importId: String,
    val fileName: String = "",
    val detectedBank: String = "",
    val accountNickname: String = "",
    val totalRows: Int = 0,
    val newRowsCount: Int = 0,
    val duplicateRowsCount: Int = 0,
    val totalDebitFormatted: String = "₹0.00",
    val totalCreditFormatted: String = "₹0.00",
    val previewRows: List<StatementPreviewRowDto> = emptyList()
)

// ---------------------------------------------------------------------------
// RETROFIT SERVICE
// ---------------------------------------------------------------------------
interface WealthOsApiService {

    @POST("api/v1/auth/login")
    suspend fun login(
        @Body request: LoginRequest
    ): Response<GenericApiResponse<LoginResponseData>>

    @POST("api/v1/mobile/devices/register")
    suspend fun registerDevice(
        @Header("Authorization") authToken: String,
        @Body request: RegisterDeviceRequest
    ): Response<GenericApiResponse<Any>>

    @POST("api/v1/mobile/sync")
    suspend fun syncBatch(
        @Header("Authorization") authToken: String,
        @Body request: BatchSyncRequest
    ): Response<BatchSyncResponse>

    @GET("api/v1/dashboard/overview")
    suspend fun getDashboardOverview(
        @Header("Authorization") authToken: String
    ): Response<GenericApiResponse<DashboardOverviewDto>>

    @GET("api/v1/accounts")
    suspend fun listAccounts(
        @Header("Authorization") authToken: String
    ): Response<GenericApiResponse<List<BankAccountDto>>>

    @POST("api/v1/accounts")
    suspend fun createAccount(
        @Header("Authorization") authToken: String,
        @Body request: CreateAccountRequest
    ): Response<GenericApiResponse<BankAccountDto>>

    @PATCH("api/v1/accounts/{id}")
    suspend fun updateAccount(
        @Header("Authorization") authToken: String,
        @Path("id") accountId: String,
        @Body request: UpdateAccountRequest
    ): Response<GenericApiResponse<BankAccountDto>>

    @POST("api/v1/accounts/{id}/deactivate")
    suspend fun deactivateAccount(
        @Header("Authorization") authToken: String,
        @Path("id") accountId: String
    ): Response<GenericApiResponse<Any>>

    @POST("api/v1/accounts/{id}/close")
    suspend fun closeAccount(
        @Header("Authorization") authToken: String,
        @Path("id") accountId: String
    ): Response<GenericApiResponse<Any>>

    @DELETE("api/v1/accounts/{id}")
    suspend fun deleteAccount(
        @Header("Authorization") authToken: String,
        @Path("id") accountId: String
    ): Response<GenericApiResponse<Any>>

    @POST("api/v1/accounts/fresh-start")
    suspend fun freshStartReset(
        @Header("Authorization") authToken: String,
        @Body request: FreshStartRequest
    ): Response<GenericApiResponse<Any>>

    @GET("api/v1/transactions")
    suspend fun listTransactions(
        @Header("Authorization") authToken: String,
        @Query("page") page: Int = 1,
        @Query("limit") limit: Int = 30,
        @Query("startDate") startDate: String? = null,
        @Query("endDate") endDate: String? = null,
        @Query("accountId") accountId: String? = null,
        @Query("categoryId") categoryId: String? = null,
        @Query("type") type: String? = null,
        @Query("search") search: String? = null
    ): Response<GenericApiResponse<TransactionsListDataDto>>

    @POST("api/v1/transactions")
    suspend fun createTransaction(
        @Header("Authorization") authToken: String,
        @Body request: CreateTransactionRequest
    ): Response<GenericApiResponse<Any>>

    @PATCH("api/v1/transactions/{id}")
    suspend fun updateTransaction(
        @Header("Authorization") authToken: String,
        @Path("id") transactionId: String,
        @Body request: UpdateTransactionRequest
    ): Response<GenericApiResponse<Any>>

    @POST("api/v1/transactions/{id}/reverse")
    suspend fun reverseTransaction(
        @Header("Authorization") authToken: String,
        @Path("id") transactionId: String,
        @Body request: ReverseTransactionRequest = ReverseTransactionRequest()
    ): Response<GenericApiResponse<Any>>

    @DELETE("api/v1/transactions/{id}")
    suspend fun deleteTransaction(
        @Header("Authorization") authToken: String,
        @Path("id") transactionId: String
    ): Response<GenericApiResponse<Any>>

    @GET("api/v1/mobile/settings")
    suspend fun getMobileSettings(
        @Header("Authorization") authToken: String
    ): Response<GenericApiResponse<MobileSettingsDto>>

    @retrofit2.http.PUT("api/v1/mobile/settings")
    suspend fun updateMobileSettings(
        @Header("Authorization") authToken: String,
        @Body request: MobileSettingsDto
    ): Response<GenericApiResponse<MobileSettingsDto>>

    @POST("api/v1/transfers")
    suspend fun createTransfer(
        @Header("Authorization") authToken: String,
        @Body request: CreateTransferRequest
    ): Response<GenericApiResponse<Any>>

    @GET("api/v1/categories")
    suspend fun listCategories(
        @Header("Authorization") authToken: String
    ): Response<GenericApiResponse<List<CategoryDto>>>

    @GET("api/v1/wealth/overview")
    suspend fun getWealthOverview(
        @Header("Authorization") authToken: String
    ): Response<GenericApiResponse<WealthOverviewDto>>

    @GET("api/v1/insights")
    suspend fun getInsights(
        @Header("Authorization") authToken: String
    ): Response<GenericApiResponse<FinancialHealthReportDto>>

    @GET("api/v1/analytics/category-breakdown")
    suspend fun getCategoryBreakdown(
        @Header("Authorization") authToken: String,
        @Query("timeframe") timeframe: String = "1M"
    ): Response<GenericApiResponse<CategoryBreakdownResponseDto>>

    // Assets & Gold
    @GET("api/v1/wealth/assets")
    suspend fun listAssets(
        @Header("Authorization") authToken: String
    ): Response<GenericApiResponse<List<AssetItemDto>>>

    @POST("api/v1/wealth/assets")
    suspend fun createAsset(
        @Header("Authorization") authToken: String,
        @Body request: CreateAssetRequest
    ): Response<GenericApiResponse<AssetItemDto>>

    @POST("api/v1/wealth/assets/{id}/valuations")
    suspend fun updateAssetValuation(
        @Header("Authorization") authToken: String,
        @Path("id") assetId: String,
        @Body request: UpdateAssetValuationRequest
    ): Response<GenericApiResponse<AssetItemDto>>

    @DELETE("api/v1/wealth/assets/{id}")
    suspend fun deleteAsset(
        @Header("Authorization") authToken: String,
        @Path("id") assetId: String
    ): Response<GenericApiResponse<Any>>

    // Fixed Deposits
    @GET("api/v1/wealth/fixed-deposits")
    suspend fun listFixedDeposits(
        @Header("Authorization") authToken: String
    ): Response<GenericApiResponse<List<FixedDepositItemDto>>>

    @POST("api/v1/wealth/fixed-deposits")
    suspend fun createFixedDeposit(
        @Header("Authorization") authToken: String,
        @Body request: CreateFdRequest
    ): Response<GenericApiResponse<FixedDepositItemDto>>

    @POST("api/v1/wealth/fixed-deposits/{id}/status")
    suspend fun updateFdStatus(
        @Header("Authorization") authToken: String,
        @Path("id") fdId: String,
        @Body request: UpdateFdStatusRequest
    ): Response<GenericApiResponse<FixedDepositItemDto>>

    @DELETE("api/v1/wealth/fixed-deposits/{id}")
    suspend fun deleteFixedDeposit(
        @Header("Authorization") authToken: String,
        @Path("id") fdId: String
    ): Response<GenericApiResponse<Any>>

    // Equities & Mutual Funds
    @GET("api/v1/wealth/investments")
    suspend fun listInvestments(
        @Header("Authorization") authToken: String
    ): Response<GenericApiResponse<List<InvestmentItemDto>>>

    @POST("api/v1/wealth/investments")
    suspend fun createInvestment(
        @Header("Authorization") authToken: String,
        @Body request: CreateInvestmentRequest
    ): Response<GenericApiResponse<InvestmentItemDto>>

    @POST("api/v1/wealth/investments/{id}/transactions")
    suspend fun recordInvestmentTransaction(
        @Header("Authorization") authToken: String,
        @Path("id") investmentId: String,
        @Body request: RecordInvestmentTxRequest
    ): Response<GenericApiResponse<InvestmentItemDto>>

    @PATCH("api/v1/wealth/investments/{id}/valuation")
    suspend fun updateInvestmentValuation(
        @Header("Authorization") authToken: String,
        @Path("id") investmentId: String,
        @Body request: UpdateInvestmentValuationRequest
    ): Response<GenericApiResponse<InvestmentItemDto>>

    @DELETE("api/v1/wealth/investments/{id}")
    suspend fun deleteInvestment(
        @Header("Authorization") authToken: String,
        @Path("id") investmentId: String
    ): Response<GenericApiResponse<Any>>

    // Liabilities & Loans
    @GET("api/v1/wealth/liabilities")
    suspend fun listLiabilities(
        @Header("Authorization") authToken: String
    ): Response<GenericApiResponse<List<LiabilityItemDto>>>

    @POST("api/v1/wealth/liabilities")
    suspend fun createLiability(
        @Header("Authorization") authToken: String,
        @Body request: CreateLiabilityRequest
    ): Response<GenericApiResponse<LiabilityItemDto>>

    @POST("api/v1/wealth/liabilities/{id}/payments")
    suspend fun recordLiabilityPayment(
        @Header("Authorization") authToken: String,
        @Path("id") liabilityId: String,
        @Body request: RecordLiabilityPaymentRequest
    ): Response<GenericApiResponse<LiabilityItemDto>>

    @DELETE("api/v1/wealth/liabilities/{id}")
    suspend fun deleteLiability(
        @Header("Authorization") authToken: String,
        @Path("id") liabilityId: String
    ): Response<GenericApiResponse<Any>>

    // Statement Import
    @Multipart
    @POST("api/v1/imports/statements")
    suspend fun uploadStatementForPreview(
        @Header("Authorization") authToken: String,
        @Part("accountId") accountId: RequestBody,
        @Part statement: MultipartBody.Part
    ): Response<GenericApiResponse<StatementImportPreviewDto>>

    @POST("api/v1/imports/{id}/confirm")
    suspend fun confirmStatementImport(
        @Header("Authorization") authToken: String,
        @Path("id") importId: String
    ): Response<GenericApiResponse<Any>>
}

object ApiClient {
    const val DEFAULT_BASE_URL = "https://personal-wealth-os-api.onrender.com/"

    fun normalizeBaseUrl(rawUrl: String): String {
        val trimmed = rawUrl.trim()
        if (trimmed.isEmpty()) return DEFAULT_BASE_URL
        return if (trimmed.endsWith("/")) trimmed else "$trimmed/"
    }

    fun create(baseUrl: String = DEFAULT_BASE_URL): WealthOsApiService {
        val logging = HttpLoggingInterceptor().apply {
            level = HttpLoggingInterceptor.Level.BODY
        }

        val okHttpClient = OkHttpClient.Builder()
            .addInterceptor(logging)
            .connectTimeout(45, TimeUnit.SECONDS)
            .readTimeout(45, TimeUnit.SECONDS)
            .writeTimeout(45, TimeUnit.SECONDS)
            .build()

        val moshi = Moshi.Builder()
            .add(KotlinJsonAdapterFactory())
            .build()

        return Retrofit.Builder()
            .baseUrl(normalizeBaseUrl(baseUrl))
            .client(okHttpClient)
            .addConverterFactory(MoshiConverterFactory.create(moshi))
            .build()
            .create(WealthOsApiService::class.java)
    }
}
