import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeftRight,
  Plus,
  Search,
  Filter,
  RotateCcw,
  X,
  ArrowUpRight,
  ArrowDownLeft,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  Receipt,
  Building2,
  Calendar,
  Pencil,
  Trash2,
} from 'lucide-react';
import { api } from '../api/client';
import {
  FinancialTransaction,
  BankAccount,
  Category,
  TransactionType,
  TransactionDirection,
  PaymentMethod,
} from '../types';

export const TransactionsPage: React.FC = () => {
  const queryClient = useQueryClient();

  // Filters & Pagination state
  const [search, setSearch] = useState('');
  const [selectedAccount, setSelectedAccount] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [selectedType, setSelectedType] = useState<string>('');
  const [datePreset, setDatePreset] = useState<'ALL' | 'THIS_MONTH' | 'LAST_MONTH' | '3M' | 'CUSTOM'>('THIS_MONTH');
  const [startDate, setStartDate] = useState<string>(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
  });
  const [endDate, setEndDate] = useState<string>(() => {
    const now = new Date();
    const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    return `${lastDay.getFullYear()}-${String(lastDay.getMonth() + 1).padStart(2, '0')}-${String(lastDay.getDate()).padStart(2, '0')}`;
  });
  const [page, setPage] = useState(1);

  // Modal states
  const [isRecordModalOpen, setIsRecordModalOpen] = useState(false);
  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<FinancialTransaction | null>(null);
  const [editAccountId, setEditAccountId] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editMerchant, setEditMerchant] = useState('');
  const [editCategoryId, setEditCategoryId] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [reversalTarget, setReversalTarget] = useState<FinancialTransaction | null>(null);
  const [reversalReason, setReversalReason] = useState('');
  const [formError, setFormError] = useState('');

  // Record Transaction form states
  const [formAccountId, setFormAccountId] = useState('');
  const [formType, setFormType] = useState<TransactionType>('EXPENSE');
  const [formAmount, setFormAmount] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formMerchant, setFormMerchant] = useState('');
  const [formCategoryId, setFormCategoryId] = useState('');
  const [formPaymentMethod, setFormPaymentMethod] = useState<PaymentMethod>('UPI');
  const [formReferenceNumber, setFormReferenceNumber] = useState('');
  const [formDate, setFormDate] = useState(new Date().toISOString().split('T')[0]);
  const [formNotes, setFormNotes] = useState('');

  // Transfer form states
  const [transferSourceId, setTransferSourceId] = useState('');
  const [transferDestId, setTransferDestId] = useState('');
  const [transferAmount, setTransferAmount] = useState('');
  const [transferFee, setTransferFee] = useState('0');
  const [transferRef, setTransferRef] = useState('');
  const [transferDate, setTransferDate] = useState(new Date().toISOString().split('T')[0]);
  const [transferNotes, setTransferNotes] = useState('');

  // Queries
  const { data: accounts = [] } = useQuery<BankAccount[]>({
    queryKey: ['bank-accounts'],
    queryFn: async () => {
      const res = await api.get('/accounts');
      return res.data.data;
    },
  });

  const { data: categories = [] } = useQuery<Category[]>({
    queryKey: ['categories'],
    queryFn: async () => {
      const res = await api.get('/categories');
      return res.data.data;
    },
  });

  const applyDatePreset = (preset: 'ALL' | 'THIS_MONTH' | 'LAST_MONTH' | '3M' | 'CUSTOM') => {
    setDatePreset(preset);
    setPage(1);
    const now = new Date();
    const fmt = (d: Date) =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

    if (preset === 'ALL') {
      setStartDate('');
      setEndDate('');
    } else if (preset === 'THIS_MONTH') {
      setStartDate(fmt(new Date(now.getFullYear(), now.getMonth(), 1)));
      setEndDate(fmt(new Date(now.getFullYear(), now.getMonth() + 1, 0)));
    } else if (preset === 'LAST_MONTH') {
      setStartDate(fmt(new Date(now.getFullYear(), now.getMonth() - 1, 1)));
      setEndDate(fmt(new Date(now.getFullYear(), now.getMonth(), 0)));
    } else if (preset === '3M') {
      setStartDate(fmt(new Date(now.getFullYear(), now.getMonth() - 2, 1)));
      setEndDate(fmt(new Date(now.getFullYear(), now.getMonth() + 1, 0)));
    }
  };

  const { data: transactionsData, isLoading } = useQuery<{
    items: FinancialTransaction[];
    summary?: {
      totalIncomePaise: string;
      totalIncomeFormatted: string;
      totalExpensePaise: string;
      totalExpenseFormatted: string;
      netFlowPaise: string;
      netFlowFormatted: string;
      totalTransferFormatted: string;
      savingsRatePercentage: number;
    };
    pagination: { totalCount: number; page: number; limit: number; totalPages: number; hasMore: boolean };
  }>({
    queryKey: ['transactions', page, search, selectedAccount, selectedCategory, selectedType, startDate, endDate],
    queryFn: async () => {
      const params = new URLSearchParams();
      params.append('page', page.toString());
      params.append('limit', '15');
      if (search.trim()) params.append('search', search.trim());
      if (selectedAccount) params.append('accountId', selectedAccount);
      if (selectedCategory) params.append('categoryId', selectedCategory);
      if (selectedType) params.append('type', selectedType);
      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);

      const res = await api.get(`/transactions?${params.toString()}`);
      return res.data.data;
    },
  });

  // Mutations
  const createTxMutation = useMutation({
    mutationFn: async (payload: any) => {
      const res = await api.post('/transactions', payload);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['bank-accounts'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-overview'] });
      closeRecordModal();
    },
    onError: (err: any) => {
      setFormError(err.response?.data?.error?.details || 'Failed to record transaction');
    },
  });

  const createTransferMutation = useMutation({
    mutationFn: async (payload: any) => {
      const res = await api.post('/transfers', payload);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['bank-accounts'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-overview'] });
      closeTransferModal();
    },
    onError: (err: any) => {
      setFormError(err.response?.data?.error?.details || 'Failed to execute transfer');
    },
  });

  const reverseTxMutation = useMutation({
    mutationFn: async ({ id, reason }: { id: string; reason: string }) => {
      const res = await api.post(`/transactions/${id}/reverse`, { reason });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['bank-accounts'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-overview'] });
      setReversalTarget(null);
      setReversalReason('');
    },
    onError: (err: any) => {
      alert(err.response?.data?.error?.details || 'Reversal failed');
    },
  });

  const updateTxMutation = useMutation({
    mutationFn: async ({ id, payload }: { id: string; payload: any }) => {
      const res = await api.patch(`/transactions/${id}`, payload);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['bank-accounts'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-overview'] });
      queryClient.invalidateQueries({ queryKey: ['category-breakdown'] });
      setEditingTx(null);
    },
    onError: (err: any) => {
      alert(err.response?.data?.error?.details || 'Failed to update transaction');
    },
  });

  const deleteTxMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await api.delete(`/transactions/${id}`);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['bank-accounts'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-overview'] });
      queryClient.invalidateQueries({ queryKey: ['category-breakdown'] });
      setEditingTx(null);
    },
    onError: (err: any) => {
      alert(err.response?.data?.error?.details || 'Failed to delete transaction');
    },
  });

  const openEditModal = (tx: FinancialTransaction) => {
    setEditingTx(tx);
    setEditAccountId(tx.accountId || '');
    setEditDescription(tx.description);
    setEditMerchant(tx.merchant || '');
    setEditCategoryId(tx.categoryId || '');
    setEditNotes(tx.notes || '');
  };

  const openRecordModal = (defaultType: TransactionType = 'EXPENSE') => {
    setFormType(defaultType);
    setFormAccountId(accounts[0]?.id || '');
    setFormAmount('');
    setFormDescription('');
    setFormMerchant('');
    setFormCategoryId('');
    setFormPaymentMethod('UPI');
    setFormReferenceNumber('');
    setFormDate(new Date().toISOString().split('T')[0]);
    setFormNotes('');
    setFormError('');
    setIsRecordModalOpen(true);
  };

  const closeRecordModal = () => {
    setIsRecordModalOpen(false);
    setFormError('');
  };

  const openTransferModal = () => {
    setTransferSourceId(accounts[0]?.id || '');
    setTransferDestId(accounts[1]?.id || accounts[0]?.id || '');
    setTransferAmount('');
    setTransferFee('0');
    setTransferRef('');
    setTransferDate(new Date().toISOString().split('T')[0]);
    setTransferNotes('');
    setFormError('');
    setIsTransferModalOpen(true);
  };

  const closeTransferModal = () => {
    setIsTransferModalOpen(false);
    setFormError('');
  };

  const handleRecordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    const direction: TransactionDirection =
      formType === 'EXPENSE' ? 'DEBIT' : 'CREDIT';

    createTxMutation.mutate({
      accountId: formAccountId,
      amount: formAmount,
      direction,
      type: formType,
      transactionDate: formDate,
      description: formDescription,
      merchant: formMerchant || null,
      categoryId: formCategoryId || null,
      paymentMethod: formPaymentMethod,
      referenceNumber: formReferenceNumber || null,
      notes: formNotes || null,
    });
  };

  const handleTransferSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (transferSourceId === transferDestId) {
      setFormError('Source and destination accounts must be different');
      return;
    }

    createTransferMutation.mutate({
      sourceAccountId: transferSourceId,
      destinationAccountId: transferDestId,
      amount: transferAmount,
      fee: transferFee || '0',
      transferDate,
      referenceNumber: transferRef || null,
      notes: transferNotes || null,
    });
  };

  const filteredCategories = categories.filter((c) => {
    if (formType === 'INCOME') return c.type === 'INCOME';
    if (formType === 'EXPENSE' || formType === 'REFUND') return c.type === 'EXPENSE';
    return true;
  });

  return (
    <div className="space-y-6 pb-12">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs uppercase font-mono tracking-wider text-secondaryText-light dark:text-secondaryText-dark">
            Double-Entry Accounting Engine
          </span>
          <h2 className="text-2xl font-bold tracking-tight text-primaryText-light dark:text-primaryText-dark">
            Financial Transactions
          </h2>
          <p className="text-xs text-secondaryText-light dark:text-secondaryText-dark mt-1">
            Real-time balanced ledger entries, income & expense categorization, atomic internal transfers, and audit reversals.
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <button
            onClick={openTransferModal}
            className="bento-btn-secondary"
          >
            <ArrowLeftRight className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
            <span>Internal Transfer</span>
          </button>
          <button
            onClick={() => openRecordModal('EXPENSE')}
            className="bento-btn-primary"
          >
            <Plus className="w-4 h-4" />
            <span>Record Transaction</span>
          </button>
        </div>
      </div>

      {/* Date Range Selector & Filters Bar */}
      <div className="bento-card p-4 space-y-3">
        {/* Date Presets + Custom Dates */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-border-light dark:border-border-dark">
          <div className="flex flex-wrap items-center gap-1.5">
            <Calendar className="w-4 h-4 text-secondaryText-light dark:text-secondaryText-dark mr-1" />
            {(
              [
                { key: 'THIS_MONTH', label: 'This Month' },
                { key: 'LAST_MONTH', label: 'Last Month' },
                { key: '3M', label: 'Last 3 Months' },
                { key: 'ALL', label: 'All Time' },
                { key: 'CUSTOM', label: 'Custom Range' },
              ] as const
            ).map((preset) => (
              <button
                key={preset.key}
                type="button"
                onClick={() => applyDatePreset(preset.key)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors ${
                  datePreset === preset.key
                    ? 'bg-accent text-white dark:bg-white dark:text-black'
                    : 'bg-surfaceSubtle-light dark:bg-surfaceSubtle-dark text-secondaryText-light dark:text-secondaryText-dark hover:text-primaryText-light dark:hover:text-primaryText-dark'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 text-xs">
            <input
              type="date"
              value={startDate}
              onChange={(e) => {
                setDatePreset('CUSTOM');
                setStartDate(e.target.value);
                setPage(1);
              }}
              className="px-2.5 py-1 text-xs bg-surfaceSubtle-light dark:bg-surfaceSubtle-dark border border-border-light dark:border-border-dark rounded-lg text-primaryText-light dark:text-primaryText-dark focus:outline-none"
            />
            <span className="text-secondaryText-light dark:text-secondaryText-dark">to</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => {
                setDatePreset('CUSTOM');
                setEndDate(e.target.value);
                setPage(1);
              }}
              className="px-2.5 py-1 text-xs bg-surfaceSubtle-light dark:bg-surfaceSubtle-dark border border-border-light dark:border-border-dark rounded-lg text-primaryText-light dark:text-primaryText-dark focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Search Input */}
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-secondaryText-light dark:text-secondaryText-dark absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search description, merchant, or reference..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-surfaceSubtle-light dark:bg-surfaceSubtle-dark border border-border-light dark:border-border-dark rounded-lg text-primaryText-light dark:text-primaryText-dark focus:outline-none focus:ring-1 focus:ring-accent"
            />
          </div>

          {/* Account Filter */}
          <select
            value={selectedAccount}
            onChange={(e) => {
              setSelectedAccount(e.target.value);
              setPage(1);
            }}
            className="px-3 py-1.5 text-xs bg-surfaceSubtle-light dark:bg-surfaceSubtle-dark border border-border-light dark:border-border-dark rounded-lg text-primaryText-light dark:text-primaryText-dark focus:outline-none"
          >
            <option value="">All Accounts</option>
            {accounts.map((acc) => (
              <option key={acc.id} value={acc.id}>
                {acc.accountNickname}
              </option>
            ))}
          </select>

          {/* Category Filter */}
          <select
            value={selectedCategory}
            onChange={(e) => {
              setSelectedCategory(e.target.value);
              setPage(1);
            }}
            className="px-3 py-1.5 text-xs bg-surfaceSubtle-light dark:bg-surfaceSubtle-dark border border-border-light dark:border-border-dark rounded-lg text-primaryText-light dark:text-primaryText-dark focus:outline-none"
          >
            <option value="">All Categories</option>
            <option value="UNCATEGORIZED">Needs Naming / Uncategorized</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          {/* Type Filter */}
          <select
            value={selectedType}
            onChange={(e) => {
              setSelectedType(e.target.value);
              setPage(1);
            }}
            className="px-3 py-1.5 text-xs bg-surfaceSubtle-light dark:bg-surfaceSubtle-dark border border-border-light dark:border-border-dark rounded-lg text-primaryText-light dark:text-primaryText-dark focus:outline-none"
          >
            <option value="">All Types</option>
            <option value="EXPENSE">Expense</option>
            <option value="INCOME">Income</option>
            <option value="INTERNAL_TRANSFER">Transfer</option>
            <option value="REFUND">Refund</option>
            <option value="ADJUSTMENT">Adjustment</option>
          </select>

          {(search || selectedAccount || selectedCategory || selectedType) && (
            <button
              onClick={() => {
                setSearch('');
                setSelectedAccount('');
                setSelectedCategory('');
                setSelectedType('');
                setPage(1);
              }}
              className="text-xs text-secondaryText-light dark:text-secondaryText-dark hover:text-primaryText-light dark:hover:text-primaryText-dark underline underline-offset-4"
            >
              Clear Filters
            </button>
          )}
        </div>
      </div>

      {/* Period Summary Totals Banner */}
      {transactionsData?.summary && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bento-card-interactive p-4">
            <span className="text-[11px] uppercase font-medium text-secondaryText-light dark:text-secondaryText-dark">
              Period Income
            </span>
            <p className="font-display text-lg font-bold text-positive mt-1">
              +{transactionsData.summary.totalIncomeFormatted}
            </p>
          </div>
          <div className="bento-card-interactive p-4">
            <span className="text-[11px] uppercase font-medium text-secondaryText-light dark:text-secondaryText-dark">
              Period Expenses
            </span>
            <p className="font-display text-lg font-bold text-negative mt-1">
              -{transactionsData.summary.totalExpenseFormatted}
            </p>
          </div>
          <div className="bento-card-interactive p-4">
            <span className="text-[11px] uppercase font-medium text-secondaryText-light dark:text-secondaryText-dark">
              Net Savings
            </span>
            <p
              className={`font-display text-lg font-bold mt-1 ${
                BigInt(transactionsData.summary.netFlowPaise) >= 0n
                  ? 'text-positive'
                  : 'text-negative'
              }`}
            >
              {transactionsData.summary.netFlowFormatted}
            </p>
          </div>
          <div className="bento-card-interactive p-4">
            <span className="text-[11px] uppercase font-medium text-secondaryText-light dark:text-secondaryText-dark">
              Savings Rate • Count
            </span>
            <p className="font-display text-lg font-bold text-primaryText-light dark:text-primaryText-dark mt-1">
              {transactionsData.summary.savingsRatePercentage}%{' '}
              <span className="text-xs font-mono font-normal text-secondaryText-light dark:text-secondaryText-dark">
                ({transactionsData.pagination.totalCount} tx)
              </span>
            </p>
          </div>
        </div>
      )}

      {/* Transaction List Table */}
      <div className="bg-surface-light dark:bg-surface-dark border border-border-light dark:border-border-dark rounded-2xl shadow-subtle overflow-hidden">
        {isLoading ? (
          <div className="p-8 text-center animate-pulse text-xs text-secondaryText-light dark:text-secondaryText-dark">
            Loading ledger transactions...
          </div>
        ) : !transactionsData || transactionsData.items.length === 0 ? (
          <div className="p-12 text-center">
            <Receipt className="w-10 h-10 mx-auto text-secondaryText-light dark:text-secondaryText-dark opacity-50 mb-3" />
            <h3 className="text-sm font-semibold text-primaryText-light dark:text-primaryText-dark">
              No transactions found
            </h3>
            <p className="text-xs text-secondaryText-light dark:text-secondaryText-dark mt-1 max-w-sm mx-auto">
              Record expenses, income, internal transfers or adjust balances.
            </p>
            <button
              onClick={() => openRecordModal('EXPENSE')}
              className="mt-4 px-4 py-2 text-xs font-semibold text-white bg-accent dark:bg-white dark:text-black rounded-lg"
            >
              Record First Transaction
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-border-light dark:border-border-light text-secondaryText-light dark:text-secondaryText-dark bg-surfaceSubtle-light/40 dark:bg-surfaceSubtle-dark/40 font-medium">
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Description & Merchant</th>
                  <th className="py-3 px-4">Account</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Payment Method / Ref</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-light dark:divide-border-dark">
                {transactionsData.items.map((tx) => {
                  const isExpense = tx.type === 'EXPENSE';
                  const isIncome = tx.type === 'INCOME';
                  const isTransfer = tx.type === 'INTERNAL_TRANSFER' || tx.isTransfer;
                  const isRefund = tx.type === 'REFUND';

                  return (
                    <tr
                      key={tx.id}
                      className={`hover:bg-surfaceSubtle-light/40 dark:hover:bg-surfaceSubtle-dark/40 transition-colors ${
                        tx.isReversal ? 'opacity-60 line-through' : ''
                      }`}
                    >
                      <td className="py-3.5 px-4 font-mono text-secondaryText-light dark:text-secondaryText-dark whitespace-nowrap">
                        {new Date(tx.transactionDate).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-primaryText-light dark:text-primaryText-dark">
                          {tx.description}
                        </div>
                        {tx.merchant && (
                          <div className="text-[11px] text-secondaryText-light dark:text-secondaryText-dark">
                            {tx.merchant}
                          </div>
                        )}
                        {tx.notes && (
                          <div className="text-[10px] text-secondaryText-light dark:text-secondaryText-dark italic">
                            "{tx.notes}"
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="font-medium text-primaryText-light dark:text-primaryText-dark">
                          {tx.accountNickname}
                        </span>
                        {tx.lastFourDigits && (
                          <span className="block text-[10px] font-mono text-secondaryText-light dark:text-secondaryText-dark">
                            •• {tx.lastFourDigits}
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium"
                          style={{
                            backgroundColor: tx.categoryColor ? `${tx.categoryColor}15` : '#F1F3F5',
                            color: tx.categoryColor || 'inherit',
                          }}
                        >
                          {tx.categoryName}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap text-secondaryText-light dark:text-secondaryText-dark">
                        <span className="font-mono text-[11px]">{tx.paymentMethod}</span>
                        {tx.referenceNumber && (
                          <span className="block text-[10px] font-mono text-gray-400 truncate max-w-[120px]">
                            {tx.referenceNumber}
                          </span>
                        )}
                      </td>

                      <td
                        className={`py-3.5 px-4 text-right font-bold whitespace-nowrap ${
                          isTransfer
                            ? 'text-blue-600 dark:text-blue-400'
                            : isExpense
                            ? 'text-negative'
                            : isIncome || isRefund
                            ? 'text-positive'
                            : 'text-primaryText-light dark:text-primaryText-dark'
                        }`}
                      >
                        {isExpense ? '-' : isIncome || isRefund ? '+' : ''}
                        {tx.amountFormatted}
                      </td>

                      <td className="py-3.5 px-4 text-center whitespace-nowrap">
                        {!tx.isReversal ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              onClick={() => openEditModal(tx)}
                              className="p-1 text-secondaryText-light dark:text-secondaryText-dark hover:text-accent dark:hover:text-white transition-colors"
                              title="Edit name / category"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => {
                                setReversalTarget(tx);
                                setReversalReason('');
                              }}
                              className="p-1 text-secondaryText-light dark:text-secondaryText-dark hover:text-negative transition-colors"
                              title="Reverse transaction (Audit entry)"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <span className="text-[10px] font-mono uppercase text-gray-400">
                            Reversed
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {/* Pagination Controls */}
            <div className="p-4 border-t border-border-light dark:border-border-dark flex items-center justify-between text-xs text-secondaryText-light dark:text-secondaryText-dark">
              <span>
                Showing {transactionsData.items.length} of {transactionsData.pagination.totalCount} records
              </span>

              <div className="flex items-center gap-2">
                <button
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="p-1 rounded-lg border border-border-light dark:border-border-dark disabled:opacity-30 hover:bg-surfaceSubtle-light dark:hover:bg-surfaceSubtle-dark"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="font-mono">
                  {page} / {transactionsData.pagination.totalPages || 1}
                </span>
                <button
                  disabled={!transactionsData.pagination.hasMore}
                  onClick={() => setPage((p) => p + 1)}
                  className="p-1 rounded-lg border border-border-light dark:border-border-dark disabled:opacity-30 hover:bg-surfaceSubtle-light dark:hover:bg-surfaceSubtle-dark"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Record Transaction Modal */}
      {isRecordModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-surface-light dark:bg-surface-dark border border-border-light dark:border-border-dark w-full max-w-lg rounded-2xl shadow-floating p-6 relative">
            <button
              onClick={closeRecordModal}
              className="absolute top-5 right-5 text-secondaryText-light dark:text-secondaryText-dark hover:text-primaryText-light dark:hover:text-primaryText-dark"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-base font-bold text-primaryText-light dark:text-primaryText-dark mb-1">
              Record Financial Transaction
            </h3>
            <p className="text-xs text-secondaryText-light dark:text-secondaryText-dark mb-5">
              Posts balanced double-entry ledger entries. Zero-floating point integer paise math.
            </p>

            {formError && (
              <div className="p-3 mb-4 rounded-lg bg-red-50 dark:bg-red-950/40 text-negative text-xs border border-red-200 dark:border-red-900">
                {formError}
              </div>
            )}

            <form onSubmit={handleRecordSubmit} className="space-y-4">
              {/* Type Switcher */}
              <div className="grid grid-cols-3 gap-2 p-1 bg-surfaceSubtle-light dark:bg-surfaceSubtle-dark rounded-xl">
                {(['EXPENSE', 'INCOME', 'REFUND'] as TransactionType[]).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setFormType(t)}
                    className={`py-1.5 text-xs font-semibold rounded-lg transition-all ${
                      formType === t
                        ? 'bg-surface-light dark:bg-surface-dark text-primaryText-light dark:text-primaryText-dark shadow-sm'
                        : 'text-secondaryText-light dark:text-secondaryText-dark hover:text-primaryText-light dark:hover:text-primaryText-dark'
                    }`}
                  >
                    {t === 'EXPENSE' ? 'Expense' : t === 'INCOME' ? 'Income' : 'Refund'}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-primaryText-light dark:text-primaryText-dark mb-1">
                    Bank Account
                  </label>
                  <select
                    value={formAccountId}
                    onChange={(e) => setFormAccountId(e.target.value)}
                    required
                    className="w-full px-3 py-2 text-xs bg-surfaceSubtle-light dark:bg-surfaceSubtle-dark border border-border-light dark:border-border-dark rounded-lg text-primaryText-light dark:text-primaryText-dark focus:outline-none"
                  >
                    {accounts.map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        {acc.accountNickname} ({acc.bankName})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-primaryText-light dark:text-primaryText-dark mb-1">
                    Amount (₹)
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="1250.00"
                    value={formAmount}
                    onChange={(e) => setFormAmount(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-surfaceSubtle-light dark:bg-surfaceSubtle-dark border border-border-light dark:border-border-dark rounded-lg text-primaryText-light dark:text-primaryText-dark focus:outline-none font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-primaryText-light dark:text-primaryText-dark mb-1">
                  Description
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Swiggy food delivery, Grocery run"
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-surfaceSubtle-light dark:bg-surfaceSubtle-dark border border-border-light dark:border-border-dark rounded-lg text-primaryText-light dark:text-primaryText-dark focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-primaryText-light dark:text-primaryText-dark mb-1">
                    Merchant / Sender (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Swiggy, Uber, Employer"
                    value={formMerchant}
                    onChange={(e) => setFormMerchant(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-surfaceSubtle-light dark:bg-surfaceSubtle-dark border border-border-light dark:border-border-dark rounded-lg text-primaryText-light dark:text-primaryText-dark focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-primaryText-light dark:text-primaryText-dark mb-1">
                    Category
                  </label>
                  <select
                    value={formCategoryId}
                    onChange={(e) => setFormCategoryId(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-surfaceSubtle-light dark:bg-surfaceSubtle-dark border border-border-light dark:border-border-dark rounded-lg text-primaryText-light dark:text-primaryText-dark focus:outline-none"
                  >
                    <option value="">Auto-categorize</option>
                    {filteredCategories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-primaryText-light dark:text-primaryText-dark mb-1">
                    Payment Method
                  </label>
                  <select
                    value={formPaymentMethod}
                    onChange={(e) => setFormPaymentMethod(e.target.value as PaymentMethod)}
                    className="w-full px-3 py-2 text-xs bg-surfaceSubtle-light dark:bg-surfaceSubtle-dark border border-border-light dark:border-border-dark rounded-lg text-primaryText-light dark:text-primaryText-dark focus:outline-none"
                  >
                    <option value="UPI">UPI</option>
                    <option value="NET_BANKING">Net Banking</option>
                    <option value="DEBIT_CARD">Debit Card</option>
                    <option value="CREDIT_CARD">Credit Card</option>
                    <option value="CASH">Cash</option>
                    <option value="NEFT_RTGS">NEFT / RTGS</option>
                    <option value="CHEQUE">Cheque</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-primaryText-light dark:text-primaryText-dark mb-1">
                    Ref / UTR
                  </label>
                  <input
                    type="text"
                    placeholder="UPI Ref / UTR"
                    value={formReferenceNumber}
                    onChange={(e) => setFormReferenceNumber(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-surfaceSubtle-light dark:bg-surfaceSubtle-dark border border-border-light dark:border-border-dark rounded-lg text-primaryText-light dark:text-primaryText-dark focus:outline-none font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-primaryText-light dark:text-primaryText-dark mb-1">
                    Date
                  </label>
                  <input
                    type="date"
                    value={formDate}
                    onChange={(e) => setFormDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-surfaceSubtle-light dark:bg-surfaceSubtle-dark border border-border-light dark:border-border-dark rounded-lg text-primaryText-light dark:text-primaryText-dark focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-primaryText-light dark:text-primaryText-dark mb-1">
                  Notes (Optional)
                </label>
                <input
                  type="text"
                  placeholder="Additional context or notes"
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-surfaceSubtle-light dark:bg-surfaceSubtle-dark border border-border-light dark:border-border-dark rounded-lg text-primaryText-light dark:text-primaryText-dark focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-border-light dark:border-border-dark">
                <button
                  type="button"
                  onClick={closeRecordModal}
                  className="px-4 py-2 text-xs font-medium text-secondaryText-light dark:text-secondaryText-dark hover:text-primaryText-light dark:hover:text-primaryText-dark"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createTxMutation.isPending}
                  className="px-4 py-2 text-xs font-semibold text-white bg-accent dark:bg-white dark:text-black rounded-lg hover:opacity-90 transition-opacity"
                >
                  {createTxMutation.isPending ? 'Posting...' : 'Record Transaction'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Internal Transfer Modal */}
      {isTransferModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-surface-light dark:bg-surface-dark border border-border-light dark:border-border-dark w-full max-w-md rounded-2xl shadow-floating p-6 relative">
            <button
              onClick={closeTransferModal}
              className="absolute top-5 right-5 text-secondaryText-light dark:text-secondaryText-dark hover:text-primaryText-light dark:hover:text-primaryText-dark"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-base font-bold text-primaryText-light dark:text-primaryText-dark mb-1">
              Internal Account Transfer
            </h3>
            <p className="text-xs text-secondaryText-light dark:text-secondaryText-dark mb-5">
              Transfers funds between your accounts (or ATM cash withdrawals). Total net worth is completely unchanged.
            </p>

            {formError && (
              <div className="p-3 mb-4 rounded-lg bg-red-50 dark:bg-red-950/40 text-negative text-xs border border-red-200 dark:border-red-900">
                {formError}
              </div>
            )}

            <form onSubmit={handleTransferSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-primaryText-light dark:text-primaryText-dark mb-1">
                  Source Account (Transfer Out)
                </label>
                <select
                  value={transferSourceId}
                  onChange={(e) => setTransferSourceId(e.target.value)}
                  required
                  className="w-full px-3 py-2 text-xs bg-surfaceSubtle-light dark:bg-surfaceSubtle-dark border border-border-light dark:border-border-dark rounded-lg text-primaryText-light dark:text-primaryText-dark focus:outline-none"
                >
                  {accounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.accountNickname} ({acc.bankName})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-primaryText-light dark:text-primaryText-dark mb-1">
                  Destination Account (Transfer In)
                </label>
                <select
                  value={transferDestId}
                  onChange={(e) => setTransferDestId(e.target.value)}
                  required
                  className="w-full px-3 py-2 text-xs bg-surfaceSubtle-light dark:bg-surfaceSubtle-dark border border-border-light dark:border-border-dark rounded-lg text-primaryText-light dark:text-primaryText-dark focus:outline-none"
                >
                  {accounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.accountNickname} ({acc.bankName})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-primaryText-light dark:text-primaryText-dark mb-1">
                    Transfer Amount (₹)
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="10000.00"
                    value={transferAmount}
                    onChange={(e) => setTransferAmount(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-surfaceSubtle-light dark:bg-surfaceSubtle-dark border border-border-light dark:border-border-dark rounded-lg text-primaryText-light dark:text-primaryText-dark focus:outline-none font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-primaryText-light dark:text-primaryText-dark mb-1">
                    Transfer Fee (₹)
                  </label>
                  <input
                    type="text"
                    placeholder="0.00"
                    value={transferFee}
                    onChange={(e) => setTransferFee(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-surfaceSubtle-light dark:bg-surfaceSubtle-dark border border-border-light dark:border-border-dark rounded-lg text-primaryText-light dark:text-primaryText-dark focus:outline-none font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-primaryText-light dark:text-primaryText-dark mb-1">
                    Transfer Date
                  </label>
                  <input
                    type="date"
                    value={transferDate}
                    onChange={(e) => setTransferDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-surfaceSubtle-light dark:bg-surfaceSubtle-dark border border-border-light dark:border-border-dark rounded-lg text-primaryText-light dark:text-primaryText-dark focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-primaryText-light dark:text-primaryText-dark mb-1">
                    Reference / UTR (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="IMPS/NEFT UTR"
                    value={transferRef}
                    onChange={(e) => setTransferRef(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-surfaceSubtle-light dark:bg-surfaceSubtle-dark border border-border-light dark:border-border-dark rounded-lg text-primaryText-light dark:text-primaryText-dark focus:outline-none font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-primaryText-light dark:text-primaryText-dark mb-1">
                  Notes (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. ATM withdrawal or monthly savings transfer"
                  value={transferNotes}
                  onChange={(e) => setTransferNotes(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-surfaceSubtle-light dark:bg-surfaceSubtle-dark border border-border-light dark:border-border-dark rounded-lg text-primaryText-light dark:text-primaryText-dark focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-border-light dark:border-border-dark">
                <button
                  type="button"
                  onClick={closeTransferModal}
                  className="px-4 py-2 text-xs font-medium text-secondaryText-light dark:text-secondaryText-dark hover:text-primaryText-light dark:hover:text-primaryText-dark"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createTransferMutation.isPending}
                  className="px-4 py-2 text-xs font-semibold text-white bg-accent dark:bg-white dark:text-black rounded-lg hover:opacity-90 transition-opacity"
                >
                  {createTransferMutation.isPending ? 'Executing...' : 'Execute Transfer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reversal Confirmation Dialog */}
      {reversalTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-surface-light dark:bg-surface-dark border border-border-light dark:border-border-dark w-full max-w-md rounded-2xl shadow-floating p-6 relative">
            <div className="flex items-center gap-3 text-negative mb-3">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h3 className="text-base font-bold text-primaryText-light dark:text-primaryText-dark">
                Reverse Financial Transaction
              </h3>
            </div>

            <p className="text-xs text-secondaryText-light dark:text-secondaryText-dark mb-4 leading-relaxed">
              Financial records are never silently deleted. Reversing this transaction will post an exact offsetting entry to preserve your financial audit history.
            </p>

            <div className="p-3 bg-surfaceSubtle-light dark:bg-surfaceSubtle-dark rounded-xl text-xs space-y-1 mb-4">
              <div className="flex justify-between">
                <span className="text-secondaryText-light dark:text-secondaryText-dark">Description:</span>
                <span className="font-semibold">{reversalTarget.description}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-secondaryText-light dark:text-secondaryText-dark">Account:</span>
                <span className="font-semibold">{reversalTarget.accountNickname}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-secondaryText-light dark:text-secondaryText-dark">Amount:</span>
                <span className="font-bold text-negative">{reversalTarget.amountFormatted}</span>
              </div>
            </div>

            <div className="mb-4">
              <label className="block text-xs font-medium text-primaryText-light dark:text-primaryText-dark mb-1">
                Mandatory Reversal Audit Reason
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Duplicate entry, merchant charge error, accidental entry"
                value={reversalReason}
                onChange={(e) => setReversalReason(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-surfaceSubtle-light dark:bg-surfaceSubtle-dark border border-border-light dark:border-border-dark rounded-lg text-primaryText-light dark:text-primaryText-dark focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setReversalTarget(null)}
                className="px-4 py-2 text-xs font-medium text-secondaryText-light dark:text-secondaryText-dark hover:text-primaryText-light dark:hover:text-primaryText-dark"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!reversalReason.trim() || reverseTxMutation.isPending}
                onClick={() => {
                  if (reversalTarget && reversalReason.trim()) {
                    reverseTxMutation.mutate({
                      id: reversalTarget.id,
                      reason: reversalReason.trim(),
                    });
                  }
                }}
                className="px-4 py-2 text-xs font-semibold text-white bg-negative rounded-lg hover:opacity-90 disabled:opacity-40 transition-opacity"
              >
                {reverseTxMutation.isPending ? 'Reversing...' : 'Confirm Reversal'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit / Name Transaction Modal */}
      {editingTx && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-surface-light dark:bg-surface-dark border border-border-light dark:border-border-dark w-full max-w-md rounded-2xl shadow-floating p-6 relative">
            <button
              onClick={() => setEditingTx(null)}
              className="absolute top-5 right-5 text-secondaryText-light dark:text-secondaryText-dark hover:text-primaryText-light dark:hover:text-primaryText-dark"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-base font-bold text-primaryText-light dark:text-primaryText-dark mb-1">
              Name &amp; Categorize Transaction
            </h3>
            <p className="text-xs text-secondaryText-light dark:text-secondaryText-dark mb-4">
              {editingTx.accountNickname} • {editingTx.amountFormatted}
            </p>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                updateTxMutation.mutate({
                  id: editingTx.id,
                  payload: {
                    ...(editingTx.type !== 'INTERNAL_TRANSFER' && editAccountId && editAccountId !== editingTx.accountId
                      ? { accountId: editAccountId }
                      : {}),
                    description: editDescription.trim(),
                    merchant: editMerchant.trim() || null,
                    categoryId: editCategoryId || null,
                    notes: editNotes.trim() || null,
                  },
                });
              }}
              className="space-y-4"
            >
              {editingTx.type !== 'INTERNAL_TRANSFER' && accounts.length > 0 && (
                <div>
                  <label className="block text-xs font-medium text-primaryText-light dark:text-primaryText-dark mb-1">
                    Bank Account
                  </label>
                  <select
                    value={editAccountId}
                    onChange={(e) => setEditAccountId(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-surfaceSubtle-light dark:bg-surfaceSubtle-dark border border-border-light dark:border-border-dark rounded-lg text-primaryText-light dark:text-primaryText-dark focus:outline-none"
                  >
                    {accounts.filter((a) => a.status === 'ACTIVE').map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        {acc.accountNickname} ({acc.bankName})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-primaryText-light dark:text-primaryText-dark mb-1">
                  Where You Spent / Purpose
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Evening Chai & Snacks, Metro Ticket"
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-surfaceSubtle-light dark:bg-surfaceSubtle-dark border border-border-light dark:border-border-dark rounded-lg text-primaryText-light dark:text-primaryText-dark focus:outline-none focus:ring-1 focus:ring-accent"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-primaryText-light dark:text-primaryText-dark mb-1">
                  Merchant / Person (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Swiggy, Ramesh Tea Stall"
                  value={editMerchant}
                  onChange={(e) => setEditMerchant(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-surfaceSubtle-light dark:bg-surfaceSubtle-dark border border-border-light dark:border-border-dark rounded-lg text-primaryText-light dark:text-primaryText-dark focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-primaryText-light dark:text-primaryText-dark mb-1">
                  Category
                </label>
                <select
                  value={editCategoryId}
                  onChange={(e) => setEditCategoryId(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-surfaceSubtle-light dark:bg-surfaceSubtle-dark border border-border-light dark:border-border-dark rounded-lg text-primaryText-light dark:text-primaryText-dark focus:outline-none"
                >
                  <option value="">Uncategorized</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.type})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-primaryText-light dark:text-primaryText-dark mb-1">
                  Notes (Optional)
                </label>
                <input
                  type="text"
                  placeholder="Extra context..."
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-surfaceSubtle-light dark:bg-surfaceSubtle-dark border border-border-light dark:border-border-dark rounded-lg text-primaryText-light dark:text-primaryText-dark focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-border-light dark:border-border-dark">
                <button
                  type="button"
                  disabled={deleteTxMutation.isPending}
                  onClick={() => {
                    if (window.confirm('Delete this transaction permanently and restore the bank balance?')) {
                      deleteTxMutation.mutate(editingTx.id);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-negative border border-red-200 dark:border-red-900 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/30"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  {deleteTxMutation.isPending ? 'Deleting...' : 'Delete'}
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingTx(null)}
                    className="px-4 py-2 text-xs font-medium text-secondaryText-light dark:text-secondaryText-dark"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={updateTxMutation.isPending}
                    className="px-4 py-2 text-xs font-semibold text-white bg-accent dark:bg-white dark:text-black rounded-lg hover:opacity-90"
                  >
                    {updateTxMutation.isPending ? 'Saving...' : 'Save'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
