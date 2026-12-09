import type { Context } from '@netlify/functions';
import {
  getManifest,
  saveManifest,
  saveVersion,
  saveActiveData,
  triggerBuildHook,
  DataVersionRecord,
} from './utils/blobStore';

const ADMIN_PASSWORD = '0215026476';

const JSON_HEADERS = {
  'Content-Type': 'application/json',
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, x-admin-password',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

export default async (req: Request, _context: Context) => {
  if (req.method === 'OPTIONS') {
    return new Response('', { status: 200, headers: JSON_HEADERS });
  }

  if (req.method !== 'POST') {
    return new Response(
      JSON.stringify({ success: false, error: 'Metode tidak diizinkan. Gunakan POST.' }),
      { status: 405, headers: JSON_HEADERS }
    );
  }

  try {
    const body = await req.json();
    const { password, data, fileName, fileBase64, fileSize, uploadedBy, notes } = body || {};

    // 1. Password security check
    if (!password || String(password).trim() !== ADMIN_PASSWORD) {
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Otorisasi ditolak. Password admin salah atau tidak disertakan.',
        }),
        { status: 401, headers: JSON_HEADERS }
      );
    }

    // 2. Data payload validation
    if (!data || !data.meta || !data.stores || !Array.isArray(data.stores) || data.stores.length === 0) {
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Dataset RPM tidak valid. Pastikan data memuat meta dan daftar toko.',
        }),
        { status: 400, headers: JSON_HEADERS }
      );
    }

    // 3. Generate unique version ID
    const timestamp = new Date();
    const dateStr = timestamp.toISOString().replace(/[-:T.]/g, '').slice(0, 14);
    const cleanFileName = (fileName || 'monitoring_rpm')
      .replace(/\.[^/.]+$/, '')
      .replace(/[^a-zA-Z0-9]/g, '_')
      .slice(0, 20);
    const versionId = `ver_${dateStr}_${cleanFileName}`;

    // 4. Create Version Record
    const brands = data.meta.brands || Object.keys(data.resume_brands || {});
    const totalNetSales = Object.values(data.resume_brands || {}).reduce(
      (acc: number, b: any) => acc + (b.actual_net_sales || 0),
      0
    );
    const totalQtySales = Object.values(data.resume_brands || {}).reduce(
      (acc: number, b: any) => acc + (b.actual_qty || 0),
      0
    );

    const newRecord: DataVersionRecord = {
      id: versionId,
      fileName: fileName || 'Monitoring RPM.xlsx',
      fileSize: fileSize || (fileBase64 ? Math.round((fileBase64.length * 3) / 4) : undefined),
      uploadedAt: timestamp.toISOString(),
      uploadedBy: {
        name: uploadedBy?.name || 'Administrator',
        role: uploadedBy?.role || 'Retail Analyst',
        branch: uploadedBy?.branch || 'Alfamidi Branch Medan',
      },
      summary: {
        period: String(data.meta.period || '').replace('MONITORING RPM PERIODE ', '').trim(),
        salesPeriod: data.meta.sales_period,
        stockDate: data.meta.stock_date,
        hariKe: data.meta.hari_ke || 4,
        timeFactor: data.meta.time_factor || 0.5714,
        totalStores: data.meta.total_stores || data.stores.length,
        totalProducts: data.meta.total_products || (data.products ? data.products.length : 0),
        brandCount: brands.length,
        brands,
        totalNetSales,
        totalQtySales,
      },
      status: 'active',
      notes: notes || `Pembaruan dataset mingguan periode ${data.meta.period}`,
    };

    // 5. Save Version Archive (Parsed JSON & optional Excel) BEFORE swapping active reference
    await saveVersion(versionId, data, fileBase64 || '', newRecord);

    // 6. Update Active Dataset
    await saveActiveData(data);

    // 7. Update Version Manifest (Mark previous active as 'archived', prepend new version)
    const manifest = await getManifest();
    const updatedVersions = manifest.versions.map((v) => ({
      ...v,
      status: (v.id === versionId ? 'active' : 'archived') as 'active' | 'archived',
    }));

    updatedVersions.unshift(newRecord);

    const updatedManifest = {
      activeVersionId: versionId,
      lastUpdated: timestamp.toISOString(),
      versions: updatedVersions,
    };

    await saveManifest(updatedManifest);

    // 8. Trigger Netlify Build Hook
    const deployResult = await triggerBuildHook(`Upload Versi Baru: ${newRecord.fileName} (${newRecord.summary.period})`);

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Versi data baru berhasil divalidasi, diarsipkan, dan ditetapkan sebagai data aktif!',
        versionId,
        record: newRecord,
        manifest: updatedManifest,
        deploy: deployResult,
      }),
      { status: 200, headers: JSON_HEADERS }
    );
  } catch (err: any) {
    console.error('Error in save-version function:', err);
    return new Response(
      JSON.stringify({
        success: false,
        error: `Gagal menyimpan versi data baru: ${err.message || 'Unknown error'}`,
      }),
      { status: 500, headers: JSON_HEADERS }
    );
  }
};
