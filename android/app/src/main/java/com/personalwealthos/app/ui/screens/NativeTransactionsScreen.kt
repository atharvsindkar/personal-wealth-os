package com.personalwealthos.app.ui.screens

import android.provider.OpenableColumns
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowForward
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.personalwealthos.app.data.remote.*
import com.personalwealthos.app.ui.theme.*
import kotlinx.coroutines.launch
import okhttp3.MediaType.Companion.toMediaTypeOrNull
import okhttp3.MultipartBody
import okhttp3.RequestBody.Companion.toRequestBody
import java.time.LocalDate
import java.time.format.DateTimeFormatter

private enum class LedgerDatePreset(val label: String) {
    THIS_MONTH("This Month"),
    LAST_MONTH("Last Month"),
    THREE_MONTHS("3 Months"),
    ALL_TIME("All Time")
}

private fun computeDateRange(preset: LedgerDatePreset): Pair<String?, String?> {
    val today = LocalDate.now()
    val fmt = DateTimeFormatter.ISO_LOCAL_DATE
    return when (preset) {
        LedgerDatePreset.THIS_MONTH -> {
            today.withDayOfMonth(1).format(fmt) to today.format(fmt)
        }
        LedgerDatePreset.LAST_MONTH -> {
            val prev = today.minusMonths(1)
            prev.withDayOfMonth(1).format(fmt) to prev.withDayOfMonth(prev.lengthOfMonth()).format(fmt)
        }
        LedgerDatePreset.THREE_MONTHS -> {
            today.minusMonths(2).withDayOfMonth(1).format(fmt) to today.format(fmt)
        }
        LedgerDatePreset.ALL_TIME -> null to null
    }
}

