import React, { useState } from 'react';
import { useDashboard } from '../context/DashboardContext';
import { useAuth } from '../context/AuthContext';
import { ActiveTab } from '../types';
import {
  LayoutDashboard,
  Award,
  Store,
  Clock,
  Users,
  Package,
  TrendingUp,
  Boxes,
  Lightbulb,
  Database,
  LogOut,
  X,
  Lock,
  Unlock,
  PanelLeftClose,
  PanelLeftOpen,
  Calendar
} from 'lucide-react';

interface MenuItem {
  id: ActiveTab;
  label: string;
  icon: React.ElementType;
  badge?: string;
  badgeColor?: string;
}

interface MenuGroup {
  title: string;
  items: MenuItem[];
}

export const Sidebar: React.FC = () => {
  const {
    activeTab,
    setActiveTab,
    data,
    isMobileMenuOpen,
    setIsMobileMenuOpen,
    isDataMgmtUnlocked,
    setIsDataMgmtModalOpen
  } = useDashboard();
  const { logout } = useAuth();
  const [isCollapsed, setIsCollapsed] = useState(false);

  const brandCount = (data.meta.brands && data.meta.brands.length > 0)
    ? data.meta.brands.length
    : Object.keys(data.resume_brands).length;

  const aboveTfCount = Object.values(data.resume_brands).filter(
    (b) => (b.point || 0) >= data.meta.time_factor
  ).length;

  const cleanPeriod = data.meta.period.replace('MONITORING RPM PERIODE ', '').trim();

  const menuGroups: MenuGroup[] = [
    {
      title: 'MENU',
      items: [
        { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
        { id: 'brand', label: 'Brand Performance', icon: Award, badge: `${brandCount}` },
        { id: 'store', label: 'Store Performance', icon: Store, badge: `${data.meta.total_stores}` },
        {
          id: 'timefactor',
          label: 'Time Factor',
          icon: Clock,
          badge: `${aboveTfCount}/${brandCount}`,
          badgeColor: 'bg-emerald-50 text-emerald-700',
        },
        { id: 'acam', label: 'AC-AM Matrix', icon: Users, badge: `${data.resume_am_ranking.length} AM` },
        { id: 'stock', label: 'Stock Health', icon: Package },
        { id: 'sales', label: 'Sales Growth', icon: TrendingUp },
        { id: 'product', label: 'Products (PLU)', icon: Boxes },
        {
          id: 'insights',
          label: 'Actionable Insights',
          icon: Lightbulb,
          badge: '8',
          badgeColor: 'bg-rose-50 text-[#D71920]',
        },
      ],
    },
    {
      title: 'GENERAL',
      items: [
        {
          id: 'datamgmt',
          label: 'Data Management',
          icon: Database,
          badge: isDataMgmtUnlocked ? 'Terbuka' : 'Terkunci',
          badgeColor: isDataMgmtUnlocked
            ? 'bg-emerald-50 text-emerald-700'
            : 'bg-amber-50 text-amber-700',
        },
      ],
    },
  ];

  const handleSelectTab = (tab: ActiveTab) => {
    if (tab === 'datamgmt' && !isDataMgmtUnlocked) {
      setIsDataMgmtModalOpen(true);
      setIsMobileMenuOpen(false);
      return;
    }
    setActiveTab(tab);
    setIsMobileMenuOpen(false);
  };

  const renderNavContent = (isMobile: boolean) => {
    const collapsed = !isMobile && isCollapsed;

    return (
      <>
        {/* Brand Logo Header */}
        <div className={`pb-5 mb-2 flex items-center ${collapsed ? 'justify-center' : 'justify-between'} gap-2`}>
          <button
            type="button"
            onClick={() => handleSelectTab('overview')}
            className="flex items-center gap-2.5 min-w-0 cursor-pointer text-left"
            title="Alfamidi RPM Monitoring Dashboard"
          >
            <img
              src="/alfamidi-logo.png"
              alt="Alfamidi"
              className={`${collapsed ? 'h-9 w-9' : 'h-10 w-10'} object-contain shrink-0`}
            />
            {!collapsed && (
              <div className="min-w-0">
                <span className="text-base font-black text-slate-900 dark:text-white tracking-tight block leading-none">
                  Alfa<span className="text-[#D71920]">midi</span>
                </span>
                <span className="text-[10px] font-bold text-[#005BAA] dark:text-blue-400 tracking-wider uppercase block mt-1">
                  RPM Monitoring
                </span>
              </div>
            )}
          </button>

          {isMobile ? (
            <button
              onClick={() => setIsMobileMenuOpen(false)}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              aria-label="Tutup Menu"
            >
              <X className="w-5 h-5" />
            </button>
          ) : (
            !collapsed && (
              <button
                onClick={() => setIsCollapsed(true)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
                title="Kecilkan Sidebar"
                aria-label="Kecilkan Sidebar"
              >
                <PanelLeftClose className="w-4 h-4" />
              </button>
            )
          )}
        </div>

        {/* Expand button when collapsed on desktop */}
        {collapsed && (
          <div className="flex justify-center pb-3">
            <button
              onClick={() => setIsCollapsed(false)}
              className="p-2 rounded-xl text-slate-400 hover:text-[#D71920] hover:bg-red-50 transition-colors cursor-pointer"
              title="Perluas Sidebar"
              aria-label="Perluas Sidebar"
            >
              <PanelLeftOpen className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Grouped Navigation Menu List */}
        <div className="flex-1 overflow-y-auto space-y-5 pr-0.5 scrollbar-none">
          {menuGroups.map((group) => (
            <div key={group.title}>
              {!collapsed && (
                <p className="px-3 mb-2 text-[10px] font-bold tracking-widest text-slate-400 uppercase">
                  {group.title}
                </p>
              )}
              <div className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <div key={item.id} className="relative group">
                      {isActive && (
                        <div className="absolute -left-3 sm:-left-4 top-2 bottom-2 w-1.5 bg-[#D71920] rounded-r-full" />
                      )}
                      <button
                        onClick={() => handleSelectTab(item.id)}
                        title={collapsed ? item.label : undefined}
                        className={`w-full flex items-center ${
                          collapsed ? 'justify-center px-2 py-2.5' : 'justify-between px-3 py-2.5'
                        } rounded-xl text-xs transition-all cursor-pointer ${
                          isActive
                            ? 'text-slate-900 dark:text-white bg-white dark:bg-slate-800 font-bold shadow-xs border border-slate-200/70 dark:border-slate-700'
                            : 'text-slate-500 dark:text-slate-400 font-medium hover:text-slate-900 dark:hover:text-white hover:bg-white/70 dark:hover:bg-slate-800/60'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <Icon
                            className={`w-4 h-4 shrink-0 transition-colors ${
                              isActive ? 'text-[#D71920]' : 'text-slate-400 group-hover:text-slate-700'
                            }`}
                          />
                          {!collapsed && <span className="truncate">{item.label}</span>}
                        </div>
                        {!collapsed && item.badge && (
                          <span
                            className={`text-[10px] px-2 py-0.5 rounded-full font-bold shrink-0 flex items-center gap-1 ${
                              item.badgeColor ||
                              (isActive ? 'bg-red-50 text-[#D71920]' : 'bg-slate-200/60 text-slate-600')
                            }`}
                          >
                            {item.id === 'datamgmt' && (
                              isDataMgmtUnlocked ? (
                                <Unlock className="w-2.5 h-2.5 text-emerald-600" />
                              ) : (
                                <Lock className="w-2.5 h-2.5 text-amber-600" />
                              )
                            )}
                            {item.badge}
                          </span>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Logout link right under GENERAL */}
              {group.title === 'GENERAL' && (
                <button
                  onClick={logout}
                  title={collapsed ? 'Keluar (Logout)' : undefined}
                  className={`mt-1 w-full flex items-center ${
                    collapsed ? 'justify-center px-2 py-2.5' : 'gap-3 px-3 py-2.5'
                  } rounded-xl text-xs font-medium text-slate-500 hover:text-rose-600 hover:bg-rose-50/70 transition-colors cursor-pointer`}
                >
                  <LogOut className="w-4 h-4 shrink-0" />
                  {!collapsed && <span>Logout</span>}
                </button>
              )}
            </div>
          ))}
        </div>

        {/* Bottom Dark Card (matching reference sidebar bottom card) */}
        {!collapsed && (
          <div className="pt-4 mt-auto">
            <div className="rounded-2xl p-4 text-white bg-gradient-to-br from-[#0F172A] via-[#1E293B] to-[#005BAA] relative overflow-hidden shadow-lg shadow-slate-900/15">
              <div className="absolute -right-6 -top-6 w-20 h-20 rounded-full bg-[#D71920]/30 blur-xl pointer-events-none" />
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-blue-200">
                <Calendar className="w-3 h-3" />
                <span>Dataset Aktif</span>
              </div>
              <p className="text-xs font-extrabold mt-1.5 leading-snug truncate">
                {cleanPeriod}
              </p>
              <p className="text-[11px] text-slate-300 mt-0.5">
                {data.meta.total_stores} Toko • Hari ke-{data.meta.hari_ke}
              </p>
              <button
                type="button"
                onClick={() => handleSelectTab('datamgmt')}
                className="mt-3 w-full py-2 px-3 rounded-xl bg-[#D71920] hover:bg-[#B51218] text-white text-[11px] font-bold transition-colors cursor-pointer shadow-xs"
              >
                Kelola Data RPM
              </button>
            </div>
          </div>
        )}
      </>
    );
  };

  return (
    <>
      {/* 1. Desktop Permanent / Collapsible Sidebar */}
      <aside
        className={`hidden md:flex bg-[#F3F5F8] dark:bg-slate-950/70 flex-col h-full border-r border-slate-200/70 dark:border-slate-800 select-none py-5 transition-all duration-200 shrink-0 ${
          isCollapsed ? 'w-[78px] px-3' : 'w-[260px] px-4'
        }`}
      >
        {renderNavContent(false)}
      </aside>

      {/* 2. Mobile Drawer & Backdrop */}
      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-40 md:hidden animate-in fade-in duration-200"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 w-72 max-w-[85vw] bg-[#F3F5F8] dark:bg-slate-900 flex flex-col h-full z-50 shadow-2xl py-5 px-4 select-none transform transition-transform duration-300 ease-in-out md:hidden ${
          isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {renderNavContent(true)}
      </aside>
    </>
  );
};
