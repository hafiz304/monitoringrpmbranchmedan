// Central API configuration for Supabase Edge Function (rpm-api)
export const SUPABASE_RPM_API_URL =
  ((import.meta as any).env?.VITE_SUPABASE_RPM_API_URL as string | undefined) ||
  'https://foadaiedwumjmktxcrkj.supabase.co/functions/v1/rpm-api';

export const getVersionHistoryUrl = () =>
  `${SUPABASE_RPM_API_URL}?action=history&t=${Date.now()}`;

export const getPreviewVersionUrl = (versionId: string) =>
  `${SUPABASE_RPM_API_URL}?action=preview&versionId=${encodeURIComponent(versionId)}&t=${Date.now()}`;

export const getDownloadArchiveUrl = (versionId: string) =>
  `${SUPABASE_RPM_API_URL}?action=download&versionId=${encodeURIComponent(versionId)}`;

export const getSaveVersionUrl = () =>
  `${SUPABASE_RPM_API_URL}?action=save-version`;

export const getSaveVersionFileUrl = (versionId: string, fileName: string) =>
  `${SUPABASE_RPM_API_URL}?action=save-version-file&versionId=${encodeURIComponent(versionId)}&fileName=${encodeURIComponent(fileName)}`;

export const getRestoreVersionUrl = () =>
  `${SUPABASE_RPM_API_URL}?action=restore-version`;
