package com.personalwealthos.app.data.remote

import com.squareup.moshi.Moshi
import com.squareup.moshi.kotlin.reflect.KotlinJsonAdapterFactory
import okhttp3.OkHttpClient
import okhttp3.logging.HttpLoggingInterceptor
import retrofit2.Response
import retrofit2.Retrofit
import retrofit2.converter.moshi.MoshiConverterFactory
import retrofit2.http.Body
import retrofit2.http.DELETE
import retrofit2.http.GET
import retrofit2.http.Header
import retrofit2.http.PATCH
import retrofit2.http.POST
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
    val description: String,
    val merchant: String? = null,
    val categoryId: String? = null,
    val notes: String? = null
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
