import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const ADMIN_PASSWORD = "0215026476";

const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-admin-password",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

const NO_CACHE_JSON_HEADERS: Record<string, string> = {
  ...CORS_HEADERS,
  "Content-Type": "application/json",
  "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
  "Pragma": "no-cache",
  "Expires": "0",
};

function getSupabaseAdmin() {
  const url = Deno.env.get("SUPABASE_URL")!;
  let key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  if (!key) {
    const secretKeysRaw = Deno.env.get("SUPABASE_SECRET_KEYS");
    if (secretKeysRaw) {
      try {
        const parsed = JSON.parse(secretKeysRaw);
        key = parsed["default"] || (Object.values(parsed)[0] as string) || "";
      } catch {
        // ignore parse error
      }
    }
  }
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function rowToVersionRecord(row: any) {
  return {
    id: row.id,
    fileName: row.file_name,
    fileSize: row.file_size ?? undefined,
    uploadedAt: row.uploaded_at,
    uploadedBy: row.uploaded_by || { name: "Admin RPM" },
    summary: row.summary || {},
    status: row.status === "active" ? "active" : "archived",
    notes: row.notes ?? undefined,
  };
}

async function fetchManifest(supabaseAdmin: any) {
  const { data: stateRow } = await supabaseAdmin
    .from("rpm_app_state")
    .select("active_version_id, updated_at")
    .eq("id", 1)
    .maybeSingle();

  const { data: rows, error: listErr } = await supabaseAdmin
    .from("rpm_versions")
    .select("id, file_name, file_size, uploaded_at, uploaded_by, summary, status, notes, storage_path")
    .order("uploaded_at", { ascending: false });

  if (listErr) throw listErr;

  const versions = (rows || []).map(rowToVersionRecord);
  const activeId =
    stateRow?.active_version_id ||
    versions.find((v: any) => v.status === "active")?.id ||
    versions[0]?.id ||
    "";

  const normalizedVersions = versions.map((v: any) => ({
    ...v,
    status: v.id === activeId ? "active" : "archived",
  }));

  return {
    activeVersionId: activeId,
    lastUpdated: stateRow?.updated_at || normalizedVersions[0]?.uploadedAt || new Date().toISOString(),
    versions: normalizedVersions,
  };
}

async function resolveVersionPayload(supabaseAdmin: any, row: any) {
  if (!row?.payload) return null;
  if (row.payload._storageKey) {
    const { data: blob, error } = await supabaseAdmin.storage
      .from("rpm-archives")
      .download(row.payload._storageKey);
    if (error || !blob) {
      throw new Error(`Gagal membaca payload dari Storage (${row.payload._storageKey}): ${error?.message || "Not found"}`);
    }
    const text = await blob.text();
    return JSON.parse(text);
  }
  return row.payload;
}

async function triggerOptionalBuildHook(reason: string) {
  const hookUrl = Deno.env.get("NETLIFY_BUILD_HOOK_URL");
  if (!hookUrl) {
    return {
      triggered: false,
      message: "Data tersimpan permanen di Supabase & langsung aktif real-time untuk seluruh pengguna.",
    };
  }
  try {
    const res = await fetch(hookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ trigger_title: `Automated RPM Deploy: ${reason}` }),
      signal: AbortSignal.timeout(4000),
    });
    return {
      triggered: res.ok,
      status: res.status,
      message: res.ok
        ? "Data tersimpan di Supabase & Netlify Build Hook berhasil dipicu."
        : `Data tersimpan di Supabase (Build Hook status: ${res.status}).`,
    };
  } catch (err: any) {
    return {
      triggered: false,
      message: `Data tersimpan di Supabase (Build Hook warning: ${err.message}).`,
    };
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("", { status: 200, headers: CORS_HEADERS });
  }

  const supabaseAdmin = getSupabaseAdmin();
  const url = new URL(req.url);
  const action = url.searchParams.get("action") || (req.method === "GET" ? "history" : "");

  try {
    // 1. GET: History, Active Data, or Historical Version Preview
    if (req.method === "GET" && (action === "history" || action === "preview")) {
      const versionId = url.searchParams.get("versionId");
      const fetchActiveOnly = url.searchParams.get("active") === "true";

      if (versionId || action === "preview") {
        if (!versionId) {
          return new Response(
            JSON.stringify({ success: false, error: "Parameter versionId wajib disertakan." }),
            { status: 400, headers: NO_CACHE_JSON_HEADERS }
          );
        }

        const { data: row, error } = await supabaseAdmin
          .from("rpm_versions")
          .select("*")
          .eq("id", versionId)
          .maybeSingle();

        if (error) throw error;
        if (!row) {
          return new Response(
            JSON.stringify({ success: false, error: `Versi data '${versionId}' tidak ditemukan.` }),
            { status: 404, headers: NO_CACHE_JSON_HEADERS }
          );
        }

        const versionData = await resolveVersionPayload(supabaseAdmin, row);
        return new Response(
          JSON.stringify({
            success: true,
            record: rowToVersionRecord(row),
            versionData,
          }),
          { status: 200, headers: NO_CACHE_JSON_HEADERS }
        );
      }

      const manifest = await fetchManifest(supabaseAdmin);

      let activeData: any = null;
      if (manifest.activeVersionId) {
        const { data: activeRow, error: activeErr } = await supabaseAdmin
          .from("rpm_versions")
          .select("payload")
          .eq("id", manifest.activeVersionId)
          .maybeSingle();
        if (activeErr) throw activeErr;
        activeData = await resolveVersionPayload(supabaseAdmin, activeRow);
      }

      if (fetchActiveOnly) {
        return new Response(
          JSON.stringify({
            success: true,
            storageSource: "supabase",
            activeVersionId: manifest.activeVersionId,
            activeData,
          }),
          { status: 200, headers: NO_CACHE_JSON_HEADERS }
        );
      }

      return new Response(
        JSON.stringify({
          success: true,
          storageSource: "supabase",
          manifest,
          activeData,
        }),
        { status: 200, headers: NO_CACHE_JSON_HEADERS }
      );
    }

    // 2. GET: Download Original Excel Archive from Supabase Storage
    if (req.method === "GET" && action === "download") {
      const versionId = url.searchParams.get("versionId");
      if (!versionId) {
        return new Response(
          JSON.stringify({ success: false, error: "Parameter versionId wajib disertakan." }),
          { status: 400, headers: NO_CACHE_JSON_HEADERS }
        );
      }

      const { data: row, error: rowErr } = await supabaseAdmin
        .from("rpm_versions")
        .select("file_name, storage_path")
        .eq("id", versionId)
        .maybeSingle();

      if (rowErr) throw rowErr;
      if (!row || !row.storage_path) {
        return new Response(
          JSON.stringify({
            success: false,
            error: `File Excel arsip untuk versi '${versionId}' tidak tersedia di penyimpanan.`,
          }),
          { status: 404, headers: NO_CACHE_JSON_HEADERS }
        );
      }

      const { data: blob, error: dlErr } = await supabaseAdmin.storage
        .from("rpm-archives")
        .download(row.storage_path);

      if (dlErr || !blob) {
        return new Response(
          JSON.stringify({
            success: false,
            error: `Gagal mengunduh file arsip: ${dlErr?.message || "File tidak ditemukan"}`,
          }),
          { status: 404, headers: NO_CACHE_JSON_HEADERS }
        );
      }

      const arrBuf = await blob.arrayBuffer();
      return new Response(arrBuf, {
        status: 200,
        headers: {
          ...CORS_HEADERS,
          "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          "Content-Disposition": `attachment; filename="${encodeURIComponent(row.file_name)}"`,
          "Cache-Control": "no-cache",
        },
      });
    }

    // 3. POST: Save New Version JSON & Set as Active Dataset
    if (req.method === "POST" && action === "save-version") {
      const body = await req.json();
      const { password, data, fileName, fileSize, uploadedBy, notes, customId, uploadedAtOverride } = body || {};

      if (!password || String(password).trim() !== ADMIN_PASSWORD) {
        return new Response(
          JSON.stringify({
            success: false,
            error: "Otorisasi ditolak. Password admin salah atau tidak disertakan.",
          }),
          { status: 401, headers: NO_CACHE_JSON_HEADERS }
        );
      }

      if (!data || !data.meta || !data.stores || !Array.isArray(data.stores) || data.stores.length === 0) {
        return new Response(
          JSON.stringify({
            success: false,
            error: "Dataset RPM tidak valid. Pastikan data memuat meta dan daftar toko.",
          }),
          { status: 400, headers: NO_CACHE_JSON_HEADERS }
        );
      }

      const timestamp = uploadedAtOverride ? new Date(uploadedAtOverride) : new Date();
      const dateStr = timestamp.toISOString().replace(/[-:T.]/g, "").slice(0, 14);
      const cleanFileName = (fileName || "monitoring_rpm")
        .replace(/\.[^/.]+$/, "")
        .replace(/[^a-zA-Z0-9]/g, "_")
        .slice(0, 20);
      const versionId = customId || `ver_${dateStr}_${cleanFileName}`;

      const brands = data.meta.brands || Object.keys(data.resume_brands || {});
      const totalNetSales = Object.values(data.resume_brands || {}).reduce(
        (acc: number, b: any) => acc + (b.actual_net_sales || 0),
        0
      );
      const totalQtySales = Object.values(data.resume_brands || {}).reduce(
        (acc: number, b: any) => acc + (b.actual_qty || 0),
        0
      );

      const summary = {
        period: String(data.meta.period || "").replace("MONITORING RPM PERIODE ", "").trim(),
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
      };

      const uploader = {
        name: uploadedBy?.name || "Administrator",
        role: uploadedBy?.role || "Retail Analyst",
        branch: uploadedBy?.branch || "Alfamidi Branch Medan",
      };

      const versionNotes = notes || `Pembaruan dataset mingguan periode ${data.meta.period}`;

      // Store full JSON payload in Supabase Storage to avoid PostgREST/Postgres JSONB timeout on large datasets
      const payloadStorageKey = `${versionId}.json`;
      const payloadBytes = new TextEncoder().encode(JSON.stringify(data));
      const { error: payloadUploadErr } = await supabaseAdmin.storage
        .from("rpm-archives")
        .upload(payloadStorageKey, payloadBytes, {
          contentType: "application/json",
          upsert: true,
        });
      if (payloadUploadErr) throw payloadUploadErr;

      // Archive previous active versions without deleting or overwriting any row
      const { error: archiveErr } = await supabaseAdmin
        .from("rpm_versions")
        .update({ status: "archived" })
        .neq("id", versionId);
      if (archiveErr) throw archiveErr;

      // Insert (or update if customId seeded) new active version with lightweight pointer in Postgres
      const { error: insertErr } = await supabaseAdmin.from("rpm_versions").upsert({
        id: versionId,
        file_name: fileName || "Monitoring RPM.xlsx",
        file_size: fileSize || null,
        uploaded_at: timestamp.toISOString(),
        uploaded_by: uploader,
        summary,
        status: "active",
        notes: versionNotes,
        payload: { _storageKey: payloadStorageKey },
      });
      if (insertErr) throw insertErr;

      // Point active state singleton to new version
      const { error: stateErr } = await supabaseAdmin.from("rpm_app_state").upsert({
        id: 1,
        active_version_id: versionId,
        updated_at: new Date().toISOString(),
      });
      if (stateErr) throw stateErr;

      const manifest = await fetchManifest(supabaseAdmin);
      const deployResult = await triggerOptionalBuildHook(
        `Upload Versi Baru: ${fileName} (${summary.period})`
      );

      return new Response(
        JSON.stringify({
          success: true,
          message: "Versi data baru berhasil divalidasi, diarsipkan ke Supabase, dan diaktifkan untuk semua pengguna!",
          versionId,
          record: manifest.versions.find((v: any) => v.id === versionId),
          manifest,
          deploy: deployResult,
        }),
        { status: 200, headers: NO_CACHE_JSON_HEADERS }
      );
    }

    // 4. POST: Upload Original Binary Excel Archive to Supabase Storage
    if (req.method === "POST" && action === "save-version-file") {
      const password = req.headers.get("x-admin-password");
      if (!password || password.trim() !== ADMIN_PASSWORD) {
        return new Response(
          JSON.stringify({ success: false, error: "Otorisasi ditolak." }),
          { status: 401, headers: NO_CACHE_JSON_HEADERS }
        );
      }

      const versionId = url.searchParams.get("versionId");
      if (!versionId) {
        return new Response(
          JSON.stringify({ success: false, error: "Parameter versionId wajib disertakan." }),
          { status: 400, headers: NO_CACHE_JSON_HEADERS }
        );
      }

      const arrayBuffer = await req.arrayBuffer();
      if (!arrayBuffer || arrayBuffer.byteLength === 0) {
        return new Response(
          JSON.stringify({ success: false, error: "File Excel kosong." }),
          { status: 400, headers: NO_CACHE_JSON_HEADERS }
        );
      }

      const storagePath = `${versionId}.xlsx`;
      const { error: uploadErr } = await supabaseAdmin.storage
        .from("rpm-archives")
        .upload(storagePath, arrayBuffer, {
          contentType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          upsert: true,
        });

      if (uploadErr) throw uploadErr;

      const { error: updateErr } = await supabaseAdmin
        .from("rpm_versions")
        .update({ storage_path: storagePath, file_size: arrayBuffer.byteLength })
        .eq("id", versionId);

      if (updateErr) throw updateErr;

      return new Response(
        JSON.stringify({
          success: true,
          versionId,
          storagePath,
          bytesSaved: arrayBuffer.byteLength,
        }),
        { status: 200, headers: NO_CACHE_JSON_HEADERS }
      );
    }

    // 5. POST: Restore Historical Version to Active Dataset
    if (req.method === "POST" && action === "restore-version") {
      const body = await req.json();
      const { password, versionId } = body || {};

      if (!password || String(password).trim() !== ADMIN_PASSWORD) {
        return new Response(
          JSON.stringify({
            success: false,
            error: "Otorisasi ditolak. Password admin salah atau tidak disertakan.",
          }),
          { status: 401, headers: NO_CACHE_JSON_HEADERS }
        );
      }

      if (!versionId) {
        return new Response(
          JSON.stringify({
            success: false,
            error: "ID versi data yang ingin dipulihkan tidak disertakan.",
          }),
          { status: 400, headers: NO_CACHE_JSON_HEADERS }
        );
      }

      const { data: targetRow, error: targetErr } = await supabaseAdmin
        .from("rpm_versions")
        .select("*")
        .eq("id", versionId)
        .maybeSingle();

      if (targetErr) throw targetErr;
      if (!targetRow) {
        return new Response(
          JSON.stringify({
            success: false,
            error: `Arsip data dengan ID '${versionId}' tidak ditemukan.`,
          }),
          { status: 404, headers: NO_CACHE_JSON_HEADERS }
        );
      }

      await supabaseAdmin.from("rpm_versions").update({ status: "archived" }).neq("id", versionId);
      await supabaseAdmin.from("rpm_versions").update({ status: "active" }).eq("id", versionId);
      await supabaseAdmin.from("rpm_app_state").upsert({
        id: 1,
        active_version_id: versionId,
        updated_at: new Date().toISOString(),
      });

      const manifest = await fetchManifest(supabaseAdmin);
      const restoredData = await resolveVersionPayload(supabaseAdmin, targetRow);
      const deployResult = await triggerOptionalBuildHook(
        `Pemulihan Versi: ${targetRow.file_name} (${targetRow.summary?.period || ""})`
      );

      return new Response(
        JSON.stringify({
          success: true,
          message: `Versi data "${targetRow.file_name}" berhasil dipulihkan menjadi data aktif untuk seluruh pengguna!`,
          activeVersionId: versionId,
          activeData: restoredData,
          manifest,
          deploy: deployResult,
        }),
        { status: 200, headers: NO_CACHE_JSON_HEADERS }
      );
    }

    return new Response(
      JSON.stringify({ success: false, error: `Action '${action}' tidak dikenali.` }),
      { status: 400, headers: NO_CACHE_JSON_HEADERS }
    );
  } catch (err: any) {
    console.error("Error in rpm-api edge function:", err);
    return new Response(
      JSON.stringify({
        success: false,
        error: `Terjadi kesalahan server Supabase: ${err.message || "Unknown error"}`,
      }),
      { status: 500, headers: NO_CACHE_JSON_HEADERS }
    );
  }
});
