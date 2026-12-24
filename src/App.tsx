import React, { Suspense, lazy, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { DashboardProvider, useDashboard } from './context/DashboardContext';
import { ThemeProvider } from './context/ThemeContext';
import { LoginPage } from './pages/LoginPage';
import { Sidebar } from './components/Sidebar';
import { TopNav } from './components/TopNav';
import { StoreDetailModal } from './components/StoreDetailModal';
import { BrandDetailModal } from './components/BrandDetailModal';
import { DataMgmtPasswordModal } from './components/DataMgmtPasswordModal';

// Lazy-loaded Pages for optimal initial bundle size
const DashboardOverview = lazy(() =>
  import('./pages/DashboardOverview').then((m) => ({ default: m.DashboardOverview }))
);
const BrandPerformance = lazy(() =>
  import('./pages/BrandPerformance').then((m) => ({ default: m.BrandPerformance }))
);
const StorePerformance = lazy(() =>
  import('./pages/StorePerformance').then((m) => ({ default: m.StorePerformance }))
);
const TimeFactorMonitoring = lazy(() =>
  import('./pages/TimeFactorMonitoring').then((m) => ({ default: m.TimeFactorMonitoring }))
);
const ACAMPerformance = lazy(() =>
  import('./pages/ACAMPerformance').then((m) => ({ default: m.ACAMPerformance }))
);
const StockMonitoring = lazy(() =>
  import('./pages/StockMonitoring').then((m) => ({ default: m.StockMonitoring }))
);
const SalesPerformance = lazy(() =>
  import('./pages/SalesPerformance').then((m) => ({ default: m.SalesPerformance }))
);
const ProductPerformance = lazy(() =>
  import('./pages/ProductPerformance').then((m) => ({ default: m.ProductPerformance }))
);
const ActionableInsights = lazy(() =>
  import('./pages/ActionableInsights').then((m) => ({ default: m.ActionableInsights }))
);
const DataManagement = lazy(() =>
  import('./pages/DataManagement').then((m) => ({ default: m.DataManagement }))
);

const PageFallback: React.FC = () => (
  <div className="flex flex-col items-center justify-center min-h-[50vh] gap-3 text-slate-400">
    <div className="w-8 h-8 rounded-full border-2 border-slate-200 border-t-[#D71920] animate-spin" />
    <span className="text-xs font-medium">Memuat halaman...</span>
  </div>
);

const DashboardContent: React.FC = () => {
  const { activeTab } = useDashboard();
  const { isAuthenticated } = useAuth();

  // Preload lazy page chunks in the background so tab switching is instantaneous
  useEffect(() => {
    if (!isAuthenticated) return;
    const preload = () => {
      void import('./pages/SalesPerformance');
      void import('./pages/ProductPerformance');
      void import('./pages/StorePerformance');
      void import('./pages/TimeFactorMonitoring');
      void import('./pages/BrandPerformance');
      void import('./pages/ACAMPerformance');
      void import('./pages/StockMonitoring');
      void import('./pages/ActionableInsights');
      void import('./pages/DataManagement');
    };
    const w = window as unknown as {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof w.requestIdleCallback === 'function') {
      const id = w.requestIdleCallback(preload, { timeout: 1500 });
      return () => w.cancelIdleCallback?.(id);
    }
    const timer = setTimeout(preload, 300);
    return () => clearTimeout(timer);
  }, [isAuthenticated]);

  if (!isAuthenticated) {
    return <LoginPage />;
  }

  return (
    <div className="min-h-screen bg-[#E9EDF2] dark:bg-slate-950 sm:p-4 lg:p-6 flex items-center justify-center font-sans antialiased overflow-x-hidden transition-colors duration-200">
      {/* Container */}
      <div className="w-full max-w-[1600px] bg-[#F7F8FA] dark:bg-slate-900 rounded-none sm:rounded-[28px] shadow-2xl shadow-slate-300/50 dark:shadow-black/50 border-0 sm:border border-white dark:border-slate-800 overflow-hidden flex flex-col md:flex-row min-h-screen sm:min-h-[92vh] transition-colors duration-200">
        {/* Sidebar (Desktop Collapsible + Mobile Drawer) */}
        <Sidebar />

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col min-w-0 bg-[#F7F8FA] dark:bg-slate-900 overflow-hidden transition-colors duration-200">
          {/* Top Navbar */}
          <TopNav />

          {/* Scrollable Page Body */}
          <main className="flex-1 overflow-y-auto overflow-x-hidden px-3.5 sm:px-6 pb-8 pt-3">
            <div className="mx-auto max-w-7xl">
              <Suspense fallback={<PageFallback />}>
                {activeTab === 'overview' && <DashboardOverview />}
                {activeTab === 'brand' && <BrandPerformance />}
                {activeTab === 'store' && <StorePerformance />}
                {activeTab === 'timefactor' && <TimeFactorMonitoring />}
                {activeTab === 'acam' && <ACAMPerformance />}
                {activeTab === 'stock' && <StockMonitoring />}
                {activeTab === 'sales' && <SalesPerformance />}
                {activeTab === 'product' && <ProductPerformance />}
                {activeTab === 'insights' && <ActionableInsights />}
                {activeTab === 'datamgmt' && <DataManagement />}
              </Suspense>
            </div>
          </main>
        </div>
      </div>

      {/* Global Interactive Modals */}
      <StoreDetailModal />
      <BrandDetailModal />
      <DataMgmtPasswordModal />
    </div>
  );
};

export function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <DashboardProvider>
          <DashboardContent />
        </DashboardProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
