import React, { createContext, useContext, useState, useMemo, useEffect, useCallback } from 'react';
import { RPMData, FilterState, ActiveTab, StoreItem, ProductItem, DataVersionRecord, VersionManifest } from '../types';
import { useAuth } from './AuthContext';
import {
  getVersionHistoryUrl,
  getSaveVersionUrl,
  getSaveVersionFileUrl,
  getRestoreVersionUrl,
} from '../config/api';

const EMPTY_RPM_DATA: RPMData = {
  meta: {
    title: 'RPM Monitoring Dashboard',
    period: 'MONITORING RPM',
    sales_period: '-',
    stock_date: '-',
    hari_ke: 1,
    time_factor: 0.5714,
    total_stores: 0,
    total_stock_records: 0,
    total_sales_records: 0,
    total_products: 0,
    branch: 'Alfamidi Branch Medan',
    brands: [],
  },
  resume_brands: {},
  resume_am_ranking: [],
  resume_ac_ranking: [],
  stores: [],
  acam_data: {},
  ac_brand_data: {},
  brand_store_data: {},
  products: [],
  stock_rows_sample: [],
  sales_rows_sample: [],
  stock_summary: {
    total_good_stock: 0,
    total_bad_stock: 0,
    total_good_stock_rp: 0,
    total_bad_stock_rp: 0,
    total_pkm_qty: 0,
    total_mpkm_qty: 0,
    total_minor: 0,
    total_mindis: 0,
    by_brand: {},
    by_location: { DC: 0, Toko: 0 },
  },
  sales_summary: {
    total_qty_sales: 0,
    total_net_sales: 0,
    total_margin_rp: 0,
    total_struk_qty: 0,
    by_brand: {},
  },
};

export const DATA_MGMT_PASSWORD = '0215026476';

export type KpiCardId = 'sales' | 'qty' | 'struk' | 'tf';
export type ExportMode = 'pdf' | 'excel';

interface DashboardContextType {
  data: RPMData;
  filters: FilterState;
  activeTab: ActiveTab;
  activeKpiCard: KpiCardId;
  setActiveKpiCard: React.Dispatch<React.SetStateAction<KpiCardId>>;
  activeExport: ExportMode;
  setActiveExport: React.Dispatch<React.SetStateAction<ExportMode>>;
  selectedStore: StoreItem | null;
  selectedBrand: string | null;
  isMobileMenuOpen: boolean;
  setIsMobileMenuOpen: React.Dispatch<React.SetStateAction<boolean>>;
  isDataMgmtUnlocked: boolean;
  isDataMgmtModalOpen: boolean;
  setIsDataMgmtModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
  unlockDataMgmt: (password: string) => boolean;
  lockDataMgmt: () => void;
  setFilters: React.Dispatch<React.SetStateAction<FilterState>>;
  setActiveTab: (tab: ActiveTab) => void;
  setSelectedStore: (store: StoreItem | null) => void;
  setSelectedBrand: (brand: string | null) => void;
  resetFilters: () => void;
  updateData: (newData: RPMData) => void;
  
  // Version History State & Actions
  manifest: VersionManifest | null;
  activeVersion: DataVersionRecord | null;
  isLoadingVersion: boolean;
  fetchVersionHistory: () => Promise<VersionManifest | null>;
  saveNewVersion: (
    parsedData: RPMData,
    file: File,
    adminNotes?: string,
    uploadedBy?: { name: string; role?: string; branch?: string }
  ) => Promise<{ success: boolean; error?: string; deploy?: any; versionId?: string }>;
  restoreVersion: (versionId: string) => Promise<{ success: boolean; error?: string; deploy?: any }>;

  // Computed & Filtered
  filteredStores: StoreItem[];
  filteredProducts: ProductItem[];
  amOptions: string[];
  acOptions: string[];
  brandOptions: string[];
}

const initialFilters: FilterState = {
  brand: 'ALL',
  am: 'ALL',
  ac: 'ALL',
  storeQuery: '',
  performanceTier: 'ALL',
};

const DashboardContext = createContext<DashboardContextType | undefined>(undefined);

