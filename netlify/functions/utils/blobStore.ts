import { getStore } from '@netlify/blobs';
import fs from 'fs';
import path from 'path';
import defaultDataset from '../../../src/data/defaultData.json';

export interface DataVersionRecord {
  id: string;
  fileName: string;
  fileSize?: number;
  uploadedAt: string;
  uploadedBy: {
    name: string;
    role?: string;
    branch?: string;
  };
  summary: {
    period: string;
    salesPeriod?: string;
    stockDate?: string;
    hariKe: number;
    timeFactor: number;
    totalStores: number;
    totalProducts: number;
    brandCount: number;
    brands: string[];
    totalNetSales?: number;
    totalQtySales?: number;
  };
  status: 'active' | 'archived';
  notes?: string;
}

export interface VersionManifest {
  activeVersionId: string;
  lastUpdated: string;
  versions: DataVersionRecord[];
}

// Local fallback storage directory (only for local Vite dev without Netlify Blobs)
const LOCAL_STORAGE_DIR = path.resolve(process.cwd(), 'public/data/blob_fallback');

export function isNetlifyRuntime(): boolean {
  return Boolean(
    process.env.NETLIFY ||
      process.env.AWS_LAMBDA_FUNCTION_NAME ||
      process.env.NETLIFY_LOCAL ||
      (globalThis as any).netlifyBlobsContext
  );
}

function ensureLocalDirs() {
  if (!fs.existsSync(LOCAL_STORAGE_DIR)) {
    fs.mkdirSync(LOCAL_STORAGE_DIR, { recursive: true });
  }
  const versionsDir = path.join(LOCAL_STORAGE_DIR, 'versions');
  const filesDir = path.join(LOCAL_STORAGE_DIR, 'files');
  if (!fs.existsSync(versionsDir)) fs.mkdirSync(versionsDir, { recursive: true });
  if (!fs.existsSync(filesDir)) fs.mkdirSync(filesDir, { recursive: true });
}

function getBlobStore(name: string) {
  const siteID = process.env.NETLIFY_SITE_ID;
  const token = process.env.NETLIFY_API_TOKEN;

  try {
    if (siteID && token) {
      return getStore({
        name,
        siteID,
        token,
        consistency: 'strong',
      });
    }
    return getStore({
      name,
      consistency: 'strong',
    });
  } catch (err: any) {
    // Fallback without strong consistency in case an older runtime doesn't provide uncachedEdgeURL
    try {
      if (siteID && token) {
        return getStore({ name, siteID, token });
      }
      return getStore(name);
    } catch (innerErr: any) {
      console.warn(`[BlobStore] Store '${name}' unavailable:`, innerErr?.message || err?.message);
      return null;
    }
  }
}

// Default initial manifest based on bundled initial dataset
export function getDefaultManifest(): VersionManifest {
  const initialId = 'ver_initial_02_08_nov_2026';
  return {
    activeVersionId: initialId,
    lastUpdated: '2026-11-08T12:00:00.000Z',
    versions: [
      {
        id: initialId,
        fileName: '11 Monitoring RPM 02 - 08 NOV 2026.xlsx',
        fileSize: 3234525,
        uploadedAt: '2026-11-08T12:00:00.000Z',
        uploadedBy: {
          name: 'Mahmud Pratama',
          role: 'Senior Retail Analyst',
          branch: 'Alfamidi Branch Medan',
        },
        summary: {
          period: '02 - 08 NOV 2026',
          salesPeriod: '02 Nov 26 s/d 05 Nov 26',
          stockDate: '2026-11-06',
          hariKe: 4,
          timeFactor: 0.5714285714285714,
          totalStores: 267,
          totalProducts: 72,
          brandCount: 7,
          brands: ['BANGO', 'CAP LANG', 'DOWNY', 'HEAD & SHOULDER', 'KAHF', 'LIFEBUOY', 'VASELINE'],
          totalNetSales: 590682669,
          totalQtySales: 18531,
        },
        status: 'active',
        notes: 'Versi rilis standar monitoring mingguan Alfamidi Branch Medan',
      },
    ],
  };
}

