import type { ArticleDraft, ImageAsset } from '../types';

const DB_NAME = 'rubima-editor-db';
const DB_VERSION = 1;
const STORE_NAME = 'workspace';
const KEY_DRAFT = 'draft';
const KEY_IMAGES = 'images';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveWorkspace(draft: ArticleDraft, images: ImageAsset[]): Promise<void> {
  if (typeof indexedDB === 'undefined') return;
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.put(draft, KEY_DRAFT);
    store.put(images, KEY_IMAGES);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

export async function loadWorkspace(): Promise<{ draft: ArticleDraft | null; images: ImageAsset[] }> {
  if (typeof indexedDB === 'undefined') return { draft: null, images: [] };
  const db = await openDb();
  try {
    const result = await new Promise<{ draft: ArticleDraft | null; images: ImageAsset[] }>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const draftReq = store.get(KEY_DRAFT);
      const imagesReq = store.get(KEY_IMAGES);
      tx.oncomplete = () => {
        resolve({
          draft: (draftReq.result as ArticleDraft | undefined) ?? null,
          images: (imagesReq.result as ImageAsset[] | undefined) ?? [],
        });
      };
      tx.onerror = () => reject(tx.error);
    });
    return result;
  } finally {
    db.close();
  }
}
