const DB_NAME = 'cite-atlas-vault';
const DB_VERSION = 1;
export const STORE_NAMES = Object.freeze(['references', 'collections', 'notes', 'attachments', 'vaultState']);

function requestResult(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('IndexedDB request failed'));
  });
}

export async function openVault() {
  if (!('indexedDB' in globalThis)) throw new Error('IndexedDB is unavailable in this browser.');
  const request = indexedDB.open(DB_NAME, DB_VERSION);
  request.onupgradeneeded = () => {
    const db = request.result;
    for (const name of STORE_NAMES) {
      if (!db.objectStoreNames.contains(name)) db.createObjectStore(name, { keyPath: 'id' });
    }
    for (const name of [...db.objectStoreNames]) {
      if (!STORE_NAMES.includes(name)) db.deleteObjectStore(name);
    }
  };
  const db = await requestResult(request);
  const actual = [...db.objectStoreNames].sort();
  if (actual.length !== 5 || STORE_NAMES.some(name => !actual.includes(name))) {
    db.close();
    throw new Error('Vault schema mismatch: expected exactly five object stores.');
  }
  return db;
}

export async function listRecords(storeName) {
  if (!STORE_NAMES.includes(storeName)) throw new Error('Unknown vault store.');
  const db = await openVault();
  try {
    const tx = db.transaction(storeName, 'readonly');
    return await requestResult(tx.objectStore(storeName).getAll());
  } finally { db.close(); }
}

export async function putRecord(storeName, record) {
  if (!STORE_NAMES.includes(storeName)) throw new Error('Unknown vault store.');
  const db = await openVault();
  try {
    const tx = db.transaction(storeName, 'readwrite');
    const result = await requestResult(tx.objectStore(storeName).put(record));
    await new Promise((resolve, reject) => {
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error || new Error('Transaction aborted'));
    });
    return result;
  } finally { db.close(); }
}

export async function deleteRecord(storeName, id) {
  if (!STORE_NAMES.includes(storeName)) throw new Error('Unknown vault store.');
  const db = await openVault();
  try {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).delete(id);
    await new Promise((resolve, reject) => {
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error || new Error('Transaction aborted'));
    });
  } finally { db.close(); }
}

export async function vaultDiagnostics() {
  const db = await openVault();
  const stores = [...db.objectStoreNames];
  db.close();
  return { database: DB_NAME, stores, storeCount: stores.length };
}

export function makeId() {
  return globalThis.crypto?.randomUUID?.() || `ref-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}