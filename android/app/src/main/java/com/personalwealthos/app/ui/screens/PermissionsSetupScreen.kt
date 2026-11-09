package com.personalwealthos.app.ui.screens

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.personalwealthos.app.ui.theme.PositiveGreen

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
            .padding(20.dp)
            .verticalScroll(rememberScrollState()),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        Column {
            Text(
                text = "SECURITY & PERMISSIONS",
                style = MaterialTheme.typography.labelSmall,
                color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.6f)
            )
            Text(
                text = "Collector Permissions",
                style = MaterialTheme.typography.titleMedium,
                fontSize = 20.sp
            )
        }

        // Privacy Guarantee Card
        Card(
            shape = RoundedCornerShape(16.dp),
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)
        ) {
            Column(
                modifier = Modifier.padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Icon(
                        imageVector = Icons.Default.Lock,
                        contentDescription = null,
                        tint = PositiveGreen,
                        modifier = Modifier.size(18.dp)
                    )
                    Text(
                        text = "Zero-Knowledge Local Processing",
                        fontWeight = FontWeight.Bold,
                        fontSize = 13.sp
                    )
                }

                Text(
                    text = "Personal Wealth OS parses incoming financial messages locally on your device using offline regular expressions. Your SMS inbox is never uploaded to any cloud server, and personal messages, OTPs, or UPI PINs are strictly ignored.",
                    style = MaterialTheme.typography.bodyMedium,
                    fontSize = 12.sp,
                    color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.7f),
                    lineHeight = 18.sp
                )
            }
        }

        // Permission 1: Notification Listener
        Card(
            shape = RoundedCornerShape(16.dp),
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)
        ) {
            Column(
                modifier = Modifier.padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = "1. Notification Access",
                        fontWeight = FontWeight.Bold,
                        fontSize = 14.sp
                    )

                    if (isNotificationGranted) {
                        Surface(
                            shape = RoundedCornerShape(20.dp),
                            color = PositiveGreen.copy(alpha = 0.15f)
                        ) {
                            Text(
                                text = "GRANTED",
                                fontSize = 10.sp,
                                fontWeight = FontWeight.Bold,
                                color = PositiveGreen,
                                modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp)
                            )
                        }
                    }
                }

                Text(
                    text = "Allows listening to financial payment notifications posted by Google Pay, PhonePe, Paytm, and BHIM to immediately log expenses.",
                    fontSize = 12.sp,
                    color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.7f)
                )

                if (!isNotificationGranted) {
                    Button(
                        onClick = onRequestNotificationAccess,
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(10.dp)
                    ) {
                        Text(text = "Enable Notification Listener", fontSize = 12.sp)
                    }
                }
            }
        }

        // Permission 2: Bank SMS
        Card(
            shape = RoundedCornerShape(16.dp),
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)
        ) {
            Column(
                modifier = Modifier.padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = "2. SMS Receiving Permission",
                        fontWeight = FontWeight.Bold,
                        fontSize = 14.sp
                    )

                    if (isSmsGranted) {
                        Surface(
                            shape = RoundedCornerShape(20.dp),
                            color = PositiveGreen.copy(alpha = 0.15f)
                        ) {
                            Text(
                                text = "GRANTED",
                                fontSize = 10.sp,
                                fontWeight = FontWeight.Bold,
                                color = PositiveGreen,
                                modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp)
                            )
                        }
                    }
                }

                Text(
                    text = "Allows detecting transaction debit/credit alerts sent by supported banks (HDFC, SBI, ICICI, Axis).",
                    fontSize = 12.sp,
                    color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.7f)
                )

                if (!isSmsGranted) {
                    Button(
                        onClick = onRequestSmsPermission,
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(10.dp)
                    ) {
                        Text(text = "Grant SMS Permission", fontSize = 12.sp)
                    }
                }
            }
        }
    }
}
