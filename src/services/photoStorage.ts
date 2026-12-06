import { FieldPhoto, IndependentFieldReport, InspectionTask } from '../types/forest';

const DB_NAME = 'forestguard_field_photos_db';
const DB_VERSION = 1;
const STORE_NAME = 'photos';

function openPhotoDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Failed to open IndexedDB'));
  });
}

export async function saveFieldPhotosToIdb(photos: FieldPhoto[]): Promise<boolean> {
  if (!photos || photos.length === 0) return true;
  try {
    const db = await openPhotoDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      photos.forEach((ph) => {
        if (ph.dataUrl) {
          store.put({
            id: ph.id,
            name: ph.name,
            dataUrl: ph.dataUrl,
            capturedAt: ph.capturedAt,
            caption: ph.caption,
          });
        }
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('IndexedDB write failed'));
    });
    db.close();
    return true;
  } catch {
    return false;
  }
}

export async function loadFieldPhotosFromIdb(
  photoIds: string[]
): Promise<Record<string, FieldPhoto>> {
  if (photoIds.length === 0) return {};
  try {
    const db = await openPhotoDb();
    const map: Record<string, FieldPhoto> = {};
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      let remaining = photoIds.length;
      photoIds.forEach((id) => {
        const req = store.get(id);
        req.onsuccess = () => {
          if (req.result && req.result.dataUrl) {
            map[id] = { ...(req.result as FieldPhoto), storedInIdb: true };
          }
          remaining -= 1;
          if (remaining === 0) resolve();
        };
        req.onerror = () => {
          remaining -= 1;
          if (remaining === 0) resolve();
        };
      });
    });
    db.close();
    return map;
  } catch {
    return {};
  }
}

/**
 * Keeps light photo metadata inside localStorage so multi-MB photo dataUrls stay in IndexedDB
 * without hitting the browser localStorage quota limit.
 */
export function stripPhotosForLocalStorage(tasks: InspectionTask[]): InspectionTask[] {
  return tasks.map((tk) => {
    if (!tk.report || !tk.report.photos || tk.report.photos.length === 0) return tk;
    return {
      ...tk,
      report: {
        ...tk.report,
        photos: tk.report.photos.map((ph) => ({
          ...ph,
          dataUrl: ph.storedInIdb ? '' : ph.dataUrl,
        })),
      },
    };
  });
}

export function stripReportPhotosForLocalStorage(
  reports: IndependentFieldReport[]
): IndependentFieldReport[] {
  return reports.map((rep) => {
    if (!rep.photos || rep.photos.length === 0) return rep;
    return {
      ...rep,
      photos: rep.photos.map((ph) => ({
        ...ph,
        dataUrl: ph.storedInIdb ? '' : ph.dataUrl,
      })),
    };
  });
}
