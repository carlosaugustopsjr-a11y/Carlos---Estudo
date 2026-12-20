const DB_NAME = 'camara_quest_audio_v1';
const DB_VERSION = 1;
const STORE_AUDIO = 'audio_clips';
const STORE_SCRIPTS = 'podcast_scripts';

interface StoredAudioClip {
  key: string;
  buffer: ArrayBuffer;
  mimeType: string;
  durationSec: number;
  savedAt: number;
}

interface StoredPodcastScript {
  key: string;
  script: unknown;
  savedAt: number;
}

function openAudioDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_AUDIO)) {
          db.createObjectStore(STORE_AUDIO, { keyPath: 'key' });
        }
        if (!db.objectStoreNames.contains(STORE_SCRIPTS)) {
          db.createObjectStore(STORE_SCRIPTS, { keyPath: 'key' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function getCachedAudioClip(key: string): Promise<{
  buffer: ArrayBuffer;
  mimeType: string;
  durationSec: number;
} | null> {
  const db = await openAudioDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_AUDIO, 'readonly');
      const req = tx.objectStore(STORE_AUDIO).get(key);
      req.onsuccess = () => {
        const item = req.result as StoredAudioClip | undefined;
        if (item?.buffer) {
          resolve({
            buffer: item.buffer,
            mimeType: item.mimeType || 'audio/wav',
            durationSec: item.durationSec || 0,
          });
        } else {
          resolve(null);
        }
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function saveCachedAudioClip(
  key: string,
  buffer: ArrayBuffer,
  mimeType: string,
  durationSec: number
): Promise<void> {
  const db = await openAudioDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_AUDIO, 'readwrite');
      const store = tx.objectStore(STORE_AUDIO);
      store.put({
        key,
        buffer,
        mimeType,
        durationSec,
        savedAt: Date.now(),
      } satisfies StoredAudioClip);

      // Keep local audio cache bounded (max ~55 clips) so mobile Safari stays lean
      const allReq = store.getAllKeys();
      allReq.onsuccess = () => {
        const keys = allReq.result as string[];
        if (keys.length > 55) {
          const allItemsReq = store.getAll();
          allItemsReq.onsuccess = () => {
            const items = (allItemsReq.result as StoredAudioClip[]).sort(
              (a, b) => a.savedAt - b.savedAt
            );
            const excess = items.slice(0, items.length - 45);
            for (const old of excess) {
              store.delete(old.key);
            }
          };
        }
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function getCachedPodcastScript<T>(key: string): Promise<T | null> {
  const db = await openAudioDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_SCRIPTS, 'readonly');
      const req = tx.objectStore(STORE_SCRIPTS).get(key);
      req.onsuccess = () => {
        const item = req.result as StoredPodcastScript | undefined;
        resolve(item ? (item.script as T) : null);
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function saveCachedPodcastScript(key: string, script: unknown): Promise<void> {
  const db = await openAudioDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_SCRIPTS, 'readwrite');
      tx.objectStore(STORE_SCRIPTS).put({
        key,
        script,
        savedAt: Date.now(),
      } satisfies StoredPodcastScript);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}
