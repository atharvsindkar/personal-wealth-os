package com.personalwealthos.app.ui

import android.Manifest
import android.content.Context
import android.content.Intent
import android.content.SharedPreferences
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
import androidx.compose.ui.unit.sp
import androidx.core.content.ContextCompat
import androidx.lifecycle.lifecycleScope
import androidx.work.Constraints
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.WorkManager
import com.personalwealthos.app.data.local.AppDatabase
import com.personalwealthos.app.data.remote.ApiClient
import com.personalwealthos.app.data.remote.LoginRequest
import com.personalwealthos.app.data.remote.RegisterDeviceRequest
import com.personalwealthos.app.service.SmsInboxScanner
import com.personalwealthos.app.service.TransactionSyncWorker
import com.personalwealthos.app.ui.screens.DashboardWebScreen
import com.personalwealthos.app.ui.screens.HomeScreen
import com.personalwealthos.app.ui.screens.PermissionsSetupScreen
import com.personalwealthos.app.ui.screens.SettingsScreen
import com.personalwealthos.app.ui.screens.TransactionQueueScreen
import com.personalwealthos.app.ui.theme.WealthOsTheme
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.UUID

class MainActivity : ComponentActivity() {

    private var hasSmsPermission by mutableStateOf(false)
    private var hasNotificationAccess by mutableStateOf(false)

