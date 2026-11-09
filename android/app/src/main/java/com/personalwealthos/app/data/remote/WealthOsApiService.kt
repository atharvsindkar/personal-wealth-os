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
    private const val DEFAULT_BASE_URL = "http://10.0.2.2:5000/" // Android Emulator loopback to host backend

    fun create(baseUrl: String = DEFAULT_BASE_URL): WealthOsApiService {
        val logging = HttpLoggingInterceptor().apply {
            level = HttpLoggingInterceptor.Level.BODY
        }

        val okHttpClient = OkHttpClient.Builder()
            .addInterceptor(logging)
            .connectTimeout(30, TimeUnit.SECONDS)
            .readTimeout(30, TimeUnit.SECONDS)
            .build()

        val moshi = Moshi.Builder()
            .add(KotlinJsonAdapterFactory())
            .build()

        return Retrofit.Builder()
            .baseUrl(baseUrl)
            .client(okHttpClient)
            .addConverterFactory(MoshiConverterFactory.create(moshi))
            .build()
            .create(WealthOsApiService::class.java)
    }
}
