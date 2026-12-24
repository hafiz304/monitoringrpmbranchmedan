import React, { useState } from 'react';
import { useDashboard } from '../context/DashboardContext';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { exportDashboardPDF, exportCleanedExcel } from '../utils/exportUtils';
import { ActiveTab } from '../types';
import {
  Menu,
  Search,
  FileSpreadsheet,
  FileText,
  LogOut,
  Calendar,
  Store,
  Clock,
  ChevronDown,
  ChevronRight,
  Sun,
  Moon
} from 'lucide-react';

const TAB_LABELS: Record<ActiveTab, { title: string; group: string }> = {
  overview: { title: 'Dashboard', group: 'Menu' },
  brand: { title: 'Brand Performance', group: 'Menu' },
  store: { title: 'Store Performance', group: 'Menu' },
  timefactor: { title: 'Time Factor Monitoring', group: 'Menu' },
  acam: { title: 'AC - AM Performance', group: 'Menu' },
  stock: { title: 'Stock Health', group: 'Menu' },
  sales: { title: 'Sales Growth', group: 'Menu' },
  product: { title: 'Products (PLU)', group: 'Menu' },
  insights: { title: 'Actionable Insights', group: 'Menu' },
  datamgmt: { title: 'Data Management', group: 'General' },
};

