package com.personalwealthos.app.ui.screens

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.NotificationsActive
import androidx.compose.material.icons.filled.Sms
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.personalwealthos.app.ui.theme.*

@Composable
fun PermissionsSetupScreen(
    isNotificationGranted: Boolean,
    isSmsGranted: Boolean,
    onRequestNotificationAccess: () -> Unit,
    onRequestSmsPermission: () -> Unit
) {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(horizontal = 16.dp)
            .verticalScroll(rememberScrollState()),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        Spacer(modifier = Modifier.height(4.dp))
        Column {
            Text(text = "SECURITY & ACCESS", style = MaterialTheme.typography.labelSmall)
            Text(text = "Collector Permissions", style = MaterialTheme.typography.headlineLarge)
        }

        NeoGlassCard(containerColor = MintGlass) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                Icon(imageVector = Icons.Default.Lock, contentDescription = null, tint = PositiveGreen, modifier = Modifier.size(18.dp))
                Text(text = "Offline Regex Parsing Only", fontWeight = FontWeight.Black, fontSize = 14.sp)
            }
            Spacer(modifier = Modifier.height(6.dp))
            Text(
                text = "SMS & UPI notifications are parsed locally on your phone. OTPs, promotional messages, and personal chats are strictly ignored.",
                style = MaterialTheme.typography.bodyMedium
            )
        }

        NeoGlassCard {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(text = "1. Notification Access", fontWeight = FontWeight.Black, fontSize = 15.sp)
                NeoBadge(
                    text = if (isNotificationGranted) "GRANTED" else "NEEDED",
                    bgColor = if (isNotificationGranted) AcidLime else AmberGold
                )
            }
            Spacer(modifier = Modifier.height(6.dp))
            Text(
                text = "Captures Google Pay, PhonePe, Paytm, and BHIM transaction alerts immediately.",
                style = MaterialTheme.typography.bodyMedium
            )
            if (!isNotificationGranted) {
                Spacer(modifier = Modifier.height(10.dp))
                NeoBrutalButton(
                    text = "Enable Notification Listener",
                    icon = Icons.Default.NotificationsActive,
                    onClick = onRequestNotificationAccess
                )
            }
        }

        NeoGlassCard {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(text = "2. SMS Permissions", fontWeight = FontWeight.Black, fontSize = 15.sp)
                NeoBadge(
                    text = if (isSmsGranted) "GRANTED" else "NEEDED",
                    bgColor = if (isSmsGranted) AcidLime else AmberGold
                )
            }
            Spacer(modifier = Modifier.height(6.dp))
            Text(
                text = "Captures bank debit & credit alerts (Kotak, SBI, Indian Bank, HDFC, ICICI, Axis) strictly from your Fresh Start time forward.",
                style = MaterialTheme.typography.bodyMedium
            )
            if (!isSmsGranted) {
                Spacer(modifier = Modifier.height(10.dp))
                NeoBrutalButton(
                    text = "Grant SMS Permission",
                    icon = Icons.Default.Sms,
                    onClick = onRequestSmsPermission
                )
            }
        }

        Spacer(modifier = Modifier.height(16.dp))
    }
}
