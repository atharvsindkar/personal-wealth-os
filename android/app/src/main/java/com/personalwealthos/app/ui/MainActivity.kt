package com.personalwealthos.app.ui

import android.Manifest
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.core.content.ContextCompat
import androidx.work.Constraints
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.WorkManager
import com.personalwealthos.app.data.local.AppDatabase
import com.personalwealthos.app.data.local.TransactionEntity
import com.personalwealthos.app.service.TransactionSyncWorker
import com.personalwealthos.app.ui.screens.HomeScreen
import com.personalwealthos.app.ui.screens.PermissionsSetupScreen
import com.personalwealthos.app.ui.screens.SettingsScreen
import com.personalwealthos.app.ui.screens.TransactionQueueScreen
import com.personalwealthos.app.ui.theme.WealthOsTheme
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import java.util.UUID

class MainActivity : ComponentActivity() {

    private var hasSmsPermission by mutableStateOf(false)
    private var hasNotificationAccess by mutableStateOf(false)

    private val requestSmsLauncher = registerForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { isGranted ->
        hasSmsPermission = isGranted
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        ensureDeviceFingerprint()
        checkPermissions()

        val database = AppDatabase.getInstance(this)

        setContent {
            WealthOsTheme {
                var currentTab by remember { mutableStateOf("home") }
                val transactions by database.transactionDao().getAllTransactionsFlow()
                    .collectAsState(initial = emptyList())
                val pendingCount by database.transactionDao().getPendingCountFlow()
                    .collectAsState(initial = 0)

                val prefs = getSharedPreferences("wealth_os_prefs", Context.MODE_PRIVATE)
                val serverUrl = remember { mutableStateOf(prefs.getString("server_url", "http://10.0.2.2:5000/") ?: "http://10.0.2.2:5000/") }
                val fingerprint = remember { prefs.getString("device_fingerprint", "default-fingerprint") ?: "default-fingerprint" }

                Scaffold(
                    bottomBar = {
                        NavigationBar {
                            NavigationBarItem(
                                selected = currentTab == "home",
                                onClick = { currentTab = "home" },
                                icon = { Icon(Icons.Default.Dashboard, contentDescription = "Home") },
                                label = { Text("Home") }
                            )
                            NavigationBarItem(
                                selected = currentTab == "queue",
                                onClick = { currentTab = "queue" },
                                icon = {
                                    BadgedBox(
                                        badge = {
                                            if (pendingCount > 0) {
                                                Badge { Text(pendingCount.toString()) }
                                            }
                                        }
                                    ) {
                                        Icon(Icons.Default.ListAlt, contentDescription = "Queue")
                                    }
                                },
                                label = { Text("Queue") }
                            )
                            NavigationBarItem(
                                selected = currentTab == "permissions",
                                onClick = { currentTab = "permissions" },
                                icon = { Icon(Icons.Default.Security, contentDescription = "Permissions") },
                                label = { Text("Permissions") }
                            )
                            NavigationBarItem(
                                selected = currentTab == "settings",
                                onClick = { currentTab = "settings" },
                                icon = { Icon(Icons.Default.Settings, contentDescription = "Settings") },
                                label = { Text("Settings") }
                            )
                        }
                    }
                ) { innerPadding ->
                    Surface(
                        modifier = Modifier
                            .fillMaxSize()
                            .padding(innerPadding)
                    ) {
                        when (currentTab) {
                            "home" -> HomeScreen(
                                pendingCount = pendingCount,
                                lastSyncTime = "Just now",
                                isSmsEnabled = hasSmsPermission,
                                isNotificationEnabled = hasNotificationAccess,
                                onSyncNowClick = { triggerManualSync() },
                                onNavigateQueue = { currentTab = "queue" },
                                onNavigatePermissions = { currentTab = "permissions" }
                            )
                            "queue" -> TransactionQueueScreen(
                                transactions = transactions,
                                onSyncNowClick = { triggerManualSync() }
                            )
                            "permissions" -> PermissionsSetupScreen(
                                isNotificationGranted = hasNotificationAccess,
                                isSmsGranted = hasSmsPermission,
                                onRequestNotificationAccess = { openNotificationAccessSettings() },
                                onRequestSmsPermission = { requestSmsPermission() }
                            )
                            "settings" -> SettingsScreen(
                                currentServerUrl = serverUrl.value,
                                deviceFingerprint = fingerprint,
                                onSaveServerUrl = { newUrl ->
                                    prefs.edit().putString("server_url", newUrl).apply()
                                    serverUrl.value = newUrl
                                    Toast.makeText(this, "Server URL updated", Toast.LENGTH_SHORT).show()
                                },
                                onClearQueue = {
                                    val scope = kotlinx.coroutines.CoroutineScope(Dispatchers.IO)
                                    scope.launch {
                                        database.transactionDao().pruneOldSynced(System.currentTimeMillis())
                                    }
                                }
                            )
                        }
                    }
                }
            }
        }
    }

    override fun onResume() {
        super.onResume()
        checkPermissions()
    }

    private fun checkPermissions() {
        hasSmsPermission = ContextCompat.checkSelfPermission(
            this,
            Manifest.permission.RECEIVE_SMS
        ) == PackageManager.PERMISSION_GRANTED

        val notificationListeners = Settings.Secure.getString(
            contentResolver,
            "enabled_notification_listeners"
        ) ?: ""
        hasNotificationAccess = notificationListeners.contains(packageName)
    }

    private fun requestSmsPermission() {
        requestSmsLauncher.launch(Manifest.permission.RECEIVE_SMS)
    }

    private fun openNotificationAccessSettings() {
        val intent = Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS)
        startActivity(intent)
    }

    private fun triggerManualSync() {
        val constraints = Constraints.Builder()
            .setRequiredNetworkType(NetworkType.CONNECTED)
            .build()

        val syncRequest = OneTimeWorkRequestBuilder<TransactionSyncWorker>()
            .setConstraints(constraints)
            .build()

        WorkManager.getInstance(this).enqueue(syncRequest)
        Toast.makeText(this, "Sync job enqueued with WorkManager", Toast.LENGTH_SHORT).show()
    }

    private fun ensureDeviceFingerprint() {
        val prefs = getSharedPreferences("wealth_os_prefs", Context.MODE_PRIVATE)
        if (!prefs.contains("device_fingerprint")) {
            val randomFingerprint = "dev_" + UUID.randomUUID().toString().replace("-", "")
            prefs.edit().putString("device_fingerprint", randomFingerprint).apply()
        }
    }
}
