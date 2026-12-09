import type { Context } from '@netlify/functions';
import {
  getManifest,
  saveManifest,
  getVersionData,
  saveActiveData,
  triggerBuildHook,
} from './utils/blobStore';

const ADMIN_PASSWORD = '0215026476';

const JSON_HEADERS = {
  'Content-Type': 'application/json',
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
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
    const { password, versionId } = body || {};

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

    if (!versionId) {
      return new Response(
        JSON.stringify({
          success: false,
          error: 'ID versi data yang ingin dipulihkan tidak disertakan.',
        }),
        { status: 400, headers: JSON_HEADERS }
      );
    }

    // 2. Fetch the target historical version dataset
    const targetData = await getVersionData(versionId);
    if (!targetData) {
      return new Response(
        JSON.stringify({
          success: false,
          error: `Arsip data dengan ID '${versionId}' tidak ditemukan di penyimpanan.`,
        }),
        { status: 404, headers: JSON_HEADERS }
      );
    }

    // 3. Set as active dataset in storage
    await saveActiveData(targetData);

    // 4. Update Manifest activeVersionId and statuses
    const manifest = await getManifest();
    const targetRecord = manifest.versions.find((v) => v.id === versionId);
    if (!targetRecord) {
      return new Response(
        JSON.stringify({
          success: false,
          error: `Metadata arsip '${versionId}' tidak ditemukan di manifest.`,
        }),
        { status: 404, headers: JSON_HEADERS }
      );
    }

    const updatedVersions = manifest.versions.map((v) => ({
      ...v,
      status: (v.id === versionId ? 'active' : 'archived') as 'active' | 'archived',
    }));

    const timestamp = new Date().toISOString();
    const updatedManifest = {
      activeVersionId: versionId,
      lastUpdated: timestamp,
      versions: updatedVersions,
    };

    await saveManifest(updatedManifest);

    // 5. Trigger Netlify Build Hook
    const deployResult = await triggerBuildHook(
      `Pemulihan Versi: ${targetRecord.fileName} (${targetRecord.summary.period})`
    );

    return new Response(
      JSON.stringify({
        success: true,
        message: `Versi data "${targetRecord.fileName}" (${targetRecord.summary.period}) berhasil dipulihkan menjadi data aktif!`,
        activeVersionId: versionId,
        activeData: targetData,
        manifest: updatedManifest,
        deploy: deployResult,
      }),
      { status: 200, headers: JSON_HEADERS }
    );
  } catch (err: any) {
    console.error('Error in restore-version function:', err);
    return new Response(
      JSON.stringify({
        success: false,
        error: `Gagal memulihkan versi data: ${err.message || 'Unknown error'}`,
      }),
      { status: 500, headers: JSON_HEADERS }
    );
  }
};
