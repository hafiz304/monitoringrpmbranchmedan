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
  PanelLeftOpen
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
  const { user, logout } = useAuth();
  const [isCollapsed, setIsCollapsed] = useState(false);

  const brandCount = (data.meta.brands && data.meta.brands.length > 0)
    ? data.meta.brands.length
    : Object.keys(data.resume_brands).length;

  const aboveTfCount = Object.values(data.resume_brands).filter(
    (b) => (b.point || 0) >= data.meta.time_factor
  ).length;

  const menuGroups: MenuGroup[] = [
    {
      title: 'MENU UTAMA',
      items: [
        { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
        { id: 'brand', label: 'Brand Performance', icon: Award, badge: `${brandCount}` },
        { id: 'store', label: 'Store Performance', icon: Store, badge: `${data.meta.total_stores}` },
        {
          id: 'timefactor',
          label: 'Time Factor',
          icon: Clock,
          badge: `${aboveTfCount}/${brandCount}`,
          badgeColor: 'bg-emerald-50 text-emerald-700 border border-emerald-200/80',
        },
        { id: 'acam', label: 'AC-AM Matrix', icon: Users, badge: `${data.resume_am_ranking.length} AM` },
      ],
    },
    {
      title: 'ANALITIK & STOK',
      items: [
        { id: 'stock', label: 'Stock Health', icon: Package },
        { id: 'sales', label: 'Sales Growth', icon: TrendingUp },
        { id: 'product', label: 'Products (PLU)', icon: Boxes },
        {
          id: 'insights',
          label: 'Actionable Insights',
          icon: Lightbulb,
          badge: '8',
          badgeColor: 'bg-rose-50 text-[#D71920] border border-rose-200/80',
        },
      ],
    },
    {
      title: 'SISTEM',
      items: [
        {
          id: 'datamgmt',
          label: 'Data Management',
          icon: Database,
          badge: isDataMgmtUnlocked ? 'Terbuka' : 'Terkunci',
          badgeColor: isDataMgmtUnlocked
            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
            : 'bg-amber-50 text-amber-700 border border-amber-200',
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
        <div className={`pb-5 mb-2 border-b border-slate-100 flex items-center ${collapsed ? 'justify-center' : 'justify-between'} gap-2`}>
          <button
            type="button"
            onClick={() => handleSelectTab('overview')}
            className="flex items-center gap-2.5 min-w-0 cursor-pointer text-left"
            title="Alfamidi RPM Monitoring Dashboard"
          >
            {collapsed ? (
              <img
                src="/alfamidi-logo.png"
                alt="Alfamidi"
                className="h-8 w-8 object-contain"
              />
            ) : (
              <div className="flex flex-col">
                <img
                  src="/alfamidi-logo.png"
                  alt="Alfamidi"
                  className="h-9 w-auto object-contain object-left"
                />
                <span className="text-[10px] font-bold text-[#005BAA] tracking-wider uppercase mt-1">
                  RPM Monitoring BI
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
                        <div className="absolute -left-3 sm:-left-4 top-2 bottom-2 w-1 bg-[#D71920] rounded-r-full" />
                      )}
                      <button
                        onClick={() => handleSelectTab(item.id)}
                        title={collapsed ? item.label : undefined}
                        className={`w-full flex items-center ${
                          collapsed ? 'justify-center px-2 py-2.5' : 'justify-between px-3 py-2.5'
                        } rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                          isActive
                            ? 'text-[#D71920] bg-red-50/80 font-bold shadow-2xs'
                            : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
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
                              (isActive ? 'bg-red-100 text-[#D71920]' : 'bg-slate-100 text-slate-600')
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
            </div>
          ))}
        </div>

        {/* User Status Bar & Logout */}
        <div className="pt-4 border-t border-slate-100 mt-auto">
          {collapsed ? (
            <button
              onClick={logout}
              className="w-full p-2.5 rounded-xl bg-slate-50 hover:bg-rose-50 text-slate-500 hover:text-rose-600 flex items-center justify-center transition-colors cursor-pointer"
              title="Keluar (Logout)"
            >
              <LogOut className="w-4 h-4" />
            </button>
          ) : (
            <div className="p-3 rounded-2xl bg-slate-50/90 border border-slate-200/70 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-[#005BAA] to-[#D71920] p-0.5 shrink-0">
                  <div className="w-full h-full rounded-full bg-white flex items-center justify-center font-bold text-[11px] text-slate-800">
                    {user?.avatar || (user?.name ? user.name.slice(0, 2).toUpperCase() : 'U')}
                  </div>
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-800 truncate">{user?.name || 'User'}</p>
                  <span className="text-[10px] text-slate-500 block truncate">Alfamidi Branch Medan</span>
                </div>
              </div>
              <button
                onClick={logout}
                className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer shrink-0"
                title="Keluar (Logout)"
                aria-label="Keluar"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </>
    );
  };

  return (
    <>
      {/* 1. Desktop Permanent / Collapsible Sidebar */}
      <aside
        className={`hidden md:flex bg-white flex-col h-full border-r border-slate-200/70 select-none py-5 transition-all duration-200 shrink-0 ${
          isCollapsed ? 'w-[76px] px-3' : 'w-[268px] px-4'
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
        className={`fixed inset-y-0 left-0 w-72 max-w-[85vw] bg-white flex flex-col h-full z-50 shadow-2xl py-5 px-4 select-none transform transition-transform duration-300 ease-in-out md:hidden ${
          isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {renderNavContent(true)}
      </aside>
    </>
  );
};
