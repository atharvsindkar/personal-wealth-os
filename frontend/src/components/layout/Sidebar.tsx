import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Landmark,
  ArrowLeftRight,
  FileSpreadsheet,
  TrendingUp,
  PieChart,
  Settings,
  LogOut,
  Moon,
  Sun,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface SidebarProps {
  onCloseMobile?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ onCloseMobile }) => {
  const { user, logout, isDarkMode, toggleDarkMode } = useAuth();

  interface NavItem {
    name: string;
    path: string;
    icon: any;
    badge?: string;
  }

  const navItems: NavItem[] = [
    { name: 'Dashboard', path: '/', icon: LayoutDashboard },
    { name: 'Bank Accounts', path: '/accounts', icon: Landmark },
    { name: 'Transactions', path: '/transactions', icon: ArrowLeftRight },
    { name: 'Statement Import', path: '/imports', icon: FileSpreadsheet },
    { name: 'Investments & Wealth', path: '/investments', icon: TrendingUp },
    { name: 'Reports & Analytics', path: '/analytics', icon: PieChart },
    { name: 'Settings', path: '/settings', icon: Settings },
  ];

  return (
    <aside className="w-64 bg-white/75 dark:bg-slate-900/80 backdrop-blur-xl border-r-2 border-gray-900 dark:border-slate-200/70 flex flex-col h-full select-none">
      {/* Brand Header */}
      <div className="h-16 flex items-center px-6 border-b-2 border-gray-900 dark:border-slate-200/70 gap-3">
        <div className="w-9 h-9 rounded-xl bg-[#A3E635] border-2 border-gray-900 flex items-center justify-center text-gray-950 shadow-[2px_2px_0px_0px_#111827]">
          <ShieldCheck className="w-5 h-5" />
        </div>
        <div>
          <span className="font-display font-bold text-sm tracking-wider uppercase text-primaryText-light dark:text-primaryText-dark">
            Wealth OS
          </span>
          <span className="block text-[10px] text-secondaryText-light dark:text-secondaryText-dark font-mono uppercase tracking-widest">
            Neo-Glass Vault
          </span>
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-4 py-6 space-y-2 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={onCloseMobile}
              className={({ isActive }) =>
                `flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold transition-all ${
                  isActive
                    ? 'bg-[#A3E635] text-gray-950 border-2 border-gray-900 shadow-[3px_3px_0px_0px_#111827] -translate-x-0.5 -translate-y-0.5'
                    : 'text-secondaryText-light dark:text-secondaryText-dark border-2 border-transparent hover:border-gray-900/30 dark:hover:border-slate-200/40 hover:bg-white/60 dark:hover:bg-slate-800/60 hover:text-primaryText-light dark:hover:text-primaryText-dark'
                }`
              }
            >
              <div className="flex items-center gap-3">
                <Icon className="w-4 h-4 opacity-80" />
                <span>{item.name}</span>
              </div>
              {item.badge && (
                <span className="text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 font-mono">
                  {item.badge}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Bottom Profile & Actions */}
      <div className="p-4 border-t border-border-light dark:border-border-dark space-y-3">
        {/* User Card */}
        <div className="flex items-center justify-between px-2 py-1">
          <div className="truncate">
            <p className="text-xs font-medium text-primaryText-light dark:text-primaryText-dark truncate">
              {user?.name || 'Administrator'}
            </p>
            <p className="text-[11px] text-secondaryText-light dark:text-secondaryText-dark truncate">
              {user?.email}
            </p>
          </div>
          <button
            onClick={toggleDarkMode}
            title={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className="p-1.5 rounded-md hover:bg-surfaceSubtle-light dark:hover:bg-surfaceSubtle-dark text-secondaryText-light dark:text-secondaryText-dark transition-colors"
          >
            {isDarkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>

        {/* Logout Button */}
        <button
          onClick={() => logout()}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-negative hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg transition-colors"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
};
