import React from 'react';
import { PieChart, Clock } from 'lucide-react';

export const AnalyticsPage: React.FC = () => {
  return (
    <div className="space-y-6 max-w-4xl pb-12">
      <div>
        <span className="text-xs uppercase font-mono tracking-wider text-secondaryText-light dark:text-secondaryText-dark">
          Intelligence & Reporting
        </span>
        <h2 className="text-2xl font-bold tracking-tight text-primaryText-light dark:text-primaryText-dark">
          Reports & Financial Analytics
        </h2>
        <p className="text-xs text-secondaryText-light dark:text-secondaryText-dark mt-1">
          Historical net worth curve, cash flow trends, category distribution, and spreadsheet exports.
        </p>
      </div>

      <div className="p-8 bg-surface-light dark:bg-surface-dark border border-border-light dark:border-border-dark rounded-2xl shadow-subtle text-center">
        <div className="w-12 h-12 rounded-2xl bg-surfaceSubtle-light dark:bg-surfaceSubtle-dark mx-auto flex items-center justify-center text-primaryText-light dark:text-primaryText-dark mb-4">
          <PieChart className="w-6 h-6 opacity-70" />
        </div>
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 text-xs font-mono font-medium mb-3">
          <Clock className="w-3.5 h-3.5" />
          <span>Scheduled for Phase 6</span>
        </div>
        <h3 className="text-base font-bold text-primaryText-light dark:text-primaryText-dark">
          Phase 6: Advanced Analytics & Financial Reports
        </h3>
        <p className="text-xs text-secondaryText-light dark:text-secondaryText-dark max-w-md mx-auto mt-2 leading-relaxed">
          Provides weekly, monthly, and yearly cash flow distributions, investment performance benchmarks, and CSV/Excel data export capabilities.
        </p>
      </div>
    </div>
  );
};
