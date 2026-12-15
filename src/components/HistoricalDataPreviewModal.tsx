import React, { useState } from 'react';
import { DataVersionRecord, RPMData } from '../types';
import { formatRupiah, formatNumber, formatPercent } from '../utils/formatters';
import { getDownloadArchiveUrl } from '../config/api';
import { computeDynamicAmRanking } from '../utils/amRanking';
import {
  X,
  History,
  Download,
  RotateCcw,
  Calendar,
  Store,
  Layers,
  Award,
  DollarSign,
  Package,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Users
} from 'lucide-react';

interface HistoricalDataPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  record: DataVersionRecord | null;
  versionData: RPMData | null;
  isActiveVersion: boolean;
  onRestore: (versionId: string) => void;
  isRestoring: boolean;
}

export const HistoricalDataPreviewModal: React.FC<HistoricalDataPreviewModalProps> = ({
  isOpen,
  onClose,
  record,
  versionData,
  isActiveVersion,
  onRestore,
  isRestoring,
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'brands' | 'am'>('overview');
  const [showConfirmRestore, setShowConfirmRestore] = useState(false);

  if (!isOpen || !record || !versionData) return null;

  const brands = Object.values(versionData.resume_brands || {});
  const tf = versionData.meta.time_factor || 0.5714;
  const aboveTfCount = brands.filter((b) => (b.point || 0) >= tf).length;

  const handleDownload = () => {
    window.location.href = getDownloadArchiveUrl(record.id);
  };

  const handleConfirmRestore = () => {
    setShowConfirmRestore(false);
    onRestore(record.id);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-2 sm:p-4 overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-5xl w-full max-h-[92vh] sm:max-h-[90vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-200 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white flex items-start justify-between">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-white/10 backdrop-blur-md flex items-center justify-center shrink-0 border border-white/10">
              <History className="w-5 h-5 text-indigo-300" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-white/15 text-indigo-200">
                  Pratinjau Arsip Data Historis
                </span>
                <span
                  className={`text-[10px] px-2 py-0.5 rounded font-bold ${
                    isActiveVersion ? 'bg-emerald-500 text-white' : 'bg-slate-700 text-slate-300'
                  }`}
                >
                  {isActiveVersion ? 'STATUS: DATA AKTIF' : 'STATUS: ARSIP RIWAYAT'}
                </span>
              </div>
              <h2 className="text-base sm:text-lg font-bold text-white mt-1 truncate">
                {record.fileName}
              </h2>
              <p className="text-xs text-slate-300 mt-0.5">
                ID Versi: <span className="font-mono">{record.id}</span> • Diunggah {new Date(record.uploadedAt).toLocaleString('id-ID')} oleh {record.uploadedBy.name}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer shrink-0"
            aria-label="Tutup"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Informational Banner */}
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-2.5 flex items-center justify-between text-xs text-amber-900">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              <strong>Mode Pratinjau Aman:</strong> Membuka dan mengevaluasi data arsip ini <strong>tidak mengubah</strong> data aktif yang sedang tampil di website publik.
            </span>
          </div>
          {!isActiveVersion && (
            <button
              onClick={() => setShowConfirmRestore(true)}
              disabled={isRestoring}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-[11px] shadow-xs cursor-pointer transition-colors"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Pulihkan Versi Ini</span>
            </button>
          )}
        </div>

        {/* Tab Switcher */}
        <div className="border-b border-slate-200 px-5 pt-3 flex gap-4 text-xs font-semibold">
          <button
            onClick={() => setActiveTab('overview')}
            className={`pb-2.5 border-b-2 transition-all cursor-pointer ${
              activeTab === 'overview'
                ? 'border-[#D71920] text-[#D71920] font-bold'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Ringkasan & KPI Versi
          </button>
          <button
            onClick={() => setActiveTab('brands')}
            className={`pb-2.5 border-b-2 transition-all cursor-pointer ${
              activeTab === 'brands'
                ? 'border-[#D71920] text-[#D71920] font-bold'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Pencapaian Brand ({brands.length})
          </button>
          <button
            onClick={() => setActiveTab('am')}
            className={`pb-2.5 border-b-2 transition-all cursor-pointer ${
              activeTab === 'am'
                ? 'border-[#D71920] text-[#D71920] font-bold'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Performa AM ({versionData.resume_am_ranking.length})
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {activeTab === 'overview' && (
            <div className="space-y-5">
              {/* Top Key Metrics */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                  <div className="flex items-center justify-between text-slate-500 text-xs mb-1">
                    <span>Periode RPM</span>
                    <Calendar className="w-3.5 h-3.5 text-blue-600" />
                  </div>
                  <p className="text-sm sm:text-base font-bold text-slate-900 truncate">
                    {versionData.meta.period.replace('MONITORING RPM PERIODE ', '')}
                  </p>
                  <span className="text-[10px] text-slate-500">
                    Hari ke-{versionData.meta.hari_ke}/7 ({(tf * 100).toFixed(1)}%)
                  </span>
                </div>

                <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                  <div className="flex items-center justify-between text-slate-500 text-xs mb-1">
                    <span>Total Toko</span>
                    <Store className="w-3.5 h-3.5 text-emerald-600" />
                  </div>
                  <p className="text-sm sm:text-base font-bold text-slate-900">
                    {versionData.meta.total_stores} Toko
                  </p>
                  <span className="text-[10px] text-slate-500">
                    Branch Medan
                  </span>
                </div>

                <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                  <div className="flex items-center justify-between text-slate-500 text-xs mb-1">
                    <span>Total Net Sales</span>
                    <DollarSign className="w-3.5 h-3.5 text-red-600" />
                  </div>
                  <p className="text-sm sm:text-base font-bold text-slate-900 truncate">
                    {formatRupiah(record.summary.totalNetSales || 0)}
                  </p>
                  <span className="text-[10px] text-slate-500">
                    {formatNumber(record.summary.totalQtySales || 0)} pcs terjual
                  </span>
                </div>

                <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                  <div className="flex items-center justify-between text-slate-500 text-xs mb-1">
                    <span>Brand &gt;= TF</span>
                    <Award className="w-3.5 h-3.5 text-purple-600" />
                  </div>
                  <p className="text-sm sm:text-base font-bold text-slate-900">
                    {aboveTfCount} / {brands.length} Brand
                  </p>
                  <span className="text-[10px] text-slate-500">
                    {brands.length - aboveTfCount} Brand &lt; TF
                  </span>
                </div>
              </div>

              {/* Version Metadata Box */}
              <div className="bg-white rounded-xl border border-slate-200 p-4 text-xs space-y-2">
                <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                  <History className="w-4 h-4 text-slate-500" />
                  Informasi Detail Arsip Versi
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 text-slate-600">
                  <div>
                    <span className="text-[10px] text-slate-400 block uppercase font-bold">Nama File Asli:</span>
                    <span className="font-mono text-slate-800">{record.fileName}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block uppercase font-bold">Ukuran File:</span>
                    <span>{record.fileSize ? `${(record.fileSize / (1024 * 1024)).toFixed(2)} MB` : 'N/A'}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block uppercase font-bold">Waktu Upload:</span>
                    <span>{new Date(record.uploadedAt).toLocaleString('id-ID')}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block uppercase font-bold">Pengunggah:</span>
                    <span className="font-semibold text-slate-800">{record.uploadedBy.name}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block uppercase font-bold">Jabatan & Cabang:</span>
                    <span>{record.uploadedBy.role || 'Retail Analyst'} • {record.uploadedBy.branch || 'Branch Medan'}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block uppercase font-bold">Catatan:</span>
                    <span className="italic">{record.notes || 'Tidak ada catatan tambahan'}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'brands' && (
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                  <tr>
                    <th className="py-2.5 px-3">Brand</th>
                    <th className="py-2.5 px-3">Actual Sales</th>
                    <th className="py-2.5 px-3">Target Sales</th>
                    <th className="py-2.5 px-3">Achv Sales</th>
                    <th className="py-2.5 px-3">Qty Sales</th>
                    <th className="py-2.5 px-3">Point Score</th>
                    <th className="py-2.5 px-3">DSI</th>
                    <th className="py-2.5 px-3 text-center">Status TF</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {brands.map((b) => {
                    const isAbove = (b.point || 0) >= tf;
                    return (
                      <tr key={b.brand} className="hover:bg-slate-50">
                        <td className="py-2.5 px-3 font-bold text-slate-900">{b.brand}</td>
                        <td className="py-2.5 px-3 font-semibold text-slate-800">{formatRupiah(b.actual_net_sales)}</td>
                        <td className="py-2.5 px-3 text-slate-500">{formatRupiah(b.target_net_sales)}</td>
                        <td className="py-2.5 px-3 font-semibold text-slate-800">{formatPercent(b.acv_net_sales)}</td>
                        <td className="py-2.5 px-3 text-slate-700">{formatNumber(b.actual_qty)} pcs</td>
                        <td className="py-2.5 px-3 font-bold text-slate-900">
                          {b.point ? (b.point * 100).toFixed(2) + ' pts' : 'N/A'}
                        </td>
                        <td className="py-2.5 px-3 text-slate-700">{formatNumber(b.dsi, 1)} hari</td>
                        <td className="py-2.5 px-3 text-center">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              isAbove ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                            }`}
                          >
                            {isAbove ? 'DIATAS TF' : 'DIBAWAH TF'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === 'am' && (
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                  <tr>
                    <th className="py-2.5 px-3">Rank</th>
                    <th className="py-2.5 px-3">Area Manager (AM)</th>
                    {brands.map((b) => (
                      <th key={b.brand} className="py-2.5 px-3 text-center whitespace-nowrap">
                        {b.brand}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {computeDynamicAmRanking(
                    versionData.resume_am_ranking,
                    brands.map((b) => b.brand),
                    tf
                  ).map((am) => (
                    <tr key={am.am} className="hover:bg-slate-50">
                      <td className="py-2.5 px-3 font-bold text-slate-500">#{am.computedRank}</td>
                      <td className="py-2.5 px-3 font-bold text-slate-900">AM {am.am}</td>
                      {brands.map((b) => {
                        const val = am.brand_values?.[b.brand];
                        return (
                          <td key={b.brand} className="py-2.5 px-3 text-center font-medium">
                            {formatPercent(val)}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs">
          <div className="text-slate-500">
            <span>Arsip Versi ID: </span>
            <span className="font-mono font-semibold text-slate-700">{record.id}</span>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto">
            {/* Download Button */}
            <button
              onClick={handleDownload}
              className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 font-semibold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-slate-600" />
              <span>Unduh Excel Asli</span>
            </button>

            {/* Restore Button */}
            {!isActiveVersion ? (
              <button
                onClick={() => setShowConfirmRestore(true)}
                disabled={isRestoring}
                className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 active:bg-amber-800 text-white font-bold flex items-center gap-1.5 shadow-md shadow-amber-600/20 transition-all cursor-pointer disabled:opacity-75"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{isRestoring ? 'Memulihkan...' : 'Pulihkan Versi Ini'}</span>
              </button>
            ) : (
              <div className="px-3 py-2 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Sedang Aktif</span>
              </div>
            )}

            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-semibold transition-colors cursor-pointer"
            >
              Tutup
            </button>
          </div>
        </div>
      </div>

      {/* Confirmation Dialog for Restore */}
      {showConfirmRestore && (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-slate-900/70 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-in zoom-in-95 duration-150">
            <div className="flex items-center gap-3 text-amber-600">
              <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center shrink-0">
                <RotateCcw className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900">
                Konfirmasi Pemulihan Versi Data
              </h3>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Anda akan memulihkan data <strong>{record.fileName}</strong> (Periode {record.summary.period}) menjadi <strong>dataset aktif utama</strong> di seluruh dashboard dan website publik.
            </p>
            <div className="bg-amber-50 p-3 rounded-xl border border-amber-200 text-amber-900 text-xs">
              Sistem akan otomatis memperbarui referensi data aktif dan memicu proses build ulang Netlify.
            </div>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                onClick={() => setShowConfirmRestore(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 font-semibold text-xs cursor-pointer"
              >
                Batal
              </button>
              <button
                onClick={handleConfirmRestore}
                className="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow-md shadow-amber-600/20 cursor-pointer"
              >
                Ya, Pulihkan Versi Ini
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
