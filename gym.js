// 내 운동: 주명(m1)으로 열었을 때만 보이고, 기록은 이 기기에만 저장돼요. 친구들과 공유하지 않아요.
import { ls } from './store.js';

const KEY = 'fuk.gym';
const B = [6, 10], S = [10, 15]; // 큰 운동 / 작은 운동 목표 횟수
const ex = (id, n, r) => ({ id, n, s: 3, lo: r[0], hi: r[1] });
export const WEEK = {
  1: { t: '가슴 + 삼두', run: '보통 속도로 20분', l: [ex('bench', '벤치프레스', B), ex('idb', '인클라인 덤벨프레스', B), ex('fly', '케이블 플라이', S), ex('push', '삼두 푸시다운', S)] },
  2: { t: '등 + 이두', run: '보통 속도로 20분', soft: 1, l: [ex('lat', '랫풀다운', B), ex('brow', '바벨로우', B), ex('srow', '시티드로우', S), ex('curl', '덤벨컬', S)] },
  3: { t: '하체', run: '가볍게 10~15분', l: [ex('squat', '스쿼트', B), ex('rdl', '루마니안 데드리프트', B), ex('press', '레그프레스', S), ex('calf', '카프레이즈', S)] },
  4: { t: '가슴 + 삼두', run: '가볍게 15~20분', soft: 1, l: [ex('ibench', '인클라인 벤치프레스', B), ex('dips', '딥스', B), ex('ohp', '숄더프레스', B), ex('ohtri', '오버헤드 삼두', S)] },
  5: { t: '등 + 이두', run: '보통에서 조금 빠르게 20분', l: [ex('pull', '풀업', B), ex('orow', '원암 덤벨로우', B), ex('face', '페이스풀', S), ex('ham', '해머컬', S)] }
};
const NAME = ['', '월', '화', '수', '목', '금'];
const G = (() => { const g = ls.get(KEY) || {}; return { plan: g.plan || {}, log: g.log || {} }; })();
const store = () => ls.set(KEY, G);
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const wday = () => { const d = new Date().getDay(); return d >= 1 && d <= 5 ? d : 0; };
let sel = wday() || 1;
const plan = d => G.plan[d] || WEEK[d].l;
const dateOf = d => { const n = new Date(); n.setDate(n.getDate() - ((n.getDay() + 6) % 7) + d - 1); return iso(n); }; // 이번 주 그 요일
const rec = d => G.log[dateOf(d)] || { ex: {}, run: null };
const edit = d => (G.log[dateOf(d)] ||= { ex: {}, run: null });
const last = (id, before) => { const k = Object.keys(G.log).filter(x => x < before && G.log[x].ex[id]?.some(s => s?.ok)).sort().pop(); return k ? { k, s: G.log[k].ex[id].filter(s => s?.ok) } : null; };
const sets = (d, x) => rec(d).ex[x.id] || [];
const doneEx = (d, x) => sets(d, x).filter(s => s?.ok).length >= x.s;
export const dayDone = d => plan(d).length > 0 && plan(d).every(x => doneEx(d, x));
export const weekDone = () => [1, 2, 3, 4, 5].filter(dayDone).length;
export const title = d => `${NAME[d]}요일, ${WEEK[d].t}`;

const brief = l => { const t = l.map(s => `${s.w ? s.w + 'kg ' : ''}${s.r}회`); return t.length > 1 && new Set(t).size === 1 ? `${t[0]} ${t.length}세트` : t.join(', '); };

