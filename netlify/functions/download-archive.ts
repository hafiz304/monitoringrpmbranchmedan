import type { Context } from '@netlify/functions';
import { getExcelFile } from './utils/blobStore';

export default async (req: Request, _context: Context) => {
  const url = new URL(req.url);
  const versionId = url.searchParams.get('versionId');

  if (!versionId) {
    return new Response(
      JSON.stringify({ success: false, error: 'Parameter versionId wajib disertakan.' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    );
  }

  try {
    const fileResult = await getExcelFile(versionId);

    if (!fileResult) {
      return new Response(
        JSON.stringify({ success: false, error: `File Excel untuk versi '${versionId}' tidak ditemukan.` }),
        { status: 404, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const { buffer, fileName } = fileResult;

    return new Response(new Uint8Array(buffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="${encodeURIComponent(fileName)}"`,
        'Cache-Control': 'no-cache',
      },
    });
  } catch (err: any) {
    console.error('Error downloading archive:', err);
    return new Response(
      JSON.stringify({ success: false, error: `Gagal mengunduh file arsip: ${err.message}` }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
};
