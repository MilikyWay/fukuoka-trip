import { TRIP, FIREBASE, PREVIEW } from './config.js';
import { PLACES, CATS, STARTER, INFO, SOS, PREP, TALK, CHECKED } from './data.js';
import { ls, db, status, start, put, del, newId } from './store.js';
import * as gym from './gym.js';

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const M = ['m1', 'm2', 'm3', 'm4'];
const place = id => PLACES.find(p => p.id === id);
const framed = (() => { try { return self !== top; } catch { return true; } })();
const ua = navigator.userAgent, isIOS = /iPhone|iPad|iPod/.test(ua) || (/Mac/.test(ua) && navigator.maxTouchPoints > 1), isKakao = /KAKAOTALK/i.test(ua);
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const IC = {
  plan: '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M9 3v4M15 3v4"/>', wish: '<path d="M12 20s-7.5-4.6-7.5-10A4.2 4.2 0 0 1 12 7.5 4.2 4.2 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z"/>',
  prep: '<path d="M4 6.5l1.5 1.5L8 5.5M4 13l1.5 1.5L8 12M4 19.5L5.5 21 8 18.5M12 7h8M12 13.5h8M12 20h8"/>', talk: '<path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H11l-4.5 4v-4A2.5 2.5 0 0 1 4 13.5z"/><path d="M9 8.5h6M9 11.5h3"/>',
  more: '<path d="M4 7h16M4 12h16M4 17h16"/>', go: '<path d="M9 5l7 7-7 7"/>', check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', add: '<path d="M12 5v14M5 12h14"/>', sound: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>'
};
const svg = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg>`;

/* 날짜 */
const [Y, Mo, D] = TRIP.start.split('-').map(Number);
const date = i => new Date(Y, Mo - 1, D + i);
const DAYS = [...Array(TRIP.days).keys()], LAST = TRIP.days - 1;
const WD = i => '일월화수목금토'[date(i).getDay()];
const dl = i => `${date(i).getMonth() + 1}월 ${date(i).getDate()}일`;
const dday = () => { const n = new Date(); return Math.round((date(0) - new Date(n.getFullYear(), n.getMonth(), n.getDate())) / 864e5); };
const today = () => { const x = -dday(); return x >= 0 && x < TRIP.days ? x : -1; };
const ago = ts => { const d = new Date(ts), p = n => String(n).padStart(2, '0'); return `${d.getMonth() + 1}/${d.getDate()} ${p(d.getHours())}:${p(d.getMinutes())}`; };

/* 여행방과 나 */
const pick = v => (String(v).match(/fuk-[a-z0-9]{16,}/) || [])[0];
let room = '';
if (FIREBASE) {
  room = pick(location.search) || ls.get('fuk.room') || '';
  if (room) { ls.set('fuk.room', room); if (!pick(location.search)) history.replaceState(null, '', location.pathname + '?r=' + room + location.hash); }
}
const meKey = 'fuk.me.' + (room || 'local');
let me = ls.get(meKey) || (FIREBASE ? '' : 'm1');
const name = m => db.members[m]?.n || '친구 ' + m.slice(1);
const TABS = { plan: '일정', wish: '하고 싶은 것', prep: '준비', talk: '일본어', more: '더보기' };
const h0 = location.hash.slice(1);
const mine = () => me === 'm1'; // 내 운동은 주명으로 열었을 때만 보여요
const S = { tab: TABS[h0] || (h0 === 'gym' && mine()) ? h0 : 'plan', day: Math.max(0, today()), sub: 'ours', cat: '', q: '', talk: 0, show: false, open: ls.get('fuk.open2', []) };
const av = ms => ms.length ? `<span class="av" role="img" aria-label="${esc(ms.map(name).join(', '))}">${ms.map(m => `<i class="${m}">${esc(name(m).slice(0, 1))}</i>`).join('')}</span>` : '<span></span>';

/* 일정과 하고 싶은 것. o가 final이면 일정, m1~m4면 그 사람이 하고 싶은 것 */
const list = o => Object.entries(db.items).map(([id, x]) => ({ id, ...x })).filter(x => x.o === o)
  .sort((a, b) => a.d - b.d || (a.t || '99').localeCompare(b.t || '99') || a.ts - b.ts);
const key = x => x.p || x.n.replace(/\s/g, '').toLowerCase();
const mineOf = (m, k) => list(m).find(x => key(x) === k);
const wanters = x => M.filter(m => x.s === m || mineOf(m, key(x)));
const inFinal = k => list('final').find(y => key(y) === k);
const closed = (p, d) => p?.off?.includes(d);
const clash = (p, d, t) => closed(p, d) ? '이날은 쉬는 날이에요' : d === LAST && (p || t > TRIP.dep) ? `${WD(d)}요일은 ${TRIP.dep} 비행기라 들를 시간이 없어요` : d === 0 && t && t < TRIP.arr ? `이날은 ${TRIP.arr}에 후쿠오카에 도착해요` : '';
const draft = () => STARTER.map(([d, t, w, m]) => { const p = place(w); return { o: 'final', d, t, n: p ? p.k : w, p: p ? w : '', m, s: '' }; });
function save(id, x) { put('items', id, { o: x.o, d: x.d, t: x.t || '', n: x.n.slice(0, 80), p: x.p || '', m: (x.m || '').slice(0, 400), s: x.s || '', b: me, ts: Date.now() }); }
function drop(c, id, msg) { const x = db[c][id]; if (!x) return; del(c, id); toast(msg, '되돌리기', () => put(c, id, x)); }
function wishes() { const g = {}; M.forEach(m => list(m).forEach(x => { const k = key(x); (g[k] ||= { k, x, ms: [], ts: x.ts }).ms.push(m); if (x.m && !g[k].x.m) g[k].x = x; })); return Object.values(g).sort((a, b) => b.ms.length - a.ms.length || b.ts - a.ts); }
function want(x) { const k = key(x), mine = mineOf(me, k); if (mine) drop('items', mine.id, `"${x.n}"에서 빠졌어요.`); else { save(newId(), { o: me, d: 0, n: x.n, p: x.p }); toast('하고 싶은 것에 넣었어요.'); } }

/* 화면 */
const daybar = () => `<div class="bar daybar"><div class="w days4" role="group" aria-label="날짜">${DAYS.map(i => `<button data-a="day" data-v="${i}" aria-pressed="${S.day === i}">${today() === i ? '오늘' : WD(i)}<b>${date(i).getDate()}</b></button>`).join('')}</div></div>`;
const flight = i => { const f = TRIP.fl?.[i]; return f ? `<div class="fl"><div><b>${f[1]}</b><span>${f[0]}</span></div><svg viewBox="0 0 120 24" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><path d="M2 12h44M74 12h44" stroke-dasharray="1 5"/><path transform="translate(48 0) rotate(90 12 12)" fill="#fff" stroke="none" d="M12 2c-.9 0-1.5 1-1.5 2.5V9L3 14v2l7.5-2.3V19L8 20.7V22l4-1 4 1v-1.3L13.5 19v-5.3L21 16v-2l-7.5-5V4.5C13.5 3 12.9 2 12 2z"/></svg><div><b>${f[3]}</b><span>${f[2]}</span></div></div>` : ''; };
function row(x) {
  const p = place(x.p), c = clash(p, x.d, x.t);
  return `<li><button class="it" data-a="edit" data-id="${x.id}" aria-label="${esc(x.n)} 고치기"><time class="${x.t ? '' : 'no'}">${x.t || '미정'}</time><span><span class="nm">${esc(x.n)}</span>${c ? `<span class="mt off">${c}</span>` : ''}${x.m ? `<span class="mt">${esc(x.m)}</span>` : p ? `<span class="mt">${esc(p.s)}</span>` : ''}</span>${av(wanters(x))}</button></li>`;
}
const PALL = PREP.flatMap(g => g.l);
const cid = (id, k, m = me) => k === 'one' ? id : id + '.' + m;
const todos = () => Object.entries(db.todos).sort((a, b) => a[1].ts - b[1].ts).map(([id, x]) => [id, x.k, x.n, '']);
const TALL = TALK.flatMap((g, gi) => g.l.map(x => ({ gi, x, id: x[1] })));

const V = {
  gym() { return gym.view(esc, svg); },
  plan() {
    const L = list('final'), nw = wishes().filter(g => !inFinal(g.k)).length;
    const g = mine() && today() < 0 ? `<div class="w wide"><button class="gb" data-a="tab" data-v="gym"><span><b>${gym.wday() ? `오늘 운동: ${gym.title(gym.wday()).split(', ')[1]}` : '오늘은 운동 쉬는 날'}</b><small>이번 주 ${gym.weekDone()}/5 완료, 나만 보여요</small></span>${svg('go')}</button></div>` : '';
    return g + daybar() + `<div class="w wide"><div class="days">${DAYS.map(i => { const l = L.filter(x => x.d === i); return `<section class="day" ${S.day === i ? '' : 'hidden'}><h2>${dl(i)} ${WD(i)}</h2>${flight(i)}<ul>${l.map(row).join('')}</ul>${l.length ? '' : '<p class="empty">아직 비어 있어요.</p>'}</section>`; }).join('')}</div>
    <div class="acts">${L.length ? '' : '<button class="btn" data-a="starter">추천 일정으로 시작하기</button>'}<button class="btn ${L.length ? '' : 's'}" data-a="pull">하고 싶은 것에서 넣기${nw ? ` (${nw})` : ''}</button><button class="btn s" data-a="new">직접 추가</button></div>${L.length ? '<button class="link" data-a="copy">카톡에 붙일 글로 복사</button>' : ''}</div>`;
  },
  wish() {
    const g = wishes(), seg = `<div class="seg" role="group" aria-label="보기"><button data-a="sub" data-v="ours" aria-pressed="${S.sub === 'ours'}">모은 것 ${g.length || ''}</button><button data-a="sub" data-v="reco" aria-pressed="${S.sub === 'reco'}">추천 장소</button></div>`;
    if (S.sub === 'reco') return `<div class="w">${seg}<input id="q" type="search" placeholder="장소, 메뉴, 역 이름" aria-label="장소 찾기" value="${esc(S.q)}"><div class="chips" role="group" aria-label="종류" style="padding-top:12px">${['', ...Object.keys(CATS)].map(c => `<button data-a="cat" data-v="${c}" aria-pressed="${S.cat === c}">${c ? CATS[c] : '전체'}</button>`).join('')}</div><div id="plist">${plist()}</div><p class="lead" style="padding:16px 0">${CHECKED.replace(/-0?/g, '. ')}에 확인한 정보예요. 가기 전에 지도에서 한 번 더 보세요.</p></div>`;
    return `<div class="w">${seg}<form class="add" data-f="wish"><input id="w-n" maxlength="80" placeholder="예: 규카츠 먹기, 온천 가기" aria-label="하고 싶은 것" autocomplete="off"><button class="btn">추가</button></form><div id="wlist">${wlist()}</div></div>`;
  },
  prep() {
    const line = ([id, k, n, d, url], own) => { const on = !!db.checks[cid(id, k)], who = k === 'one' ? (on ? [db.checks[id].b] : []) : M.filter(m => db.checks[cid(id, k, m)]);
      const b = `<button class="ck" role="checkbox" aria-checked="${on}" data-a="check" data-id="${esc(id)}" data-k="${k}"><span class="bx">${svg('check')}</span><span><span class="nm">${esc(n)}${k === 'one' ? '<span class="tag">한 명만</span>' : ''}</span>${d ? `<span class="mt">${d}</span>` : ''}</span>${av(who)}</button>`;
      return `<li>${url || own ? `<div class="row">${b}${url ? `<a href="${url}" target="_blank" rel="noopener">열기</a>` : `<button class="rm" data-a="rmtodo" data-id="${esc(id)}">지우기</button>`}</div>` : b}</li>`; };
    const all = [...PALL, ...todos()], done = all.filter(([id, k]) => db.checks[cid(id, k)]).length, T = todos();
    return `<div class="w"><div class="prog"><b>${done === all.length ? '준비 끝났어요' : `${all.length - done}개 남았어요`}</b><span>${done}/${all.length}</span><div><i style="width:${done / all.length * 100}%"></i></div></div>
    <p class="lead" style="padding-top:12px">동그라미는 이미 끝낸 사람이에요. "한 명만"은 누가 하나만 해도 끝나요.</p>
    ${PREP.map(g => `<section><div class="sec"><h2>${g.t}</h2><span>${g.s}</span></div><ul>${g.l.map(x => line(x)).join('')}</ul></section>`).join('')}
    <section><div class="sec"><h2>우리가 추가한 것</h2></div><ul>${T.map(x => line(x, true)).join('')}</ul><form data-f="todo" style="padding-top:12px"><div class="add"><input id="t-n" maxlength="60" placeholder="예: 셀카봉, 간식" aria-label="준비할 것" autocomplete="off"><button class="btn">추가</button></div><label style="display:flex;gap:10px;align-items:center;font-weight:400;font-size:15px;margin:0;min-height:44px"><input id="t-k" type="checkbox" style="width:20px;height:20px;min-height:0;accent-color:#d8381f">한 명만 챙기면 돼요</label></form></section></div>`;
  },
  talk() {
    return `<div class="w"><div id="tr">${trainer()}</div><div class="sec"><h2>상황별 표현</h2><span>누르면 크게 보여요</span></div><div class="chips" role="group" aria-label="상황" style="padding-top:8px">${TALK.map((g, i) => `<button data-a="tcat" data-v="${i}" aria-pressed="${S.talk === i}">${g.t}</button>`).join('')}</div>
    <ul>${TALK[S.talk].l.map(([k, j, r], i) => `<li class="tk"><button class="tx" data-a="say" data-v="${i}"><span class="nm">${k}</span><span class="mt" lang="ja" style="color:var(--ink)">${j}</span><span class="mt">${r}</span></button><button class="sp" data-a="speak" data-v="${esc(j)}" aria-label="${k} 듣기">${svg('sound')}</button></li>`).join('')}</ul></div>`;
  },
  more() {
    const d = (id, t, h) => `<details data-d="${id}" ${S.open.includes(id) ? 'open' : ''}><summary>${t}</summary>${h}</details>`;
    const b = db.meta.book || {}, bk = BK.filter(([k]) => b[k]);
    return `<div class="w"><div class="sec" style="padding-top:0"><h2>우리 예약</h2></div><div class="book">${bk.length ? `<dl class="rows">${bk.map(([k, l]) => `<div><dt>${l}</dt><dd>${esc(b[k])}</dd></div>`).join('')}</dl>` : '<p class="lead">비행기와 숙소를 적어 두면 4명 모두 데이터 없이 볼 수 있어요.</p>'}</div>
    <div class="acts">${b.addr ? '<button class="btn s" data-a="hotelbig">숙소 주소 크게</button>' : ''}<button class="btn s" data-a="book">${bk.length ? '예약 고치기' : '예약 적기'}</button></div>
    ${mine() ? `<button class="gb" data-a="tab" data-v="gym"><span><b>내 운동</b><small>월~금 루틴과 기록, 나만 보여요</small></span>${svg('go')}</button>` : ''}
    <div class="sec"><h2>같이 쓴 돈</h2></div>${money()}
    <div class="sec"><h2>알아둘 것</h2></div>
    ${d('sos', '긴급 연락처', `<div class="sos">${SOS.map(([t, n, s]) => `<a href="tel:${n}"><span>${t}<small>${s}</small></span><b>${tel(n)}</b></a>`).join('')}</div>`)}
    ${INFO.map(x => d(x.id, x.t, `<dl class="rows">${x.rows.map(([a, c]) => `<div><dt>${a}</dt><dd>${c}</dd></div>`).join('')}</dl>`)).join('')}
    ${d('ready', '데이터 없이 쓰기', '<ul class="ok" id="ck" style="padding-bottom:12px"></ul>')}
    ${d('set', '이름과 초대', `<p class="lead">지금 ${esc(name(me))}님으로 쓰고 있어요.</p><div class="acts"><button class="btn s" data-a="rename">이름 바꾸기</button><button class="btn s" data-a="switch">다른 사람으로 쓰기</button>${room ? '<button class="btn s" data-a="invite">초대 링크 복사</button>' : ''}</div><p class="lead" style="padding-bottom:16px">링크를 아는 사람은 누구나 보고 고칠 수 있어요. 여권 번호나 카드 번호는 적지 마세요.</p>`)}</div>`;
  }
};
const BK = [['out', '가는 비행기', '예: 1/13 06:55 인천 출발'], ['ret', '오는 비행기', '예: 1/16 09:15 후쿠오카 출발'], ['chk', '온라인 체크인', '시작 시간과 마감 시간'], ['hotel', '숙소', '이름, 체크인 시간'], ['addr', '숙소 일본어 주소', '예약 확인 메일에서 복사하세요'], ['etc', '그 밖의 예약', '짐 무게, 식당, 입장권']];
const tel = n => n.startsWith('+81') ? '0' + n.slice(3).replace(/^(92|80)(\d+)(\d{4})$/, '$1-$2-$3') : n.startsWith('+82') ? '+82-2-3210-0404' : n;

function wlist(only) {
  const l = wishes().filter(g => !only || !inFinal(g.k));
  return l.length ? `<ul>${l.map(({ k, x, ms }) => { const f = inFinal(k), p = place(x.p), mine = ms.includes(me), src = mineOf(me, k) || x;
    return `<li class="ws"><button class="tx" data-a="${p ? 'pl' : 'wedit'}" data-v="${p ? p.id : src.id}"><span class="nm">${esc(x.n)}</span><span class="mt">${esc(x.m || (p ? p.s : ms.length > 1 ? `${ms.length}명이 하고 싶어 해요` : `${name(ms[0])}님이 넣었어요`))}</span></button>${av(ms)}<div class="pb"><button class="btn s t ${mine ? 'on' : ''}" data-a="want" data-v="${src.id}" aria-pressed="${mine}">${mine ? '나도 할래요' : '나도'}</button>${f ? `<span class="btn t done">${date(f.d).getDate()}일에 넣었어요</span>` : `<button class="btn s t" data-a="plan" data-v="${src.id}">일정에 넣기</button>`}</div></li>`; }).join('')}</ul>`
    : `<div class="empty">${only && wishes().length ? '모두 일정에 들어 있어요.' : '아직 모은 게 없어요.<br>먹고 싶은 것, 가고 싶은 곳을 편하게 적으세요.'}</div>${only ? '' : '<div class="acts" style="padding-top:0"><button class="btn s" data-a="sub" data-v="reco">추천 장소에서 고르기</button></div>'}`;
}
function plist() {
  const q = S.q.trim().toLowerCase(), l = PLACES.filter(p => (!S.cat || p.c === S.cat) && (!q || [p.k, p.j, p.s, p.d].join(' ').toLowerCase().includes(q)));
  return l.map(p => { const on = !!mineOf(me, p.id), ms = M.filter(m => mineOf(m, p.id)); return `<div class="ws"><button class="tx" data-a="pl" data-v="${p.id}"><span class="nm">${p.k}</span><span class="mt">${p.d.split('. ')[0].replace(/\.$/, '')}</span><span class="mt">${p.s}</span>${ms.length ? `<span style="display:block;margin-top:6px">${av(ms)}</span>` : ''}</button><button class="plus" data-a="wantp" data-v="${p.id}" aria-pressed="${on}" aria-label="${p.k} 하고 싶어요">${svg(on ? 'check' : 'add')}</button></div>`; }).join('') || '<p class="empty">찾는 장소가 없어요.<br>"모은 것"에서 직접 적을 수 있어요.</p>';
}

/* 정산 */
const won = (n, c) => Math.round(n).toLocaleString('ko-KR') + (c === 'KRW' ? '원' : '엔');
// 환율은 costs/rate에 한 번 정해 두고 4명이 같이 써요 (amt = 100엔이 몇 원인지). 정하면 엔과 원을 합쳐서 원으로 나눠요.
const costs = () => Object.entries(db.costs).filter(([id]) => id !== 'rate').map(([id, c]) => ({ id, ...c }));
const rate = () => db.costs.rate?.amt || 0;
const inWon = c => c.cur === 'KRW' ? c.amt : c.amt * rate() / 100;
const pool = cur => costs().filter(c => c.who.length && (cur === 'ALL' || c.cur === cur)).map(c => cur === 'ALL' ? { ...c, amt: inWon(c) } : c);
const units = () => rate() ? ['ALL'] : ['JPY', 'KRW'];
const money1 = (x, u) => won(x, u === 'ALL' ? 'KRW' : u);
function settle(u) {
  const net = Object.fromEntries(M.map(m => [m, 0]));
  pool(u).forEach(c => { net[c.by] += c.amt; c.who.forEach(m => net[m] -= c.amt / c.who.length); });
  const out = [], get = M.filter(m => net[m] > .5).sort((a, b) => net[b] - net[a]), give = M.filter(m => net[m] < -.5).sort((a, b) => net[a] - net[b]);
  give.forEach(g => get.forEach(t => { const x = Math.min(-net[g], net[t]); if (x > .5) { out.push([g, t, x]); net[g] += x; net[t] -= x; } }));
  return out;
}
function sums(u) { // 총액과 사람별로 쓴 돈
  const L = pool(u), use = Object.fromEntries(M.map(m => [m, 0]));
  L.forEach(c => c.who.forEach(m => use[m] += c.amt / c.who.length));
  const v = Object.values(use), same = Math.max(...v) - Math.min(...v) < 1;
  return { n: L.length, total: L.reduce((a, c) => a + c.amt, 0), use, same };
}
const mixed = () => { const L = costs().filter(c => c.who.length), y = L.filter(c => c.cur === 'JPY').reduce((a, c) => a + c.amt, 0), w = L.filter(c => c.cur === 'KRW').reduce((a, c) => a + c.amt, 0); return [y && won(y, 'JPY'), w && won(w, 'KRW')].filter(Boolean).join(' + '); };
const rateText = () => `100엔 = ${won(rate(), 'KRW')}`;
function moneyText() {
  const L = costs().sort((a, b) => a.ts - b.ts), U = units();
  return ['후쿠오카 정산', '', ...L.map(c => `${c.n} ${won(c.amt, c.cur)} (${name(c.by)} 냄${c.who.length < 4 ? ', ' + c.who.map(name).join('·') : ''})`), '', ...(rate() ? [`환율 ${rateText()}`] : []),
    ...U.flatMap(u => { const t = sums(u); return t.n ? [`총 ${money1(t.total, u)}`, t.same ? `한 사람당 ${money1(t.use.m1, u)}` : M.map(m => `${name(m)} ${money1(t.use[m], u)}`).join(', ')] : []; }), '',
    '보낼 돈', ...(U.flatMap(u => settle(u).map(([a, b, x]) => `${name(a)} → ${name(b)} ${money1(x, u)}`)).join('\n') || '없음').split('\n')].join('\n');
}
function money() {
  const L = costs().sort((a, b) => b.ts - a.ts), U = units(), st = U.flatMap(u => settle(u).map(([a, b, x]) => `<div><span>${esc(name(a))}님이 ${esc(name(b))}님에게</span><strong>${money1(x, u)}</strong></div>`));
  const tot = U.map(u => { const t = sums(u); return t.n ? `<div class="tot"><div><span>다 합쳐서${u === 'ALL' && costs().some(c => c.cur === 'JPY') ? `<span class="mt">${mixed()}</span>` : ''}</span><strong>${money1(t.total, u)}</strong></div>${t.same ? `<div><span>한 사람당</span><strong>${money1(t.use.m1, u)}</strong></div>` : M.map(m => `<div><span>${esc(name(m))}님 몫</span><strong>${money1(t.use[m], u)}</strong></div>`).join('')}</div>` : ''; }).join('');
  const rb = `<button class="rt" data-a="rate"><span>${rate() ? `환율 ${rateText()}` : '원으로 합쳐서 나누기'}<small>${rate() ? '4명 모두 이 환율로 계산해요' : '환율을 정하면 엔과 원을 한 번에 계산해요'}</small></span><b>${rate() ? '바꾸기' : '환율 정하기'}</b></button>`;
  return `${L.length ? `${tot}<div class="st"><b>${st.length ? '이렇게 보내면 끝나요' : '서로 보낼 돈이 없어요'}</b>${st.join('')}</div>${rb}<ul>${L.map(c => `<li><button class="co" data-a="cost" data-id="${c.id}"><span><span class="nm">${esc(c.n)}</span><span class="mt">${esc(name(c.by))}님이 냄, ${c.who.length === 4 ? '4명이 같이' : esc(c.who.map(name).join(', '))}</span></span><strong>${won(c.amt, c.cur)}</strong></button></li>`).join('')}</ul><p class="lead" style="padding-top:10px">적은 걸 누르면 고치거나 지울 수 있어요.</p>` : `<p class="lead">같이 쓴 돈을 쓸 때마다 적어 두세요. 마지막에 다 합쳐서 누가 누구에게 얼마 보낼지 한 번에 나눠 줘요.</p>${rb}`}<div class="acts"><button class="btn ${L.length ? 's' : ''}" data-a="cost">쓴 돈 적기</button>${L.length ? '<button class="btn s" data-a="copym">카톡에 붙일 글 복사</button>' : ''}</div>`;
}
const toRate = v => { const n = parseFloat(String(v).replace(/[^\d.]/g, '')); return !n ? 0 : Math.round((n < 100 ? n * 100 : n) * 100) / 100; }; // 1엔 기준(8.3)으로 적어도 알아들어요
function rateSheet() {
  const c = db.costs.rate;
  open('환율 정하기', `<form data-f="rate"><p class="lead" style="margin-top:6px">한 번 정하면 저절로 바뀌지 않아요. 환전한 환율이나 카드에 찍힌 환율을 적으면 가장 정확해요.</p><label for="x-r">100엔이 몇 원인가요?</label><div class="add"><input id="x-r" inputmode="decimal" required value="${rate() || ''}" placeholder="예: 830" autocomplete="off"><button type="button" class="btn s" data-a="getrate">최근 환율</button></div><p class="lead" id="x-m" aria-live="polite">${c ? `${esc(name(c.b))}님이 ${ago(c.ts)}에 정했어요.` : ''}</p><div class="acts"><button class="btn">이 환율로 계산</button>${c ? '<button type="button" class="btn x" data-a="rmrate">엔과 원 따로 계산</button>' : ''}</div></form>`);
}
async function getRate() {
  const m = $('#x-m'); m.textContent = '환율을 가져오는 중이에요.';
  const tries = [['https://api.frankfurter.dev/v1/latest?base=JPY&symbols=KRW', j => j.date?.slice(5).replace('-', '/').replace(/^0/, '')], ['https://open.er-api.com/v6/latest/JPY', () => '오늘']];
  for (const [u, d] of tries) try { const j = await (await fetch(u, { signal: AbortSignal.timeout?.(6000) })).json(), n = Math.round(j.rates.KRW * 1e4) / 100; if (!(n > 100)) continue; if ($('#x-r')) { $('#x-r').value = n; $('#x-m').textContent = `${d(j) || '최근'} 시세예요. 실제 환전이나 카드 환율은 조금 달라요.`; } return; } catch { }
  if ($('#x-m')) $('#x-m').textContent = '환율을 못 가져왔어요. 인터넷을 확인하거나 직접 적어 주세요.';
}
let C = null;
function costSheet(id) {
  const c = db.costs[id] || { n: '', amt: '', cur: 'JPY', by: me, who: [...M] }; C = { id, cur: c.cur, by: c.by, who: [...c.who] };
  const people = (k, on) => `<div class="chips wrap">${M.map(m => `<button type="button" data-a="cp" data-n="${k}" data-v="${m}" aria-pressed="${on(m)}">${esc(name(m))}</button>`).join('')}</div>`;
  open(id ? '쓴 돈 고치기' : '쓴 돈 적기', `<form data-f="cost"><label for="c-n">어디에 썼나요?</label><input id="c-n" maxlength="40" required value="${esc(c.n)}" placeholder="예: 공항 택시" autocomplete="off"><label for="c-a">얼마예요?</label><div class="add"><input id="c-a" inputmode="numeric" required value="${c.amt}" placeholder="0" autocomplete="off"><div class="chips wrap" style="align-items:center">${[['JPY', '엔'], ['KRW', '원']].map(([k, t]) => `<button type="button" data-a="cp" data-n="cur" data-v="${k}" aria-pressed="${c.cur === k}">${t}</button>`).join('')}</div></div><p class="lb">누가 냈나요?</p>${people('by', m => m === c.by)}<p class="lb">엔빵할 사람 (낸 사람도 포함)</p>${people('who', m => c.who.includes(m))}<p class="lead" id="c-e" style="margin-top:12px" aria-live="polite"></p><div id="c-w"></div><div class="acts"><button class="btn">저장</button>${id ? `<button type="button" class="btn x" data-a="rmcost" data-id="${id}">지우기</button>` : ''}</div></form>`);
  each();
}
function each() { // 저장하기 전에 한 사람당 얼마인지 보여주기
  const e = $('#c-e'), amt = +($('#c-a')?.value || '').replace(/[^\d]/g, ''); if (!e) return;
  const x = amt / C.who.length, send = C.who.filter(m => m !== C.by);
  e.textContent = !amt || !C.who.length ? '' : `한 사람당 ${won(x, C.cur)}${C.cur === 'JPY' && rate() ? `(${won(x * rate() / 100, 'KRW')})` : ''}. ${send.length ? `${send.map(name).join(', ')}님이 ${name(C.by)}님에게 보내요.` : '보낼 사람이 없어요.'}`;
}

/* 일본어 외우기: 외우면 1일, 3일, 7일 뒤에 다시 물어봐요 */
const dayNo = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5);
const K = ls.get('fuk.know', {});
let run = null;
function queue() { const t = dayNo(), due = TALL.filter(x => K[x.id] && K[x.id].d <= t), fresh = TALL.filter(x => !K[x.id]); return [...due, ...fresh].slice(0, 5); }
function trainer() {
  const known = TALL.filter(x => K[x.id]?.l > 0).length;
  if (!run || run.day !== dayNo()) { const s = ls.get('fuk.run'); run = s && s.day === dayNo() ? s : { day: dayNo(), ids: queue().map(x => x.id), n: 0, again: [] }; }
  const cur = TALL.find(x => x.id === (run.ids[run.n] ?? run.again[0]));
  const dots = `<div class="dots" aria-label="${Math.min(run.n, 5)}개 끝">${run.ids.map((_, i) => `<i class="${i < run.n ? 'y' : ''}"></i>`).join('')}</div>`;
  if (!cur) return `<div class="card">${dots}<div class="mid"><p class="q" style="margin:0">오늘 치 끝났어요</p><p class="lead">${TALL.length}개 중 ${known}개 외웠어요.</p></div><button class="btn s" data-a="trmore">5개 더 하기</button></div>`;
  const [k, j, r] = cur.x, hear = TALK[cur.gi].t === '들리는 말' || TALK[cur.gi].t === '글자';
  return `<div class="card">${dots}<p class="lead" style="margin-top:14px">${hear ? '무슨 뜻일까요?' : '일본어로 뭐라고 할까요?'}</p><div class="mid">${hear ? `<p class="ja" lang="ja">${j}</p><p class="rd">${r}</p>` : `<p class="q" style="margin:0">${k}</p>`}${S.show ? `<div style="padding-top:12px">${hear ? `<p class="q" style="margin:0">${k}</p>` : `<p class="ja" lang="ja">${j}</p><p class="rd">${r}</p>`}</div>` : ''}${S.show || hear ? `<button class="sp" data-a="speak" data-v="${esc(j)}" aria-label="듣기">${svg('sound')}</button>` : ''}</div>
  ${S.show ? '<div class="acts" style="padding:0"><button class="btn s" data-a="tr" data-v="0">다시 볼래요</button><button class="btn" data-a="tr" data-v="1">외웠어요</button></div>' : '<button class="btn" data-a="show">답 보기</button>'}</div>`;
}
const retr = () => { ls.set('fuk.run', run); const e = $('#tr'); if (e) e.innerHTML = trainer(); };
let voices = []; const loadV = () => { try { voices = speechSynthesis.getVoices(); } catch { } }; loadV(); try { speechSynthesis.addEventListener('voiceschanged', loadV); } catch { }
function speak(t) {
  try { loadV(); const v = voices.find(x => /^ja/i.test(x.lang)); if (!v && voices.length) return toast('이 기기에는 일본어 음성이 없어요.'); const u = new SpeechSynthesisUtterance(t); u.lang = 'ja-JP'; if (v) u.voice = v; u.rate = .85; speechSynthesis.cancel(); speechSynthesis.speak(u); }
  catch { toast('이 기기에서는 소리를 들을 수 없어요.'); }
}

/* 머리글, 알림, 메뉴 */
function head() {
  const n = dday();
  const sync = !FIREBASE ? '미리보기' : status.error ? '공유가 안 되고 있어요' : !navigator.onLine ? (status.pending ? `오프라인, 연결되면 ${status.pending}개 보내요` : '오프라인') : status.pending ? '보내는 중' : status.synced ? '공유 중' : '연결하는 중';
  $('#head').innerHTML = `<div class="w ${S.tab === 'plan' ? 'wide' : ''} top"><div><h1>${S.tab === 'plan' ? '후쿠오카' : S.tab === 'talk' ? '오늘의 일본어' : S.tab === 'prep' ? '여행 준비' : S.tab === 'gym' ? '내 운동' : TABS[S.tab]}</h1><p>${S.tab === 'plan' ? `${dl(0)}~${date(LAST).getDate()}일, ` : ''}${sync}</p></div><span class="dday">${S.tab === 'gym' ? `이번 주 ${gym.weekDone()}/5` : n > 0 ? 'D-' + n : today() >= 0 ? today() + 1 + '일차' : '다녀왔어요'}</span></div>`;
}
let tip = ls.get('fuk.tip', 0), promptEv = null;
function notice() {
  let t = '', b = '';
  if (isKakao) { t = '카톡 안에서는 데이터 없이 못 열 수 있어요.'; b = '<button data-a="ext">브라우저로 열기</button>'; }
  else if (status.error === 'permission-denied') t = '초대 링크가 맞지 않아요. 카톡방의 링크로 다시 열어 주세요.';
  else if (status.error) t = '공유 저장소에 연결하지 못했어요. 고친 내용이 친구들에게 안 보일 수 있어요.';
  else if (!FIREBASE) { if (ls.get('fuk.old')) { t = '비행기 시간에 맞춘 새 일정이 있어요.'; b = '<button data-a="redo">바꾸기</button>'; } }
  else if (!standalone() && !framed && !tip) { t = isIOS ? '공유 버튼에서 "홈 화면에 추가"를 누르면 앱처럼 써요.' : '홈 화면에 추가하면 앱처럼 써요.'; b = promptEv ? '<button data-a="install">추가</button>' : '<button data-a="tipx">닫기</button>'; }
  $('#notice').innerHTML = t ? `<div class="w"><div class="n"><span>${t}</span>${b}</div></div>` : '';
}
function render() {
  if (FIREBASE && !room) return gate();
  if (!me) return join();
  head(); notice();
  $('#nav').hidden = false;
  $('#nav').innerHTML = Object.entries(TABS).map(([k, t]) => `<button data-a="tab" data-v="${k}" ${(S.tab === 'gym' ? 'more' : S.tab) === k ? 'aria-current="page"' : ''}>${svg(k)}${t}</button>`).join('');
  const f = document.activeElement?.id; // 글을 쓰는 중에는 입력창을 다시 그리지 않아요
  if (f === 'q' && $('#plist')) $('#plist').innerHTML = plist();
  else if (f === 'w-n' && $('#wlist')) $('#wlist').innerHTML = wlist();
  else if (f === 't-n' && $('#t-n').value) return;
  else if (S.tab === 'gym' && document.activeElement?.dataset?.g) return;
  else { const sx = [...document.querySelectorAll('#main .chips')].map(e => e.scrollLeft); $('#main').innerHTML = V[S.tab](); document.querySelectorAll('#main .chips').forEach((e, i) => e.scrollLeft = sx[i] || 0); if (f && f !== 'q' && $('#' + f)) $('#' + f).focus(); }
  if (S.tab === 'more') ready();
}
let q = 0; const redraw = () => { if (!q) q = requestAnimationFrame(() => { q = 0; render(); }); };
async function ready() {
  const c = [], add = (ok, t) => c.push(`<li><b class="${ok ? '' : 'z'}">${ok ? '완료' : '아직'}</b><span>${t}</span></li>`);
  let sw = false; try { sw = !!(navigator.serviceWorker?.controller || (await navigator.serviceWorker?.getRegistration())?.active); } catch { }
  add(sw, sw ? '앱이 이 폰에 저장됐어요.' : framed ? '미리보기에서는 저장할 수 없어요. 인터넷에 올린 뒤에 돼요.' : '앱을 저장하는 중이에요.');
  if (FIREBASE) add(status.synced || Object.keys(db.items).length > 0, status.synced ? '일정을 최신으로 받았어요.' : '마지막으로 받은 일정이에요.');
  add(standalone(), standalone() ? '홈 화면에서 열었어요.' : '홈 화면에 추가하고, 그 아이콘으로 한 번 열어 두세요.');
  const e = $('#ck'); if (e) e.innerHTML = c.join('') + '<li><span class="lead">지도는 인터넷이 있어야 열려요. 주소는 데이터 없이도 보여요.</span></li>';
}

/* 창 */
const sheet = $('#sheet'), big = $('#big');
function open(t, h) { sheet.innerHTML = `<div class="in"><h2 id="sheet-t">${t}</h2><button class="cl" data-a="close" aria-label="닫기">×</button>${h}</div>`; if (!sheet.open) sheet.showModal(); sheet.scrollTop = 0; }
function showBig(ja, ad, ko) { big.innerHTML = `<div class="in"><button class="cl" data-a="close" aria-label="닫기">×</button><p class="ja" lang="ja">${esc(ja)}</p>${ad ? `<p class="ad" lang="ja">${esc(ad)}</p>` : ''}<p class="ko">${esc(ko)}</p></div>`; if (!big.open) big.showModal(); }
[sheet, big].forEach(d => d.addEventListener('click', e => { if (e.target === d) d.close(); }));
let E = null;
const warnBox = (p, d, t) => clash(p, d, t) ? `<p class="alert">${closed(p, d) ? esc(p.x) : clash(p, d, t) + '.'}</p>` : '';
function editor(x, id) { // 일정 넣기, 고치기
  E = { id, x: { ...x }, ts: x.ts, ok: false }; const p = place(x.p);
  open(id ? '일정 고치기' : '일정에 넣기', `<form data-f="item"><label for="f-n">무엇을 하나요?</label><input id="f-n" maxlength="80" required value="${esc(x.n)}" placeholder="예: 이자카야에서 저녁" autocomplete="off">
  <p class="lb">날짜</p><div class="days4" style="padding:0" role="group" aria-label="날짜">${DAYS.map(i => `<button type="button" data-a="ed" data-v="${i}" aria-pressed="${x.d === i}">${WD(i)}<b>${date(i).getDate()}</b></button>`).join('')}</div><div id="f-off">${warnBox(p, x.d, x.t)}</div>
  <label for="f-t">시간 (나중에 정해도 돼요)</label><input id="f-t" type="time" value="${esc(x.t)}"><label for="f-m">메모</label><textarea id="f-m" maxlength="400" placeholder="예약 시간, 먹고 싶은 메뉴">${esc(x.m)}</textarea><div id="f-w"></div>
  <div class="acts"><button class="btn" id="f-s">저장</button>${p ? `<button type="button" class="btn s" data-a="pl" data-v="${p.id}">장소 정보</button>` : ''}${id ? `<button type="button" class="btn x" data-a="del" data-id="${id}">지우기</button>` : ''}</div>${id && x.b ? `<p class="lead" style="text-align:center">${esc(name(x.b))}님이 ${ago(x.ts)}에 고쳤어요.</p>` : ''}</form>`);
}
const goodDay = p => { const ok = d => d < LAST && !closed(p, d); return ok(S.day) ? S.day : DAYS.find(ok) ?? 0; };
let tt = 0;
function toast(m, b, fn) { clearTimeout(tt); const T = $('#toast'); T.innerHTML = `<div><span>${esc(m)}</span>${b ? `<button>${b}</button>` : ''}</div>`; if (b) T.querySelector('button').onclick = () => { fn(); T.innerHTML = ''; }; tt = setTimeout(() => T.innerHTML = '', b ? 6000 : 2400); }
async function copy(t, ok) {
  try { await navigator.clipboard.writeText(t); toast(ok); }
  catch { open('글 복사하기', `<p class="lead">길게 눌러 전체 선택하고 복사하세요.</p><textarea id="cp" style="min-height:220px;margin-top:12px" readonly>${esc(t)}</textarea>`); $('#cp').select(); }
}
const finalText = () => { const L = list('final'); return `후쿠오카 일정 (${dl(0)}~${date(LAST).getDate()}일)\n` + DAYS.map(i => `\n${dl(i)} ${WD(i)}\n` + (L.filter(x => x.d === i).map(x => `${x.t || '미정'} ${x.n}${x.m ? ' - ' + x.m.replace(/\n/g, ' ') : ''}`).join('\n') || '아직 없음')).join('\n'); };

function gymSheet(id) {
  const x = gym.find(id) || { n: '', s: 3, lo: 10, hi: 15 };
  open(id ? '운동 고치기' : '운동 추가', `<form data-f="gym" data-id="${id}"><label for="y-n">운동 이름</label><input id="y-n" maxlength="30" required value="${esc(x.n)}" autocomplete="off"><div class="g3"><div><label for="y-s">세트</label><input id="y-s" inputmode="numeric" required value="${x.s}"></div><div><label for="y-lo">최소 횟수</label><input id="y-lo" inputmode="numeric" required value="${x.lo}"></div><div><label for="y-hi">최대 횟수</label><input id="y-hi" inputmode="numeric" required value="${x.hi}"></div></div><div class="acts"><button class="btn">저장</button>${id ? `<button type="button" class="btn x" data-a="gymdel" data-v="${id}">빼기</button>` : ''}</div></form>`);
}

/* 처음 들어왔을 때 */
function gate() {
  head(); $('#nav').hidden = true; $('#notice').innerHTML = '';
  if ($('#g-l')) return;
  $('#main').innerHTML = `<div class="w join"><div class="sec"><h2>초대 링크로 들어와 주세요</h2></div><p class="lead">카톡방에 올라온 링크를 복사해서 붙여넣으면 열려요.</p><form data-f="gate"><label for="g-l">초대 링크</label><input id="g-l" required autocomplete="off"><div id="g-w"></div><div class="acts"><button class="btn">들어가기</button></div></form></div>`;
}
let joinSig = '';
function join() {
  head(); notice(); $('#nav').hidden = true;
  const taken = M.filter(m => db.members[m]?.n), sig = JSON.stringify(taken.map(name)) + status.synced;
  if (sig === joinSig && $('#j')) return; joinSig = sig; const keep = $('#j-n')?.value || '', wait = FIREBASE && !status.synced;
  $('#main').innerHTML = `<div class="w join" id="j">${taken.length ? `<div class="sec"><h2>누구세요?</h2></div><div class="slots">${taken.map(m => `<button data-a="iam" data-v="${m}">${av([m])}${esc(name(m))}</button>`).join('')}</div>` : ''}${taken.length < 4 ? `<form data-f="join"><div class="sec"><h2>${taken.length ? '목록에 없어요' : '이름을 알려 주세요'}</h2></div><label for="j-n">친구들이 알아볼 이름</label><input id="j-n" maxlength="8" required autocomplete="off" value="${esc(keep)}"><div class="acts"><button class="btn" ${wait ? 'disabled' : ''}>${wait ? '연결하는 중' : '시작하기'}</button></div></form>` : ''}</div>`;
}
function iam(m) { me = m; ls.set(meKey, m); S.tab = 'plan'; joinSig = ''; navigator.storage?.persist?.().catch(() => { }); render(); }

/* 동작 */
const A = {
  tab(v) { S.tab = v; S.show = false; try { history.replaceState(null, '', location.pathname + location.search + '#' + v); } catch { } document.activeElement?.blur(); render(); scrollTo(0, 0); },
  gymday(v) { gym.pick(v); document.activeElement?.blur(); render(); },
  gymset(v) { document.activeElement?.blur(); const x = gym.toggleSet(v); render(); if (x === 'need') { const i = $('#g-' + v.replace(',', '-') + '-r'); i?.focus(); toast('몇 회 했는지 적어 주세요.'); } else if (x === 'on') { $('#toast').innerHTML = ''; gym.rest(90); } else gym.rest(0); },
  gymrun() { document.activeElement?.blur(); gym.toggleRun(); render(); }, gymrest(v) { v === '0' ? gym.rest(0) : gym.more(); },
  gymedit(v) { gymSheet(v); }, gymadd() { gymSheet(''); }, gymdel(v) { const undo = gym.dropEx(v); sheet.close(); render(); toast('운동을 뺐어요.', '되돌리기', () => { undo(); render(); }); },
  day(v) { S.day = +v; render(); }, sub(v) { S.sub = v; render(); }, cat(v) { S.cat = v; render(); }, tcat(v) { S.talk = +v; render(); },
  new() { editor({ o: 'final', d: S.day, t: '', n: '', p: '', m: '', s: me }); $('#f-n').focus(); },
  edit(_, b) { const x = db.items[b.dataset.id]; if (x) editor(x, b.dataset.id); },
  ed(v, b) { b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); E.x.d = +v; $('#f-off').innerHTML = warnBox(place(E.x.p), +v, $('#f-t').value); },
  del(_, b) { sheet.close(); drop('items', b.dataset.id, `"${db.items[b.dataset.id]?.n}" 일정을 지웠어요.`); },
  want(v) { const x = db.items[v]; if (x) want(x); }, wantp(v) { const p = place(v); want({ n: p.k, p: v }); if (sheet.open) A.pl(v); },
  wedit(v) { const x = db.items[v]; if (!x || x.o !== me) return x && A.plan(v); E = { id: v, x: { ...x } }; open('하고 싶은 것', `<form data-f="wedit"><label for="f-n">무엇을 하고 싶나요?</label><input id="f-n" maxlength="80" required value="${esc(x.n)}" autocomplete="off"><label for="f-m">메모</label><textarea id="f-m" maxlength="400" placeholder="링크, 가게 이름, 이유">${esc(x.m)}</textarea><div class="acts"><button class="btn">저장</button><button type="button" class="btn x" data-a="del" data-id="${v}">지우기</button></div></form>`); },
  plan(v) { const x = db.items[v], p = x && place(x.p); if (x) editor({ o: 'final', d: goodDay(p), t: '', n: x.n, p: x.p, m: x.m, s: '' }); },
  planp(v) { const p = place(v); editor({ o: 'final', d: goodDay(p), t: '', n: p.k, p: v, m: '', s: wanters({ p: v, n: p.k }).length ? '' : me }); },
  pull() { open('하고 싶은 것에서 넣기', `<div style="padding-top:8px">${wlist(true)}</div>`); },
  pl(v) { const p = place(v), on = !!mineOf(me, v), f = inFinal(v); open(p.k, `<p class="lead" lang="ja">${p.j}</p><p style="margin-top:12px">${p.d}</p><dl class="facts"><dt>가는 길</dt><dd>${p.s}</dd><dt>시간</dt><dd>${p.h || '가기 전에 지도에서 확인하세요'}</dd>${p.x ? `<dt>휴무</dt><dd class="off">${p.x}</dd>` : ''}${p.p ? `<dt>값</dt><dd>${p.p}</dd>` : ''}${p.n ? `<dt>챙길 것</dt><dd>${p.n}</dd>` : ''}<dt>주소</dt><dd lang="ja">${p.a}</dd></dl><div class="acts">${f ? `<span class="btn done">${date(f.d).getDate()}일 일정에 있어요</span>` : `<button class="btn" data-a="planp" data-v="${v}">일정에 넣기</button>`}<button class="btn s ${on ? 'on' : ''}" data-a="wantp" data-v="${v}" aria-pressed="${on}">${on ? '하고 싶어요 취소' : '하고 싶어요'}</button><button class="btn s" data-a="bigp" data-v="${v}">주소 크게 보기</button><a class="btn s" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.j + ' ' + p.a)}">지도 열기</a></div>`); },
  starter() { draft().forEach(x => save(newId(), x)); toast('추천 일정을 넣었어요. 마음대로 고치세요.'); },
  copy() { copy(finalText(), '복사했어요. 카톡방에 붙여넣으세요.'); }, rate() { rateSheet(); }, getrate() { getRate(); }, rmrate() { sheet.close(); drop('costs', 'rate', '이제 엔과 원을 따로 계산해요.'); }, copym() { copy(moneyText(), '복사했어요. 카톡방에 붙여넣으세요.'); }, invite() { copy(location.origin + location.pathname + '?r=' + room, '초대 링크를 복사했어요.'); },
  bigp(v) { const p = place(v); showBig(p.j, p.a, p.k + '. 기사님께 보여 주세요.'); },
  hotelbig() { showBig(db.meta.book.addr, '', '우리 숙소예요. 기사님께 보여 주세요.'); },
  check(_, b) { const id = cid(b.dataset.id, b.dataset.k); db.checks[id] ? del('checks', id) : put('checks', id, { b: me, ts: Date.now() }); },
  rmtodo(_, b) { drop('todos', b.dataset.id, '준비할 것을 지웠어요.'); },
  cost(_, b) { costSheet(b.dataset.id); }, rmcost(_, b) { sheet.close(); drop('costs', b.dataset.id, '쓴 돈을 지웠어요.'); },
  cp(v, b) { const n = b.dataset.n; if (n === 'who') { C.who = C.who.includes(v) ? C.who.filter(x => x !== v) : M.filter(m => m === v || C.who.includes(m)); b.setAttribute('aria-pressed', C.who.includes(v)); } else { C[n] = v; b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); } each(); },
  say(v) { const [k, j, r] = TALK[S.talk].l[v]; showBig(j, '', `${k} (${r})`); }, speak,
  show() { S.show = true; retr(); }, trmore() { run = { day: dayNo(), ids: queue().map(x => x.id), n: 0, again: [] }; S.show = false; if (!run.ids.length) toast('지금은 새로 외울 게 없어요.'); retr(); },
  tr(v) { const second = run.n >= run.ids.length, id = second ? run.again.shift() : run.ids[run.n]; if (!second) run.n++; if (v === '1') { const l = second ? 1 : Math.min(3, (K[id]?.l || 0) + 1); K[id] = { l, d: dayNo() + [0, 1, 3, 7][l] }; } else { run.again.push(id); K[id] = { l: 0, d: dayNo() }; } ls.set('fuk.know', K); S.show = false; retr(); },
  book() { const b = db.meta.book || {}; open('우리 예약', `<form data-f="book">${BK.map(([k, l, h]) => `<label for="b-${k}">${l}</label><input id="b-${k}" maxlength="200" value="${esc(b[k])}" placeholder="${h}" autocomplete="off">`).join('')}<p class="lead" style="margin-top:14px">여권 번호, 카드 번호, 항공사 예약번호는 적지 마세요.</p><div class="acts"><button class="btn">저장</button></div></form>`); },
  rename() { open('이름 바꾸기', `<form data-f="rename"><label for="r-n">이름</label><input id="r-n" maxlength="8" required value="${esc(name(me))}"><div class="acts"><button class="btn">저장</button></div></form>`); },
  switch() { if (!FIREBASE) { me = M[(M.indexOf(me) + 1) % 4]; ls.set(meKey, me); render(); toast(`이제 ${name(me)}님으로 써요.`); } else { me = ''; joinSig = ''; $('#main').innerHTML = ''; render(); } },
  iam, close() { (big.open ? big : sheet).close(); },
  ext() { location.href = 'kakaotalk://web/openExternal?url=' + encodeURIComponent(location.href); },
  tipx() { tip = 1; ls.set('fuk.tip', 1); notice(); }, install() { promptEv?.prompt(); promptEv = null; notice(); },
  redo() { const old = list('final'); old.forEach(x => del('items', x.id)); const ids = draft().map(x => { const id = newId(); save(id, x); return id; }); ls.set('fuk.old', false); render(); toast('새 일정으로 바꿨어요.', '되돌리기', () => { ids.forEach(id => del('items', id)); old.forEach(({ id, ...x }) => put('items', id, x)); ls.set('fuk.old', true); render(); }); }
};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) A[b.dataset.a]?.(b.dataset.v, b); });
document.addEventListener('input', e => { if (e.target.dataset.g) return gym.input(e.target); if (e.target.id === 'q') { S.q = e.target.value; $('#plist').innerHTML = plist(); } if (e.target.id === 'c-a') each(); if (e.target.id === 'f-t') $('#f-off').innerHTML = warnBox(place(E.x.p), E.x.d, e.target.value); });
document.addEventListener('toggle', e => { const d = e.target.dataset?.d; if (!d) return; S.open = e.target.open ? [...new Set([...S.open, d])] : S.open.filter(x => x !== d); ls.set('fuk.open2', S.open); }, true);
document.addEventListener('submit', e => {
  e.preventDefault(); const f = e.target.dataset.f, v = id => $('#' + id).value.trim();
  if (f === 'item' && v('f-n')) {
    const cur = E.id && db.items[E.id];
    if (E.id && !E.ok && (!cur || (cur.ts !== E.ts && cur.b !== me))) { E.ok = true; $('#f-w').innerHTML = `<p class="alert">${cur ? `고치는 동안 ${esc(name(cur.b))}님이 먼저 바꿨어요. ${dl(cur.d)} ${esc(cur.t || '시간 미정')}, ${esc(cur.n)}` : '고치는 동안 이 일정이 지워졌어요.'}</p>`; $('#f-s').textContent = '내 내용으로 저장'; return; }
    save(E.id || newId(), { ...E.x, n: v('f-n'), t: v('f-t'), m: v('f-m') }); S.day = E.x.d; sheet.close(); toast(E.id ? '고쳤어요.' : `${dl(E.x.d)} 일정에 넣었어요.`);
  }
  if (f === 'wish' && v('w-n')) { const n = v('w-n'), k = key({ n, p: '' }); if (mineOf(me, k)) toast('이미 넣었어요.'); else { save(newId(), { o: me, d: 0, n }); $('#w-n').value = ''; } }
  if (f === 'wedit' && v('f-n')) { save(E.id, { ...E.x, n: v('f-n'), m: v('f-m') }); sheet.close(); }
  if (f === 'todo' && v('t-n')) { put('todos', newId(), { n: v('t-n'), k: $('#t-k').checked ? 'one' : 'each', b: me, ts: Date.now() }); $('#t-n').value = ''; $('#t-k').checked = false; }
  if (f === 'cost') { const amt = +v('c-a').replace(/[^\d]/g, ''); if (!v('c-n') || !amt || !C.who.length) { $('#c-w').innerHTML = `<p class="alert">${amt ? '나눌 사람을 한 명 이상 고르세요.' : '금액을 숫자로 적어 주세요.'}</p>`; return; } put('costs', C.id || newId(), { n: v('c-n'), amt, cur: C.cur, by: C.by, who: C.who, b: me, ts: db.costs[C.id]?.ts || Date.now() }); sheet.close(); }
  if (f === 'gym' && v('y-n')) { const n = (id, a, b) => Math.min(b, Math.max(a, parseInt(v(id)) || a)), lo = n('y-lo', 1, 100); gym.saveEx(e.target.dataset.id, { n: v('y-n'), s: n('y-s', 1, 8), lo, hi: Math.max(lo, n('y-hi', 1, 100)) }); sheet.close(); render(); }
  if (f === 'rate') { const n = toRate(v('x-r')); if (n < 600 || n > 2000) { $('#x-m').textContent = '100엔이 몇 원인지 다시 확인해 주세요. 보통 800~1,100원쯤이에요.'; return; } put('costs', 'rate', { n: '환율', amt: n, cur: 'KRW', by: me, who: [], b: me, ts: Date.now() }); sheet.close(); toast('이 환율로 계산할게요.'); }
  if (f === 'book') { put('meta', 'book', { ...Object.fromEntries(BK.map(([k]) => [k, v('b-' + k)])), b: me, ts: Date.now() }); sheet.close(); toast('예약을 저장했어요.'); }
  if (f === 'rename' && v('r-n')) { put('members', me, { n: v('r-n'), ts: Date.now() }); sheet.close(); }
  if (f === 'join' && v('j-n')) { const m = M.find(k => !db.members[k]?.n); if (m) { put('members', m, { n: v('j-n'), ts: Date.now() }); iam(m); } }
  if (f === 'gate') { const r = pick(v('g-l')); if (r) { ls.set('fuk.room', r); location.search = '?r=' + r; } else $('#g-w').innerHTML = '<p class="alert">초대 링크가 아니에요. 카톡방에서 다시 복사해 주세요.</p>'; }
});
addEventListener('online', redraw); addEventListener('offline', redraw);
addEventListener('beforeinstallprompt', e => { e.preventDefault(); promptEv = e; if (me) notice(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && me) redraw(); });

