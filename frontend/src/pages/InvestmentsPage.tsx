import React from 'react';
import { TrendingUp, Clock } from 'lucide-react';

export const InvestmentsPage: React.FC = () => {
  return (
    <div className="space-y-6 max-w-4xl pb-12">
      <div>
        <span className="text-xs uppercase font-mono tracking-wider text-secondaryText-light dark:text-secondaryText-dark">
          Asset Management
        </span>
        <h2 className="text-2xl font-bold tracking-tight text-primaryText-light dark:text-primaryText-dark">
          Investments & Gold Portfolio
        </h2>
        <p className="text-xs text-secondaryText-light dark:text-secondaryText-dark mt-1">
          Indian stocks, mutual funds, physical gold, fixed deposits, and other high-value assets.
        </p>
      </div>

      <div className="p-8 bg-surface-light dark:bg-surface-dark border border-border-light dark:border-border-dark rounded-2xl shadow-subtle text-center">
        <div className="w-12 h-12 rounded-2xl bg-surfaceSubtle-light dark:bg-surfaceSubtle-dark mx-auto flex items-center justify-center text-primaryText-light dark:text-primaryText-dark mb-4">
          <TrendingUp className="w-6 h-6 opacity-70" />
        </div>
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 text-xs font-mono font-medium mb-3">
          <Clock className="w-3.5 h-3.5" />
          <span>Scheduled for Phase 5</span>
        </div>
        <h3 className="text-base font-bold text-primaryText-light dark:text-primaryText-dark">
          Phase 5: Wealth & Portfolio Management
        </h3>
        <p className="text-xs text-secondaryText-light dark:text-secondaryText-dark max-w-md mx-auto mt-2 leading-relaxed">
          Supports physical gold tracking (grams, purity, making charges), fixed deposits with maturity schedules, and stock/mutual fund portfolios with manual valuation snapshots.
        </p>
      </div>
    </div>
  );
};
