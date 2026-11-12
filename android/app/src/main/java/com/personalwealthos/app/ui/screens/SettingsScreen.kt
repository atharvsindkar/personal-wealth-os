package com.personalwealthos.app.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Logout
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import com.personalwealthos.app.data.remote.ApiClient
import com.personalwealthos.app.data.remote.BankAccountDto
import com.personalwealthos.app.data.remote.MobileSettingsDto
import com.personalwealthos.app.ui.theme.*
import kotlinx.coroutines.launch

@Composable
fun SettingsScreen(
    currentServerUrl: String,
    deviceFingerprint: String,
    syncStartText: String,
    themeMode: String,
    authToken: String?,
    isAuthenticated: Boolean,
    loggedInEmail: String?,
    authStatusMessage: String?,
    isLoggingIn: Boolean,
    onThemeModeChange: (String) -> Unit,
    onLoginSubmit: (email: String, password: String) -> Unit,
    onLogoutClick: () -> Unit,
    onSaveServerUrl: (apiUrl: String) -> Unit,
    onSetFreshStartNow: () -> Unit,
    onWipeCloudFreshStart: () -> Unit,
    onClearQueue: () -> Unit
) {
    val scope = rememberCoroutineScope()
    val textPrimary = bentoPrimaryTextColor()
    val textSecondary = bentoSecondaryTextColor()
    val subtleBg = bentoSubtleColor()

    var emailInput by remember { mutableStateOf("") }
    var passwordInput by remember { mutableStateOf("") }
    var serverUrlInput by remember(currentServerUrl) { mutableStateOf(currentServerUrl) }
    var showCloudWipeConfirm by remember { mutableStateOf(false) }

    var bankAccounts by remember { mutableStateOf<List<BankAccountDto>>(emptyList()) }
    var defaultUpiAccountId by remember { mutableStateOf<String?>(null) }
    var upiSettingFeedback by remember { mutableStateOf<String?>(null) }

    LaunchedEffect(isAuthenticated, authToken, currentServerUrl) {
        val token = authToken?.trim().orEmpty()
        if (!isAuthenticated || token.isEmpty()) {
            bankAccounts = emptyList()
            defaultUpiAccountId = null
            return@LaunchedEffect
        }
        try {
            val api = ApiClient.create(currentServerUrl)
            val bearer = "Bearer $token"
            api.listAccounts(bearer).let { res ->
                if (res.isSuccessful && res.body()?.data != null) {
                    bankAccounts = res.body()!!.data!!.filter { it.status.equals("ACTIVE", ignoreCase = true) }
                }
            }
            api.getMobileSettings(bearer).let { res ->
                if (res.isSuccessful && res.body()?.data != null) {
                    defaultUpiAccountId = res.body()!!.data!!.defaultUpiAccountId
                }
            }
        } catch (_: Exception) {
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background)
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 18.dp, vertical = 14.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        // 0. APPEARANCE (LIGHT / DARK / SYSTEM)
        BentoCard(contentPadding = PaddingValues(18.dp)) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                BentoIconBadge(
                    icon = if (LocalBentoDarkTheme.current) Icons.Default.DarkMode else Icons.Default.LightMode,
                    tintColor = CobaltAccent,
                    containerColor = bentoBlueTint()
                )
                Column {
                    Text("Appearance", style = MaterialTheme.typography.titleMedium, color = textPrimary)
                    Text(
                        text = "Choose Light, Dark, or follow System theme",
                        style = MaterialTheme.typography.bodySmall,
                        color = textSecondary
                    )
                }
            }
            Spacer(modifier = Modifier.height(14.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                BentoPill(label = "System", selected = themeMode == "system", onClick = { onThemeModeChange("system") })
                BentoPill(label = "Light", selected = themeMode == "light", leadingIcon = Icons.Default.LightMode, onClick = { onThemeModeChange("light") })
                BentoPill(label = "Dark", selected = themeMode == "dark", leadingIcon = Icons.Default.DarkMode, onClick = { onThemeModeChange("dark") })
            }
        }

        // 1. CLOUD ACCOUNT AUTHENTICATION
        BentoCard(contentPadding = PaddingValues(18.dp)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    BentoIconBadge(
                        icon = if (isAuthenticated) Icons.Default.VerifiedUser else Icons.Default.Person,
                        tintColor = if (isAuthenticated) PositiveGreen else CobaltAccent,
                        containerColor = if (isAuthenticated) bentoMintTint() else bentoBlueTint()
                    )
                    Column {
                        Text(
                            text = "Wealth OS Account",
                            style = MaterialTheme.typography.titleMedium,
                            color = textPrimary
                        )
                        Text(
                            text = if (isAuthenticated) (loggedInEmail ?: "Authenticated") else "Not signed in",
                            style = MaterialTheme.typography.bodySmall,
                            color = textSecondary
                        )
                    }
                }
                BentoTag(
                    text = if (isAuthenticated) "SIGNED IN" else "GUEST",
                    containerColor = if (isAuthenticated) bentoMintTint() else bentoAmberTint(),
                    contentColor = if (isAuthenticated) PositiveGreen else AmberAccent
                )
            }

            if (!authStatusMessage.isNullOrBlank()) {
                Spacer(modifier = Modifier.height(10.dp))
                Surface(
                    shape = RoundedCornerShape(10.dp),
                    color = subtleBg,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text(
                        text = authStatusMessage,
                        modifier = Modifier.padding(10.dp),
                        style = MaterialTheme.typography.bodySmall,
                        color = textPrimary
                    )
                }
            }

            Spacer(modifier = Modifier.height(14.dp))

            if (isAuthenticated) {
                BentoSecondaryButton(
                    text = "Sign Out Device",
                    icon = Icons.AutoMirrored.Filled.Logout,
                    onClick = onLogoutClick,
                    contentColor = NegativeRed,
                    borderColor = NegativeRed.copy(alpha = 0.35f),
                    modifier = Modifier.fillMaxWidth()
                )
            } else {
                OutlinedTextField(
                    value = emailInput,
                    onValueChange = { emailInput = it },
                    label = { Text("Email") },
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email),
                    singleLine = true,
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier.fillMaxWidth()
                )
                Spacer(modifier = Modifier.height(8.dp))
                OutlinedTextField(
                    value = passwordInput,
                    onValueChange = { passwordInput = it },
                    label = { Text("Password") },
                    visualTransformation = PasswordVisualTransformation(),
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password),
                    singleLine = true,
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier.fillMaxWidth()
                )
                Spacer(modifier = Modifier.height(12.dp))
                BentoPrimaryButton(
                    text = if (isLoggingIn) "Connecting..." else "Sign In & Register Device",
                    icon = Icons.Default.Login,
                    enabled = !isLoggingIn && emailInput.isNotBlank() && passwordInput.isNotBlank(),
                    onClick = { onLoginSubmit(emailInput.trim(), passwordInput) },
                    modifier = Modifier.fillMaxWidth()
                )
            }
        }

        // 1b. DEFAULT UPI APP ACCOUNT ROUTING
        if (isAuthenticated && bankAccounts.isNotEmpty()) {
            BentoCard(contentPadding = PaddingValues(18.dp)) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    BentoIconBadge(
                        icon = Icons.Default.AccountBalance,
                        tintColor = PositiveGreen,
                        containerColor = bentoMintTint()
                    )
                    Column {
                        Text("Default GPay / UPI Bank", style = MaterialTheme.typography.titleMedium, color = textPrimary)
                        Text(
                            text = "Used when GPay notifies without a bank SMS (e.g. Post Bank). If a Bank SMS arrives later, it auto-merges into that SMS bank.",
                            style = MaterialTheme.typography.bodySmall,
                            color = textSecondary
                        )
                    }
                }
                Spacer(modifier = Modifier.height(12.dp))
                LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    items(bankAccounts, key = { it.id }) { acct ->
                        BentoPill(
                            label = "${acct.accountNickname}${acct.lastFourDigits?.let { " ••$it" } ?: ""}",
                            selected = defaultUpiAccountId == acct.id,
                            onClick = {
                                val token = authToken?.trim().orEmpty()
                                if (token.isEmpty()) return@BentoPill
                                scope.launch {
                                    try {
                                        val res = ApiClient.create(currentServerUrl).updateMobileSettings(
                                            "Bearer $token",
                                            MobileSettingsDto(defaultUpiAccountId = acct.id)
                                        )
                                        if (res.isSuccessful) {
                                            defaultUpiAccountId = acct.id
                                            upiSettingFeedback = "Default UPI bank set to ${acct.accountNickname}."
                                        }
                                    } catch (_: Exception) {
                                    }
                                }
                            }
                        )
                    }
                }
                if (!upiSettingFeedback.isNullOrBlank()) {
                    Spacer(modifier = Modifier.height(8.dp))
                    Text(upiSettingFeedback!!, style = MaterialTheme.typography.labelMedium, color = PositiveGreen)
                }
            }
        }

        // 2. FRESH START SYNC ANCHOR & RESET
        BentoCard(contentPadding = PaddingValues(18.dp)) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                BentoIconBadge(
                    icon = Icons.Default.Schedule,
                    tintColor = CobaltAccent,
                    containerColor = bentoBlueTint()
                )
                Column {
                    Text("Fresh Start Tracking Anchor", style = MaterialTheme.typography.titleMedium, color = textPrimary)
                    Text(
                        text = "Ignoring older SMS before: $syncStartText",
                        style = MaterialTheme.typography.bodySmall,
                        color = textSecondary
                    )
                }
            }

            Spacer(modifier = Modifier.height(14.dp))

            BentoSecondaryButton(
                text = "Reset Local Anchor to Now",
                icon = Icons.Default.Update,
                onClick = onSetFreshStartNow,
                modifier = Modifier.fillMaxWidth()
            )

            Spacer(modifier = Modifier.height(8.dp))

            BentoSecondaryButton(
                text = "Clear Local Sync Queue",
                icon = Icons.Default.CleaningServices,
                onClick = onClearQueue,
                modifier = Modifier.fillMaxWidth()
            )

            if (isAuthenticated) {
                Spacer(modifier = Modifier.height(8.dp))
                BentoSecondaryButton(
                    text = "Fresh Start Cloud Reset (Wipe All)",
                    icon = Icons.Default.DeleteForever,
                    contentColor = NegativeRed,
                    borderColor = NegativeRed.copy(alpha = 0.4f),
                    onClick = { showCloudWipeConfirm = true },
                    modifier = Modifier.fillMaxWidth()
                )
            }
        }

        // 3. SERVER ENDPOINT & DEVICE TELEMETRY
        BentoCard(contentPadding = PaddingValues(18.dp)) {
            Text("Cloud API Endpoint", style = MaterialTheme.typography.titleMedium, color = textPrimary)
            Spacer(modifier = Modifier.height(4.dp))
            Text(
                text = "Device ID: $deviceFingerprint",
                style = MaterialTheme.typography.labelSmall,
                color = textSecondary
            )
            Spacer(modifier = Modifier.height(10.dp))
            OutlinedTextField(
                value = serverUrlInput,
                onValueChange = { serverUrlInput = it },
                label = { Text("Backend Base URL") },
                singleLine = true,
                shape = RoundedCornerShape(12.dp),
                modifier = Modifier.fillMaxWidth()
            )
            Spacer(modifier = Modifier.height(10.dp))
            BentoPrimaryButton(
                text = "Save Endpoint URL",
                icon = Icons.Default.Save,
                onClick = { onSaveServerUrl(serverUrlInput.trim()) },
                modifier = Modifier.fillMaxWidth()
            )
        }
    }

    if (showCloudWipeConfirm) {
        AlertDialog(
            onDismissRequest = { showCloudWipeConfirm = false },
            shape = RoundedCornerShape(24.dp),
            containerColor = bentoSurfaceColor(),
            title = {
                Text(
                    "Wipe Cloud History & Accounts?",
                    style = MaterialTheme.typography.titleLarge,
                    color = textPrimary,
                    fontWeight = FontWeight.Bold
                )
            },
            text = {
                Text(
                    "This deletes all existing transactions, transfers, and bank accounts from your cloud vault and resets your SMS tracking anchor to right now so you can re-add banks with clean opening balances.",
                    style = MaterialTheme.typography.bodyMedium,
                    color = textSecondary
                )
            },
            confirmButton = {
                BentoPrimaryButton(
                    text = "Yes, Fresh Start",
                    containerColor = NegativeRed,
                    contentColor = Color.White,
                    onClick = {
                        showCloudWipeConfirm = false
                        onWipeCloudFreshStart()
                    }
                )
            },
            dismissButton = {
                TextButton(onClick = { showCloudWipeConfirm = false }) {
                    Text("Cancel", color = textSecondary)
                }
            }
        )
    }
}
