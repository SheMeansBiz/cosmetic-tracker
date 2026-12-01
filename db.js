// Локальная база в IndexedDB (встроена в браузер, работает офлайн).
// Схема та же, что для Dexie: при переходе на Vite + Dexie данные совместимы.
const DB_NAME = 'skinlog';
const VERSION = 1;
export const STORES = ['products', 'bottles', 'dailyLogs', 'photoLogs', 'settings'];

let dbPromise;
function open() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, VERSION);
    req.onupgradeneeded = () => {
      const d = req.result;
      d.createObjectStore('products', { keyPath: 'id', autoIncrement: true });
      d.createObjectStore('bottles', { keyPath: 'id', autoIncrement: true }).createIndex('productId', 'productId');
      d.createObjectStore('dailyLogs', { keyPath: 'date' });
      d.createObjectStore('photoLogs', { keyPath: 'id', autoIncrement: true }).createIndex('date', 'date');
      d.createObjectStore('settings', { keyPath: 'key' });
    };
    req.onsuccess = () => { req.result.onversionchange = () => req.result.close(); resolve(req.result); };
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

function run(store, mode, fn) {
  return open().then(d => new Promise((resolve, reject) => {
    const t = d.transaction(store, mode);
    let req;
    try { req = fn(t.objectStore(store)); } catch (e) { reject(e); return; }
    t.oncomplete = () => resolve(req ? req.result : undefined);
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error);
  }));
}

export const db = {
  all: s => run(s, 'readonly', st => st.getAll()),
  put: (s, v) => run(s, 'readwrite', st => st.put(v)),
  del: (s, k) => run(s, 'readwrite', st => st.delete(k)),
  clear: s => run(s, 'readwrite', st => st.clear()),
  bulkPut: (s, arr) => run(s, 'readwrite', st => { arr.forEach(v => st.put(v)); }),
};
