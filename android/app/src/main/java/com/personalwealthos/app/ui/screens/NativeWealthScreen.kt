package com.personalwealthos.app.ui.screens

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.personalwealthos.app.data.remote.*
import com.personalwealthos.app.ui.theme.*
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

@Composable
fun NativeWealthScreen(
    serverUrl: String,
    authToken: String?,
    refreshSignal: Int,
    onNavigateSettings: () -> Unit
) {
    val scope = rememberCoroutineScope()
    var wealth by remember { mutableStateOf<WealthOverviewDto?>(null) }
    var report by remember { mutableStateOf<FinancialHealthReportDto?>(null) }
    var isLoading by remember { mutableStateOf(false) }

    fun loadWealth() {
        if (authToken.isNullOrBlank()) return
        scope.launch {
            isLoading = true
            try {
                val api = ApiClient.create(serverUrl)
                val bearer = "Bearer $authToken"
                val (wRes, iRes) = withContext(Dispatchers.IO) {
                    Pair(api.getWealthOverview(bearer), api.getInsights(bearer))
                }
                if (wRes.isSuccessful && wRes.body()?.success == true) {
                    wealth = wRes.body()?.data
                }
                if (iRes.isSuccessful && iRes.body()?.success == true) {
                    report = iRes.body()?.data
                }
            } finally {
                isLoading = false
            }
        }
    }

    LaunchedEffect(authToken, serverUrl, refreshSignal) {
        if (!authToken.isNullOrBlank()) {
            loadWealth()
        }
    }

    if (authToken.isNullOrBlank()) {
        Column(
            modifier = Modifier.fillMaxSize().padding(20.dp),
            verticalArrangement = Arrangement.Center
        ) {
            NeoGlassCard {
                Text("Wealth & AI Insights", style = MaterialTheme.typography.headlineLarge)
                Spacer(modifier = Modifier.height(8.dp))
                Text("Sign in to inspect your Gold, FDs, Equities, Loans, and Financial Health Score.")
                Spacer(modifier = Modifier.height(14.dp))
                NeoBrutalButton(text = "Sign In", onClick = onNavigateSettings)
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
                    Text(text = "PORTFOLIO & AI", style = MaterialTheme.typography.labelSmall)
                    Text(text = "Wealth & Health", style = MaterialTheme.typography.headlineLarge)
                }
                IconButton(onClick = { loadWealth() }) {
                    if (isLoading) CircularProgressIndicator(modifier = Modifier.size(20.dp), strokeWidth = 2.5.dp)
                    else Icon(imageVector = Icons.Default.Refresh, contentDescription = "Refresh")
                }
            }
        }

        // Health Score Card
        if (report != null) {
            val r = report!!
            item {
                NeoGlassCard(containerColor = LimeGlass) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column {
                            Text("FINANCIAL HEALTH SCORE", style = MaterialTheme.typography.labelSmall)
                            Text(
                                text = "${r.healthScore} / 100",
                                fontSize = 32.sp,
                                fontWeight = FontWeight.Black
                            )
                        }
                        NeoBadge(text = r.scoreBand, bgColor = AcidLime)
                    }
                    Spacer(modifier = Modifier.height(10.dp))
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Text("Runway: ${r.runwayMonths} mo", fontSize = 11.sp, fontWeight = FontWeight.Bold)
                        Text("Savings: ${r.savingsRatePercentage}%", fontSize = 11.sp, fontWeight = FontWeight.Bold)
                        Text("Debt: ${r.debtToAssetPercentage}%", fontSize = 11.sp, fontWeight = FontWeight.Bold)
                    }
                }
            }
        }

        // Wealth Portfolio Cards
        if (wealth != null) {
            val w = wealth!!
            item {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    NeoGlassCard(modifier = Modifier.weight(1f), containerColor = GoldGlass) {
                        Text("GOLD", style = MaterialTheme.typography.labelSmall)
                        Spacer(modifier = Modifier.height(4.dp))
                        Text(w.goldSummary.valuationFormatted, fontWeight = FontWeight.Black, fontSize = 16.sp)
                        Text("${w.goldSummary.totalGrams}g (${w.goldSummary.holdingsCount})", fontSize = 11.sp)
                    }
                    NeoGlassCard(modifier = Modifier.weight(1f), containerColor = SkyGlass) {
                        Text("FIXED DEPOSITS", style = MaterialTheme.typography.labelSmall)
                        Spacer(modifier = Modifier.height(4.dp))
                        Text(w.fdSummary.totalValueFormatted, fontWeight = FontWeight.Black, fontSize = 16.sp)
                        Text("${w.fdSummary.activeCount} Active FDs", fontSize = 11.sp)
                    }
                }
            }
            item {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    NeoGlassCard(modifier = Modifier.weight(1f), containerColor = MintGlass) {
                        Text("EQUITIES & MFs", style = MaterialTheme.typography.labelSmall)
                        Spacer(modifier = Modifier.height(4.dp))
                        Text(w.investmentSummary.valuationFormatted, fontWeight = FontWeight.Black, fontSize = 16.sp)
                        Text("P&L: ${w.investmentSummary.gainLossFormatted}", fontSize = 11.sp)
                    }
                    NeoGlassCard(modifier = Modifier.weight(1f), containerColor = RedGlass) {
                        Text("LOANS & DEBT", style = MaterialTheme.typography.labelSmall)
                        Spacer(modifier = Modifier.height(4.dp))
                        Text(w.liabilitySummary.totalOutstandingFormatted, fontWeight = FontWeight.Black, fontSize = 16.sp, color = NegativeRed)
                        Text("${w.liabilitySummary.activeLoansCount} Active", fontSize = 11.sp)
                    }
                }
            }

            if (w.allocation.isNotEmpty()) {
                item {
                    NeoGlassCard {
                        Text("ASSET ALLOCATION", style = MaterialTheme.typography.labelSmall)
                        Spacer(modifier = Modifier.height(8.dp))
                        w.allocation.forEach { item ->
                            Row(
                                modifier = Modifier.fillMaxWidth().padding(vertical = 3.dp),
                                horizontalArrangement = Arrangement.SpaceBetween
                            ) {
                                Text(item.category, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                                Text(
                                    text = "${item.valueFormatted} (${item.percentage}%)",
                                    fontSize = 12.sp,
                                    fontWeight = FontWeight.Black
                                )
                            }
                        }
                    }
                }
            }
        }

        // Insights
        val insights = report?.insights ?: emptyList()
        if (insights.isNotEmpty()) {
            item {
                Text(text = "SMART INSIGHTS", style = MaterialTheme.typography.labelSmall)
            }
            items(insights, key = { it.id }) { ins ->
                val badgeBg = when (ins.severity) {
                    "CRITICAL" -> NegativeRed
                    "WARNING" -> AmberGold
                    "POSITIVE" -> AcidLime
                    else -> AccentSky
                }
                NeoGlassCard {
                    NeoBadge(text = "${ins.severity} • ${ins.category}", bgColor = badgeBg)
                    Spacer(modifier = Modifier.height(6.dp))
                    Text(ins.title, fontWeight = FontWeight.Black, fontSize = 14.sp)
                    Spacer(modifier = Modifier.height(4.dp))
                    Text(ins.description, fontSize = 12.sp)
                    if (!ins.actionableRecommendation.isNullOrBlank()) {
                        Spacer(modifier = Modifier.height(6.dp))
                        Text(
                            text = "Tip: ${ins.actionableRecommendation}",
                            fontSize = 11.sp,
                            fontWeight = FontWeight.Bold,
                            color = ElectricCobalt
                        )
                    }
                }
            }
        }
    }
}
