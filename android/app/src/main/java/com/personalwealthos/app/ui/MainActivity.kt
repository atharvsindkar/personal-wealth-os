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
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.content.ContextCompat
import androidx.lifecycle.lifecycleScope
import androidx.work.Constraints
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.WorkManager
import com.personalwealthos.app.data.local.AppDatabase
import com.personalwealthos.app.data.remote.ApiClient
import com.personalwealthos.app.data.remote.FreshStartRequest
import com.personalwealthos.app.data.remote.LoginRequest
import com.personalwealthos.app.data.remote.RegisterDeviceRequest
import com.personalwealthos.app.service.SmsInboxScanner
import com.personalwealthos.app.service.TransactionSyncWorker
import com.personalwealthos.app.ui.screens.*
import com.personalwealthos.app.ui.theme.*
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

        if (hasSmsPermission) {
            scanSmsInbox(triggerSyncAfter = false)
        }

        setContent {
            var themeMode by remember {
                mutableStateOf(prefs.getString("theme_mode", "system") ?: "system")
            }

            WealthOsTheme(themeMode = themeMode) {
                val isCurrentlyDark = LocalBentoDarkTheme.current
                var currentTab by remember { mutableStateOf("overview") }
                var collectorSubTab by remember { mutableStateOf("monitor") } // monitor, queue, perms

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
                var apiRefreshSignal by remember { mutableIntStateOf(0) }

                val fingerprint = remember {
                    prefs.getString("device_fingerprint", "default-fingerprint") ?: "default-fingerprint"
                }

                DisposableEffect(prefs) {
                    val listener = SharedPreferences.OnSharedPreferenceChangeListener { sp, key ->
                        when (key) {
                            "auth_token" -> authToken = sp.getString("auth_token", null)
                            "user_email" -> loggedInEmail = sp.getString("user_email", null)
                            "last_sync_status" -> lastSyncStatus = sp.getString("last_sync_status", "Ready") ?: "Ready"
                            "sync_start_epoch" -> syncStartEpoch = sp.getLong("sync_start_epoch", 0L)
                            "last_sync_epoch" -> {
                                lastSyncEpoch = sp.getLong("last_sync_epoch", 0L)
                                apiRefreshSignal++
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

                val navItemColors = NavigationBarItemDefaults.colors(
                    selectedIconColor = CobaltAccent,
                    selectedTextColor = CobaltAccent,
                    indicatorColor = bentoBlueTint(),
                    unselectedIconColor = bentoSecondaryTextColor(),
                    unselectedTextColor = bentoSecondaryTextColor()
                )

                Scaffold(
                    containerColor = MaterialTheme.colorScheme.background,
                    bottomBar = {
                        Surface(color = bentoSurfaceColor()) {
                            Column {
                                HorizontalDivider(thickness = 1.dp, color = bentoBorderColor())
                                NavigationBar(
                                    containerColor = bentoSurfaceColor(),
                                    tonalElevation = 0.dp
                                ) {
                                    NavigationBarItem(
                                        selected = currentTab == "overview",
                                        onClick = { currentTab = "overview" },
                                        colors = navItemColors,
                                        icon = { Icon(Icons.Default.AccountBalance, contentDescription = "Home") },
                                        label = { Text("Home", fontSize = 11.sp, fontWeight = FontWeight.SemiBold, maxLines = 1) }
                                    )
                                    NavigationBarItem(
                                        selected = currentTab == "ledger",
                                        onClick = { currentTab = "ledger" },
                                        colors = navItemColors,
                                        icon = { Icon(Icons.Default.ReceiptLong, contentDescription = "Ledger") },
                                        label = { Text("Ledger", fontSize = 11.sp, fontWeight = FontWeight.SemiBold, maxLines = 1) }
                                    )
                                    NavigationBarItem(
                                        selected = currentTab == "wealth",
                                        onClick = { currentTab = "wealth" },
                                        colors = navItemColors,
                                        icon = { Icon(Icons.Default.TrendingUp, contentDescription = "Wealth") },
                                        label = { Text("Wealth", fontSize = 11.sp, fontWeight = FontWeight.SemiBold, maxLines = 1) }
                                    )
                                    NavigationBarItem(
                                        selected = currentTab == "collector",
                                        onClick = { currentTab = "collector" },
                                        colors = navItemColors,
                                        icon = {
                                            BadgedBox(
                                                badge = {
                                                    if (pendingCount > 0) {
                                                        Badge(
                                                            containerColor = CobaltAccent,
                                                            contentColor = Color.White
                                                        ) { Text(pendingCount.toString()) }
                                                    }
                                                }
                                            ) {
                                                Icon(Icons.Default.Sensors, contentDescription = "Sync")
                                            }
                                        },
                                        label = { Text("Sync", fontSize = 11.sp, fontWeight = FontWeight.SemiBold, maxLines = 1) }
                                    )
                                    NavigationBarItem(
                                        selected = currentTab == "settings",
                                        onClick = { currentTab = "settings" },
                                        colors = navItemColors,
                                        icon = { Icon(Icons.Default.Settings, contentDescription = "Settings") },
                                        label = { Text("Settings", fontSize = 11.sp, fontWeight = FontWeight.SemiBold, maxLines = 1) }
                                    )
                                }
                            }
                        }
                    }
                ) { innerPadding ->
                    Box(
                        modifier = Modifier
                            .fillMaxSize()
                            .padding(innerPadding)
                            .background(MaterialTheme.colorScheme.background)
                    ) {
                        when (currentTab) {
                            "overview" -> NativeDashboardScreen(
                                serverUrl = serverUrl,
                                authToken = authToken,
                                refreshSignal = apiRefreshSignal,
                                onToggleTheme = {
                                    val nextMode = if (isCurrentlyDark) "light" else "dark"
                                    prefs.edit().putString("theme_mode", nextMode).apply()
                                    themeMode = nextMode
                                },
                                onNavigateSettings = { currentTab = "settings" },
                                onNavigateLedger = { currentTab = "ledger" }
                            )
                            "ledger" -> NativeTransactionsScreen(
                                serverUrl = serverUrl,
                                authToken = authToken,
                                refreshSignal = apiRefreshSignal,
                                onNavigateSettings = { currentTab = "settings" }
                            )
                            "wealth" -> NativeWealthScreen(
                                serverUrl = serverUrl,
                                authToken = authToken,
                                refreshSignal = apiRefreshSignal,
                                onNavigateSettings = { currentTab = "settings" }
                            )
                            "collector" -> Column(modifier = Modifier.fillMaxSize()) {
                                Row(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .padding(horizontal = 18.dp, vertical = 12.dp),
                                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                                ) {
                                    BentoPill(
                                        label = "Monitor",
                                        selected = collectorSubTab == "monitor",
                                        onClick = { collectorSubTab = "monitor" }
                                    )
                                    BentoPill(
                                        label = "Queue ($pendingCount)",
                                        selected = collectorSubTab == "queue",
                                        onClick = { collectorSubTab = "queue" }
                                    )
                                    BentoPill(
                                        label = "Permissions",
                                        selected = collectorSubTab == "perms",
                                        onClick = { collectorSubTab = "perms" }
                                    )
                                }

                                Box(modifier = Modifier.weight(1f).fillMaxWidth()) {
                                    when (collectorSubTab) {
                                        "monitor" -> HomeScreen(
                                            pendingCount = pendingCount,
                                            failedCount = failedCount,
                                            lastSyncTime = lastSyncTimeText,
                                            lastSyncStatus = lastSyncStatus,
                                            isAuthenticated = !authToken.isNullOrBlank(),
                                            isSmsEnabled = hasSmsPermission,
                                            isNotificationEnabled = hasNotificationAccess,
                                            onSyncNowClick = { triggerManualSync(resetFailed = true) },
                                            onScanSmsClick = { scanSmsInbox(triggerSyncAfter = true) },
                                            onNavigateQueue = { collectorSubTab = "queue" },
                                            onNavigatePermissions = { collectorSubTab = "perms" },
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
                                        "perms" -> PermissionsSetupScreen(
                                            isNotificationGranted = hasNotificationAccess,
                                            isSmsGranted = hasSmsPermission,
                                            onRequestNotificationAccess = { openNotificationAccessSettings() },
                                            onRequestSmsPermission = { requestSmsPermission() }
                                        )
                                    }
                                }
                            }
                            "settings" -> SettingsScreen(
                                currentServerUrl = serverUrl,
                                deviceFingerprint = fingerprint,
                                syncStartText = syncStartText,
                                themeMode = themeMode,
                                authToken = authToken,
                                isAuthenticated = !authToken.isNullOrBlank(),
                                loggedInEmail = loggedInEmail,
                                authStatusMessage = authErrorMessage,
                                isLoggingIn = isLoggingIn,
                                onThemeModeChange = { nextMode ->
                                    prefs.edit().putString("theme_mode", nextMode).apply()
                                    themeMode = nextMode
                                },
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
                                            apiRefreshSignal++
                                            Toast.makeText(
                                                this@MainActivity,
                                                "Connected! Syncing...",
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
                                    Toast.makeText(this@MainActivity, "Signed out", Toast.LENGTH_SHORT).show()
                                },
                                onSaveServerUrl = { newApiUrl ->
                                    val cleanApi = ApiClient.normalizeBaseUrl(newApiUrl)
                                    prefs.edit().putString("server_url", cleanApi).apply()
                                    serverUrl = cleanApi
                                    apiRefreshSignal++
                                    Toast.makeText(this@MainActivity, "API Server URL updated", Toast.LENGTH_SHORT).show()
                                },
                                onSetFreshStartNow = {
                                    lifecycleScope.launch {
                                        val newEpoch = SmsInboxScanner.resetFreshStartPoint(applicationContext)
                                        syncStartEpoch = newEpoch
                                        Toast.makeText(
                                            this@MainActivity,
                                            "Fresh start set to Now. Past SMS ignored.",
                                            Toast.LENGTH_SHORT
                                        ).show()
                                    }
                                },
                                onWipeCloudFreshStart = {
                                    lifecycleScope.launch {
                                        try {
                                            val api = ApiClient.create(serverUrl)
                                            val resp = withContext(Dispatchers.IO) {
                                                api.freshStartReset(
                                                    authToken = "Bearer $authToken",
                                                    request = FreshStartRequest(includeAccounts = true)
                                                )
                                            }
                                            val newEpoch = SmsInboxScanner.resetFreshStartPoint(applicationContext)
                                            syncStartEpoch = newEpoch
                                            apiRefreshSignal++
                                            Toast.makeText(
                                                this@MainActivity,
                                                if (resp.isSuccessful) "Cloud DB & Phone wiped clean!" else "Reset error: ${resp.code()}",
                                                Toast.LENGTH_SHORT
                                            ).show()
                                        } catch (e: Exception) {
                                            Toast.makeText(
                                                this@MainActivity,
                                                "Reset failed: ${e.localizedMessage}",
                                                Toast.LENGTH_SHORT
                                            ).show()
                                        }
                                    }
                                },
                                onClearQueue = {
                                    lifecycleScope.launch(Dispatchers.IO) {
                                        database.transactionDao().pruneOldSynced(System.currentTimeMillis())
                                        withContext(Dispatchers.Main) {
                                            Toast.makeText(this@MainActivity, "Synced cache pruned", Toast.LENGTH_SHORT).show()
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
                Toast.makeText(this, "Grant SMS permission first in Permissions", Toast.LENGTH_SHORT).show()
            }
            return
        }

        lifecycleScope.launch {
            val foundCount = SmsInboxScanner.scanRecentSms(applicationContext)
            if (triggerSyncAfter) {
                Toast.makeText(
                    this@MainActivity,
                    if (foundCount > 0) "Detected $foundCount new bank SMS!" else "SMS scan complete (no unseen SMS)",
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
                // Auto-registration also runs on batch sync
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