@Composable
fun NativeTransactionsScreen(
    serverUrl: String,
    authToken: String?,
    refreshSignal: Int,
    onNavigateSettings: () -> Unit
) {
    val scope = rememberCoroutineScope()
    var transactions by remember { mutableStateOf<List<TransactionItemDto>>(emptyList()) }
    var summary by remember { mutableStateOf<PeriodSummaryDto?>(null) }
    var accounts by remember { mutableStateOf<List<BankAccountDto>>(emptyList()) }
    var categories by remember { mutableStateOf<List<CategoryDto>>(emptyList()) }

    var selectedPreset by remember { mutableStateOf(LedgerDatePreset.THIS_MONTH) }
    var selectedAccountId by remember { mutableStateOf<String?>(null) }
    var searchQuery by remember { mutableStateOf("") }

    var isLoading by remember { mutableStateOf(false) }
    var errorMessage by remember { mutableStateOf<String?>(null) }
    var actionFeedback by remember { mutableStateOf<String?>(null) }

    // Add Entry Dialog
    var showAddDialog by remember { mutableStateOf(false) }
    var entryMode by remember { mutableStateOf("EXPENSE") } // EXPENSE | INCOME | TRANSFER
    var formAccountId by remember { mutableStateOf("") }
    var formDestAccountId by remember { mutableStateOf("") }
    var formAmount by remember { mutableStateOf("") }
    var formDescription by remember { mutableStateOf("") }
    var formMerchant by remember { mutableStateOf("") }
    var formCategoryId by remember { mutableStateOf<String?>(null) }
    var isSavingEntry by remember { mutableStateOf(false) }

    // Edit / Rename Transaction Dialog
    var txToEdit by remember { mutableStateOf<TransactionItemDto?>(null) }
    var editDesc by remember { mutableStateOf("") }
    var editMerchant by remember { mutableStateOf("") }
    var editAccountId by remember { mutableStateOf("") }
    var editCategoryId by remember { mutableStateOf<String?>(null) }
    var isUpdatingTx by remember { mutableStateOf(false) }

    // Statement Import State
    val context = LocalContext.current
    var showImportDialog by remember { mutableStateOf(false) }
    var importTargetAccountId by remember { mutableStateOf("") }
    var importPreview by remember { mutableStateOf<StatementImportPreviewDto?>(null) }
    var isImporting by remember { mutableStateOf(false) }

    fun loadLedger() {
        val token = authToken?.trim().orEmpty()
        if (token.isEmpty()) {
            transactions = emptyList()
            summary = null
            return
        }
        scope.launch {
            isLoading = true
            errorMessage = null
            try {
                val api = ApiClient.create(serverUrl)
                val bearer = "Bearer $token"

                if (accounts.isEmpty()) {
                    val acctRes = api.listAccounts(bearer)
                    if (acctRes.isSuccessful && acctRes.body()?.data != null) {
                        accounts = acctRes.body()!!.data!!
                        if (formAccountId.isEmpty() && accounts.isNotEmpty()) {
                            formAccountId = accounts.first().id
                            if (accounts.size > 1) formDestAccountId = accounts[1].id
                        }
                        if (importTargetAccountId.isEmpty() && accounts.isNotEmpty()) {
                            importTargetAccountId = accounts.first().id
                        }
                    }
                }
                if (categories.isEmpty()) {
                    val catRes = api.listCategories(bearer)
                    if (catRes.isSuccessful && catRes.body()?.data != null) {
                        categories = catRes.body()!!.data!!
                    }
                }

                val (startDate, endDate) = computeDateRange(selectedPreset)
                val txRes = api.listTransactions(
                    authToken = bearer,
                    page = 1,
                    limit = 50,
                    startDate = startDate,
                    endDate = endDate,
                    accountId = selectedAccountId,
                    search = searchQuery.trim().ifBlank { null }
                )

                if (txRes.isSuccessful && txRes.body()?.data != null) {
                    val payload = txRes.body()!!.data!!
                    transactions = payload.items
                    summary = payload.summary
                } else {
                    errorMessage = txRes.body()?.message ?: "Failed to load transactions"
                }
            } catch (e: Exception) {
                errorMessage = e.localizedMessage ?: "Network unavailable"
            } finally {
                isLoading = false
            }
        }
    }

    LaunchedEffect(authToken, serverUrl, refreshSignal, selectedPreset, selectedAccountId) {
        loadLedger()
    }

    val textPrimary = bentoPrimaryTextColor()
    val textSecondary = bentoSecondaryTextColor()
    val borderColor = bentoBorderColor()
    val surfaceBg = bentoSurfaceColor()

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background),
        contentPadding = PaddingValues(start = 18.dp, end = 18.dp, top = 16.dp, bottom = 28.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        // Header
        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column {
                    Text(
                        text = "Ledger",
                        style = MaterialTheme.typography.headlineMedium,
                        color = textPrimary
                    )
                    Text(
                        text = "Filter range, track totals & label spends",
                        style = MaterialTheme.typography.bodyMedium,
                        color = textSecondary
                    )
                }

                Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                    if (!authToken.isNullOrBlank()) {
                        Surface(
                            modifier = Modifier
                                .size(40.dp)
                                .clip(CircleShape)
                                .clickable {
                                    importPreview = null
                                    showImportDialog = true
                                },
                            shape = CircleShape,
                            color = surfaceBg,
                            border = BorderStroke(1.dp, borderColor)
                        ) {
                            Box(contentAlignment = Alignment.Center) {
                                Icon(
                                    imageVector = Icons.Default.UploadFile,
                                    contentDescription = "Import Bank Statement",
                                    tint = CobaltAccent,
                                    modifier = Modifier.size(19.dp)
                                )
                            }
                        }

                        Surface(
                            modifier = Modifier
                                .clip(RoundedCornerShape(50))
                                .clickable { showAddDialog = true },
                            shape = RoundedCornerShape(50),
                            color = ObsidianPrimary
                        ) {
                            Row(
                                modifier = Modifier.padding(horizontal = 14.dp, vertical = 9.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(4.dp)
                            ) {
                                Icon(
                                    imageVector = Icons.Default.Add,
                                    contentDescription = "Add",
                                    tint = androidx.compose.ui.graphics.Color.White,
                                    modifier = Modifier.size(16.dp)
                                )
                                Text(
                                    text = "Add",
                                    style = MaterialTheme.typography.labelLarge,
                                    color = androidx.compose.ui.graphics.Color.White
                                )
                            }
                        }
                    }

                    Surface(
                        modifier = Modifier
                            .size(40.dp)
                            .clip(CircleShape)
                            .clickable { loadLedger() },
                        shape = CircleShape,
                        color = surfaceBg,
                        border = BorderStroke(1.dp, borderColor)
                    ) {
                        Box(contentAlignment = Alignment.Center) {
                            if (isLoading) {
                                CircularProgressIndicator(
                                    modifier = Modifier.size(16.dp),
                                    strokeWidth = 2.dp,
                                    color = CobaltAccent
                                )
                            } else {
                                Icon(
                                    imageVector = Icons.Default.Refresh,
                                    contentDescription = "Refresh",
                                    tint = textPrimary,
                                    modifier = Modifier.size(18.dp)
                                )
                            }
                        }
                    }
                }
            }
        }

        if (authToken.isNullOrBlank()) {
            item {
                BentoCard(contentPadding = PaddingValues(22.dp)) {
                    Text("Sign in required", style = MaterialTheme.typography.titleLarge, color = textPrimary)
                    Spacer(modifier = Modifier.height(6.dp))
                    Text(
                        "Connect your account in Settings to view live income, expenses, and rename auto-synced transactions.",
                        style = MaterialTheme.typography.bodyMedium,
                        color = textSecondary
                    )
                    Spacer(modifier = Modifier.height(16.dp))
                    BentoPrimaryButton(
                        text = "Open Settings",
                        icon = Icons.Default.Settings,
                        onClick = onNavigateSettings,
                        modifier = Modifier.fillMaxWidth()
                    )
                }
            }
            return@LazyColumn
        }

        if (!actionFeedback.isNullOrBlank()) {
            item {
                BentoCard(
                    containerColor = bentoMintTint(),
                    borderColor = PositiveGreen.copy(alpha = 0.3f),
                    contentPadding = PaddingValues(horizontal = 14.dp, vertical = 10.dp)
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = actionFeedback!!,
                            style = MaterialTheme.typography.bodyMedium,
                            color = PositiveGreen,
                            fontWeight = FontWeight.Medium,
                            modifier = Modifier.weight(1f)
                        )
                        IconButton(onClick = { actionFeedback = null }, modifier = Modifier.size(22.dp)) {
                            Icon(Icons.Default.Close, contentDescription = null, tint = PositiveGreen, modifier = Modifier.size(15.dp))
                        }
                    }
                }
            }
        }

        if (!errorMessage.isNullOrBlank()) {
            item {
                BentoCard(
                    containerColor = bentoRedTint(),
                    borderColor = NegativeRed.copy(alpha = 0.35f),
                    contentPadding = PaddingValues(14.dp)
                ) {
                    Text(errorMessage!!, style = MaterialTheme.typography.bodyMedium, color = NegativeRed)
                }
            }
        }

        // Search Bar
        item {
            OutlinedTextField(
                value = searchQuery,
                onValueChange = { searchQuery = it },
                placeholder = { Text("Search merchant, UPI note or bank...", color = textSecondary) },
                leadingIcon = { Icon(Icons.Default.Search, contentDescription = null, tint = textSecondary) },
                trailingIcon = {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        if (searchQuery.isNotEmpty()) {
                            IconButton(onClick = {
                                searchQuery = ""
                                loadLedger()
                            }) {
                                Icon(Icons.Default.Clear, contentDescription = "Clear", tint = textSecondary)
                            }
                        }
                        IconButton(onClick = { loadLedger() }) {
                            Icon(Icons.AutoMirrored.Filled.ArrowForward, contentDescription = "Apply search", tint = CobaltAccent)
                        }
                    }
                },
                singleLine = true,
                shape = RoundedCornerShape(14.dp),
                colors = OutlinedTextFieldDefaults.colors(
                    focusedContainerColor = surfaceBg,
                    unfocusedContainerColor = surfaceBg,
                    focusedBorderColor = CobaltAccent,
                    unfocusedBorderColor = borderColor
                ),
                modifier = Modifier.fillMaxWidth()
            )
        }

        // Date Presets
        item {
            LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                items(LedgerDatePreset.entries) { preset ->
                    BentoPill(
                        label = preset.label,
                        selected = selectedPreset == preset,
                        onClick = { selectedPreset = preset }
                    )
                }
            }
        }

        // Bank Filter Pills
        if (accounts.isNotEmpty()) {
            item {
                LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    item {
                        BentoPill(
                            label = "All Banks",
                            selected = selectedAccountId == null,
                            onClick = { selectedAccountId = null }
                        )
                    }
                    items(accounts, key = { it.id }) { acct ->
                        BentoPill(
                            label = acct.accountNickname,
                            selected = selectedAccountId == acct.id,
                            onClick = { selectedAccountId = acct.id }
                        )
                    }
                }
            }
        }

        // Period Summary Bento Strip
        summary?.let { s ->
            item {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    BentoCard(
                        modifier = Modifier.weight(1f),
                        contentPadding = PaddingValues(12.dp)
                    ) {
                        Text("Income", style = MaterialTheme.typography.labelSmall, color = textSecondary)
                        Spacer(modifier = Modifier.height(4.dp))
                        Text(
                            s.totalIncomeFormatted,
                            style = MaterialTheme.typography.titleMedium,
                            color = PositiveGreen,
                            fontWeight = FontWeight.Bold,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                    }
                    BentoCard(
                        modifier = Modifier.weight(1f),
                        contentPadding = PaddingValues(12.dp)
                    ) {
                        Text("Expense", style = MaterialTheme.typography.labelSmall, color = textSecondary)
                        Spacer(modifier = Modifier.height(4.dp))
                        Text(
                            s.totalExpenseFormatted,
                            style = MaterialTheme.typography.titleMedium,
                            color = NegativeRed,
                            fontWeight = FontWeight.Bold,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                    }
                    BentoCard(
                        modifier = Modifier.weight(1f),
                        contentPadding = PaddingValues(12.dp)
                    ) {
                        Text("Net", style = MaterialTheme.typography.labelSmall, color = textSecondary)
                        Spacer(modifier = Modifier.height(4.dp))
                        Text(
                            s.netFlowFormatted,
                            style = MaterialTheme.typography.titleMedium,
                            color = textPrimary,
                            fontWeight = FontWeight.Bold,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                    }
                }
            }
        }

        // Grouped Transactions Card
        if (transactions.isEmpty() && !isLoading) {
            item {
                BentoCard(contentPadding = PaddingValues(22.dp)) {
                    Text(
                        text = "No transactions in this range",
                        style = MaterialTheme.typography.titleMedium,
                        color = textPrimary
                    )
                    Spacer(modifier = Modifier.height(4.dp))
                    Text(
                        text = "Try switching the date pill to All Time or add a manual transaction above.",
                        style = MaterialTheme.typography.bodySmall,
                        color = textSecondary
                    )
                }
            }
        } else if (transactions.isNotEmpty()) {
            item {
                BentoCard(contentPadding = PaddingValues(0.dp)) {
                    transactions.forEachIndexed { index, tx ->
                        val isCredit = tx.direction.equals("CREDIT", ignoreCase = true)
                        val title = tx.merchant?.takeIf { it.isNotBlank() } ?: tx.description

                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clickable {
                                    txToEdit = tx
                                    editDesc = tx.description
                                    editMerchant = tx.merchant ?: ""
                                    editAccountId = tx.accountId
                                    editCategoryId = tx.categoryId
                                }
                                .padding(horizontal = 16.dp, vertical = 14.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(12.dp)
                        ) {
                            BentoIconBadge(
                                icon = when {
                                    tx.isTransfer -> Icons.Default.SwapHoriz
                                    isCredit -> Icons.Default.SouthWest
                                    else -> Icons.Default.NorthEast
                                },
                                tintColor = when {
                                    tx.isTransfer -> CobaltAccent
                                    isCredit -> PositiveGreen
                                    else -> NegativeRed
                                },
                                containerColor = when {
                                    tx.isTransfer -> bentoBlueTint()
                                    isCredit -> bentoMintTint()
                                    else -> bentoRedTint()
                                },
                                size = 40.dp,
                                iconSize = 18.dp
                            )

                            Column(modifier = Modifier.weight(1f)) {
                                Text(
                                    text = title,
                                    style = MaterialTheme.typography.titleMedium,
                                    color = textPrimary,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                                Spacer(modifier = Modifier.height(2.dp))
                                Text(
                                    text = "${tx.bankName} · ${tx.categoryName} · ${tx.paymentMethod}",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = textSecondary,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                            }

                            Column(horizontalAlignment = Alignment.End) {
                                Text(
                                    text = "${if (isCredit) "+" else "-"}${tx.amountFormatted}",
                                    style = MaterialTheme.typography.titleMedium,
                                    fontWeight = FontWeight.Bold,
                                    color = if (isCredit) PositiveGreen else textPrimary
                                )
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(4.dp)
                                ) {
                                    Text(
                                        text = tx.transactionDate.take(10),
                                        style = MaterialTheme.typography.labelSmall,
                                        color = textSecondary
                                    )
                                    Icon(
                                        imageVector = Icons.Default.Edit,
                                        contentDescription = "Edit",
                                        tint = textSecondary.copy(alpha = 0.7f),
                                        modifier = Modifier.size(12.dp)
                                    )
                                }
                            }
                        }

                        if (index < transactions.lastIndex) {
                            HorizontalDivider(
                                modifier = Modifier.padding(horizontal = 16.dp),
                                thickness = 1.dp,
                                color = borderColor
                            )
                        }
                    }
                }
            }
        }
    }

    // EDIT / RENAME TRANSACTION MODAL
    txToEdit?.let { tx ->
        AlertDialog(
            onDismissRequest = { if (!isUpdatingTx) txToEdit = null },
            shape = RoundedCornerShape(24.dp),
            containerColor = surfaceBg,
            title = { Text("Rename & Categorize", style = MaterialTheme.typography.titleLarge, color = textPrimary) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Text(
                        text = "${tx.amountFormatted} · ${tx.bankName}",
                        style = MaterialTheme.typography.labelMedium,
                        color = textSecondary
                    )
                    OutlinedTextField(
                        value = editMerchant,
                        onValueChange = { editMerchant = it },
                        label = { Text("Merchant / Where spent?") },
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
                    if (!tx.isTransfer && !tx.isReversal && accounts.isNotEmpty()) {
                        Text("Bank Account", style = MaterialTheme.typography.labelMedium, color = textSecondary)
                        LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            items(accounts.filter { it.status.equals("ACTIVE", ignoreCase = true) }, key = { it.id }) { acct ->
                                BentoPill(
                                    label = acct.accountNickname,
                                    selected = editAccountId == acct.id,
                                    onClick = { editAccountId = acct.id }
                                )
                            }
                        }
                    }
                    if (categories.isNotEmpty()) {
                        Text("Category", style = MaterialTheme.typography.labelMedium, color = textSecondary)
                        LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            items(categories, key = { it.id }) { cat ->
                                BentoPill(
                                    label = cat.name,
                                    selected = editCategoryId == cat.id,
                                    onClick = { editCategoryId = cat.id }
                                )
                            }
                        }
                    }
                    HorizontalDivider(thickness = 1.dp, color = borderColor)
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        if (!tx.isReversal) {
                            BentoSecondaryButton(
                                text = "Reverse",
                                icon = Icons.Default.Undo,
                                contentColor = AmberAccent,
                                borderColor = AmberAccent.copy(alpha = 0.45f),
                                enabled = !isUpdatingTx,
                                onClick = {
                                    val token = authToken?.trim().orEmpty()
                                    scope.launch {
                                        isUpdatingTx = true
                                        try {
                                            val res = ApiClient.create(serverUrl).reverseTransaction(
                                                "Bearer $token",
                                                tx.id,
                                                ReverseTransactionRequest("Reversed via Android app")
                                            )
                                            if (res.isSuccessful) {
                                                actionFeedback = "Transaction reversed cleanly."
                                                txToEdit = null
                                                loadLedger()
                                            } else {
                                                errorMessage = res.body()?.message ?: "Reverse failed (${res.code()})"
                                                txToEdit = null
                                            }
                                        } catch (e: Exception) {
                                            errorMessage = e.localizedMessage ?: "Network error"
                                            txToEdit = null
                                        } finally {
                                            isUpdatingTx = false
                                        }
                                    }
                                },
                                modifier = Modifier.weight(1f)
                            )
                        }
                        BentoSecondaryButton(
                            text = "Delete",
                            icon = Icons.Default.DeleteOutline,
                            contentColor = NegativeRed,
                            borderColor = NegativeRed.copy(alpha = 0.45f),
                            enabled = !isUpdatingTx,
                            onClick = {
                                val token = authToken?.trim().orEmpty()
                                scope.launch {
                                    isUpdatingTx = true
                                    try {
                                        val res = ApiClient.create(serverUrl).deleteTransaction("Bearer $token", tx.id)
                                        if (res.isSuccessful) {
                                            actionFeedback = "Deleted transaction & restored balance."
                                            txToEdit = null
                                            loadLedger()
                                        } else {
                                            errorMessage = res.body()?.message ?: "Delete failed (${res.code()})"
                                            txToEdit = null
                                        }
                                    } catch (e: Exception) {
                                        errorMessage = e.localizedMessage ?: "Network error"
                                        txToEdit = null
                                    } finally {
                                        isUpdatingTx = false
                                    }
                                }
                            },
                            modifier = Modifier.weight(1f)
                        )
                    }
                }
            },
            confirmButton = {
                BentoPrimaryButton(
                    text = if (isUpdatingTx) "Saving..." else "Save Changes",
                    enabled = !isUpdatingTx && (editDesc.isNotBlank() || editMerchant.isNotBlank()),
                    onClick = {
                        val token = authToken?.trim().orEmpty()
                        scope.launch {
                            isUpdatingTx = true
                            try {
                                val finalDesc = editDesc.trim().ifBlank { editMerchant.trim() }
                                val res = ApiClient.create(serverUrl).updateTransaction(
                                    "Bearer $token",
                                    tx.id,
                                    UpdateTransactionRequest(
                                        accountId = if (!tx.isTransfer && editAccountId.isNotBlank() && editAccountId != tx.accountId) editAccountId else null,
                                        description = finalDesc,
                                        merchant = editMerchant.trim().ifBlank { null },
                                        categoryId = editCategoryId
                                    )
                                )
                                if (res.isSuccessful) {
                                    actionFeedback = "Updated '$finalDesc' cleanly."
                                    txToEdit = null
                                    loadLedger()
                                } else {
                                    errorMessage = res.body()?.message ?: "Update failed"
                                }
                            } catch (e: Exception) {
                                errorMessage = e.localizedMessage ?: "Network error"
                            } finally {
                                isUpdatingTx = false
                            }
                        }
                    }
                )
            },
            dismissButton = {
                TextButton(onClick = { txToEdit = null }, enabled = !isUpdatingTx) {
                    Text("Cancel", color = textSecondary)
                }
            }
        )
    }

    // ADD MANUAL ENTRY OR INTERNAL TRANSFER DIALOG
    if (showAddDialog) {
        AlertDialog(
            onDismissRequest = { if (!isSavingEntry) showAddDialog = false },
            shape = RoundedCornerShape(24.dp),
            containerColor = surfaceBg,
            title = { Text("New Entry", style = MaterialTheme.typography.titleLarge, color = textPrimary) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        listOf("EXPENSE", "INCOME", "TRANSFER").forEach { mode ->
                            BentoPill(
                                label = mode.lowercase().replaceFirstChar { it.uppercase() },
                                selected = entryMode == mode,
                                onClick = { entryMode = mode }
                            )
                        }
                    }

                    if (accounts.isEmpty()) {
                        Text("Create a bank account on the Home tab first.", color = NegativeRed)
                    } else {
                        Text(
                            if (entryMode == "TRANSFER") "From Account" else "Bank Account",
                            style = MaterialTheme.typography.labelMedium,
                            color = textSecondary
                        )
                        LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            items(accounts, key = { it.id }) { acct ->
                                BentoPill(
                                    label = acct.accountNickname,
                                    selected = formAccountId == acct.id,
                                    onClick = { formAccountId = acct.id }
                                )
                            }
                        }

                        if (entryMode == "TRANSFER") {
                            Text("To Account", style = MaterialTheme.typography.labelMedium, color = textSecondary)
                            LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                items(accounts.filter { it.id != formAccountId }, key = { it.id }) { acct ->
                                    BentoPill(
                                        label = acct.accountNickname,
                                        selected = formDestAccountId == acct.id,
                                        onClick = { formDestAccountId = acct.id }
                                    )
                                }
                            }
                        }
                    }

                    OutlinedTextField(
                        value = formAmount,
                        onValueChange = { formAmount = it },
                        label = { Text("Amount (₹)") },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                        singleLine = true,
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.fillMaxWidth()
                    )

                    if (entryMode != "TRANSFER") {
                        OutlinedTextField(
                            value = formMerchant,
                            onValueChange = { formMerchant = it },
                            label = { Text("Where / Merchant (optional)") },
                            singleLine = true,
                            shape = RoundedCornerShape(12.dp),
                            modifier = Modifier.fillMaxWidth()
                        )
                    }

                    OutlinedTextField(
                        value = formDescription,
                        onValueChange = { formDescription = it },
                        label = { Text("Note / Description") },
                        singleLine = true,
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.fillMaxWidth()
                    )

                    if (entryMode != "TRANSFER" && categories.isNotEmpty()) {
                        LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            items(categories, key = { it.id }) { cat ->
                                BentoPill(
                                    label = cat.name,
                                    selected = formCategoryId == cat.id,
                                    onClick = { formCategoryId = cat.id }
                                )
                            }
                        }
                    }
                }
            },
            confirmButton = {
                BentoPrimaryButton(
                    text = if (isSavingEntry) "Saving..." else "Record",
                    enabled = !isSavingEntry && accounts.isNotEmpty() && formAmount.isNotBlank() && formAccountId.isNotBlank(),
                    onClick = {
                        val token = authToken?.trim().orEmpty()
                        scope.launch {
                            isSavingEntry = true
                            try {
                                val api = ApiClient.create(serverUrl)
                                val bearer = "Bearer $token"
                                val todayIso = LocalDate.now().format(DateTimeFormatter.ISO_LOCAL_DATE)

                                val ok = if (entryMode == "TRANSFER") {
                                    val res = api.createTransfer(
                                        bearer,
                                        CreateTransferRequest(
                                            sourceAccountId = formAccountId,
                                            destinationAccountId = formDestAccountId,
                                            amount = formAmount.trim(),
                                            transferDate = todayIso,
                                            notes = formDescription.trim().ifBlank { "Self Transfer" }
                                        )
                                    )
                                    res.isSuccessful
                                } else {
                                    val res = api.createTransaction(
                                        bearer,
                                        CreateTransactionRequest(
                                            accountId = formAccountId,
                                            amount = formAmount.trim(),
                                            direction = if (entryMode == "INCOME") "CREDIT" else "DEBIT",
                                            type = entryMode,
                                            transactionDate = todayIso,
                                            description = formDescription.trim().ifBlank {
                                                formMerchant.trim().ifBlank { "Manual ${entryMode.lowercase()}" }
                                            },
                                            merchant = formMerchant.trim().ifBlank { null },
                                            categoryId = formCategoryId
                                        )
                                    )
                                    res.isSuccessful
                                }

                                if (ok) {
                                    actionFeedback = "Recorded entry cleanly."
                                    formAmount = ""
                                    formDescription = ""
                                    formMerchant = ""
                                    showAddDialog = false
                                    loadLedger()
                                } else {
                                    errorMessage = "Could not save transaction. Verify amount and accounts."
                                }
                            } catch (e: Exception) {
                                errorMessage = e.localizedMessage ?: "Network error"
                            } finally {
                                isSavingEntry = false
                            }
                        }
                    }
                )
            },
            dismissButton = {
                TextButton(onClick = { showAddDialog = false }, enabled = !isSavingEntry) {
                    Text("Cancel", color = textSecondary)
                }
            }
        )
    }

    // BANK STATEMENT FILE PICKER & IMPORT DIALOG
    val statementPickerLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.OpenDocument()
    ) { uri ->
        if (uri == null) return@rememberLauncherForActivityResult
        val token = authToken?.trim().orEmpty()
        if (token.isEmpty() || importTargetAccountId.isEmpty()) return@rememberLauncherForActivityResult

        scope.launch {
            isImporting = true
            try {
                var fileName = "statement.csv"
                context.contentResolver.query(uri, null, null, null, null)?.use { cursor ->
                    val nameIdx = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME)
                    if (cursor.moveToFirst() && nameIdx >= 0) {
                        fileName = cursor.getString(nameIdx) ?: fileName
                    }
                }
                val bytes = context.contentResolver.openInputStream(uri)?.use { it.readBytes() }
                if (bytes == null || bytes.isEmpty()) {
                    errorMessage = "Could not read selected file."
                    isImporting = false
                    return@launch
                }
                val mimeType = context.contentResolver.getType(uri) ?: "application/octet-stream"
                val accountBody = importTargetAccountId.toRequestBody("text/plain".toMediaTypeOrNull())
                val fileBody = bytes.toRequestBody(mimeType.toMediaTypeOrNull())
                val filePart = MultipartBody.Part.createFormData("statement", fileName, fileBody)

                val res = ApiClient.create(serverUrl).uploadStatementForPreview(
                    "Bearer $token",
                    accountBody,
                    filePart
                )
                if (res.isSuccessful && res.body()?.data != null) {
                    importPreview = res.body()!!.data
                } else {
                    errorMessage = res.body()?.message ?: "Statement parse failed (${res.code()})"
                }
            } catch (e: Exception) {
                errorMessage = e.localizedMessage ?: "Import error"
            } finally {
                isImporting = false
            }
        }
    }

    if (showImportDialog) {
        AlertDialog(
            onDismissRequest = { if (!isImporting) showImportDialog = false },
            shape = RoundedCornerShape(24.dp),
            containerColor = surfaceBg,
            title = { Text("Import Bank Statement", style = MaterialTheme.typography.titleLarge, color = textPrimary) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    if (accounts.isEmpty()) {
                        Text("Create a bank account on the Home tab first.", color = NegativeRed)
                    } else if (importPreview == null) {
                        Text("Select target bank account", style = MaterialTheme.typography.labelMedium, color = textSecondary)
                        LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            items(accounts, key = { it.id }) { acct ->
                                BentoPill(
                                    label = acct.accountNickname,
                                    selected = importTargetAccountId == acct.id,
                                    onClick = { importTargetAccountId = acct.id }
                                )
                            }
                        }
                        Text(
                            "Supports CSV, Excel (.xlsx/.xls), and text-based PDF bank statements.",
                            style = MaterialTheme.typography.bodySmall,
                            color = textSecondary
                        )
                        BentoPrimaryButton(
                            text = if (isImporting) "Parsing file..." else "Choose Statement File",
                            icon = Icons.Default.UploadFile,
                            enabled = !isImporting && importTargetAccountId.isNotEmpty(),
                            onClick = {
                                statementPickerLauncher.launch(
                                    arrayOf("text/csv", "text/comma-separated-values", "application/pdf", "application/vnd.ms-excel", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "*/*")
                                )
                            },
                            modifier = Modifier.fillMaxWidth()
                        )
                    } else {
                        val preview = importPreview!!
                        Surface(shape = RoundedCornerShape(14.dp), color = bentoSubtleColor(), modifier = Modifier.fillMaxWidth()) {
                            Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                Text(preview.fileName, style = MaterialTheme.typography.titleMedium, color = textPrimary, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                Text("Total Rows: ${preview.totalRows} · New: ${preview.newRowsCount} · Duplicates Skipped: ${preview.duplicateRowsCount}", style = MaterialTheme.typography.bodySmall, color = textSecondary)
                                Text("Credits: ${preview.totalCreditFormatted} · Debits: ${preview.totalDebitFormatted}", style = MaterialTheme.typography.labelMedium, color = CobaltAccent)
                            }
                        }
                    }
                }
            },
            confirmButton = {
                if (importPreview != null) {
                    BentoPrimaryButton(
                        text = if (isImporting) "Importing..." else "Confirm (${importPreview!!.newRowsCount} rows)",
                        enabled = !isImporting && importPreview!!.newRowsCount > 0,
                        onClick = {
                            val token = authToken?.trim().orEmpty()
                            val id = importPreview!!.importId
                            scope.launch {
                                isImporting = true
                                try {
                                    val res = ApiClient.create(serverUrl).confirmStatementImport("Bearer $token", id)
                                    if (res.isSuccessful) {
                                        actionFeedback = res.body()?.message ?: "Statement imported cleanly."
                                        importPreview = null
                                        showImportDialog = false
                                        loadLedger()
                                    } else {
                                        errorMessage = res.body()?.message ?: "Confirm failed"
                                    }
                                } catch (e: Exception) {
                                    errorMessage = e.localizedMessage ?: "Network error"
                                } finally {
                                    isImporting = false
                                }
                            }
                        }
                    )
                }
            },
            dismissButton = {
                TextButton(onClick = { showImportDialog = false }, enabled = !isImporting) {
                    Text("Close", color = textSecondary)
                }
            }
        )
    }
}