export const DashboardProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const [data, setData] = useState<RPMData>(EMPTY_RPM_DATA);
  const [filters, setFilters] = useState<FilterState>(initialFilters);
  const [activeTab, setActiveTab] = useState<ActiveTab>('overview');
  const [activeKpiCard, setActiveKpiCard] = useState<KpiCardId>('sales');
  const [activeExport, setActiveExport] = useState<ExportMode>('pdf');
  const [selectedStore, setSelectedStore] = useState<StoreItem | null>(null);
  const [selectedBrand, setSelectedBrand] = useState<string | null>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState<boolean>(false);
  
  // Version History State
  const [manifest, setManifest] = useState<VersionManifest | null>(null);
  const [isLoadingVersion, setIsLoadingVersion] = useState<boolean>(true);

  // Data Management Security Lock State (starts locked; auto-locks on logout or page close)
  const [isDataMgmtUnlocked, setIsDataMgmtUnlocked] = useState<boolean>(false);
  const [isDataMgmtModalOpen, setIsDataMgmtModalOpen] = useState<boolean>(false);

  // Auto-lock Data Management whenever user logs out
  useEffect(() => {
    if (!isAuthenticated) {
      setIsDataMgmtUnlocked(false);
      setIsDataMgmtModalOpen(false);
      setActiveTab('overview');
      try {
        sessionStorage.removeItem('alfamidi_datamgmt_unlocked');
      } catch {
        // Ignore
      }
    }
  }, [isAuthenticated]);

  // Auto-lock Data Management when closing/leaving the dashboard
  useEffect(() => {
    const handleBeforeUnload = () => {
      try {
        sessionStorage.removeItem('alfamidi_datamgmt_unlocked');
      } catch {
        // Ignore
      }
    };
    window.addEventListener('pagehide', handleBeforeUnload);
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('pagehide', handleBeforeUnload);
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, []);

  // Fetch Version History & Sync Active Dataset from Supabase, with lazy fallback
  const fetchVersionHistory = useCallback(async (): Promise<VersionManifest | null> => {
    setIsLoadingVersion(true);
    let loadedData = false;
    try {
      const res = await fetch(getVersionHistoryUrl(), {
        cache: 'no-store',
      });
      if (res.ok) {
        const json = await res.json();
        if (json.success && json.manifest) {
          setManifest(json.manifest);
          if (json.activeData && json.activeData.stores && json.activeData.stores.length > 0) {
            setData(json.activeData);
            loadedData = true;
          }
          return json.manifest;
        }
      }
    } catch (err) {
      console.warn('Could not fetch version history from Supabase rpm-api, falling back:', err);
    } finally {
      if (!loadedData) {
        try {
          const fallbackRes = await fetch('/data/active.json');
          if (fallbackRes.ok) {
            const fallbackJson = (await fallbackRes.json()) as RPMData;
            if (fallbackJson?.stores?.length > 0) {
              setData(fallbackJson);
              loadedData = true;
            }
          }
        } catch {
          // Ignore static fallback fetch error
        }
        if (!loadedData) {
          try {
            const mod = await import('../data/defaultData.json');
            setData(mod.default as unknown as RPMData);
          } catch {
            // Keep EMPTY_RPM_DATA if all fallbacks fail
          }
        }
      }
      setIsLoadingVersion(false);
    }
    return null;
  }, []);

  // Initial load
  useEffect(() => {
    fetchVersionHistory();
  }, [fetchVersionHistory]);

  const activeVersion = useMemo(() => {
    if (!manifest || !manifest.versions || manifest.versions.length === 0) return null;
    return manifest.versions.find((v) => v.id === manifest.activeVersionId) || manifest.versions[0];
  }, [manifest]);

  const resetFilters = useCallback(() => {
    setFilters(initialFilters);
  }, []);

  // Save new uploaded version (Archive + Set Active + Trigger Deploy)
  const saveNewVersion = useCallback(async (
    parsedData: RPMData,
    file: File,
    adminNotes?: string,
    uploadedBy?: { name: string; role?: string; branch?: string }
  ): Promise<{ success: boolean; error?: string; deploy?: any; versionId?: string }> => {
    try {
      // 1. Save parsed RPM JSON & manifest to Supabase (without large base64 Excel to stay well below 6MB limit)
      const res = await fetch(getSaveVersionUrl(), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          password: DATA_MGMT_PASSWORD,
          data: parsedData,
          fileName: file.name,
          fileSize: file.size,
          uploadedBy: uploadedBy || {
            name: 'Administrator',
            role: 'Retail Analyst',
            branch: 'Alfamidi Branch Medan',
          },
          notes: adminNotes,
        }),
      });

      const rawText = await res.text();
      let json: any = {};
      try {
        json = JSON.parse(rawText);
      } catch {
        return {
          success: false,
          error: `Server mengembalikan respons non-JSON (HTTP ${res.status}): ${rawText.slice(0, 150)}`,
        };
      }

      if (!res.ok || !json.success) {
        return {
          success: false,
          error: json.error || 'Gagal menyimpan versi data baru ke backend.',
        };
      }

      // 2. Upload original Excel binary separately to Supabase Storage
      if (json.versionId && file.size <= 5.5 * 1024 * 1024) {
        try {
          const fileRes = await fetch(
            getSaveVersionFileUrl(json.versionId, file.name),
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/octet-stream',
                'x-admin-password': DATA_MGMT_PASSWORD,
              },
              body: file,
            }
          );
          if (!fileRes.ok) {
            console.warn('Warning: gagal mengarsipkan file biner Excel asli:', await fileRes.text());
          }
        } catch (fileErr) {
          console.warn('Warning: gagal mengunggah file biner Excel asli:', fileErr);
        }
      }

      // 3. Update local state & re-sync with server
      setData(parsedData);
      resetFilters();
      if (json.manifest) {
        setManifest(json.manifest);
      } else {
        await fetchVersionHistory();
      }

      return {
        success: true,
        versionId: json.versionId,
        deploy: json.deploy,
      };
    } catch (err: any) {
      console.error('Error saving new version:', err);
      return {
        success: false,
        error: `Terjadi kesalahan teknis: ${err.message}`,
      };
    }
  }, [fetchVersionHistory, resetFilters]);

  // Restore historical version
  const restoreVersion = useCallback(async (
    versionId: string
  ): Promise<{ success: boolean; error?: string; deploy?: any }> => {
    try {
      const res = await fetch(getRestoreVersionUrl(), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          password: DATA_MGMT_PASSWORD,
          versionId,
        }),
      });

      const json = await res.json();

      if (!res.ok || !json.success) {
        return {
          success: false,
          error: json.error || 'Gagal memulihkan versi data.',
        };
      }

      // Update active data in memory
      if (json.activeData) {
        setData(json.activeData);
        resetFilters();
      }
      if (json.manifest) {
        setManifest(json.manifest);
      } else {
        await fetchVersionHistory();
      }

      return {
        success: true,
        deploy: json.deploy,
      };
    } catch (err: any) {
      console.error('Error restoring version:', err);
      return {
        success: false,
        error: `Terjadi kesalahan saat memulihkan versi: ${err.message}`,
      };
    }
  }, [fetchVersionHistory, resetFilters]);

  const unlockDataMgmt = useCallback((password: string): boolean => {
    if (password.trim() === DATA_MGMT_PASSWORD) {
      setIsDataMgmtUnlocked(true);
      try {
        sessionStorage.setItem('alfamidi_datamgmt_unlocked', 'true');
      } catch {
        // Ignore session storage error if disabled
      }
      return true;
    }
    return false;
  }, []);

  const lockDataMgmt = useCallback(() => {
    setIsDataMgmtUnlocked(false);
    try {
      sessionStorage.removeItem('alfamidi_datamgmt_unlocked');
    } catch {
      // Ignore
    }
    setActiveTab((prev) => (prev === 'datamgmt' ? 'overview' : prev));
  }, []);

  const updateData = useCallback((newData: RPMData) => {
    setData(newData);
    setFilters(initialFilters);
  }, []);

  // Filter options
  const amOptions = useMemo(() => {
    const set = new Set<string>();
    data.stores.forEach((s) => {
      if (s.am) set.add(s.am);
    });
    return Array.from(set).sort();
  }, [data]);

  const acOptions = useMemo(() => {
    const set = new Set<string>();
    data.stores.forEach((s) => {
      if (s.ac) set.add(s.ac);
    });
    return Array.from(set).sort();
  }, [data]);

  const brandOptions = useMemo(() => {
    return Object.keys(data.resume_brands);
  }, [data]);

  // Filtered stores
  const filteredStores = useMemo(() => {
    return data.stores.filter((s) => {
      // AM filter
      if (filters.am !== 'ALL' && s.am !== filters.am) return false;
      // AC filter
      if (filters.ac !== 'ALL' && s.ac !== filters.ac) return false;
      // Store query
      if (filters.storeQuery) {
        const q = filters.storeQuery.toLowerCase();
        const matchKode = s.kode.toLowerCase().includes(q);
        const matchNama = s.nama.toLowerCase().includes(q);
        if (!matchKode && !matchNama) return false;
      }
      // Performance tier
      if (filters.performanceTier === 'ABOVE_TF') {
        if ((s.avg || 0) < data.meta.time_factor) return false;
      } else if (filters.performanceTier === 'BELOW_TF') {
        if ((s.avg || 0) >= data.meta.time_factor) return false;
      } else if (filters.performanceTier === 'HIGH') {
        if ((s.avg || 0) < 1.0) return false;
      } else if (filters.performanceTier === 'MED') {
        if ((s.avg || 0) < 0.8 || (s.avg || 0) >= 1.0) return false;
      } else if (filters.performanceTier === 'LOW') {
        if ((s.avg || 0) >= 0.8) return false;
      }

      return true;
    });
  }, [data, filters]);

  // Filtered products
  const filteredProducts = useMemo(() => {
    return data.products.filter((p) => {
      if (filters.brand !== 'ALL' && p.program.toUpperCase() !== filters.brand.toUpperCase()) {
        return false;
      }
      if (filters.storeQuery) {
        const q = filters.storeQuery.toLowerCase();
        const matchDescp = p.descp.toLowerCase().includes(q);
        const matchPlu = String(p.plu).includes(q);
        if (!matchDescp && !matchPlu) return false;
      }
      return true;
    });
  }, [data, filters]);

  const contextValue = useMemo(
    () => ({
      data,
      filters,
      activeTab,
      activeKpiCard,
      setActiveKpiCard,
      activeExport,
      setActiveExport,
      selectedStore,
      selectedBrand,
      isMobileMenuOpen,
      setIsMobileMenuOpen,
      isDataMgmtUnlocked,
      isDataMgmtModalOpen,
      setIsDataMgmtModalOpen,
      unlockDataMgmt,
      lockDataMgmt,
      setFilters,
      setActiveTab,
      setSelectedStore,
      setSelectedBrand,
      resetFilters,
      updateData,
      manifest,
      activeVersion,
      isLoadingVersion,
      fetchVersionHistory,
      saveNewVersion,
      restoreVersion,
      filteredStores,
      filteredProducts,
      amOptions,
      acOptions,
      brandOptions,
    }),
    [
      data,
      filters,
      activeTab,
      activeKpiCard,
      activeExport,
      selectedStore,
      selectedBrand,
      isMobileMenuOpen,
      isDataMgmtUnlocked,
      isDataMgmtModalOpen,
      unlockDataMgmt,
      lockDataMgmt,
      resetFilters,
      updateData,
      manifest,
      activeVersion,
      isLoadingVersion,
      fetchVersionHistory,
      saveNewVersion,
      restoreVersion,
      filteredStores,
      filteredProducts,
      amOptions,
      acOptions,
      brandOptions,
    ]
  );

  return (
    <DashboardContext.Provider value={contextValue}>
      {children}
    </DashboardContext.Provider>
  );
};

export const useDashboard = () => {
  const context = useContext(DashboardContext);
  if (!context) {
    throw new Error('useDashboard must be used within a DashboardProvider');
  }
  return context;
};
