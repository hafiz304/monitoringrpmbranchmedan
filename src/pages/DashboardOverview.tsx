import React, { useState, useMemo } from 'react';
import { useDashboard } from '../context/DashboardContext';
import { formatRupiah, formatNumber, formatPercent } from '../utils/formatters';
import {
  DollarSign,
  Package,
  Receipt,
  Clock,
  ChevronRight,
  ArrowUpRight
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
  const [brandFilterTab, setBrandFilterTab] = useState<'all' | 'above' | 'below'>('all');

  // Aggregates from actual active dataset
  const brands = Object.values(data.resume_brands);
  const totalActualSales = brands.reduce((a, b) => a + (b.actual_net_sales || 0), 0);
  const totalTargetSales = brands.reduce((a, b) => a + (b.target_net_sales || 0), 0);
  const totalActualQty = brands.reduce((a, b) => a + (b.actual_qty || 0), 0);
  const totalTargetQty = brands.reduce((a, b) => a + (b.target_qty || 0), 0);
  const totalActualStruk = brands.reduce((a, b) => a + (b.actual_struk || 0), 0);
  const totalTargetStruk = brands.reduce((a, b) => a + (b.target_struk || 0), 0);
  const overallSalesAchv = totalTargetSales > 0 ? totalActualSales / totalTargetSales : 0;

  const aboveTfBrands = brands.filter((b) => (b.point || 0) >= data.meta.time_factor);
  const belowTfBrands = brands.filter((b) => (b.point || 0) < data.meta.time_factor);
  const tfPercent = data.meta.time_factor * 100;

  // Filtered brands for Brand Performance list
  const displayedBrands = useMemo(() => {
    let list = [...brands].sort((a, b) => (b.point || 0) - (a.point || 0));
    if (brandFilterTab === 'above') {
      list = list.filter((b) => (b.point || 0) >= data.meta.time_factor);
    } else if (brandFilterTab === 'below') {
      list = list.filter((b) => (b.point || 0) < data.meta.time_factor);
    }
    return list;
  }, [brands, brandFilterTab, data.meta.time_factor]);

  // Actual Brand Point Score vs Time Factor chart data
  const brandPaceData = useMemo(() => {
    return [...brands]
      .sort((a, b) => (b.point || 0) - (a.point || 0))
      .map((b) => ({
        name: b.brand.length > 8 ? `${b.brand.slice(0, 7)}.` : b.brand,
        fullName: b.brand,
        point: Number(((b.point || 0) * 100).toFixed(2)),
        isAbove: (b.point || 0) >= data.meta.time_factor,
      }));
  }, [brands, data.meta.time_factor]);

  const avgPointScore = useMemo(() => {
    if (brands.length === 0) return 0;
    const sum = brands.reduce((acc, b) => acc + (b.point || 0) * 100, 0);
    return sum / brands.length;
  }, [brands]);

  // Donut Chart - Brand Sales Contribution
  const brandColors = ['#D71920', '#005BAA', '#2563EB', '#E11D48', '#0284C7', '#F59E0B', '#10B981', '#8B5CF6', '#EC4899', '#14B8A6'];
  const donutData = useMemo(() => {
    return Object.entries(data.sales_summary.by_brand)
      .map(([bname, stats], idx) => {
        const share = totalActualSales > 0 ? (stats.net_sales / totalActualSales) * 100 : 0;
        return {
          name: bname,
          value: stats.net_sales,
          share: Math.round(share * 10) / 10,
          color: brandColors[idx % brandColors.length],
        };
      })
      .sort((a, b) => b.value - a.value);
  }, [data, totalActualSales]);

  // Top Stores list
  const topStores = useMemo(() => {
    return [...data.stores]
      .sort((a, b) => (b.avg || 0) - (a.avg || 0))
      .slice(0, 4);
  }, [data]);

  return (
    <div className="space-y-6">
      {/* Subtle Loading Skeleton Banner while syncing from Supabase */}
      {isLoadingVersion && (
        <div className="rounded-2xl bg-white border border-slate-200/80 p-3.5 flex items-center gap-3 animate-pulse">
          <div className="w-4 h-4 rounded-full bg-[#D71920]/30" />
          <div className="h-3 w-48 bg-slate-200 rounded" />
        </div>
      )}

      {/* ======================================================== */}
      {/* 1. TOP 4 CLEAN KPI CARDS (1 Primary Red + 3 Crisp White) */}
      {/* ======================================================== */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Card 1: Total Net Sales (Primary Alfamidi Red Card) */}
        <div className="rounded-2xl p-5 text-white shadow-lg shadow-red-500/15 bg-gradient-to-br from-[#D71920] to-[#B51218] relative overflow-hidden flex flex-col justify-between">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-white/85">Total Net Sales</p>
              <h3 className="text-lg sm:text-xl font-black mt-1.5 tracking-tight whitespace-nowrap">
                {formatRupiah(totalActualSales)}
              </h3>
            </div>
            <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-md flex items-center justify-center shrink-0">
              <DollarSign className="w-5 h-5 text-white" />
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-white/20 flex items-center justify-between text-[11px] text-white/90 gap-2">
            <span className="truncate">Target: {formatRupiah(totalTargetSales)}</span>
            <span className="font-extrabold bg-white/25 px-2.5 py-0.5 rounded-full shrink-0">
              {formatPercent(overallSalesAchv)}
            </span>
          </div>
        </div>

        {/* Card 2: Total Qty (Clean White Card with Alfamidi Blue Accent) */}
        <div className="rounded-2xl p-5 bg-white border border-slate-200/80 shadow-2xs hover:shadow-md transition-shadow flex flex-col justify-between">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-500">Total Qty Terjual</p>
              <h3 className="text-xl sm:text-2xl font-black text-slate-900 mt-1.5 tracking-tight">
                {formatNumber(totalActualQty)}{' '}
                <span className="text-xs font-semibold text-slate-400">pcs</span>
              </h3>
            </div>
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#005BAA] border border-blue-100 flex items-center justify-center shrink-0">
              <Package className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500 gap-2">
            <span className="truncate">Target: {formatNumber(totalTargetQty)} pcs</span>
            <span className="font-bold text-[#005BAA] bg-blue-50 px-2.5 py-0.5 rounded-full shrink-0">
              {formatPercent(totalTargetQty > 0 ? totalActualQty / totalTargetQty : 0)}
            </span>
          </div>
        </div>

        {/* Card 3: Total Struk RPM */}
        <div className="rounded-2xl p-5 bg-white border border-slate-200/80 shadow-2xs hover:shadow-md transition-shadow flex flex-col justify-between">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-500">Total Struk RPM</p>
              <h3 className="text-xl sm:text-2xl font-black text-slate-900 mt-1.5 tracking-tight">
                {formatNumber(totalActualStruk)}
              </h3>
            </div>
            <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 border border-slate-200/80 flex items-center justify-center shrink-0">
              <Receipt className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500 gap-2">
            <span className="truncate">Target: {formatNumber(totalTargetStruk)}</span>
            <span className="font-bold text-slate-700 bg-slate-100 px-2.5 py-0.5 rounded-full shrink-0">
              {formatPercent(totalTargetStruk > 0 ? totalActualStruk / totalTargetStruk : 0)}
            </span>
          </div>
        </div>

        {/* Card 4: Time Factor Pace */}
        <div className="rounded-2xl p-5 bg-white border border-slate-200/80 shadow-2xs hover:shadow-md transition-shadow flex flex-col justify-between">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-500">Time Factor Pace</p>
              <h3 className="text-xl sm:text-2xl font-black text-[#D71920] mt-1.5 tracking-tight">
                {tfPercent.toFixed(2)}%
              </h3>
            </div>
            <div className="w-10 h-10 rounded-xl bg-red-50 text-[#D71920] border border-red-100 flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500 gap-2">
            <span className="truncate">Hari ke-{data.meta.hari_ke} dari 7 hari</span>
            <span className="font-bold text-emerald-700 bg-emerald-50 border border-emerald-200/80 px-2.5 py-0.5 rounded-full shrink-0">
              {aboveTfBrands.length}/{brands.length} Lolos TF
            </span>
          </div>
        </div>
      </div>

      {/* ======================================================== */}
      {/* 2. MIDDLE ROW: BRAND PERFORMANCE LIST + POINT SCORE CHART */}
      {/* ======================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Brand Performance List */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-6 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
              <h2 className="text-sm sm:text-base font-extrabold text-slate-900 tracking-tight">
                Performa Brand RPM
              </h2>

              <div className="flex items-center gap-1 text-xs font-semibold text-slate-500 border-b border-slate-100 pb-1 overflow-x-auto scrollbar-none">
                <button
                  onClick={() => setBrandFilterTab('all')}
                  className={`px-3 py-1 rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    brandFilterTab === 'all'
                      ? 'text-[#D71920] font-bold border-b-2 border-[#D71920]'
                      : 'hover:text-slate-800'
                  }`}
                >
                  Semua ({brands.length})
                </button>
                <button
                  onClick={() => setBrandFilterTab('above')}
                  className={`px-3 py-1 rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    brandFilterTab === 'above'
                      ? 'text-[#005BAA] font-bold border-b-2 border-[#005BAA]'
                      : 'hover:text-slate-800'
                  }`}
                >
                  Di Atas TF ({aboveTfBrands.length})
                </button>
                <button
                  onClick={() => setBrandFilterTab('below')}
                  className={`px-3 py-1 rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    brandFilterTab === 'below'
                      ? 'text-rose-600 font-bold border-b-2 border-rose-600'
                      : 'hover:text-slate-800'
                  }`}
                >
                  Di Bawah TF ({belowTfBrands.length})
                </button>
              </div>
            </div>

            {displayedBrands.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl">
                Tidak ada brand pada kategori filter ini.
              </div>
            ) : (
              <div className="space-y-2">
                {displayedBrands.slice(0, 5).map((b) => {
                  const isAbove = (b.point || 0) >= data.meta.time_factor;
                  const pointScore = (b.point || 0) * 100;

                  return (
                    <div
                      key={b.brand}
                      onClick={() => setSelectedBrand(b.brand)}
                      className="flex items-center justify-between p-3 rounded-xl hover:bg-slate-50 border border-transparent hover:border-slate-200/70 transition-all cursor-pointer group gap-2"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center font-black text-xs shrink-0 ${
                            isAbove
                              ? 'bg-blue-50 text-[#005BAA] border border-blue-100'
                              : 'bg-red-50 text-[#D71920] border border-red-100'
                          }`}
                        >
                          {b.brand.slice(0, 2).toUpperCase()}
                        </div>

                        <div className="min-w-0">
                          <h4 className="text-xs font-bold text-slate-800 group-hover:text-[#D71920] transition-colors truncate">
                            {b.brand}
                          </h4>
                          <p className="text-[11px] text-slate-400 mt-0.5 truncate">
                            Actual: {formatRupiah(b.actual_net_sales)} • Target: {formatRupiah(b.target_net_sales)}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <div className="text-right hidden sm:block">
                          <span className="text-xs font-extrabold text-slate-900 block">
                            {pointScore.toFixed(2)} pts
                          </span>
                          <span className="text-[10px] text-slate-400">
                            Qty: {formatNumber(b.actual_qty)} pcs
                          </span>
                        </div>

                        <span
                          className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${
                            isAbove
                              ? 'text-emerald-700 bg-emerald-50 border border-emerald-200/70'
                              : 'text-[#D71920] bg-red-50 border border-red-200/70'
                          }`}
                        >
                          {isAbove ? 'DIATAS TF' : 'DIBAWAH TF'}
                        </span>

                        <ArrowUpRight className="w-4 h-4 text-slate-300 group-hover:text-[#D71920] transition-colors" />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-400">
              Menampilkan {Math.min(5, displayedBrands.length)} dari {displayedBrands.length} brand
            </span>
            <button
              onClick={() => setActiveTab('brand')}
              className="text-[#D71920] font-bold hover:underline flex items-center gap-1 cursor-pointer"
            >
              Lihat Semua Brand <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Right: Actual Brand Point Score vs Time Factor Chart */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-6 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="text-sm sm:text-base font-extrabold text-slate-900 tracking-tight">
                  Point Score vs Time Factor
                </h2>
                <p className="text-[11px] text-slate-400">Perbandingan skor aktual tiap brand RPM</p>
              </div>
              <button
                onClick={() => setActiveTab('timefactor')}
                className="text-xs text-[#005BAA] font-semibold hover:underline shrink-0 cursor-pointer"
              >
                Detail TF
              </button>
            </div>

            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={brandPaceData} margin={{ top: 10, right: 8, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0F172A',
                      borderRadius: '12px',
                      color: '#fff',
                      fontSize: '11px',
                      border: 'none',
                    }}
                    formatter={(val: number) => [`${val.toFixed(2)} pts`, 'Point Score']}
                    labelFormatter={(_, payload) => payload?.[0]?.payload?.fullName || ''}
                  />
                  <ReferenceLine
                    y={tfPercent}
                    stroke="#D71920"
                    strokeDasharray="4 4"
                    strokeWidth={1.5}
                  />
                  <Bar dataKey="point" radius={[6, 6, 0, 0]}>
                    {brandPaceData.map((entry, idx) => (
                      <Cell key={`bar-${idx}`} fill={entry.isAbove ? '#005BAA' : '#D71920'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>
              Rata-rata Point: <strong className="text-slate-900">{avgPointScore.toFixed(2)} pts</strong>
            </span>
            <span className="text-[#D71920] font-bold">Target TF: {tfPercent.toFixed(2)}%</span>
          </div>
        </div>
      </div>

      {/* ======================================================== */}
      {/* 3. BOTTOM ROW: TOP STORES + BRAND CONTRIBUTION DONUT      */}
      {/* ======================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Top Performing Stores */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-6 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4 gap-2">
              <h2 className="text-sm sm:text-base font-extrabold text-slate-900 tracking-tight">
                Toko Performa Unggul
              </h2>
              <button
                onClick={() => setActiveTab('store')}
                className="text-xs text-[#005BAA] font-semibold hover:underline flex items-center gap-0.5 shrink-0 cursor-pointer"
              >
                Lihat {data.meta.total_stores} Toko <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="divide-y divide-slate-100">
              {topStores.map((s) => (
                <div
                  key={s.kode}
                  onClick={() => setSelectedStore(s)}
                  className="py-3 flex items-center justify-between hover:bg-slate-50 px-2 rounded-xl cursor-pointer transition-colors group gap-2"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-[#D71920] to-[#005BAA] p-0.5 shrink-0">
                      <div className="w-full h-full rounded-full bg-white flex items-center justify-center font-bold text-[11px] text-slate-700">
                        {s.kode.slice(0, 2)}
                      </div>
                    </div>

                    <div className="min-w-0">
                      <h4 className="text-xs font-bold text-slate-900 group-hover:text-[#D71920] transition-colors truncate">
                        {s.nama}
                      </h4>
                      <div className="flex items-center gap-1.5 mt-0.5 text-[11px] text-slate-400 font-medium truncate">
                        <span>{s.kode}</span>
                        <span>•</span>
                        <span>AM-{s.am}</span>
                        <span>•</span>
                        <span>AC-{s.ac}</span>
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="text-xs font-black text-slate-900 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200/70">
                      {formatPercent(s.avg)}
                    </span>
                    <span className="text-[10px] text-emerald-600 font-bold block mt-1">
                      {s.above_tf_count}/{brands.length} Lolos TF
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 text-[11px] text-slate-400 text-center">
            Pencapaian dihitung otomatis dari rata-rata {brands.length} brand program RPM
          </div>
        </div>

        {/* Right: Brand Contribution Donut */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-6 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-sm sm:text-base font-extrabold text-slate-900 tracking-tight">
                Kontribusi Penjualan Brand
              </h2>
              <span className="text-[11px] text-slate-400 font-semibold">Periode Aktif</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center pt-2">
              <div className="sm:col-span-6 h-48 w-full flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={donutData}
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={68}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {donutData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(val: number) => [formatRupiah(val), 'Net Sales']}
                      contentStyle={{
                        backgroundColor: '#0F172A',
                        borderRadius: '10px',
                        color: '#fff',
                        fontSize: '11px',
                        border: 'none',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="sm:col-span-6 space-y-1.5 text-xs">
                {donutData.map((entry) => (
                  <div key={entry.name} className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: entry.color }}
                      />
                      <span className="text-slate-600 font-medium truncate">
                        {entry.name}
                      </span>
                    </div>
                    <span className="font-extrabold text-slate-900 shrink-0">
                      {entry.share}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Total Omset Aktual:</span>
            <strong className="text-slate-900">{formatRupiah(totalActualSales)}</strong>
          </div>
        </div>
      </div>
    </div>
  );
};
