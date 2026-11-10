package com.personalwealthos.app.ui.screens

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.personalwealthos.app.ui.theme.*

@Composable
fun HomeScreen(
    pendingCount: Int,
    failedCount: Int,
    lastSyncTime: String,
    lastSyncStatus: String,
    isAuthenticated: Boolean,
    isSmsEnabled: Boolean,
    isNotificationEnabled: Boolean,
    onSyncNowClick: () -> Unit,
    onScanSmsClick: () -> Unit,
    onNavigateQueue: () -> Unit,
    onNavigatePermissions: () -> Unit,
    onNavigateSettings: () -> Unit
) {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(horizontal = 16.dp)
            .verticalScroll(rememberScrollState()),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        Spacer(modifier = Modifier.height(4.dp))

        // App Header
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Column {
                Text(
                    text = "COLLECTOR ENGINE",
                    style = MaterialTheme.typography.labelSmall,
                    color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.65f)
                )
                Text(
                    text = "SMS & UPI Sync",
                    style = MaterialTheme.typography.headlineLarge
                )
            }

            NeoBadge(
                text = if (isAuthenticated) "CONNECTED" else "SIGN IN",
                bgColor = if (isAuthenticated) AcidLime else NegativeRed,
                textColor = if (isAuthenticated) AcidLimeInk else Color.White
            )
        }

        if (!isAuthenticated) {
            NeoGlassCard(containerColor = RedGlass) {
                Text(
                    text = "Cloud Sync Not Connected",
                    fontWeight = FontWeight.Black,
                    fontSize = 15.sp,
                    color = NegativeRed
                )
                Spacer(modifier = Modifier.height(4.dp))
                Text(
                    text = "Transactions remain in Pending until you sign in with your Wealth OS email and password.",
                    fontSize = 12.sp
                )
                Spacer(modifier = Modifier.height(10.dp))
                NeoBrutalButton(
                    text = "Sign In Now",
                    icon = Icons.Default.LockOpen,
                    containerColor = AmberGold,
                    onClick = onNavigateSettings
                )
            }
        }

        // Hero Sync Card
        NeoGlassCard(containerColor = neoGlassColor()) {
            Text(
                text = "OFFLINE QUEUE",
                style = MaterialTheme.typography.labelSmall,
                color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.65f)
            )
            Spacer(modifier = Modifier.height(4.dp))
            Text(
                text = "$pendingCount Pending" + if (failedCount > 0) " • $failedCount Failed" else "",
                fontSize = 28.sp,
                fontWeight = FontWeight.Black
            )
            Spacer(modifier = Modifier.height(4.dp))
            Text(
                text = lastSyncStatus,
                style = MaterialTheme.typography.bodyMedium
            )
            Spacer(modifier = Modifier.height(4.dp))
            Text(
                text = "Last synced: $lastSyncTime",
                style = MaterialTheme.typography.labelSmall,
                color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.6f)
            )
            Spacer(modifier = Modifier.height(12.dp))

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Box(modifier = Modifier.weight(1f)) {
                    NeoBrutalButton(
                        text = "Scan SMS",
                        icon = Icons.Default.Sms,
                        containerColor = AccentSky,
                        onClick = onScanSmsClick
                    )
                }
                Box(modifier = Modifier.weight(1f)) {
                    NeoBrutalButton(
                        text = "Sync Now",
                        icon = Icons.Default.Sync,
                        containerColor = AcidLime,
                        onClick = onSyncNowClick
                    )
                }
            }
        }

        // Service Health Grid
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            NeoGlassCard(
                modifier = Modifier.weight(1f),
                containerColor = if (isSmsEnabled) MintGlass else neoGlassColor(),
                onClick = onNavigatePermissions
            ) {
                Icon(
                    imageVector = Icons.Default.Sms,
                    contentDescription = "SMS",
                    tint = if (isSmsEnabled) PositiveGreen else Color.Gray,
                    modifier = Modifier.size(22.dp)
                )
                Spacer(modifier = Modifier.height(6.dp))
                Text(text = "Bank SMS", fontWeight = FontWeight.Black, fontSize = 14.sp)
                Text(
                    text = if (isSmsEnabled) "Anchor + Live active" else "Tap to grant",
                    fontSize = 11.sp
                )
            }

            NeoGlassCard(
                modifier = Modifier.weight(1f),
                containerColor = if (isNotificationEnabled) MintGlass else neoGlassColor(),
                onClick = onNavigatePermissions
            ) {
                Icon(
                    imageVector = Icons.Default.NotificationsActive,
                    contentDescription = "Notifications",
                    tint = if (isNotificationEnabled) PositiveGreen else Color.Gray,
                    modifier = Modifier.size(22.dp)
                )
                Spacer(modifier = Modifier.height(6.dp))
                Text(text = "UPI Listener", fontWeight = FontWeight.Black, fontSize = 14.sp)
                Text(
                    text = if (isNotificationEnabled) "GPay, PhonePe active" else "Tap to enable",
                    fontSize = 11.sp
                )
            }
        }

        // Quick Links
        NeoBrutalButton(
            text = "Open Local Queue ($pendingCount Pending)",
            icon = Icons.Default.ListAlt,
            containerColor = AmberGold,
            onClick = onNavigateQueue
        )

        NeoBrutalButton(
            text = "Configure Permissions",
            icon = Icons.Default.Security,
            containerColor = SurfaceSolidLight,
            contentColor = AcidLimeInk,
            onClick = onNavigatePermissions
        )

        Spacer(modifier = Modifier.height(16.dp))
    }
}
