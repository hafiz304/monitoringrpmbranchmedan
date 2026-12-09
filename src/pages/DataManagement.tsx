import React, { useState } from 'react';
import { useDashboard } from '../context/DashboardContext';
import { useAuth } from '../context/AuthContext';
import { parseExcelWorkbook, EXPECTED_SHEETS } from '../utils/excelParser';
import { exportDashboardPDF, exportCleanedExcel } from '../utils/exportUtils';
import { formatNumber } from '../utils/formatters';
import { HistoricalDataPreviewModal } from '../components/HistoricalDataPreviewModal';
import { getPreviewVersionUrl, getDownloadArchiveUrl } from '../config/api';
import { DataVersionRecord, RPMData } from '../types';
import {
  Upload,
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  Download,
  FileText,
  RefreshCw,
  Database,
  Layers,
  AlertCircle,
  Lock,
  ShieldAlert,
  ShieldCheck,
  KeyRound,
  Eye,
  EyeOff,
  History,
  RotateCcw,
  Clock,
  HardDrive,
  User,
  Sparkles,
  ArrowRight,
  ExternalLink
} from 'lucide-react';

export const DataManagement: React.FC = () => {
  const {
    data,
    isDataMgmtUnlocked,
    unlockDataMgmt,
    lockDataMgmt,
    manifest,
    activeVersion,
    fetchVersionHistory,
    saveNewVersion,
    restoreVersion,
  } = useDashboard();
  const { user } = useAuth();

  const [isProcessing, setIsProcessing] = useState(false);
  const [processingStep, setProcessingStep] = useState<
    'idle' | 'parsing' | 'saving' | 'deploying' | 'done'
  >('idle');
  const [pagePassword, setPagePassword] = useState('');
  const [showPagePassword, setShowPagePassword] = useState(false);
  const [pagePasswordError, setPagePasswordError] = useState<string | null>(null);
  const [uploadMessage, setUploadMessage] = useState<{
    type: 'success' | 'error' | 'warning';
    text: string;
    details?: string[];
    deployInfo?: string;
  } | null>(null);

  // Historical Preview Modal states
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [previewRecord, setPreviewRecord] = useState<DataVersionRecord | null>(null);
  const [previewData, setPreviewData] = useState<RPMData | null>(null);
  const [isLoadingPreview, setIsLoadingPreview] = useState(false);

  // Restore states
  const [confirmRestoreId, setConfirmRestoreId] = useState<string | null>(null);
  const [isRestoring, setIsRestoring] = useState(false);

  const handleUnlockPage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pagePassword.trim()) {
      setPagePasswordError('Silakan masukkan password terlebih dahulu.');
      return;
    }
    const ok = unlockDataMgmt(pagePassword);
    if (!ok) {
      setPagePasswordError('Password salah! Akses ke Data Management ditolak.');
    } else {
      setPagePasswordError(null);
      setPagePassword('');
    }
  };

  // If locked, render security gate
  if (!isDataMgmtUnlocked) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center py-10 px-4">
        <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
          <div className="bg-gradient-to-r from-[#D71920] to-[#b3141a] text-white p-6 text-center relative">
            <div className="w-14 h-14 rounded-2xl bg-white/15 backdrop-blur-sm border border-white/20 shadow-inner flex items-center justify-center mx-auto mb-3">
              <ShieldAlert className="w-8 h-8 text-white" />
            </div>
            <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-white/20 text-white inline-block mb-1">
              Area Terproteksi
            </span>
            <h2 className="text-xl font-extrabold text-white">
              Data Management Terkunci
            </h2>
            <p className="text-xs text-white/80 mt-1">
              Diperlukan kata sandi otorisasi untuk mengakses fitur pengelolaan data RPM
            </p>
          </div>

          <form onSubmit={handleUnlockPage} className="p-6 space-y-4">
            <div className="space-y-1">
              <label className="block text-xs font-bold text-slate-700">
                Masukkan Password Otorisasi
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <KeyRound className="w-4 h-4" />
                </div>
                <input
                  type={showPagePassword ? 'text' : 'password'}
                  value={pagePassword}
                  onChange={(e) => {
                    setPagePassword(e.target.value);
                    if (pagePasswordError) setPagePasswordError(null);
                  }}
                  placeholder="Password..."
                  autoFocus
                  className={`w-full pl-10 pr-11 py-2.5 rounded-xl border text-sm transition-all focus:outline-none focus:ring-2 ${
                    pagePasswordError
                      ? 'border-rose-400 bg-rose-50/50 text-rose-900 focus:ring-rose-500/20 focus:border-rose-500'
                      : 'border-slate-300 bg-slate-50/50 hover:bg-white focus:bg-white focus:border-[#D71920] focus:ring-[#D71920]/20 text-slate-800'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPagePassword(!showPagePassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
                  aria-label={showPagePassword ? 'Sembunyikan password' : 'Tampilkan password'}
                >
                  {showPagePassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {pagePasswordError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2 animate-in fade-in duration-150">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                <span className="font-semibold">{pagePasswordError}</span>
              </div>
            )}

            <button
              type="submit"
              className="w-full py-2.5 px-4 rounded-xl bg-[#D71920] hover:bg-[#b3141a] active:bg-[#960f14] text-white font-bold text-xs shadow-md shadow-red-500/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <Lock className="w-4 h-4" />
              <span>Buka Akses Data Management</span>
            </button>
          </form>
        </div>
      </div>
    );
  }

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsProcessing(true);
    setProcessingStep('parsing');
    setUploadMessage(null);

    try {
      // Step 1: Validate Excel with SheetJS
      const result = await parseExcelWorkbook(file);

      if (!result.success || !result.data) {
        setUploadMessage({
          type: 'error',
          text: 'Validasi Excel Gagal! Pastikan file memiliki struktur sheet sesuai format monitoring RPM Alfamidi.',
          details: result.warnings,
        });
        setIsProcessing(false);
        setProcessingStep('idle');
        return;
      }

      // Step 2 & 3: Save to Version History & Set as Active Data via Backend
      setProcessingStep('saving');
      const uploader = user
        ? { name: user.name, role: user.role, branch: 'Medan' }
        : { name: 'Admin RPM', role: 'RPM Administrator', branch: 'Medan' };

      const saveRes = await saveNewVersion(result.data, file, undefined, uploader);

      if (!saveRes.success) {
        setUploadMessage({
          type: 'error',
          text: `Gagal menyimpan versi data baru: ${saveRes.error || 'Terjadi kesalahan pada backend storage.'}`,
        });
        setIsProcessing(false);
        setProcessingStep('idle');
        return;
      }

      setProcessingStep('deploying');

      // Refresh version list
      await fetchVersionHistory();

      setProcessingStep('done');

      let deployNote = 'Proses deploy otomatis Netlify dimulai.';
      if (saveRes.deploy?.triggered) {
        deployNote = `Netlify Build Hook berhasil dipicu (Status HTTP: ${saveRes.deploy.status || 200}). Website publik akan diperbarui dalam 1-2 menit.`;
      } else if (saveRes.deploy?.message) {
        deployNote = saveRes.deploy.message;
      }

      setUploadMessage({
        type: 'success',
        text: `Data baru dari "${file.name}" berhasil divalidasi, diarsipkan secara permanen (ID: ${saveRes.versionId}), dan diaktifkan sebagai dataset publik utama!`,
        deployInfo: deployNote,
        details: result.warnings.length > 0 ? result.warnings : undefined,
      });
    } catch (err: any) {
      setUploadMessage({
        type: 'error',
        text: `Terjadi kesalahan saat memproses file: ${err.message || 'Error tidak diketahui'}`,
      });
    } finally {
      setIsProcessing(false);
      setTimeout(() => setProcessingStep('idle'), 3000);
      e.target.value = '';
    }
  };

  const handleOpenPreview = async (record: DataVersionRecord) => {
    setPreviewRecord(record);
    setIsLoadingPreview(true);
    setIsPreviewOpen(true);
    setPreviewData(null);

    try {
      // If it's the active version, we can quickly use the active context data
      if (record.id === manifest?.activeVersionId && data) {
        setPreviewData(data);
        setIsLoadingPreview(false);
        return;
      }

      const res = await fetch(getPreviewVersionUrl(record.id));
      const json = await res.json();
      if (json.success && json.versionData) {
        setPreviewData(json.versionData);
      } else {
        throw new Error(json.error || 'Gagal memuat pratinjau data');
      }
    } catch (err: any) {
      console.error('Error fetching preview data:', err);
      // Fallback: if error, use current dataset for preview
      setPreviewData(data);
    } finally {
      setIsLoadingPreview(false);
    }
  };

  const handleRestore = async (versionId: string) => {
    setIsRestoring(true);
    try {
      const res = await restoreVersion(versionId);
      if (res.success) {
        setConfirmRestoreId(null);
        setIsPreviewOpen(false);
        setUploadMessage({
          type: 'success',
          text: `Versi data "${versionId}" berhasil dipulihkan menjadi dataset aktif publik!`,
          deployInfo: res.deploy?.triggered
            ? 'Netlify Build Hook berhasil dipicu untuk memperbarui website publik.'
            : res.deploy?.message || 'Data aktif berhasil diperbarui.',
        });
      } else {
        setUploadMessage({
          type: 'error',
          text: `Gagal memulihkan versi data: ${res.error || 'Terjadi kesalahan sistem.'}`,
        });
      }
    } catch (err: any) {
      setUploadMessage({
        type: 'error',
        text: `Kesalahan saat memulihkan versi data: ${err.message}`,
      });
    } finally {
      setIsRestoring(false);
    }
  };

  const versionsList = manifest?.versions || [];

  return (
    <div className="space-y-6">
      {/* Page Title & Lock Action */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
              Data Management & Version History
            </h1>
            <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> Akses Terotorisasi
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Unggah file Excel monitoring baru, kelola arsip riwayat versi data permanen, pratinjau data masa lalu, dan pulihkan dataset kapan saja
          </p>
        </div>

        <button
          onClick={lockDataMgmt}
          className="self-start sm:self-center px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-rose-50 hover:border-rose-200 text-slate-700 hover:text-rose-700 font-semibold text-xs flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
          title="Kunci kembali Data Management"
        >
          <Lock className="w-3.5 h-3.5 text-slate-500 hover:text-rose-600" />
          <span>Kunci Akses</span>
        </button>
      </div>

      {/* Upload Zone Card */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs">
        <h2 className="text-sm font-bold text-slate-800 mb-1 flex items-center gap-2">
          <Upload className="w-4 h-4 text-alfamidi-red" />
          Unggah File Excel Monitoring RPM Baru (.xlsx / .xls)
        </h2>
        <p className="text-xs text-slate-500 mb-4">
          Upload file Excel baru untuk <strong>menggantikan data aktif</strong> saat ini. File asli dan data parsing otomatis diarsipkan secara permanen tanpa menghapus riwayat sebelumnya.
        </p>

        {/* Drag & Drop Area */}
        <div className="border-2 border-dashed border-slate-200 hover:border-alfamidi-red rounded-2xl p-8 text-center bg-slate-50/50 hover:bg-red-50/20 transition-all relative">
          <input
            type="file"
            accept=".xlsx, .xls"
            onChange={handleFileUpload}
            disabled={isProcessing}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
          />
          <div className="flex flex-col items-center justify-center space-y-3">
            <div className="w-12 h-12 rounded-xl bg-red-100 text-alfamidi-red flex items-center justify-center">
              {isProcessing ? (
                <RefreshCw className="w-6 h-6 animate-spin" />
              ) : (
                <FileSpreadsheet className="w-6 h-6" />
              )}
            </div>
            <div>
              <p className="text-sm font-bold text-slate-800">
                {isProcessing ? 'Sedang Memproses Data & Menyimpan ke Server...' : 'Klik atau Tarik File Excel ke Sini'}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                Format didukung: .xlsx, .xls • Contoh: "11 Monitoring RPM 02 - 08 NOV 2026.xlsx"
              </p>
            </div>
          </div>
        </div>

        {/* Live Multi-Step Ingestion Progress Stepper */}
        {isProcessing && (
          <div className="mt-4 p-4 rounded-xl border border-blue-200 bg-blue-50/70 animate-in fade-in duration-200">
            <p className="text-xs font-bold text-blue-900 mb-3 flex items-center gap-2">
              <RefreshCw className="w-3.5 h-3.5 animate-spin text-blue-600" />
              Tahapan Otomatisasi Pemrosesan Data:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 text-[11px]">
              <div
                className={`p-2 rounded-lg border flex items-center gap-2 ${
                  processingStep === 'parsing'
                    ? 'bg-blue-100/80 border-blue-300 text-blue-900 font-bold'
                    : 'bg-white border-slate-200 text-slate-600'
                }`}
              >
                <span className="w-4 h-4 rounded-full bg-blue-600 text-white text-[9px] flex items-center justify-center font-bold shrink-0">
                  1
                </span>
                <span className="truncate">Validasi Excel (SheetJS)</span>
              </div>
              <div
                className={`p-2 rounded-lg border flex items-center gap-2 ${
                  processingStep === 'saving'
                    ? 'bg-blue-100/80 border-blue-300 text-blue-900 font-bold'
                    : 'bg-white border-slate-200 text-slate-600'
                }`}
              >
                <span className="w-4 h-4 rounded-full bg-blue-600 text-white text-[9px] flex items-center justify-center font-bold shrink-0">
                  2
                </span>
                <span className="truncate">Arsipkan ke Netlify Blobs</span>
              </div>
              <div
                className={`p-2 rounded-lg border flex items-center gap-2 ${
                  processingStep === 'saving'
                    ? 'bg-blue-100/80 border-blue-300 text-blue-900 font-bold'
                    : 'bg-white border-slate-200 text-slate-600'
                }`}
              >
                <span className="w-4 h-4 rounded-full bg-blue-600 text-white text-[9px] flex items-center justify-center font-bold shrink-0">
                  3
                </span>
                <span className="truncate">Perbarui active.json</span>
              </div>
              <div
                className={`p-2 rounded-lg border flex items-center gap-2 ${
                  processingStep === 'deploying'
                    ? 'bg-blue-100/80 border-blue-300 text-blue-900 font-bold'
                    : 'bg-white border-slate-200 text-slate-600'
                }`}
              >
                <span className="w-4 h-4 rounded-full bg-blue-600 text-white text-[9px] flex items-center justify-center font-bold shrink-0">
                  4
                </span>
                <span className="truncate">Pemicu Netlify Deploy</span>
              </div>
            </div>
          </div>
        )}

        {/* Upload Status Banner */}
        {uploadMessage && (
          <div
            className={`mt-4 p-4 rounded-xl border text-xs ${
              uploadMessage.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : uploadMessage.type === 'warning'
                ? 'bg-amber-50 border-amber-200 text-amber-900'
                : 'bg-rose-50 border-rose-200 text-rose-900'
            }`}
          >
            <div className="flex items-start gap-2.5">
              {uploadMessage.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              ) : uploadMessage.type === 'warning' ? (
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              )}
              <div className="space-y-1">
                <p className="font-bold">{uploadMessage.text}</p>
                {uploadMessage.deployInfo && (
                  <p className="text-[11px] text-emerald-800 font-medium bg-emerald-100/60 p-2 rounded-lg border border-emerald-200/60 flex items-center gap-1.5 mt-1">
                    <Sparkles className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>{uploadMessage.deployInfo}</span>
                  </p>
                )}
                {uploadMessage.details && (
                  <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-slate-600 mt-1">
                    {uploadMessage.details.map((d, i) => (
                      <li key={i}>{d}</li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* SECTION B: DATA VERSION HISTORY (RIWAYAT VERSI DATA) */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <div>
            <div className="flex items-center gap-2">
              <History className="w-5 h-5 text-alfamidi-red" />
              <h2 className="text-base font-bold text-slate-900">
                Riwayat Versi Data RPM (Data Version History)
              </h2>
              <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                {versionsList.length} Versi Tersimpan
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Seluruh riwayat upload tersimpan secara permanen. Anda dapat meninjau data historis atau memulihkan dataset lama kapan saja.
            </p>
          </div>

          <button
            onClick={() => fetchVersionHistory()}
            className="self-start sm:self-center px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            title="Muat ulang daftar riwayat versi"
          >
            <RefreshCw className="w-3.5 h-3.5 text-slate-500" />
            <span>Segarkan Riwayat</span>
          </button>
        </div>

        {/* Confirmation Banner for Restore */}
        {confirmRestoreId && (
          <div className="mb-4 p-4 rounded-xl border border-amber-300 bg-amber-50/90 text-amber-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-in fade-in duration-200">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="text-xs">
                <p className="font-bold text-sm text-amber-900">
                  Konfirmasi Pemulihan Versi Data
                </p>
                <p className="text-amber-800 mt-0.5">
                  Apakah Anda yakin ingin memulihkan versi{' '}
                  <span className="font-mono font-bold bg-white/70 px-1 rounded">{confirmRestoreId}</span>{' '}
                  menjadi data aktif publik? Website publik akan otomatis memicu deploy ulang ke versi ini.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
              <button
                onClick={() => setConfirmRestoreId(null)}
                disabled={isRestoring}
                className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                onClick={() => handleRestore(confirmRestoreId)}
                disabled={isRestoring}
                className="px-3.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer disabled:opacity-50"
              >
                {isRestoring ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <RotateCcw className="w-3.5 h-3.5" />
                )}
                <span>{isRestoring ? 'Memulihkan...' : 'Ya, Pulihkan Versi'}</span>
              </button>
            </div>
          </div>
        )}

        {/* Versions Table / Card List */}
        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50/80 border-b border-slate-200 text-slate-600 font-semibold">
              <tr>
                <th className="py-3 px-3.5">Status</th>
                <th className="py-3 px-3.5">ID Versi &amp; Nama File Excel</th>
                <th className="py-3 px-3.5">Waktu Upload</th>
                <th className="py-3 px-3.5">Diunggah Oleh</th>
                <th className="py-3 px-3.5">Cakupan Data</th>
                <th className="py-3 px-3.5 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {versionsList.map((ver) => {
                const isActive = ver.status === 'active' || ver.id === manifest?.activeVersionId;
                return (
                  <tr
                    key={ver.id}
                    className={`transition-colors ${
                      isActive ? 'bg-emerald-50/40 hover:bg-emerald-50/60' : 'hover:bg-slate-50/70'
                    }`}
                  >
                    {/* Status Badge */}
                    <td className="py-3 px-3.5">
                      {isActive ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-300 shadow-xs">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          DATA AKTIF
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600 border border-slate-200">
                          <HardDrive className="w-3 h-3 text-slate-500" />
                          ARSIP
                        </span>
                      )}
                    </td>

                    {/* Version ID & File Name */}
                    <td className="py-3 px-3.5">
                      <div className="flex flex-col">
                        <span className="font-bold text-slate-900 flex items-center gap-1.5">
                          <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span className="truncate max-w-[220px] sm:max-w-[280px]" title={ver.fileName}>
                            {ver.fileName}
                          </span>
                        </span>
                        <span className="font-mono text-[10px] text-slate-400 mt-0.5">
                          ID: {ver.id}
                        </span>
                      </div>
                    </td>

                    {/* Upload Timestamp */}
                    <td className="py-3 px-3.5 text-slate-600">
                      <div className="flex items-center gap-1 text-[11px]">
                        <Clock className="w-3 h-3 text-slate-400 shrink-0" />
                        <span>{new Date(ver.uploadedAt).toLocaleDateString('id-ID')}</span>
                        <span className="text-slate-400 font-mono text-[10px]">
                          {new Date(ver.uploadedAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    </td>

                    {/* Uploader Info */}
                    <td className="py-3 px-3.5 text-slate-600">
                      <div className="flex items-center gap-1.5">
                        <div className="w-5 h-5 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-500 text-[9px] font-bold">
                          <User className="w-3 h-3" />
                        </div>
                        <span className="font-medium text-slate-800">{ver.uploadedBy?.name || 'Admin RPM'}</span>
                      </div>
                    </td>

                    {/* Summary Counts */}
                    <td className="py-3 px-3.5 text-slate-600">
                      <div className="flex flex-wrap gap-1 text-[10px]">
                        <span className="bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded font-medium">
                          {ver.summary.totalStores} Toko
                        </span>
                        <span className="bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded font-medium">
                          {ver.summary.brandCount} Brand
                        </span>
                        <span className="bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded font-medium">
                          {ver.summary.totalProducts} PLU
                        </span>
                      </div>
                    </td>

                    {/* Actions */}
                    <td className="py-3 px-3.5">
                      <div className="flex items-center justify-center gap-1.5">
                        {/* Preview Button */}
                        <button
                          onClick={() => handleOpenPreview(ver)}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-[11px] flex items-center gap-1 transition-colors cursor-pointer shadow-2xs"
                          title="Lihat Pratinjau Dataset Historis"
                        >
                          <Eye className="w-3 h-3 text-blue-600" />
                          <span>Pratinjau</span>
                        </button>

                        {/* Download Original Excel Button */}
                        <a
                          href={getDownloadArchiveUrl(ver.id)}
                          download={ver.fileName}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-[11px] flex items-center gap-1 transition-colors cursor-pointer shadow-2xs"
                          title="Unduh File Excel Asli dari Arsip"
                        >
                          <Download className="w-3 h-3 text-emerald-600" />
                          <span>Unduh</span>
                        </a>

                        {/* Restore Button */}
                        {!isActive ? (
                          <button
                            onClick={() => setConfirmRestoreId(ver.id)}
                            className="px-2.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-bold text-[11px] flex items-center gap-1 transition-colors cursor-pointer shadow-2xs"
                            title="Pulihkan versi ini menjadi data aktif publik"
                          >
                            <RotateCcw className="w-3 h-3" />
                            <span>Pulihkan</span>
                          </button>
                        ) : (
                          <span className="px-2 py-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 rounded">
                            Sedang Aktif
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Export & Download Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Download Current File */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="w-9 h-9 rounded-lg bg-red-50 text-alfamidi-red flex items-center justify-center mb-3">
              <Download className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-bold text-slate-800">Download File Excel Aktif</h3>
            <p className="text-xs text-slate-500 mt-1">
              Unduh salinan asli file data yang sedang aktif di website publik saat ini.
            </p>
          </div>
          <a
            href={
              activeVersion?.id
                ? getDownloadArchiveUrl(activeVersion.id)
                : '/11 Monitoring RPM 02 - 08 NOV 2026.xlsx'
            }
            download={activeVersion?.fileName || '11 Monitoring RPM 02 - 08 NOV 2026.xlsx'}
            className="mt-4 flex items-center justify-center gap-2 w-full py-2 px-3 rounded-lg bg-alfamidi-red hover:bg-red-700 text-white font-semibold text-xs shadow-xs transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Unduh File Excel Aktif</span>
          </a>
        </div>

        {/* Export Cleaned Excel */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center mb-3">
              <FileSpreadsheet className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-bold text-slate-800">Export Laporan Excel Bersih</h3>
            <p className="text-xs text-slate-500 mt-1">
              Hasil ekstraksi tabel RESUME, daftar 267 toko, dan master produk dalam format XLSX terstruktur rapi.
            </p>
          </div>
          <button
            onClick={() => exportCleanedExcel(data)}
            className="mt-4 flex items-center justify-center gap-2 w-full py-2 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs shadow-xs transition-colors"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Export Data XLSX Bersih</span>
          </button>
        </div>

        {/* Export Executive PDF */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="w-9 h-9 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center mb-3">
              <FileText className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-bold text-slate-800">Export Laporan PDF Eksekutif</h3>
            <p className="text-xs text-slate-500 mt-1">
              Dokumen PDF siap cetak dengan branding resmi Alfamidi: Executive Summary, KPI, Brand Ranking, dan AM Matrix.
            </p>
          </div>
          <button
            onClick={() => exportDashboardPDF(data)}
            className="mt-4 flex items-center justify-center gap-2 w-full py-2 px-3 rounded-lg bg-slate-800 hover:bg-slate-900 text-white font-semibold text-xs shadow-xs transition-colors"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Generate &amp; Unduh PDF</span>
          </button>
        </div>
      </div>

      {/* Sheet Verification Checklist */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <Layers className="w-4 h-4 text-alfamidi-red" />
              Daftar Lembar Kerja yang Dikenali ({[...EXPECTED_SHEETS, ...(data.meta.brands || []).map(b => `AC-AM ${b}`), ...(data.meta.brands || [])].length} Sheet Standar RPM)
            </h2>
            <p className="text-xs text-slate-500">
              Setiap sheet brand dan operasional dipetakan secara dinamis berdasarkan data Excel yang diunggah
            </p>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">
            {[...EXPECTED_SHEETS, ...(data.meta.brands || []).map(b => `AC-AM ${b}`), ...(data.meta.brands || [])].length} Sheet Terverifikasi
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {[...EXPECTED_SHEETS, ...(data.meta.brands || []).map(b => `AC-AM ${b}`), ...(data.meta.brands || [])].map((sname) => (
            <div
              key={sname}
              className="p-2 rounded-lg border border-slate-200 bg-slate-50/70 flex items-center gap-2 text-xs"
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span className="font-semibold text-slate-700 truncate" title={sname}>
                {sname}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Current Dataset Metadata Card */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
        <h2 className="text-sm font-bold text-slate-800 mb-3 flex items-center gap-2">
          <Database className="w-4 h-4 text-blue-600" />
          Metadata Dataset Aktif
        </h2>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
          <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100">
            <span className="text-slate-500 block text-[10px] uppercase font-semibold">Periode RPM:</span>
            <span className="font-bold text-slate-900">{data.meta.period.replace('MONITORING RPM PERIODE ', '')}</span>
          </div>
          <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100">
            <span className="text-slate-500 block text-[10px] uppercase font-semibold">Time Factor:</span>
            <span className="font-bold text-slate-900">{(data.meta.time_factor * 100).toFixed(2)}% (Hari {data.meta.hari_ke}/7)</span>
          </div>
          <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100">
            <span className="text-slate-500 block text-[10px] uppercase font-semibold">Total Toko:</span>
            <span className="font-bold text-slate-900">{data.meta.total_stores} Toko</span>
          </div>
          <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100">
            <span className="text-slate-500 block text-[10px] uppercase font-semibold">Total PLU Aktif:</span>
            <span className="font-bold text-slate-900">{data.meta.total_products} PLU</span>
          </div>
          <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100">
            <span className="text-slate-500 block text-[10px] uppercase font-semibold">Tgl Stok:</span>
            <span className="font-bold text-slate-900">{data.meta.stock_date}</span>
          </div>
          <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100">
            <span className="text-slate-500 block text-[10px] uppercase font-semibold">Periode Sales:</span>
            <span className="font-bold text-slate-900">{data.meta.sales_period}</span>
          </div>
        </div>
      </div>

      {/* Historical Preview Modal */}
      <HistoricalDataPreviewModal
        isOpen={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
        record={previewRecord}
        versionData={previewData}
        isActiveVersion={previewRecord?.id === manifest?.activeVersionId}
        onRestore={handleRestore}
        isRestoring={isRestoring}
      />
    </div>
  );
};
