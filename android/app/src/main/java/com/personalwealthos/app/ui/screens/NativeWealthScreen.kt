package com.personalwealthos.app.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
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
import com.personalwealthos.app.data.remote.*
import com.personalwealthos.app.ui.theme.*
import kotlinx.coroutines.launch
import java.time.LocalDate
import java.time.format.DateTimeFormatter
import kotlin.math.roundToLong

private enum class WealthSection(val label: String) {
    OVERVIEW("Overview"),
    GOLD("Gold & Assets"),
    FD("Fixed Deposits"),
    EQUITY("Equities & MFs"),
    LOANS("Loans")
}

private fun rupeesToPaiseString(raw: String): String? {
    val clean = raw.trim().replace(",", "")
    if (clean.isEmpty()) return null
    val num = clean.toDoubleOrNull() ?: return null
    return (num * 100.0).roundToLong().toString()
}

@Composable
fun NativeWealthScreen(
    serverUrl: String,
    authToken: String?,
    refreshSignal: Int,
    onNavigateSettings: () -> Unit
) {
    val scope = rememberCoroutineScope()
    var section by remember { mutableStateOf(WealthSection.OVERVIEW) }

    var wealthOverview by remember { mutableStateOf<WealthOverviewDto?>(null) }
    var healthReport by remember { mutableStateOf<FinancialHealthReportDto?>(null) }
    var categoryBreakdown by remember { mutableStateOf<List<CategoryBreakdownItemDto>>(emptyList()) }
    var assetsList by remember { mutableStateOf<List<AssetItemDto>>(emptyList()) }
    var fdList by remember { mutableStateOf<List<FixedDepositItemDto>>(emptyList()) }
    var investmentsList by remember { mutableStateOf<List<InvestmentItemDto>>(emptyList()) }
    var liabilitiesList by remember { mutableStateOf<List<LiabilityItemDto>>(emptyList()) }

    var isLoading by remember { mutableStateOf(false) }
    var errorMessage by remember { mutableStateOf<String?>(null) }
    var actionFeedback by remember { mutableStateOf<String?>(null) }

    // Create / Update Modals State
    var showAddAsset by remember { mutableStateOf(false) }
    var assetToUpdate by remember { mutableStateOf<AssetItemDto?>(null) }
    var showAddFd by remember { mutableStateOf(false) }
    var showAddInvestment by remember { mutableStateOf(false) }
    var investmentToUpdate by remember { mutableStateOf<InvestmentItemDto?>(null) }
    var showAddLiability by remember { mutableStateOf(false) }
    var liabilityForPayment by remember { mutableStateOf<LiabilityItemDto?>(null) }
    var isSubmitting by remember { mutableStateOf(false) }

    fun loadWealth() {
        val token = authToken?.trim().orEmpty()
        if (token.isEmpty()) {
            wealthOverview = null
            healthReport = null
            return
        }
        scope.launch {
            isLoading = true
            errorMessage = null
            try {
                val api = ApiClient.create(serverUrl)
                val bearer = "Bearer $token"

                api.getWealthOverview(bearer).let { res ->
                    if (res.isSuccessful && res.body()?.data != null) wealthOverview = res.body()!!.data
                }
                api.getInsights(bearer).let { res ->
                    if (res.isSuccessful && res.body()?.data != null) healthReport = res.body()!!.data
                }
                api.getCategoryBreakdown(bearer, "1M").let { res ->
                    if (res.isSuccessful && res.body()?.data != null) categoryBreakdown = res.body()!!.data!!.categories
                }
                api.listAssets(bearer).let { res ->
                    if (res.isSuccessful && res.body()?.data != null) assetsList = res.body()!!.data!!
                }
                api.listFixedDeposits(bearer).let { res ->
                    if (res.isSuccessful && res.body()?.data != null) fdList = res.body()!!.data!!
                }
                api.listInvestments(bearer).let { res ->
                    if (res.isSuccessful && res.body()?.data != null) investmentsList = res.body()!!.data!!
                }
                api.listLiabilities(bearer).let { res ->
                    if (res.isSuccessful && res.body()?.data != null) liabilitiesList = res.body()!!.data!!
                }
            } catch (e: Exception) {
                errorMessage = e.localizedMessage ?: "Network error"
            } finally {
                isLoading = false
            }
        }
    }

    LaunchedEffect(authToken, serverUrl, refreshSignal) {
        loadWealth()
    }

    val textPrimary = bentoPrimaryTextColor()
    val textSecondary = bentoSecondaryTextColor()
    val subtleBg = bentoSubtleColor()
    val borderColor = bentoBorderColor()
    val surfaceBg = bentoSurfaceColor()

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background),
        contentPadding = PaddingValues(start = 18.dp, end = 18.dp, top = 16.dp, bottom = 28.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        // Header + Context Add Button
        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text("Wealth & Portfolio", style = MaterialTheme.typography.headlineMedium, color = textPrimary)
                    Text("Gold, FDs, Mutual Funds, Loans & Insights", style = MaterialTheme.typography.bodyMedium, color = textSecondary)
                }

                Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                    if (!authToken.isNullOrBlank() && section != WealthSection.OVERVIEW) {
                        Surface(
                            modifier = Modifier
                                .clip(RoundedCornerShape(50))
                                .clickable {
                                    when (section) {
                                        WealthSection.GOLD -> showAddAsset = true
                                        WealthSection.FD -> showAddFd = true
                                        WealthSection.EQUITY -> showAddInvestment = true
                                        WealthSection.LOANS -> showAddLiability = true
                                        WealthSection.OVERVIEW -> {}
                                    }
                                },
                            shape = RoundedCornerShape(50),
                            color = ObsidianPrimary
                        ) {
                            Row(
                                modifier = Modifier.padding(horizontal = 13.dp, vertical = 9.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(4.dp)
                            ) {
                                Icon(Icons.Default.Add, contentDescription = null, tint = Color.White, modifier = Modifier.size(16.dp))
                                Text("Add", style = MaterialTheme.typography.labelLarge, color = Color.White)
                            }
                        }
                    }

                    Surface(
                        modifier = Modifier
                            .size(40.dp)
                            .clip(CircleShape)
                            .clickable { loadWealth() },
                        shape = CircleShape,
                        color = surfaceBg,
                        border = BorderStroke(1.dp, borderColor)
                    ) {
                        Box(contentAlignment = Alignment.Center) {
                            if (isLoading) {
                                CircularProgressIndicator(modifier = Modifier.size(16.dp), strokeWidth = 2.dp, color = CobaltAccent)
                            } else {
                                Icon(Icons.Default.Refresh, contentDescription = "Refresh", tint = textPrimary, modifier = Modifier.size(18.dp))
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
                        "Sign in inside Settings to create & track Gold, Fixed Deposits, Equities/Mutual Funds, Loans, and Insights.",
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

        // Section Pills
        item {
            LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                items(WealthSection.entries) { item ->
                    BentoPill(
                        label = item.label,
                        selected = section == item,
                        onClick = { section = item }
                    )
                }
            }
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
                        Text(actionFeedback!!, style = MaterialTheme.typography.bodyMedium, color = PositiveGreen, fontWeight = FontWeight.Medium, modifier = Modifier.weight(1f))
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

        when (section) {
            WealthSection.OVERVIEW -> {
                healthReport?.let { report ->
                    item {
                        BentoCard(contentPadding = PaddingValues(20.dp)) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Column {
                                    Text("Financial Health", style = MaterialTheme.typography.titleLarge, color = textPrimary)
                                    Text("Recurring: ${report.totalRecurringFormatted}/mo", style = MaterialTheme.typography.bodySmall, color = textSecondary)
                                }
                                BentoTag(
                                    text = report.scoreBand,
                                    containerColor = if (report.healthScore >= 75) bentoMintTint() else bentoBlueTint(),
                                    contentColor = if (report.healthScore >= 75) PositiveGreen else CobaltAccent
                                )
                            }

                            Spacer(modifier = Modifier.height(18.dp))

                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(18.dp)
                            ) {
                                BentoHealthArcGauge(score = report.healthScore, size = 114.dp, strokeWidth = 11.dp)

                                Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                    Surface(shape = RoundedCornerShape(12.dp), color = subtleBg, modifier = Modifier.fillMaxWidth()) {
                                        Row(modifier = Modifier.padding(horizontal = 12.dp, vertical = 9.dp), horizontalArrangement = Arrangement.SpaceBetween) {
                                            Text("Runway", style = MaterialTheme.typography.labelMedium, color = textSecondary)
                                            val runwayText = if (report.runwayMonths >= 999.0) "999+ mo" else "${"%.1f".format(report.runwayMonths)} mo"
                                            Text(runwayText, style = MaterialTheme.typography.labelLarge, color = textPrimary)
                                        }
                                    }
                                    Surface(shape = RoundedCornerShape(12.dp), color = subtleBg, modifier = Modifier.fillMaxWidth()) {
                                        Row(modifier = Modifier.padding(horizontal = 12.dp, vertical = 9.dp), horizontalArrangement = Arrangement.SpaceBetween) {
                                            Text("Savings Rate", style = MaterialTheme.typography.labelMedium, color = textSecondary)
                                            Text("${"%.1f".format(report.savingsRatePercentage)}%", style = MaterialTheme.typography.labelLarge, color = PositiveGreen)
                                        }
                                    }
                                    Surface(shape = RoundedCornerShape(12.dp), color = subtleBg, modifier = Modifier.fillMaxWidth()) {
                                        Row(modifier = Modifier.padding(horizontal = 12.dp, vertical = 9.dp), horizontalArrangement = Arrangement.SpaceBetween) {
                                            Text("Debt Ratio", style = MaterialTheme.typography.labelMedium, color = textSecondary)
                                            Text("${"%.1f".format(report.debtToAssetPercentage)}%", style = MaterialTheme.typography.labelLarge, color = if (report.debtToAssetPercentage > 35) NegativeRed else textPrimary)
                                        }
                                    }
                                }
                            }
                        }
                    }
                }

                wealthOverview?.let { wealth ->
                    item {
                        Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                                BentoCard(
                                    modifier = Modifier.weight(1f),
                                    onClick = { section = WealthSection.GOLD },
                                    contentPadding = PaddingValues(16.dp)
                                ) {
                                    BentoIconBadge(icon = Icons.Default.AutoAwesome, tintColor = AmberAccent, containerColor = bentoAmberTint(), size = 38.dp, iconSize = 18.dp)
                                    Spacer(modifier = Modifier.height(10.dp))
                                    Text("Gold & Assets", style = MaterialTheme.typography.labelMedium, color = textSecondary)
                                    Spacer(modifier = Modifier.height(4.dp))
                                    Text(wealth.goldSummary.valuationFormatted, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold, color = textPrimary, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                    Text("${"%.2f".format(wealth.goldSummary.totalGrams)} g · Tap to add", style = MaterialTheme.typography.labelSmall, color = CobaltAccent)
                                }

                                BentoCard(
                                    modifier = Modifier.weight(1f),
                                    onClick = { section = WealthSection.FD },
                                    contentPadding = PaddingValues(16.dp)
                                ) {
                                    BentoIconBadge(icon = Icons.Default.Savings, tintColor = CobaltAccent, containerColor = bentoBlueTint(), size = 38.dp, iconSize = 18.dp)
                                    Spacer(modifier = Modifier.height(10.dp))
                                    Text("Fixed Deposits", style = MaterialTheme.typography.labelMedium, color = textSecondary)
                                    Spacer(modifier = Modifier.height(4.dp))
                                    Text(wealth.fdSummary.totalValueFormatted, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold, color = textPrimary, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                    Text("${wealth.fdSummary.activeCount} active · Tap to add", style = MaterialTheme.typography.labelSmall, color = CobaltAccent)
                                }
                            }

                            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                                BentoCard(
                                    modifier = Modifier.weight(1f),
                                    onClick = { section = WealthSection.EQUITY },
                                    contentPadding = PaddingValues(16.dp)
                                ) {
                                    BentoIconBadge(icon = Icons.Default.TrendingUp, tintColor = PositiveGreen, containerColor = bentoMintTint(), size = 38.dp, iconSize = 18.dp)
                                    Spacer(modifier = Modifier.height(10.dp))
                                    Text("Equities & MFs", style = MaterialTheme.typography.labelMedium, color = textSecondary)
                                    Spacer(modifier = Modifier.height(4.dp))
                                    Text(wealth.investmentSummary.valuationFormatted, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold, color = textPrimary, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                    Text("P&L: ${wealth.investmentSummary.gainLossFormatted}", style = MaterialTheme.typography.labelSmall, color = PositiveGreen, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                }

                                BentoCard(
                                    modifier = Modifier.weight(1f),
                                    onClick = { section = WealthSection.LOANS },
                                    contentPadding = PaddingValues(16.dp)
                                ) {
                                    BentoIconBadge(icon = Icons.Default.CreditScore, tintColor = NegativeRed, containerColor = bentoRedTint(), size = 38.dp, iconSize = 18.dp)
                                    Spacer(modifier = Modifier.height(10.dp))
                                    Text("Loans & EMIs", style = MaterialTheme.typography.labelMedium, color = textSecondary)
                                    Spacer(modifier = Modifier.height(4.dp))
                                    Text(wealth.liabilitySummary.totalOutstandingFormatted, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold, color = textPrimary, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                    Text("${wealth.liabilitySummary.activeLoansCount} active · Tap to add", style = MaterialTheme.typography.labelSmall, color = CobaltAccent)
                                }
                            }
                        }
                    }

                    if (wealth.allocation.isNotEmpty()) {
                        item {
                            BentoCard(contentPadding = PaddingValues(18.dp)) {
                                Text("Asset Allocation", style = MaterialTheme.typography.titleMedium, color = textPrimary)
                                Spacer(modifier = Modifier.height(12.dp))
                                wealth.allocation.forEachIndexed { idx, alloc ->
                                    val barColor = when (idx % 4) {
                                        0 -> CobaltAccent
                                        1 -> PositiveGreen
                                        2 -> AmberAccent
                                        else -> VioletAccent
                                    }
                                    Column(modifier = Modifier.padding(vertical = 6.dp)) {
                                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                            Text(alloc.category, style = MaterialTheme.typography.labelLarge, color = textPrimary)
                                            Text("${alloc.valueFormatted} (${"%.1f".format(alloc.percentage)}%)", style = MaterialTheme.typography.labelMedium, color = textSecondary)
                                        }
                                        Spacer(modifier = Modifier.height(6.dp))
                                        Box(modifier = Modifier.fillMaxWidth().height(8.dp).clip(RoundedCornerShape(50)).background(subtleBg)) {
                                            Box(
                                                modifier = Modifier
                                                    .fillMaxWidth((alloc.percentage.toFloat() / 100f).coerceIn(0.03f, 1f))
                                                    .fillMaxHeight()
                                                    .clip(RoundedCornerShape(50))
                                                    .background(barColor)
                                            )
                                        }
                                    }
                                }
                            }
                        }
                    }
                }

                if (categoryBreakdown.isNotEmpty()) {
                    item {
                        BentoCard(contentPadding = PaddingValues(18.dp)) {
                            Text("Monthly Category Spend", style = MaterialTheme.typography.titleMedium, color = textPrimary)
                            Spacer(modifier = Modifier.height(10.dp))
                            categoryBreakdown.take(6).forEach { cat ->
                                Column(modifier = Modifier.padding(vertical = 5.dp)) {
                                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                        Text("${cat.categoryName} (${cat.transactionCount})", style = MaterialTheme.typography.labelLarge, color = textPrimary)
                                        Text("${cat.totalFormatted} · ${"%.0f".format(cat.percentage)}%", style = MaterialTheme.typography.labelMedium, color = textSecondary)
                                    }
                                    Spacer(modifier = Modifier.height(5.dp))
                                    Box(modifier = Modifier.fillMaxWidth().height(7.dp).clip(RoundedCornerShape(50)).background(subtleBg)) {
                                        Box(
                                            modifier = Modifier
                                                .fillMaxWidth((cat.percentage.toFloat() / 100f).coerceIn(0.03f, 1f))
                                                .fillMaxHeight()
                                                .clip(RoundedCornerShape(50))
                                                .background(CobaltAccent)
                                        )
                                    }
                                }
                            }
                        }
                    }
                }

                val insights = healthReport?.insights.orEmpty()
                if (insights.isNotEmpty()) {
                    item { Text("Actionable Insights", style = MaterialTheme.typography.titleMedium, color = textPrimary) }
                    items(insights, key = { it.id }) { insight ->
                        val isWarning = insight.severity.equals("WARNING", ignoreCase = true) || insight.severity.equals("CRITICAL", ignoreCase = true)
                        BentoCard(contentPadding = PaddingValues(16.dp)) {
                            BentoTag(
                                text = "${insight.category} · ${insight.severity}",
                                containerColor = if (isWarning) bentoAmberTint() else bentoMintTint(),
                                contentColor = if (isWarning) AmberAccent else PositiveGreen
                            )
                            Spacer(modifier = Modifier.height(10.dp))
                            Text(insight.title, style = MaterialTheme.typography.titleMedium, color = textPrimary)
                            Spacer(modifier = Modifier.height(4.dp))
                            Text(insight.description, style = MaterialTheme.typography.bodyMedium, color = textSecondary)
                            if (!insight.actionableRecommendation.isNullOrBlank()) {
                                Spacer(modifier = Modifier.height(10.dp))
                                Surface(shape = RoundedCornerShape(10.dp), color = subtleBg, modifier = Modifier.fillMaxWidth()) {
                                    Text("Tip: ${insight.actionableRecommendation}", modifier = Modifier.padding(10.dp), style = MaterialTheme.typography.labelMedium, color = CobaltAccent)
                                }
                            }
                        }
                    }
                }
            }

            // GOLD & PHYSICAL ASSETS SECTION
            WealthSection.GOLD -> {
                if (assetsList.isEmpty()) {
                    item {
                        BentoCard(onClick = { showAddAsset = true }, contentPadding = PaddingValues(22.dp)) {
                            Text("No Gold or Physical Assets yet", style = MaterialTheme.typography.titleMedium, color = textPrimary)
                            Spacer(modifier = Modifier.height(4.dp))
                            Text("Tap here or + Add above to record Gold, Property, Vehicle, or Electronics.", style = MaterialTheme.typography.bodySmall, color = textSecondary)
                        }
                    }
                } else {
                    items(assetsList, key = { it.id }) { asset ->
                        BentoCard(contentPadding = PaddingValues(16.dp)) {
                            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                BentoTag(text = asset.type, containerColor = bentoAmberTint(), contentColor = AmberAccent)
                                Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                                    IconButton(onClick = { assetToUpdate = asset }, modifier = Modifier.size(30.dp)) {
                                        Icon(Icons.Default.Edit, contentDescription = "Update Valuation", tint = CobaltAccent, modifier = Modifier.size(18.dp))
                                    }
                                    IconButton(
                                        onClick = {
                                            val token = authToken.orEmpty()
                                            scope.launch {
                                                val res = ApiClient.create(serverUrl).deleteAsset("Bearer $token", asset.id)
                                                if (res.isSuccessful) {
                                                    actionFeedback = "Deleted ${asset.name}."
                                                    loadWealth()
                                                }
                                            }
                                        },
                                        modifier = Modifier.size(30.dp)
                                    ) {
                                        Icon(Icons.Default.DeleteOutline, contentDescription = "Delete", tint = NegativeRed, modifier = Modifier.size(18.dp))
                                    }
                                }
                            }
                            Spacer(modifier = Modifier.height(8.dp))
                            Text(asset.name, style = MaterialTheme.typography.titleMedium, color = textPrimary)
                            if (asset.goldWeightGrams != null) {
                                Text("${asset.goldWeightGrams}g · ${asset.goldPurityKarat ?: 24}K · ${asset.pricePerGramFormatted ?: ""}/g", style = MaterialTheme.typography.bodySmall, color = textSecondary)
                            }
                            Spacer(modifier = Modifier.height(10.dp))
                            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                Column {
                                    Text("Current Value", style = MaterialTheme.typography.labelSmall, color = textSecondary)
                                    Text(asset.currentValuationFormatted, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold, color = textPrimary)
                                }
                                Column(horizontalAlignment = Alignment.End) {
                                    Text("Gain / Loss", style = MaterialTheme.typography.labelSmall, color = textSecondary)
                                    Text(
                                        "${asset.gainLossFormatted} (${"%.1f".format(asset.returnPercentage)}%)",
                                        style = MaterialTheme.typography.titleMedium,
                                        color = if (asset.returnPercentage >= 0) PositiveGreen else NegativeRed,
                                        fontWeight = FontWeight.SemiBold
                                    )
                                }
                            }
                        }
                    }
                }
            }

            // FIXED DEPOSITS SECTION
            WealthSection.FD -> {
                if (fdList.isEmpty()) {
                    item {
                        BentoCard(onClick = { showAddFd = true }, contentPadding = PaddingValues(22.dp)) {
                            Text("No Fixed Deposits yet", style = MaterialTheme.typography.titleMedium, color = textPrimary)
                            Spacer(modifier = Modifier.height(4.dp))
                            Text("Tap to add an FD and track accrued interest & maturity automatically.", style = MaterialTheme.typography.bodySmall, color = textSecondary)
                        }
                    }
                } else {
                    items(fdList, key = { it.id }) { fd ->
                        BentoCard(contentPadding = PaddingValues(16.dp)) {
                            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                BentoTag(
                                    text = "${fd.status} · ${"%.2f".format(fd.interestRate)}%",
                                    containerColor = if (fd.status == "ACTIVE") bentoBlueTint() else bentoMintTint(),
                                    contentColor = if (fd.status == "ACTIVE") CobaltAccent else PositiveGreen
                                )
                                Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                                    if (fd.status == "ACTIVE") {
                                        IconButton(
                                            onClick = {
                                                val token = authToken.orEmpty()
                                                scope.launch {
                                                    val res = ApiClient.create(serverUrl).updateFdStatus("Bearer $token", fd.id, UpdateFdStatusRequest("MATURED"))
                                                    if (res.isSuccessful) {
                                                        actionFeedback = "Marked FD matured."
                                                        loadWealth()
                                                    }
                                                }
                                            },
                                            modifier = Modifier.size(30.dp)
                                        ) {
                                            Icon(Icons.Default.CheckCircleOutline, contentDescription = "Mark Matured", tint = PositiveGreen, modifier = Modifier.size(18.dp))
                                        }
                                    }
                                    IconButton(
                                        onClick = {
                                            val token = authToken.orEmpty()
                                            scope.launch {
                                                val res = ApiClient.create(serverUrl).deleteFixedDeposit("Bearer $token", fd.id)
                                                if (res.isSuccessful) {
                                                    actionFeedback = "Deleted FD."
                                                    loadWealth()
                                                }
                                            }
                                        },
                                        modifier = Modifier.size(30.dp)
                                    ) {
                                        Icon(Icons.Default.DeleteOutline, contentDescription = "Delete", tint = NegativeRed, modifier = Modifier.size(18.dp))
                                    }
                                }
                            }
                            Spacer(modifier = Modifier.height(8.dp))
                            Text("${fd.bankName}${fd.fdNumber?.let { " · #$it" } ?: ""}", style = MaterialTheme.typography.titleMedium, color = textPrimary)
                            Text("Maturity: ${fd.maturityDate.take(10)} (${fd.compoundingFrequency})", style = MaterialTheme.typography.bodySmall, color = textSecondary)
                            Spacer(modifier = Modifier.height(10.dp))
                            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                Column {
                                    Text("Principal", style = MaterialTheme.typography.labelSmall, color = textSecondary)
                                    Text(fd.principalFormatted, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold, color = textPrimary)
                                }
                                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                                    Text("Accrued Now", style = MaterialTheme.typography.labelSmall, color = textSecondary)
                                    Text(fd.accruedValueFormatted, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold, color = CobaltAccent)
                                }
                                Column(horizontalAlignment = Alignment.End) {
                                    Text("At Maturity", style = MaterialTheme.typography.labelSmall, color = textSecondary)
                                    Text(fd.maturityAmountFormatted, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold, color = PositiveGreen)
                                }
                            }
                            Spacer(modifier = Modifier.height(10.dp))
                            Box(modifier = Modifier.fillMaxWidth().height(7.dp).clip(RoundedCornerShape(50)).background(subtleBg)) {
                                Box(
                                    modifier = Modifier
                                        .fillMaxWidth((fd.progressPercentage.toFloat() / 100f).coerceIn(0.02f, 1f))
                                        .fillMaxHeight()
                                        .clip(RoundedCornerShape(50))
                                        .background(CobaltAccent)
                                )
                            }
                        }
                    }
                }
            }

            // EQUITIES & MUTUAL FUNDS SECTION
            WealthSection.EQUITY -> {
                if (investmentsList.isEmpty()) {
                    item {
                        BentoCard(onClick = { showAddInvestment = true }, contentPadding = PaddingValues(22.dp)) {
                            Text("No Equities or Mutual Funds yet", style = MaterialTheme.typography.titleMedium, color = textPrimary)
                            Spacer(modifier = Modifier.height(4.dp))
                            Text("Tap here or + Add above to record Mutual Funds, Stocks, or ETFs.", style = MaterialTheme.typography.bodySmall, color = textSecondary)
                        }
                    }
                } else {
                    items(investmentsList, key = { it.id }) { inv ->
                        BentoCard(contentPadding = PaddingValues(16.dp)) {
                            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                BentoTag(text = "${inv.type} · ${inv.units} units", containerColor = bentoMintTint(), contentColor = PositiveGreen)
                                Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                                    IconButton(onClick = { investmentToUpdate = inv }, modifier = Modifier.size(30.dp)) {
                                        Icon(Icons.Default.Edit, contentDescription = "Update", tint = CobaltAccent, modifier = Modifier.size(18.dp))
                                    }
                                    IconButton(
                                        onClick = {
                                            val token = authToken.orEmpty()
                                            scope.launch {
                                                val res = ApiClient.create(serverUrl).deleteInvestment("Bearer $token", inv.id)
                                                if (res.isSuccessful) {
                                                    actionFeedback = "Deleted ${inv.name}."
                                                    loadWealth()
                                                }
                                            }
                                        },
                                        modifier = Modifier.size(30.dp)
                                    ) {
                                        Icon(Icons.Default.DeleteOutline, contentDescription = "Delete", tint = NegativeRed, modifier = Modifier.size(18.dp))
                                    }
                                }
                            }
                            Spacer(modifier = Modifier.height(8.dp))
                            Text("${inv.name}${inv.symbol?.let { " ($it)" } ?: ""}", style = MaterialTheme.typography.titleMedium, color = textPrimary)
                            Text("Avg Buy: ${inv.averageBuyPriceFormatted} · Invested: ${inv.totalInvestedFormatted}", style = MaterialTheme.typography.bodySmall, color = textSecondary)
                            Spacer(modifier = Modifier.height(10.dp))
                            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                Column {
                                    Text("Current Value", style = MaterialTheme.typography.labelSmall, color = textSecondary)
                                    Text(inv.currentValuationFormatted, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold, color = textPrimary)
                                }
                                Column(horizontalAlignment = Alignment.End) {
                                    Text("Unrealized P&L", style = MaterialTheme.typography.labelSmall, color = textSecondary)
                                    Text(
                                        "${inv.gainLossFormatted} (${"%.1f".format(inv.returnPercentage)}%)",
                                        style = MaterialTheme.typography.titleMedium,
                                        color = if (inv.returnPercentage >= 0) PositiveGreen else NegativeRed,
                                        fontWeight = FontWeight.SemiBold
                                    )
                                }
                            }
                        }
                    }
                }
            }

            // LOANS & LIABILITIES SECTION
            WealthSection.LOANS -> {
                if (liabilitiesList.isEmpty()) {
                    item {
                        BentoCard(onClick = { showAddLiability = true }, contentPadding = PaddingValues(22.dp)) {
                            Text("Zero Active Loans", style = MaterialTheme.typography.titleMedium, color = textPrimary)
                            Spacer(modifier = Modifier.height(4.dp))
                            Text("Tap + Add if you want to track a Home Loan, Personal Loan, Credit Card EMI, or Borrowed Money.", style = MaterialTheme.typography.bodySmall, color = textSecondary)
                        }
                    }
                } else {
                    items(liabilitiesList, key = { it.id }) { loan ->
                        BentoCard(contentPadding = PaddingValues(16.dp)) {
                            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                BentoTag(text = "${loan.type.replace("_", " ")} · ${"%.2f".format(loan.interestRate)}%", containerColor = bentoRedTint(), contentColor = NegativeRed)
                                Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                                    IconButton(onClick = { liabilityForPayment = loan }, modifier = Modifier.size(30.dp)) {
                                        Icon(Icons.Default.Payments, contentDescription = "Record Payment", tint = PositiveGreen, modifier = Modifier.size(18.dp))
                                    }
                                    IconButton(
                                        onClick = {
                                            val token = authToken.orEmpty()
                                            scope.launch {
                                                val res = ApiClient.create(serverUrl).deleteLiability("Bearer $token", loan.id)
                                                if (res.isSuccessful) {
                                                    actionFeedback = "Deleted loan."
                                                    loadWealth()
                                                }
                                            }
                                        },
                                        modifier = Modifier.size(30.dp)
                                    ) {
                                        Icon(Icons.Default.DeleteOutline, contentDescription = "Delete", tint = NegativeRed, modifier = Modifier.size(18.dp))
                                    }
                                }
                            }
                            Spacer(modifier = Modifier.height(8.dp))
                            Text(loan.lender, style = MaterialTheme.typography.titleMedium, color = textPrimary)
                            Text("Original: ${loan.originalPrincipalFormatted}${loan.emiFormatted?.let { " · EMI: $it" } ?: ""}", style = MaterialTheme.typography.bodySmall, color = textSecondary)
                            Spacer(modifier = Modifier.height(10.dp))
                            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                Column {
                                    Text("Outstanding", style = MaterialTheme.typography.labelSmall, color = textSecondary)
                                    Text(loan.currentOutstandingFormatted, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold, color = NegativeRed)
                                }
                                Column(horizontalAlignment = Alignment.End) {
                                    Text("Paid Off", style = MaterialTheme.typography.labelSmall, color = textSecondary)
                                    Text("${loan.paidOffFormatted} (${"%.0f".format(loan.payoffPercentage)}%)", style = MaterialTheme.typography.titleMedium, color = PositiveGreen, fontWeight = FontWeight.SemiBold)
                                }
                            }
                            Spacer(modifier = Modifier.height(10.dp))
                            Box(modifier = Modifier.fillMaxWidth().height(7.dp).clip(RoundedCornerShape(50)).background(subtleBg)) {
                                Box(
                                    modifier = Modifier
                                        .fillMaxWidth((loan.payoffPercentage.toFloat() / 100f).coerceIn(0.02f, 1f))
                                        .fillMaxHeight()
                                        .clip(RoundedCornerShape(50))
                                        .background(PositiveGreen)
                                )
                            }
                        }
                    }
                }
            }
        }
    }

    // -----------------------------------------------------------------------
    // ADD ASSET / GOLD MODAL
    // -----------------------------------------------------------------------
    if (showAddAsset) {
        var name by remember { mutableStateOf("") }
        var type by remember { mutableStateOf("GOLD") }
        var purchaseRupees by remember { mutableStateOf("") }
        var currentRupees by remember { mutableStateOf("") }
        var grams by remember { mutableStateOf("") }
        var purity by remember { mutableStateOf("24") }

        AlertDialog(
            onDismissRequest = { if (!isSubmitting) showAddAsset = false },
            shape = RoundedCornerShape(24.dp),
            containerColor = surfaceBg,
            title = { Text("Add Gold / Asset", style = MaterialTheme.typography.titleLarge, color = textPrimary) },
            text = {
                Column(modifier = Modifier.verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        items(listOf("GOLD", "PROPERTY", "VEHICLE", "ELECTRONICS", "OTHER")) { t ->
                            BentoPill(label = t, selected = type == t, onClick = { type = t })
                        }
                    }
                    OutlinedTextField(value = name, onValueChange = { name = it }, label = { Text("Name (e.g. 24K Gold Coin)") }, singleLine = true, shape = RoundedCornerShape(12.dp), modifier = Modifier.fillMaxWidth())
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedTextField(value = purchaseRupees, onValueChange = { purchaseRupees = it }, label = { Text("Buy Price ₹") }, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal), singleLine = true, shape = RoundedCornerShape(12.dp), modifier = Modifier.weight(1f))
                        OutlinedTextField(value = currentRupees, onValueChange = { currentRupees = it }, label = { Text("Current Value ₹") }, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal), singleLine = true, shape = RoundedCornerShape(12.dp), modifier = Modifier.weight(1f))
                    }
                    if (type == "GOLD") {
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            OutlinedTextField(value = grams, onValueChange = { grams = it }, label = { Text("Weight (grams)") }, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal), singleLine = true, shape = RoundedCornerShape(12.dp), modifier = Modifier.weight(1f))
                            OutlinedTextField(value = purity, onValueChange = { purity = it }, label = { Text("Purity (Karat)") }, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number), singleLine = true, shape = RoundedCornerShape(12.dp), modifier = Modifier.weight(1f))
                        }
                    }
                }
            },
            confirmButton = {
                BentoPrimaryButton(
                    text = if (isSubmitting) "Saving..." else "Create",
                    enabled = !isSubmitting && name.isNotBlank() && rupeesToPaiseString(purchaseRupees) != null,
                    onClick = {
                        val buyPaise = rupeesToPaiseString(purchaseRupees) ?: return@BentoPrimaryButton
                        val curPaise = rupeesToPaiseString(currentRupees) ?: buyPaise
                        val token = authToken.orEmpty()
                        scope.launch {
                            isSubmitting = true
                            try {
                                val res = ApiClient.create(serverUrl).createAsset(
                                    "Bearer $token",
                                    CreateAssetRequest(
                                        name = name.trim(),
                                        type = type,
                                        purchaseDate = LocalDate.now().format(DateTimeFormatter.ISO_LOCAL_DATE),
                                        purchasePricePaise = buyPaise,
                                        currentValuationPaise = curPaise,
                                        goldWeightGrams = grams.toDoubleOrNull(),
                                        goldPurityKarat = purity.toIntOrNull()
                                    )
                                )
                                if (res.isSuccessful) {
                                    actionFeedback = "Added ${name.trim()}."
                                    showAddAsset = false
                                    loadWealth()
                                } else {
                                    errorMessage = res.body()?.message ?: "Failed to create asset"
                                }
                            } catch (e: Exception) {
                                errorMessage = e.localizedMessage
                            } finally {
                                isSubmitting = false
                            }
                        }
                    }
                )
            },
            dismissButton = { TextButton(onClick = { showAddAsset = false }) { Text("Cancel", color = textSecondary) } }
        )
    }

    // UPDATE ASSET VALUATION MODAL
    assetToUpdate?.let { asset ->
        var newValRupees by remember { mutableStateOf("") }
        AlertDialog(
            onDismissRequest = { if (!isSubmitting) assetToUpdate = null },
            shape = RoundedCornerShape(24.dp),
            containerColor = surfaceBg,
            title = { Text("Update ${asset.name}", color = textPrimary) },
            text = {
                OutlinedTextField(
                    value = newValRupees,
                    onValueChange = { newValRupees = it },
                    label = { Text("New Current Value (₹)") },
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                    singleLine = true,
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier.fillMaxWidth()
                )
            },
            confirmButton = {
                BentoPrimaryButton(
                    text = if (isSubmitting) "Updating..." else "Update",
                    enabled = !isSubmitting && rupeesToPaiseString(newValRupees) != null,
                    onClick = {
                        val paise = rupeesToPaiseString(newValRupees) ?: return@BentoPrimaryButton
                        scope.launch {
                            isSubmitting = true
                            try {
                                val res = ApiClient.create(serverUrl).updateAssetValuation("Bearer ${authToken.orEmpty()}", asset.id, UpdateAssetValuationRequest(paise))
                                if (res.isSuccessful) {
                                    actionFeedback = "Updated valuation."
                                    assetToUpdate = null
                                    loadWealth()
                                }
                            } finally {
                                isSubmitting = false
                            }
                        }
                    }
                )
            },
            dismissButton = { TextButton(onClick = { assetToUpdate = null }) { Text("Cancel", color = textSecondary) } }
        )
    }

    // -----------------------------------------------------------------------
    // ADD FIXED DEPOSIT MODAL
    // -----------------------------------------------------------------------
    if (showAddFd) {
        val today = remember { LocalDate.now() }
        var bankName by remember { mutableStateOf("") }
        var fdNum by remember { mutableStateOf("") }
        var principalRupees by remember { mutableStateOf("") }
        var rate by remember { mutableStateOf("7.25") }
        var freq by remember { mutableStateOf("QUARTERLY") }
        var startDate by remember { mutableStateOf(today.format(DateTimeFormatter.ISO_LOCAL_DATE)) }
        var maturityDate by remember { mutableStateOf(today.plusYears(1).format(DateTimeFormatter.ISO_LOCAL_DATE)) }

        AlertDialog(
            onDismissRequest = { if (!isSubmitting) showAddFd = false },
            shape = RoundedCornerShape(24.dp),
            containerColor = surfaceBg,
            title = { Text("Add Fixed Deposit", style = MaterialTheme.typography.titleLarge, color = textPrimary) },
            text = {
                Column(modifier = Modifier.verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    OutlinedTextField(value = bankName, onValueChange = { bankName = it }, label = { Text("Bank Name (e.g. SBI, Post Bank)") }, singleLine = true, shape = RoundedCornerShape(12.dp), modifier = Modifier.fillMaxWidth())
                    OutlinedTextField(value = fdNum, onValueChange = { fdNum = it }, label = { Text("FD Number (optional)") }, singleLine = true, shape = RoundedCornerShape(12.dp), modifier = Modifier.fillMaxWidth())
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedTextField(value = principalRupees, onValueChange = { principalRupees = it }, label = { Text("Principal ₹") }, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal), singleLine = true, shape = RoundedCornerShape(12.dp), modifier = Modifier.weight(1f))
                        OutlinedTextField(value = rate, onValueChange = { rate = it }, label = { Text("Rate % p.a.") }, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal), singleLine = true, shape = RoundedCornerShape(12.dp), modifier = Modifier.weight(1f))
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedTextField(value = startDate, onValueChange = { startDate = it }, label = { Text("Start YYYY-MM-DD") }, singleLine = true, shape = RoundedCornerShape(12.dp), modifier = Modifier.weight(1f))
                        OutlinedTextField(value = maturityDate, onValueChange = { maturityDate = it }, label = { Text("Maturity YYYY-MM-DD") }, singleLine = true, shape = RoundedCornerShape(12.dp), modifier = Modifier.weight(1f))
                    }
                    LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        items(listOf("QUARTERLY", "MONTHLY", "HALF_YEARLY", "ANNUALLY", "AT_MATURITY")) { f ->
                            BentoPill(label = f, selected = freq == f, onClick = { freq = f })
                        }
                    }
                }
            },
            confirmButton = {
                BentoPrimaryButton(
                    text = if (isSubmitting) "Saving..." else "Create FD",
                    enabled = !isSubmitting && bankName.isNotBlank() && rupeesToPaiseString(principalRupees) != null && (rate.toDoubleOrNull() ?: 0.0) > 0.0,
                    onClick = {
                        val principalPaise = rupeesToPaiseString(principalRupees) ?: return@BentoPrimaryButton
                        val rateVal = rate.toDoubleOrNull() ?: return@BentoPrimaryButton
                        scope.launch {
                            isSubmitting = true
                            try {
                                val res = ApiClient.create(serverUrl).createFixedDeposit(
                                    "Bearer ${authToken.orEmpty()}",
                                    CreateFdRequest(
                                        bankName = bankName.trim(),
                                        fdNumber = fdNum.trim().ifBlank { null },
                                        principalPaise = principalPaise,
                                        interestRate = rateVal,
                                        compoundingFrequency = freq,
                                        startDate = startDate.trim(),
                                        maturityDate = maturityDate.trim()
                                    )
                                )
                                if (res.isSuccessful) {
                                    actionFeedback = "Created Fixed Deposit."
                                    showAddFd = false
                                    loadWealth()
                                } else {
                                    errorMessage = res.body()?.message ?: "Failed to create FD"
                                }
                            } catch (e: Exception) {
                                errorMessage = e.localizedMessage
                            } finally {
                                isSubmitting = false
                            }
                        }
                    }
                )
            },
            dismissButton = { TextButton(onClick = { showAddFd = false }) { Text("Cancel", color = textSecondary) } }
        )
    }

    // -----------------------------------------------------------------------
    // ADD EQUITY / MUTUAL FUND MODAL
    // -----------------------------------------------------------------------
    if (showAddInvestment) {
        var name by remember { mutableStateOf("") }
        var symbol by remember { mutableStateOf("") }
        var type by remember { mutableStateOf("MUTUAL_FUND") }
        var units by remember { mutableStateOf("") }
        var avgBuyRupees by remember { mutableStateOf("") }
        var currentValRupees by remember { mutableStateOf("") }

        AlertDialog(
            onDismissRequest = { if (!isSubmitting) showAddInvestment = false },
            shape = RoundedCornerShape(24.dp),
            containerColor = surfaceBg,
            title = { Text("Add Equity / Mutual Fund", style = MaterialTheme.typography.titleLarge, color = textPrimary) },
            text = {
                Column(modifier = Modifier.verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        items(listOf("MUTUAL_FUND", "STOCK", "ETF", "OTHER")) { t ->
                            BentoPill(label = t.replace("_", " "), selected = type == t, onClick = { type = t })
                        }
                    }
                    OutlinedTextField(value = name, onValueChange = { name = it }, label = { Text("Fund / Stock Name") }, singleLine = true, shape = RoundedCornerShape(12.dp), modifier = Modifier.fillMaxWidth())
                    OutlinedTextField(value = symbol, onValueChange = { symbol = it }, label = { Text("Symbol / ISIN (optional)") }, singleLine = true, shape = RoundedCornerShape(12.dp), modifier = Modifier.fillMaxWidth())
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedTextField(value = units, onValueChange = { units = it }, label = { Text("Units / Qty") }, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal), singleLine = true, shape = RoundedCornerShape(12.dp), modifier = Modifier.weight(1f))
                        OutlinedTextField(value = avgBuyRupees, onValueChange = { avgBuyRupees = it }, label = { Text("Avg Price ₹") }, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal), singleLine = true, shape = RoundedCornerShape(12.dp), modifier = Modifier.weight(1f))
                    }
                    OutlinedTextField(value = currentValRupees, onValueChange = { currentValRupees = it }, label = { Text("Current Total Value ₹ (optional)") }, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal), singleLine = true, shape = RoundedCornerShape(12.dp), modifier = Modifier.fillMaxWidth())
                }
            },
            confirmButton = {
                BentoPrimaryButton(
                    text = if (isSubmitting) "Saving..." else "Add Holding",
                    enabled = !isSubmitting && name.isNotBlank() && (units.toDoubleOrNull() ?: 0.0) > 0.0 && rupeesToPaiseString(avgBuyRupees) != null,
                    onClick = {
                        val unitVal = units.toDoubleOrNull() ?: return@BentoPrimaryButton
                        val avgPaise = rupeesToPaiseString(avgBuyRupees) ?: return@BentoPrimaryButton
                        val curPaise = rupeesToPaiseString(currentValRupees)
                        scope.launch {
                            isSubmitting = true
                            try {
                                val res = ApiClient.create(serverUrl).createInvestment(
                                    "Bearer ${authToken.orEmpty()}",
                                    CreateInvestmentRequest(
                                        name = name.trim(),
                                        symbol = symbol.trim().ifBlank { null },
                                        type = type,
                                        units = unitVal,
                                        averageBuyPricePaise = avgPaise,
                                        currentValuationPaise = curPaise
                                    )
                                )
                                if (res.isSuccessful) {
                                    actionFeedback = "Added ${name.trim()}."
                                    showAddInvestment = false
                                    loadWealth()
                                } else {
                                    errorMessage = res.body()?.message ?: "Failed to create investment"
                                }
                            } catch (e: Exception) {
                                errorMessage = e.localizedMessage
                            } finally {
                                isSubmitting = false
                            }
                        }
                    }
                )
            },
            dismissButton = { TextButton(onClick = { showAddInvestment = false }) { Text("Cancel", color = textSecondary) } }
        )
    }

    // UPDATE INVESTMENT VALUATION MODAL
    investmentToUpdate?.let { inv ->
        var newValRupees by remember { mutableStateOf("") }
        AlertDialog(
            onDismissRequest = { if (!isSubmitting) investmentToUpdate = null },
            shape = RoundedCornerShape(24.dp),
            containerColor = surfaceBg,
            title = { Text("Update ${inv.name}", color = textPrimary) },
            text = {
                OutlinedTextField(
                    value = newValRupees,
                    onValueChange = { newValRupees = it },
                    label = { Text("Current Total Value (₹)") },
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                    singleLine = true,
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier.fillMaxWidth()
                )
            },
            confirmButton = {
                BentoPrimaryButton(
                    text = if (isSubmitting) "Updating..." else "Update Value",
                    enabled = !isSubmitting && rupeesToPaiseString(newValRupees) != null,
                    onClick = {
                        val paise = rupeesToPaiseString(newValRupees) ?: return@BentoPrimaryButton
                        scope.launch {
                            isSubmitting = true
                            try {
                                val res = ApiClient.create(serverUrl).updateInvestmentValuation("Bearer ${authToken.orEmpty()}", inv.id, UpdateInvestmentValuationRequest(paise))
                                if (res.isSuccessful) {
                                    actionFeedback = "Updated valuation."
                                    investmentToUpdate = null
                                    loadWealth()
                                }
                            } finally {
                                isSubmitting = false
                            }
                        }
                    }
                )
            },
            dismissButton = { TextButton(onClick = { investmentToUpdate = null }) { Text("Cancel", color = textSecondary) } }
        )
    }

    // -----------------------------------------------------------------------
    // ADD LOAN / LIABILITY MODAL
    // -----------------------------------------------------------------------
    if (showAddLiability) {
        var lender by remember { mutableStateOf("") }
        var type by remember { mutableStateOf("PERSONAL_LOAN") }
        var principalRupees by remember { mutableStateOf("") }
        var outstandingRupees by remember { mutableStateOf("") }
        var rate by remember { mutableStateOf("10.5") }
        var emiRupees by remember { mutableStateOf("") }

        AlertDialog(
            onDismissRequest = { if (!isSubmitting) showAddLiability = false },
            shape = RoundedCornerShape(24.dp),
            containerColor = surfaceBg,
            title = { Text("Add Loan / Liability", style = MaterialTheme.typography.titleLarge, color = textPrimary) },
            text = {
                Column(modifier = Modifier.verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        items(listOf("PERSONAL_LOAN", "HOME_LOAN", "VEHICLE_LOAN", "CREDIT_CARD", "BORROWED_MONEY", "OTHER")) { t ->
                            BentoPill(label = t.replace("_", " "), selected = type == t, onClick = { type = t })
                        }
                    }
                    OutlinedTextField(value = lender, onValueChange = { lender = it }, label = { Text("Lender / Bank / Person") }, singleLine = true, shape = RoundedCornerShape(12.dp), modifier = Modifier.fillMaxWidth())
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedTextField(value = principalRupees, onValueChange = { principalRupees = it }, label = { Text("Original Loan ₹") }, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal), singleLine = true, shape = RoundedCornerShape(12.dp), modifier = Modifier.weight(1f))
                        OutlinedTextField(value = outstandingRupees, onValueChange = { outstandingRupees = it }, label = { Text("Outstanding ₹") }, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal), singleLine = true, shape = RoundedCornerShape(12.dp), modifier = Modifier.weight(1f))
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedTextField(value = rate, onValueChange = { rate = it }, label = { Text("Interest %") }, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal), singleLine = true, shape = RoundedCornerShape(12.dp), modifier = Modifier.weight(1f))
                        OutlinedTextField(value = emiRupees, onValueChange = { emiRupees = it }, label = { Text("Monthly EMI ₹") }, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal), singleLine = true, shape = RoundedCornerShape(12.dp), modifier = Modifier.weight(1f))
                    }
                }
            },
            confirmButton = {
                BentoPrimaryButton(
                    text = if (isSubmitting) "Saving..." else "Add Loan",
                    enabled = !isSubmitting && lender.isNotBlank() && rupeesToPaiseString(principalRupees) != null,
                    onClick = {
                        val origPaise = rupeesToPaiseString(principalRupees) ?: return@BentoPrimaryButton
                        val outPaise = rupeesToPaiseString(outstandingRupees) ?: origPaise
                        val emiPaise = rupeesToPaiseString(emiRupees)
                        val rateVal = rate.toDoubleOrNull() ?: 0.0
                        scope.launch {
                            isSubmitting = true
                            try {
                                val res = ApiClient.create(serverUrl).createLiability(
                                    "Bearer ${authToken.orEmpty()}",
                                    CreateLiabilityRequest(
                                        lender = lender.trim(),
                                        type = type,
                                        originalPrincipalPaise = origPaise,
                                        currentOutstandingPaise = outPaise,
                                        interestRate = rateVal,
                                        emiPaise = emiPaise,
                                        startDate = LocalDate.now().format(DateTimeFormatter.ISO_LOCAL_DATE)
                                    )
                                )
                                if (res.isSuccessful) {
                                    actionFeedback = "Added loan from ${lender.trim()}."
                                    showAddLiability = false
                                    loadWealth()
                                } else {
                                    errorMessage = res.body()?.message ?: "Failed to create loan"
                                }
                            } catch (e: Exception) {
                                errorMessage = e.localizedMessage
                            } finally {
                                isSubmitting = false
                            }
                        }
                    }
                )
            },
            dismissButton = { TextButton(onClick = { showAddLiability = false }) { Text("Cancel", color = textSecondary) } }
        )
    }

    // RECORD EMI / LOAN PAYMENT MODAL
    liabilityForPayment?.let { loan ->
        var principalPaid by remember { mutableStateOf("") }
        var interestPaid by remember { mutableStateOf("0") }
        AlertDialog(
            onDismissRequest = { if (!isSubmitting) liabilityForPayment = null },
            shape = RoundedCornerShape(24.dp),
            containerColor = surfaceBg,
            title = { Text("Pay ${loan.lender}", color = textPrimary) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    OutlinedTextField(value = principalPaid, onValueChange = { principalPaid = it }, label = { Text("Principal Paid (₹)") }, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal), singleLine = true, shape = RoundedCornerShape(12.dp), modifier = Modifier.fillMaxWidth())
                    OutlinedTextField(value = interestPaid, onValueChange = { interestPaid = it }, label = { Text("Interest Paid (₹)") }, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal), singleLine = true, shape = RoundedCornerShape(12.dp), modifier = Modifier.fillMaxWidth())
                }
            },
            confirmButton = {
                BentoPrimaryButton(
                    text = if (isSubmitting) "Recording..." else "Record Payment",
                    enabled = !isSubmitting && rupeesToPaiseString(principalPaid) != null,
                    onClick = {
                        val pPaise = rupeesToPaiseString(principalPaid) ?: return@BentoPrimaryButton
                        val iPaise = rupeesToPaiseString(interestPaid) ?: "0"
                        scope.launch {
                            isSubmitting = true
                            try {
                                val res = ApiClient.create(serverUrl).recordLiabilityPayment("Bearer ${authToken.orEmpty()}", loan.id, RecordLiabilityPaymentRequest(pPaise, iPaise))
                                if (res.isSuccessful) {
                                    actionFeedback = "Recorded loan payment."
                                    liabilityForPayment = null
                                    loadWealth()
                                }
                            } finally {
                                isSubmitting = false
                            }
                        }
                    }
                )
            },
            dismissButton = { TextButton(onClick = { liabilityForPayment = null }) { Text("Cancel", color = textSecondary) } }
        )
    }
}
