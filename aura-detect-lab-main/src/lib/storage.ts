// Lightweight IndexedDB wrapper for persisting full AnalysisResult records
// (including base64 image data) across reloads.
import type { AnalysisResult } from "./truthlens";

const DB_NAME = "truthlens";
const STORE = "results";
const VERSION = 1;

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) {
        const os = db.createObjectStore(STORE, { keyPath: "id" });
        os.createIndex("createdAt", "createdAt");
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveResult(r: AnalysisResult): Promise<void> {
  if (typeof window === "undefined") return;
  const db = await openDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put(r);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

export async function getResult(id: string): Promise<AnalysisResult | null> {
  if (typeof window === "undefined") return null;
  const db = await openDB();
  const out = await new Promise<AnalysisResult | null>((resolve, reject) => {
    const tx = db.transaction(STORE, "readonly");
    const req = tx.objectStore(STORE).get(id);
    req.onsuccess = () => resolve((req.result as AnalysisResult) ?? null);
    req.onerror = () => reject(req.error);
  });
  db.close();
  return out;
}

export async function listResults(): Promise<AnalysisResult[]> {
  if (typeof window === "undefined") return [];
  const db = await openDB();
  const out = await new Promise<AnalysisResult[]>((resolve, reject) => {
    const tx = db.transaction(STORE, "readonly");
    const req = tx.objectStore(STORE).getAll();
    req.onsuccess = () => {
      const arr = (req.result as AnalysisResult[]) ?? [];
      arr.sort((a, b) => b.createdAt - a.createdAt);
      resolve(arr);
    };
    req.onerror = () => reject(req.error);
  });
  db.close();
  return out;
}

export async function deleteResult(id: string): Promise<void> {
  const db = await openDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}