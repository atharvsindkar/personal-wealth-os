import React, { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../context/AuthContext';
import { api } from '../api/client';
import { Shield, KeyRound, CheckCircle2, AlertCircle, Database, Smartphone, RotateCcw } from 'lucide-react';

export const SettingsPage: React.FC = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [resetLoading, setResetLoading] = useState<string | null>(null);
  const [resetResultMsg, setResetResultMsg] = useState<string | null>(null);

  const handleFreshStart = async (includeAccounts: boolean) => {
    const promptMsg = includeAccounts
      ? 'FULL FRESH START: This will delete ALL bank accounts, transactions, ledger entries, and statement imports permanently. Continue?'
      : 'RESET HISTORY: This will delete all transactions, transfers, and imports while keeping your bank accounts and opening balances. Continue?';

    if (!window.confirm(promptMsg)) return;

    try {
      setResetLoading(includeAccounts ? 'full' : 'tx');
      setResetResultMsg(null);
      const res = await api.post('/accounts/fresh-start', { includeAccounts });
      queryClient.invalidateQueries();
      setResetResultMsg(res.data.message || 'Reset completed cleanly.');
    } catch (err: any) {
      setResetResultMsg(err.response?.data?.error?.details || 'Reset failed');
    } finally {
      setResetLoading(null);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);

    if (newPassword.length < 8) {
      setStatusMsg({ type: 'error', text: 'New password must be at least 8 characters long.' });
      return;
    }

    if (newPassword !== confirmPassword) {
      setStatusMsg({ type: 'error', text: 'New passwords do not match.' });
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await api.post('/auth/change-password', {
        currentPassword,
        newPassword,
      });

      setStatusMsg({
        type: 'success',
        text: res.data.message || 'Password successfully updated.',
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      setStatusMsg({
        type: 'error',
        text: err.response?.data?.error?.details || 'Failed to update password.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-8 max-w-4xl pb-12">
      <div>
        <span className="text-xs uppercase font-mono tracking-wider text-secondaryText-light dark:text-secondaryText-dark">
          Administration
        </span>
        <h2 className="text-2xl font-bold tracking-tight text-primaryText-light dark:text-primaryText-dark">
          Security & Settings
        </h2>
        <p className="text-xs text-secondaryText-light dark:text-secondaryText-dark mt-1">
          Configure security credentials, audit authentication events, and review database storage.
        </p>
      </div>

      {/* Account Info */}
      <div className="p-6 bg-surface-light dark:bg-surface-dark border border-border-light dark:border-border-dark rounded-2xl shadow-subtle">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 flex items-center justify-center">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-primaryText-light dark:text-primaryText-dark">
              Authenticated Master User
            </h3>
            <p className="text-xs text-secondaryText-light dark:text-secondaryText-dark">
              Single-user private encryption boundary
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs pt-4 border-t border-border-light dark:border-border-dark">
          <div>
            <span className="text-secondaryText-light dark:text-secondaryText-dark block mb-1">
              Administrator Name
            </span>
            <span className="font-semibold text-primaryText-light dark:text-primaryText-dark">
              {user?.name}
            </span>
          </div>
          <div>
            <span className="text-secondaryText-light dark:text-secondaryText-dark block mb-1">
              Registered Email
            </span>
            <span className="font-semibold text-primaryText-light dark:text-primaryText-dark">
              {user?.email}
            </span>
          </div>
        </div>
      </div>

      {/* Password Management */}
      <div className="p-6 bg-surface-light dark:bg-surface-dark border border-border-light dark:border-border-dark rounded-2xl shadow-subtle">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 flex items-center justify-center">
            <KeyRound className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-primaryText-light dark:text-primaryText-dark">
              Change Master Password
            </h3>
            <p className="text-xs text-secondaryText-light dark:text-secondaryText-dark">
              Re-hashes your credentials with Argon2id and invalidates all existing sessions.
            </p>
          </div>
        </div>

        {statusMsg && (
          <div
            className={`p-3 rounded-lg text-xs mb-4 flex items-center gap-2 ${
              statusMsg.type === 'success'
                ? 'bg-emerald-50 dark:bg-emerald-950/40 text-positive border border-emerald-200 dark:border-emerald-900'
                : 'bg-red-50 dark:bg-red-950/40 text-negative border border-red-200 dark:border-red-900'
            }`}
          >
            {statusMsg.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{statusMsg.text}</span>
          </div>
        )}

        <form onSubmit={handlePasswordChange} className="space-y-4 max-w-md pt-2">
          <div>
            <label className="block text-xs font-medium text-primaryText-light dark:text-primaryText-dark mb-1">
              Current Password
            </label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-surfaceSubtle-light dark:bg-surfaceSubtle-dark border border-border-light dark:border-border-dark rounded-lg text-primaryText-light dark:text-primaryText-dark focus:outline-none focus:ring-1 focus:ring-accent font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-primaryText-light dark:text-primaryText-dark mb-1">
              New Password (min 8 chars)
            </label>
            <input
              type="password"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-surfaceSubtle-light dark:bg-surfaceSubtle-dark border border-border-light dark:border-border-dark rounded-lg text-primaryText-light dark:text-primaryText-dark focus:outline-none focus:ring-1 focus:ring-accent font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-primaryText-light dark:text-primaryText-dark mb-1">
              Confirm New Password
            </label>
            <input
              type="password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-surfaceSubtle-light dark:bg-surfaceSubtle-dark border border-border-light dark:border-border-dark rounded-lg text-primaryText-light dark:text-primaryText-dark focus:outline-none focus:ring-1 focus:ring-accent font-mono"
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="px-4 py-2 text-xs font-semibold text-white bg-accent dark:bg-white dark:text-black rounded-lg hover:opacity-90 transition-opacity"
          >
            {isSubmitting ? 'Updating Password...' : 'Update Password'}
          </button>
        </form>
      </div>

      {/* System Architecture Specifications */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="p-5 bg-surface-light dark:bg-surface-dark border border-border-light dark:border-border-dark rounded-xl shadow-subtle flex items-start gap-3">
          <Database className="w-5 h-5 text-secondaryText-light dark:text-secondaryText-dark mt-0.5" />
          <div>
            <h4 className="text-xs font-semibold text-primaryText-light dark:text-primaryText-dark">
              PostgreSQL on Neon Free Tier
            </h4>
            <p className="text-[11px] text-secondaryText-light dark:text-secondaryText-dark mt-1">
              Zero-drift integer paise storage. 21 normalized double-entry tables configured.
            </p>
          </div>
        </div>

        <div className="p-5 bg-surface-light dark:bg-surface-dark border border-border-light dark:border-border-dark rounded-xl shadow-subtle flex items-start gap-3">
          <Smartphone className="w-5 h-5 text-secondaryText-light dark:text-secondaryText-dark mt-0.5" />
          <div>
            <h4 className="text-xs font-semibold text-primaryText-light dark:text-primaryText-dark">
              Android Transaction Collector
            </h4>
            <p className="text-[11px] text-secondaryText-light dark:text-secondaryText-dark mt-1">
              Embedded dashboard + real-time SMS &amp; UPI sync engine.
            </p>
          </div>
        </div>
      </div>

      {/* Fresh Start / Reset Controls */}
      <div className="p-6 bg-surface-light dark:bg-surface-dark border border-red-200 dark:border-red-900/60 rounded-2xl shadow-subtle space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-red-50 dark:bg-red-950/40 text-negative flex items-center justify-center">
            <RotateCcw className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-primaryText-light dark:text-primaryText-dark">
              Fresh Start &amp; Data Reset
            </h3>
            <p className="text-xs text-secondaryText-light dark:text-secondaryText-dark">
              Wipe past transactions or reset all bank accounts to start tracking cleanly from today.
            </p>
          </div>
        </div>

        {resetResultMsg && (
          <div className="p-3 rounded-lg text-xs bg-emerald-50 dark:bg-emerald-950/40 text-positive border border-emerald-200 dark:border-emerald-900">
            {resetResultMsg}
          </div>
        )}

        <div className="flex flex-wrap gap-3 pt-1">
          <button
            type="button"
            disabled={!!resetLoading}
            onClick={() => handleFreshStart(false)}
            className="px-4 py-2 text-xs font-semibold border border-border-light dark:border-border-dark rounded-lg hover:bg-surfaceSubtle-light dark:hover:bg-surfaceSubtle-dark transition-colors"
          >
            {resetLoading === 'tx' ? 'Clearing...' : 'Clear Transaction History Only'}
          </button>

          <button
            type="button"
            disabled={!!resetLoading}
            onClick={() => handleFreshStart(true)}
            className="px-4 py-2 text-xs font-semibold text-white bg-negative rounded-lg hover:opacity-90 transition-opacity"
          >
            {resetLoading === 'full' ? 'Resetting...' : 'Full Fresh Start (Delete All Accounts & History)'}
          </button>
        </div>
      </div>
    </div>
  );
};
