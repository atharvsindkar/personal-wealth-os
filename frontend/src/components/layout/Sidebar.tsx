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
} from 'lucide-react';
import { BrandLogo } from '../common/BrandLogo';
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
    <aside className="w-64 bg-surface-light dark:bg-surface-dark border-r border-border-light dark:border-border-dark flex flex-col h-full select-none">
      {/* Brand Header */}
      <div className="h-16 flex items-center px-5 border-b border-border-light dark:border-border-dark gap-3">
        <BrandLogo className="w-9 h-9 shrink-0" />
        <div>
          <span className="font-display font-bold text-sm tracking-tight text-primaryText-light dark:text-primaryText-dark">
            Wealth OS
          </span>
          <span className="block text-[10px] text-secondaryText-light dark:text-secondaryText-dark font-medium tracking-wide">
            Private Vault
          </span>
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={onCloseMobile}
              className={({ isActive }) =>
                `flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium transition-all ${
                  isActive
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 font-semibold shadow-sm'
                    : 'text-secondaryText-light dark:text-secondaryText-dark hover:text-primaryText-light dark:hover:text-primaryText-dark hover:bg-gray-100/80 dark:hover:bg-slate-800/60'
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