    private val requestSmsLauncher = registerForActivityResult(
        ActivityResultContracts.RequestMultiplePermissions()
    ) { results ->
        val receiveGranted = results[Manifest.permission.RECEIVE_SMS] == true
        val readGranted = results[Manifest.permission.READ_SMS] == true
        hasSmsPermission = receiveGranted && readGranted
        if (readGranted) {
            scanSmsInbox(triggerSyncAfter = true)
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        ensureDeviceFingerprint()
        checkPermissions()

        val database = AppDatabase.getInstance(this)
        val prefs = getSharedPreferences("wealth_os_prefs", Context.MODE_PRIVATE)
        SmsInboxScanner.getOrInitSyncStartEpoch(prefs)

        // If SMS permission already granted, check for new SMS since sync_start_epoch on app launch
        if (hasSmsPermission) {
            scanSmsInbox(triggerSyncAfter = false)
        }

        setContent {
            WealthOsTheme {
                var currentTab by remember { mutableStateOf("dashboard") }
                val transactions by database.transactionDao().getAllTransactionsFlow()
                    .collectAsState(initial = emptyList())
                val pendingCount by database.transactionDao().getPendingCountFlow()
                    .collectAsState(initial = 0)
                val failedCount by database.transactionDao().getFailedCountFlow()
                    .collectAsState(initial = 0)

                var serverUrl by remember {
                    mutableStateOf(
                        prefs.getString("server_url", ApiClient.DEFAULT_BASE_URL) ?: ApiClient.DEFAULT_BASE_URL
                    )
                }
                var webUrl by remember {
                    mutableStateOf(
                        prefs.getString("web_url", ApiClient.DEFAULT_WEB_URL) ?: ApiClient.DEFAULT_WEB_URL
                    )
                }
                var authToken by remember { mutableStateOf(prefs.getString("auth_token", null)) }
                var loggedInEmail by remember { mutableStateOf(prefs.getString("user_email", null)) }
                var lastSyncStatus by remember {
                    mutableStateOf(
                        prefs.getString("last_sync_status", "Ready to sync") ?: "Ready to sync"
                    )
                }
                var lastSyncEpoch by remember {
                    mutableLongStateOf(prefs.getLong("last_sync_epoch", 0L))
                }
                var syncStartEpoch by remember {
                    mutableLongStateOf(SmsInboxScanner.getOrInitSyncStartEpoch(prefs))
                }
                var authErrorMessage by remember { mutableStateOf<String?>(null) }
                var isLoggingIn by remember { mutableStateOf(false) }
                var dashboardReloadTrigger by remember { mutableIntStateOf(0) }

                val fingerprint = remember {
                    prefs.getString("device_fingerprint", "default-fingerprint") ?: "default-fingerprint"
                }

                // Listen for background worker updates in SharedPreferences
                DisposableEffect(prefs) {
                    val listener = SharedPreferences.OnSharedPreferenceChangeListener { sp, key ->
                        when (key) {
                            "auth_token" -> authToken = sp.getString("auth_token", null)
                            "user_email" -> loggedInEmail = sp.getString("user_email", null)
                            "last_sync_status" -> lastSyncStatus = sp.getString("last_sync_status", "Ready") ?: "Ready"
                            "sync_start_epoch" -> syncStartEpoch = sp.getLong("sync_start_epoch", 0L)
                            "last_sync_epoch" -> {
                                lastSyncEpoch = sp.getLong("last_sync_epoch", 0L)
                                dashboardReloadTrigger++
                            }
                        }
                    }
                    prefs.registerOnSharedPreferenceChangeListener(listener)
                    onDispose { prefs.unregisterOnSharedPreferenceChangeListener(listener) }
                }

                val lastSyncTimeText = remember(lastSyncEpoch) {
                    if (lastSyncEpoch <= 0L) "Never"
                    else SimpleDateFormat("dd MMM, hh:mm a", Locale.getDefault()).format(Date(lastSyncEpoch))
                }
                val syncStartText = remember(syncStartEpoch) {
                    SimpleDateFormat("dd MMM yyyy, hh:mm a", Locale.getDefault()).format(Date(syncStartEpoch))
                }

                Scaffold(
                    bottomBar = {
                        NavigationBar {
                            NavigationBarItem(
                                selected = currentTab == "dashboard",
                                onClick = { currentTab = "dashboard" },
                                icon = { Icon(Icons.Default.AccountBalance, contentDescription = "Dashboard") },
                                label = { Text("Dashboard", fontSize = 10.sp, maxLines = 1) }
                            )
                            NavigationBarItem(
                                selected = currentTab == "collector",
                                onClick = { currentTab = "collector" },
                                icon = { Icon(Icons.Default.Sensors, contentDescription = "Collector") },
                                label = { Text("Collector", fontSize = 10.sp, maxLines = 1) }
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
                                label = { Text("Queue", fontSize = 10.sp, maxLines = 1) }
                            )
                            NavigationBarItem(
                                selected = currentTab == "permissions",
                                onClick = { currentTab = "permissions" },
                                icon = { Icon(Icons.Default.Security, contentDescription = "Permissions") },
                                label = { Text("Perms", fontSize = 10.sp, maxLines = 1) }
                            )
                            NavigationBarItem(
                                selected = currentTab == "settings",
                                onClick = { currentTab = "settings" },
                                icon = { Icon(Icons.Default.Settings, contentDescription = "Settings") },
                                label = { Text("Settings", fontSize = 10.sp, maxLines = 1) }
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
                            "dashboard" -> DashboardWebScreen(
                                webUrl = webUrl,
                                authToken = authToken,
                                reloadTrigger = dashboardReloadTrigger
                            )
                            "collector" -> HomeScreen(
                                pendingCount = pendingCount,
                                failedCount = failedCount,
                                lastSyncTime = lastSyncTimeText,
                                lastSyncStatus = lastSyncStatus,
                                isAuthenticated = !authToken.isNullOrBlank(),
                                isSmsEnabled = hasSmsPermission,
                                isNotificationEnabled = hasNotificationAccess,
                                onSyncNowClick = { triggerManualSync(resetFailed = true) },
                                onScanSmsClick = { scanSmsInbox(triggerSyncAfter = true) },
                                onNavigateQueue = { currentTab = "queue" },
                                onNavigatePermissions = { currentTab = "permissions" },
                                onNavigateSettings = { currentTab = "settings" }
                            )
                            "queue" -> TransactionQueueScreen(
                                transactions = transactions,
                                onSyncNowClick = { triggerManualSync(resetFailed = true) },
                                onEditTransaction = { id, newDesc, newMerchant ->
                                    lifecycleScope.launch(Dispatchers.IO) {
                                        database.transactionDao().updateTransactionDetails(id, newDesc, newMerchant)
                                        withContext(Dispatchers.Main) {
                                            Toast.makeText(this@MainActivity, "Transaction named", Toast.LENGTH_SHORT).show()
                                        }
                                    }
                                }
                            )
                            "permissions" -> PermissionsSetupScreen(
                                isNotificationGranted = hasNotificationAccess,
                                isSmsGranted = hasSmsPermission,
                                onRequestNotificationAccess = { openNotificationAccessSettings() },
                                onRequestSmsPermission = { requestSmsPermission() }
                            )
                            "settings" -> SettingsScreen(
                                currentServerUrl = serverUrl,
                                currentWebUrl = webUrl,
                                deviceFingerprint = fingerprint,
                                syncStartText = syncStartText,
                                isAuthenticated = !authToken.isNullOrBlank(),
                                loggedInEmail = loggedInEmail,
                                authStatusMessage = authErrorMessage,
                                isLoggingIn = isLoggingIn,
                                onLoginSubmit = { emailInput, passwordInput ->
                                    isLoggingIn = true
                                    authErrorMessage = null
                                    lifecycleScope.launch {
                                        val result = performLoginAndRegister(
                                            serverUrl = serverUrl,
                                            email = emailInput,
                                            password = passwordInput,
                                            fingerprint = fingerprint
                                        )
                                        isLoggingIn = false
                                        if (result.first) {
                                            authToken = prefs.getString("auth_token", null)
                                            loggedInEmail = prefs.getString("user_email", null)
                                            dashboardReloadTrigger++
                                            Toast.makeText(
                                                this@MainActivity,
                                                "Connected! Syncing transactions...",
                                                Toast.LENGTH_SHORT
                                            ).show()
                                            triggerManualSync(resetFailed = true)
                                        } else {
                                            authErrorMessage = result.second
                                        }
                                    }
                                },
                                onLogoutClick = {
                                    prefs.edit()
                                        .remove("auth_token")
                                        .remove("user_email")
                                        .putString("last_sync_status", "Signed out")
                                        .apply()
                                    authToken = null
                                    loggedInEmail = null
                                    Toast.makeText(this, "Signed out of Cloud Sync", Toast.LENGTH_SHORT).show()
                                },
                                onSaveUrls = { newApiUrl, newWebUrl ->
                                    val cleanApi = ApiClient.normalizeBaseUrl(newApiUrl)
                                    val cleanWeb = ApiClient.normalizeBaseUrl(newWebUrl)
                                    prefs.edit()
                                        .putString("server_url", cleanApi)
                                        .putString("web_url", cleanWeb)
                                        .apply()
                                    serverUrl = cleanApi
                                    webUrl = cleanWeb
                                    dashboardReloadTrigger++
                                    Toast.makeText(this, "Server & Dashboard URLs saved", Toast.LENGTH_SHORT).show()
                                },
                                onSetFreshStartNow = {
                                    lifecycleScope.launch {
                                        val newEpoch = SmsInboxScanner.resetFreshStartPoint(applicationContext)
                                        syncStartEpoch = newEpoch
                                        Toast.makeText(
                                            this@MainActivity,
                                            "Fresh start set to Now. Past SMS will be ignored.",
                                            Toast.LENGTH_SHORT
                                        ).show()
                                    }
                                },
                                onClearQueue = {
                                    lifecycleScope.launch(Dispatchers.IO) {
                                        database.transactionDao().pruneOldSynced(System.currentTimeMillis())
                                        withContext(Dispatchers.Main) {
                                            Toast.makeText(this@MainActivity, "Synced cache cleared", Toast.LENGTH_SHORT).show()
                                        }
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
        val receiveGranted = ContextCompat.checkSelfPermission(
            this,
            Manifest.permission.RECEIVE_SMS
        ) == PackageManager.PERMISSION_GRANTED
        val readGranted = ContextCompat.checkSelfPermission(
            this,
            Manifest.permission.READ_SMS
        ) == PackageManager.PERMISSION_GRANTED
        hasSmsPermission = receiveGranted && readGranted

        val notificationListeners = Settings.Secure.getString(
            contentResolver,
            "enabled_notification_listeners"
        ) ?: ""
        hasNotificationAccess = notificationListeners.contains(packageName)
    }

    private fun requestSmsPermission() {
        requestSmsLauncher.launch(
            arrayOf(
                Manifest.permission.RECEIVE_SMS,
                Manifest.permission.READ_SMS
            )
        )
    }

    private fun openNotificationAccessSettings() {
        val intent = Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS)
        startActivity(intent)
    }

    private fun scanSmsInbox(triggerSyncAfter: Boolean) {
        if (ContextCompat.checkSelfPermission(this, Manifest.permission.READ_SMS) != PackageManager.PERMISSION_GRANTED) {
            if (triggerSyncAfter) {
                Toast.makeText(this, "Grant SMS permission first in Perms tab", Toast.LENGTH_SHORT).show()
            }
            return
        }

        lifecycleScope.launch {
            val foundCount = SmsInboxScanner.scanRecentSms(applicationContext)
            if (triggerSyncAfter) {
                Toast.makeText(
                    this@MainActivity,
                    if (foundCount > 0) "Detected $foundCount new bank SMS!" else "SMS scan complete (no unseen bank SMS)",
                    Toast.LENGTH_SHORT
                ).show()
                triggerManualSync(resetFailed = true)
            } else if (foundCount > 0) {
                triggerManualSync(resetFailed = false)
            }
        }
    }

    private fun triggerManualSync(resetFailed: Boolean = true) {
        lifecycleScope.launch(Dispatchers.IO) {
            if (resetFailed) {
                AppDatabase.getInstance(applicationContext).transactionDao().resetFailedToPending()
            }

            withContext(Dispatchers.Main) {
                val constraints = Constraints.Builder()
                    .setRequiredNetworkType(NetworkType.CONNECTED)
                    .build()

                val syncRequest = OneTimeWorkRequestBuilder<TransactionSyncWorker>()
                    .setConstraints(constraints)
                    .build()

                WorkManager.getInstance(applicationContext).enqueue(syncRequest)
                if (resetFailed) {
                    Toast.makeText(this@MainActivity, "Syncing with cloud...", Toast.LENGTH_SHORT).show()
                }
            }
        }
    }

    private suspend fun performLoginAndRegister(
        serverUrl: String,
        email: String,
        password: String,
        fingerprint: String
    ): Pair<Boolean, String?> = withContext(Dispatchers.IO) {
        return@withContext try {
            val api = ApiClient.create(serverUrl)
            val loginResp = api.login(LoginRequest(email = email, password = password))

            if (!loginResp.isSuccessful || loginResp.body()?.success != true) {
                val errBody = loginResp.errorBody()?.string()?.take(120)
                val msg = if (loginResp.code() == 401) "Invalid email or password" else "Login failed (${loginResp.code()}): ${errBody ?: loginResp.message()}"
                return@withContext Pair(false, msg)
            }

            val loginData = loginResp.body()?.data
                ?: return@withContext Pair(false, "Empty login response from server")

            val prefs = getSharedPreferences("wealth_os_prefs", Context.MODE_PRIVATE)
            prefs.edit()
                .putString("auth_token", loginData.token)
                .putString("user_email", loginData.user.email)
                .putString("last_sync_status", "Connected — syncing...")
                .apply()

            // Register Android device with backend
            try {
                val androidId = Settings.Secure.getString(contentResolver, Settings.Secure.ANDROID_ID)
                api.registerDevice(
                    authToken = "Bearer ${loginData.token}",
                    request = RegisterDeviceRequest(
                        deviceName = "${Build.MANUFACTURER} ${Build.MODEL}",
                        deviceModel = Build.MODEL,
                        deviceFingerprint = fingerprint,
                        androidId = androidId
                    )
                )
            } catch (_: Exception) {
                // Non-fatal: batch sync endpoint also auto-registers authenticated devices
            }

            Pair(true, null)
        } catch (e: Exception) {
            Pair(false, "Cannot reach server (Render may be waking up, try again in 30s): ${e.localizedMessage}")
        }
    }

    private fun ensureDeviceFingerprint() {
        val prefs = getSharedPreferences("wealth_os_prefs", Context.MODE_PRIVATE)
        if (!prefs.contains("device_fingerprint")) {
            val randomFingerprint = "dev_" + UUID.randomUUID().toString().replace("-", "")
            prefs.edit().putString("device_fingerprint", randomFingerprint).apply()
        }
    }
}