/* 미리보기: 예약에 맞춘 초안으로 시작. 직접 고친 내용은 건드리지 않아요 */
function seed(d, had) {
  const ver = ls.get('fuk.seed', 0); if (had && ver >= 3) return;
  const v = Object.values(d.items), ts = v.map(x => x.ts), sample = v.length === 32 && Math.max(...ts) - Math.min(...ts) < 200;
  M.forEach((m, i) => { const n = d.members[m]?.n; if (PREVIEW && (!n || /^친구 \d$/.test(n))) d.members[m] = { n: PREVIEW.names[i], ts: 1 }; });
  if (PREVIEW && (!d.meta.book || d.meta.book.ts === 1)) d.meta.book = { ...PREVIEW.book, b: 'm1', ts: 1 };
  if (!had || (ver < 2 && sample)) d.items = Object.fromEntries(draft().map(x => [newId(), { ...x, b: 'm1', ts: Date.now() }]));
  else if (ver < 2) ls.set('fuk.old', true);
  Object.values(d.items).forEach(x => { if (x.n === '하카타로 이동해서 짐 맡기기' && x.m.startsWith('체크인은 16시부터. 숙소에')) { x.n = '숙소에 짐 맡기기'; x.m = '체크인 전에도 맡아 줘요. 체크인은 16시부터'; } });
  ls.set('fuk.seed', 3);
}

if (!isIOS && !framed) { const l = document.createElement('link'); l.rel = 'manifest'; l.href = 'manifest.webmanifest'; document.head.append(l); } // iPhone은 초대 코드가 든 주소를 그대로 홈 화면에 저장하게 비워 둬요
if ('serviceWorker' in navigator && !framed) navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(redraw).catch(() => { });
if (FIREBASE && !room) render(); else start(room, redraw, seed);
