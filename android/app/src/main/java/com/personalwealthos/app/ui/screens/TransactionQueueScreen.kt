package com.personalwealthos.app.ui.screens

import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material.icons.filled.Sync
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.personalwealthos.app.data.local.SyncStatus
import com.personalwealthos.app.data.local.TransactionEntity
import com.personalwealthos.app.ui.theme.*
import java.text.SimpleDateFormat
import java.util.*

@Composable
fun TransactionQueueScreen(
    transactions: List<TransactionEntity>,
    onSyncNowClick: () -> Unit,
    onEditTransaction: (id: String, description: String, merchant: String?) -> Unit
) {
    var selectedFilter by remember { mutableStateOf<SyncStatus?>(null) }
    var editTarget by remember { mutableStateOf<TransactionEntity?>(null) }
    var editDesc by remember { mutableStateOf("") }
    var editMerchant by remember { mutableStateOf("") }

    val filteredList = remember(transactions, selectedFilter) {
        if (selectedFilter == null) transactions
        else transactions.filter { it.syncStatus == selectedFilter }
    }

    val dateFormat = remember { SimpleDateFormat("dd MMM, hh:mm a", Locale.getDefault()) }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(horizontal = 16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Row(
            modifier = Modifier.fillMaxWidth().padding(top = 8.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Column {
                Text(text = "LOCAL ROOM QUEUE", style = MaterialTheme.typography.labelSmall)
                Text(text = "Captured Messages", style = MaterialTheme.typography.titleMedium)
            }

            Box(modifier = Modifier.width(120.dp)) {
                NeoBrutalButton(
                    text = "Sync",
                    icon = Icons.Default.Sync,
                    onClick = onSyncNowClick
                )
            }
        }

        // Filter Chips
        Row(
            modifier = Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()),
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            NeoFilterPill(
                label = "All (${transactions.size})",
                selected = selectedFilter == null,
                onClick = { selectedFilter = null }
            )
            NeoFilterPill(
                label = "Pending",
                selected = selectedFilter == SyncStatus.PENDING,
                onClick = { selectedFilter = SyncStatus.PENDING }
            )
            NeoFilterPill(
                label = "Synced",
                selected = selectedFilter == SyncStatus.SYNCED,
                onClick = { selectedFilter = SyncStatus.SYNCED }
            )
            NeoFilterPill(
                label = "Failed",
                selected = selectedFilter == SyncStatus.FAILED,
                onClick = { selectedFilter = SyncStatus.FAILED }
            )
        }

        if (filteredList.isEmpty()) {
            Box(
                modifier = Modifier.fillMaxSize().padding(24.dp),
                contentAlignment = Alignment.Center
            ) {
                NeoGlassCard {
                    Text(
                        text = "No detected transactions in this queue.",
                        style = MaterialTheme.typography.bodyMedium
                    )
                }
            }
        } else {
            LazyColumn(
                verticalArrangement = Arrangement.spacedBy(10.dp),
                contentPadding = PaddingValues(bottom = 24.dp),
                modifier = Modifier.fillMaxSize()
            ) {
                items(filteredList, key = { it.clientQueueId }) { tx ->
                    val isDebit = tx.direction == "DEBIT"
                    val rupees = tx.amountPaise.toDouble() / 100.0

                    NeoGlassCard {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(6.dp)
                            ) {
                                Text(text = tx.bankName, fontWeight = FontWeight.Black, fontSize = 13.sp)
                                if (tx.accountLastFour != null) {
                                    NeoBadge(text = "••${tx.accountLastFour}", bgColor = AmberGold)
                                }
                            }

                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(4.dp)
                            ) {
                                Text(
                                    text = if (isDebit) "-₹%.2f".format(rupees) else "+₹%.2f".format(rupees),
                                    fontWeight = FontWeight.Black,
                                    fontSize = 15.sp,
                                    color = if (isDebit) NegativeRed else PositiveGreen
                                )
                                if (tx.syncStatus == SyncStatus.PENDING || tx.syncStatus == SyncStatus.FAILED) {
                                    IconButton(
                                        onClick = {
                                            editTarget = tx
                                            editDesc = tx.description
                                            editMerchant = tx.merchant ?: ""
                                        },
                                        modifier = Modifier.size(26.dp)
                                    ) {
                                        Icon(
                                            imageVector = Icons.Default.Edit,
                                            contentDescription = "Name transaction",
                                            modifier = Modifier.size(15.dp)
                                        )
                                    }
                                }
                            }
                        }

                        Spacer(modifier = Modifier.height(6.dp))
                        Text(
                            text = tx.description,
                            style = MaterialTheme.typography.bodyMedium,
                            maxLines = 2
                        )
                        Spacer(modifier = Modifier.height(8.dp))

                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text(
                                text = dateFormat.format(Date(tx.transactionDate)),
                                fontSize = 10.sp,
                                fontFamily = FontFamily.Monospace,
                                color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.6f)
                            )

                            val badgeColor = when (tx.syncStatus) {
                                SyncStatus.PENDING -> AmberGold
                                SyncStatus.SYNCED -> AcidLime
                                SyncStatus.DUPLICATE -> Color.LightGray
                                SyncStatus.FAILED -> NegativeRed
                            }
                            NeoBadge(
                                text = tx.syncStatus.name,
                                bgColor = badgeColor,
                                textColor = if (tx.syncStatus == SyncStatus.FAILED) Color.White else AcidLimeInk
                            )
                        }

                        if (!tx.lastSyncError.isNullOrBlank()) {
                            Spacer(modifier = Modifier.height(4.dp))
                            Text(text = tx.lastSyncError, fontSize = 11.sp, color = NegativeRed)
                        }
                    }
                }
            }
        }
    }

    if (editTarget != null) {
        AlertDialog(
            onDismissRequest = { editTarget = null },
            title = { Text("Name Where You Spent", fontWeight = FontWeight.Black) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    OutlinedTextField(
                        value = editDesc,
                        onValueChange = { editDesc = it },
                        label = { Text("Where / Purpose") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedTextField(
                        value = editMerchant,
                        onValueChange = { editMerchant = it },
                        label = { Text("Merchant / Person (Optional)") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                }
            },
            confirmButton = {
                Button(
                    onClick = {
                        val target = editTarget
                        if (target != null && editDesc.isNotBlank()) {
                            onEditTransaction(
                                target.clientQueueId,
                                editDesc.trim(),
                                editMerchant.trim().ifBlank { null }
                            )
                            editTarget = null
                        }
                    }
                ) { Text("Save") }
            },
            dismissButton = {
                TextButton(onClick = { editTarget = null }) { Text("Cancel") }
            }
        )
    }
}
