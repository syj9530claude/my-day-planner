// 아이패드 Safari 안에 데이터를 저장하는 아주 작은 키-값 저장소 (IndexedDB)
// 서버 없이 기기 안에만 저장된다.
const DB_NAME = 'my-day-planner';
const STORE = 'kv';

let dbPromise = null;
const memory = new Map(); // IndexedDB를 못 쓰는 환경(사생활 보호 모드 등)용 임시 저장

function openDb() {
  if (!('indexedDB' in window)) return Promise.reject(new Error('no indexedDB'));
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function db() {
  if (!dbPromise) dbPromise = openDb();
  return dbPromise;
}

function run(mode, fn) {
  return db().then(
    (d) =>
      new Promise((resolve, reject) => {
        const tx = d.transaction(STORE, mode);
        const req = fn(tx.objectStore(STORE));
        tx.oncomplete = () => resolve(req?.result);
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
      }),
  );
}

export async function kvGet(key) {
  try {
    return await run('readonly', (s) => s.get(key));
  } catch {
    return memory.get(key);
  }
}

export async function kvSet(key, value) {
  try {
    await run('readwrite', (s) => s.put(value, key));
  } catch {
    memory.set(key, value);
  }
}

export async function kvDel(key) {
  try {
    await run('readwrite', (s) => s.delete(key));
  } catch {
    memory.delete(key);
  }
}

export async function kvEntries() {
  try {
    const keys = await run('readonly', (s) => s.getAllKeys());
    const values = await run('readonly', (s) => s.getAll());
    return keys.map((k, i) => [k, values[i]]);
  } catch {
    return [...memory.entries()];
  }
}

export async function kvClear() {
  try {
    await run('readwrite', (s) => s.clear());
  } catch {
    memory.clear();
  }
}