export const TopNav: React.FC = () => {
  const { data, filters, setFilters, setIsMobileMenuOpen, activeTab, setActiveTab } = useDashboard();
  const { user, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  const cleanPeriod = data.meta.period.replace('MONITORING RPM PERIODE ', '').trim();
  const currentTabInfo = TAB_LABELS[activeTab] || { title: 'Dashboard', group: 'Menu' };

  return (
    <header className="px-3.5 sm:px-6 pt-3 sm:pt-4 pb-2 flex flex-col gap-2.5 select-none relative">
      {/* Top White Rounded Bar (matching reference top bar) */}
      <div className="bg-white dark:bg-slate-800/90 rounded-2xl border border-slate-200/70 dark:border-slate-700/80 px-3 sm:px-4 py-2.5 shadow-2xs flex items-center justify-between gap-2 sm:gap-3 transition-colors duration-200">
        {/* Left: Mobile Hamburger + Search Pill */}
        <div className="flex items-center gap-2.5 flex-1 min-w-0">
          <button
            onClick={() => setIsMobileMenuOpen(true)}
            className="md:hidden p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 shrink-0 cursor-pointer"
            aria-label="Buka Menu"
          >
            <Menu className="w-5 h-5 text-slate-700 dark:text-slate-200" />
          </button>

          <img
            src="/alfamidi-logo.png"
            alt="Alfamidi"
            className="h-7 w-7 object-contain md:hidden shrink-0"
          />

          {/* Search Pill */}
          <div className="relative hidden sm:block w-full max-w-xs">
            <Search className="w-3.5 h-3.5 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={filters.storeQuery}
              onChange={(e) => setFilters((prev) => ({ ...prev, storeQuery: e.target.value }))}
              placeholder="Cari toko, kode, atau PLU..."
              className="w-full pl-9 pr-3.5 py-2 text-xs rounded-full border border-slate-200/80 dark:border-slate-700 bg-[#F7F8FA] dark:bg-slate-900/80 focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-[#D71920]/20 focus:border-[#D71920] transition-all text-slate-700 dark:text-slate-200 placeholder:text-slate-400"
            />
          </div>
        </div>

        {/* Right: Dark Mode Switch + User Profile */}
        <div className="flex items-center gap-2.5 shrink-0">
          {/* Light / Dark Mode Switch */}
          <button
            type="button"
            role="switch"
            aria-checked={isDark}
            onClick={toggleTheme}
            title={isDark ? 'Pindah ke Light Mode' : 'Pindah ke Dark Mode'}
            aria-label={isDark ? 'Pindah ke Light Mode' : 'Pindah ke Dark Mode'}
            className={`relative inline-flex items-center h-8 w-[62px] rounded-full p-1 transition-colors duration-200 cursor-pointer border shrink-0 ${
              isDark
                ? 'bg-slate-900 border-slate-700'
                : 'bg-slate-100 border-slate-200/90 hover:bg-slate-200/70'
            }`}
          >
            <span className="sr-only">Toggle Dark Mode</span>
            <Sun
              className={`w-3.5 h-3.5 ml-1 transition-opacity duration-200 ${
                isDark ? 'text-slate-500 opacity-50' : 'text-amber-500 opacity-0'
              }`}
            />
            <Moon
              className={`w-3.5 h-3.5 ml-auto mr-1 transition-opacity duration-200 ${
                isDark ? 'text-blue-400 opacity-0' : 'text-slate-400 opacity-70'
              }`}
            />
            <span
              className={`absolute top-1 left-1 w-6 h-6 rounded-full shadow-xs flex items-center justify-center transition-transform duration-200 ${
                isDark
                  ? 'translate-x-[30px] bg-slate-800 text-amber-300 border border-slate-600'
                  : 'translate-x-0 bg-white text-amber-500 border border-slate-200/60'
              }`}
            >
              {isDark ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
            </span>
          </button>

          {/* User Profile Card */}
          <div className="relative">
            <button
              onClick={() => setShowProfileMenu(!showProfileMenu)}
              className="flex items-center gap-2.5 p-1 sm:pr-2.5 rounded-full hover:bg-slate-50 dark:hover:bg-slate-700/60 transition-colors border border-transparent hover:border-slate-200 dark:hover:border-slate-700 cursor-pointer"
            >
              <div className="relative">
                <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-[#D71920] to-[#005BAA] p-0.5">
                  <div className="w-full h-full rounded-full bg-white dark:bg-slate-900 flex items-center justify-center font-bold text-[11px] text-slate-800 dark:text-slate-100">
                    {user?.avatar || (user?.name ? user.name.slice(0, 2).toUpperCase() : 'U')}
                  </div>
                </div>
                <span className="w-2 h-2 rounded-full bg-emerald-500 absolute bottom-0 right-0 ring-2 ring-white dark:ring-slate-800" />
              </div>

              <div className="hidden md:block text-left text-xs max-w-[130px]">
                <p className="font-bold text-slate-900 dark:text-slate-100 leading-tight truncate">{user?.name || 'User'}</p>
                <p className="text-[10px] text-slate-400 leading-tight truncate">Alfamidi Branch Medan</p>
              </div>

              <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden sm:block" />
            </button>

            {showProfileMenu && (
              <div className="absolute right-0 top-12 w-52 bg-white rounded-2xl shadow-xl border border-slate-200/80 p-2 z-50 animate-in fade-in zoom-in-95 duration-150">
                <div className="p-2.5 border-b border-slate-100">
                  <p className="text-xs font-bold text-slate-900 truncate">{user?.name}</p>
                  <span className="inline-block mt-1 text-[10px] font-semibold px-2 py-0.5 rounded bg-blue-50 text-[#005BAA] truncate max-w-full">
                    Alfamidi Branch Medan
                  </span>
                </div>

                <div className="py-1">
                  <div className="sm:hidden border-b border-slate-100 pb-1 mb-1 space-y-1">
                    <button
                      onClick={() => {
                        setShowProfileMenu(false);
                        exportDashboardPDF(data);
                      }}
                      className="w-full flex items-center gap-2 px-2.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 rounded-xl cursor-pointer"
                    >
                      <FileText className="w-4 h-4 text-[#D71920]" />
                      <span>Download PDF</span>
                    </button>
                    <button
                      onClick={() => {
                        setShowProfileMenu(false);
                        exportCleanedExcel(data);
                      }}
                      className="w-full flex items-center gap-2 px-2.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 rounded-xl cursor-pointer"
                    >
                      <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                      <span>Download Excel</span>
                    </button>
                  </div>

                  <button
                    onClick={() => {
                      setShowProfileMenu(false);
                      logout();
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Keluar (Logout)</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Search Input (< sm) */}
      <div className="relative sm:hidden w-full">
        <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={filters.storeQuery}
          onChange={(e) => setFilters((prev) => ({ ...prev, storeQuery: e.target.value }))}
          placeholder="Cari toko, kode, atau PLU..."
          className="w-full pl-8 pr-3 py-2 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-1 focus:ring-[#D71920]/20 focus:border-[#D71920] transition-all text-slate-700"
        />
      </div>

      {/* Subrow: Breadcrumb + Meta Period/Store/TF Pills */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-1">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-[11px] font-medium text-slate-400">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className="hover:text-[#D71920] transition-colors cursor-pointer"
          >
            Alfamidi RPM
          </button>
          <ChevronRight className="w-3 h-3 shrink-0" />
          <span className="text-slate-500">{currentTabInfo.group}</span>
          <ChevronRight className="w-3 h-3 shrink-0" />
          <span className="text-[#D71920] font-semibold truncate">{currentTabInfo.title}</span>
        </nav>

        <div className="flex items-center gap-2 overflow-x-auto pb-0.5 text-[10px] sm:text-[11px] scrollbar-none">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-slate-200/80 text-slate-700 font-semibold shrink-0">
            <Calendar className="w-3 h-3 text-[#005BAA]" />
            <span>{cleanPeriod}</span>
          </div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-slate-200/80 text-[#005BAA] font-semibold shrink-0">
            <Store className="w-3 h-3 text-[#005BAA]" />
            <span>{data.meta.total_stores} Toko</span>
          </div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-red-50 border border-red-200/70 text-[#D71920] font-bold shrink-0">
            <Clock className="w-3 h-3 text-[#D71920]" />
            <span>Hari ke-{data.meta.hari_ke} • TF {(data.meta.time_factor * 100).toFixed(2)}%</span>
          </div>
        </div>
      </div>
    </header>
  );
};
