import type { StudyAppState } from '../types/study';

const LOCAL_STATE_KEY = 'camara_quest_2027_state_v1';
const IDB_NAME = 'CamaraQuest2027DB';
const IDB_VERSION = 2;
const STORE_PDFS = 'pdf_files';
const STORE_SNAPSHOTS = 'state_snapshots';
const STORE_EXTRACTED = 'extracted_docs';

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB indisponível neste navegador.'));
      return;
    }
    const request = indexedDB.open(IDB_NAME, IDB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_PDFS)) {
        db.createObjectStore(STORE_PDFS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_SNAPSHOTS)) {
        db.createObjectStore(STORE_SNAPSHOTS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_EXTRACTED)) {
        db.createObjectStore(STORE_EXTRACTED, { keyPath: 'documentId' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Erro ao abrir IndexedDB'));
  });
}

export function loadStateFromLocalStorage(): StudyAppState | null {
  try {
    const raw = localStorage.getItem(LOCAL_STATE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StudyAppState;
    if (!parsed || typeof parsed !== 'object' || !parsed.settings || !Array.isArray(parsed.subjects)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveStateToLocalStorage(
  state: StudyAppState,
  options?: { mirrorIndexedDb?: boolean }
): void {
  const mirrorIndexedDb = options?.mirrorIndexedDb ?? false;
  try {
    localStorage.setItem(LOCAL_STATE_KEY, JSON.stringify(state));
  } catch (err) {
    console.warn('Falha ao gravar no localStorage:', err);
  }
  if (!mirrorIndexedDb) return;
  // Mirror snapshot asynchronously in IndexedDB only when offline mode / offline packs need local durability
  openDatabase()
    .then((db) => {
      const tx = db.transaction(STORE_SNAPSHOTS, 'readwrite');
      tx.objectStore(STORE_SNAPSHOTS).put({
        id: 'latest',
        updatedAt: new Date().toISOString(),
        state,
      });
    })
    .catch(() => {});
}

export async function savePdfBlob(id: string, file: File): Promise<void> {
  const db = await openDatabase();
  const buffer = await file.arrayBuffer();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_PDFS, 'readwrite');
    tx.objectStore(STORE_PDFS).put({
      id,
      name: file.name,
      type: file.type || 'application/pdf',
      size: file.size,
      data: buffer,
      savedAt: new Date().toISOString(),
    });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function savePdfArrayBuffer(
  id: string,
  name: string,
  buffer: ArrayBuffer
): Promise<void> {
  const db = await openDatabase();
  const copy = buffer.slice(0);
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_PDFS, 'readwrite');
    tx.objectStore(STORE_PDFS).put({
      id,
      name,
      type: 'application/pdf',
      size: copy.byteLength,
      data: copy,
      savedAt: new Date().toISOString(),
    });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getPdfBlobUrl(id: string): Promise<string | null> {
  try {
    const db = await openDatabase();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_PDFS, 'readonly');
      const req = tx.objectStore(STORE_PDFS).get(id);
      req.onsuccess = () => {
        const record = req.result as { data?: ArrayBuffer; type?: string } | undefined;
        if (!record?.data) {
          resolve(null);
          return;
        }
        const blob = new Blob([record.data], { type: record.type || 'application/pdf' });
        resolve(URL.createObjectURL(blob));
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function getPdfArrayBuffer(id: string): Promise<ArrayBuffer | null> {
  try {
    const db = await openDatabase();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_PDFS, 'readonly');
      const req = tx.objectStore(STORE_PDFS).get(id);
      req.onsuccess = () => {
        const record = req.result as { data?: ArrayBuffer } | undefined;
        resolve(record?.data ?? null);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function deletePdfBlob(id: string): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_PDFS, 'readwrite');
      tx.objectStore(STORE_PDFS).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
}

export async function saveExtractedDocument(payload: unknown): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_EXTRACTED, 'readwrite');
    tx.objectStore(STORE_EXTRACTED).put(payload);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getExtractedDocument<T = unknown>(documentId: string): Promise<T | null> {
  try {
    const db = await openDatabase();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_EXTRACTED, 'readonly');
      const req = tx.objectStore(STORE_EXTRACTED).get(documentId);
      req.onsuccess = () => resolve((req.result as T | undefined) ?? null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function deleteExtractedDocument(documentId: string): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_EXTRACTED, 'readwrite');
      tx.objectStore(STORE_EXTRACTED).delete(documentId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
}

export interface LocalPcCacheStats {
  pdfCount: number;
  extractedCount: number;
  totalBytes: number;
}

export async function getLocalPcCacheStats(): Promise<LocalPcCacheStats> {
  try {
    const db = await openDatabase();
    const pdfInfo = await new Promise<{ count: number; bytes: number }>((resolve) => {
      const tx = db.transaction(STORE_PDFS, 'readonly');
      const req = tx.objectStore(STORE_PDFS).getAll();
      req.onsuccess = () => {
        const items = (req.result as Array<{ size?: number; data?: ArrayBuffer }>) ?? [];
        let bytes = 0;
        for (const it of items) {
          bytes += it.size ?? it.data?.byteLength ?? 0;
        }
        resolve({ count: items.length, bytes });
      };
      req.onerror = () => resolve({ count: 0, bytes: 0 });
    });

    const extInfo = await new Promise<{ count: number; bytes: number }>((resolve) => {
      const tx = db.transaction(STORE_EXTRACTED, 'readonly');
      const req = tx.objectStore(STORE_EXTRACTED).getAll();
      req.onsuccess = () => {
        const items = (req.result as unknown[]) ?? [];
        let bytes = 0;
        for (const it of items) {
          try {
            bytes += JSON.stringify(it).length;
          } catch {
            // ignore
          }
        }
        resolve({ count: items.length, bytes });
      };
      req.onerror = () => resolve({ count: 0, bytes: 0 });
    });

    return {
      pdfCount: pdfInfo.count,
      extractedCount: extInfo.count,
      totalBytes: pdfInfo.bytes + extInfo.bytes,
    };
  } catch {
    return { pdfCount: 0, extractedCount: 0, totalBytes: 0 };
  }
}

export async function clearLocalPcCaches(preserveDocIds?: Set<string>): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve) => {
      const tx = db.transaction([STORE_PDFS, STORE_EXTRACTED, STORE_SNAPSHOTS], 'readwrite');
      const pdfStore = tx.objectStore(STORE_PDFS);
      const extStore = tx.objectStore(STORE_EXTRACTED);
      const snapStore = tx.objectStore(STORE_SNAPSHOTS);

      snapStore.clear();

      if (!preserveDocIds || preserveDocIds.size === 0) {
        pdfStore.clear();
        extStore.clear();
      } else {
        const pdfKeysReq = pdfStore.getAllKeys();
        pdfKeysReq.onsuccess = () => {
          for (const key of pdfKeysReq.result) {
            if (!preserveDocIds.has(String(key))) {
              pdfStore.delete(key);
            }
          }
        };
        const extKeysReq = extStore.getAllKeys();
        extKeysReq.onsuccess = () => {
          for (const key of extKeysReq.result) {
            if (!preserveDocIds.has(String(key))) {
              extStore.delete(key);
            }
          }
        };
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // ignore
  }
}

export function exportBackupJson(state: StudyAppState): void {
  const payload = {
    app: 'Câmara Quest 2027',
    exportedAt: new Date().toISOString(),
    schemaVersion: state.version,
    state,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `camara-quest-2027-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function validateImportedBackup(rawText: string): StudyAppState | null {
  try {
    const parsed = JSON.parse(rawText) as { state?: StudyAppState } & Partial<StudyAppState>;
    const candidate = parsed.state ?? (parsed as StudyAppState);
    if (
      !candidate ||
      typeof candidate !== 'object' ||
      !candidate.settings ||
      !Array.isArray(candidate.subjects) ||
      !Array.isArray(candidate.lessons)
    ) {
      return null;
    }
    return candidate;
  } catch {
    return null;
  }
}

export function exportFlashcardsAnkiTsv(
  cards: Array<{ front: string; back: string; tags: string[]; type: string; subjectName: string }>
): void {
  const escapeHtml = (str: string) =>
    str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/\n/g, '<br>')
      .replace(/\t/g, ' ');

  const lines = cards.map((c) => {
    const frontHtml = `<b>[${escapeHtml(c.subjectName)}]</b><br>${escapeHtml(c.front)}`;
    const backHtml = escapeHtml(c.back);
    const tagsStr = ['CamaraQuest2027', c.type, ...c.tags]
      .map((t) => t.replace(/\s+/g, '_'))
      .join(' ');
    return `${frontHtml}\t${backHtml}\t${tagsStr}`;
  });

  // UTF-8 BOM ensures Anki & Excel preserve Portuguese accents cleanly
  const content = '\uFEFF' + lines.join('\n');
  const blob = new Blob([content], { type: 'text/tab-separated-values;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `camara-quest-2027-anki-${new Date().toISOString().slice(0, 10)}.tsv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
