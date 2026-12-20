import type { StudyAppState } from '../types/study';

const DRIVE_API_BASE = 'https://www.googleapis.com/drive/v3';
const DRIVE_UPLOAD_BASE = 'https://www.googleapis.com/upload/drive/v3';
const APP_CLOUD_CACHE_FOLDER_NAME = 'Câmara Quest 2027 — Cache e Dados';
const APP_STATE_FILE_NAME = 'camara-quest-state.json';

export interface DriveCloudCacheStatus {
  folderId: string | null;
  folderName: string;
  fileCount: number;
  totalBytes: number;
  lastModified: string | null;
  hasStateFile: boolean;
}

export interface DriveCloudStateResult {
  found: boolean;
  state: StudyAppState | null;
  modifiedTime: string | null;
  fileId: string | null;
}

export interface DriveCloudSaveResult {
  ok: boolean;
  fileId: string;
  modifiedTime: string;
  sizeBytes: number;
}

function sanitizeCacheDocId(id: string): string | null {
  const cleaned = id.trim();
  if (!cleaned || cleaned.length > 160 || !/^[a-zA-Z0-9._-]+$/.test(cleaned)) {
    return null;
  }
  return cleaned;
}

function escapeDriveQueryLiteral(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

function randomBoundary(): string {
  const bytes = new Uint8Array(12);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return `cq2027_${Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')}`;
}

// In-memory ID cache to turn every auto-save into a single fast PATCH (~150ms) instead of 3 Drive lookups
let cachedAppFolderId: string | null = null;
let cachedStateFileId: string | null = null;

export function clearDriveCloudCacheIds(): void {
  cachedAppFolderId = null;
  cachedStateFileId = null;
}

async function findAllAppCacheFolders(token: string): Promise<Array<{ id: string; modifiedTime?: string }>> {
  const q = `name = '${escapeDriveQueryLiteral(APP_CLOUD_CACHE_FOLDER_NAME)}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`;
  const url = `${DRIVE_API_BASE}/files?q=${encodeURIComponent(q)}&orderBy=modifiedTime%20desc&fields=files(id,name,modifiedTime)&pageSize=10`;
  const resp = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (resp.status === 401) {
    clearDriveCloudCacheIds();
    throw new Error('Sessão Google Drive expirada. Reconecte para sincronizar.');
  }
  if (resp.status === 403) {
    throw new Error(
      'Permissão de escrita do cache no Google Drive ainda não concedida.'
    );
  }
  if (!resp.ok) {
    throw new Error(`Erro ao consultar pasta de cache no Google Drive (HTTP ${resp.status}).`);
  }
  const data = (await resp.json()) as { files?: Array<{ id: string; modifiedTime?: string }> };
  return data.files ?? [];
}

async function findAppCacheFolderId(token: string): Promise<string | null> {
  if (cachedAppFolderId) return cachedAppFolderId;
  const folders = await findAllAppCacheFolders(token);
  cachedAppFolderId = folders[0]?.id ?? null;
  return cachedAppFolderId;
}

async function ensureAppCacheFolderId(token: string): Promise<string> {
  const existing = await findAppCacheFolderId(token);
  if (existing) return existing;

  const createResp = await fetch(`${DRIVE_API_BASE}/files?fields=id,name`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name: APP_CLOUD_CACHE_FOLDER_NAME,
      mimeType: 'application/vnd.google-apps.folder',
      description:
        'Pasta criada automaticamente pelo Câmara Quest 2027 para armazenar progresso, anotações e caches de extração na nuvem.',
    }),
  });

  if (createResp.status === 401 || createResp.status === 403) {
    clearDriveCloudCacheIds();
    throw new Error(
      'Sessão Google Drive sem permissão ativa para gravação na pasta de cache.'
    );
  }
  if (!createResp.ok) {
    throw new Error(
      `Não foi possível criar pasta de cache no Google Drive (HTTP ${createResp.status}).`
    );
  }

  const created = (await createResp.json()) as { id: string };
  cachedAppFolderId = created.id;
  return created.id;
}

