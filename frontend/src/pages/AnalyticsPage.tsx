import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  TrendingUp,
  PieChart as PieChartIcon,
  Download,
  Calendar,
  CreditCard,
  ArrowUpRight,
  ArrowDownRight,
  FileSpreadsheet,
  FileText,
  RefreshCw,
  Wallet,
  ShieldCheck,
  ChevronRight,
  Filter,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { api } from '../api/client';
import {
  MonthlyCashFlowItem,
  NetWorthTrendItem,
  CategoryBreakdownItem,
  PaymentMethodBreakdownItem,
} from '../types';

const CATEGORY_COLORS = [
  '#2563EB',
  '#10B981',
  '#F59E0B',
  '#EF4444',
  '#6366F1',
  '#EC4899',
  '#8B5CF6',
  '#14B8A6',
  '#F97316',
  '#64748B',
];

export const AnalyticsPage: React.FC = () => {
  const [timeframe, setTimeframe] = useState<'1M' | '3M' | '6M' | '1Y' | 'ALL'>('6M');
  const [exportLoading, setExportLoading] = useState<string | null>(null);

  // 1. Fetch Net Worth Trend
  const { data: netWorthTrend = [], isLoading: isLoadingNetWorth } = useQuery<NetWorthTrendItem[]>({
    queryKey: ['net-worth-trend'],
    queryFn: async () => {
      const res = await api.get('/analytics/net-worth-trend?months=6');
      return res.data.data;
    },
  });

  // 2. Fetch Cash Flow Trend
  const { data: cashFlowTrend = [], isLoading: isLoadingCashFlow } = useQuery<MonthlyCashFlowItem[]>({
    queryKey: ['cash-flow-trend'],
    queryFn: async () => {
      const res = await api.get('/analytics/cash-flow-trend?months=6');
      return res.data.data;
    },
  });

  // 3. Fetch Category Breakdown
  const { data: categoryData, isLoading: isLoadingCategories } = useQuery<{
    categories: CategoryBreakdownItem[];
    totalExpensePaise: string;
    totalExpenseFormatted: string;
  }>({
    queryKey: ['category-breakdown', timeframe],
    queryFn: async () => {
      const res = await api.get(`/analytics/category-breakdown?timeframe=${timeframe}`);
      return res.data.data;
    },
  });

  // 4. Fetch Payment Method Breakdown
  const { data: paymentMethods = [], isLoading: isLoadingPaymentMethods } = useQuery<
    PaymentMethodBreakdownItem[]
  >({
    queryKey: ['payment-methods', timeframe],
    queryFn: async () => {
      const res = await api.get(`/analytics/payment-methods?timeframe=${timeframe}`);
      return res.data.data;
    },
  });

  // Export handlers
  const handleExport = async (type: 'transactions_csv' | 'transactions_xlsx' | 'snapshot_xlsx') => {
    try {
      setExportLoading(type);
      let url = '';
      let defaultFileName = '';

      if (type === 'transactions_csv') {
        url = '/analytics/export/transactions?format=csv';
        defaultFileName = 'WealthOS_Transactions.csv';
      } else if (type === 'transactions_xlsx') {
        url = '/analytics/export/transactions?format=xlsx';
        defaultFileName = 'WealthOS_Transactions.xlsx';
      } else {
        url = '/analytics/export/snapshot?format=xlsx';
        defaultFileName = 'WealthOS_Portfolio_Snapshot.xlsx';
      }

      const response = await api.get(url, { responseType: 'blob' });
      const blob = new Blob([response.data]);
      const downloadUrl = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = downloadUrl;
      a.download = defaultFileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(downloadUrl);
    } catch (err) {
      console.error('Export failed', err);
    } finally {
      setExportLoading(null);
    }
  };

  // Convert Net Worth for Recharts (INR in Lakhs or thousands for easy axis scaling)
  const netWorthChartData = netWorthTrend.map((item) => ({
    name: item.monthLabel,
    netWorth: Number(item.netWorthPaise) / 100,
    assets: Number(item.grossAssetsPaise) / 100,
    liabilities: Number(item.liabilitiesPaise) / 100,
    formatted: item.netWorthFormatted,
  }));

  // Convert Cash Flow for Recharts
  const cashFlowChartData = cashFlowTrend.map((item) => ({
    name: item.monthLabel,
    Income: Number(item.incomePaise) / 100,
    Expenses: Number(item.expensePaise) / 100,
    Savings: Number(item.savingsPaise) / 100,
    SavingsRate: item.savingsRatePercentage,
    incomeFormatted: item.incomeFormatted,
    expenseFormatted: item.expenseFormatted,
    savingsFormatted: item.savingsFormatted,
  }));

  return (
    <div className="space-y-6 max-w-7xl pb-12">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-primaryText-light dark:text-primaryText-dark tracking-tight">
            Financial Analytics & Intelligence
          </h1>
          <p className="text-xs text-secondaryText-light dark:text-secondaryText-dark mt-0.5">
            Net worth trajectory, income vs expense cash flow patterns, category spending breakdown, and spreadsheet exports
          </p>
        </div>

        {/* Timeframe Filter Selector */}
        <div className="flex items-center gap-2">
          <div className="flex items-center bg-surface-light dark:bg-surface-dark border border-border-light dark:border-border-dark p-1 rounded-lg text-xs font-medium">
            {[
              { id: '1M', label: 'This Month' },
              { id: '3M', label: '3M' },
              { id: '6M', label: '6M' },
              { id: '1Y', label: 'Financial Year' },
              { id: 'ALL', label: 'All' },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setTimeframe(t.id as any)}
                className={`px-3 py-1.5 rounded-md transition-all ${
                  timeframe === t.id
                    ? 'bg-accent dark:bg-accent-dark text-white dark:text-gray-900 shadow-sm font-semibold'
                    : 'text-secondaryText-light dark:text-secondaryText-dark hover:text-primaryText-light dark:hover:text-primaryText-dark'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Export Action Card Banner */}
      <div className="p-4 rounded-xl bg-surface-light dark:bg-surface-dark border border-border-light dark:border-border-dark flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-accent/10 dark:bg-accent-dark/10 flex items-center justify-center text-accent dark:text-accent-dark shrink-0">
            <Download className="w-4 h-4" />
          </div>
          <div>
            <div className="text-xs font-semibold text-primaryText-light dark:text-primaryText-dark">
              Export Financial Vault Records
            </div>
            <div className="text-[11px] text-secondaryText-light dark:text-secondaryText-dark">
              Generate encrypted, independent offline copies of all ledgers and wealth balances (Render Free compliant)
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => handleExport('transactions_csv')}
            disabled={exportLoading !== null}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border-light dark:border-border-dark text-xs font-medium text-secondaryText-light hover:text-primaryText-light hover:bg-surfaceSubtle-light transition-colors"
          >
            <FileText className="w-3.5 h-3.5 text-secondaryText-light" />
            {exportLoading === 'transactions_csv' ? 'Exporting...' : 'Transactions (CSV)'}
          </button>

          <button
            onClick={() => handleExport('transactions_xlsx')}
            disabled={exportLoading !== null}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border-light dark:border-border-dark text-xs font-medium text-secondaryText-light hover:text-primaryText-light hover:bg-surfaceSubtle-light transition-colors"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-positive-light dark:text-positive-dark" />
            {exportLoading === 'transactions_xlsx' ? 'Exporting...' : 'Transactions (Excel)'}
          </button>

          <button
            onClick={() => handleExport('snapshot_xlsx')}
            disabled={exportLoading !== null}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-accent dark:bg-accent-dark text-white dark:text-gray-900 text-xs font-semibold hover:opacity-95 transition-all shadow-sm"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            {exportLoading === 'snapshot_xlsx' ? 'Exporting...' : 'Full Wealth Snapshot (Excel)'}
          </button>
        </div>
      </div>

      {/* TOP ROW: NET WORTH TREND & CASH FLOW CHARTS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 1: Net Worth Progression Curve */}
        <div className="bg-surface-light dark:bg-surface-dark p-6 rounded-xl border border-border-light dark:border-border-dark shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-primaryText-light dark:text-primaryText-dark">
                Net Worth Growth Curve (Last 6 Months)
              </h2>
              <p className="text-xs text-secondaryText-light dark:text-secondaryText-dark mt-0.5">
                Progression of gross assets minus total obligations
              </p>
            </div>
            <TrendingUp className="w-4 h-4 text-accent dark:text-accent-dark" />
          </div>

          <div className="h-64 pt-2">
            {isLoadingNetWorth ? (
              <div className="h-full flex items-center justify-center">
                <RefreshCw className="w-5 h-5 animate-spin text-secondaryText-light" />
              </div>
            ) : netWorthChartData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-secondaryText-light">
                No trend data available.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={netWorthChartData}>
                  <defs>
                    <linearGradient id="netWorthGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563EB" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#2563EB" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis
                    tick={{ fontSize: 11 }}
                    tickFormatter={(val) => `₹${(val / 100000).toFixed(1)}L`}
                  />
                  <Tooltip
                    formatter={(value: any) => [`₹${Number(value).toLocaleString('en-IN')}`, 'Net Worth']}
                  />
                  <Area
                    type="monotone"
                    dataKey="netWorth"
                    stroke="#2563EB"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#netWorthGradient)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Chart 2: Cash Flow Trend (Income vs Expenses) */}
        <div className="bg-surface-light dark:bg-surface-dark p-6 rounded-xl border border-border-light dark:border-border-dark shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-primaryText-light dark:text-primaryText-dark">
                Monthly Cash Flow & Savings Rate
              </h2>
              <p className="text-xs text-secondaryText-light dark:text-secondaryText-dark mt-0.5">
                Income received vs living expenditures
              </p>
            </div>
            <Wallet className="w-4 h-4 text-positive-light dark:text-positive-dark" />
          </div>

          <div className="h-64 pt-2">
            {isLoadingCashFlow ? (
              <div className="h-full flex items-center justify-center">
                <RefreshCw className="w-5 h-5 animate-spin text-secondaryText-light" />
              </div>
            ) : cashFlowChartData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-secondaryText-light">
                No cash flow records found.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={cashFlowChartData}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis
                    tick={{ fontSize: 11 }}
                    tickFormatter={(val) => `₹${(val / 1000).toFixed(0)}k`}
                  />
                  <Tooltip
                    formatter={(value: any, name: any, item: any) => [
                      `₹${Number(value).toLocaleString('en-IN')}`,
                      name,
                    ]}
                  />
                  <Legend />
                  <Bar dataKey="Income" fill="#10B981" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Expenses" fill="#EF4444" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* BOTTOM ROW: CATEGORY SPENDING & PAYMENT METHODS */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Category Spending Donut Chart & List (2 cols) */}
        <div className="lg:col-span-2 bg-surface-light dark:bg-surface-dark p-6 rounded-xl border border-border-light dark:border-border-dark shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-primaryText-light dark:text-primaryText-dark">
                Category Spending Breakdown
              </h2>
              <p className="text-xs text-secondaryText-light dark:text-secondaryText-dark mt-0.5">
                Total expenditure: <strong className="text-primaryText-light dark:text-primaryText-dark">{categoryData?.totalExpenseFormatted || '₹0.00'}</strong>
              </p>
            </div>
            <PieChartIcon className="w-4 h-4 text-accent dark:text-accent-dark" />
          </div>

          {isLoadingCategories ? (
            <div className="p-8 text-center">
              <RefreshCw className="w-5 h-5 animate-spin mx-auto text-secondaryText-light" />
            </div>
          ) : !categoryData || categoryData.categories.length === 0 ? (
            <div className="p-12 text-center text-xs text-secondaryText-light">
              No expenses recorded in the selected timeframe.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryData.categories}
                      dataKey="percentage"
                      nameKey="categoryName"
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={80}
                      paddingAngle={2}
                    >
                      {categoryData.categories.map((entry, index) => (
                        <Cell
                          key={`cat-cell-${index}`}
                          fill={CATEGORY_COLORS[index % CATEGORY_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value: any, name: any, item: any) => [
                        `${value}% (${item.payload.totalFormatted})`,
                        name,
                      ]}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              {/* Category ranked list */}
              <div className="space-y-3 max-h-64 overflow-y-auto pr-2">
                {categoryData.categories.map((cat, idx) => (
                  <div key={cat.categoryName} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: CATEGORY_COLORS[idx % CATEGORY_COLORS.length] }}
                        />
                        <span className="font-medium text-primaryText-light dark:text-primaryText-dark">
                          {cat.categoryName}
                        </span>
                        <span className="text-[10px] text-secondaryText-light font-mono">
                          ({cat.transactionCount})
                        </span>
                      </div>
                      <span className="font-mono font-semibold text-primaryText-light dark:text-primaryText-dark">
                        {cat.totalFormatted}
                      </span>
                    </div>

                    <div className="w-full h-1.5 rounded-full bg-surfaceSubtle-light dark:bg-surfaceSubtle-dark overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${cat.percentage}%`,
                          backgroundColor: CATEGORY_COLORS[idx % CATEGORY_COLORS.length],
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Payment Methods Distribution Card (1 col) */}
        <div className="bg-surface-light dark:bg-surface-dark p-6 rounded-xl border border-border-light dark:border-border-dark shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-primaryText-light dark:text-primaryText-dark">
              Payment Rails & Methods
            </h2>
            <CreditCard className="w-4 h-4 text-accent dark:text-accent-dark" />
          </div>

          {isLoadingPaymentMethods ? (
            <div className="p-8 text-center">
              <RefreshCw className="w-5 h-5 animate-spin mx-auto text-secondaryText-light" />
            </div>
          ) : paymentMethods.length === 0 ? (
            <div className="p-8 text-center text-xs text-secondaryText-light">
              No transactions recorded in this period.
            </div>
          ) : (
            <div className="space-y-3">
              {paymentMethods.map((m) => (
                <div
                  key={m.paymentMethod}
                  className="p-3 rounded-lg border border-border-light dark:border-border-dark bg-surfaceSubtle-light/40 dark:bg-surfaceSubtle-dark/40 space-y-1"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-primaryText-light dark:text-primaryText-dark">
                      {m.paymentMethod.replace('_', ' ')}
                    </span>
                    <span className="text-[10px] font-mono text-secondaryText-light">
                      {m.transactionCount} txns
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-[11px] font-mono pt-1">
                    <span className="text-negative-light dark:text-negative-dark">
                      Spent: {m.totalDebitFormatted}
                    </span>
                    {m.totalCreditPaise !== '0' && (
                      <span className="text-positive-light dark:text-positive-dark">
                        In: {m.totalCreditFormatted}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
