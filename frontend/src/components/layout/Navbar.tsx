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
    <header className="h-16 border-b-2 border-gray-900 dark:border-slate-200/70 bg-white/65 dark:bg-slate-900/75 backdrop-blur-xl sticky top-0 z-20 flex items-center justify-between px-6">
      <div className="flex items-center gap-4">
        <button
          onClick={onOpenMobileSidebar}
          className="md:hidden p-2 rounded-xl border-2 border-gray-900 dark:border-slate-200/80 bg-white/80 dark:bg-slate-800/80 shadow-[2px_2px_0px_0px_#111827] dark:shadow-[2px_2px_0px_0px_#A3E635] text-primaryText-light dark:text-primaryText-dark"
        >
          <Menu className="w-5 h-5" />
        </button>
        <h1 className="font-display text-lg font-bold tracking-tight text-primaryText-light dark:text-primaryText-dark">
          {pageTitle}
        </h1>
      </div>

      <div className="flex items-center gap-3">
        <div className="hidden sm:flex items-center gap-2 px-3 py-1 rounded-xl bg-white/80 dark:bg-slate-800/80 border-2 border-gray-900 dark:border-slate-200/70 shadow-[2px_2px_0px_0px_#111827] dark:shadow-[2px_2px_0px_0px_#38BDF8] text-[11px] font-mono font-bold text-primaryText-light dark:text-primaryText-dark">
          <span className="w-2 h-2 rounded-full bg-positive animate-pulse"></span>
          <span>{currentDate}</span>
        </div>

        <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-[#A3E635] text-gray-950 text-[11px] font-mono font-bold border-2 border-gray-900 shadow-[2px_2px_0px_0px_#111827]">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Encrypted Vault</span>
        </div>
      </div>
    </header>
  );
};
