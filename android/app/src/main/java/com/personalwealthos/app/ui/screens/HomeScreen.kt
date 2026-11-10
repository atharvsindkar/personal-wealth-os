package com.personalwealthos.app.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowForward
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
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
    val textPrimary = bentoPrimaryTextColor()
    val textSecondary = bentoSecondaryTextColor()
    val subtleBg = bentoSubtleColor()

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background)
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 18.dp, vertical = 14.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        // 1. CLOUD PIPELINE STATUS BENTO CARD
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
                        icon = if (isAuthenticated) Icons.Default.CloudDone else Icons.Default.CloudOff,
                        tintColor = if (isAuthenticated) PositiveGreen else NegativeRed,
                        containerColor = if (isAuthenticated) bentoMintTint() else bentoRedTint()
                    )
                    Column {
                        Text(
                            text = if (isAuthenticated) "Cloud Pipeline Connected" else "Cloud Not Linked",
                            style = MaterialTheme.typography.titleMedium,
                            color = textPrimary
                        )
                        Text(
                            text = "Last sync: $lastSyncTime",
                            style = MaterialTheme.typography.bodySmall,
                            color = textSecondary
                        )
                    }
                }

                BentoTag(
                    text = if (isAuthenticated) "LIVE" else "OFFLINE",
                    containerColor = if (isAuthenticated) bentoMintTint() else bentoRedTint(),
                    contentColor = if (isAuthenticated) PositiveGreen else NegativeRed
                )
            }

            Spacer(modifier = Modifier.height(14.dp))

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Surface(
                    modifier = Modifier.weight(1f),
                    shape = RoundedCornerShape(14.dp),
                    color = subtleBg
                ) {
                    Column(modifier = Modifier.padding(12.dp)) {
                        Text("Pending Queue", style = MaterialTheme.typography.labelSmall, color = textSecondary)
                        Spacer(modifier = Modifier.height(4.dp))
                        Text(
                            text = "$pendingCount",
                            style = MaterialTheme.typography.titleLarge,
                            fontWeight = FontWeight.Bold,
                            color = if (pendingCount > 0) AmberAccent else textPrimary
                        )
                    }
                }
                Surface(
                    modifier = Modifier.weight(1f),
                    shape = RoundedCornerShape(14.dp),
                    color = subtleBg
                ) {
                    Column(modifier = Modifier.padding(12.dp)) {
                        Text("Sync Errors", style = MaterialTheme.typography.labelSmall, color = textSecondary)
                        Spacer(modifier = Modifier.height(4.dp))
                        Text(
                            text = "$failedCount",
                            style = MaterialTheme.typography.titleLarge,
                            fontWeight = FontWeight.Bold,
                            color = if (failedCount > 0) NegativeRed else PositiveGreen
                        )
                    }
                }
            }

            if (lastSyncStatus.isNotBlank()) {
                Spacer(modifier = Modifier.height(10.dp))
                Text(
                    text = "Status: $lastSyncStatus",
                    style = MaterialTheme.typography.labelMedium,
                    color = textSecondary
                )
            }

            Spacer(modifier = Modifier.height(16.dp))

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                BentoPrimaryButton(
                    text = "Sync Now",
                    icon = Icons.Default.Sync,
                    onClick = onSyncNowClick,
                    modifier = Modifier.weight(1f)
                )
                BentoSecondaryButton(
                    text = "Scan SMS",
                    icon = Icons.Default.Sms,
                    onClick = onScanSmsClick,
                    modifier = Modifier.weight(1f)
                )
            }
        }

        // 2. SENSORS HEALTH BENTO GRID
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            BentoCard(
                modifier = Modifier.weight(1f),
                onClick = onNavigatePermissions,
                contentPadding = PaddingValues(16.dp)
            ) {
                BentoIconBadge(
                    icon = Icons.Default.NotificationsActive,
                    tintColor = if (isNotificationEnabled) PositiveGreen else AmberAccent,
                    containerColor = if (isNotificationEnabled) bentoMintTint() else bentoAmberTint(),
                    size = 38.dp,
                    iconSize = 18.dp
                )
                Spacer(modifier = Modifier.height(10.dp))
                Text("UPI Alerts", style = MaterialTheme.typography.titleMedium, color = textPrimary)
                Spacer(modifier = Modifier.height(2.dp))
                Text(
                    text = if (isNotificationEnabled) "GPay / PhonePe active" else "Tap to grant access",
                    style = MaterialTheme.typography.bodySmall,
                    color = if (isNotificationEnabled) PositiveGreen else AmberAccent
                )
            }

            BentoCard(
                modifier = Modifier.weight(1f),
                onClick = onNavigatePermissions,
                contentPadding = PaddingValues(16.dp)
            ) {
                BentoIconBadge(
                    icon = Icons.Default.MarkEmailRead,
                    tintColor = if (isSmsEnabled) PositiveGreen else AmberAccent,
                    containerColor = if (isSmsEnabled) bentoMintTint() else bentoAmberTint(),
                    size = 38.dp,
                    iconSize = 18.dp
                )
                Spacer(modifier = Modifier.height(10.dp))
                Text("Bank SMS", style = MaterialTheme.typography.titleMedium, color = textPrimary)
                Spacer(modifier = Modifier.height(2.dp))
                Text(
                    text = if (isSmsEnabled) "Auto-parsing active" else "Tap to enable SMS",
                    style = MaterialTheme.typography.bodySmall,
                    color = if (isSmsEnabled) PositiveGreen else AmberAccent
                )
            }
        }

        // 3. QUICK NAVIGATION CARDS
        BentoCard(
            onClick = onNavigateQueue,
            contentPadding = PaddingValues(16.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                BentoIconBadge(
                    icon = Icons.Default.Queue,
                    tintColor = CobaltAccent,
                    containerColor = bentoBlueTint(),
                    size = 40.dp,
                    iconSize = 20.dp
                )
                Column(modifier = Modifier.weight(1f)) {
                    Text("Inspect Local Queue", style = MaterialTheme.typography.titleMedium, color = textPrimary)
                    Text(
                        "View SMS/UPI captures & rename entries before or after cloud sync.",
                        style = MaterialTheme.typography.bodySmall,
                        color = textSecondary
                    )
                }
                Icon(Icons.AutoMirrored.Filled.ArrowForward, contentDescription = null, tint = textSecondary)
            }
        }

        if (!isAuthenticated) {
            BentoCard(
                onClick = onNavigateSettings,
                containerColor = bentoBlueTint(),
                borderColor = CobaltAccent.copy(alpha = 0.25f),
                contentPadding = PaddingValues(16.dp)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    BentoIconBadge(
                        icon = Icons.Default.Key,
                        tintColor = CobaltAccent,
                        containerColor = bentoSurfaceColor(),
                        size = 40.dp,
                        iconSize = 20.dp
                    )
                    Column(modifier = Modifier.weight(1f)) {
                        Text("Sign In Required", style = MaterialTheme.typography.titleMedium, color = textPrimary)
                        Text(
                            "Connect your account in Settings to upload captured transactions.",
                            style = MaterialTheme.typography.bodySmall,
                            color = textSecondary
                        )
                    }
                    Icon(Icons.AutoMirrored.Filled.ArrowForward, contentDescription = null, tint = CobaltAccent)
                }
            }
        }
    }
}
