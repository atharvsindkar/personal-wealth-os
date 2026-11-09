package com.personalwealthos.app

import android.app.Application
import androidx.work.Constraints
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.NetworkType
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import com.personalwealthos.app.service.TransactionSyncWorker
import java.util.concurrent.TimeUnit

class WealthOsApp : Application() {

    override fun onCreate() {
        super.onCreate()
        setupPeriodicSyncWorker()
    }

    private fun setupPeriodicSyncWorker() {
        val constraints = Constraints.Builder()
            .setRequiredNetworkType(NetworkType.CONNECTED)
            .build()

        val periodicSync = PeriodicWorkRequestBuilder<TransactionSyncWorker>(
            15, TimeUnit.MINUTES,
            5, TimeUnit.MINUTES
        )
            .setConstraints(constraints)
            .build()

        WorkManager.getInstance(this).enqueueUniquePeriodicWork(
            "PeriodicWealthSyncWork",
            ExistingPeriodicWorkPolicy.KEEP,
            periodicSync
        )
    }
}
