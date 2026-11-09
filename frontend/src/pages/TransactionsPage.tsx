import React from 'react';
import { ArrowLeftRight, Clock } from 'lucide-react';

export const TransactionsPage: React.FC = () => {
  return (
    <div className="space-y-6 max-w-4xl pb-12">
      <div>
        <span className="text-xs uppercase font-mono tracking-wider text-secondaryText-light dark:text-secondaryText-dark">
          Double-Entry Accounting
        </span>
        <h2 className="text-2xl font-bold tracking-tight text-primaryText-light dark:text-primaryText-dark">
          Financial Transactions
        </h2>
        <p className="text-xs text-secondaryText-light dark:text-secondaryText-dark mt-1">
          Full double-entry transaction management, manual entries, reversals, categorization, and reconciliation.
        </p>
      </div>

      <div className="p-8 bg-surface-light dark:bg-surface-dark border border-border-light dark:border-border-dark rounded-2xl shadow-subtle text-center">
        <div className="w-12 h-12 rounded-2xl bg-surfaceSubtle-light dark:bg-surfaceSubtle-dark mx-auto flex items-center justify-center text-primaryText-light dark:text-primaryText-dark mb-4">
          <ArrowLeftRight className="w-6 h-6 opacity-70" />
        </div>
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 text-xs font-mono font-medium mb-3">
          <Clock className="w-3.5 h-3.5" />
          <span>Scheduled for Phase 2</span>
        </div>
        <h3 className="text-base font-bold text-primaryText-light dark:text-primaryText-dark">
          Phase 2: Financial Transaction Engine
        </h3>
        <p className="text-xs text-secondaryText-light dark:text-secondaryText-dark max-w-md mx-auto mt-2 leading-relaxed">
          Phase 1 (Foundation & Bank Accounts) is complete. Once Phase 1 is verified and approved, Phase 2 will implement full transaction recording, multi-category auto-tagging, internal account transfers, and audit reversals.
        </p>
      </div>
    </div>
  );
};
