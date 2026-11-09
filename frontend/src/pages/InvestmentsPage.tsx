import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  TrendingUp,
  Coins,
  Building,
  Landmark,
  CreditCard,
  Plus,
  ArrowUpRight,
  ArrowDownRight,
  RefreshCw,
  X,
  PieChart as PieChartIcon,
  Sparkles,
  ShieldCheck,
  Calendar,
  Percent,
  CheckCircle2,
  Trash2,
} from 'lucide-react';
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { api } from '../api/client';
import {
  WealthOverviewData,
  AssetItem,
  FixedDepositItem,
  InvestmentItem,
  LiabilityItem,
  AssetType,
  InvestmentTypeEnum,
  CompoundingFrequency,
  LiabilityTypeEnum,
} from '../types';

const COLORS = ['#2563EB', '#10B981', '#F59E0B', '#6366F1', '#EC4899', '#8B5CF6'];

export const InvestmentsPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<'overview' | 'gold' | 'investments' | 'fds' | 'liabilities'>('overview');

  // Modals state
  const [isAssetModalOpen, setIsAssetModalOpen] = useState(false);
  const [isValuationModalOpen, setIsValuationModalOpen] = useState(false);
  const [selectedAssetForValuation, setSelectedAssetForValuation] = useState<AssetItem | null>(null);

  const [isFDModalOpen, setIsFDModalOpen] = useState(false);
  const [isInvestmentModalOpen, setIsInvestmentModalOpen] = useState(false);
  const [isHoldingTxModalOpen, setIsHoldingTxModalOpen] = useState(false);
  const [selectedInvestmentForTx, setSelectedInvestmentForTx] = useState<InvestmentItem | null>(null);

  const [isLiabilityModalOpen, setIsLiabilityModalOpen] = useState(false);
  const [isLiabilityPaymentModalOpen, setIsLiabilityPaymentModalOpen] = useState(false);
  const [selectedLiabilityForPayment, setSelectedLiabilityForPayment] = useState<LiabilityItem | null>(null);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // 1. Fetch Unified Overview
  const { data: overview, isLoading: isLoadingOverview } = useQuery<WealthOverviewData>({
    queryKey: ['wealth-overview'],
    queryFn: async () => {
      const res = await api.get('/wealth/overview');
      return res.data.data;
    },
  });

  // 2. Fetch Assets
  const { data: assets = [], isLoading: isLoadingAssets } = useQuery<AssetItem[]>({
    queryKey: ['wealth-assets'],
    queryFn: async () => {
      const res = await api.get('/wealth/assets');
      return res.data.data;
    },
  });

  // 3. Fetch Investments
  const { data: investments = [], isLoading: isLoadingInvestments } = useQuery<InvestmentItem[]>({
    queryKey: ['wealth-investments'],
    queryFn: async () => {
      const res = await api.get('/wealth/investments');
      return res.data.data;
    },
  });

  // 4. Fetch Fixed Deposits
  const { data: fds = [], isLoading: isLoadingFDs } = useQuery<FixedDepositItem[]>({
    queryKey: ['wealth-fds'],
    queryFn: async () => {
      const res = await api.get('/wealth/fixed-deposits');
      return res.data.data;
    },
  });

  // 5. Fetch Liabilities
  const { data: liabilities = [], isLoading: isLoadingLiabilities } = useQuery<LiabilityItem[]>({
    queryKey: ['wealth-liabilities'],
    queryFn: async () => {
      const res = await api.get('/wealth/liabilities');
      return res.data.data;
    },
  });

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['wealth-overview'] });
    queryClient.invalidateQueries({ queryKey: ['wealth-assets'] });
    queryClient.invalidateQueries({ queryKey: ['wealth-investments'] });
    queryClient.invalidateQueries({ queryKey: ['wealth-fds'] });
    queryClient.invalidateQueries({ queryKey: ['wealth-liabilities'] });
    queryClient.invalidateQueries({ queryKey: ['dashboard-overview'] });
  };

  return (
    <div className="space-y-6 max-w-7xl pb-12">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-primaryText-light dark:text-primaryText-dark tracking-tight">
            Wealth & Portfolio OS
          </h1>
          <p className="text-xs text-secondaryText-light dark:text-secondaryText-dark mt-0.5">
            Physical gold, stocks & mutual funds, fixed deposit schedules, and liability amortization
          </p>
        </div>

        {/* Global Net Worth Snapshot */}
        {overview && (
          <div className="flex items-center gap-3">
            <div className="px-3.5 py-1.5 rounded-lg bg-surface-light dark:bg-surface-dark border border-border-light dark:border-border-dark text-right shadow-sm">
              <span className="text-[10px] font-mono uppercase text-secondaryText-light dark:text-secondaryText-dark tracking-wider">
                Total Net Worth
              </span>
              <p className="text-sm font-bold text-accent dark:text-accent-dark font-mono">
                {overview.netWorth.formatted}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Tabs Navigation */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 border-b border-border-light dark:border-border-dark text-xs font-medium">
        {[
          { id: 'overview', label: 'Allocation & Overview', icon: PieChartIcon },
          { id: 'gold', label: 'Gold & Assets', icon: Coins, count: assets.length },
          { id: 'investments', label: 'Equities & Mutual Funds', icon: TrendingUp, count: investments.length },
          { id: 'fds', label: 'Fixed Deposits', icon: Landmark, count: fds.length },
          { id: 'liabilities', label: 'Loans & Liabilities', icon: CreditCard, count: liabilities.length },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg transition-all whitespace-nowrap ${
                isActive
                  ? 'bg-accent dark:bg-accent-dark text-white dark:text-gray-900 shadow-sm font-semibold'
                  : 'text-secondaryText-light dark:text-secondaryText-dark hover:text-primaryText-light dark:hover:text-primaryText-dark hover:bg-surfaceSubtle-light dark:hover:bg-surfaceSubtle-dark'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
              {tab.count !== undefined && tab.count > 0 && (
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                    isActive
                      ? 'bg-white/20 dark:bg-gray-900/20 text-white dark:text-gray-900'
                      : 'bg-surfaceSubtle-light dark:bg-surfaceSubtle-dark text-secondaryText-light dark:text-secondaryText-dark'
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB 1: OVERVIEW & ASSET ALLOCATION */}
      {activeTab === 'overview' && overview && (
        <div className="space-y-6">
          {/* Top KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-5 rounded-xl bg-surface-light dark:bg-surface-dark border border-border-light dark:border-border-dark shadow-sm">
              <span className="text-[10px] font-mono uppercase tracking-wider text-secondaryText-light dark:text-secondaryText-dark">
                Gross Assets
              </span>
              <p className="text-xl font-bold text-primaryText-light dark:text-primaryText-dark mt-1 font-mono">
                {overview.grossAssets.formatted}
              </p>
              <span className="text-[11px] text-secondaryText-light dark:text-secondaryText-dark mt-1 block">
                Across liquid bank, FDs, equities & physical assets
              </span>
            </div>

            <div className="p-5 rounded-xl bg-surface-light dark:bg-surface-dark border border-border-light dark:border-border-dark shadow-sm">
              <span className="text-[10px] font-mono uppercase tracking-wider text-negative-light dark:text-negative-dark">
                Total Liabilities
              </span>
              <p className="text-xl font-bold text-negative-light dark:text-negative-dark mt-1 font-mono">
                {overview.totalLiabilities.formatted}
              </p>
              <span className="text-[11px] text-secondaryText-light dark:text-secondaryText-dark mt-1 block">
                {overview.liabilitySummary.activeLoansCount} active loans & credit obligations
              </span>
            </div>

            <div className="p-5 rounded-xl bg-positive-light/5 dark:bg-positive-dark/5 border border-positive-light/20 dark:border-positive-dark/20 shadow-sm">
              <span className="text-[10px] font-mono uppercase tracking-wider text-positive-light dark:text-positive-dark">
                Total Gold Holdings
              </span>
              <p className="text-xl font-bold text-positive-light dark:text-positive-dark mt-1 font-mono">
                {overview.goldSummary.valuationFormatted}
              </p>
              <span className="text-[11px] text-secondaryText-light dark:text-secondaryText-dark mt-1 block font-mono">
                {overview.goldSummary.totalGrams} grams pure gold
              </span>
            </div>
          </div>

          {/* Allocation Breakdown & Chart */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-surface-light dark:bg-surface-dark p-6 rounded-xl border border-border-light dark:border-border-dark shadow-sm space-y-4">
              <h3 className="text-sm font-semibold text-primaryText-light dark:text-primaryText-dark">
                Asset Allocation Distribution
              </h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={overview.allocation.filter((a) => a.percentage > 0)}
                      dataKey="percentage"
                      nameKey="category"
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={90}
                      paddingAngle={3}
                    >
                      {overview.allocation.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value: any, name: any, item: any) => [
                        `${value}% (${item.payload.valueFormatted})`,
                        name,
                      ]}
                    />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Asset Table Summary */}
            <div className="bg-surface-light dark:bg-surface-dark p-6 rounded-xl border border-border-light dark:border-border-dark shadow-sm space-y-4">
              <h3 className="text-sm font-semibold text-primaryText-light dark:text-primaryText-dark">
                Allocation Breakdown
              </h3>
              <div className="space-y-3">
                {overview.allocation.map((item, idx) => (
                  <div key={item.category} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: COLORS[idx % COLORS.length] }}
                        />
                        <span className="font-medium text-primaryText-light dark:text-primaryText-dark">
                          {item.category}
                        </span>
                      </div>
                      <span className="font-mono font-semibold text-primaryText-light dark:text-primaryText-dark">
                        {item.percentage}%
                      </span>
                    </div>
                    <div className="text-[11px] font-mono text-secondaryText-light dark:text-secondaryText-dark pl-4.5">
                      {item.valueFormatted}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: GOLD & PHYSICAL ASSETS */}
      {activeTab === 'gold' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-primaryText-light dark:text-primaryText-dark">
                Gold & Tangible Assets
              </h2>
              <p className="text-xs text-secondaryText-light dark:text-secondaryText-dark">
                Track physical bullion, jewelry, sovereign gold bonds (SGB), and high-value possessions
              </p>
            </div>
            <button
              onClick={() => setIsAssetModalOpen(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-accent dark:bg-accent-dark text-white dark:text-gray-900 text-xs font-semibold hover:opacity-95 shadow-sm"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Asset / Gold
            </button>
          </div>

          {isLoadingAssets ? (
            <div className="p-8 text-center">
              <RefreshCw className="w-5 h-5 animate-spin mx-auto text-secondaryText-light" />
            </div>
          ) : assets.length === 0 ? (
            <div className="p-12 text-center bg-surface-light dark:bg-surface-dark rounded-xl border border-border-light dark:border-border-dark text-xs text-secondaryText-light dark:text-secondaryText-dark">
              No physical assets or gold recorded yet. Click "Add Asset / Gold" to begin tracking.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {assets.map((asset) => (
                <div
                  key={asset.id}
                  className="bg-surface-light dark:bg-surface-dark p-5 rounded-xl border border-border-light dark:border-border-dark space-y-4 shadow-sm"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-amber-500/10 text-amber-600 dark:text-amber-400 font-semibold">
                        {asset.type} {asset.goldPurityKarat ? `(${asset.goldPurityKarat}K)` : ''}
                      </span>
                      <h3 className="text-sm font-semibold text-primaryText-light dark:text-primaryText-dark mt-1">
                        {asset.name}
                      </h3>
                      {asset.goldWeightGrams && (
                        <p className="text-xs font-mono text-secondaryText-light dark:text-secondaryText-dark mt-0.5">
                          {asset.goldWeightGrams} grams pure weight
                        </p>
                      )}
                    </div>
                    <button
                      onClick={() => {
                        setSelectedAssetForValuation(asset);
                        setIsValuationModalOpen(true);
                      }}
                      className="text-xs text-accent dark:text-accent-dark hover:underline font-medium"
                    >
                      Update Price
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-border-light dark:border-border-dark text-xs">
                    <div>
                      <span className="text-[10px] text-secondaryText-light dark:text-secondaryText-dark uppercase">
                        Current Valuation
                      </span>
                      <p className="font-mono font-bold text-primaryText-light dark:text-primaryText-dark mt-0.5">
                        {asset.currentValuationFormatted}
                      </p>
                    </div>
                    <div>
                      <span className="text-[10px] text-secondaryText-light dark:text-secondaryText-dark uppercase">
                        Gain / Returns
                      </span>
                      <p
                        className={`font-mono font-semibold mt-0.5 flex items-center gap-0.5 ${
                          asset.returnPercentage >= 0
                            ? 'text-positive-light dark:text-positive-dark'
                            : 'text-negative-light dark:text-negative-dark'
                        }`}
                      >
                        {asset.returnPercentage >= 0 ? '+' : ''}
                        {asset.gainLossFormatted} ({asset.returnPercentage}%)
                      </p>
                    </div>
                  </div>

                  {asset.pricePerGramFormatted && (
                    <div className="text-[11px] text-secondaryText-light dark:text-secondaryText-dark font-mono bg-surfaceSubtle-light/60 dark:bg-surfaceSubtle-dark/60 p-2 rounded-lg">
                      Effective Rate: <strong>{asset.pricePerGramFormatted}</strong> / gram
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: EQUITIES & MUTUAL FUNDS */}
      {activeTab === 'investments' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-primaryText-light dark:text-primaryText-dark">
                Equities & Mutual Funds Portfolio
              </h2>
              <p className="text-xs text-secondaryText-light dark:text-secondaryText-dark">
                Direct Indian stocks, mutual fund NAVs, ETFs, and crypto holdings
              </p>
            </div>
            <button
              onClick={() => setIsInvestmentModalOpen(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-accent dark:bg-accent-dark text-white dark:text-gray-900 text-xs font-semibold hover:opacity-95 shadow-sm"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Holding
            </button>
          </div>

          {isLoadingInvestments ? (
            <div className="p-8 text-center">
              <RefreshCw className="w-5 h-5 animate-spin mx-auto text-secondaryText-light" />
            </div>
          ) : investments.length === 0 ? (
            <div className="p-12 text-center bg-surface-light dark:bg-surface-dark rounded-xl border border-border-light dark:border-border-dark text-xs text-secondaryText-light dark:text-secondaryText-dark">
              No stock or mutual fund holdings recorded yet. Click "Add Holding" to record your positions.
            </div>
          ) : (
            <div className="bg-surface-light dark:bg-surface-dark rounded-xl border border-border-light dark:border-border-dark overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-surfaceSubtle-light dark:bg-surfaceSubtle-dark border-b border-border-light dark:border-border-dark text-[10px] uppercase font-mono tracking-wider text-secondaryText-light dark:text-secondaryText-dark">
                    <tr>
                      <th className="py-2.5 px-4">Instrument</th>
                      <th className="py-2.5 px-4">Type</th>
                      <th className="py-2.5 px-4 text-right">Units</th>
                      <th className="py-2.5 px-4 text-right">Avg Price</th>
                      <th className="py-2.5 px-4 text-right">Total Invested</th>
                      <th className="py-2.5 px-4 text-right">Current Value</th>
                      <th className="py-2.5 px-4 text-right">Unrealized P&L</th>
                      <th className="py-2.5 px-4 text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-light dark:divide-border-dark">
                    {investments.map((inv) => (
                      <tr key={inv.id} className="hover:bg-surfaceSubtle-light/40 dark:hover:bg-surfaceSubtle-dark/40">
                        <td className="py-3 px-4">
                          <div className="font-semibold text-primaryText-light dark:text-primaryText-dark">
                            {inv.name}
                          </div>
                          {inv.symbol && (
                            <span className="text-[10px] font-mono text-secondaryText-light dark:text-secondaryText-dark">
                              {inv.symbol}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <span className="px-2 py-0.5 rounded text-[10px] font-mono font-medium bg-accent/10 dark:bg-accent-dark/10 text-accent dark:text-accent-dark">
                            {inv.type}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right font-mono">{inv.units}</td>
                        <td className="py-3 px-4 text-right font-mono">{inv.averageBuyPriceFormatted}</td>
                        <td className="py-3 px-4 text-right font-mono">{inv.totalInvestedFormatted}</td>
                        <td className="py-3 px-4 text-right font-mono font-semibold text-primaryText-light dark:text-primaryText-dark">
                          {inv.currentValuationFormatted}
                        </td>
                        <td
                          className={`py-3 px-4 text-right font-mono font-semibold ${
                            inv.returnPercentage >= 0
                              ? 'text-positive-light dark:text-positive-dark'
                              : 'text-negative-light dark:text-negative-dark'
                          }`}
                        >
                          {inv.returnPercentage >= 0 ? '+' : ''}
                          {inv.gainLossFormatted} ({inv.returnPercentage}%)
                        </td>
                        <td className="py-3 px-4 text-center">
                          <button
                            onClick={() => {
                              setSelectedInvestmentForTx(inv);
                              setIsHoldingTxModalOpen(true);
                            }}
                            className="px-2.5 py-1 rounded bg-surfaceSubtle-light dark:bg-surfaceSubtle-dark text-[11px] font-medium hover:bg-accent hover:text-white transition-colors"
                          >
                            Buy / Sell
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: FIXED DEPOSITS */}
      {activeTab === 'fds' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-primaryText-light dark:text-primaryText-dark">
                Fixed Deposit & Term Deposit Schedules
              </h2>
              <p className="text-xs text-secondaryText-light dark:text-secondaryText-dark">
                Compounded tenure schedules, maturity dates, and daily interest accrual
              </p>
            </div>
            <button
              onClick={() => setIsFDModalOpen(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-accent dark:bg-accent-dark text-white dark:text-gray-900 text-xs font-semibold hover:opacity-95 shadow-sm"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Fixed Deposit
            </button>
          </div>

          {isLoadingFDs ? (
            <div className="p-8 text-center">
              <RefreshCw className="w-5 h-5 animate-spin mx-auto text-secondaryText-light" />
            </div>
          ) : fds.length === 0 ? (
            <div className="p-12 text-center bg-surface-light dark:bg-surface-dark rounded-xl border border-border-light dark:border-border-dark text-xs text-secondaryText-light dark:text-secondaryText-dark">
              No active fixed deposits found. Click "Add Fixed Deposit" to record your term deposits.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {fds.map((fd) => (
                <div
                  key={fd.id}
                  className="bg-surface-light dark:bg-surface-dark p-5 rounded-xl border border-border-light dark:border-border-dark space-y-4 shadow-sm"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-positive-light/10 text-positive-light dark:text-positive-dark font-semibold">
                        {fd.bankName} {fd.fdNumber ? `• FD #${fd.fdNumber}` : ''}
                      </span>
                      <h3 className="text-base font-bold text-primaryText-light dark:text-primaryText-dark mt-1 font-mono">
                        {fd.principalFormatted}
                      </h3>
                      <p className="text-xs text-secondaryText-light dark:text-secondaryText-dark">
                        @ {fd.interestRate}% p.a. ({fd.compoundingFrequency.toLowerCase()} compounding)
                      </p>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-mono font-semibold ${
                        fd.status === 'ACTIVE'
                          ? 'bg-positive-light/10 text-positive-light dark:text-positive-dark'
                          : 'bg-surfaceSubtle-light text-secondaryText-light'
                      }`}
                    >
                      {fd.status}
                    </span>
                  </div>

                  {/* Tenure Progress Bar */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] font-mono text-secondaryText-light dark:text-secondaryText-dark">
                      <span>Progress: {fd.progressPercentage}%</span>
                      <span>
                        Maturity: {new Date(fd.maturityDate).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-surfaceSubtle-light dark:bg-surfaceSubtle-dark overflow-hidden">
                      <div
                        className="h-full bg-accent dark:bg-accent-dark rounded-full transition-all"
                        style={{ width: `${fd.progressPercentage}%` }}
                      />
                    </div>
                  </div>

                  {/* Accrued Interest & Maturity Box */}
                  <div className="grid grid-cols-2 gap-3 p-3 rounded-lg bg-surfaceSubtle-light/40 dark:bg-surfaceSubtle-dark/40 border border-border-light dark:border-border-dark text-xs">
                    <div>
                      <span className="text-[10px] text-secondaryText-light dark:text-secondaryText-dark uppercase font-mono">
                        Accrued Interest
                      </span>
                      <p className="font-mono font-bold text-positive-light dark:text-positive-dark mt-0.5">
                        +{fd.accruedInterestFormatted}
                      </p>
                    </div>
                    <div>
                      <span className="text-[10px] text-secondaryText-light dark:text-secondaryText-dark uppercase font-mono">
                        Maturity Amount
                      </span>
                      <p className="font-mono font-bold text-primaryText-light dark:text-primaryText-dark mt-0.5">
                        {fd.maturityAmountFormatted}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 5: LOANS & LIABILITIES */}
      {activeTab === 'liabilities' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-primaryText-light dark:text-primaryText-dark">
                Loans & Debt Obligations
              </h2>
              <p className="text-xs text-secondaryText-light dark:text-secondaryText-dark">
                Track home loans, car loans, personal loans, and EMI amortization
              </p>
            </div>
            <button
              onClick={() => setIsLiabilityModalOpen(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-accent dark:bg-accent-dark text-white dark:text-gray-900 text-xs font-semibold hover:opacity-95 shadow-sm"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Loan / Liability
            </button>
          </div>

          {isLoadingLiabilities ? (
            <div className="p-8 text-center">
              <RefreshCw className="w-5 h-5 animate-spin mx-auto text-secondaryText-light" />
            </div>
          ) : liabilities.length === 0 ? (
            <div className="p-12 text-center bg-surface-light dark:bg-surface-dark rounded-xl border border-border-light dark:border-border-dark text-xs text-secondaryText-light dark:text-secondaryText-dark">
              No debt or liabilities recorded. Your personal balance sheet is completely debt-free!
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {liabilities.map((item) => (
                <div
                  key={item.id}
                  className="bg-surface-light dark:bg-surface-dark p-5 rounded-xl border border-border-light dark:border-border-dark space-y-4 shadow-sm"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-negative-light/10 text-negative-light dark:text-negative-dark font-semibold">
                        {item.type.replace('_', ' ')}
                      </span>
                      <h3 className="text-base font-bold text-primaryText-light dark:text-primaryText-dark mt-1 font-mono">
                        {item.lender}
                      </h3>
                      <p className="text-xs text-secondaryText-light dark:text-secondaryText-dark font-mono">
                        Outstanding: <strong className="text-negative-light dark:text-negative-dark">{item.currentOutstandingFormatted}</strong>
                      </p>
                    </div>
                    <button
                      onClick={() => {
                        setSelectedLiabilityForPayment(item);
                        setIsLiabilityPaymentModalOpen(true);
                      }}
                      className="px-2.5 py-1 rounded bg-surfaceSubtle-light dark:bg-surfaceSubtle-dark text-xs font-medium hover:bg-accent hover:text-white transition-colors"
                    >
                      Record Payment
                    </button>
                  </div>

                  {/* Payoff Progress Bar */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] font-mono text-secondaryText-light dark:text-secondaryText-dark">
                      <span>Paid Off: {item.payoffPercentage}%</span>
                      <span>Principal: {item.originalPrincipalFormatted}</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-surfaceSubtle-light dark:bg-surfaceSubtle-dark overflow-hidden">
                      <div
                        className="h-full bg-positive-light dark:bg-positive-dark rounded-full transition-all"
                        style={{ width: `${item.payoffPercentage}%` }}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs pt-1 border-t border-border-light dark:border-border-dark font-mono text-secondaryText-light dark:text-secondaryText-dark">
                    <div>Interest: {item.interestRate}% p.a.</div>
                    {item.emiFormatted && <div>EMI: {item.emiFormatted} / mo</div>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* MODAL 1: ADD ASSET / GOLD */}
      {isAssetModalOpen && (
        <AddAssetModal
          onClose={() => setIsAssetModalOpen(false)}
          onSuccess={() => {
            setIsAssetModalOpen(false);
            invalidateAll();
          }}
        />
      )}

      {/* MODAL 2: UPDATE ASSET VALUATION */}
      {isValuationModalOpen && selectedAssetForValuation && (
        <UpdateValuationModal
          asset={selectedAssetForValuation}
          onClose={() => {
            setIsValuationModalOpen(false);
            setSelectedAssetForValuation(null);
          }}
          onSuccess={() => {
            setIsValuationModalOpen(false);
            setSelectedAssetForValuation(null);
            invalidateAll();
          }}
        />
      )}

      {/* MODAL 3: ADD FIXED DEPOSIT */}
      {isFDModalOpen && (
        <AddFDModal
          onClose={() => setIsFDModalOpen(false)}
          onSuccess={() => {
            setIsFDModalOpen(false);
            invalidateAll();
          }}
        />
      )}

      {/* MODAL 4: ADD INVESTMENT HOLDING */}
      {isInvestmentModalOpen && (
        <AddInvestmentModal
          onClose={() => setIsInvestmentModalOpen(false)}
          onSuccess={() => {
            setIsInvestmentModalOpen(false);
            invalidateAll();
          }}
        />
      )}

      {/* MODAL 5: BUY / SELL INVESTMENT */}
      {isHoldingTxModalOpen && selectedInvestmentForTx && (
        <InvestmentTxModal
          investment={selectedInvestmentForTx}
          onClose={() => {
            setIsHoldingTxModalOpen(false);
            setSelectedInvestmentForTx(null);
          }}
          onSuccess={() => {
            setIsHoldingTxModalOpen(false);
            setSelectedInvestmentForTx(null);
            invalidateAll();
          }}
        />
      )}

      {/* MODAL 6: ADD LIABILITY */}
      {isLiabilityModalOpen && (
        <AddLiabilityModal
          onClose={() => setIsLiabilityModalOpen(false)}
          onSuccess={() => {
            setIsLiabilityModalOpen(false);
            invalidateAll();
          }}
        />
      )}

      {/* MODAL 7: RECORD LIABILITY PAYMENT */}
      {isLiabilityPaymentModalOpen && selectedLiabilityForPayment && (
        <RecordPaymentModal
          liability={selectedLiabilityForPayment}
          onClose={() => {
            setIsLiabilityPaymentModalOpen(false);
            setSelectedLiabilityForPayment(null);
          }}
          onSuccess={() => {
            setIsLiabilityPaymentModalOpen(false);
            setSelectedLiabilityForPayment(null);
            invalidateAll();
          }}
        />
      )}
    </div>
  );
};

// ============================================================================
// SUB-MODAL COMPONENTS
// ============================================================================

function AddAssetModal({ onClose, onSuccess }: { onClose: () => void; onSuccess: () => void }) {
  const [name, setName] = useState('');
  const [type, setType] = useState<AssetType>('GOLD');
  const [price, setPrice] = useState('');
  const [currentVal, setCurrentVal] = useState('');
  const [grams, setGrams] = useState('');
  const [karat, setKarat] = useState('24');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [error, setError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: async () => {
      const pPaise = BigInt(Math.round(parseFloat(price) * 100)).toString();
      const cPaise = currentVal ? BigInt(Math.round(parseFloat(currentVal) * 100)).toString() : pPaise;

      await api.post('/wealth/assets', {
        name,
        type,
        purchaseDate: new Date(date).toISOString(),
        purchasePricePaise: pPaise,
        currentValuationPaise: cPaise,
        goldWeightGrams: type === 'GOLD' && grams ? parseFloat(grams) : null,
        goldPurityKarat: type === 'GOLD' && karat ? parseInt(karat, 10) : null,
      });
    },
    onSuccess,
    onError: (err: any) => setError(err.response?.data?.error?.details || 'Failed to save asset'),
  });

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-surface-light dark:bg-surface-dark w-full max-w-md rounded-2xl border border-border-light dark:border-border-dark p-6 space-y-4 shadow-xl">
        <div className="flex items-center justify-between pb-2 border-b border-border-light dark:border-border-dark">
          <h3 className="text-sm font-semibold text-primaryText-light dark:text-primaryText-dark">
            Record Asset / Gold
          </h3>
          <button onClick={onClose} className="text-secondaryText-light hover:text-primaryText-light">
            <X className="w-4 h-4" />
          </button>
        </div>

        {error && <div className="text-xs text-negative-light p-2 rounded bg-negative-light/10">{error}</div>}

        <div className="space-y-3 text-xs">
          <div>
            <label className="block text-[11px] font-medium text-secondaryText-light mb-1">Asset Name</label>
            <input
              type="text"
              placeholder="e.g. 24K Gold Bar, Sovereign Gold Bond 2026"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full p-2 rounded-lg border border-border-light dark:border-border-dark bg-surfaceSubtle-light/40 dark:bg-surfaceSubtle-dark/40"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-medium text-secondaryText-light mb-1">Asset Type</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as any)}
                className="w-full p-2 rounded-lg border border-border-light dark:border-border-dark bg-surfaceSubtle-light/40 dark:bg-surfaceSubtle-dark/40"
              >
                <option value="GOLD">Gold / Precious Metals</option>
                <option value="PROPERTY">Real Estate / Property</option>
                <option value="VEHICLE">Vehicle</option>
                <option value="OTHER">Other Tangible Asset</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-secondaryText-light mb-1">Purchase Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full p-2 rounded-lg border border-border-light dark:border-border-dark bg-surfaceSubtle-light/40 dark:bg-surfaceSubtle-dark/40"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-medium text-secondaryText-light mb-1">Purchase Price (₹)</label>
              <input
                type="number"
                placeholder="₹ Amount"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full p-2 rounded-lg border border-border-light dark:border-border-dark bg-surfaceSubtle-light/40 dark:bg-surfaceSubtle-dark/40"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-secondaryText-light mb-1">Current Value (₹)</label>
              <input
                type="number"
                placeholder="Leave blank to match"
                value={currentVal}
                onChange={(e) => setCurrentVal(e.target.value)}
                className="w-full p-2 rounded-lg border border-border-light dark:border-border-dark bg-surfaceSubtle-light/40 dark:bg-surfaceSubtle-dark/40"
              />
            </div>
          </div>

          {type === 'GOLD' && (
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-medium text-secondaryText-light mb-1">Weight (Grams)</label>
                <input
                  type="number"
                  placeholder="e.g. 10.5"
                  value={grams}
                  onChange={(e) => setGrams(e.target.value)}
                  className="w-full p-2 rounded-lg border border-border-light dark:border-border-dark bg-surfaceSubtle-light/40 dark:bg-surfaceSubtle-dark/40"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-secondaryText-light mb-1">Purity</label>
                <select
                  value={karat}
                  onChange={(e) => setKarat(e.target.value)}
                  className="w-full p-2 rounded-lg border border-border-light dark:border-border-dark bg-surfaceSubtle-light/40 dark:bg-surfaceSubtle-dark/40"
                >
                  <option value="24">24 Karat (99.9% Pure)</option>
                  <option value="22">22 Karat (Jewelry)</option>
                  <option value="18">18 Karat</option>
                </select>
              </div>
            </div>
          )}
        </div>

        <div className="pt-3 border-t border-border-light dark:border-border-dark flex justify-end gap-2">
          <button onClick={onClose} className="px-3 py-1.5 rounded-lg border text-xs">
            Cancel
          </button>
          <button
            onClick={() => mutation.mutate()}
            disabled={!name || !price || mutation.isPending}
            className="px-4 py-1.5 rounded-lg bg-accent dark:bg-accent-dark text-white dark:text-gray-900 text-xs font-semibold disabled:opacity-50"
          >
            {mutation.isPending ? 'Saving...' : 'Save Asset'}
          </button>
        </div>
      </div>
    </div>
  );
}

function UpdateValuationModal({
  asset,
  onClose,
  onSuccess,
}: {
  asset: AssetItem;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [newPrice, setNewPrice] = useState('');
  const [notes, setNotes] = useState('');

  const mutation = useMutation({
    mutationFn: async () => {
      const pPaise = BigInt(Math.round(parseFloat(newPrice) * 100)).toString();
      await api.post(`/wealth/assets/${asset.id}/valuations`, {
        newValuationPaise: pPaise,
        notes,
      });
    },
    onSuccess,
  });

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-surface-light dark:bg-surface-dark w-full max-w-sm rounded-2xl border border-border-light dark:border-border-dark p-6 space-y-4 shadow-xl">
        <h3 className="text-sm font-semibold text-primaryText-light dark:text-primaryText-dark">
          Update Valuation: {asset.name}
        </h3>
        <p className="text-xs text-secondaryText-light">
          Current recorded value: <strong>{asset.currentValuationFormatted}</strong>
        </p>
        <div className="space-y-2 text-xs">
          <input
            type="number"
            placeholder="New Valuation in ₹"
            value={newPrice}
            onChange={(e) => setNewPrice(e.target.value)}
            className="w-full p-2 rounded-lg border border-border-light dark:border-border-dark bg-surfaceSubtle-light/40 dark:bg-surfaceSubtle-dark/40"
          />
          <input
            type="text"
            placeholder="Notes (optional)"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full p-2 rounded-lg border border-border-light dark:border-border-dark bg-surfaceSubtle-light/40 dark:bg-surfaceSubtle-dark/40"
          />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button onClick={onClose} className="px-3 py-1.5 rounded-lg border text-xs">
            Cancel
          </button>
          <button
            onClick={() => mutation.mutate()}
            disabled={!newPrice || mutation.isPending}
            className="px-4 py-1.5 rounded-lg bg-accent dark:bg-accent-dark text-white dark:text-gray-900 text-xs font-semibold"
          >
            Update
          </button>
        </div>
      </div>
    </div>
  );
}

function AddFDModal({ onClose, onSuccess }: { onClose: () => void; onSuccess: () => void }) {
  const [bankName, setBankName] = useState('');
  const [fdNumber, setFdNumber] = useState('');
  const [principal, setPrincipal] = useState('');
  const [rate, setRate] = useState('7.5');
  const [freq, setFreq] = useState<CompoundingFrequency>('QUARTERLY');
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [maturityDate, setMaturityDate] = useState('');

  const mutation = useMutation({
    mutationFn: async () => {
      const pPaise = BigInt(Math.round(parseFloat(principal) * 100)).toString();
      await api.post('/wealth/fixed-deposits', {
        bankName,
        fdNumber: fdNumber || null,
        principalPaise: pPaise,
        interestRate: parseFloat(rate),
        compoundingFrequency: freq,
        startDate: new Date(startDate).toISOString(),
        maturityDate: new Date(maturityDate).toISOString(),
      });
    },
    onSuccess,
  });

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-surface-light dark:bg-surface-dark w-full max-w-md rounded-2xl border border-border-light dark:border-border-dark p-6 space-y-4 shadow-xl">
        <h3 className="text-sm font-semibold text-primaryText-light dark:text-primaryText-dark">
          Add Fixed Deposit
        </h3>
        <div className="space-y-3 text-xs">
          <input
            type="text"
            placeholder="Bank Name (e.g. HDFC Bank, SBI)"
            value={bankName}
            onChange={(e) => setBankName(e.target.value)}
            className="w-full p-2 rounded-lg border border-border-light dark:border-border-dark"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              placeholder="Principal (₹)"
              value={principal}
              onChange={(e) => setPrincipal(e.target.value)}
              className="w-full p-2 rounded-lg border border-border-light dark:border-border-dark"
            />
            <input
              type="number"
              step="0.1"
              placeholder="Interest Rate (%)"
              value={rate}
              onChange={(e) => setRate(e.target.value)}
              className="w-full p-2 rounded-lg border border-border-light dark:border-border-dark"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] text-secondaryText-light mb-1">Start Date</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full p-2 rounded-lg border border-border-light dark:border-border-dark"
              />
            </div>
            <div>
              <label className="block text-[11px] text-secondaryText-light mb-1">Maturity Date</label>
              <input
                type="date"
                value={maturityDate}
                onChange={(e) => setMaturityDate(e.target.value)}
                className="w-full p-2 rounded-lg border border-border-light dark:border-border-dark"
              />
            </div>
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button onClick={onClose} className="px-3 py-1.5 rounded-lg border text-xs">
            Cancel
          </button>
          <button
            onClick={() => mutation.mutate()}
            disabled={!bankName || !principal || !maturityDate || mutation.isPending}
            className="px-4 py-1.5 rounded-lg bg-accent dark:bg-accent-dark text-white dark:text-gray-900 text-xs font-semibold"
          >
            Save Fixed Deposit
          </button>
        </div>
      </div>
    </div>
  );
}

function AddInvestmentModal({ onClose, onSuccess }: { onClose: () => void; onSuccess: () => void }) {
  const [name, setName] = useState('');
  const [symbol, setSymbol] = useState('');
  const [type, setType] = useState<InvestmentTypeEnum>('MUTUAL_FUND');
  const [units, setUnits] = useState('');
  const [avgPrice, setAvgPrice] = useState('');

  const mutation = useMutation({
    mutationFn: async () => {
      const pPaise = BigInt(Math.round(parseFloat(avgPrice) * 100)).toString();
      await api.post('/wealth/investments', {
        name,
        symbol: symbol || null,
        type,
        units: parseFloat(units),
        averageBuyPricePaise: pPaise,
      });
    },
    onSuccess,
  });

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-surface-light dark:bg-surface-dark w-full max-w-md rounded-2xl border border-border-light dark:border-border-dark p-6 space-y-4 shadow-xl">
        <h3 className="text-sm font-semibold text-primaryText-light dark:text-primaryText-dark">
          Add Stock / Mutual Fund Holding
        </h3>
        <div className="space-y-3 text-xs">
          <input
            type="text"
            placeholder="Holding Name (e.g. Parag Parikh Flexi Cap Fund, HDFC Bank)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full p-2 rounded-lg border border-border-light dark:border-border-dark"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              placeholder="Ticker / Symbol (e.g. HDFCBANK)"
              value={symbol}
              onChange={(e) => setSymbol(e.target.value)}
              className="w-full p-2 rounded-lg border border-border-light dark:border-border-dark"
            />
            <select
              value={type}
              onChange={(e) => setType(e.target.value as any)}
              className="w-full p-2 rounded-lg border border-border-light dark:border-border-dark"
            >
              <option value="MUTUAL_FUND">Mutual Fund</option>
              <option value="STOCK">Direct Equity / Stock</option>
              <option value="ETF">ETF</option>
              <option value="OTHER">Other</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              step="any"
              placeholder="Quantity / Units"
              value={units}
              onChange={(e) => setUnits(e.target.value)}
              className="w-full p-2 rounded-lg border border-border-light dark:border-border-dark"
            />
            <input
              type="number"
              step="any"
              placeholder="Average Price (₹)"
              value={avgPrice}
              onChange={(e) => setAvgPrice(e.target.value)}
              className="w-full p-2 rounded-lg border border-border-light dark:border-border-dark"
            />
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button onClick={onClose} className="px-3 py-1.5 rounded-lg border text-xs">
            Cancel
          </button>
          <button
            onClick={() => mutation.mutate()}
            disabled={!name || !units || !avgPrice || mutation.isPending}
            className="px-4 py-1.5 rounded-lg bg-accent dark:bg-accent-dark text-white dark:text-gray-900 text-xs font-semibold"
          >
            Save Holding
          </button>
        </div>
      </div>
    </div>
  );
}

function InvestmentTxModal({
  investment,
  onClose,
  onSuccess,
}: {
  investment: InvestmentItem;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [type, setType] = useState<'BUY' | 'SELL'>('BUY');
  const [units, setUnits] = useState('');
  const [price, setPrice] = useState('');

  const mutation = useMutation({
    mutationFn: async () => {
      const pPaise = BigInt(Math.round(parseFloat(price) * 100)).toString();
      await api.post(`/wealth/investments/${investment.id}/transactions`, {
        type,
        units: parseFloat(units),
        unitPricePaise: pPaise,
      });
    },
    onSuccess,
  });

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-surface-light dark:bg-surface-dark w-full max-w-sm rounded-2xl border border-border-light dark:border-border-dark p-6 space-y-4 shadow-xl">
        <h3 className="text-sm font-semibold text-primaryText-light dark:text-primaryText-dark">
          Order for {investment.name}
        </h3>
        <p className="text-xs text-secondaryText-light">
          Current holdings: <strong>{investment.units} units</strong>
        </p>
        <div className="space-y-3 text-xs">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setType('BUY')}
              className={`flex-1 py-1.5 rounded-lg font-semibold ${
                type === 'BUY' ? 'bg-positive-light text-white' : 'border'
              }`}
            >
              Buy
            </button>
            <button
              onClick={() => setType('SELL')}
              className={`flex-1 py-1.5 rounded-lg font-semibold ${
                type === 'SELL' ? 'bg-negative-light text-white' : 'border'
              }`}
            >
              Sell
            </button>
          </div>
          <input
            type="number"
            step="any"
            placeholder="Units"
            value={units}
            onChange={(e) => setUnits(e.target.value)}
            className="w-full p-2 rounded-lg border border-border-light dark:border-border-dark"
          />
          <input
            type="number"
            step="any"
            placeholder="Execution Price (₹)"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            className="w-full p-2 rounded-lg border border-border-light dark:border-border-dark"
          />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button onClick={onClose} className="px-3 py-1.5 rounded-lg border text-xs">
            Cancel
          </button>
          <button
            onClick={() => mutation.mutate()}
            disabled={!units || !price || mutation.isPending}
            className="px-4 py-1.5 rounded-lg bg-accent dark:bg-accent-dark text-white dark:text-gray-900 text-xs font-semibold"
          >
            Confirm
          </button>
        </div>
      </div>
    </div>
  );
}

function AddLiabilityModal({ onClose, onSuccess }: { onClose: () => void; onSuccess: () => void }) {
  const [lender, setLender] = useState('');
  const [type, setType] = useState<LiabilityTypeEnum>('PERSONAL_LOAN');
  const [principal, setPrincipal] = useState('');
  const [rate, setRate] = useState('9.5');
  const [emi, setEmi] = useState('');
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);

  const mutation = useMutation({
    mutationFn: async () => {
      const pPaise = BigInt(Math.round(parseFloat(principal) * 100)).toString();
      const emiPaise = emi ? BigInt(Math.round(parseFloat(emi) * 100)).toString() : null;

      await api.post('/wealth/liabilities', {
        lender,
        type,
        originalPrincipalPaise: pPaise,
        currentOutstandingPaise: pPaise,
        interestRate: parseFloat(rate),
        emiPaise,
        startDate: new Date(startDate).toISOString(),
      });
    },
    onSuccess,
  });

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-surface-light dark:bg-surface-dark w-full max-w-md rounded-2xl border border-border-light dark:border-border-dark p-6 space-y-4 shadow-xl">
        <h3 className="text-sm font-semibold text-primaryText-light dark:text-primaryText-dark">
          Add Loan / Liability
        </h3>
        <div className="space-y-3 text-xs">
          <input
            type="text"
            placeholder="Lender Name (e.g. HDFC Home Loan, SBI Auto Loan)"
            value={lender}
            onChange={(e) => setLender(e.target.value)}
            className="w-full p-2 rounded-lg border border-border-light dark:border-border-dark"
          />
          <div className="grid grid-cols-2 gap-2">
            <select
              value={type}
              onChange={(e) => setType(e.target.value as any)}
              className="w-full p-2 rounded-lg border border-border-light dark:border-border-dark"
            >
              <option value="HOME_LOAN">Home Loan</option>
              <option value="VEHICLE_LOAN">Vehicle Loan</option>
              <option value="PERSONAL_LOAN">Personal Loan</option>
              <option value="CREDIT_CARD">Credit Card Balance</option>
              <option value="OTHER">Other Debt</option>
            </select>
            <input
              type="number"
              placeholder="Principal (₹)"
              value={principal}
              onChange={(e) => setPrincipal(e.target.value)}
              className="w-full p-2 rounded-lg border border-border-light dark:border-border-dark"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              step="0.1"
              placeholder="Interest Rate (%)"
              value={rate}
              onChange={(e) => setRate(e.target.value)}
              className="w-full p-2 rounded-lg border border-border-light dark:border-border-dark"
            />
            <input
              type="number"
              placeholder="Monthly EMI (₹)"
              value={emi}
              onChange={(e) => setEmi(e.target.value)}
              className="w-full p-2 rounded-lg border border-border-light dark:border-border-dark"
            />
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button onClick={onClose} className="px-3 py-1.5 rounded-lg border text-xs">
            Cancel
          </button>
          <button
            onClick={() => mutation.mutate()}
            disabled={!lender || !principal || mutation.isPending}
            className="px-4 py-1.5 rounded-lg bg-accent dark:bg-accent-dark text-white dark:text-gray-900 text-xs font-semibold"
          >
            Save Loan
          </button>
        </div>
      </div>
    </div>
  );
}

function RecordPaymentModal({
  liability,
  onClose,
  onSuccess,
}: {
  liability: LiabilityItem;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [principalPaid, setPrincipalPaid] = useState('');
  const [interestPaid, setInterestPaid] = useState('');

  const mutation = useMutation({
    mutationFn: async () => {
      const pPaise = BigInt(Math.round(parseFloat(principalPaid) * 100)).toString();
      const iPaise = interestPaid ? BigInt(Math.round(parseFloat(interestPaid) * 100)).toString() : '0';

      await api.post(`/wealth/liabilities/${liability.id}/payments`, {
        principalPaise: pPaise,
        interestPaise: iPaise,
      });
    },
    onSuccess,
  });

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-surface-light dark:bg-surface-dark w-full max-w-sm rounded-2xl border border-border-light dark:border-border-dark p-6 space-y-4 shadow-xl">
        <h3 className="text-sm font-semibold text-primaryText-light dark:text-primaryText-dark">
          Record EMI / Repayment
        </h3>
        <p className="text-xs text-secondaryText-light">
          Current outstanding: <strong>{liability.currentOutstandingFormatted}</strong>
        </p>
        <div className="space-y-3 text-xs">
          <input
            type="number"
            placeholder="Principal Paid (reduces debt) in ₹"
            value={principalPaid}
            onChange={(e) => setPrincipalPaid(e.target.value)}
            className="w-full p-2 rounded-lg border border-border-light dark:border-border-dark"
          />
          <input
            type="number"
            placeholder="Interest Paid (optional) in ₹"
            value={interestPaid}
            onChange={(e) => setInterestPaid(e.target.value)}
            className="w-full p-2 rounded-lg border border-border-light dark:border-border-dark"
          />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button onClick={onClose} className="px-3 py-1.5 rounded-lg border text-xs">
            Cancel
          </button>
          <button
            onClick={() => mutation.mutate()}
            disabled={!principalPaid || mutation.isPending}
            className="px-4 py-1.5 rounded-lg bg-accent dark:bg-accent-dark text-white dark:text-gray-900 text-xs font-semibold"
          >
            Record Payment
          </button>
        </div>
      </div>
    </div>
  );
}
