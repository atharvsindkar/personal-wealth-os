package com.personalwealthos.app.ui.screens

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.personalwealthos.app.ui.theme.*

@Composable
fun SettingsScreen(
    currentServerUrl: String,
    deviceFingerprint: String,
    syncStartText: String,
    isAuthenticated: Boolean,
    loggedInEmail: String?,
    authStatusMessage: String?,
    isLoggingIn: Boolean,
    onLoginSubmit: (email: String, password: String) -> Unit,
    onLogoutClick: () -> Unit,
    onSaveServerUrl: (apiUrl: String) -> Unit,
    onSetFreshStartNow: () -> Unit,
    onWipeCloudFreshStart: () -> Unit,
    onClearQueue: () -> Unit
) {
    var serverUrl by remember(currentServerUrl) { mutableStateOf(currentServerUrl) }
    var email by remember { mutableStateOf(loggedInEmail ?: "") }
    var password by remember { mutableStateOf("") }
    var showCloudResetConfirm by remember { mutableStateOf(false) }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(horizontal = 16.dp)
            .verticalScroll(rememberScrollState()),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        Spacer(modifier = Modifier.height(4.dp))
        Column {
            Text(text = "CONFIG & ACCOUNT", style = MaterialTheme.typography.labelSmall)
            Text(text = "Vault Settings", style = MaterialTheme.typography.headlineLarge)
        }

        // Cloud Authentication Card
        NeoGlassCard(containerColor = if (isAuthenticated) MintGlass else neoGlassColor()) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                Icon(
                    imageVector = if (isAuthenticated) Icons.Default.CheckCircle else Icons.Default.Lock,
                    contentDescription = null,
                    tint = if (isAuthenticated) PositiveGreen else MaterialTheme.colorScheme.primary,
                    modifier = Modifier.size(18.dp)
                )
                Text(
                    text = if (isAuthenticated) "Cloud Vault Connected" else "Connect Your Account",
                    fontWeight = FontWeight.Black,
                    fontSize = 15.sp
                )
            }
            Spacer(modifier = Modifier.height(8.dp))

            if (isAuthenticated) {
                Text(
                    text = "Signed in as ${loggedInEmail ?: "Administrator"}. All native screens & SMS sync are live.",
                    fontSize = 12.sp
                )
                Spacer(modifier = Modifier.height(10.dp))
                NeoBrutalButton(
                    text = "Sign Out",
                    icon = Icons.Default.Logout,
                    containerColor = NegativeRed,
                    contentColor = Color.White,
                    onClick = onLogoutClick
                )
            } else {
                Text(
                    text = "Sign in with your Wealth OS admin credentials to unlock native portfolio views and cloud SMS sync.",
                    fontSize = 12.sp
                )
                Spacer(modifier = Modifier.height(8.dp))
                OutlinedTextField(
                    value = email,
                    onValueChange = { email = it },
                    label = { Text("Admin Email", fontSize = 12.sp) },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(10.dp)
                )
                Spacer(modifier = Modifier.height(6.dp))
                OutlinedTextField(
                    value = password,
                    onValueChange = { password = it },
                    label = { Text("Password", fontSize = 12.sp) },
                    singleLine = true,
                    visualTransformation = PasswordVisualTransformation(),
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(10.dp)
                )
                if (!authStatusMessage.isNullOrBlank()) {
                    Spacer(modifier = Modifier.height(6.dp))
                    Text(text = authStatusMessage, fontSize = 12.sp, color = NegativeRed)
                }
                Spacer(modifier = Modifier.height(10.dp))
                NeoBrutalButton(
                    text = if (isLoggingIn) "Connecting..." else "Sign In & Register Device",
                    icon = Icons.Default.LockOpen,
                    enabled = !isLoggingIn && email.isNotBlank() && password.isNotBlank(),
                    onClick = { onLoginSubmit(email.trim(), password) }
                )
            }
        }

        // Fresh Start Anchor Card
        NeoGlassCard(containerColor = GoldGlass) {
            Text(text = "FRESH START ANCHOR", style = MaterialTheme.typography.labelSmall)
            Spacer(modifier = Modifier.height(4.dp))
            Text(
                text = "Tracking SMS & UPI payments strictly after: $syncStartText",
                fontWeight = FontWeight.Bold,
                fontSize = 12.sp
            )
            Spacer(modifier = Modifier.height(10.dp))
            NeoBrutalButton(
                text = "Set Start to Now & Clear Local Queue",
                icon = Icons.Default.RestartAlt,
                containerColor = AmberGold,
                onClick = onSetFreshStartNow
            )
            if (isAuthenticated) {
                Spacer(modifier = Modifier.height(8.dp))
                NeoBrutalButton(
                    text = "Full Fresh Start (Wipe Cloud Accounts & History)",
                    icon = Icons.Default.DeleteForever,
                    containerColor = NegativeRed,
                    contentColor = Color.White,
                    onClick = { showCloudResetConfirm = true }
                )
            }
        }

        // Server URL Card
        NeoGlassCard {
            Text(text = "BACKEND API SERVER", style = MaterialTheme.typography.labelSmall)
            Spacer(modifier = Modifier.height(6.dp))
            OutlinedTextField(
                value = serverUrl,
                onValueChange = { serverUrl = it },
                label = { Text("API URL", fontSize = 11.sp) },
                singleLine = true,
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(10.dp)
            )
            Spacer(modifier = Modifier.height(8.dp))
            NeoBrutalButton(
                text = "Save API Server",
                icon = Icons.Default.Save,
                containerColor = AccentSky,
                onClick = { onSaveServerUrl(serverUrl.trim()) }
            )
        }

        // Device Details Card
        NeoGlassCard {
            Text(text = "DEVICE FINGERPRINT", style = MaterialTheme.typography.labelSmall)
            Spacer(modifier = Modifier.height(4.dp))
            Text(
                text = deviceFingerprint,
                fontFamily = FontFamily.Monospace,
                fontSize = 11.sp,
                color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.7f)
            )
            Spacer(modifier = Modifier.height(8.dp))
            NeoBrutalButton(
                text = "Prune Synced Cache",
                containerColor = SurfaceSolidLight,
                contentColor = AcidLimeInk,
                onClick = onClearQueue
            )
        }

        Spacer(modifier = Modifier.height(16.dp))
    }

    if (showCloudResetConfirm) {
        AlertDialog(
            onDismissRequest = { showCloudResetConfirm = false },
            title = { Text("Wipe Cloud Data?", color = NegativeRed, fontWeight = FontWeight.Black) },
            text = { Text("This deletes ALL bank accounts and transaction history from PostgreSQL AND sets your phone tracking anchor to Now.") },
            confirmButton = {
                Button(
                    colors = ButtonDefaults.buttonColors(containerColor = NegativeRed, contentColor = Color.White),
                    onClick = {
                        showCloudResetConfirm = false
                        onWipeCloudFreshStart()
                    }
                ) { Text("Wipe Everything") }
            },
            dismissButton = {
                TextButton(onClick = { showCloudResetConfirm = false }) { Text("Cancel") }
            }
        )
    }
}
