package com.personalwealthos.app.data.remote

import com.squareup.moshi.Moshi
import com.squareup.moshi.kotlin.reflect.KotlinJsonAdapterFactory
import okhttp3.OkHttpClient
import okhttp3.logging.HttpLoggingInterceptor
import retrofit2.Response
import retrofit2.Retrofit
import retrofit2.converter.moshi.MoshiConverterFactory
import retrofit2.http.Body
import retrofit2.http.GET
import retrofit2.http.Header
import retrofit2.http.POST
import java.util.concurrent.TimeUnit

// Remote DTOs
data class LoginRequest(
    val email: String,
    val password: String
)

data class UserDto(
    val id: String,
    val email: String,
    val name: String?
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
    val amount: String, // Amount formatted as string e.g. "450.00"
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
    val status: String, // SYNCED, DUPLICATE, FAILED
    val transactionId: String?,
    val reason: String?
)

data class BatchSyncResponse(
    val success: Boolean,
    val message: String?,
    val data: BatchSyncData?
)

data class BatchSyncData(
    val syncedCount: Int,
    val duplicateCount: Int,
    val totalReceived: Int,
    val results: List<SyncResultDto>
)

data class GenericApiResponse<T>(
    val success: Boolean,
    val message: String?,
    val data: T?
)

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

    @GET("api/v1/mobile/sync/status")
    suspend fun getSyncStatus(
        @Header("Authorization") authToken: String
    ): Response<GenericApiResponse<Any>>
}

object ApiClient {
    const val DEFAULT_BASE_URL = "https://personal-wealth-os-api.onrender.com/"
    const val DEFAULT_WEB_URL = "https://personal-wealth-os-web.onrender.com/"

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
