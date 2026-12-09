/**
 * Pre-build script to synchronize active RPM dataset from Netlify Blobs
 * into src/data/defaultData.json and public/data/active.json
 */
import fs from 'fs';
import path from 'path';

async function syncActiveData() {
  console.log('🔄 [Pre-Build] Checking for latest active RPM dataset from storage...');

  const defaultDataPath = path.resolve(process.cwd(), 'src/data/defaultData.json');
  const publicDataDir = path.resolve(process.cwd(), 'public/data');
  const publicActivePath = path.join(publicDataDir, 'active.json');

  if (!fs.existsSync(publicDataDir)) {
    fs.mkdirSync(publicDataDir, { recursive: true });
  }

  // Try fetching active dataset from Netlify Blobs
  try {
    const { getStore } = await import('@netlify/blobs');
    const metaStore = getStore({
      name: 'rpm-metadata',
      consistency: 'strong',
      region: 'us-east-2',
    });
    const activeData = await metaStore.get('active.json', { type: 'json' });

    if (activeData && activeData.stores && activeData.meta) {
      console.log(`✅ [Pre-Build] Retrieved active dataset from Netlify Blobs: "${activeData.meta.period}" (${activeData.stores.length} toko)`);
      fs.writeFileSync(defaultDataPath, JSON.stringify(activeData, null, 2), 'utf8');
      fs.writeFileSync(publicActivePath, JSON.stringify(activeData), 'utf8');
      return;
    }
  } catch (err) {
    console.warn('⚠️ [Pre-Build] Warning fetching from Netlify Blobs:', err.message);
  }

  // Check local fallback directory if present
  const localActivePath = path.resolve(process.cwd(), 'public/data/blob_fallback/active.json');
  if (fs.existsSync(localActivePath)) {
    try {
      const activeData = JSON.parse(fs.readFileSync(localActivePath, 'utf8'));
      if (activeData && activeData.stores) {
        console.log(`✅ [Pre-Build] Synchronized active dataset from local fallback: "${activeData.meta?.period}"`);
        fs.writeFileSync(defaultDataPath, JSON.stringify(activeData, null, 2), 'utf8');
        fs.writeFileSync(publicActivePath, JSON.stringify(activeData), 'utf8');
        return;
      }
    } catch (err) {
      console.warn('⚠️ [Pre-Build] Error reading local active.json:', err.message);
    }
  }

  // Ensure public/data/active.json exists from defaultData.json
  if (fs.existsSync(defaultDataPath)) {
    try {
      const defaultData = fs.readFileSync(defaultDataPath, 'utf8');
      fs.writeFileSync(publicActivePath, defaultData, 'utf8');
      console.log('ℹ️ [Pre-Build] Preserving bundled default dataset for build.');
    } catch (err) {
      console.error('❌ [Pre-Build] Error copying defaultData.json:', err.message);
    }
  }
}

syncActiveData().catch((err) => {
  console.error('❌ [Pre-Build] Sync failed with error:', err);
  // Do not fail build, fallback to bundled defaultData.json
  process.exit(0);
});
