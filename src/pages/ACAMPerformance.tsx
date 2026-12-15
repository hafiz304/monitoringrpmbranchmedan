import React, { useState, useMemo } from 'react';
import { useDashboard } from '../context/DashboardContext';
import { formatRupiah, formatNumber, formatPercent } from '../utils/formatters';
import { computeDynamicAmRanking, getAmBrandValue } from '../utils/amRanking';
import {
  Users,
  Award,
  BarChart3,
  Trophy,
  ArrowUp,
  ArrowDown,
  Minus,
  CheckCircle2,
  AlertCircle,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';

export const ACAMPerformance: React.FC = () => {
  const { data } = useDashboard();

  const brands = useMemo(() => {
    return data.meta.brands && data.meta.brands.length > 0
      ? data.meta.brands
      : Object.keys(data.resume_brands);
  }, [data]);

  const [selectedBrandFilter, setSelectedBrandFilter] = useState<string>('');
  const [rankingScope, setRankingScope] = useState<'overall' | 'brand'>('overall');
  const [activeAmDetail, setActiveAmDetail] = useState<string | null>(null);
  const [selectedRoleTab, setSelectedRoleTab] = useState<'AM' | 'AC'>('AM');

  const activeBrand = useMemo(() => {
    if (selectedBrandFilter && brands.includes(selectedBrandFilter)) {
      return selectedBrandFilter;
    }
    return brands[0] || '';
  }, [selectedBrandFilter, brands]);

  // Dynamic AM Ranking computed from actual scores (descending, competition ranking)
  const dynamicAmRanking = useMemo(() => {
    return computeDynamicAmRanking(
      data.resume_am_ranking,
      brands,
      data.meta.time_factor,
      rankingScope === 'brand' ? activeBrand : undefined
    );
  }, [data.resume_am_ranking, brands, data.meta.time_factor, rankingScope, activeBrand]);

  const maxAmScore = useMemo(() => {
    if (dynamicAmRanking.length === 0) return 100;
    return Math.max(100, ...dynamicAmRanking.map((a) => a.overallScorePercent));
  }, [dynamicAmRanking]);

  // Current brand AM rows (Area Managers)
  const currentBrandAmRows = useMemo(() => {
    return data.acam_data[activeBrand] || [];
  }, [data, activeBrand]);

  // Current brand AC rows (Area Coordinators)
  const currentBrandAcRows = useMemo(() => {
    return data.ac_brand_data?.[activeBrand] || [];
  }, [data, activeBrand]);

  // AC Ranking list from RESUME
  const acResumeList = data.resume_ac_ranking;

  // Helper to map and format AM names safely without duplicating prefixes or showing numeric placeholders
  const formatAmName = (name: string | undefined | null, index?: number) => {
    if (!name) return 'AM';
    let str = String(name).trim();
    if (/^\d+$/.test(str)) {
      const idx = parseInt(str, 10) - 1;
      const uniqueAms = Array.from(new Set(data.stores.map((s) => s.am).filter((s) => s && !/^\d+$/.test(s))));
      if (uniqueAms[idx]) {
        str = uniqueAms[idx];
      } else if (index !== undefined && uniqueAms[index]) {
        str = uniqueAms[index];
      }
    }
    str = str.replace(/^AM\s*[-.:]?\s*/i, '').trim();
    return `AM ${str}`;
  };

  // Helper to map and format AC names safely without duplicating prefixes or showing numeric placeholders
  const formatAcName = (name: string | undefined | null, index?: number) => {
    if (!name) return 'AC';
    let str = String(name).trim();
    if (/^\d+$/.test(str)) {
      const idx = parseInt(str, 10) - 1;
      const uniqueAcs = Array.from(new Set(data.stores.map((s) => s.ac).filter((s) => s && !/^\d+$/.test(s))));
      if (uniqueAcs[idx]) {
        str = uniqueAcs[idx];
      } else if (index !== undefined && uniqueAcs[index]) {
        str = uniqueAcs[index];
      }
    }
    str = str.replace(/^AC\s*[-.:]?\s*/i, '').trim();
    return `AC ${str}`;
  };

  // Chart data for AM comparison in current brand
  const chartData = currentBrandAmRows.map((am, idx) => ({
    name: formatAmName(am.am, idx),
    actualSales: (am.actual_net_sales || 0) / 1_000_000,
    targetSales: (am.target_net_sales || 0) / 1_000_000,
    point: (am.point || 0) * 100,
    dsi: am.dsi || 0,
  }));

  const tfPercent = data.meta.time_factor * 100;

  return (
    <div className="space-y-6">
      {/* Page Header & Brand Selector */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight">
            AC - AM Performance Monitoring
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Evaluasi pencapaian target, Point Score, Stock, ASQ, dan DSI Area Manager &amp; Area Coordinator
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <label htmlFor="acam-brand-select" className="text-xs font-bold text-slate-600 whitespace-nowrap">
            Pilih Brand:
          </label>
          <select
            id="acam-brand-select"
            value={activeBrand}
            onChange={(e) => setSelectedBrandFilter(e.target.value)}
            className="text-xs py-2 px-3 rounded-xl border border-slate-200 bg-slate-50 font-bold text-[#D71920] shadow-2xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#D71920]/20 focus:border-[#D71920] cursor-pointer"
          >
            {brands.map((b) => (
              <option key={b} value={b}>
                Brand {b}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Dynamic Leaderboard: Ranking Keseluruhan 5 Area Manager (AM) */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-6 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
          <div>
            <h2 className="text-sm sm:text-base font-extrabold text-slate-900 flex items-center gap-2">
              <span className="w-8 h-8 rounded-xl bg-red-50 text-[#D71920] flex items-center justify-center shrink-0">
                <Trophy className="w-4 h-4" />
              </span>
              <span>
                Ranking Keseluruhan {dynamicAmRanking.length} Area Manager (AM)
              </span>
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Peringkat dihitung otomatis (descending) berdasarkan rata-rata skor performa aktual {rankingScope === 'overall' ? `seluruh ${brands.length} brand` : `Brand ${activeBrand}`} • Target TF: <strong className="text-slate-700">{tfPercent.toFixed(2)}%</strong>
            </p>
          </div>

          {/* Scope Switcher: Overall vs Selected Brand */}
          <div className="inline-flex rounded-xl border border-slate-200 p-1 bg-slate-50 text-xs self-start sm:self-auto shrink-0">
            <button
              type="button"
              onClick={() => setRankingScope('overall')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                rankingScope === 'overall'
                  ? 'bg-white text-[#D71920] shadow-2xs border border-slate-200/80'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              Semua Brand ({brands.length})
            </button>
            <button
              type="button"
              onClick={() => setRankingScope('brand')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                rankingScope === 'brand'
                  ? 'bg-white text-[#005BAA] shadow-2xs border border-slate-200/80'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              Brand {activeBrand}
            </button>
          </div>
        </div>

        {/* Horizontal Leaderboard Rows */}
        {dynamicAmRanking.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl">
            Belum ada data Area Manager yang tersedia.
          </div>
        ) : (
          <div className="space-y-3">
            {dynamicAmRanking.map((am, idx) => {
              const isFirst = am.computedRank === 1;
              const isExpanded = activeAmDetail === am.am;
              const isAboveTf = am.overallScore >= data.meta.time_factor;
              const barWidth = Math.min(100, Math.max(4, (am.overallScorePercent / maxAmScore) * 100));
              const tfMarkerPos = Math.min(100, Math.max(0, (tfPercent / maxAmScore) * 100));

              return (
                <div
                  key={am.am}
                  className={`rounded-2xl border transition-all overflow-hidden ${
                    isFirst
                      ? 'border-red-200 bg-gradient-to-r from-red-50/60 via-white to-amber-50/40 shadow-xs'
                      : isExpanded
                      ? 'border-blue-200 bg-blue-50/20'
                      : 'border-slate-200/80 bg-white hover:border-slate-300'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setActiveAmDetail(isExpanded ? null : am.am)}
                    className="w-full p-3.5 sm:p-4 text-left cursor-pointer"
                  >
                    <div className="flex flex-col md:flex-row md:items-center gap-3 md:gap-4">
                      {/* Rank Badge & AM Identity */}
                      <div className="flex items-center justify-between md:justify-start gap-3 md:w-56 shrink-0">
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`w-9 h-9 rounded-xl flex items-center justify-center font-black text-sm shrink-0 shadow-2xs ${
                              isFirst
                                ? 'bg-[#D71920] text-white'
                                : am.computedRank === 2
                                ? 'bg-[#005BAA] text-white'
                                : am.computedRank === 3
                                ? 'bg-slate-800 text-white'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            #{am.computedRank}
                          </div>

                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-sm font-extrabold text-slate-900 truncate">
                                {formatAmName(am.am, idx)}
                              </span>
                              {isFirst && (
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200">
                                  <Award className="w-3 h-3" /> Top AM
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-2 mt-0.5 text-[11px] text-slate-500">
                              <span>
                                {am.aboveTfCount}/{am.totalBrandsEvaluated} Brand &ge; TF
                              </span>
                              {typeof am.rankDelta === 'number' && am.rankDelta !== 0 ? (
                                <span
                                  className={`inline-flex items-center gap-0.5 font-bold ${
                                    am.rankDelta > 0 ? 'text-emerald-600' : 'text-rose-600'
                                  }`}
                                  title="Perubahan posisi dibanding urutan awal"
                                >
                                  {am.rankDelta > 0 ? (
                                    <ArrowUp className="w-3 h-3" />
                                  ) : (
                                    <ArrowDown className="w-3 h-3" />
                                  )}
                                  {Math.abs(am.rankDelta)}
                                </span>
                              ) : (
                                <span className="inline-flex items-center text-slate-400" title="Posisi tetap">
                                  <Minus className="w-3 h-3" />
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Mobile Score Pill */}
                        <div className="md:hidden text-right shrink-0">
                          <span
                            className={`text-base font-black ${
                              isAboveTf ? 'text-emerald-600' : 'text-[#D71920]'
                            }`}
                          >
                            {am.overallScorePercent.toFixed(2)}%
                          </span>
                        </div>
                      </div>

                      {/* Horizontal Comparison Bar */}
                      <div className="flex-1 min-w-0">
                        <div className="relative h-3 w-full bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${
                              isFirst
                                ? 'bg-gradient-to-r from-[#D71920] to-rose-500'
                                : isAboveTf
                                ? 'bg-gradient-to-r from-[#005BAA] to-blue-500'
                                : 'bg-slate-400'
                            }`}
                            style={{ width: `${barWidth}%` }}
                          />
                          {/* Time Factor Benchmark Line */}
                          <div
                            className="absolute top-0 bottom-0 w-0.5 bg-slate-900/60 z-10"
                            style={{ left: `${tfMarkerPos}%` }}
                            title={`Time Factor Target: ${tfPercent.toFixed(2)}%`}
                          />
                        </div>
                        <div className="flex items-center justify-between mt-1.5 text-[10px] text-slate-400">
                          <span>0%</span>
                          <span className="font-semibold text-slate-500">
                            Target TF: {tfPercent.toFixed(1)}%
                          </span>
                          <span>{maxAmScore.toFixed(0)}%</span>
                        </div>
                      </div>

                      {/* Desktop Score & Status Badge */}
                      <div className="hidden md:flex items-center gap-3 shrink-0">
                        <div className="text-right w-24">
                          <span className="text-base font-black text-slate-900 block">
                            {am.overallScorePercent.toFixed(2)}%
                          </span>
                          <span className="text-[10px] font-semibold text-slate-400">
                            Skor Rata-rata
                          </span>
                        </div>

                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                            isAboveTf
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-rose-50 text-[#D71920] border border-rose-200'
                          }`}
                        >
                          {isAboveTf ? (
                            <CheckCircle2 className="w-3 h-3" />
                          ) : (
                            <AlertCircle className="w-3 h-3" />
                          )}
                          {isAboveTf ? 'DIATAS TF' : 'DIBAWAH TF'}
                        </span>

                        {isExpanded ? (
                          <ChevronUp className="w-4 h-4 text-slate-400" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-slate-400" />
                        )}
                      </div>
                    </div>
                  </button>

                  {/* Expandable Per-Brand Breakdown */}
                  {isExpanded && (
                    <div className="px-4 pb-4 pt-2 border-t border-slate-100 bg-slate-50/60">
                      <p className="text-[11px] font-bold text-slate-600 mb-2.5 uppercase tracking-wider">
                        Rincian Pencapaian per Brand – {formatAmName(am.am, idx)}
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
                        {brands.map((b) => {
                          const val = getAmBrandValue(am, b);
                          const brandAbove = val !== null && val >= data.meta.time_factor;
                          return (
                            <div
                              key={b}
                              className={`p-2.5 rounded-xl border text-center ${
                                brandAbove
                                  ? 'bg-emerald-50/70 border-emerald-200'
                                  : 'bg-white border-slate-200'
                              }`}
                            >
                              <p className="text-[10px] font-bold text-slate-500 truncate">{b}</p>
                              <p
                                className={`text-xs font-black mt-0.5 ${
                                  brandAbove ? 'text-emerald-700' : 'text-slate-800'
                                }`}
                              >
                                {formatPercent(val)}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Target vs Actual Chart per AM for Selected Brand */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-[#D71920]" />
              Perbandingan Target vs Actual Net Sales AM – Brand {activeBrand}
            </h2>
            <p className="text-xs text-slate-500">Angka dalam satuan Juta Rupiah</p>
          </div>
          <span className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 self-start sm:self-auto">
            Data Sheet: AC-AM {activeBrand}
          </span>
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 10, right: 16, left: 0, bottom: 16 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} tickFormatter={(val) => `Rp ${val}M`} />
              <Tooltip
                formatter={(val: number, name: string) => [
                  `Rp ${val.toFixed(2)} Juta`,
                  name === 'actualSales' ? 'Aktual' : 'Target',
                ]}
                contentStyle={{ backgroundColor: '#fff', borderRadius: '12px', border: '1px solid #E2E8F0', fontSize: '12px' }}
              />
              <Legend verticalAlign="top" align="right" wrapperStyle={{ fontSize: 11, paddingBottom: 10 }} />
              <Bar dataKey="targetSales" name="Target Net Sales" fill="#CBD5E1" radius={[6, 6, 0, 0]} />
              <Bar dataKey="actualSales" name="Aktual Net Sales" fill="#D71920" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* AM & AC Detail Table for Selected Brand */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <div>
            <h2 className="text-sm font-bold text-slate-800">
              {selectedRoleTab === 'AM'
                ? `Tabel Performa Area Manager (AM) – Brand ${activeBrand}`
                : `Tabel Performa Area Coordinator (AC) – Brand ${activeBrand}`}
            </h2>
            <p className="text-xs text-slate-500">
              {selectedRoleTab === 'AM'
                ? `Data performa ${currentBrandAmRows.length} Area Manager pada brand ${activeBrand}`
                : `Data performa ${currentBrandAcRows.length} Area Coordinator pada brand ${activeBrand}`}
            </p>
          </div>

          {/* Toggle Role Tab */}
          <div className="inline-flex rounded-xl border border-slate-200 p-1 bg-slate-50 text-xs self-start sm:self-auto">
            <button
              onClick={() => setSelectedRoleTab('AM')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                selectedRoleTab === 'AM'
                  ? 'bg-white text-[#D71920] shadow-2xs border border-slate-200/80'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              Area Manager ({currentBrandAmRows.length})
            </button>
            <button
              onClick={() => setSelectedRoleTab('AC')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                selectedRoleTab === 'AC'
                  ? 'bg-white text-[#005BAA] shadow-2xs border border-slate-200/80'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              Area Coordinator ({currentBrandAcRows.length})
            </button>
          </div>
        </div>

        {selectedRoleTab === 'AM' ? (
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-xs text-left whitespace-nowrap">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                <tr>
                  <th className="py-2.5 px-3">No</th>
                  <th className="py-2.5 px-3">Area Manager (AM)</th>
                  <th className="py-2.5 px-3">∑Store - JTJ</th>
                  <th className="py-2.5 px-3 text-right">Actual Sales</th>
                  <th className="py-2.5 px-3 text-right">Target Sales</th>
                  <th className="py-2.5 px-3 text-right">Achv Sales</th>
                  <th className="py-2.5 px-3 text-right">Actual Qty</th>
                  <th className="py-2.5 px-3 text-right">Target Qty</th>
                  <th className="py-2.5 px-3 text-right">Achv Qty</th>
                  <th className="py-2.5 px-3 text-right">Point Score</th>
                  <th className="py-2.5 px-3 text-right">Stock (pcs)</th>
                  <th className="py-2.5 px-3 text-right">ASQ (pcs/hari)</th>
                  <th className="py-2.5 px-3 text-right">DSI (hari)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {currentBrandAmRows.map((am, idx) => (
                  <tr key={am.am} className="hover:bg-slate-50 transition-colors">
                    <td className="py-2.5 px-3 font-semibold text-slate-500">{am.no}</td>
                    <td className="py-2.5 px-3 font-bold text-slate-900">{formatAmName(am.am, idx)}</td>
                    <td className="py-2.5 px-3 text-slate-600 font-mono">{am.store_ratio}</td>
                    <td className="py-2.5 px-3 font-bold text-slate-800 text-right">{formatRupiah(am.actual_net_sales)}</td>
                    <td className="py-2.5 px-3 text-slate-500 text-right">{formatRupiah(am.target_net_sales)}</td>
                    <td className="py-2.5 px-3 font-semibold text-slate-800 text-right">{formatPercent(am.acv_net_sales)}</td>
                    <td className="py-2.5 px-3 text-slate-700 text-right">{formatNumber(am.actual_qty)}</td>
                    <td className="py-2.5 px-3 text-slate-500 text-right">{formatNumber(am.target_qty)}</td>
                    <td className="py-2.5 px-3 font-semibold text-slate-800 text-right">{formatPercent(am.acv_qty)}</td>
                    <td className="py-2.5 px-3 font-black text-slate-900 text-right">
                      {am.point ? (am.point * 100).toFixed(2) + ' pts' : 'N/A'}
                    </td>
                    <td className="py-2.5 px-3 text-slate-700 text-right">{formatNumber(am.stock_pcs)}</td>
                    <td className="py-2.5 px-3 text-slate-700 text-right">{formatNumber(am.asq, 1)}</td>
                    <td className="py-2.5 px-3 font-bold text-slate-900 text-right">{formatNumber(am.dsi, 1)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-xs text-left whitespace-nowrap">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                <tr>
                  <th className="py-2.5 px-3">No</th>
                  <th className="py-2.5 px-3">Area Coordinator (AC)</th>
                  <th className="py-2.5 px-3">∑Store - JTJ</th>
                  <th className="py-2.5 px-3 text-right">Actual Sales</th>
                  <th className="py-2.5 px-3 text-right">Target Sales</th>
                  <th className="py-2.5 px-3 text-right">Achv Sales</th>
                  <th className="py-2.5 px-3 text-right">Actual Qty</th>
                  <th className="py-2.5 px-3 text-right">Target Qty</th>
                  <th className="py-2.5 px-3 text-right">Achv Qty</th>
                  <th className="py-2.5 px-3 text-right">Point Score</th>
                  <th className="py-2.5 px-3 text-right">Stock (pcs)</th>
                  <th className="py-2.5 px-3 text-right">ASQ (pcs/hari)</th>
                  <th className="py-2.5 px-3 text-right">DSI (hari)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {currentBrandAcRows.map((ac, idx) => (
                  <tr key={ac.ac} className="hover:bg-slate-50 transition-colors">
                    <td className="py-2.5 px-3 font-semibold text-slate-500">{ac.no}</td>
                    <td className="py-2.5 px-3 font-bold text-slate-900">{formatAcName(ac.ac, idx)}</td>
                    <td className="py-2.5 px-3 text-slate-600 font-mono">{ac.store_ratio}</td>
                    <td className="py-2.5 px-3 font-bold text-slate-800 text-right">{formatRupiah(ac.actual_net_sales)}</td>
                    <td className="py-2.5 px-3 text-slate-500 text-right">{formatRupiah(ac.target_net_sales)}</td>
                    <td className="py-2.5 px-3 font-semibold text-slate-800 text-right">{formatPercent(ac.acv_net_sales)}</td>
                    <td className="py-2.5 px-3 text-slate-700 text-right">{formatNumber(ac.actual_qty)}</td>
                    <td className="py-2.5 px-3 text-slate-500 text-right">{formatNumber(ac.target_qty)}</td>
                    <td className="py-2.5 px-3 font-semibold text-slate-800 text-right">{formatPercent(ac.acv_qty)}</td>
                    <td className="py-2.5 px-3 font-black text-slate-900 text-right">
                      {ac.point ? (ac.point * 100).toFixed(2) + ' pts' : 'N/A'}
                    </td>
                    <td className="py-2.5 px-3 text-slate-700 text-right">{formatNumber(ac.stock_pcs)}</td>
                    <td className="py-2.5 px-3 text-slate-700 text-right">{formatNumber(ac.asq, 1)}</td>
                    <td className="py-2.5 px-3 font-bold text-slate-900 text-right">{formatNumber(ac.dsi, 1)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* AC Ranking Table (from RESUME) */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-2xs">
        <h2 className="text-sm font-bold text-slate-800 mb-1 flex items-center gap-2">
          <Users className="w-4 h-4 text-[#005BAA]" />
          Ranking Seluruh Area Coordinator (AC) – {acResumeList.length} AC
        </h2>
        <p className="text-xs text-slate-500 mb-3">
          Rekapitulasi pencapaian {acResumeList.length} AC di bawah Alfamidi Branch Medan terhadap {brands.length} brand program RPM
        </p>

        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-xs text-left whitespace-nowrap">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
              <tr>
                <th className="py-2.5 px-3">Rank</th>
                <th className="py-2.5 px-3">Nama AC</th>
                {brands.map((b) => (
                  <th key={b} className="py-2.5 px-3 text-center whitespace-nowrap">
                    {b}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {acResumeList.map((ac, idx) => (
                <tr key={ac.ac} className="hover:bg-slate-50 transition-colors">
                  <td className="py-2.5 px-3 font-bold text-slate-500">#{ac.rank}</td>
                  <td className="py-2.5 px-3 font-bold text-slate-800">{formatAcName(ac.ac, idx)}</td>
                  {brands.map((b) => {
                    const val = ac.brand_values?.[b] !== undefined
                      ? ac.brand_values[b]
                      : (ac as any)[b.toLowerCase().replace(/[^a-z0-9]/g, '')];
                    return (
                      <td key={b} className="py-2.5 px-3 text-center font-medium">
                        {formatPercent(val)}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
