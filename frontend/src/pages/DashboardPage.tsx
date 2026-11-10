import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  TrendingUp,
  Landmark,
  ArrowUpRight,
  ArrowDownLeft,
  Wallet,
  PiggyBank,
  RefreshCw,
  Plus,
  Sparkles,
  AlertTriangle,
  ShieldCheck,
  CheckCircle2,
  Info,
  Pencil,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { DashboardOverview, FinancialHealthReport, Category } from '../types';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
} from 'recharts';

export const DashboardPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [editingRecent, setEditingRecent] = useState<DashboardOverview['recentTransactions'][number] | null>(null);
  const [editDesc, setEditDesc] = useState('');
  const [editMerchant, setEditMerchant] = useState('');
  const [editCatId, setEditCatId] = useState('');

  const { data: categories = [] } = useQuery<Category[]>({
    queryKey: ['categories'],
    queryFn: async () => {
      const res = await api.get('/categories');
      return res.data.data;
    },
  });

  const renameMutation = useMutation({
    mutationFn: async ({ id, payload }: { id: string; payload: any }) => {
      const res = await api.patch(`/transactions/${id}`, payload);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dashboard-overview'] });
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      setEditingRecent(null);
    },
  });
  const { data, isLoading, isError, refetch, isRefetching } = useQuery<DashboardOverview>({
    queryKey: ['dashboard-overview'],
    queryFn: async () => {
      const res = await api.get('/dashboard/overview');
      return res.data.data;
    },
    refetchOnWindowFocus: false,
  });

  const { data: healthReport } = useQuery<FinancialHealthReport>({
    queryKey: ['financial-insights'],
    queryFn: async () => {
      const res = await api.get('/insights');
      return res.data.data;
    },
    refetchOnWindowFocus: false,
  });

  if (isLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-40 bg-surfaceSubtle-light dark:bg-surfaceSubtle-dark rounded-2xl" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="h-32 bg-surfaceSubtle-light dark:bg-surfaceSubtle-dark rounded-xl" />
          <div className="h-32 bg-surfaceSubtle-light dark:bg-surfaceSubtle-dark rounded-xl" />
          <div className="h-32 bg-surfaceSubtle-light dark:bg-surfaceSubtle-dark rounded-xl" />
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="p-8 text-center bg-surface-light dark:bg-surface-dark border border-border-light dark:border-border-dark rounded-2xl">
        <p className="text-secondaryText-light dark:text-secondaryText-dark mb-4">
          Failed to load financial overview.
        </p>
        <button
          onClick={() => refetch()}
          className="px-4 py-2 bg-accent text-white rounded-lg text-xs font-medium"
        >
          Try Again
        </button>
      </div>
    );
  }

  const cashFlowChartData = [
    {
      name: data.cashFlow.monthName,
      Income: Number(data.cashFlow.incomePaise) / 100,
      Expenses: Number(data.cashFlow.expensePaise) / 100,
      Savings: Number(data.cashFlow.savingsPaise) / 100,
    },
  ];

  return (
    <div className="space-y-8 pb-12">
      {/* Top Header Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs uppercase font-mono tracking-wider text-secondaryText-light dark:text-secondaryText-dark">
            Portfolio Balance
          </span>
          <h2 className="text-2xl font-bold tracking-tight text-primaryText-light dark:text-primaryText-dark">
            Financial Dashboard
          </h2>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => refetch()}
            disabled={isRefetching}
            className="bento-btn-secondary"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefetching ? 'animate-spin' : ''}`} />
            <span>Sync</span>
          </button>
          <Link
            to="/accounts"
            className="bento-btn-primary"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Account</span>
          </Link>
        </div>
      </div>

      {/* Hero Bento Grid: Net Worth + Financial Health Gauge */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="bento-card p-7 lg:col-span-8 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-secondaryText-light dark:text-secondaryText-dark">
                Total Net Worth
              </span>
              <span className="bento-badge bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/50">
                Real-time Ledger
              </span>
            </div>
            <div className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-primaryText-light dark:text-primaryText-dark">
              {data.netWorth.formatted}
            </div>
            <p className="mt-2 text-xs text-secondaryText-light dark:text-secondaryText-dark">
              Calculated across all verified liquid bank accounts, cash, investments and liabilities.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-6 mt-6 pt-5 border-t border-border-light dark:border-border-dark">
            <div>
              <span className="block text-[11px] uppercase tracking-wider text-secondaryText-light dark:text-secondaryText-dark mb-0.5 font-medium">
                Total Assets
              </span>
              <span className="text-lg font-display font-bold text-positive">
                {data.totalAssets.formatted}
              </span>
            </div>
            <div>
              <span className="block text-[11px] uppercase tracking-wider text-secondaryText-light dark:text-secondaryText-dark mb-0.5 font-medium">
                Total Liabilities
              </span>
              <span className="text-lg font-display font-bold text-negative">
                {data.totalLiabilities.formatted}
              </span>
            </div>
          </div>
        </div>

        {/* Bento Financial Health Arc Tile */}
        <div className="bento-card p-6 lg:col-span-4 flex flex-col items-center justify-center text-center">
          <span className="text-xs font-semibold uppercase tracking-wider text-secondaryText-light dark:text-secondaryText-dark mb-3">
            Financial Health
          </span>
          <div className="relative w-32 h-32 flex items-center justify-center">
            <svg className="w-32 h-32 -rotate-90" viewBox="0 0 120 120">
              <circle
                cx="60"
                cy="60"
                r="50"
                fill="none"
                stroke="currentColor"
                className="text-gray-200 dark:text-slate-800"
                strokeWidth="10"
              />
              <circle
                cx="60"
                cy="60"
                r="50"
                fill="none"
                stroke={
                  (healthReport?.healthScore ?? 0) >= 80
                    ? '#10B981'
                    : (healthReport?.healthScore ?? 0) >= 60
                    ? '#3B82F6'
                    : '#F59E0B'
                }
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={`${((healthReport?.healthScore ?? 50) / 100) * 314.16} 314.16`}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-display text-3xl font-bold text-primaryText-light dark:text-primaryText-dark">
                {healthReport?.healthScore ?? '--'}
              </span>
              <span className="text-[11px] text-secondaryText-light dark:text-secondaryText-dark">
                / 100
              </span>
            </div>
          </div>
          <span className="mt-3 text-xs font-semibold text-primaryText-light dark:text-primaryText-dark">
            {healthReport?.scoreBand ?? 'CALCULATING'}
          </span>
          <span className="text-[11px] text-secondaryText-light dark:text-secondaryText-dark mt-0.5">
            {healthReport ? `${healthReport.runwayMonths} mo runway` : 'Checking balance sheet'}
          </span>
        </div>
      </div>

      {/* Monthly Cash Flow Bento Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="bento-card-interactive p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-secondaryText-light dark:text-secondaryText-dark">
              Monthly Income
            </span>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <ArrowDownLeft className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="font-display text-2xl font-bold text-primaryText-light dark:text-primaryText-dark">
              {data.cashFlow.incomeFormatted}
            </div>
            <span className="text-[11px] text-secondaryText-light dark:text-secondaryText-dark">
              For {data.cashFlow.monthName}
            </span>
          </div>
        </div>

        <div className="bento-card-interactive p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-secondaryText-light dark:text-secondaryText-dark">
              Monthly Expenses
            </span>
            <div className="w-8 h-8 rounded-xl bg-red-50 dark:bg-red-950/40 flex items-center justify-center text-red-600 dark:text-red-400">
              <ArrowUpRight className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="font-display text-2xl font-bold text-primaryText-light dark:text-primaryText-dark">
              {data.cashFlow.expenseFormatted}
            </div>
            <span className="text-[11px] text-secondaryText-light dark:text-secondaryText-dark">
              Current billing period
            </span>
          </div>
        </div>

        <div className="bento-card-interactive p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-secondaryText-light dark:text-secondaryText-dark">
              Net Savings
            </span>
            <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/40 flex items-center justify-center text-blue-600 dark:text-blue-400">
              <PiggyBank className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="font-display text-2xl font-bold text-primaryText-light dark:text-primaryText-dark">
              {data.cashFlow.savingsFormatted}
            </div>
            <div className="flex items-center gap-2 mt-1">
              <span className="bento-badge bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-800/40">
                {data.cashFlow.savingsRatePercentage.toFixed(1)}% Rate
              </span>
              <span className="text-[11px] text-secondaryText-light dark:text-secondaryText-dark">
                Saved this month
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* FINANCIAL INTELLIGENCE & INSIGHTS */}
      {healthReport && (
        <div className="bento-card p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-border-light dark:border-border-dark gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-accent/10 dark:bg-accent-dark/10 flex items-center justify-center text-accent dark:text-accent-dark">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-primaryText-light dark:text-primaryText-dark">
                  Financial Intelligence & Health Score
                </h3>
                <p className="text-[11px] text-secondaryText-light dark:text-secondaryText-dark">
                  Deterministic offline rule-based insights • Zero data leaves your private server
                </p>
              </div>
            </div>

            {/* Health Score Pill */}
            <div className="flex items-center gap-3">
              <div className="text-right">
                <div className="text-[10px] font-mono uppercase text-secondaryText-light dark:text-secondaryText-dark">
                  Health Index
                </div>
                <div className="text-sm font-bold font-mono text-primaryText-light dark:text-primaryText-dark">
                  {healthReport.healthScore} / 100
                </div>
              </div>
              <span
                className={`px-2.5 py-1 rounded-full text-[10px] font-mono font-bold ${
                  healthReport.scoreBand === 'EXCELLENT'
                    ? 'bg-positive-light/10 text-positive-light dark:text-positive-dark border border-positive-light/20'
                    : healthReport.scoreBand === 'GOOD'
                    ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20'
                    : healthReport.scoreBand === 'FAIR'
                    ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20'
                    : 'bg-negative-light/10 text-negative-light dark:text-negative-dark border border-negative-light/20'
                }`}
              >
                {healthReport.scoreBand}
              </span>
            </div>
          </div>

          {/* Metric Chips */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
            <div className="p-2.5 rounded-lg bg-surfaceSubtle-light/60 dark:bg-surfaceSubtle-dark/60 border border-border-light dark:border-border-dark">
              <span className="text-[10px] text-secondaryText-light uppercase block">Emergency Runway</span>
              <strong className="text-primaryText-light dark:text-primaryText-dark text-xs">
                {healthReport.runwayMonths} Months
              </strong>
            </div>

            <div className="p-2.5 rounded-lg bg-surfaceSubtle-light/60 dark:bg-surfaceSubtle-dark/60 border border-border-light dark:border-border-dark">
              <span className="text-[10px] text-secondaryText-light uppercase block">Savings Rate</span>
              <strong className="text-primaryText-light dark:text-primaryText-dark text-xs">
                {healthReport.savingsRatePercentage}%
              </strong>
            </div>

            <div className="p-2.5 rounded-lg bg-surfaceSubtle-light/60 dark:bg-surfaceSubtle-dark/60 border border-border-light dark:border-border-dark">
              <span className="text-[10px] text-secondaryText-light uppercase block">Debt-to-Asset</span>
              <strong className="text-primaryText-light dark:text-primaryText-dark text-xs">
                {healthReport.debtToAssetPercentage}%
              </strong>
            </div>

            <div className="p-2.5 rounded-lg bg-surfaceSubtle-light/60 dark:bg-surfaceSubtle-dark/60 border border-border-light dark:border-border-dark">
              <span className="text-[10px] text-secondaryText-light uppercase block">Subscriptions</span>
              <strong className="text-primaryText-light dark:text-primaryText-dark text-xs">
                {healthReport.totalRecurringFormatted} / mo
              </strong>
            </div>
          </div>

          {/* Insight Cards */}
          {healthReport.insights.length > 0 && (
            <div className="space-y-2 pt-1">
              {healthReport.insights.map((insight) => (
                <div
                  key={insight.id}
                  className={`p-3 rounded-xl border flex items-start gap-3 transition-colors ${
                    insight.severity === 'CRITICAL'
                      ? 'bg-negative-light/5 border-negative-light/20 text-negative-light dark:text-negative-dark'
                      : insight.severity === 'WARNING'
                      ? 'bg-amber-500/5 border-amber-500/20 text-amber-700 dark:text-amber-400'
                      : insight.severity === 'POSITIVE'
                      ? 'bg-positive-light/5 border-positive-light/20 text-positive-light dark:text-positive-dark'
                      : 'bg-accent/5 border-accent/20 text-accent dark:text-accent-dark'
                  }`}
                >
                  <div className="mt-0.5 shrink-0">
                    {insight.severity === 'CRITICAL' ? (
                      <AlertTriangle className="w-4 h-4" />
                    ) : insight.severity === 'WARNING' ? (
                      <AlertTriangle className="w-4 h-4" />
                    ) : insight.severity === 'POSITIVE' ? (
                      <CheckCircle2 className="w-4 h-4" />
                    ) : (
                      <Info className="w-4 h-4" />
                    )}
                  </div>

                  <div className="space-y-0.5 text-xs">
                    <div className="font-semibold">{insight.title}</div>
                    <p className="text-[11px] opacity-90 leading-relaxed text-primaryText-light dark:text-primaryText-dark">
                      {insight.description}
                    </p>
                    {insight.actionableRecommendation && (
                      <p className="text-[11px] font-medium opacity-80 pt-0.5">
                        💡 <strong>Action:</strong> {insight.actionableRecommendation}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Account Balances Grid */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Landmark className="w-4 h-4 text-secondaryText-light dark:text-secondaryText-dark" />
            <h3 className="text-sm font-semibold text-primaryText-light dark:text-primaryText-dark uppercase tracking-wider">
              Bank & Cash Accounts
            </h3>
          </div>
          <Link
            to="/accounts"
            className="text-xs text-secondaryText-light dark:text-secondaryText-dark hover:text-primaryText-light dark:hover:text-primaryText-dark underline underline-offset-4"
          >
            Manage Accounts
          </Link>
        </div>

        {data.accounts.length === 0 ? (
          <div className="p-6 text-center bg-surface-light dark:bg-surface-dark border border-border-light dark:border-border-dark rounded-xl">
            <p className="text-xs text-secondaryText-light dark:text-secondaryText-dark">
              No bank accounts configured yet.
            </p>
            <Link
              to="/accounts"
              className="mt-2 inline-flex items-center gap-1 text-xs text-accent dark:text-accent-dark font-medium underline"
            >
              Add your first account
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {data.accounts.map((acc) => (
              <div
                key={acc.id}
                className="p-5 bg-surface-light dark:bg-surface-dark border border-border-light dark:border-border-dark rounded-xl shadow-subtle hover:border-gray-300 dark:hover:border-gray-700 transition-all flex flex-col justify-between"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="text-sm font-semibold text-primaryText-light dark:text-primaryText-dark">
                      {acc.accountNickname}
                    </h4>
                    <p className="text-[11px] text-secondaryText-light dark:text-secondaryText-dark">
                      {acc.bankName} {acc.lastFourDigits ? `•• ${acc.lastFourDigits}` : ''}
                    </p>
                  </div>
                  <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-surfaceSubtle-light dark:bg-surfaceSubtle-dark text-secondaryText-light dark:text-secondaryText-dark">
                    {acc.accountType}
                  </span>
                </div>

                <div className="mt-4 pt-4 border-t border-border-light dark:border-border-dark flex items-baseline justify-between">
                  <span className="text-[11px] text-secondaryText-light dark:text-secondaryText-dark">
                    Current Balance
                  </span>
                  <span className="text-base font-bold text-primaryText-light dark:text-primaryText-dark">
                    {acc.currentBalanceFormatted}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Cash Flow Chart & Asset Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 p-6 bg-surface-light dark:bg-surface-dark border border-border-light dark:border-border-dark rounded-xl shadow-subtle">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-primaryText-light dark:text-primaryText-dark">
                Cash Flow Overview
              </h3>
              <p className="text-xs text-secondaryText-light dark:text-secondaryText-dark">
                Monthly income vs expenditure
              </p>
            </div>
            <span className="text-xs font-mono text-secondaryText-light dark:text-secondaryText-dark">
              {data.cashFlow.monthName}
            </span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={cashFlowChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip
                  formatter={(val: number) => `₹${val.toLocaleString('en-IN')}`}
                  contentStyle={{
                    backgroundColor: '#1E293B',
                    borderRadius: '8px',
                    color: '#FFF',
                    fontSize: '12px',
                    border: 'none',
                  }}
                />
                <Bar dataKey="Income" fill="#10B981" radius={[4, 4, 0, 0]} maxBarSize={45} />
                <Bar dataKey="Expenses" fill="#EF4444" radius={[4, 4, 0, 0]} maxBarSize={45} />
                <Bar dataKey="Savings" fill="#3B82F6" radius={[4, 4, 0, 0]} maxBarSize={45} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Asset Breakdown Card */}
        <div className="p-6 bg-surface-light dark:bg-surface-dark border border-border-light dark:border-border-dark rounded-xl shadow-subtle flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-semibold text-primaryText-light dark:text-primaryText-dark mb-1">
              Asset Allocation
            </h3>
            <p className="text-xs text-secondaryText-light dark:text-secondaryText-dark mb-4">
              Holdings across financial instruments
            </p>

            <div className="space-y-3">
              <div className="flex justify-between items-center text-xs">
                <span className="text-secondaryText-light dark:text-secondaryText-dark flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-blue-500"></span>
                  Bank Accounts
                </span>
                <span className="font-semibold">{data.totalAssets.breakdown.bankBalance}</span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-secondaryText-light dark:text-secondaryText-dark flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                  Cash in Hand
                </span>
                <span className="font-semibold">{data.totalAssets.breakdown.cashBalance}</span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-secondaryText-light dark:text-secondaryText-dark flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-purple-500"></span>
                  Fixed Deposits
                </span>
                <span className="font-semibold">{data.totalAssets.breakdown.fixedDeposits}</span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-secondaryText-light dark:text-secondaryText-dark flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                  Investments
                </span>
                <span className="font-semibold">{data.totalAssets.breakdown.investments}</span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-secondaryText-light dark:text-secondaryText-dark flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-rose-500"></span>
                  Other Assets (Gold/Property)
                </span>
                <span className="font-semibold">{data.totalAssets.breakdown.otherAssets}</span>
              </div>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-border-light dark:border-border-dark flex justify-between items-center">
            <span className="text-xs font-medium text-secondaryText-light dark:text-secondaryText-dark">
              Gross Assets
            </span>
            <span className="text-sm font-bold text-primaryText-light dark:text-primaryText-dark">
              {data.totalAssets.formatted}
            </span>
          </div>
        </div>
      </div>

      {/* Recent Activity Table */}
      <div className="p-6 bg-surface-light dark:bg-surface-dark border border-border-light dark:border-border-dark rounded-xl shadow-subtle">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-primaryText-light dark:text-primaryText-dark">
            Recent Transactions
          </h3>
          <span className="text-xs text-secondaryText-light dark:text-secondaryText-dark">
            {data.recentTransactions.length} recorded
          </span>
        </div>

        {data.recentTransactions.length === 0 ? (
          <p className="text-xs text-secondaryText-light dark:text-secondaryText-dark py-6 text-center">
            No transactions detected yet. Transactions recorded manually, via SMS, or imported from statements will appear here.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-border-light dark:border-border-dark text-secondaryText-light dark:text-secondaryText-dark">
                  <th className="pb-3 font-medium">Description</th>
                  <th className="pb-3 font-medium">Account</th>
                  <th className="pb-3 font-medium">Category</th>
                  <th className="pb-3 font-medium">Date</th>
                  <th className="pb-3 font-medium text-right">Amount</th>
                  <th className="pb-3 font-medium text-right">Edit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-light dark:divide-border-dark">
                {data.recentTransactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-surfaceSubtle-light/40 dark:hover:bg-surfaceSubtle-dark/40 transition-colors">
                    <td className="py-3 font-medium text-primaryText-light dark:text-primaryText-dark">
                      {tx.description}
                      {tx.merchant && (
                        <span className="block text-[11px] text-secondaryText-light dark:text-secondaryText-dark">
                          {tx.merchant}
                        </span>
                      )}
                    </td>
                    <td className="py-3 text-secondaryText-light dark:text-secondaryText-dark">
                      {tx.accountNickname}
                    </td>
                    <td className="py-3 text-secondaryText-light dark:text-secondaryText-dark">
                      {tx.categoryName}
                    </td>
                    <td className="py-3 text-secondaryText-light dark:text-secondaryText-dark">
                      {new Date(tx.transactionDate).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                      })}
                    </td>
                    <td
                      className={`py-3 text-right font-semibold ${
                        tx.direction === 'DEBIT' ? 'text-negative' : 'text-positive'
                      }`}
                    >
                      {tx.direction === 'DEBIT' ? '-' : '+'}
                      {tx.amountFormatted}
                    </td>
                    <td className="py-3 text-right">
                      <button
                        onClick={() => {
                          setEditingRecent(tx);
                          setEditDesc(tx.description);
                          setEditMerchant(tx.merchant || '');
                          setEditCatId('');
                        }}
                        className="p-1 text-secondaryText-light dark:text-secondaryText-dark hover:text-accent dark:hover:text-white"
                        title="Rename where you spent it"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Quick Rename Modal */}
      {editingRecent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-surface-light dark:bg-surface-dark border border-border-light dark:border-border-dark w-full max-w-sm rounded-2xl shadow-floating p-6 relative">
            <button
              onClick={() => setEditingRecent(null)}
              className="absolute top-4 right-4 text-secondaryText-light dark:text-secondaryText-dark"
            >
              <X className="w-4 h-4" />
            </button>
            <h3 className="text-sm font-bold text-primaryText-light dark:text-primaryText-dark mb-1">
              Name Transaction
            </h3>
            <p className="text-xs text-secondaryText-light dark:text-secondaryText-dark mb-4">
              {editingRecent.accountNickname} • {editingRecent.amountFormatted}
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                renameMutation.mutate({
                  id: editingRecent.id,
                  payload: {
                    description: editDesc.trim(),
                    merchant: editMerchant.trim() || null,
                    ...(editCatId ? { categoryId: editCatId } : {}),
                  },
                });
              }}
              className="space-y-3"
            >
              <div>
                <label className="block text-xs font-medium mb-1">Where You Spent / Title</label>
                <input
                  type="text"
                  required
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-surfaceSubtle-light dark:bg-surfaceSubtle-dark border border-border-light dark:border-border-dark rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Merchant / Person</label>
                <input
                  type="text"
                  value={editMerchant}
                  onChange={(e) => setEditMerchant(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-surfaceSubtle-light dark:bg-surfaceSubtle-dark border border-border-light dark:border-border-dark rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Category (Optional)</label>
                <select
                  value={editCatId}
                  onChange={(e) => setEditCatId(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-surfaceSubtle-light dark:bg-surfaceSubtle-dark border border-border-light dark:border-border-dark rounded-lg"
                >
                  <option value="">Keep current ({editingRecent.categoryName})</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingRecent(null)}
                  className="px-3 py-1.5 text-xs text-secondaryText-light dark:text-secondaryText-dark"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={renameMutation.isPending}
                  className="px-4 py-1.5 text-xs font-semibold text-white bg-accent dark:bg-white dark:text-black rounded-lg"
                >
                  {renameMutation.isPending ? 'Saving...' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
