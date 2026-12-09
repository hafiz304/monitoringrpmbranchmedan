import type { Context } from '@netlify/functions';
import { getManifest, getActiveData, getVersionData } from './utils/blobStore';

const NO_CACHE_HEADERS = {
  'Content-Type': 'application/json',
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
  'Pragma': 'no-cache',
  'Expires': '0',
};

export default async (req: Request, _context: Context) => {
  if (req.method === 'OPTIONS') {
    return new Response('', { status: 200, headers: NO_CACHE_HEADERS });
  }

  try {
    const url = new URL(req.url);
    const versionId = url.searchParams.get('versionId');
    const fetchActive = url.searchParams.get('active') === 'true';

    // A. Requesting specific version preview
    if (versionId) {
      const data = await getVersionData(versionId);
      if (!data) {
        return new Response(
          JSON.stringify({ success: false, error: `Versi data dengan ID '${versionId}' tidak ditemukan.` }),
          { status: 404, headers: NO_CACHE_HEADERS }
        );
      }

      const manifest = await getManifest();
      const record = manifest.versions.find((v) => v.id === versionId);

      return new Response(
        JSON.stringify({
          success: true,
          record,
          versionData: data,
        }),
        { status: 200, headers: NO_CACHE_HEADERS }
      );
    }

    // B. Requesting current active dataset only
    if (fetchActive) {
      const { data: activeData, source } = await getActiveData();
      const manifest = await getManifest();
      return new Response(
        JSON.stringify({
          success: true,
          activeVersionId: manifest.activeVersionId,
          storageSource: source,
          activeData,
        }),
        { status: 200, headers: NO_CACHE_HEADERS }
      );
    }

    // C. Default: Return manifest and active data
    const manifest = await getManifest();
    const { data: activeData, source } = await getActiveData();

    return new Response(
      JSON.stringify({
        success: true,
        storageSource: source,
        manifest,
        activeData,
      }),
      { status: 200, headers: NO_CACHE_HEADERS }
    );
  } catch (err: any) {
    console.error('Error in version-history function:', err);
    return new Response(
      JSON.stringify({
        success: false,
        error: `Gagal memuat riwayat versi data: ${err.message || 'Unknown error'}`,
      }),
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
};
