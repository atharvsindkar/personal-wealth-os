import React from 'react';
import { Menu, ShieldCheck } from 'lucide-react';

interface NavbarProps {
  onOpenMobileSidebar: () => void;
  pageTitle: string;
}

export const Navbar: React.FC<NavbarProps> = ({ onOpenMobileSidebar, pageTitle }) => {
  const currentDate = new Date().toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  return (
    <header className="h-16 border-b border-border-light dark:border-border-dark bg-surface-light/85 dark:bg-surface-dark/85 backdrop-blur-md sticky top-0 z-20 flex items-center justify-between px-6">
      <div className="flex items-center gap-4">
        <button
          onClick={onOpenMobileSidebar}
          className="md:hidden p-2 rounded-xl border border-border-light dark:border-border-dark bg-surfaceSubtle-light dark:bg-surfaceSubtle-dark text-primaryText-light dark:text-primaryText-dark"
        >
          <Menu className="w-5 h-5" />
        </button>
        <h1 className="font-display text-base font-bold tracking-tight text-primaryText-light dark:text-primaryText-dark">
          {pageTitle}
        </h1>
      </div>

      <div className="flex items-center gap-3">
        <div className="hidden sm:flex items-center gap-2 px-3 py-1 rounded-full bg-surfaceSubtle-light dark:bg-surfaceSubtle-dark border border-border-light dark:border-border-dark text-[11px] font-mono font-medium text-secondaryText-light dark:text-secondaryText-dark">
          <span className="w-1.5 h-1.5 rounded-full bg-positive animate-pulse"></span>
          <span>{currentDate}</span>
        </div>

        <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 text-[11px] font-semibold border border-emerald-200/70 dark:border-emerald-800/40">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Encrypted Vault</span>
        </div>
      </div>
    </header>
  );
};
