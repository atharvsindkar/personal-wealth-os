package com.personalwealthos.app.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.personalwealthos.app.data.remote.*
import com.personalwealthos.app.ui.theme.*
import kotlinx.coroutines.launch

@Composable
fun NativeWealthScreen(
    serverUrl: String,
    authToken: String?,
    refreshSignal: Int,
    onNavigateSettings: () -> Unit
) {
    val scope = rememberCoroutineScope()
    var wealthOverview by remember { mutableStateOf<WealthOverviewDto?>(null) }
    var healthReport by remember { mutableStateOf<FinancialHealthReportDto?>(null) }
    var isLoading by remember { mutableStateOf(false) }
    var errorMessage by remember { mutableStateOf<String?>(null) }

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

                val wRes = api.getWealthOverview(bearer)
                if (wRes.isSuccessful && wRes.body()?.data != null) {
                    wealthOverview = wRes.body()!!.data
                }

                val hRes = api.getInsights(bearer)
                if (hRes.isSuccessful && hRes.body()?.data != null) {
                    healthReport = hRes.body()!!.data
                } else if (!wRes.isSuccessful) {
                    errorMessage = wRes.body()?.message ?: hRes.body()?.message ?: "Unable to fetch wealth telemetry"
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
        // Header
        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column {
                    Text(
                        text = "Wealth & Insights",
                        style = MaterialTheme.typography.headlineMedium,
                        color = textPrimary
                    )
                    Text(
                        text = "Assets, allocations & financial health score",
                        style = MaterialTheme.typography.bodyMedium,
                        color = textSecondary
                    )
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

        if (authToken.isNullOrBlank()) {
            item {
                BentoCard(contentPadding = PaddingValues(22.dp)) {
                    Text("Sign in required", style = MaterialTheme.typography.titleLarge, color = textPrimary)
                    Spacer(modifier = Modifier.height(6.dp))
                    Text(
                        "Authenticate in Settings to view live gold holdings, fixed deposits, mutual funds, and smart financial insights.",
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

        // 1. HEALTH SCORE HERO BENTO CARD
        healthReport?.let { report ->
            item {
                BentoCard(contentPadding = PaddingValues(20.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column {
                            Text(
                                text = "Financial Health",
                                style = MaterialTheme.typography.titleLarge,
                                color = textPrimary
                            )
                            Text(
                                text = "Recurring: ${report.totalRecurringFormatted}/mo",
                                style = MaterialTheme.typography.bodySmall,
                                color = textSecondary
                            )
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
                        BentoHealthArcGauge(
                            score = report.healthScore,
                            size = 114.dp,
                            strokeWidth = 11.dp
                        )

                        Column(
                            modifier = Modifier.weight(1f),
                            verticalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            Surface(
                                shape = RoundedCornerShape(12.dp),
                                color = subtleBg,
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                Row(
                                    modifier = Modifier.padding(horizontal = 12.dp, vertical = 9.dp),
                                    horizontalArrangement = Arrangement.SpaceBetween
                                ) {
                                    Text("Runway", style = MaterialTheme.typography.labelMedium, color = textSecondary)
                                    Text(
                                        "${"%.1f".format(report.runwayMonths)} mo",
                                        style = MaterialTheme.typography.labelLarge,
                                        color = textPrimary
                                    )
                                }
                            }
                            Surface(
                                shape = RoundedCornerShape(12.dp),
                                color = subtleBg,
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                Row(
                                    modifier = Modifier.padding(horizontal = 12.dp, vertical = 9.dp),
                                    horizontalArrangement = Arrangement.SpaceBetween
                                ) {
                                    Text("Savings Rate", style = MaterialTheme.typography.labelMedium, color = textSecondary)
                                    Text(
                                        "${"%.1f".format(report.savingsRatePercentage)}%",
                                        style = MaterialTheme.typography.labelLarge,
                                        color = PositiveGreen
                                    )
                                }
                            }
                            Surface(
                                shape = RoundedCornerShape(12.dp),
                                color = subtleBg,
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                Row(
                                    modifier = Modifier.padding(horizontal = 12.dp, vertical = 9.dp),
                                    horizontalArrangement = Arrangement.SpaceBetween
                                ) {
                                    Text("Debt Ratio", style = MaterialTheme.typography.labelMedium, color = textSecondary)
                                    Text(
                                        "${"%.1f".format(report.debtToAssetPercentage)}%",
                                        style = MaterialTheme.typography.labelLarge,
                                        color = if (report.debtToAssetPercentage > 35) NegativeRed else textPrimary
                                    )
                                }
                            }
                        }
                    }
                }
            }
        }

        // 2. 2x2 PORTFOLIO BENTO GRID
        wealthOverview?.let { wealth ->
            item {
                Text(
                    text = "Portfolio Breakdown",
                    style = MaterialTheme.typography.titleMedium,
                    color = textPrimary
                )
            }

            item {
                Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        BentoCard(
                            modifier = Modifier.weight(1f),
                            contentPadding = PaddingValues(16.dp)
                        ) {
                            BentoIconBadge(
                                icon = Icons.Default.AutoAwesome,
                                tintColor = AmberAccent,
                                containerColor = bentoAmberTint(),
                                size = 38.dp,
                                iconSize = 18.dp
                            )
                            Spacer(modifier = Modifier.height(10.dp))
                            Text("Digital / Bullion Gold", style = MaterialTheme.typography.labelMedium, color = textSecondary)
                            Spacer(modifier = Modifier.height(4.dp))
                            Text(
                                wealth.goldSummary.valuationFormatted,
                                style = MaterialTheme.typography.titleMedium,
                                fontWeight = FontWeight.Bold,
                                color = textPrimary,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                            Text(
                                "${"%.2f".format(wealth.goldSummary.totalGrams)} g · ${wealth.goldSummary.holdingsCount} items",
                                style = MaterialTheme.typography.labelSmall,
                                color = textSecondary
                            )
                        }

                        BentoCard(
                            modifier = Modifier.weight(1f),
                            contentPadding = PaddingValues(16.dp)
                        ) {
                            BentoIconBadge(
                                icon = Icons.Default.Savings,
                                tintColor = CobaltAccent,
                                containerColor = bentoBlueTint(),
                                size = 38.dp,
                                iconSize = 18.dp
                            )
                            Spacer(modifier = Modifier.height(10.dp))
                            Text("Fixed Deposits", style = MaterialTheme.typography.labelMedium, color = textSecondary)
                            Spacer(modifier = Modifier.height(4.dp))
                            Text(
                                wealth.fdSummary.totalValueFormatted,
                                style = MaterialTheme.typography.titleMedium,
                                fontWeight = FontWeight.Bold,
                                color = textPrimary,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                            Text(
                                "${wealth.fdSummary.activeCount} active · +${wealth.fdSummary.accruedInterestFormatted}",
                                style = MaterialTheme.typography.labelSmall,
                                color = PositiveGreen,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                        }
                    }

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        BentoCard(
                            modifier = Modifier.weight(1f),
                            contentPadding = PaddingValues(16.dp)
                        ) {
                            BentoIconBadge(
                                icon = Icons.Default.TrendingUp,
                                tintColor = PositiveGreen,
                                containerColor = bentoMintTint(),
                                size = 38.dp,
                                iconSize = 18.dp
                            )
                            Spacer(modifier = Modifier.height(10.dp))
                            Text("Equities & MFs", style = MaterialTheme.typography.labelMedium, color = textSecondary)
                            Spacer(modifier = Modifier.height(4.dp))
                            Text(
                                wealth.investmentSummary.valuationFormatted,
                                style = MaterialTheme.typography.titleMedium,
                                fontWeight = FontWeight.Bold,
                                color = textPrimary,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                            Text(
                                "P&L: ${wealth.investmentSummary.gainLossFormatted}",
                                style = MaterialTheme.typography.labelSmall,
                                color = textSecondary,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                        }

                        BentoCard(
                            modifier = Modifier.weight(1f),
                            contentPadding = PaddingValues(16.dp)
                        ) {
                            BentoIconBadge(
                                icon = Icons.Default.CreditScore,
                                tintColor = NegativeRed,
                                containerColor = bentoRedTint(),
                                size = 38.dp,
                                iconSize = 18.dp
                            )
                            Spacer(modifier = Modifier.height(10.dp))
                            Text("Active Liabilities", style = MaterialTheme.typography.labelMedium, color = textSecondary)
                            Spacer(modifier = Modifier.height(4.dp))
                            Text(
                                wealth.liabilitySummary.totalOutstandingFormatted,
                                style = MaterialTheme.typography.titleMedium,
                                fontWeight = FontWeight.Bold,
                                color = textPrimary,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                            Text(
                                "${wealth.liabilitySummary.activeLoansCount} active loans",
                                style = MaterialTheme.typography.labelSmall,
                                color = textSecondary
                            )
                        }
                    }
                }
            }

            // 3. ASSET ALLOCATION PROGRESS BARS
            if (wealth.allocation.isNotEmpty()) {
                item {
                    BentoCard(contentPadding = PaddingValues(18.dp)) {
                        Text(
                            text = "Asset Allocation",
                            style = MaterialTheme.typography.titleMedium,
                            color = textPrimary
                        )
                        Spacer(modifier = Modifier.height(12.dp))
                        wealth.allocation.forEachIndexed { idx, alloc ->
                            val barColor = when (idx % 4) {
                                0 -> CobaltAccent
                                1 -> PositiveGreen
                                2 -> AmberAccent
                                else -> VioletAccent
                            }
                            Column(modifier = Modifier.padding(vertical = 6.dp)) {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween
                                ) {
                                    Text(
                                        text = alloc.category,
                                        style = MaterialTheme.typography.labelLarge,
                                        color = textPrimary
                                    )
                                    Text(
                                        text = "${alloc.valueFormatted} (${"%.1f".format(alloc.percentage)}%)",
                                        style = MaterialTheme.typography.labelMedium,
                                        color = textSecondary
                                    )
                                }
                                Spacer(modifier = Modifier.height(6.dp))
                                Box(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .height(8.dp)
                                        .clip(RoundedCornerShape(50))
                                        .background(subtleBg)
                                ) {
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

        // 4. SMART AI INSIGHTS
        val insights = healthReport?.insights.orEmpty()
        if (insights.isNotEmpty()) {
            item {
                Text(
                    text = "Actionable Insights",
                    style = MaterialTheme.typography.titleMedium,
                    color = textPrimary
                )
            }
            items(insights, key = { it.id }) { insight ->
                val isWarning = insight.severity.equals("WARNING", ignoreCase = true) ||
                    insight.severity.equals("CRITICAL", ignoreCase = true)
                val tagBg = if (isWarning) bentoAmberTint() else bentoMintTint()
                val tagFg = if (isWarning) AmberAccent else PositiveGreen

                BentoCard(contentPadding = PaddingValues(16.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        BentoTag(
                            text = "${insight.category} · ${insight.severity}",
                            containerColor = tagBg,
                            contentColor = tagFg
                        )
                    }
                    Spacer(modifier = Modifier.height(10.dp))
                    Text(
                        text = insight.title,
                        style = MaterialTheme.typography.titleMedium,
                        color = textPrimary
                    )
                    Spacer(modifier = Modifier.height(4.dp))
                    Text(
                        text = insight.description,
                        style = MaterialTheme.typography.bodyMedium,
                        color = textSecondary
                    )
                    if (!insight.actionableRecommendation.isNullOrBlank()) {
                        Spacer(modifier = Modifier.height(10.dp))
                        Surface(
                            shape = RoundedCornerShape(10.dp),
                            color = subtleBg,
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Text(
                                text = "Tip: ${insight.actionableRecommendation}",
                                modifier = Modifier.padding(10.dp),
                                style = MaterialTheme.typography.labelMedium,
                                color = CobaltAccent
                            )
                        }
                    }
                }
            }
        }
    }
}
