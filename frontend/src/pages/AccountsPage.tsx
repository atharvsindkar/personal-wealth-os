import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Landmark,
  Plus,
  Edit2,
  PowerOff,
  X,
  CreditCard,
  Wallet,
  Building2,
  CheckCircle2,
  Trash2,
} from 'lucide-react';
import { api } from '../api/client';
import { BankAccount, AccountType } from '../types';

export const AccountsPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<BankAccount | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<BankAccount | null>(null);

  // Form states
  const [bankName, setBankName] = useState('');
  const [accountNickname, setAccountNickname] = useState('');
  const [lastFourDigits, setLastFourDigits] = useState('');
  const [accountType, setAccountType] = useState<AccountType>('SAVINGS');
  const [openingBalance, setOpeningBalance] = useState('0');
  const [notes, setNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const { data: accounts = [], isLoading } = useQuery<BankAccount[]>({
    queryKey: ['bank-accounts'],
    queryFn: async () => {
      const res = await api.get('/accounts');
      return res.data.data;
    },
  });

  const createMutation = useMutation({
    mutationFn: async (payload: any) => {
      const res = await api.post('/accounts', payload);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bank-accounts'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-overview'] });
      closeModal();
    },
    onError: (err: any) => {
      setErrorMsg(err.response?.data?.error?.details || 'Failed to create account');
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, payload }: { id: string; payload: any }) => {
      const res = await api.patch(`/accounts/${id}`, payload);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bank-accounts'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-overview'] });
      closeModal();
    },
    onError: (err: any) => {
      setErrorMsg(err.response?.data?.error?.details || 'Failed to update account');
    },
  });

  const deactivateMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await api.post(`/accounts/${id}/deactivate`);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bank-accounts'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-overview'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await api.delete(`/accounts/${id}`);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bank-accounts'] });
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-overview'] });
      setDeleteTarget(null);
    },
    onError: (err: any) => {
      alert(err.response?.data?.error?.details || 'Failed to delete account');
    },
  });

  const openAddModal = () => {
    setEditingAccount(null);
    setBankName('');
    setAccountNickname('');
    setLastFourDigits('');
    setAccountType('SAVINGS');
    setOpeningBalance('0');
    setNotes('');
    setErrorMsg('');
    setIsAddModalOpen(true);
  };

  const openEditModal = (acc: BankAccount) => {
    setEditingAccount(acc);
    setBankName(acc.bankName);
    setAccountNickname(acc.accountNickname);
    setLastFourDigits(acc.lastFourDigits || '');
    setAccountType(acc.accountType);
    setNotes(acc.notes || '');
    setErrorMsg('');
    setIsAddModalOpen(true);
  };

  const closeModal = () => {
    setIsAddModalOpen(false);
    setEditingAccount(null);
    setErrorMsg('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (editingAccount) {
      updateMutation.mutate({
        id: editingAccount.id,
        payload: {
          bankName,
          accountNickname,
          lastFourDigits: lastFourDigits || null,
          accountType,
          notes,
        },
      });
    } else {
      createMutation.mutate({
        bankName,
        accountNickname,
        lastFourDigits: lastFourDigits || null,
        accountType,
        openingBalance: openingBalance || '0',
        notes,
      });
    }
  };

  const getAccountIcon = (type: AccountType) => {
    switch (type) {
      case 'CREDIT_CARD':
        return CreditCard;
      case 'CASH':
        return Wallet;
      default:
        return Building2;
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Page Title & Add Button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs uppercase font-mono tracking-wider text-secondaryText-light dark:text-secondaryText-dark">
            Banking Architecture
          </span>
          <h2 className="text-2xl font-bold tracking-tight text-primaryText-light dark:text-primaryText-dark">
            Bank & Cash Accounts
          </h2>
          <p className="text-xs text-secondaryText-light dark:text-secondaryText-dark mt-1">
            Manage checking, savings, salary, credit cards, and physical cash accounts with double-entry ledger balance tracking.
          </p>
        </div>

        <button
          onClick={openAddModal}
          className="flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-accent dark:bg-white dark:text-black hover:opacity-90 rounded-lg shadow-subtle transition-all self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add Account</span>
        </button>
      </div>

      {/* Account Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 animate-pulse">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-44 bg-surfaceSubtle-light dark:bg-surfaceSubtle-dark rounded-xl" />
          ))}
        </div>
      ) : accounts.length === 0 ? (
        <div className="p-12 text-center bg-surface-light dark:bg-surface-dark border border-border-light dark:border-border-dark rounded-2xl">
          <Landmark className="w-10 h-10 mx-auto text-secondaryText-light dark:text-secondaryText-dark opacity-60 mb-3" />
          <h3 className="text-sm font-semibold text-primaryText-light dark:text-primaryText-dark">
            No accounts connected
          </h3>
          <p className="text-xs text-secondaryText-light dark:text-secondaryText-dark mt-1 max-w-sm mx-auto">
            Add your primary bank accounts, credit cards, or cash wallets to track balances and reconcile statements.
          </p>
          <button
            onClick={openAddModal}
            className="mt-4 px-4 py-2 text-xs font-medium text-white bg-accent dark:bg-white dark:text-black rounded-lg"
          >
            Create Your First Account
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {accounts.map((acc) => {
            const Icon = getAccountIcon(acc.accountType);
            const isClosed = acc.status === 'CLOSED';
            const isInactive = acc.status === 'INACTIVE';

            return (
              <div
                key={acc.id}
                className={`p-6 bg-surface-light dark:bg-surface-dark border rounded-2xl shadow-subtle flex flex-col justify-between transition-all ${
                  isClosed
                    ? 'opacity-60 border-dashed border-gray-300 dark:border-gray-700'
                    : 'border-border-light dark:border-border-dark hover:border-gray-400 dark:hover:border-gray-600'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between mb-4">
                    <div className="w-9 h-9 rounded-xl bg-surfaceSubtle-light dark:bg-surfaceSubtle-dark flex items-center justify-center text-primaryText-light dark:text-primaryText-dark">
                      <Icon className="w-5 h-5 opacity-80" />
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-surfaceSubtle-light dark:bg-surfaceSubtle-dark text-secondaryText-light dark:text-secondaryText-dark">
                        {acc.accountType}
                      </span>
                      {acc.status !== 'ACTIVE' && (
                        <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400">
                          {acc.status}
                        </span>
                      )}
                    </div>
                  </div>

                  <h3 className="text-base font-bold text-primaryText-light dark:text-primaryText-dark tracking-tight">
                    {acc.accountNickname}
                  </h3>
                  <p className="text-xs text-secondaryText-light dark:text-secondaryText-dark mt-0.5">
                    {acc.bankName} {acc.lastFourDigits ? `•• ${acc.lastFourDigits}` : ''}
                  </p>

                  {acc.notes && (
                    <p className="text-[11px] text-secondaryText-light dark:text-secondaryText-dark italic mt-2 line-clamp-1">
                      "{acc.notes}"
                    </p>
                  )}
                </div>

                <div className="mt-6 pt-4 border-t border-border-light dark:border-border-dark">
                  <div className="flex items-baseline justify-between">
                    <span className="text-[11px] text-secondaryText-light dark:text-secondaryText-dark font-medium">
                      Current Balance
                    </span>
                    <span className="text-lg font-bold text-primaryText-light dark:text-primaryText-dark font-sans">
                      {acc.currentBalanceFormatted}
                    </span>
                  </div>

                  <div className="flex items-center justify-between mt-1 text-[10px] text-secondaryText-light dark:text-secondaryText-dark">
                    <span>Opening: {acc.openingBalanceFormatted}</span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => openEditModal(acc)}
                        className="hover:text-primaryText-light dark:hover:text-primaryText-dark transition-colors p-1"
                        title="Edit details"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      {acc.status === 'ACTIVE' && (
                        <button
                          onClick={() => deactivateMutation.mutate(acc.id)}
                          className="hover:text-amber-600 transition-colors p-1"
                          title="Deactivate account"
                        >
                          <PowerOff className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        onClick={() => setDeleteTarget(acc)}
                        className="hover:text-negative transition-colors p-1"
                        title="Delete account permanently"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Account Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-surface-light dark:bg-surface-dark border border-border-light dark:border-border-dark w-full max-w-md rounded-2xl shadow-floating p-6 relative">
            <button
              onClick={closeModal}
              className="absolute top-5 right-5 text-secondaryText-light dark:text-secondaryText-dark hover:text-primaryText-light dark:hover:text-primaryText-dark"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-base font-bold text-primaryText-light dark:text-primaryText-dark mb-1">
              {editingAccount ? 'Edit Account' : 'Add Bank Account'}
            </h3>
            <p className="text-xs text-secondaryText-light dark:text-secondaryText-dark mb-5">
              Enter your account details. Full account numbers or banking credentials are never requested.
            </p>

            {errorMsg && (
              <div className="p-3 mb-4 rounded-lg bg-red-50 dark:bg-red-950/40 text-negative text-xs border border-red-200 dark:border-red-900">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-primaryText-light dark:text-primaryText-dark mb-1">
                  Bank / Institution Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. HDFC Bank, SBI, ICICI"
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-surfaceSubtle-light dark:bg-surfaceSubtle-dark border border-border-light dark:border-border-dark rounded-lg text-primaryText-light dark:text-primaryText-dark focus:outline-none focus:ring-1 focus:ring-accent"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-primaryText-light dark:text-primaryText-dark mb-1">
                  Account Nickname
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Primary Salary, Emergency Fund"
                  value={accountNickname}
                  onChange={(e) => setAccountNickname(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-surfaceSubtle-light dark:bg-surfaceSubtle-dark border border-border-light dark:border-border-dark rounded-lg text-primaryText-light dark:text-primaryText-dark focus:outline-none focus:ring-1 focus:ring-accent"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-primaryText-light dark:text-primaryText-dark mb-1">
                    Account Type
                  </label>
                  <select
                    value={accountType}
                    onChange={(e) => setAccountType(e.target.value as AccountType)}
                    className="w-full px-3 py-2 text-xs bg-surfaceSubtle-light dark:bg-surfaceSubtle-dark border border-border-light dark:border-border-dark rounded-lg text-primaryText-light dark:text-primaryText-dark focus:outline-none focus:ring-1 focus:ring-accent"
                  >
                    <option value="SAVINGS">Savings</option>
                    <option value="SALARY">Salary</option>
                    <option value="CURRENT">Current</option>
                    <option value="CASH">Cash</option>
                    <option value="CREDIT_CARD">Credit Card</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-primaryText-light dark:text-primaryText-dark mb-1">
                    Last 4 Digits (Optional)
                  </label>
                  <input
                    type="text"
                    maxLength={4}
                    placeholder="4421"
                    value={lastFourDigits}
                    onChange={(e) => setLastFourDigits(e.target.value.replace(/\D/g, ''))}
                    className="w-full px-3 py-2 text-xs bg-surfaceSubtle-light dark:bg-surfaceSubtle-dark border border-border-light dark:border-border-dark rounded-lg text-primaryText-light dark:text-primaryText-dark focus:outline-none focus:ring-1 focus:ring-accent font-mono"
                  />
                </div>
              </div>

              {!editingAccount && (
                <div>
                  <label className="block text-xs font-medium text-primaryText-light dark:text-primaryText-dark mb-1">
                    Opening Balance (₹)
                  </label>
                  <input
                    type="text"
                    placeholder="0.00"
                    value={openingBalance}
                    onChange={(e) => setOpeningBalance(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-surfaceSubtle-light dark:bg-surfaceSubtle-dark border border-border-light dark:border-border-dark rounded-lg text-primaryText-light dark:text-primaryText-dark focus:outline-none focus:ring-1 focus:ring-accent font-mono"
                  />
                  <span className="block text-[10px] text-secondaryText-light dark:text-secondaryText-dark mt-1">
                    Baseline balance before tracking transactions.
                  </span>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-primaryText-light dark:text-primaryText-dark mb-1">
                  Notes (Optional)
                </label>
                <textarea
                  rows={2}
                  placeholder="e.g. Zero-balance digital account"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-surfaceSubtle-light dark:bg-surfaceSubtle-dark border border-border-light dark:border-border-dark rounded-lg text-primaryText-light dark:text-primaryText-dark focus:outline-none focus:ring-1 focus:ring-accent resize-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-border-light dark:border-border-dark">
                <button
                  type="button"
                  onClick={closeModal}
                  className="px-4 py-2 text-xs font-medium text-secondaryText-light dark:text-secondaryText-dark hover:text-primaryText-light dark:hover:text-primaryText-dark"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createMutation.isPending || updateMutation.isPending}
                  className="px-4 py-2 text-xs font-medium text-white bg-accent dark:bg-white dark:text-black rounded-lg hover:opacity-90 transition-opacity"
                >
                  {createMutation.isPending || updateMutation.isPending
                    ? 'Saving...'
                    : editingAccount
                    ? 'Save Changes'
                    : 'Create Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Account Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-surface-light dark:bg-surface-dark border border-border-light dark:border-border-dark w-full max-w-sm rounded-2xl shadow-floating p-6 relative">
            <h3 className="text-base font-bold text-negative mb-1">
              Delete "{deleteTarget.accountNickname}"?
            </h3>
            <p className="text-xs text-secondaryText-light dark:text-secondaryText-dark mb-4">
              This will permanently remove <strong>{deleteTarget.bankName}</strong> and all transactions &amp; ledger history associated with it. This action cannot be undone.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 text-xs font-medium text-secondaryText-light dark:text-secondaryText-dark"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleteMutation.isPending}
                onClick={() => deleteMutation.mutate(deleteTarget.id)}
                className="px-4 py-2 text-xs font-semibold text-white bg-negative rounded-lg hover:opacity-90"
              >
                {deleteMutation.isPending ? 'Deleting...' : 'Delete Permanently'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
