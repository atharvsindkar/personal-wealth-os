package com.personalwealthos.app.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.personalwealthos.app.data.local.SyncStatus
import com.personalwealthos.app.data.local.TransactionEntity
import com.personalwealthos.app.ui.theme.*
import java.time.Instant
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.util.Locale

private fun formatQueueRupees(paise: Long): String {
    val rupees = paise / 100.0
    return String.format(Locale.US, "₹%.2f", rupees)
}

private fun formatQueueTimestamp(epochMillis: Long): String {
    return try {
        val dt = Instant.ofEpochMilli(epochMillis).atZone(ZoneId.systemDefault()).toLocalDateTime()
        dt.format(DateTimeFormatter.ofPattern("dd MMM, hh:mm a"))
    } catch (_: Exception) {
        ""
    }
}

@Composable
fun TransactionQueueScreen(
    transactions: List<TransactionEntity>,
    onSyncNowClick: () -> Unit,
    onEditTransaction: (id: String, description: String, merchant: String?) -> Unit
) {
    val textPrimary = bentoPrimaryTextColor()
    val textSecondary = bentoSecondaryTextColor()
    val subtleBg = bentoSubtleColor()

    var editingItem by remember { mutableStateOf<TransactionEntity?>(null) }
    var editDesc by remember { mutableStateOf("") }
    var editMerchant by remember { mutableStateOf("") }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background),
        contentPadding = PaddingValues(horizontal = 18.dp, vertical = 14.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = "Capture Queue (${transactions.size})",
                        style = MaterialTheme.typography.titleLarge,
                        color = textPrimary
                    )
                    Text(
                        text = "Tap any item to name where you spent it",
                        style = MaterialTheme.typography.bodySmall,
                        color = textSecondary
                    )
                }

                BentoPrimaryButton(
                    text = "Sync",
                    icon = Icons.Default.Sync,
                    onClick = onSyncNowClick,
                    modifier = Modifier.height(42.dp)
                )
            }
        }

        if (transactions.isEmpty()) {
            item {
                BentoCard(contentPadding = PaddingValues(24.dp)) {
                    Column(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalAlignment = Alignment.CenterHorizontally
                    ) {
                        BentoIconBadge(
                            icon = Icons.Default.Inbox,
                            tintColor = CobaltAccent,
                            containerColor = bentoBlueTint(),
                            size = 50.dp,
                            iconSize = 24.dp
                        )
                        Spacer(modifier = Modifier.height(12.dp))
                        Text(
                            text = "Local Queue Clean",
                            style = MaterialTheme.typography.titleMedium,
                            color = textPrimary
                        )
                        Spacer(modifier = Modifier.height(4.dp))
                        Text(
                            text = "New UPI alerts and Bank SMS after your Fresh Start anchor will queue here before syncing.",
                            style = MaterialTheme.typography.bodySmall,
                            color = textSecondary
                        )
                    }
                }
            }
        } else {
            items(transactions, key = { it.clientQueueId }) { item ->
                val isCredit = item.direction.equals("CREDIT", ignoreCase = true)
                val statusColors = when (item.syncStatus) {
                    SyncStatus.SYNCED -> bentoMintTint() to PositiveGreen
                    SyncStatus.DUPLICATE -> bentoBlueTint() to CobaltAccent
                    SyncStatus.PENDING -> bentoAmberTint() to AmberAccent
                    SyncStatus.FAILED -> bentoRedTint() to NegativeRed
                }

                BentoCard(
                    onClick = {
                        editingItem = item
                        editDesc = item.description
                        editMerchant = item.merchant ?: ""
                    },
                    contentPadding = PaddingValues(16.dp)
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        BentoTag(
                            text = item.syncStatus.name,
                            containerColor = statusColors.first,
                            contentColor = statusColors.second
                        )
                        Text(
                            text = "${item.bankName}${item.accountLastFour?.let { " ••$it" } ?: ""} · ${item.sourceType.replace("_", " ")}",
                            style = MaterialTheme.typography.labelSmall,
                            color = textSecondary
                        )
                    }

                    Spacer(modifier = Modifier.height(10.dp))

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = item.merchant?.takeIf { it.isNotBlank() } ?: item.description,
                                style = MaterialTheme.typography.titleMedium,
                                color = textPrimary,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                            Text(
                                text = formatQueueTimestamp(item.transactionDate),
                                style = MaterialTheme.typography.bodySmall,
                                color = textSecondary
                            )
                        }

                        Spacer(modifier = Modifier.width(12.dp))

                        Text(
                            text = "${if (isCredit) "+" else "-"}${formatQueueRupees(item.amountPaise)}",
                            style = MaterialTheme.typography.titleMedium,
                            fontWeight = FontWeight.Bold,
                            color = if (isCredit) PositiveGreen else textPrimary
                        )
                    }

                    if (item.rawSnippet.isNotBlank()) {
                        Spacer(modifier = Modifier.height(8.dp))
                        Surface(
                            shape = RoundedCornerShape(10.dp),
                            color = subtleBg,
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Text(
                                text = item.rawSnippet,
                                modifier = Modifier.padding(10.dp),
                                style = MaterialTheme.typography.labelSmall,
                                color = textSecondary,
                                maxLines = 2,
                                overflow = TextOverflow.Ellipsis
                            )
                        }
                    }

                    if (!item.lastSyncError.isNullOrBlank()) {
                        Spacer(modifier = Modifier.height(6.dp))
                        Text(
                            text = "Error: ${item.lastSyncError}",
                            style = MaterialTheme.typography.labelSmall,
                            color = NegativeRed
                        )
                    }
                }
            }
        }
    }

    editingItem?.let { target ->
        AlertDialog(
            onDismissRequest = { editingItem = null },
            shape = RoundedCornerShape(24.dp),
            containerColor = bentoSurfaceColor(),
            title = { Text("Label Captured Transaction", color = textPrimary) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Text(
                        text = "${formatQueueRupees(target.amountPaise)} · ${target.bankName}",
                        style = MaterialTheme.typography.labelMedium,
                        color = textSecondary
                    )
                    OutlinedTextField(
                        value = editMerchant,
                        onValueChange = { editMerchant = it },
                        label = { Text("Where did you spend / receive?") },
                        singleLine = true,
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedTextField(
                        value = editDesc,
                        onValueChange = { editDesc = it },
                        label = { Text("Note / Description") },
                        singleLine = true,
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.fillMaxWidth()
                    )
                }
            },
            confirmButton = {
                BentoPrimaryButton(
                    text = "Save",
                    enabled = editDesc.isNotBlank() || editMerchant.isNotBlank(),
                    onClick = {
                        val finalDesc = editDesc.trim().ifBlank { editMerchant.trim() }
                        val finalMerchant = editMerchant.trim().ifBlank { null }
                        onEditTransaction(target.clientQueueId, finalDesc, finalMerchant)
                        editingItem = null
                    }
                )
            },
            dismissButton = {
                TextButton(onClick = { editingItem = null }) {
                    Text("Cancel", color = textSecondary)
                }
            }
        )
    }
}
