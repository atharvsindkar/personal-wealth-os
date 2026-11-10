package com.personalwealthos.app.ui.screens

import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.personalwealthos.app.data.remote.*
import com.personalwealthos.app.ui.theme.*
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale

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
    var totalCount by remember { mutableIntStateOf(0) }
    var accounts by remember { mutableStateOf<List<BankAccountDto>>(emptyList()) }
    var categories by remember { mutableStateOf<List<CategoryDto>>(emptyList()) }

    var datePreset by remember { mutableStateOf("THIS_MONTH") } // THIS_MONTH, LAST_MONTH, 3M, ALL
    var selectedAccountId by remember { mutableStateOf<String?>(null) }
    var searchQuery by remember { mutableStateOf("") }
    var isLoading by remember { mutableStateOf(false) }

    // Add Tx modal
    var showAddTx by remember { mutableStateOf(false) }
    var addType by remember { mutableStateOf("EXPENSE") }
    var addAmount by remember { mutableStateOf("") }
    var addDesc by remember { mutableStateOf("") }
    var addAccountId by remember { mutableStateOf("") }
    var addCategoryId by remember { mutableStateOf("") }
    var submitting by remember { mutableStateOf(false) }

    // Edit Tx modal
    var editTarget by remember { mutableStateOf<TransactionItemDto?>(null) }
    var editDesc by remember { mutableStateOf("") }
    var editMerchant by remember { mutableStateOf("") }
    var editCatId by remember { mutableStateOf("") }

    fun computeDateRange(preset: String): Pair<String?, String?> {
        val fmt = SimpleDateFormat("yyyy-MM-dd", Locale.US)
        val cal = Calendar.getInstance()
        return when (preset) {
            "THIS_MONTH" -> {
                cal.set(Calendar.DAY_OF_MONTH, 1)
                val start = fmt.format(cal.time)
                cal.set(Calendar.DAY_OF_MONTH, cal.getActualMaximum(Calendar.DAY_OF_MONTH))
                val end = fmt.format(cal.time)
                start to end
            }
            "LAST_MONTH" -> {
                cal.add(Calendar.MONTH, -1)
                cal.set(Calendar.DAY_OF_MONTH, 1)
                val start = fmt.format(cal.time)
                cal.set(Calendar.DAY_OF_MONTH, cal.getActualMaximum(Calendar.DAY_OF_MONTH))
                val end = fmt.format(cal.time)
                start to end
            }
            "3M" -> {
                cal.set(Calendar.DAY_OF_MONTH, cal.getActualMaximum(Calendar.DAY_OF_MONTH))
                val end = fmt.format(cal.time)
                cal.add(Calendar.MONTH, -2)
                cal.set(Calendar.DAY_OF_MONTH, 1)
                val start = fmt.format(cal.time)
                start to end
            }
            else -> null to null
        }
    }

    fun loadTransactions() {
        if (authToken.isNullOrBlank()) return
        scope.launch {
            isLoading = true
            try {
                val api = ApiClient.create(serverUrl)
                val bearer = "Bearer $authToken"
                val (startDate, endDate) = computeDateRange(datePreset)

                val (txRes, accRes, catRes) = withContext(Dispatchers.IO) {
                    Triple(
                        api.listTransactions(
                            authToken = bearer,
                            page = 1,
                            limit = 60,
                            startDate = startDate,
                            endDate = endDate,
                            accountId = selectedAccountId,
                            search = searchQuery.trim().ifBlank { null }
                        ),
                        api.listAccounts(bearer),
                        api.listCategories(bearer)
                    )
                }
                if (txRes.isSuccessful && txRes.body()?.success == true) {
                    val data = txRes.body()?.data
                    transactions = data?.items ?: emptyList()
                    summary = data?.summary
                    totalCount = data?.pagination?.totalCount ?: 0
                }
                if (accRes.isSuccessful && accRes.body()?.success == true) {
                    accounts = accRes.body()?.data ?: emptyList()
                    if (addAccountId.isBlank() && accounts.isNotEmpty()) {
                        addAccountId = accounts.first().id
                    }
                }
                if (catRes.isSuccessful && catRes.body()?.success == true) {
                    categories = catRes.body()?.data ?: emptyList()
                }
            } finally {
                isLoading = false
            }
        }
    }

    LaunchedEffect(authToken, serverUrl, datePreset, selectedAccountId, refreshSignal) {
        if (!authToken.isNullOrBlank()) {
            loadTransactions()
        }
    }

    if (authToken.isNullOrBlank()) {
        Column(
            modifier = Modifier.fillMaxSize().padding(20.dp),
            verticalArrangement = Arrangement.Center
        ) {
            NeoGlassCard {
                Text("Sign In Required", style = MaterialTheme.typography.headlineLarge)
                Spacer(modifier = Modifier.height(8.dp))
                Text("Connect your account to inspect your monthly ledger, totals, and categories.")
                Spacer(modifier = Modifier.height(14.dp))
                NeoBrutalButton(text = "Go to Settings Sign In", onClick = onNavigateSettings)
            }
        }
        return
    }

    LazyColumn(
        modifier = Modifier.fillMaxSize().padding(horizontal = 16.dp),
        contentPadding = PaddingValues(top = 16.dp, bottom = 28.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column {
                    Text(text = "DOUBLE-ENTRY LEDGER", style = MaterialTheme.typography.labelSmall)
                    Text(text = "Transactions", style = MaterialTheme.typography.headlineLarge)
                }

                Box(modifier = Modifier.width(120.dp)) {
                    NeoBrutalButton(
                        text = "Add Tx",
                        icon = Icons.Default.Add,
                        onClick = {
                            addAmount = ""
                            addDesc = ""
                            addType = "EXPENSE"
                            if (accounts.isNotEmpty()) addAccountId = accounts.first().id
                            showAddTx = true
                        }
                    )
                }
            }
        }

        // Date Range Preset Chips
        item {
            Row(
                modifier = Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                listOf(
                    "THIS_MONTH" to "This Month",
                    "LAST_MONTH" to "Last Month",
                    "3M" to "Last 3 Months",
                    "ALL" to "All Time"
                ).forEach { (key, label) ->
                    NeoFilterPill(
                        label = label,
                        selected = datePreset == key,
                        onClick = { datePreset = key }
                    )
                }
            }
        }

        // Account Filter Chips
        if (accounts.isNotEmpty()) {
            item {
                Row(
                    modifier = Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    NeoFilterPill(
                        label = "All Banks",
                        selected = selectedAccountId == null,
                        onClick = { selectedAccountId = null }
                    )
                    accounts.forEach { acc ->
                        NeoFilterPill(
                            label = acc.accountNickname,
                            selected = selectedAccountId == acc.id,
                            onClick = { selectedAccountId = acc.id }
                        )
                    }
                }
            }
        }

        // Search Box
        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                OutlinedTextField(
                    value = searchQuery,
                    onValueChange = { searchQuery = it },
                    placeholder = { Text("Search merchant or purpose...", fontSize = 12.sp) },
                    singleLine = true,
                    modifier = Modifier.weight(1f)
                )
                IconButton(onClick = { loadTransactions() }) {
                    Icon(imageVector = Icons.Default.Search, contentDescription = "Search")
                }
            }
        }

        // Period Totals Banner
        if (summary != null) {
            item {
                val s = summary!!
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        NeoGlassCard(modifier = Modifier.weight(1f), containerColor = MintGlass) {
                            Text("PERIOD INCOME", style = MaterialTheme.typography.labelSmall)
                            Text(
                                text = "+${s.totalIncomeFormatted}",
                                fontWeight = FontWeight.Black,
                                fontSize = 15.sp,
                                color = PositiveGreen
                            )
                        }
                        NeoGlassCard(modifier = Modifier.weight(1f), containerColor = RedGlass) {
                            Text("PERIOD EXPENSE", style = MaterialTheme.typography.labelSmall)
                            Text(
                                text = "-${s.totalExpenseFormatted}",
                                fontWeight = FontWeight.Black,
                                fontSize = 15.sp,
                                color = NegativeRed
                            )
                        }
                    }

                    NeoGlassCard(containerColor = LimeGlass) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column {
                                Text("NET PERIOD SAVINGS", style = MaterialTheme.typography.labelSmall)
                                Text(
                                    text = s.netFlowFormatted,
                                    fontWeight = FontWeight.Black,
                                    fontSize = 18.sp
                                )
                            }
                            NeoBadge(
                                text = "${s.savingsRatePercentage}% • $totalCount TX",
                                bgColor = AccentSky
                            )
                        }
                    }
                }
            }
        }

        if (isLoading) {
            item {
                Box(modifier = Modifier.fillMaxWidth().padding(24.dp), contentAlignment = Alignment.Center) {
                    CircularProgressIndicator()
                }
            }
        } else if (transactions.isEmpty()) {
            item {
                NeoGlassCard {
                    Text(
                        text = "No transactions match this period.",
                        style = MaterialTheme.typography.bodyMedium
                    )
                }
            }
        } else {
            items(transactions, key = { it.id }) { tx ->
                val isDebit = tx.type == "EXPENSE" || tx.direction == "DEBIT"
                val isTransfer = tx.type == "INTERNAL_TRANSFER" || tx.isTransfer
                NeoGlassCard {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = tx.description,
                                fontWeight = FontWeight.Bold,
                                fontSize = 13.sp,
                                maxLines = 2
                            )
                            if (!tx.merchant.isNullOrBlank()) {
                                Text(
                                    text = tx.merchant,
                                    fontSize = 11.sp,
                                    color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.7f)
                                )
                            }
                            Spacer(modifier = Modifier.height(6.dp))
                            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                NeoBadge(text = tx.accountNickname, bgColor = SkyGlass)
                                NeoBadge(text = tx.categoryName, bgColor = GoldGlass)
                            }
                            Spacer(modifier = Modifier.height(4.dp))
                            Text(
                                text = tx.transactionDate.take(10) + " • " + tx.paymentMethod,
                                fontSize = 10.sp,
                                fontFamily = FontFamily.Monospace,
                                color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.55f)
                            )
                        }

                        Column(horizontalAlignment = Alignment.End) {
                            Text(
                                text = (if (isTransfer) "" else if (isDebit) "-" else "+") + tx.amountFormatted,
                                fontWeight = FontWeight.Black,
                                fontSize = 15.sp,
                                color = if (isTransfer) ElectricCobalt else if (isDebit) NegativeRed else PositiveGreen
                            )
                            if (!tx.isReversal) {
                                IconButton(
                                    onClick = {
                                        editTarget = tx
                                        editDesc = tx.description
                                        editMerchant = tx.merchant ?: ""
                                        editCatId = tx.categoryId ?: ""
                                    },
                                    modifier = Modifier.size(28.dp)
                                ) {
                                    Icon(
                                        imageVector = Icons.Default.Edit,
                                        contentDescription = "Edit transaction",
                                        modifier = Modifier.size(16.dp)
                                    )
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    // ADD MANUAL TRANSACTION DIALOG
    if (showAddTx) {
        AlertDialog(
            onDismissRequest = { showAddTx = false },
            title = { Text("Record Transaction", fontWeight = FontWeight.Black) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        listOf("EXPENSE", "INCOME", "REFUND").forEach { t ->
                            NeoFilterPill(label = t, selected = addType == t, onClick = { addType = t })
                        }
                    }
                    OutlinedTextField(
                        value = addAmount,
                        onValueChange = { addAmount = it },
                        label = { Text("Amount (₹)") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedTextField(
                        value = addDesc,
                        onValueChange = { addDesc = it },
                        label = { Text("Where You Spent / Title") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    if (accounts.isNotEmpty()) {
                        Text("Account:", style = MaterialTheme.typography.labelSmall)
                        Row(
                            modifier = Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()),
                            horizontalArrangement = Arrangement.spacedBy(6.dp)
                        ) {
                            accounts.forEach { acc ->
                                NeoFilterPill(
                                    label = acc.accountNickname,
                                    selected = addAccountId == acc.id,
                                    onClick = { addAccountId = acc.id }
                                )
                            }
                        }
                    }
                    if (categories.isNotEmpty()) {
                        Text("Category:", style = MaterialTheme.typography.labelSmall)
                        Row(
                            modifier = Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()),
                            horizontalArrangement = Arrangement.spacedBy(6.dp)
                        ) {
                            categories.forEach { cat ->
                                NeoFilterPill(
                                    label = cat.name,
                                    selected = addCategoryId == cat.id,
                                    onClick = { addCategoryId = cat.id }
                                )
                            }
                        }
                    }
                }
            },
            confirmButton = {
                Button(
                    enabled = !submitting && addAmount.isNotBlank() && addDesc.isNotBlank() && addAccountId.isNotBlank(),
                    onClick = {
                        scope.launch {
                            submitting = true
                            try {
                                val api = ApiClient.create(serverUrl)
                                val todayIso = SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Date())
                                val direction = if (addType == "EXPENSE") "DEBIT" else "CREDIT"
                                val resp = withContext(Dispatchers.IO) {
                                    api.createTransaction(
                                        authToken = "Bearer $authToken",
                                        request = CreateTransactionRequest(
                                            accountId = addAccountId,
                                            amount = addAmount.trim(),
                                            direction = direction,
                                            type = addType,
                                            transactionDate = todayIso,
                                            description = addDesc.trim(),
                                            categoryId = addCategoryId.ifBlank { null }
                                        )
                                    )
                                }
                                if (resp.isSuccessful) {
                                    showAddTx = false
                                    loadTransactions()
                                }
                            } finally {
                                submitting = false
                            }
                        }
                    }
                ) { Text(if (submitting) "Saving..." else "Save") }
            },
            dismissButton = {
                TextButton(onClick = { showAddTx = false }) { Text("Cancel") }
            }
        )
    }

    // EDIT / NAME TRANSACTION DIALOG
    if (editTarget != null) {
        val target = editTarget!!
        AlertDialog(
            onDismissRequest = { editTarget = null },
            title = { Text("Name & Categorize", fontWeight = FontWeight.Black) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(
                        value = editDesc,
                        onValueChange = { editDesc = it },
                        label = { Text("Where You Spent / Description") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedTextField(
                        value = editMerchant,
                        onValueChange = { editMerchant = it },
                        label = { Text("Merchant / Person") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    if (categories.isNotEmpty()) {
                        Text("Category:", style = MaterialTheme.typography.labelSmall)
                        Row(
                            modifier = Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()),
                            horizontalArrangement = Arrangement.spacedBy(6.dp)
                        ) {
                            categories.forEach { cat ->
                                NeoFilterPill(
                                    label = cat.name,
                                    selected = editCatId == cat.id,
                                    onClick = { editCatId = cat.id }
                                )
                            }
                        }
                    }
                }
            },
            confirmButton = {
                Button(
                    enabled = !submitting && editDesc.isNotBlank(),
                    onClick = {
                        scope.launch {
                            submitting = true
                            try {
                                val api = ApiClient.create(serverUrl)
                                val resp = withContext(Dispatchers.IO) {
                                    api.updateTransaction(
                                        authToken = "Bearer $authToken",
                                        transactionId = target.id,
                                        request = UpdateTransactionRequest(
                                            description = editDesc.trim(),
                                            merchant = editMerchant.trim().ifBlank { null },
                                            categoryId = editCatId.ifBlank { null }
                                        )
                                    )
                                }
                                if (resp.isSuccessful) {
                                    editTarget = null
                                    loadTransactions()
                                }
                            } finally {
                                submitting = false
                            }
                        }
                    }
                ) { Text(if (submitting) "Saving..." else "Update") }
            },
            dismissButton = {
                TextButton(onClick = { editTarget = null }) { Text("Cancel") }
            }
        )
    }
}
