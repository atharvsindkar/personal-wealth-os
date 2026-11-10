package com.personalwealthos.app.ui.screens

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
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.personalwealthos.app.data.remote.*
import com.personalwealthos.app.ui.theme.*
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

@Composable
fun NativeDashboardScreen(
    serverUrl: String,
    authToken: String?,
    refreshSignal: Int,
    onNavigateSettings: () -> Unit,
    onNavigateLedger: () -> Unit
) {
    val scope = rememberCoroutineScope()
    var overview by remember { mutableStateOf<DashboardOverviewDto?>(null) }
    var accounts by remember { mutableStateOf<List<BankAccountDto>>(emptyList()) }
    var categories by remember { mutableStateOf<List<CategoryDto>>(emptyList()) }
    var isLoading by remember { mutableStateOf(false) }
    var errorMsg by remember { mutableStateOf<String?>(null) }

    // Add Account modal
    var showAddAccount by remember { mutableStateOf(false) }
    var bankNameInput by remember { mutableStateOf("") }
    var nicknameInput by remember { mutableStateOf("") }
    var last4Input by remember { mutableStateOf("") }
    var accountTypeInput by remember { mutableStateOf("SAVINGS") }
    var openingBalInput by remember { mutableStateOf("0") }
    var actionSubmitting by remember { mutableStateOf(false) }

    // Delete Account confirm modal
    var deleteTarget by remember { mutableStateOf<BankAccountDto?>(null) }

    // Rename Recent Transaction modal
    var renameTarget by remember { mutableStateOf<RecentTransactionDto?>(null) }
    var renameDesc by remember { mutableStateOf("") }
    var renameMerchant by remember { mutableStateOf("") }
    var renameCatId by remember { mutableStateOf("") }

    fun loadDashboard() {
        if (authToken.isNullOrBlank()) return
        scope.launch {
            isLoading = true
            errorMsg = null
            try {
                val api = ApiClient.create(serverUrl)
                val bearer = "Bearer $authToken"
                val (ovRes, accRes, catRes) = withContext(Dispatchers.IO) {
                    Triple(
                        api.getDashboardOverview(bearer),
                        api.listAccounts(bearer),
                        api.listCategories(bearer)
                    )
                }
                if (ovRes.isSuccessful && ovRes.body()?.success == true) {
                    overview = ovRes.body()?.data
                } else {
                    errorMsg = "Server returned ${ovRes.code()} (Render may be waking up)"
                }
                if (accRes.isSuccessful && accRes.body()?.success == true) {
                    accounts = accRes.body()?.data ?: emptyList()
                }
                if (catRes.isSuccessful && catRes.body()?.success == true) {
                    categories = catRes.body()?.data ?: emptyList()
                }
            } catch (e: Exception) {
                errorMsg = "Connecting to server... (${e.localizedMessage ?: "Retry"})"
            } finally {
                isLoading = false
            }
        }
    }

    LaunchedEffect(authToken, serverUrl, refreshSignal) {
        if (!authToken.isNullOrBlank()) {
            loadDashboard()
        }
    }

    if (authToken.isNullOrBlank()) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(20.dp),
            verticalArrangement = Arrangement.Center
        ) {
            NeoGlassCard(containerColor = neoGlassColor()) {
                NeoBadge(text = "PERSONAL WEALTH OS", bgColor = AcidLime)
                Spacer(modifier = Modifier.height(12.dp))
                Text(
                    text = "Welcome to Your Native Vault",
                    style = MaterialTheme.typography.headlineLarge
                )
                Spacer(modifier = Modifier.height(8.dp))
                Text(
                    text = "Sign in once to unlock your live Net Worth, Bank Accounts, Monthly Ledger, Wealth Portfolio, and real-time SMS/UPI syncing.",
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.75f)
                )
                Spacer(modifier = Modifier.height(16.dp))
                NeoBrutalButton(
                    text = "Sign In & Connect Account",
                    icon = Icons.Default.LockOpen,
                    onClick = onNavigateSettings
                )
            }
        }
        return
    }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .padding(horizontal = 16.dp),
        contentPadding = PaddingValues(top = 16.dp, bottom = 28.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        // Header Row
        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column {
                    Text(
                        text = "OVERVIEW",
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.65f)
                    )
                    Text(
                        text = "Wealth Dashboard",
                        style = MaterialTheme.typography.headlineLarge
                    )
                }

                IconButton(onClick = { loadDashboard() }) {
                    if (isLoading) {
                        CircularProgressIndicator(modifier = Modifier.size(20.dp), strokeWidth = 2.5.dp)
                    } else {
                        Icon(imageVector = Icons.Default.Refresh, contentDescription = "Refresh")
                    }
                }
            }
        }

        if (errorMsg != null) {
            item {
                NeoGlassCard(containerColor = RedGlass) {
                    Text(text = errorMsg ?: "", fontSize = 12.sp, fontWeight = FontWeight.Bold, color = NegativeRed)
                    Spacer(modifier = Modifier.height(8.dp))
                    NeoBrutalButton(
                        text = "Retry Connection",
                        icon = Icons.Default.Refresh,
                        containerColor = AmberGold,
                        onClick = { loadDashboard() }
                    )
                }
            }
        }

        // Hero Net Worth Card
        item {
            NeoGlassCard(containerColor = neoGlassColor()) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = "TOTAL NET WORTH",
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.7f)
                    )
                    NeoBadge(text = "LIVE LEDGER", bgColor = AcidLime)
                }
                Spacer(modifier = Modifier.height(8.dp))
                Text(
                    text = overview?.netWorth?.formatted ?: "₹0.00",
                    fontSize = 34.sp,
                    fontWeight = FontWeight.Black,
                    letterSpacing = (-1).sp
                )
                Spacer(modifier = Modifier.height(12.dp))
                HorizontalDivider(color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.15f))
                Spacer(modifier = Modifier.height(10.dp))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Column {
                        Text(
                            text = "ASSETS",
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.6f)
                        )
                        Text(
                            text = overview?.totalAssets?.formatted ?: "₹0.00",
                            fontSize = 16.sp,
                            fontWeight = FontWeight.ExtraBold,
                            color = PositiveGreen
                        )
                    }
                    Column(horizontalAlignment = Alignment.End) {
                        Text(
                            text = "LIABILITIES",
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.6f)
                        )
                        Text(
                            text = overview?.totalLiabilities?.formatted ?: "₹0.00",
                            fontSize = 16.sp,
                            fontWeight = FontWeight.ExtraBold,
                            color = NegativeRed
                        )
                    }
                }
            }
        }

        // Monthly Cashflow Grid
        item {
            val cf = overview?.cashFlow
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                NeoGlassCard(
                    modifier = Modifier.weight(1f),
                    containerColor = MintGlass
                ) {
                    Text(text = "INCOME", style = MaterialTheme.typography.labelSmall)
                    Spacer(modifier = Modifier.height(4.dp))
                    Text(
                        text = cf?.incomeFormatted ?: "₹0.00",
                        fontSize = 16.sp,
                        fontWeight = FontWeight.Black,
                        color = PositiveGreen
                    )
                }
                NeoGlassCard(
                    modifier = Modifier.weight(1f),
                    containerColor = RedGlass
                ) {
                    Text(text = "EXPENSE", style = MaterialTheme.typography.labelSmall)
                    Spacer(modifier = Modifier.height(4.dp))
                    Text(
                        text = cf?.expenseFormatted ?: "₹0.00",
                        fontSize = 16.sp,
                        fontWeight = FontWeight.Black,
                        color = NegativeRed
                    )
                }
            }
            Spacer(modifier = Modifier.height(10.dp))
            NeoGlassCard(containerColor = LimeGlass) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column {
                        Text(
                            text = "THIS MONTH SAVINGS (${cf?.monthName ?: "Current"})",
                            style = MaterialTheme.typography.labelSmall
                        )
                        Text(
                            text = cf?.savingsFormatted ?: "₹0.00",
                            fontSize = 20.sp,
                            fontWeight = FontWeight.Black
                        )
                    }
                    NeoBadge(
                        text = "${String.format(java.util.Locale.US, "%.1f", cf?.savingsRatePercentage ?: 0.0)}% SAVED",
                        bgColor = AccentSky
                    )
                }
            }
        }

        // Bank Accounts Header + Add Account CTA
        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column {
                    Text(text = "BANK ACCOUNTS", style = MaterialTheme.typography.labelSmall)
                    Text(text = "Connected Vaults (${accounts.size})", style = MaterialTheme.typography.titleMedium)
                }
                Box(modifier = Modifier.width(135.dp)) {
                    NeoBrutalButton(
                        text = "Add Bank",
                        icon = Icons.Default.Add,
                        onClick = {
                            bankNameInput = ""
                            nicknameInput = ""
                            last4Input = ""
                            accountTypeInput = "SAVINGS"
                            openingBalInput = "0"
                            showAddAccount = true
                        }
                    )
                }
            }
        }

        if (accounts.isEmpty()) {
            item {
                NeoGlassCard {
                    Text(
                        text = "No bank accounts configured yet. Tap 'Add Bank' above with your real opening balance & last 4 digits so incoming SMS routes accurately.",
                        style = MaterialTheme.typography.bodyMedium
                    )
                }
            }
        } else {
            items(accounts, key = { it.id }) { acc ->
                NeoGlassCard {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(6.dp)
                            ) {
                                Text(
                                    text = acc.accountNickname,
                                    fontWeight = FontWeight.Black,
                                    fontSize = 15.sp
                                )
                                NeoBadge(text = acc.accountType, bgColor = AmberGold)
                            }
                            Spacer(modifier = Modifier.height(3.dp))
                            Text(
                                text = acc.bankName + (if (!acc.lastFourDigits.isNullOrBlank()) " •• ${acc.lastFourDigits}" else " (Add last 4 digits for SMS)"),
                                fontSize = 11.sp,
                                fontFamily = FontFamily.Monospace,
                                color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.7f)
                            )
                        }

                        Column(horizontalAlignment = Alignment.End) {
                            Text(
                                text = acc.currentBalanceFormatted,
                                fontWeight = FontWeight.Black,
                                fontSize = 17.sp
                            )
                            IconButton(
                                onClick = { deleteTarget = acc },
                                modifier = Modifier.size(28.dp)
                            ) {
                                Icon(
                                    imageVector = Icons.Default.Delete,
                                    contentDescription = "Delete account",
                                    tint = NegativeRed,
                                    modifier = Modifier.size(16.dp)
                                )
                            }
                        }
                    }
                }
            }
        }

        // Recent Transactions Header
        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column {
                    Text(text = "RECENT ACTIVITY", style = MaterialTheme.typography.labelSmall)
                    Text(text = "Tap Pencil to Name Where You Spent", style = MaterialTheme.typography.titleMedium)
                }
                TextButton(onClick = onNavigateLedger) {
                    Text("See All", fontWeight = FontWeight.ExtraBold)
                }
            }
        }

        val recents = overview?.recentTransactions ?: emptyList()
        if (recents.isEmpty()) {
            item {
                NeoGlassCard {
                    Text(
                        text = "No transactions recorded yet since your Fresh Start.",
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.65f)
                    )
                }
            }
        } else {
            items(recents, key = { it.id }) { tx ->
                val isDebit = tx.direction == "DEBIT"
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
                            Spacer(modifier = Modifier.height(4.dp))
                            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                NeoBadge(text = tx.accountNickname, bgColor = SkyGlass)
                                NeoBadge(text = tx.categoryName, bgColor = GoldGlass)
                            }
                        }

                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(4.dp)
                        ) {
                            Text(
                                text = (if (isDebit) "-" else "+") + tx.amountFormatted,
                                fontWeight = FontWeight.Black,
                                fontSize = 14.sp,
                                color = if (isDebit) NegativeRed else PositiveGreen
                            )
                            IconButton(
                                onClick = {
                                    renameTarget = tx
                                    renameDesc = tx.description
                                    renameMerchant = tx.merchant ?: ""
                                    renameCatId = ""
                                },
                                modifier = Modifier.size(28.dp)
                            ) {
                                Icon(
                                    imageVector = Icons.Default.Edit,
                                    contentDescription = "Rename",
                                    modifier = Modifier.size(15.dp)
                                )
                            }
                        }
                    }
                }
            }
        }
    }

    // ADD ACCOUNT MODAL
    if (showAddAccount) {
        AlertDialog(
            onDismissRequest = { showAddAccount = false },
            title = { Text("Add Bank Account", fontWeight = FontWeight.Black) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(
                        value = bankNameInput,
                        onValueChange = { bankNameInput = it },
                        label = { Text("Bank Name (e.g. Kotak, SBI)") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedTextField(
                        value = nicknameInput,
                        onValueChange = { nicknameInput = it },
                        label = { Text("Account Nickname (e.g. Salary)") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedTextField(
                        value = last4Input,
                        onValueChange = { if (it.length <= 4) last4Input = it.filter { ch -> ch.isDigit() } },
                        label = { Text("Last 4 Digits (for SMS Match)") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedTextField(
                        value = openingBalInput,
                        onValueChange = { openingBalInput = it },
                        label = { Text("Opening Balance (₹)") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        listOf("SAVINGS", "CURRENT", "CASH", "CREDIT_CARD").forEach { t ->
                            NeoFilterPill(
                                label = t.take(4),
                                selected = accountTypeInput == t,
                                onClick = { accountTypeInput = t }
                            )
                        }
                    }
                }
            },
            confirmButton = {
                Button(
                    enabled = !actionSubmitting && bankNameInput.isNotBlank() && nicknameInput.isNotBlank(),
                    onClick = {
                        scope.launch {
                            actionSubmitting = true
                            try {
                                val api = ApiClient.create(serverUrl)
                                val resp = withContext(Dispatchers.IO) {
                                    api.createAccount(
                                        authToken = "Bearer $authToken",
                                        request = CreateAccountRequest(
                                            bankName = bankNameInput.trim(),
                                            accountNickname = nicknameInput.trim(),
                                            lastFourDigits = last4Input.ifBlank { null },
                                            accountType = accountTypeInput,
                                            openingBalance = openingBalInput.ifBlank { "0" }
                                        )
                                    )
                                }
                                if (resp.isSuccessful) {
                                    showAddAccount = false
                                    loadDashboard()
                                }
                            } finally {
                                actionSubmitting = false
                            }
                        }
                    }
                ) {
                    Text(if (actionSubmitting) "Saving..." else "Create")
                }
            },
            dismissButton = {
                TextButton(onClick = { showAddAccount = false }) { Text("Cancel") }
            }
        )
    }

    // DELETE ACCOUNT CONFIRM DIALOG
    if (deleteTarget != null) {
        val target = deleteTarget!!
        AlertDialog(
            onDismissRequest = { deleteTarget = null },
            title = { Text("Delete ${target.accountNickname}?", color = NegativeRed, fontWeight = FontWeight.Black) },
            text = { Text("Removes ${target.bankName} and its associated transactions permanently.") },
            confirmButton = {
                Button(
                    colors = ButtonDefaults.buttonColors(containerColor = NegativeRed, contentColor = Color.White),
                    enabled = !actionSubmitting,
                    onClick = {
                        scope.launch {
                            actionSubmitting = true
                            try {
                                val api = ApiClient.create(serverUrl)
                                withContext(Dispatchers.IO) {
                                    api.deleteAccount("Bearer $authToken", target.id)
                                }
                                deleteTarget = null
                                loadDashboard()
                            } finally {
                                actionSubmitting = false
                            }
                        }
                    }
                ) { Text("Delete") }
            },
            dismissButton = {
                TextButton(onClick = { deleteTarget = null }) { Text("Cancel") }
            }
        )
    }

    // RENAME RECENT TRANSACTION DIALOG
    if (renameTarget != null) {
        val target = renameTarget!!
        AlertDialog(
            onDismissRequest = { renameTarget = null },
            title = { Text("Name Where You Spent", fontWeight = FontWeight.Black) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(
                        value = renameDesc,
                        onValueChange = { renameDesc = it },
                        label = { Text("Where / Purpose") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedTextField(
                        value = renameMerchant,
                        onValueChange = { renameMerchant = it },
                        label = { Text("Merchant / Person") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    if (categories.isNotEmpty()) {
                        Text("Category:", style = MaterialTheme.typography.labelSmall)
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(6.dp)
                        ) {
                            categories.take(4).forEach { cat ->
                                NeoFilterPill(
                                    label = cat.name.take(8),
                                    selected = renameCatId == cat.id,
                                    onClick = { renameCatId = cat.id }
                                )
                            }
                        }
                    }
                }
            },
            confirmButton = {
                Button(
                    enabled = !actionSubmitting && renameDesc.isNotBlank(),
                    onClick = {
                        scope.launch {
                            actionSubmitting = true
                            try {
                                val api = ApiClient.create(serverUrl)
                                withContext(Dispatchers.IO) {
                                    api.updateTransaction(
                                        authToken = "Bearer $authToken",
                                        transactionId = target.id,
                                        request = UpdateTransactionRequest(
                                            description = renameDesc.trim(),
                                            merchant = renameMerchant.trim().ifBlank { null },
                                            categoryId = renameCatId.ifBlank { null }
                                        )
                                    )
                                }
                                renameTarget = null
                                loadDashboard()
                            } finally {
                                actionSubmitting = false
                            }
                        }
                    }
                ) { Text("Save") }
            },
            dismissButton = {
                TextButton(onClick = { renameTarget = null }) { Text("Cancel") }
            }
        )
    }
}