// 1. Get Manifest
export async function getManifest(): Promise<VersionManifest> {
  const metaStore = getBlobStore('rpm-metadata');
  if (metaStore) {
    try {
      const manifest = await metaStore.get('manifest.json', { type: 'json' });
      if (manifest && (manifest as VersionManifest).versions && (manifest as VersionManifest).versions.length > 0) {
        return manifest as VersionManifest;
      }
    } catch (err: any) {
      console.warn('[BlobStore] Could not read manifest from Netlify Blobs:', err?.message || err);
    }
  }

  // Local filesystem fallback (only meaningful outside ephemeral serverless)
  if (!isNetlifyRuntime()) {
    try {
      ensureLocalDirs();
      const manifestPath = path.join(LOCAL_STORAGE_DIR, 'manifest.json');
      if (fs.existsSync(manifestPath)) {
        const raw = fs.readFileSync(manifestPath, 'utf8');
        return JSON.parse(raw);
      }
    } catch (err) {
      console.error('Error reading local manifest:', err);
    }
  }

  return getDefaultManifest();
}

// 2. Save Manifest
export async function saveManifest(manifest: VersionManifest): Promise<void> {
  const metaStore = getBlobStore('rpm-metadata');
  if (metaStore) {
    try {
      await metaStore.setJSON('manifest.json', manifest);
      console.log('[BlobStore] Manifest successfully saved to Netlify Blobs.');
      if (!isNetlifyRuntime()) {
        // Sync local copy in dev
        try {
          ensureLocalDirs();
          fs.writeFileSync(path.join(LOCAL_STORAGE_DIR, 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');
        } catch {}
      }
      return;
    } catch (err: any) {
      if (isNetlifyRuntime()) {
        throw new Error(`Gagal menyimpan manifest ke Netlify Blobs: ${err?.message || err}`);
      }
      console.warn('[BlobStore] Error saving manifest to Netlify Blobs, using local fallback:', err?.message || err);
    }
  } else if (isNetlifyRuntime()) {
    throw new Error('Netlify Blobs store (rpm-metadata) tidak terkonfigurasi di server runtime.');
  }

  // Local dev fallback
  ensureLocalDirs();
  const manifestPath = path.join(LOCAL_STORAGE_DIR, 'manifest.json');
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf8');
}

// 3. Get Active RPMData
export async function getActiveData(): Promise<{ data: any; source: 'netlify-blobs' | 'local-fallback' | 'bundled-default' }> {
  const metaStore = getBlobStore('rpm-metadata');
  if (metaStore) {
    try {
      const data = await metaStore.get('active.json', { type: 'json' });
      if (data && (data as any).stores && (data as any).stores.length > 0) {
        return { data, source: 'netlify-blobs' };
      }
    } catch (err: any) {
      console.warn('[BlobStore] Error getting active data from Netlify Blobs:', err?.message || err);
    }
  }

  if (!isNetlifyRuntime()) {
    try {
      ensureLocalDirs();
      const activePath = path.join(LOCAL_STORAGE_DIR, 'active.json');
      if (fs.existsSync(activePath)) {
        return { data: JSON.parse(fs.readFileSync(activePath, 'utf8')), source: 'local-fallback' };
      }
    } catch (err) {
      console.error('Error reading active data locally:', err);
    }
  }

  return { data: defaultDataset, source: 'bundled-default' };
}

// 4. Save Active RPMData
export async function saveActiveData(data: any): Promise<void> {
  const metaStore = getBlobStore('rpm-metadata');
  if (metaStore) {
    try {
      await metaStore.setJSON('active.json', data);
      console.log('[BlobStore] Active data successfully saved to Netlify Blobs.');
      if (!isNetlifyRuntime()) {
        try {
          ensureLocalDirs();
          fs.writeFileSync(path.join(LOCAL_STORAGE_DIR, 'active.json'), JSON.stringify(data), 'utf8');
        } catch {}
      }
      return;
    } catch (err: any) {
      if (isNetlifyRuntime()) {
        throw new Error(`Gagal menyimpan active.json ke Netlify Blobs: ${err?.message || err}`);
      }
      console.warn('[BlobStore] Error saving active data to Netlify Blobs:', err?.message || err);
    }
  } else if (isNetlifyRuntime()) {
    throw new Error('Netlify Blobs store (rpm-metadata) tidak tersedia di server runtime.');
  }

  ensureLocalDirs();
  const activePath = path.join(LOCAL_STORAGE_DIR, 'active.json');
  fs.writeFileSync(activePath, JSON.stringify(data, null, 2), 'utf8');

  const publicDataDir = path.resolve(process.cwd(), 'public/data');
  if (!fs.existsSync(publicDataDir)) fs.mkdirSync(publicDataDir, { recursive: true });
  fs.writeFileSync(path.join(publicDataDir, 'active.json'), JSON.stringify(data), 'utf8');
}

// 5. Get Specific Version Data
export async function getVersionData(versionId: string): Promise<any | null> {
  const versionStore = getBlobStore('rpm-versions');
  if (versionStore) {
    try {
      const data = await versionStore.get(`${versionId}.json`, { type: 'json' });
      if (data) return data;
    } catch (err: any) {
      console.warn(`[BlobStore] Error getting version ${versionId} from Netlify Blobs:`, err?.message || err);
    }
  }

  if (!isNetlifyRuntime()) {
    try {
      ensureLocalDirs();
      const filePath = path.join(LOCAL_STORAGE_DIR, 'versions', `${versionId}.json`);
      if (fs.existsSync(filePath)) {
        return JSON.parse(fs.readFileSync(filePath, 'utf8'));
      }
    } catch (err) {
      console.error(`Error reading version data ${versionId} locally:`, err);
    }
  }

  if (versionId === 'ver_initial_02_08_nov_2026') {
    return defaultDataset;
  }

  return null;
}

// 6. Save Version JSON (and optional Excel Base64)
export async function saveVersion(
  versionId: string,
  data: any,
  excelBase64: string,
  record: DataVersionRecord
): Promise<void> {
  const versionStore = getBlobStore('rpm-versions');
  const fileStore = getBlobStore('rpm-files');

  if (versionStore) {
    try {
      await versionStore.setJSON(`${versionId}.json`, data);
      console.log(`[BlobStore] Version JSON ${versionId} saved to Netlify Blobs.`);

      if (fileStore && excelBase64) {
        const buffer = Buffer.from(excelBase64, 'base64');
        await fileStore.set(`${versionId}.xlsx`, buffer, {
          metadata: {
            fileName: record.fileName,
            uploadedAt: record.uploadedAt,
          },
        });
        console.log(`[BlobStore] Version Excel file ${versionId}.xlsx saved to Netlify Blobs.`);
      }

      if (!isNetlifyRuntime()) {
        try {
          ensureLocalDirs();
          fs.writeFileSync(path.join(LOCAL_STORAGE_DIR, 'versions', `${versionId}.json`), JSON.stringify(data), 'utf8');
          if (excelBase64) {
            fs.writeFileSync(path.join(LOCAL_STORAGE_DIR, 'files', `${versionId}.xlsx`), Buffer.from(excelBase64, 'base64'));
          }
        } catch {}
      }
      return;
    } catch (err: any) {
      if (isNetlifyRuntime()) {
        throw new Error(`Gagal menyimpan arsip versi '${versionId}' ke Netlify Blobs: ${err?.message || err}`);
      }
      console.warn(`[BlobStore] Error saving version ${versionId} to Netlify Blobs:`, err?.message || err);
    }
  } else if (isNetlifyRuntime()) {
    throw new Error('Netlify Blobs store (rpm-versions) tidak tersedia di server runtime.');
  }

  // Local storage fallback
  ensureLocalDirs();
  const versionPath = path.join(LOCAL_STORAGE_DIR, 'versions', `${versionId}.json`);
  fs.writeFileSync(versionPath, JSON.stringify(data), 'utf8');

  if (excelBase64) {
    const filePath = path.join(LOCAL_STORAGE_DIR, 'files', `${versionId}.xlsx`);
    fs.writeFileSync(filePath, Buffer.from(excelBase64, 'base64'));
  }
}

// 6b. Save Original Excel Binary Buffer independently (avoids 6MB combined payload limit)
export async function saveVersionExcelFile(
  versionId: string,
  fileName: string,
  buffer: ArrayBuffer | Buffer
): Promise<void> {
  const fileStore = getBlobStore('rpm-files');
  const buf = Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer);

  if (fileStore) {
    try {
      await fileStore.set(`${versionId}.xlsx`, buf, {
        metadata: {
          fileName,
          uploadedAt: new Date().toISOString(),
        },
      });
      console.log(`[BlobStore] Excel binary ${versionId}.xlsx (${buf.length} bytes) saved to Netlify Blobs.`);
      if (!isNetlifyRuntime()) {
        try {
          ensureLocalDirs();
          fs.writeFileSync(path.join(LOCAL_STORAGE_DIR, 'files', `${versionId}.xlsx`), buf);
        } catch {}
      }
      return;
    } catch (err: any) {
      if (isNetlifyRuntime()) {
        throw new Error(`Gagal menyimpan file Excel ke Netlify Blobs: ${err?.message || err}`);
      }
      console.warn(`[BlobStore] Error saving Excel binary to Netlify Blobs:`, err?.message || err);
    }
  } else if (isNetlifyRuntime()) {
    throw new Error('Netlify Blobs store (rpm-files) tidak tersedia di server runtime.');
  }

  ensureLocalDirs();
  fs.writeFileSync(path.join(LOCAL_STORAGE_DIR, 'files', `${versionId}.xlsx`), buf);
}

// 7. Get Original Excel File Buffer
export async function getExcelFile(versionId: string): Promise<{ buffer: Buffer; fileName: string } | null> {
  const manifest = await getManifest();
  const record = manifest.versions.find((v) => v.id === versionId);
  const targetFileName = record ? record.fileName : `monitoring-rpm-${versionId}.xlsx`;

  const fileStore = getBlobStore('rpm-files');
  if (fileStore) {
    try {
      const arrayBuffer = await fileStore.get(`${versionId}.xlsx`, { type: 'arrayBuffer' });
      if (arrayBuffer) {
        return {
          buffer: Buffer.from(arrayBuffer),
          fileName: targetFileName,
        };
      }
    } catch (err: any) {
      console.warn(`[BlobStore] Error getting excel file for ${versionId} from Netlify Blobs:`, err?.message || err);
    }
  }

  if (!isNetlifyRuntime()) {
    try {
      ensureLocalDirs();
      const filePath = path.join(LOCAL_STORAGE_DIR, 'files', `${versionId}.xlsx`);
      if (fs.existsSync(filePath)) {
        return {
          buffer: fs.readFileSync(filePath),
          fileName: targetFileName,
        };
      }
      const initialSamplePath = path.resolve(process.cwd(), 'public/11 Monitoring RPM 02 - 08 NOV 2026.xlsx');
      if (fs.existsSync(initialSamplePath)) {
        return {
          buffer: fs.readFileSync(initialSamplePath),
          fileName: '11 Monitoring RPM 02 - 08 NOV 2026.xlsx',
        };
      }
    } catch (err) {
      console.error(`Error reading excel file ${versionId} locally:`, err);
    }
  }

  return null;
}

// 8. Trigger Netlify Build Hook securely from backend
export async function triggerBuildHook(reason: string): Promise<{ triggered: boolean; error?: string; status?: number }> {
  const hookUrl = process.env.NETLIFY_BUILD_HOOK_URL;
  if (!hookUrl) {
    return {
      triggered: false,
      error: 'NETLIFY_BUILD_HOOK_URL belum disetel (data tetap tersimpan & langsung aktif secara real-time untuk semua pengunjung melalui Netlify Blobs).',
    };
  }

  try {
    const res = await fetch(hookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        trigger_title: `Automated RPM Deploy: ${reason}`,
      }),
    });

    if (res.ok) {
      return { triggered: true, status: res.status };
    } else {
      const text = await res.text();
      return {
        triggered: false,
        status: res.status,
        error: `Netlify Build Hook error status: ${res.status} (${text})`,
      };
    }
  } catch (err: any) {
    return {
      triggered: false,
      error: `Failed to trigger Netlify Build Hook: ${err.message}`,
    };
  }
}
