// Append exports to one CSV file on your computer (Chrome and Edge on desktop).
// Uses the File System Access API and remembers the chosen file in IndexedDB,
// so after the first pick each "Append" just asks the browser for permission if needed.
import { csvHeader } from "@/lib/csv";

type FileHandle = {
  name: string;
  getFile(): Promise<File>;
  createWritable(opts?: { keepExistingData?: boolean }): Promise<{
    seek(pos: number): Promise<void>;
    write(data: string): Promise<void>;
    close(): Promise<void>;
  }>;
  queryPermission?(opts: { mode: "readwrite" }): Promise<PermissionState>;
  requestPermission?(opts: { mode: "readwrite" }): Promise<PermissionState>;
};

type PickerWindow = Window & {
  showSaveFilePicker?: (opts: unknown) => Promise<FileHandle>;
  showOpenFilePicker?: (opts: unknown) => Promise<FileHandle[]>;
};

export function appendSupported(): boolean {
  if (typeof window === "undefined") return false;
  const w = window as PickerWindow;
  return typeof w.showSaveFilePicker === "function" && typeof w.showOpenFilePicker === "function";
}

// --- tiny IndexedDB key-value store for the file handle ---
const DB = "yt-music-pull";
const STORE = "handles";
const KEY = "master-csv";

function idb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbGet<T>(): Promise<T | undefined> {
  const db = await idb();
  return new Promise((resolve, reject) => {
    const req = db.transaction(STORE, "readonly").objectStore(STORE).get(KEY);
    req.onsuccess = () => resolve(req.result as T | undefined);
    req.onerror = () => reject(req.error);
  });
}

async function idbSet(value: unknown): Promise<void> {
  const db = await idb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    if (value === undefined) tx.objectStore(STORE).delete(KEY);
    else tx.objectStore(STORE).put(value, KEY);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function savedFileName(): Promise<string | null> {
  try {
    const h = await idbGet<FileHandle>();
    return h?.name ?? null;
  } catch {
    return null;
  }
}

export async function forgetFile(): Promise<void> {
  await idbSet(undefined);
}

const CSV_TYPES = [{ description: "CSV file", accept: { "text/csv": [".csv"] } }];

// Pick an existing CSV to append to.
export async function pickExistingFile(): Promise<FileHandle> {
  const w = window as PickerWindow;
  const [h] = await w.showOpenFilePicker!({ types: CSV_TYPES, multiple: false, id: "yt-music-pull" });
  await idbSet(h);
  return h;
}

// Create a new CSV that future exports append to.
export async function createNewFile(): Promise<FileHandle> {
  const w = window as PickerWindow;
  const h = await w.showSaveFilePicker!({
    suggestedName: "yt-music-pull-master.csv",
    types: CSV_TYPES,
    id: "yt-music-pull",
  });
  await idbSet(h);
  return h;
}

async function ensurePermission(h: FileHandle): Promise<boolean> {
  if (!h.queryPermission || !h.requestPermission) return true;
  if ((await h.queryPermission({ mode: "readwrite" })) === "granted") return true;
  return (await h.requestPermission({ mode: "readwrite" })) === "granted";
}

export class AppendError extends Error {}

// Appends lines to the remembered file. Must be called from a click (permission prompt).
// Returns the file name written to.
export async function appendLines(lines: string[], handle?: FileHandle): Promise<string> {
  const h = handle ?? (await idbGet<FileHandle>());
  if (!h) throw new AppendError("NO_FILE");
  if (!(await ensurePermission(h))) {
    throw new AppendError("Permission to edit the file was not given.");
  }

  const file = await h.getFile();
  const header = csvHeader();
  let prefix = "";

  if (file.size === 0) {
    // Byte-order mark so Excel reads accents and emoji in titles correctly.
    prefix = "\uFEFF" + header + "\r\n";
  } else {
    const head = await file.slice(0, Math.min(file.size, 4096)).text();
    const firstLine = head.replace(/^﻿/, "").split(/\r?\n/)[0];
    if (firstLine !== header) {
      throw new AppendError(
        `"${h.name}" has different columns from this app's exports, so nothing was added. Choose another file or create a new one.`
      );
    }
    const lastChar = await file.slice(file.size - 1).text();
    if (lastChar !== "\n") prefix = "\r\n";
  }

  const writable = await h.createWritable({ keepExistingData: true });
  try {
    await writable.seek(file.size);
    await writable.write(prefix + lines.join("\r\n") + "\r\n");
  } finally {
    await writable.close();
  }
  return h.name;
}
