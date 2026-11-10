package com.personalwealthos.app.ui.screens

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
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.personalwealthos.app.data.remote.*
import com.personalwealthos.app.ui.theme.*
import kotlinx.coroutines.launch
import kotlin.math.roundToInt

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
    var healthReport by remember { mutableStateOf<FinancialHealthReportDto?>(null) }
    var isLoading by remember { mutableStateOf(false) }
    var errorMessage by remember { mutableStateOf<String?>(null) }
    var actionFeedback by remember { mutableStateOf<String?>(null) }

    // Add Bank Dialog
    var showAddBankDialog by remember { mutableStateOf(false) }
    var bankName by remember { mutableStateOf("") }
    var accountNickname by remember { mutableStateOf("") }
    var lastFour by remember { mutableStateOf("") }
    var accountType by remember { mutableStateOf("SAVINGS") }
    var openingBalance by remember { mutableStateOf("0") }
    var isSubmittingBank by remember { mutableStateOf(false) }

    // Delete Account Dialog
    var accountToDelete by remember { mutableStateOf<BankAccountDto?>(null) }
    var isDeletingAccount by remember { mutableStateOf(false) }

    // Rename Recent Transaction Dialog
    var txToRename by remember { mutableStateOf<RecentTransactionDto?>(null) }
    var renameDesc by remember { mutableStateOf("") }
    var renameMerchant by remember { mutableStateOf("") }
    var isRenamingTx by remember { mutableStateOf(false) }

    fun loadDashboard() {
        val token = authToken?.trim().orEmpty()
        if (token.isEmpty()) {
            overview = null
            healthReport = null
            errorMessage = null
            return
        }
        scope.launch {
            isLoading = true
            errorMessage = null
            try {
                val api = ApiClient.create(serverUrl)
                val bearer = "Bearer $token"
                val res = api.getDashboardOverview(bearer)
                if (res.isSuccessful && res.body()?.data != null) {
                    overview = res.body()!!.data
                } else {
                    errorMessage = res.body()?.message ?: "Server error (${res.code()})"
                }

                try {
                    val insRes = api.getInsights(bearer)
                    if (insRes.isSuccessful && insRes.body()?.data != null) {
                        healthReport = insRes.body()!!.data
                    }
                } catch (_: Exception) {
                    // Optional secondary telemetry
                }
            } catch (e: Exception) {
                errorMessage = e.localizedMessage ?: "Network unavailable"
            } finally {
                isLoading = false
            }
        }
    }

    LaunchedEffect(authToken, serverUrl, refreshSignal) {
        loadDashboard()
    }

    val textPrimary = bentoPrimaryTextColor()
    val textSecondary = bentoSecondaryTextColor()
    val subtleBg = bentoSubtleColor()
    val borderColor = bentoBorderColor()

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background),
        contentPadding = PaddingValues(start = 18.dp, end = 18.dp, top = 16.dp, bottom = 28.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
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
                        text = "Personal Wealth OS",
                        style = MaterialTheme.typography.headlineMedium,
                        color = textPrimary
                    )
                    Text(
                        text = "Real-time cloud balance & cash flow",
                        style = MaterialTheme.typography.bodyMedium,
                        color = textSecondary
                    )
                }

                Surface(
                    modifier = Modifier
                        .size(42.dp)
                        .clip(CircleShape)
                        .clickable { loadDashboard() },
                    shape = CircleShape,
                    color = bentoSurfaceColor(),
                    border = BorderStroke(1.dp, borderColor)
                ) {
                    Box(contentAlignment = Alignment.Center) {
                        if (isLoading) {
                            CircularProgressIndicator(
                                modifier = Modifier.size(18.dp),
                                strokeWidth = 2.dp,
                                color = CobaltAccent
                            )
                        } else {
                            Icon(
                                imageVector = Icons.Default.Refresh,
                                contentDescription = "Refresh",
                                tint = textPrimary,
                                modifier = Modifier.size(20.dp)
                            )
                        }
                    }
                }
            }
        }

        if (!actionFeedback.isNullOrBlank()) {
            item {
                BentoCard(
                    containerColor = bentoMintTint(),
                    borderColor = PositiveGreen.copy(alpha = 0.3f),
                    contentPadding = PaddingValues(horizontal = 14.dp, vertical = 12.dp)
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Text(
                            text = actionFeedback!!,
                            style = MaterialTheme.typography.bodyMedium,
                            color = PositiveGreen,
                            fontWeight = FontWeight.Medium,
                            modifier = Modifier.weight(1f)
                        )
                        IconButton(
                            onClick = { actionFeedback = null },
                            modifier = Modifier.size(24.dp)
                        ) {
                            Icon(
                                Icons.Default.Close,
                                contentDescription = "Dismiss",
                                tint = PositiveGreen,
                                modifier = Modifier.size(16.dp)
                            )
                        }
                    }
                }
            }
        }

        // Unauthenticated State
        if (authToken.isNullOrBlank()) {
            item {
                BentoCard(contentPadding = PaddingValues(22.dp)) {
                    BentoIconBadge(
                        icon = Icons.Default.LockOpen,
                        tintColor = CobaltAccent,
                        containerColor = bentoBlueTint(),
                        size = 48.dp,
                        iconSize = 24.dp
                    )
                    Spacer(modifier = Modifier.height(14.dp))
                    Text(
                        text = "Connect your vault",
                        style = MaterialTheme.typography.titleLarge,
                        color = textPrimary
                    )
                    Spacer(modifier = Modifier.height(6.dp))
                    Text(
                        text = "Sign in inside Settings to view live balances across Kotak, SBI, Indian Bank, auto-synced UPI telemetry, and wealth analytics.",
                        style = MaterialTheme.typography.bodyMedium,
                        color = textSecondary
                    )
                    Spacer(modifier = Modifier.height(18.dp))
                    BentoPrimaryButton(
                        text = "Open Settings & Sign In",
                        icon = Icons.Default.Settings,
                        onClick = onNavigateSettings,
                        modifier = Modifier.fillMaxWidth()
                    )
                }
            }
            return@LazyColumn
        }

        if (errorMessage != null) {
            item {
                BentoCard(
                    containerColor = bentoRedTint(),
                    borderColor = NegativeRed.copy(alpha = 0.35f),
                    contentPadding = PaddingValues(16.dp)
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        Icon(Icons.Default.ErrorOutline, contentDescription = null, tint = NegativeRed)
                        Text(
                            text = errorMessage!!,
                            style = MaterialTheme.typography.bodyMedium,
                            color = NegativeRed,
                            modifier = Modifier.weight(1f)
                        )
                    }
                }
            }
        }

        val data = overview
        if (data == null && isLoading) {
            item {
                BentoCard(contentPadding = PaddingValues(28.dp)) {
                    Column(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalAlignment = Alignment.CenterHorizontally
                    ) {
                        CircularProgressIndicator(color = CobaltAccent, strokeWidth = 2.5.dp)
                        Spacer(modifier = Modifier.height(12.dp))
                        Text(
                            text = "Syncing live cloud balances...",
                            style = MaterialTheme.typography.bodyMedium,
                            color = textSecondary
                        )
                    }
                }
            }
            return@LazyColumn
        }

        if (data != null) {
            // 1. HERO NET WORTH BENTO CARD
            item {
                BentoCard(contentPadding = PaddingValues(20.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = "Total Net Worth",
                            style = MaterialTheme.typography.labelLarge,
                            color = textSecondary
                        )
                        BentoTag(
                            text = "${data.accounts.size} Banks Linked",
                            containerColor = bentoBlueTint(),
                            contentColor = CobaltAccent
                        )
                    }

                    Spacer(modifier = Modifier.height(8.dp))

                    Text(
                        text = data.netWorth.formatted,
                        style = MaterialTheme.typography.displayLarge.copy(fontSize = 34.sp),
                        color = textPrimary
                    )

                    Spacer(modifier = Modifier.height(16.dp))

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
                                Text(
                                    text = "Total Assets",
                                    style = MaterialTheme.typography.labelSmall,
                                    color = textSecondary
                                )
                                Spacer(modifier = Modifier.height(4.dp))
                                Text(
                                    text = data.totalAssets.formatted,
                                    style = MaterialTheme.typography.titleMedium,
                                    color = PositiveGreen,
                                    fontWeight = FontWeight.Bold
                                )
                            }
                        }

                        Surface(
                            modifier = Modifier.weight(1f),
                            shape = RoundedCornerShape(14.dp),
                            color = subtleBg
                        ) {
                            Column(modifier = Modifier.padding(12.dp)) {
                                Text(
                                    text = "Liabilities",
                                    style = MaterialTheme.typography.labelSmall,
                                    color = textSecondary
                                )
                                Spacer(modifier = Modifier.height(4.dp))
                                Text(
                                    text = data.totalLiabilities.formatted,
                                    style = MaterialTheme.typography.titleMedium,
                                    color = if (data.totalLiabilities.paise == "0") textPrimary else NegativeRed,
                                    fontWeight = FontWeight.Bold
                                )
                            }
                        }
                    }

                    data.totalAssets.breakdown?.let { breakdown ->
                        Spacer(modifier = Modifier.height(12.dp))
                        HorizontalDivider(thickness = 1.dp, color = borderColor)
                        Spacer(modifier = Modifier.height(10.dp))
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            Text(
                                text = "Liquid Banks: ${breakdown.bankBalance}",
                                style = MaterialTheme.typography.labelMedium,
                                color = textSecondary
                            )
                            Text(
                                text = "Invested: ${breakdown.investments}",
                                style = MaterialTheme.typography.labelMedium,
                                color = textSecondary
                            )
                        }
                    }
                }
            }

            // 2. 2-COLUMN BENTO ROW: MONTHLY CASH FLOW + FINANCIAL HEALTH GAUGE
            item {
                val computedScore = healthReport?.healthScore
                    ?: (55 + (data.cashFlow.savingsRatePercentage * 0.45)).roundToInt().coerceIn(25, 96)
                val band = healthReport?.scoreBand ?: if (computedScore >= 75) "STRONG" else "STEADY"

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    // Cash Flow Tile
                    BentoCard(
                        modifier = Modifier.weight(1f),
                        contentPadding = PaddingValues(16.dp)
                    ) {
                        Text(
                            text = data.cashFlow.monthName.ifBlank { "This Month" },
                            style = MaterialTheme.typography.labelLarge,
                            color = textSecondary
                        )
                        Spacer(modifier = Modifier.height(10.dp))

                        Text(
                            text = "Income",
                            style = MaterialTheme.typography.labelSmall,
                            color = textSecondary
                        )
                        Text(
                            text = data.cashFlow.incomeFormatted,
                            style = MaterialTheme.typography.titleMedium,
                            color = PositiveGreen,
                            fontWeight = FontWeight.Bold,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )

                        Spacer(modifier = Modifier.height(8.dp))

                        Text(
                            text = "Expense",
                            style = MaterialTheme.typography.labelSmall,
                            color = textSecondary
                        )
                        Text(
                            text = data.cashFlow.expenseFormatted,
                            style = MaterialTheme.typography.titleMedium,
                            color = NegativeRed,
                            fontWeight = FontWeight.Bold,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )

                        Spacer(modifier = Modifier.height(10.dp))
                        BentoTag(
                            text = "${"%.0f".format(data.cashFlow.savingsRatePercentage)}% Saved",
                            containerColor = if (data.cashFlow.savingsRatePercentage >= 20) bentoMintTint() else bentoAmberTint(),
                            contentColor = if (data.cashFlow.savingsRatePercentage >= 20) PositiveGreen else AmberAccent
                        )
                    }

                    // Health Score Gauge Tile
                    BentoCard(
                        modifier = Modifier.weight(1f),
                        contentPadding = PaddingValues(16.dp)
                    ) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text(
                                text = "Health Score",
                                style = MaterialTheme.typography.labelLarge,
                                color = textSecondary
                            )
                        }
                        Spacer(modifier = Modifier.height(8.dp))
                        Box(
                            modifier = Modifier.fillMaxWidth(),
                            contentAlignment = Alignment.Center
                        ) {
                            BentoHealthArcGauge(
                                score = computedScore,
                                size = 90.dp,
                                strokeWidth = 9.dp
                            )
                        }
                        Spacer(modifier = Modifier.height(6.dp))
                        Box(
                            modifier = Modifier.fillMaxWidth(),
                            contentAlignment = Alignment.Center
                        ) {
                            BentoTag(
                                text = band,
                                containerColor = if (computedScore >= 75) bentoMintTint() else bentoBlueTint(),
                                contentColor = if (computedScore >= 75) PositiveGreen else CobaltAccent
                            )
                        }
                    }
                }
            }

            // 3. BANK ACCOUNTS HORIZONTAL BENTO STRIP
            item {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = "Bank Accounts",
                        style = MaterialTheme.typography.titleMedium,
                        color = textPrimary
                    )
                    Surface(
                        modifier = Modifier
                            .clip(RoundedCornerShape(50))
                            .clickable { showAddBankDialog = true },
                        shape = RoundedCornerShape(50),
                        color = bentoSurfaceColor(),
                        border = BorderStroke(1.dp, borderColor)
                    ) {
                        Row(
                            modifier = Modifier.padding(horizontal = 12.dp, vertical = 6.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(4.dp)
                        ) {
                            Icon(
                                imageVector = Icons.Default.Add,
                                contentDescription = null,
                                tint = CobaltAccent,
                                modifier = Modifier.size(16.dp)
                            )
                            Text(
                                text = "Add Bank",
                                style = MaterialTheme.typography.labelMedium,
                                color = CobaltAccent,
                                fontWeight = FontWeight.SemiBold
                            )
                        }
                    }
                }
            }

            if (data.accounts.isEmpty()) {
                item {
                    BentoCard(
                        onClick = { showAddBankDialog = true },
                        contentPadding = PaddingValues(20.dp)
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(14.dp)
                        ) {
                            BentoIconBadge(
                                icon = Icons.Default.AccountBalance,
                                tintColor = CobaltAccent,
                                containerColor = bentoBlueTint()
                            )
                            Column(modifier = Modifier.weight(1f)) {
                                Text(
                                    text = "No accounts added yet",
                                    style = MaterialTheme.typography.titleMedium,
                                    color = textPrimary
                                )
                                Text(
                                    text = "Tap to add Kotak, SBI, Indian Bank or cash with your fresh opening balance.",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = textSecondary
                                )
                            }
                            Icon(Icons.AutoMirrored.Filled.ArrowForward, contentDescription = null, tint = textSecondary)
                        }
                    }
                }
            } else {
                item {
                    LazyRow(
                        horizontalArrangement = Arrangement.spacedBy(12.dp),
                        contentPadding = PaddingValues(end = 4.dp)
                    ) {
                        items(data.accounts, key = { it.id }) { acct ->
                            BentoCard(
                                modifier = Modifier.width(214.dp),
                                contentPadding = PaddingValues(16.dp)
                            ) {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.Top
                                ) {
                                    BentoIconBadge(
                                        icon = Icons.Default.AccountBalance,
                                        tintColor = CobaltAccent,
                                        containerColor = bentoBlueTint(),
                                        size = 36.dp,
                                        iconSize = 18.dp
                                    )
                                    IconButton(
                                        onClick = { accountToDelete = acct },
                                        modifier = Modifier.size(28.dp)
                                    ) {
                                        Icon(
                                            imageVector = Icons.Default.DeleteOutline,
                                            contentDescription = "Delete Account",
                                            tint = textSecondary,
                                            modifier = Modifier.size(18.dp)
                                        )
                                    }
                                }

                                Spacer(modifier = Modifier.height(12.dp))

                                Text(
                                    text = acct.accountNickname,
                                    style = MaterialTheme.typography.titleMedium,
                                    color = textPrimary,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                                Text(
                                    text = "${acct.bankName}${acct.lastFourDigits?.let { " ••$it" } ?: ""}",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = textSecondary,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )

                                Spacer(modifier = Modifier.height(12.dp))

                                Text(
                                    text = acct.currentBalanceFormatted,
                                    style = MaterialTheme.typography.titleLarge.copy(fontWeight = FontWeight.Bold),
                                    color = textPrimary,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                            }
                        }
                    }
                }
            }

            // 4. RECENT ACTIVITY BENTO LIST
            item {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = "Recent Activity",
                        style = MaterialTheme.typography.titleMedium,
                        color = textPrimary
                    )
                    Text(
                        text = "See all →",
                        style = MaterialTheme.typography.labelLarge,
                        color = CobaltAccent,
                        modifier = Modifier
                            .clip(RoundedCornerShape(8.dp))
                            .clickable(onClick = onNavigateLedger)
                            .padding(horizontal = 6.dp, vertical = 4.dp)
                    )
                }
            }

            if (data.recentTransactions.isEmpty()) {
                item {
                    BentoCard(contentPadding = PaddingValues(20.dp)) {
                        Text(
                            text = "No transactions recorded yet",
                            style = MaterialTheme.typography.titleMedium,
                            color = textPrimary
                        )
                        Spacer(modifier = Modifier.height(4.dp))
                        Text(
                            text = "Once UPI or Bank SMS arrives after your fresh-start anchor, it will auto-sync right here.",
                            style = MaterialTheme.typography.bodySmall,
                            color = textSecondary
                        )
                    }
                }
            } else {
                item {
                    BentoCard(contentPadding = PaddingValues(0.dp)) {
                        data.recentTransactions.forEachIndexed { index, tx ->
                            val isCredit = tx.direction.equals("CREDIT", ignoreCase = true)
                            val displayTitle = tx.merchant?.takeIf { it.isNotBlank() } ?: tx.description

                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clickable {
                                        txToRename = tx
                                        renameDesc = tx.description
                                        renameMerchant = tx.merchant ?: ""
                                    }
                                    .padding(horizontal = 16.dp, vertical = 14.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(12.dp)
                            ) {
                                BentoIconBadge(
                                    icon = if (isCredit) Icons.Default.SouthWest else Icons.Default.NorthEast,
                                    tintColor = if (isCredit) PositiveGreen else NegativeRed,
                                    containerColor = if (isCredit) bentoMintTint() else bentoRedTint(),
                                    size = 40.dp,
                                    iconSize = 18.dp
                                )

                                Column(modifier = Modifier.weight(1f)) {
                                    Text(
                                        text = displayTitle,
                                        style = MaterialTheme.typography.titleMedium,
                                        color = textPrimary,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis
                                    )
                                    Spacer(modifier = Modifier.height(2.dp))
                                    Text(
                                        text = "${tx.bankName} · ${tx.categoryName}",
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
                                    Text(
                                        text = tx.transactionDate.take(10),
                                        style = MaterialTheme.typography.labelSmall,
                                        color = textSecondary
                                    )
                                }
                            }

                            if (index < data.recentTransactions.lastIndex) {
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
    }

    // ADD BANK ACCOUNT MODAL
    if (showAddBankDialog) {
        AlertDialog(
            onDismissRequest = { if (!isSubmittingBank) showAddBankDialog = false },
            shape = RoundedCornerShape(24.dp),
            containerColor = bentoSurfaceColor(),
            title = {
                Text("Add Bank Account", style = MaterialTheme.typography.titleLarge, color = textPrimary)
            },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    OutlinedTextField(
                        value = bankName,
                        onValueChange = { bankName = it },
                        label = { Text("Bank Name (e.g. Kotak, SBI)") },
                        singleLine = true,
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedTextField(
                        value = accountNickname,
                        onValueChange = { accountNickname = it },
                        label = { Text("Account Nickname") },
                        singleLine = true,
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.fillMaxWidth()
                    )
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedTextField(
                            value = lastFour,
                            onValueChange = { if (it.length <= 4) lastFour = it.filter { ch -> ch.isDigit() } },
                            label = { Text("Last 4 Digits") },
                            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                            singleLine = true,
                            shape = RoundedCornerShape(12.dp),
                            modifier = Modifier.weight(1f)
                        )
                        OutlinedTextField(
                            value = openingBalance,
                            onValueChange = { openingBalance = it },
                            label = { Text("Opening ₹") },
                            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                            singleLine = true,
                            shape = RoundedCornerShape(12.dp),
                            modifier = Modifier.weight(1f)
                        )
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        listOf("SAVINGS", "CURRENT", "CASH").forEach { type ->
                            BentoPill(
                                label = type,
                                selected = accountType == type,
                                onClick = { accountType = type }
                            )
                        }
                    }
                }
            },
            confirmButton = {
                BentoPrimaryButton(
                    text = if (isSubmittingBank) "Saving..." else "Create",
                    enabled = !isSubmittingBank && bankName.isNotBlank(),
                    onClick = {
                        val token = authToken?.trim().orEmpty()
                        if (token.isEmpty()) return@BentoPrimaryButton
                        scope.launch {
                            isSubmittingBank = true
                            try {
                                val api = ApiClient.create(serverUrl)
                                val res = api.createAccount(
                                    "Bearer $token",
                                    CreateAccountRequest(
                                        bankName = bankName.trim(),
                                        accountNickname = accountNickname.trim().ifBlank { "${bankName.trim()} Account" },
                                        lastFourDigits = lastFour.trim().ifBlank { null },
                                        accountType = accountType,
                                        openingBalance = openingBalance.trim().ifBlank { "0" }
                                    )
                                )
                                if (res.isSuccessful) {
                                    actionFeedback = "Added ${bankName.trim()} cleanly."
                                    bankName = ""
                                    accountNickname = ""
                                    lastFour = ""
                                    openingBalance = "0"
                                    showAddBankDialog = false
                                    loadDashboard()
                                } else {
                                    errorMessage = res.body()?.message ?: "Failed to create account"
                                }
                            } catch (e: Exception) {
                                errorMessage = e.localizedMessage ?: "Network error"
                            } finally {
                                isSubmittingBank = false
                            }
                        }
                    }
                )
            },
            dismissButton = {
                TextButton(onClick = { showAddBankDialog = false }, enabled = !isSubmittingBank) {
                    Text("Cancel", color = textSecondary)
                }
            }
        )
    }

    // DELETE ACCOUNT CONFIRMATION DIALOG
    accountToDelete?.let { acct ->
        AlertDialog(
            onDismissRequest = { if (!isDeletingAccount) accountToDelete = null },
            shape = RoundedCornerShape(24.dp),
            containerColor = bentoSurfaceColor(),
            title = { Text("Remove ${acct.accountNickname}?", color = textPrimary) },
            text = {
                Text(
                    "This deletes ${acct.bankName} and recalculates your net worth immediately.",
                    style = MaterialTheme.typography.bodyMedium,
                    color = textSecondary
                )
            },
            confirmButton = {
                BentoPrimaryButton(
                    text = if (isDeletingAccount) "Deleting..." else "Delete",
                    containerColor = NegativeRed,
                    contentColor = Color.White,
                    enabled = !isDeletingAccount,
                    onClick = {
                        val token = authToken?.trim().orEmpty()
                        scope.launch {
                            isDeletingAccount = true
                            try {
                                val res = ApiClient.create(serverUrl).deleteAccount("Bearer $token", acct.id)
                                if (res.isSuccessful) {
                                    actionFeedback = "Deleted ${acct.accountNickname}."
                                    accountToDelete = null
                                    loadDashboard()
                                } else {
                                    errorMessage = res.body()?.message ?: "Could not delete account"
                                }
                            } catch (e: Exception) {
                                errorMessage = e.localizedMessage ?: "Network error"
                            } finally {
                                isDeletingAccount = false
                            }
                        }
                    }
                )
            },
            dismissButton = {
                TextButton(onClick = { accountToDelete = null }, enabled = !isDeletingAccount) {
                    Text("Cancel", color = textSecondary)
                }
            }
        )
    }

    // RENAME TRANSACTION DIALOG
    txToRename?.let { tx ->
        AlertDialog(
            onDismissRequest = { if (!isRenamingTx) txToRename = null },
            shape = RoundedCornerShape(24.dp),
            containerColor = bentoSurfaceColor(),
            title = { Text("Rename Transaction", color = textPrimary) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    OutlinedTextField(
                        value = renameMerchant,
                        onValueChange = { renameMerchant = it },
                        label = { Text("Where did you spend / receive?") },
                        singleLine = true,
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedTextField(
                        value = renameDesc,
                        onValueChange = { renameDesc = it },
                        label = { Text("Label / Description") },
                        singleLine = true,
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.fillMaxWidth()
                    )
                }
            },
            confirmButton = {
                BentoPrimaryButton(
                    text = if (isRenamingTx) "Saving..." else "Save",
                    enabled = !isRenamingTx && (renameDesc.isNotBlank() || renameMerchant.isNotBlank()),
                    onClick = {
                        val token = authToken?.trim().orEmpty()
                        scope.launch {
                            isRenamingTx = true
                            try {
                                val finalDesc = renameDesc.trim().ifBlank { renameMerchant.trim() }
                                val res = ApiClient.create(serverUrl).updateTransaction(
                                    "Bearer $token",
                                    tx.id,
                                    UpdateTransactionRequest(
                                        description = finalDesc,
                                        merchant = renameMerchant.trim().ifBlank { null }
                                    )
                                )
                                if (res.isSuccessful) {
                                    actionFeedback = "Updated label to '$finalDesc'."
                                    txToRename = null
                                    loadDashboard()
                                } else {
                                    errorMessage = res.body()?.message ?: "Update failed"
                                }
                            } catch (e: Exception) {
                                errorMessage = e.localizedMessage ?: "Network error"
                            } finally {
                                isRenamingTx = false
                            }
                        }
                    }
                )
            },
            dismissButton = {
                TextButton(onClick = { txToRename = null }, enabled = !isRenamingTx) {
                    Text("Cancel", color = textSecondary)
                }
            }
        )
    }
}