export function view(esc, svg) {
  const d = sel, r = rec(d), key = dateOf(d);
  const card = x => {
    const L = last(x.id, key), up = L && L.s.length >= x.s && L.s.every(s => s.r >= x.hi);
    return `<section class="gx"><div class="gh"><h3>${esc(x.n)}</h3><button data-a="gymedit" data-v="${x.id}">고치기</button></div><p class="mt">${x.s}세트, ${x.lo}~${x.hi}회${L ? `. 지난번 ${brief(L.s)}` : ''}</p>${up ? '<p class="mt off">지난번에 다 채웠어요. 오늘은 조금 더 무겁게!</p>' : ''}
    ${[...Array(x.s).keys()].map(i => { const s = sets(d, x)[i] || {}, p = L?.s[i] || L?.s[L.s.length - 1] || {}; return `<div class="gs ${s.ok ? 'ok' : ''}"><span>${i + 1}</span><label><input id="g-${x.id}-${i}-w" data-g="${x.id},${i},w" inputmode="decimal" value="${s.w ?? ''}" placeholder="${p.w || ''}" aria-label="${esc(x.n)} ${i + 1}세트 무게">kg</label><label><input id="g-${x.id}-${i}-r" data-g="${x.id},${i},r" inputmode="numeric" value="${s.r ?? ''}" placeholder="${p.r || ''}" aria-label="${esc(x.n)} ${i + 1}세트 횟수">회</label><button class="plus" data-a="gymset" data-v="${x.id},${i}" aria-pressed="${!!s.ok}" aria-label="${esc(x.n)} ${i + 1}세트 끝">${svg('check')}</button></div>`; }).join('')}</section>`;
  };
  return `<div class="bar"><div class="w days4" style="grid-template-columns:repeat(5,minmax(0,1fr))" role="group" aria-label="요일">${[1, 2, 3, 4, 5].map(i => `<button data-a="gymday" data-v="${i}" aria-pressed="${sel === i}">${wday() === i ? '오늘' : dayDone(i) ? '완료' : '&nbsp;'}<b>${NAME[i]}</b></button>`).join('')}</div></div>
  <div class="w"><div class="sec" style="padding-top:6px"><h2>${WEEK[d].t}</h2><span>한 시간 안에</span></div>${wday() ? '' : '<p class="lead">주말은 쉬는 날이에요.</p>'}
  ${plan(d).map(card).join('')}<button class="link" data-a="gymadd">운동 추가</button>
  <section class="gx"><div class="gh"><h3>런닝</h3></div><p class="mt">${WEEK[d].run}. 근력 운동을 끝내고 뛰세요.${WEEK[d].soft ? ' 처음 2주는 쉬어도 돼요.' : ''}</p><div class="gs ${r.run?.ok ? 'ok' : ''}"><span></span><label><input id="g-run-m" data-g="run,0,m" inputmode="numeric" value="${r.run?.m ?? ''}" placeholder="20" aria-label="런닝 시간">분</label><label><input id="g-run-k" data-g="run,0,k" inputmode="decimal" value="${r.run?.k ?? ''}" aria-label="런닝 거리">km</label><button class="plus" data-a="gymrun" aria-pressed="${!!r.run?.ok}" aria-label="런닝 끝">${svg('check')}</button></div></section>
  <p class="lead" style="padding:16px 0">숫자를 비워 두고 체크하면 지난번 기록이 그대로 들어가요. 기록은 이 기기에만 저장되고 친구들에게는 안 보여요. 아프면 그 운동은 바로 멈추세요.</p></div>`;
}

const num = v => { const n = parseFloat(String(v).replace(/[^\d.]/g, '')); return isNaN(n) ? '' : n; };
export function input(el) { // 적는 대로 저장
  const [id, i, k] = el.dataset.g.split(','), e = edit(sel);
  if (id === 'run') e.run = { ...(e.run || {}), [k]: num(el.value) };
  else { const a = (e.ex[id] ||= []); for (let j = 0; j <= i; j++) a[j] ||= {}; a[i][k] = num(el.value); }
  store();
}
export function toggleSet(v) { // 끝낸 세트 체크. 횟수가 없으면 false
  const [id, i] = v.split(','), e = edit(sel), a = (e.ex[id] ||= []); for (let j = 0; j <= i; j++) a[j] ||= {};
  const s = a[i]; if (s.ok) { s.ok = false; store(); return 'off'; }
  const L = last(id, dateOf(sel)), p = L?.s[i] || L?.s[L.s.length - 1] || a[i - 1] || {};
  if (s.w === undefined || s.w === '') s.w = p.w ?? ''; if (!s.r) s.r = p.r ?? '';
  if (!s.r) { store(); return 'need'; }
  s.ok = true; store(); return 'on';
}
export function toggleRun() { const e = edit(sel), r = (e.run ||= {}); if (!r.m) r.m = 20; r.ok = !r.ok; store(); }
export const pick = d => { sel = +d; };
export const find = id => plan(sel).find(x => x.id === id);
const own = () => (G.plan[sel] ||= WEEK[sel].l.map(x => ({ ...x })));
export function saveEx(id, x) { const l = own(), i = l.findIndex(y => y.id === id); if (i < 0) l.push({ id: 'x' + Date.now().toString(36), ...x }); else l[i] = { ...l[i], ...x }; store(); }
export function dropEx(id) { const l = own(), i = l.findIndex(y => y.id === id); if (i < 0) return () => { }; const [x] = l.splice(i, 1); store(); return () => { l.splice(i, 0, x); store(); }; }

/* 쉬는 시간 */
let end = 0, tm = 0;
export function rest(sec) {
  let e = document.getElementById('rest'); if (!e) { e = document.createElement('div'); e.id = 'rest'; document.body.append(e); }
  clearInterval(tm); if (!sec) { e.innerHTML = ''; end = 0; return; }
  end = Date.now() + sec * 1000;
  e.innerHTML = '<div><span>쉬는 시간</span><b role="timer"></b><button data-a="gymrest" data-v="30">+30초</button><button data-a="gymrest" data-v="0">그만</button></div>';
  const tick = () => { const s = Math.ceil((end - Date.now()) / 1000), b = e.querySelector('b'); if (!b) return; if (s > 0) b.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; else { clearInterval(tm); b.textContent = '다음 세트!'; try { navigator.vibrate?.([200, 100, 200]); } catch { } setTimeout(() => { if (Date.now() >= end) e.innerHTML = ''; }, 5000); } };
  tick(); tm = setInterval(tick, 250);
}
export const more = () => rest(Math.max(0, Math.ceil((end - Date.now()) / 1000)) + 30);