async function findFileInAppFolder(
  token: string,
  folderId: string,
  fileName: string
): Promise<{ id: string; modifiedTime?: string; size?: string } | null> {
  if (fileName === APP_STATE_FILE_NAME && cachedStateFileId && cachedAppFolderId === folderId) {
    return { id: cachedStateFileId };
  }
  const q = `'${escapeDriveQueryLiteral(folderId)}' in parents and name = '${escapeDriveQueryLiteral(fileName)}' and trashed = false`;
  const url = `${DRIVE_API_BASE}/files?q=${encodeURIComponent(q)}&orderBy=modifiedTime%20desc&fields=files(id,name,modifiedTime,size)&pageSize=5`;
  const resp = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!resp.ok) return null;
  const data = (await resp.json()) as {
    files?: Array<{ id: string; modifiedTime?: string; size?: string }>;
  };
  const found = data.files?.[0] ?? null;
  if (found && fileName === APP_STATE_FILE_NAME) {
    cachedStateFileId = found.id;
  }
  return found;
}

async function upsertJsonInAppFolder(
  token: string,
  folderId: string,
  fileName: string,
  jsonPayload: unknown,
  options?: { keepalive?: boolean }
): Promise<{ fileId: string; modifiedTime: string; sizeBytes: number }> {
  const jsonString = JSON.stringify(jsonPayload);
  const sizeBytes = new TextEncoder().encode(jsonString).byteLength;
  if (sizeBytes > 18 * 1024 * 1024) {
    throw new Error('Payload de cache excede o limite de 18 MB por arquivo.');
  }
  // Browser fetch keepalive only supports payloads <= 60 KB
  const safeKeepalive = Boolean(options?.keepalive && sizeBytes <= 58_000);

  const existing = await findFileInAppFolder(token, folderId, fileName);
  if (existing) {
    const patchResp = await fetch(
      `${DRIVE_UPLOAD_BASE}/files/${encodeURIComponent(existing.id)}?uploadType=media&fields=id,modifiedTime,size`,
      {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json; charset=UTF-8',
        },
        body: jsonString,
        keepalive: safeKeepalive,
      }
    );
    if (patchResp.status === 404 && fileName === APP_STATE_FILE_NAME) {
      // Cached file was deleted manually in Drive — reset cache and recreate cleanly
      cachedStateFileId = null;
      return upsertJsonInAppFolder(token, folderId, fileName, jsonPayload, options);
    }
    if (!patchResp.ok) {
      if (patchResp.status === 401) clearDriveCloudCacheIds();
      throw new Error(`Falha ao atualizar cache no Google Drive (HTTP ${patchResp.status}).`);
    }
    const updated = (await patchResp.json()) as { id: string; modifiedTime?: string };
    if (fileName === APP_STATE_FILE_NAME) cachedStateFileId = updated.id;
    return {
      fileId: updated.id,
      modifiedTime: updated.modifiedTime ?? new Date().toISOString(),
      sizeBytes,
    };
  }

  const boundary = randomBoundary();
  const metadata = JSON.stringify({
    name: fileName,
    parents: [folderId],
    mimeType: 'application/json',
  });
  const multipartBody = [
    `--${boundary}`,
    'Content-Type: application/json; charset=UTF-8',
    '',
    metadata,
    `--${boundary}`,
    'Content-Type: application/json; charset=UTF-8',
    '',
    jsonString,
    `--${boundary}--`,
  ].join('\r\n');

  const postResp = await fetch(
    `${DRIVE_UPLOAD_BASE}/files?uploadType=multipart&fields=id,modifiedTime,size`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body: multipartBody,
      keepalive: safeKeepalive,
    }
  );
  if (!postResp.ok) {
    if (postResp.status === 401) clearDriveCloudCacheIds();
    throw new Error(`Falha ao criar arquivo de cache no Google Drive (HTTP ${postResp.status}).`);
  }
  const created = (await postResp.json()) as { id: string; modifiedTime?: string };
  if (fileName === APP_STATE_FILE_NAME) cachedStateFileId = created.id;
  return {
    fileId: created.id,
    modifiedTime: created.modifiedTime ?? new Date().toISOString(),
    sizeBytes,
  };
}

