// 저장: Firebase가 연결되면 Firestore(오프라인 저장 포함), 아니면 이 기기에만 저장.
import { FIREBASE } from './config.js';

export const ls = {
  get(k, d = null) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } }
};

const COLS = ['items', 'members', 'meta', 'checks', 'todos', 'costs'];
export const db = { items: {}, members: {}, meta: {}, checks: {}, todos: {}, costs: {} };
export const status = { mode: FIREBASE ? 'cloud' : 'local', synced: false, pending: 0, error: '' };

let fs = null, base = null, notify = () => {}, room = '';
const pend = {}, fresh = {};
const mirrorKey = () => 'fuk.mirror.' + (room || 'local');
let mt = 0;
// 마지막으로 본 내용을 따로 한 벌 더 저장해서, 신호가 약해도 바로 화면이 떠요.
const mirror = () => { clearTimeout(mt); mt = setTimeout(() => ls.set(mirrorKey(), db), 150); };
addEventListener('pagehide', () => { if (room || status.mode === 'local') ls.set(mirrorKey(), db); });

export async function start(roomId, onChange, seed) {
  room = roomId; notify = onChange;
  const m = ls.get(mirrorKey());
  if (m) COLS.forEach(c => { db[c] = m[c] || {}; });
  if (status.mode === 'local' && seed) { seed(db, !!m); mirror(); }
  notify();
  if (status.mode === 'local') return;
  try {
    const F = await import('./vendor/firebase.js');
    const app = F.initializeApp(FIREBASE);
    let d;
    try { d = F.initializeFirestore(app, { localCache: F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() }) }); }
    catch { d = F.initializeFirestore(app, { localCache: F.memoryLocalCache() }); }
    fs = F; base = (c, id) => F.doc(d, 'rooms', room, c, id);
    COLS.forEach(c => F.onSnapshot(F.collection(d, 'rooms', room, c), { includeMetadataChanges: true }, snap => {
      const local = snap.metadata.fromCache;
      if (local && snap.empty && !fresh[c] && Object.keys(db[c]).length) return; // 서버 확인 전 빈 결과로 지우지 않기
      fresh[c] = true;
      const next = {}; let p = 0;
      snap.forEach(x => { next[x.id] = x.data(); if (x.metadata.hasPendingWrites) p++; });
      db[c] = next; pend[c] = p;
      status.pending = COLS.reduce((n, k) => n + (pend[k] || 0), 0);
      status.synced = !local; status.error = '';
      mirror(); notify();
    }, e => { status.error = e.code || String(e); notify(); }));
    queue.splice(0).forEach(q => q());
  } catch (e) { status.error = 'load'; console.error(e); notify(); }
}

const queue = [];
const send = fn => { fs ? fn() : status.mode === 'cloud' && queue.push(fn); };
const fail = e => { status.error = e.code || String(e); notify(); };

export function put(c, id, data) {
  db[c] = { ...db[c], [id]: data }; mirror(); notify();
  send(() => fs.setDoc(base(c, id), data).catch(fail));
}
export function del(c, id) {
  const n = { ...db[c] }; delete n[id]; db[c] = n; mirror(); notify();
  send(() => fs.deleteDoc(base(c, id)).catch(fail));
}
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
