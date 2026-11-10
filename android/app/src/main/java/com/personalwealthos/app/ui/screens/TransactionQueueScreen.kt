package com.personalwealthos.app.ui.screens

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.personalwealthos.app.data.local.SyncStatus
import com.personalwealthos.app.data.local.TransactionEntity
import com.personalwealthos.app.ui.theme.NegativeRed
import com.personalwealthos.app.ui.theme.PositiveGreen
import java.text.SimpleDateFormat
import java.util.*

@Composable
fun TransactionQueueScreen(
    transactions: List<TransactionEntity>,
    onSyncNowClick: () -> Unit
) {
    var selectedFilter by remember { mutableStateOf<SyncStatus?>(null) }

    val filteredList = remember(transactions, selectedFilter) {
        if (selectedFilter == null) transactions
        else transactions.filter { it.syncStatus == selectedFilter }
    }

    val dateFormat = remember { SimpleDateFormat("dd MMM, hh:mm a", Locale.getDefault()) }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Column {
                Text(
                    text = "LOCAL QUEUE",
                    style = MaterialTheme.typography.labelSmall,
                    color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.6f)
                )
                Text(
                    text = "Detected Transactions",
                    style = MaterialTheme.typography.titleMedium,
                    fontSize = 20.sp
                )
            }

            Button(
                onClick = onSyncNowClick,
                shape = RoundedCornerShape(10.dp)
            ) {
                Text(text = "Sync", fontSize = 12.sp)
            }
        }

        // Filter Chips
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            FilterChip(
                selected = selectedFilter == null,
                onClick = { selectedFilter = null },
                label = { Text("All (${transactions.size})", fontSize = 11.sp) }
            )
            FilterChip(
                selected = selectedFilter == SyncStatus.PENDING,
                onClick = { selectedFilter = SyncStatus.PENDING },
                label = { Text("Pending", fontSize = 11.sp) }
            )
            FilterChip(
                selected = selectedFilter == SyncStatus.SYNCED,
                onClick = { selectedFilter = SyncStatus.SYNCED },
                label = { Text("Synced", fontSize = 11.sp) }
            )
            FilterChip(
                selected = selectedFilter == SyncStatus.DUPLICATE,
                onClick = { selectedFilter = SyncStatus.DUPLICATE },
                label = { Text("Dup", fontSize = 11.sp) }
            )
            FilterChip(
                selected = selectedFilter == SyncStatus.FAILED,
                onClick = { selectedFilter = SyncStatus.FAILED },
                label = { Text("Failed", fontSize = 11.sp) }
            )
        }

        if (filteredList.isEmpty()) {
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(top = 40.dp),
                contentAlignment = Alignment.Center
            ) {
                Text(
                    text = "No transactions in this queue.",
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.5f)
                )
            }
        } else {
            LazyColumn(
                verticalArrangement = Arrangement.spacedBy(8.dp),
                modifier = Modifier.fillMaxSize()
            ) {
                items(filteredList, key = { it.clientQueueId }) { tx ->
                    val isDebit = tx.direction == "DEBIT"
                    val rupees = tx.amountPaise.toDouble() / 100.0

                    Card(
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(14.dp),
                        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)
                    ) {
                        Column(
                            modifier = Modifier.padding(14.dp),
                            verticalArrangement = Arrangement.spacedBy(6.dp)
                        ) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                                ) {
                                    Text(
                                        text = tx.bankName,
                                        fontWeight = FontWeight.Bold,
                                        fontSize = 13.sp
                                    )
                                    if (tx.accountLastFour != null) {
                                        Text(
                                            text = "•• ${tx.accountLastFour}",
                                            fontSize = 11.sp,
                                            fontFamily = androidx.compose.ui.text.font.FontFamily.Monospace,
                                            color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.6f)
                                        )
                                    }
                                }

                                Text(
                                    text = if (isDebit) "-₹%.2f".format(rupees) else "+₹%.2f".format(rupees),
                                    fontWeight = FontWeight.Bold,
                                    fontSize = 15.sp,
                                    color = if (isDebit) NegativeRed else PositiveGreen
                                )
                            }

                            Text(
                                text = tx.description,
                                style = MaterialTheme.typography.bodyMedium,
                                fontSize = 12.sp,
                                maxLines = 2
                            )

                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Text(
                                    text = dateFormat.format(Date(tx.transactionDate)),
                                    fontSize = 10.sp,
                                    color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.5f)
                                )

                                Surface(
                                    shape = RoundedCornerShape(6.dp),
                                    color = when (tx.syncStatus) {
                                        SyncStatus.PENDING -> Color(0xFFF59E0B).copy(alpha = 0.15f)
                                        SyncStatus.SYNCED -> PositiveGreen.copy(alpha = 0.15f)
                                        SyncStatus.DUPLICATE -> Color.Gray.copy(alpha = 0.15f)
                                        SyncStatus.FAILED -> NegativeRed.copy(alpha = 0.15f)
                                    }
                                ) {
                                    Text(
                                        text = tx.syncStatus.name,
                                        fontSize = 10.sp,
                                        fontWeight = FontWeight.Bold,
                                        modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp),
                                        color = when (tx.syncStatus) {
                                            SyncStatus.PENDING -> Color(0xFFD97706)
                                            SyncStatus.SYNCED -> PositiveGreen
                                            SyncStatus.DUPLICATE -> Color.Gray
                                            SyncStatus.FAILED -> NegativeRed
                                        }
                                    )
                                }
                            }

                            if (!tx.lastSyncError.isNullOrBlank()) {
                                Text(
                                    text = tx.lastSyncError,
                                    fontSize = 11.sp,
                                    color = NegativeRed
                                )
                            }
                        }
                    }
                }
            }
        }
    }
}
