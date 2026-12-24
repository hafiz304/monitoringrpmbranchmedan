import React, { useState, useMemo } from 'react';
import { useDashboard } from '../context/DashboardContext';
import { useTheme } from '../context/ThemeContext';
import { formatRupiah, formatNumber, formatPercent } from '../utils/formatters';
import { exportDashboardPDF, exportCleanedExcel } from '../utils/exportUtils';
import {
  ArrowUpRight,
  FileText,
  FileSpreadsheet,
  Calendar,
  Clock,
  TrendingUp,
  Plus,
  Database,
  Users
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  ReferenceLine
} from 'recharts';

export const DashboardOverview: React.FC = () => {
  const { data, setSelectedBrand, setSelectedStore, setActiveTab, isLoadingVersion } = useDashboard();
  const { isDark } = useTheme();
  const [brandFilterTab, setBrandFilterTab] = useState<'all' | 'above' | 'below'>('all');
  const [activeKpiCard, setActiveKpiCard] = useState<'sales' | 'qty' | 'struk' | 'tf'>('sales');
  const [activeExport, setActiveExport] = useState<'pdf' | 'excel'>('pdf');

  // Aggregates from actual active dataset
  const brands = Object.values(data.resume_brands);
  const totalActualSales = brands.reduce((a, b) => a + (b.actual_net_sales || 0), 0);
  const totalTargetSales = brands.reduce((a, b) => a + (b.target_net_sales || 0), 0);
  const totalActualQty = brands.reduce((a, b) => a + (b.actual_qty || 0), 0);
  const totalTargetQty = brands.reduce((a, b) => a + (b.target_qty || 0), 0);
  const totalActualStruk = brands.reduce((a, b) => a + (b.actual_struk || 0), 0);
  const totalTargetStruk = brands.reduce((a, b) => a + (b.target_struk || 0), 0);
  const overallSalesAchv = totalTargetSales > 0 ? totalActualSales / totalTargetSales : 0;
  const overallSalesPct = Math.min(100, Math.max(0, Math.round(overallSalesAchv * 100)));

  const aboveTfBrands = brands.filter((b) => (b.point || 0) >= data.meta.time_factor);
  const belowTfBrands = brands.filter((b) => (b.point || 0) < data.meta.time_factor);
  const tfPercent = data.meta.time_factor * 100;
  const cleanPeriod = data.meta.period.replace('MONITORING RPM PERIODE ', '').trim();

  // Filtered brands
  const displayedBrands = useMemo(() => {
    let list = [...brands].sort((a, b) => (b.point || 0) - (a.point || 0));
    if (brandFilterTab === 'above') {
      list = list.filter((b) => (b.point || 0) >= data.meta.time_factor);
    } else if (brandFilterTab === 'below') {
      list = list.filter((b) => (b.point || 0) < data.meta.time_factor);
    }
    return list;
  }, [brands, brandFilterTab, data.meta.time_factor]);

  // Capsule Bar Chart Data (matching Project Analytics pill bars)
  const brandPaceData = useMemo(() => {
    return [...brands]
      .sort((a, b) => (b.point || 0) - (a.point || 0))
      .map((b) => ({
        name: b.brand.length > 6 ? `${b.brand.slice(0, 5)}.` : b.brand,
        fullName: b.brand,
        point: Number(((b.point || 0) * 100).toFixed(2)),
        isAbove: (b.point || 0) >= data.meta.time_factor,
      }));
  }, [brands, data.meta.time_factor]);

  // Semicircular Gauge Data (matching 41% Project Ended arc gauge)
  const gaugeData = useMemo(() => {
    const achieved = overallSalesPct;
    const remaining = Math.max(0, 100 - achieved);
    return [
      { name: 'Tercapai', value: achieved, color: '#D71920' },
      { name: 'Target TF', value: Math.max(0, Math.min(remaining, Math.round(tfPercent) - achieved)), color: '#005BAA' },
      { name: 'Sisa Target', value: Math.max(0, 100 - Math.max(achieved, Math.round(tfPercent))), color: '#E2E8F0' },
    ].filter((item) => item.value > 0);
  }, [overallSalesPct, tfPercent]);

  // Top Stores
  const topStores = useMemo(() => {
    return [...data.stores]
      .sort((a, b) => (b.avg || 0) - (a.avg || 0))
      .slice(0, 4);
  }, [data]);

  return (
    <div className="space-y-5">
      {/* Loading Skeleton Banner while syncing from Supabase */}
      {isLoadingVersion && (
        <div className="rounded-2xl bg-white border border-slate-200/80 p-3 flex items-center gap-3 animate-pulse">
          <div className="w-3.5 h-3.5 rounded-full bg-[#D71920]/40" />
          <div className="h-3 w-48 bg-slate-200 rounded" />
        </div>
      )}

      {/* ======================================================== */}
      {/* HERO HEADER ROW (matching reference "Dashboard" header)  */}
      {/* ======================================================== */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Dashboard
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Ringkasan performa RPM Alfamidi Branch Medan • Periode {cleanPeriod}
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              setActiveExport('pdf');
              exportDashboardPDF(data);
            }}
            className={`px-4 py-2.5 rounded-full text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              activeExport === 'pdf'
                ? 'bg-gradient-to-r from-[#D71920] to-[#B51218] hover:opacity-95 text-white shadow-md shadow-red-500/20'
                : 'bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 shadow-2xs'
            }`}
          >
            <FileText className={`w-3.5 h-3.5 ${activeExport === 'pdf' ? 'text-white' : 'text-[#D71920]'}`} />
            <span>Export PDF</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveExport('excel');
              exportCleanedExcel(data);
            }}
            className={`px-4 py-2.5 rounded-full text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              activeExport === 'excel'
                ? 'bg-gradient-to-r from-[#D71920] to-[#B51218] hover:opacity-95 text-white shadow-md shadow-red-500/20'
                : 'bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 shadow-2xs'
            }`}
          >
            <FileSpreadsheet className={`w-3.5 h-3.5 ${activeExport === 'excel' ? 'text-white' : 'text-emerald-600'}`} />
            <span>Export Excel</span>
          </button>
        </div>
      </div>

      {/* ======================================================== */}
      {/* ROW 1: 4 KPI CARDS (Active Red Moves on Click)           */}
      {/* ======================================================== */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[
          {
            id: 'sales' as const,
            title: 'Total Net Sales',
            targetTab: 'sales' as const,
            value: formatRupiah(totalActualSales),
            unit: '',
            badgeText: formatPercent(overallSalesAchv),
            badgeClass: 'bg-red-50 dark:bg-red-950/60 text-[#D71920] dark:text-red-300',
            subText: `dari target ${formatRupiah(totalTargetSales)}`,
          },
          {
            id: 'qty' as const,
            title: 'Total Qty Terjual',
            targetTab: 'product' as const,
            value: formatNumber(totalActualQty),
            unit: 'pcs',
            badgeText: formatPercent(totalTargetQty > 0 ? totalActualQty / totalTargetQty : 0),
            badgeClass: 'bg-blue-50 dark:bg-blue-950/60 text-[#005BAA] dark:text-blue-300',
            subText: `Target: ${formatNumber(totalTargetQty)} pcs`,
          },
          {
            id: 'struk' as const,
            title: 'Total Struk RPM',
            targetTab: 'store' as const,
            value: formatNumber(totalActualStruk),
            unit: '',
            badgeText: formatPercent(totalTargetStruk > 0 ? totalActualStruk / totalTargetStruk : 0),
            badgeClass: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300',
            subText: `Target: ${formatNumber(totalTargetStruk)}`,
          },
          {
            id: 'tf' as const,
            title: 'Brand Lolos TF',
            targetTab: 'timefactor' as const,
            value: `${aboveTfBrands.length} / ${brands.length}`,
            unit: '',
            badgeText: `TF ${tfPercent.toFixed(1)}%`,
            badgeClass: 'bg-red-50 dark:bg-red-950/60 text-[#D71920] dark:text-red-300',
            subText: `Hari ke-${data.meta.hari_ke} dari 7 hari`,
          },
        ].map((card) => {
          const isActive = activeKpiCard === card.id;
          return (
            <div
              key={card.id}
              onClick={() => {
                if (isActive) {
                  setActiveTab(card.targetTab);
                } else {
                  setActiveKpiCard(card.id);
                }
              }}
              className={`rounded-3xl p-5 flex flex-col justify-between cursor-pointer transition-all ${
                isActive
                  ? 'text-white bg-gradient-to-br from-[#D71920] via-[#C1121F] to-[#991B1B] shadow-lg shadow-red-500/15 hover:translate-y-[-2px]'
                  : 'bg-white dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700/80 shadow-2xs hover:border-slate-300 dark:hover:border-slate-600'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className={`text-xs font-semibold ${isActive ? 'text-white/90' : 'text-slate-600 dark:text-slate-300'}`}>
                  {card.title}
                </p>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveKpiCard(card.id);
                    setActiveTab(card.targetTab);
                  }}
                  title={`Lihat detail ${card.title}`}
                  aria-label={`Lihat detail ${card.title}`}
                  className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-transform cursor-pointer ${
                    isActive
                      ? 'bg-white text-[#D71920] shadow-xs hover:scale-105'
                      : 'border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'
                  }`}
                >
                  <ArrowUpRight className="w-4 h-4" />
                </button>
              </div>
              <h3
                className={`text-xl sm:text-2xl font-black mt-3 tracking-tight whitespace-nowrap ${
                  isActive ? 'text-white' : 'text-slate-900 dark:text-white'
                }`}
              >
                {card.value}
                {card.unit && (
                  <span className={`text-xs font-semibold ml-1 ${isActive ? 'text-white/80' : 'text-slate-400'}`}>
                    {card.unit}
                  </span>
                )}
              </h3>
              <div className={`mt-3 flex items-center gap-2 text-[11px] ${isActive ? 'text-white/90' : 'text-slate-500 dark:text-slate-400'}`}>
                <span className={`px-2 py-0.5 rounded-md font-bold ${isActive ? 'bg-white/20 text-white' : card.badgeClass}`}>
                  {card.badgeText}
                </span>
                <span className="truncate">{card.subText}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* ======================================================== */}
      {/* ROW 2: 3-COLUMN BENTO (Analytics + Periode + Brand List) */}
      {/* ======================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left (5 cols): Pill-Bar Brand Analytics */}
        <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200/80 p-5 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">Analitik Brand RPM</h2>
              <p className="text-[11px] text-slate-400">Point Score per brand vs Time Factor</p>
            </div>
            <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-red-50 text-[#D71920]">
              TF {tfPercent.toFixed(1)}%
            </span>
          </div>

          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={brandPaceData} margin={{ top: 10, right: 6, left: -24, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDark ? '#334155' : '#F1F5F9'} />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: isDark ? '#94A3B8' : '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: isDark ? '#94A3B8' : '#94A3B8' }} axisLine={false} tickLine={false} />
                <Tooltip
                  cursor={{ fill: isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(15, 23, 42, 0.04)' }}
                  contentStyle={{
                    backgroundColor: isDark ? '#1E293B' : '#FFFFFF',
                    borderRadius: '12px',
                    color: isDark ? '#F8FAFC' : '#0F172A',
                    fontSize: '12px',
                    border: isDark ? '1px solid #334155' : '1px solid #E2E8F0',
                    boxShadow: '0 10px 25px -5px rgba(15, 23, 42, 0.25)',
                  }}
                  labelStyle={{ color: isDark ? '#F8FAFC' : '#0F172A', fontWeight: 700, marginBottom: '2px' }}
                  itemStyle={{ color: isDark ? '#CBD5E1' : '#334155', fontWeight: 600 }}
                  formatter={(val: number) => [`${val.toFixed(2)} pts`, 'Point Score']}
                  labelFormatter={(_, payload) => payload?.[0]?.payload?.fullName || ''}
                />
                <ReferenceLine y={tfPercent} stroke="#D71920" strokeDasharray="4 4" strokeWidth={1.5} />
                <Bar dataKey="point" radius={[12, 12, 12, 12]} maxBarSize={32}>
                  {brandPaceData.map((entry, idx) => (
                    <Cell key={`bar-${idx}`} fill={entry.isAbove ? '#005BAA' : '#D71920'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Middle (3 cols): Periode & Time Factor Card (matching Meeting card) */}
        <div className="lg:col-span-3 bg-white rounded-3xl border border-slate-200/80 p-5 shadow-2xs flex flex-col justify-between">
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              Periode Berjalan
            </span>
            <h3 className="text-lg font-black text-[#005BAA] mt-2 leading-snug">
              {cleanPeriod}
            </h3>
            <div className="mt-3 space-y-1.5 text-xs text-slate-500">
              <p className="flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#D71920]" />
                <span>Hari ke-{data.meta.hari_ke} dari 7 hari</span>
              </p>
              <p className="flex items-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
                <span>{data.meta.total_stores} Toko Aktif</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setActiveTab('timefactor')}
            className="mt-5 w-full py-2.5 px-4 rounded-full bg-[#005BAA] hover:bg-blue-800 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm transition-colors cursor-pointer"
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Monitor Time Factor</span>
          </button>
        </div>

        {/* Right (4 cols): Brand List Card (matching right task list) */}
        <div className="lg:col-span-4 bg-white rounded-3xl border border-slate-200/80 p-5 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="text-sm font-extrabold text-slate-900">Brand Program RPM</h2>
              <button
                type="button"
                onClick={() => setActiveTab('brand')}
                className="px-2.5 py-1 rounded-full border border-slate-200 text-[11px] font-bold text-slate-700 hover:bg-slate-50 flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3 h-3" /> Semua
              </button>
            </div>

            <div className="flex items-center gap-1 mb-3 text-[11px]">
              {(['all', 'above', 'below'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setBrandFilterTab(tab)}
                  className={`px-2.5 py-1 rounded-full font-semibold transition-colors cursor-pointer ${
                    brandFilterTab === tab
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                  }`}
                >
                  {tab === 'all' ? `Semua (${brands.length})` : tab === 'above' ? `Lolos (${aboveTfBrands.length})` : `Kurang (${belowTfBrands.length})`}
                </button>
              ))}
            </div>

            <div className="space-y-2">
              {displayedBrands.slice(0, 4).map((b) => {
                const isAbove = (b.point || 0) >= data.meta.time_factor;
                return (
                  <div
                    key={b.brand}
                    onClick={() => setSelectedBrand(b.brand)}
                    className="flex items-center justify-between p-2 rounded-xl hover:bg-slate-50 transition-colors cursor-pointer gap-2"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`w-8 h-8 rounded-xl flex items-center justify-center font-black text-[11px] shrink-0 ${
                          isAbove ? 'bg-blue-50 text-[#005BAA]' : 'bg-red-50 text-[#D71920]'
                        }`}
                      >
                        {b.brand.slice(0, 2).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-800 truncate">{b.brand}</p>
                        <p className="text-[10px] text-slate-400 truncate">
                          {formatRupiah(b.actual_net_sales)}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`text-[11px] font-extrabold shrink-0 ${
                        isAbove ? 'text-emerald-600' : 'text-[#D71920]'
                      }`}
                    >
                      {((b.point || 0) * 100).toFixed(1)} pts
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* ======================================================== */}
      {/* ROW 3: 3-COLUMN BENTO (Top Stores + Arc Gauge + Dark Card) */}
      {/* ======================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left (5 cols): Toko Performa Unggul */}
        <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200/80 p-5 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="text-sm font-extrabold text-slate-900">Toko Performa Unggul</h2>
              <button
                type="button"
                onClick={() => setActiveTab('store')}
                className="px-2.5 py-1 rounded-full border border-slate-200 text-[11px] font-bold text-slate-700 hover:bg-slate-50 flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3 h-3" /> {data.meta.total_stores} Toko
              </button>
            </div>

            <div className="space-y-2.5">
              {topStores.map((s) => {
                const isGood = s.above_tf_count >= Math.ceil(brands.length / 2);
                return (
                  <div
                    key={s.kode}
                    onClick={() => setSelectedStore(s)}
                    className="flex items-center justify-between p-2 rounded-xl hover:bg-slate-50 cursor-pointer transition-colors gap-2"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-[#D71920] to-[#005BAA] p-0.5 shrink-0">
                        <div className="w-full h-full rounded-full bg-white flex items-center justify-center font-bold text-[10px] text-slate-800">
                          {s.kode.slice(0, 2)}
                        </div>
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 truncate">{s.nama}</p>
                        <p className="text-[10px] text-slate-400 truncate">
                          {s.kode} • AM-{s.am}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`text-[10px] font-bold px-2.5 py-1 rounded-full shrink-0 ${
                        isGood ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {formatPercent(s.avg)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Middle (4 cols): Semicircular Gauge Card (matching 41% Project Ended) */}
        <div className="lg:col-span-4 bg-white rounded-3xl border border-slate-200/80 p-5 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-slate-900">Pencapaian Sales RPM</h2>
            <span className="text-[11px] font-semibold text-slate-400">vs Target</span>
          </div>

          <div className="relative h-40 w-full flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={gaugeData}
                  cx="50%"
                  cy="78%"
                  startAngle={180}
                  endAngle={0}
                  innerRadius={58}
                  outerRadius={82}
                  paddingAngle={2}
                  dataKey="value"
                  stroke="none"
                >
                  {gaugeData.map((entry, idx) => (
                    <Cell key={`gauge-${idx}`} fill={entry.color} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute bottom-4 text-center pointer-events-none">
              <p className="text-3xl font-black text-slate-900 leading-none">{overallSalesPct}%</p>
              <p className="text-[10px] font-semibold text-slate-400 mt-1">Sales Tercapai</p>
            </div>
          </div>

          <div className="flex items-center justify-center gap-4 text-[11px] text-slate-600 pt-1">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#D71920]" />
              Tercapai
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#005BAA]" />
              Target TF
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-slate-200" />
              Sisa
            </span>
          </div>
        </div>

        {/* Right (3 cols): Dark Gradient Time Factor Tracker Card (matching Time Tracker) */}
        <div className="lg:col-span-3 rounded-3xl p-5 text-white bg-gradient-to-br from-[#0F172A] via-[#1E293B] to-[#005BAA] relative overflow-hidden shadow-lg shadow-slate-900/15 flex flex-col justify-between">
          <div className="absolute -right-8 -bottom-8 w-32 h-32 rounded-full bg-[#D71920]/30 blur-2xl pointer-events-none" />
          <div>
            <p className="text-xs font-semibold text-slate-300">Time Factor Pace</p>
            <p className="text-3xl font-black tracking-tight mt-3">
              {tfPercent.toFixed(2)}%
            </p>
            <p className="text-[11px] text-slate-300 mt-1">
              Hari ke-{data.meta.hari_ke} dari 7 hari
            </p>
          </div>

          <div className="mt-5 flex items-center gap-2.5 relative z-10">
            <button
              type="button"
              onClick={() => setActiveTab('acam')}
              className="flex-1 py-2 px-3 rounded-full bg-white text-slate-900 hover:bg-slate-100 text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              title="Lihat AC-AM Matrix"
            >
              <Users className="w-3.5 h-3.5 text-[#005BAA]" />
              <span>AC-AM</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('datamgmt')}
              className="w-9 h-9 rounded-full bg-[#D71920] hover:bg-[#B51218] text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
              title="Data Management"
              aria-label="Data Management"
            >
              <Database className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
