package com.personalwealthos.app.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.personalwealthos.app.ui.theme.*

@Composable
fun PermissionsSetupScreen(
    isNotificationGranted: Boolean,
    isSmsGranted: Boolean,
    onRequestNotificationAccess: () -> Unit,
    onRequestSmsPermission: () -> Unit
) {
    val textPrimary = bentoPrimaryTextColor()
    val textSecondary = bentoSecondaryTextColor()

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background)
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 18.dp, vertical = 14.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        BentoCard(contentPadding = PaddingValues(18.dp)) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                BentoIconBadge(
                    icon = Icons.Default.Shield,
                    tintColor = CobaltAccent,
                    containerColor = bentoBlueTint()
                )
                Column {
                    Text(
                        text = "On-Device Collectors",
                        style = MaterialTheme.typography.titleMedium,
                        color = textPrimary
                    )
                    Text(
                        text = "Private regex parsing. Only transaction amounts, banks & timestamps leave your phone.",
                        style = MaterialTheme.typography.bodySmall,
                        color = textSecondary
                    )
                }
            }
        }

        BentoCard(contentPadding = PaddingValues(18.dp)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(12.dp),
                    modifier = Modifier.weight(1f)
                ) {
                    BentoIconBadge(
                        icon = Icons.Default.NotificationsActive,
                        tintColor = if (isNotificationGranted) PositiveGreen else AmberAccent,
                        containerColor = if (isNotificationGranted) bentoMintTint() else bentoAmberTint()
                    )
                    Column {
                        Text("UPI Notification Listener", style = MaterialTheme.typography.titleMedium, color = textPrimary)
                        Text("Captures GPay, PhonePe, Paytm, BHIM", style = MaterialTheme.typography.bodySmall, color = textSecondary)
                    }
                }
                BentoTag(
                    text = if (isNotificationGranted) "ACTIVE" else "REQUIRED",
                    containerColor = if (isNotificationGranted) bentoMintTint() else bentoAmberTint(),
                    contentColor = if (isNotificationGranted) PositiveGreen else AmberAccent
                )
            }

            Spacer(modifier = Modifier.height(14.dp))

            BentoPrimaryButton(
                text = if (isNotificationGranted) "Notification Listener Enabled" else "Grant Notification Access",
                icon = if (isNotificationGranted) Icons.Default.CheckCircle else Icons.Default.Notifications,
                onClick = onRequestNotificationAccess,
                enabled = !isNotificationGranted,
                modifier = Modifier.fillMaxWidth()
            )
        }

        BentoCard(contentPadding = PaddingValues(18.dp)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(12.dp),
                    modifier = Modifier.weight(1f)
                ) {
                    BentoIconBadge(
                        icon = Icons.Default.Sms,
                        tintColor = if (isSmsGranted) PositiveGreen else CobaltAccent,
                        containerColor = if (isSmsGranted) bentoMintTint() else bentoBlueTint()
                    )
                    Column {
                        Text("Bank SMS Telemetry", style = MaterialTheme.typography.titleMedium, color = textPrimary)
                        Text("Reads Kotak, SBI, HDFC, ICICI alerts", style = MaterialTheme.typography.bodySmall, color = textSecondary)
                    }
                }
                BentoTag(
                    text = if (isSmsGranted) "GRANTED" else "REQUIRED",
                    containerColor = if (isSmsGranted) bentoMintTint() else bentoBlueTint(),
                    contentColor = if (isSmsGranted) PositiveGreen else CobaltAccent
                )
            }

            Spacer(modifier = Modifier.height(14.dp))

            BentoPrimaryButton(
                text = if (isSmsGranted) "SMS Permission Granted" else "Allow Read & Receive SMS",
                icon = if (isSmsGranted) Icons.Default.CheckCircle else Icons.Default.Sms,
                onClick = onRequestSmsPermission,
                enabled = !isSmsGranted,
                modifier = Modifier.fillMaxWidth()
            )
        }
    }
}
