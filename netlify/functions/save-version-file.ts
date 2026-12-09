import type { Context } from '@netlify/functions';
import { saveVersionExcelFile } from './utils/blobStore';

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
    const password = req.headers.get('x-admin-password');
    if (!password || password.trim() !== ADMIN_PASSWORD) {
      return new Response(
        JSON.stringify({ success: false, error: 'Otorisasi ditolak.' }),
        { status: 401, headers: JSON_HEADERS }
      );
    }

    const url = new URL(req.url);
    const versionId = url.searchParams.get('versionId');
    const fileName = url.searchParams.get('fileName') || `monitoring-${versionId}.xlsx`;

    if (!versionId) {
      return new Response(
        JSON.stringify({ success: false, error: 'Parameter versionId wajib disertakan.' }),
        { status: 400, headers: JSON_HEADERS }
      );
    }

    const arrayBuffer = await req.arrayBuffer();
    if (!arrayBuffer || arrayBuffer.byteLength === 0) {
      return new Response(
        JSON.stringify({ success: false, error: 'File Excel kosong.' }),
        { status: 400, headers: JSON_HEADERS }
      );
    }

    await saveVersionExcelFile(versionId, fileName, arrayBuffer);

    return new Response(
      JSON.stringify({
        success: true,
        versionId,
        fileName,
        bytesSaved: arrayBuffer.byteLength,
      }),
      { status: 200, headers: JSON_HEADERS }
    );
  } catch (err: any) {
    console.error('Error in save-version-file function:', err);
    return new Response(
      JSON.stringify({
        success: false,
        error: `Gagal menyimpan file Excel arsip: ${err.message || 'Unknown error'}`,
      }),
      { status: 500, headers: JSON_HEADERS }
    );
  }
};