export async function fetchDriveCloudCacheStatus(
  token: string
): Promise<DriveCloudCacheStatus> {
  const folderId = await findAppCacheFolderId(token);
  if (!folderId) {
    return {
      folderId: null,
      folderName: APP_CLOUD_CACHE_FOLDER_NAME,
      fileCount: 0,
      totalBytes: 0,
      lastModified: null,
      hasStateFile: false,
    };
  }

  const q = `'${escapeDriveQueryLiteral(folderId)}' in parents and trashed = false`;
  const listResp = await fetch(
    `${DRIVE_API_BASE}/files?q=${encodeURIComponent(q)}&fields=files(id,name,size,modifiedTime)&pageSize=200`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
  if (!listResp.ok) {
    throw new Error(`Falha ao listar arquivos de cache no Drive (HTTP ${listResp.status}).`);
  }
  const listData = (await listResp.json()) as {
    files?: Array<{ id: string; name: string; size?: string; modifiedTime?: string }>;
  };
  const files = listData.files ?? [];
  let totalBytes = 0;
  let lastModified: string | null = null;
  let hasStateFile = false;
  for (const f of files) {
    totalBytes += Number(f.size ?? 0) || 0;
    if (f.name === APP_STATE_FILE_NAME) {
      hasStateFile = true;
      cachedStateFileId = f.id;
    }
    if (f.modifiedTime && (!lastModified || f.modifiedTime > lastModified)) {
      lastModified = f.modifiedTime;
    }
  }

  return {
    folderId,
    folderName: APP_CLOUD_CACHE_FOLDER_NAME,
    fileCount: files.length,
    totalBytes,
    lastModified,
    hasStateFile,
  };
}

function scoreCloudStateRichness(st: StudyAppState | null): number {
  if (!st) return -1;
  const realLessons = (st.lessons ?? []).filter((l) => l.origin !== 'demonstracao').length;
  const rewrittenChapters = (st.lessons ?? []).reduce(
    (acc, l) =>
      acc + (l.chapters ?? []).filter((c) => (c.didacticRewriteVersion ?? 0) >= 1).length,
    0
  );
  const progressEntries = Object.values(st.lessonProgress ?? {}).reduce(
    (acc, p) =>
      acc +
      (p.completedChapterIds?.length ?? 0) +
      (p.completedStages?.length ?? 0),
    0
  );
  const inauguralCount =
    (st.inauguralLesson?.completedChapterIds?.length ?? 0) +
    Object.keys(st.inauguralLesson?.challengeAnswers ?? {}).length;
  return (
    realLessons * 50 +
    rewrittenChapters * 15 +
    (st.libraryDocuments?.length ?? 0) * 10 +
    progressEntries * 8 +
    inauguralCount * 10 +
    (st.pdfAnnotations?.length ?? 0) * 5 +
    Math.min(500, st.xp ?? 0)
  );
}

export async function loadStateFromDriveCloud(
  token: string
): Promise<DriveCloudStateResult> {
  // Always inspect all matching cache folders sorted by modifiedTime desc so duplicate folders can never hide saved data
  const folders = await findAllAppCacheFolders(token);
  if (folders.length === 0) {
    return { found: false, state: null, modifiedTime: null, fileId: null };
  }

  let best: {
    folderId: string;
    fileId: string;
    modifiedTime: string | null;
    state: StudyAppState;
    richness: number;
  } | null = null;

  for (const folder of folders.slice(0, 5)) {
    const q = `'${escapeDriveQueryLiteral(folder.id)}' in parents and name = '${escapeDriveQueryLiteral(APP_STATE_FILE_NAME)}' and trashed = false`;
    const listUrl = `${DRIVE_API_BASE}/files?q=${encodeURIComponent(q)}&orderBy=modifiedTime%20desc&fields=files(id,name,modifiedTime,size)&pageSize=3`;
    const listResp = await fetch(listUrl, {
      headers: { Authorization: `Bearer ${token}` },
    }).catch(() => null);
    if (!listResp || !listResp.ok) continue;

    const listData = (await listResp.json().catch(() => ({}))) as {
      files?: Array<{ id: string; modifiedTime?: string }>;
    };
    const file = listData.files?.[0];
    if (!file) continue;

    const mediaResp = await fetch(
      `${DRIVE_API_BASE}/files/${encodeURIComponent(file.id)}?alt=media`,
      { headers: { Authorization: `Bearer ${token}` } }
    ).catch(() => null);
    if (!mediaResp || !mediaResp.ok) continue;

    const parsed = (await mediaResp.json().catch(() => null)) as
      | ({ state?: StudyAppState } & Partial<StudyAppState>)
      | null;
    if (!parsed) continue;

    const resolvedState = (parsed.state ?? parsed) as StudyAppState;
    const richness = scoreCloudStateRichness(resolvedState);
    if (
      !best ||
      richness > best.richness ||
      (richness === best.richness &&
        (file.modifiedTime ?? '') > (best.modifiedTime ?? ''))
    ) {
      best = {
        folderId: folder.id,
        fileId: file.id,
        modifiedTime: file.modifiedTime ?? null,
        state: resolvedState,
        richness,
      };
    }
  }

  if (!best) {
    cachedAppFolderId = folders[0].id;
    return { found: false, state: null, modifiedTime: null, fileId: null };
  }

  cachedAppFolderId = best.folderId;
  cachedStateFileId = best.fileId;
  return {
    found: true,
    state: best.state,
    modifiedTime: best.modifiedTime,
    fileId: best.fileId,
  };
}

export async function saveStateToDriveCloud(
  token: string,
  state: StudyAppState,
  options?: { keepalive?: boolean }
): Promise<DriveCloudSaveResult> {
  const folderId = await ensureAppCacheFolderId(token);
  const saved = await upsertJsonInAppFolder(
    token,
    folderId,
    APP_STATE_FILE_NAME,
    {
      app: 'Câmara Quest 2027',
      savedAt: new Date().toISOString(),
      state,
    },
    options
  );
  return { ok: true, ...saved };
}

export async function saveExtractedToDriveCloud(
  token: string,
  documentId: string,
  payload: unknown
): Promise<{ ok: boolean; fileId: string; sizeBytes: number }> {
  const safeId = sanitizeCacheDocId(documentId);
  if (!safeId) {
    throw new Error('Identificador de documento inválido.');
  }
  const folderId = await ensureAppCacheFolderId(token);
  const saved = await upsertJsonInAppFolder(
    token,
    folderId,
    `extracted-${safeId}.json`,
    payload
  );
  return { ok: true, fileId: saved.fileId, sizeBytes: saved.sizeBytes };
}

export async function loadExtractedFromDriveCloud<T = unknown>(
  token: string,
  documentId: string
): Promise<T | null> {
  const safeId = sanitizeCacheDocId(documentId);
  if (!safeId) return null;
  const folderId = await findAppCacheFolderId(token).catch(() => null);
  if (!folderId) return null;
  const file = await findFileInAppFolder(token, folderId, `extracted-${safeId}.json`);
  if (!file) return null;
  const mediaResp = await fetch(
    `${DRIVE_API_BASE}/files/${encodeURIComponent(file.id)}?alt=media`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
  if (!mediaResp.ok) return null;
  return (await mediaResp.json()) as T;
}

export async function deleteExtractedFromDriveCloud(
  token: string,
  documentId: string
): Promise<void> {
  const safeId = sanitizeCacheDocId(documentId);
  if (!safeId) return;
  try {
    const folderId = await findAppCacheFolderId(token);
    if (!folderId) return;
    const file = await findFileInAppFolder(token, folderId, `extracted-${safeId}.json`);
    if (!file) return;
    await fetch(`${DRIVE_API_BASE}/files/${encodeURIComponent(file.id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch {
    // Non-critical cleanup
  }
}
