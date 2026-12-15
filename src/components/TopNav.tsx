import React, { useState } from 'react';
import { useDashboard } from '../context/DashboardContext';
import { useAuth } from '../context/AuthContext';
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
  ChevronRight
} from 'lucide-react';

const TAB_LABELS: Record<ActiveTab, { title: string; group: string }> = {
  overview: { title: 'Dashboard Overview', group: 'Menu Utama' },
  brand: { title: 'Brand Performance', group: 'Menu Utama' },
  store: { title: 'Store Performance', group: 'Menu Utama' },
  timefactor: { title: 'Time Factor Monitoring', group: 'Menu Utama' },
  acam: { title: 'AC - AM Performance', group: 'Menu Utama' },
  stock: { title: 'Stock Health', group: 'Analitik & Stok' },
  sales: { title: 'Sales Growth', group: 'Analitik & Stok' },
  product: { title: 'Products (PLU)', group: 'Analitik & Stok' },
  insights: { title: 'Actionable Insights', group: 'Analitik & Stok' },
  datamgmt: { title: 'Data Management', group: 'Sistem' },
};

export const TopNav: React.FC = () => {
  const { data, filters, setFilters, setIsMobileMenuOpen, activeTab, setActiveTab } = useDashboard();
  const { user, logout } = useAuth();
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  const cleanPeriod = data.meta.period.replace('MONITORING RPM PERIODE ', '').trim();
  const currentTabInfo = TAB_LABELS[activeTab] || { title: 'Dashboard', group: 'Menu Utama' };

  return (
    <header className="px-3.5 sm:px-6 py-3 sm:py-3.5 flex flex-col gap-2.5 select-none relative border-b border-slate-200/70 bg-white/90 backdrop-blur-xs">
      {/* Top Main Row: Mobile Hamburger + Logo/Breadcrumb + Search & User Profile */}
      <div className="flex items-center justify-between gap-2 sm:gap-3">
        {/* Left Side: Mobile Menu Button + Breadcrumb & Dynamic Page Title */}
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <button
            onClick={() => setIsMobileMenuOpen(true)}
            className="md:hidden p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 shadow-2xs shrink-0 cursor-pointer"
            aria-label="Buka Menu"
          >
            <Menu className="w-5 h-5 text-slate-700" />
          </button>

          {/* Compact Logo on Mobile Header */}
          <img
            src="/alfamidi-logo.png"
            alt="Alfamidi"
            className="h-7 w-auto object-contain md:hidden shrink-0"
          />

          <div className="min-w-0 hidden sm:block md:block">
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
            <h1 className="text-base sm:text-lg lg:text-xl font-extrabold text-slate-900 tracking-tight truncate mt-0.5">
              {currentTabInfo.title}
            </h1>
          </div>
        </div>

        {/* Right Side: Search, Export Buttons, Profile Avatar */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Search Pill - Desktop / Tablet */}
          <div className="relative hidden sm:block w-44 lg:w-64">
            <Search className="w-3.5 h-3.5 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={filters.storeQuery}
              onChange={(e) => setFilters((prev) => ({ ...prev, storeQuery: e.target.value }))}
              placeholder="Cari toko, kode, atau PLU..."
              className="w-full pl-9 pr-3.5 py-2 text-xs rounded-full border border-slate-200 bg-slate-50/80 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#D71920]/20 focus:border-[#D71920] transition-all text-slate-700"
            />
          </div>

          {/* Export PDF Button */}
          <button
            onClick={() => exportDashboardPDF(data)}
            className="hidden sm:flex items-center gap-1.5 px-3 py-2 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold shadow-2xs transition-colors cursor-pointer"
            title="Export PDF"
          >
            <FileText className="w-3.5 h-3.5 text-[#D71920]" />
            <span className="hidden lg:inline">PDF</span>
          </button>

          {/* Export Excel Button */}
          <button
            onClick={() => exportCleanedExcel(data)}
            className="hidden sm:flex items-center gap-1.5 px-3 py-2 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold shadow-2xs transition-colors cursor-pointer"
            title="Export Excel"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
            <span className="hidden lg:inline">XLSX</span>
          </button>

          {/* User Profile Avatar Pill with Dropdown */}
          <div className="relative">
            <button
              onClick={() => setShowProfileMenu(!showProfileMenu)}
              className="flex items-center gap-2 p-1 sm:pr-2.5 rounded-full hover:bg-slate-100/80 transition-colors border border-slate-200/80 bg-white cursor-pointer"
            >
              <div className="relative">
                <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-gradient-to-tr from-[#005BAA] to-[#D71920] p-0.5">
                  <div className="w-full h-full rounded-full bg-white flex items-center justify-center font-bold text-[11px] text-slate-800">
                    {user?.avatar || (user?.name ? user.name.slice(0, 2).toUpperCase() : 'U')}
                  </div>
                </div>
                <span className="w-2 h-2 rounded-full bg-emerald-500 absolute bottom-0 right-0 ring-2 ring-white" />
              </div>

              <div className="hidden md:block text-left text-xs max-w-[110px]">
                <p className="font-bold text-slate-800 leading-tight truncate">{user?.name || 'User'}</p>
                <p className="text-[10px] text-slate-400 leading-tight truncate">Branch Medan</p>
              </div>

              <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden sm:block" />
            </button>

            {/* Profile Dropdown Menu */}
            {showProfileMenu && (
              <div className="absolute right-0 top-11 sm:top-12 w-52 bg-white rounded-2xl shadow-xl border border-slate-200/80 p-2 z-50 animate-in fade-in zoom-in-95 duration-150">
                <div className="p-2.5 border-b border-slate-100">
                  <p className="text-xs font-bold text-slate-900 truncate">{user?.name}</p>
                  <span className="inline-block mt-1 text-[10px] font-semibold px-2 py-0.5 rounded bg-blue-50 text-[#005BAA] truncate max-w-full">
                    Alfamidi Branch Medan
                  </span>
                </div>

                <div className="py-1">
                  {/* Export buttons on mobile dropdown */}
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

      {/* Mobile Page Title & Search Input (< sm) */}
      <div className="sm:hidden flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <h1 className="text-sm font-extrabold text-slate-900 truncate">
            {currentTabInfo.title}
          </h1>
          <span className="text-[10px] font-semibold text-slate-400 shrink-0">
            {currentTabInfo.group}
          </span>
        </div>
        <div className="relative w-full">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={filters.storeQuery}
            onChange={(e) => setFilters((prev) => ({ ...prev, storeQuery: e.target.value }))}
            placeholder="Cari toko, kode, atau PLU..."
            className="w-full pl-8 pr-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50/80 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#D71920]/20 focus:border-[#D71920] transition-all text-slate-700"
          />
        </div>
      </div>

      {/* Bottom Subrow: Meta Badges (Scrollable cleanly without breaking page width) */}
      <div className="flex items-center gap-2 overflow-x-auto pb-0.5 text-[10px] sm:text-[11px] scrollbar-none">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100/80 border border-slate-200/70 text-slate-700 font-semibold shrink-0">
          <Calendar className="w-3.5 h-3.5 text-[#005BAA]" />
          <span>Periode {cleanPeriod}</span>
        </div>

        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-50/70 border border-blue-100 text-[#005BAA] font-semibold shrink-0">
          <Store className="w-3.5 h-3.5 text-[#005BAA]" />
          <span>Alfamidi Branch Medan</span>
          <span className="text-blue-300">•</span>
          <span className="font-bold text-slate-800">{data.meta.total_stores} Toko</span>
        </div>

        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-red-50/70 border border-red-100 text-[#D71920] font-bold shrink-0">
          <Clock className="w-3.5 h-3.5 text-[#D71920]" />
          <span>Hari ke-{data.meta.hari_ke}</span>
          <span className="text-red-200">•</span>
          <span>TF: {(data.meta.time_factor * 100).toFixed(2)}%</span>
        </div>
      </div>
    </header>
  );
};
