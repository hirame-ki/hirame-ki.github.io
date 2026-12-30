// 월별 보드 (PRD F1-4~F1-11)
// - 학년도 12개월 칸(3월~이듬해 2월)과 '학년도 밖' 칸. 칸 머리에는 'N월', 장수, 챕터 제목(눌러서 고침).
// - 한 칸에 6장이 넘으면 썸네일 6장과 '+N'만 보이고, 칸을 누르면 무대 전체로 그 달을 펼친다.
// - 끌어서 옮기기: 다른 달 칸이나 아래 월 타임라인에 놓으면 그 달로, 같은 칸 안에서는 순서를 바꾼다.
//   파일 날짜(it.date)는 그대로 두고 배치(gkey, sk)만 바꾼다. 놓일 자리는 굵은 세로선으로 보여 준다.
//   커서 모양(PRD 6.4 끄는 중)을 보여 주려고 브라우저 끌어 놓기 대신 포인터 이벤트로 끈다.
// - Ctrl·Shift 클릭으로 여러 장 고르기, Enter로 '월 옮기기' 메뉴, Delete로 빼기, Ctrl+Z로 되돌리기(최근 20번).
// - 영상은 두 번 누르기, 왼쪽 위 영상 표시, Enter 메뉴로 '쓸 부분 고르기' 창을 연다(F1-15, clip.js). 고른 것도 Ctrl+Z로 되돌린다.
// - 사진은 두 번 누르기나 Enter 메뉴로 '사진 다듬기' 창을 열어 한 줄 문구와 중심을 정한다(F1-17, photo.js). Ctrl+Z로 되돌린다.
// - 사진마다 시간, 사진·영상마다 모습(테마·전체 화면)을 따로 정한다(F1-23, own.js). 여러 장을 골라 Enter 메뉴에서 한 번에 정할 수도 있다.
// - '사진 정리'(F1-18, tidy.js)는 비슷한 사진과 달마다 넘치는 사진을 한 번에 뺀다.
// - 연도별·월별 정리(F1-21, 12-24 사용자 요청): 칸은 월별 정리를 켜면 달(gkey), 끄면 해(학년도)다(state.js 의 binOf).
//   연도별 정리를 켜면 사진이 있는 해를 모두 늘어놓고 '학년도 밖' 칸이 없다. 둘 다 켜면 해마다 머리(해 챕터 제목)와 열두 달 칸을 둔다.
import { $, toast, fmt, mk, clamp, reducedMotion, SOFT, wipeIn } from '../util.js';
import { S, UI, usable, chapSub, yearKeys, inScope, binOf, isYearKey, shownYears, syOf, gkeyIn, byOrder, emit, clipOf, secOf, sceneOf, sceneName, yearName, outName, seasonOf } from '../state.js';
import { cover, asSrc } from '../engine/draw.js';
import { icon } from './icons.js';
import { STEP } from './stepper.js';
import { markTimeline } from './stage.js';
import { openClip, clipIsOpen, fmtT, lenText } from './clip.js';
import { openPhoto } from './photo.js';
import { openOwn, ownText, secText } from './own.js';
import { openTidy } from './tidy.js';
import { removed, savedKey } from '../media/saved.js';

const LIMIT = 6, OUT_LIMIT = 12, UNDO_MAX = 20;
const sel = new Set();
const undo = [];
let anchor = null, openKey = null, focusAfter = null, drag = null, menu = null, suppressClick = false, pendingRender = false;

const byId = (id) => S.items.find((i) => i.id === +id);
const keyOf = (it) => (inScope(it) ? binOf(it) : 'out');
const byM = () => S.opt.byMonth !== false, byY = () => !!S.opt.byYear;
const listOf = (key) => S.items.filter((i) => keyOf(i) === key).sort(byOrder);
const keyFrom = (el) => { const k = el.closest('[data-key]').dataset.key; return k === 'out' ? 'out' : +k; };
const isTyping = (el) => !!(el && el.closest && el.closest('input, textarea, select, [contenteditable="true"]'));
const orderedSel = () => S.items.filter((i) => sel.has(i.id)).sort(byOrder).map((i) => i.id);
// 칸 이름: '3월', 여러 해를 늘어놓았으면 '2021년 3월', 해 칸은 '2021학년도'
const monthName = (key) => (key === 'out' ? outName() : isYearKey(key) ? yearName(key) : (byY() ? Math.floor(key / 100) + '년 ' : '') + (key % 100) + '월');
const toName = (key) => { const n = monthName(key); return n + (n.endsWith('년') ? '으로' : '로'); }; // '3월로', '2025학년도로', '2025년으로'
const shortName = (key) => (key === 'out' || isYearKey(key) ? monthName(key) : (key % 100) + '월'); // 칸 머리의 딱지
const unitName = () => (byM() ? '달' : '해');
const allName = () => (byM() || byY() ? `모든 ${unitName()}` : '돌아가기');
function countText(list) { const v = list.filter((i) => i.type === 'video').length, p = list.length - v; return v && p ? `${p}장 · 영상 ${v}` : v ? `영상 ${v}개` : `${p}장`; }
function thing(ids) { if (ids.length > 1) return `${ids.length}개를`; const it = byId(ids[0]); return it && it.type === 'video' ? '영상을' : '사진을'; }
const tt = (t) => fmtT(t).replace(/\.0$/, '');
const rangeOf = (c) => `${tt(c.start)}~${tt(c.end)}`;
const clipable = (it) => !!it && it.type === 'video' && !it.bad;
// 날짜를 읽지 못했고 사용자가 아직 달을 정해 주지 않은 것(F1-12)
export const needsCheck = (it) => !!it.guessed && !it.placed;
function describe(it) {
  const d = it.date, c = clipable(it) ? clipOf(it) : null;
  return `${it.type === 'video' ? '영상' : '사진'} ${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일${it.guessed ? '(날짜 추정)' : ''}${it.bad ? ', 열 수 없는 형식' : ''}${c ? `, ${rangeOf(c)} 사용` : ''}${it.caption ? `, 문구 ${it.caption}` : ''}${it.focus ? ', 중심 정함' : ''}${ownText(it) ? `, 따로 정함 ${ownText(it)}` : ''}${it.sample ? ', 예시' : ''}, ${it.name}`;
}

/* ---------- 그리기 ---------- */
// 1단계로 돌아올 때 월 타임라인 표시를 펼친 달로 되돌린다(2~6단계에서는 미리보기의 챕터를 표시한다).
export function boardShown() { markTimeline(openKey === 'out' ? null : openKey); }
export function renderBoard() {
  if (drag && drag.on) { pendingRender = true; return; }
  const host = $('#months'), has = S.items.length > 0;
  $('#drop').hidden = has;
  host.hidden = !has;
  for (const id of [...sel]) if (!byId(id)) sel.delete(id);
  if (menu && !menu.ids.every((id) => byId(id))) closeMenu(false);
  wipeIn(host); // 다시 그릴 때마다 썸네일 캔버스를 새로 만들므로, 전 것은 그 자리에서 비운다(12-30)
  if (!has) { host.textContent = ''; openKey = null; markTimeline(null); return; }
  const board = $('#board'), act = document.activeElement, prev = act && host.contains(act) ? focusInfo(act) : null, top = board.scrollTop;
  if (openKey != null && !listOf(openKey).length) openKey = null;
  host.textContent = '';
  host.classList.toggle('expanded', openKey != null);
  if (openKey != null) host.append(openView(openKey));
  else {
    if (byM()) for (const y of shownYears()) {
      if (byY()) host.append(yearHead(y));
      const grid = document.createElement('div');
      grid.className = 'mgrid';
      for (const key of yearKeys(y)) grid.append(monthCell(key, listOf(key)));
      host.append(grid);
    } else {
      // 월별 정리를 끄면 해마다 넓은 칸 하나
      const grid = document.createElement('div');
      grid.className = 'mgrid ygrid';
      for (const y of shownYears()) grid.append(monthCell(y, listOf(y)));
      host.append(grid);
    }
    const out = listOf('out');
    if (out.length) host.append(monthCell('out', out));
  }
  markTimeline(openKey === 'out' ? null : openKey);
  board.scrollTop = top;
  restoreFocus(prev);
}

// 해 머리(연도별·월별 정리를 모두 켰을 때): '2021학년도', 장수, 해 챕터 제목. 사진을 놓는 칸은 아니다(hitTest 가 지나친다).
function yearHead(y) {
  const list = S.items.filter((i) => syOf(i.gkey) === y), head = document.createElement('div'), name = document.createElement('p');
  head.className = 'yhead';
  head.dataset.key = String(y);
  name.className = 'mname big';
  name.innerHTML = `<b>${monthName(y)}</b><span class="mcount">${countText(list)}</span>`;
  head.append(name, titleInput(y, false));
  return head;
}

function monthCell(key, list) {
  const out = key === 'out', wide = out || isYearKey(key), lim = wide ? OUT_LIMIT : LIMIT, sec = document.createElement('section');
  sec.className = 'mcell' + (out ? ' out' : '') + (isYearKey(key) ? ' ycell' : '') + (list.length ? '' : ' empty');
  sec.dataset.key = String(key);
  if (!wide) sec.dataset.season = seasonOf(key % 100); // 계절 색과 그림(app.css)
  sec.setAttribute('aria-label', `${monthName(key)}, ${list.length}개`);
  const head = document.createElement('div'), name = document.createElement(list.length ? 'button' : 'span');
  head.className = 'mhead';
  name.className = 'mname';
  name.innerHTML = `<b>${shortName(key)}</b><span class="mcount">${countText(list)}</span>`;
  if (list.length) { name.type = 'button'; name.dataset.act = 'open'; name.setAttribute('aria-label', `${monthName(key)} ${list.length}개, 펼쳐서 순서 정하기`); }
  head.append(name);
  if (list.length > lim) {
    const more = document.createElement('button');
    more.type = 'button';
    more.className = 'mmore';
    more.dataset.act = 'open';
    more.textContent = '+' + (list.length - lim);
    more.setAttribute('aria-label', `${list.length - lim}개 더 보기`);
    head.append(more);
  }
  sec.append(head);
  if (out) {
    const p = document.createElement('p');
    p.className = 'mhint';
    p.textContent = `영상에 들어가지 않아요. ${unitName()} 칸으로 끌어 옮기면 들어가요.`;
    sec.append(p);
  } else if (list.length) { if (byM() || byY()) sec.append(titleInput(key, false)); } // 둘 다 끄면 챕터가 없어 제목 칸도 없다
  else {
    const p = document.createElement('p');
    p.className = 'mempty';
    p.textContent = '비어 있어요';
    sec.append(p);
  }
  if (list.length) sec.append(listbox(list.slice(0, lim), key, false));
  return sec;
}

function openView(key) {
  const list = listOf(key), sec = document.createElement('section'), head = document.createElement('div'), back = document.createElement('button'), name = document.createElement('p'), help = document.createElement('p');
  sec.className = 'mopen' + (key === 'out' ? ' out' : '');
  sec.dataset.key = String(key);
  sec.setAttribute('aria-label', `${monthName(key)} 펼쳐 보기`);
  head.className = 'mopen-head';
  back.type = 'button';
  back.className = 'btn ghost';
  back.dataset.act = 'close';
  back.innerHTML = `${icon('arrow-left', { size: 20 })}${allName()}`;
  name.className = 'mname big';
  name.innerHTML = `<b>${monthName(key)}</b><span class="mcount">${countText(list)}</span>`;
  head.append(back, name);
  if (key !== 'out' && (byM() || byY())) head.append(titleInput(key, true));
  help.className = 'mhint';
  const u = unitName(), mv = byM() ? '월 옮기기' : '옮기기', line = byY() ? '아래 타임라인에 놓거나, ' : byM() ? '아래 월 타임라인에 놓거나, ' : '';
  help.textContent = key === 'out' ? `영상에 들어가지 않아요. ${line}Enter를 눌러 ${mv}를 쓰면 영상에 들어가요.` : byM() || byY() ? `끌어서 순서를 바꿔요. 다른 ${u}로 옮기려면 ${line}사진에서 Enter를 눌러 ${mv}를 써요.` : '끌어서 순서를 바꿔요.';
  sec.append(head, listbox(list, key, true), help);
  return sec;
}

// 달 문구는 눌러서 고칠 수 있다는 것이 보이게 연필 아이콘과 점선 밑줄을 붙인다(12-11 사용자 요청). 아이콘은 꾸밈이라 읽지 않고,
// 아이콘을 눌러도 입력칸이 잡히게 label 로 감싼다.
function titleInput(key, big) {
  const wrap = document.createElement('label'), inp = document.createElement('input');
  wrap.className = 'mtitle-wrap' + (big ? ' big' : '');
  inp.type = 'text';
  inp.className = 'mtitle' + (big ? ' big' : '');
  inp.maxLength = 30;
  inp.value = chapSub(key);
  inp.placeholder = '챕터 제목';
  inp.setAttribute('aria-label', `${monthName(key)} 챕터 제목`);
  wrap.append(inp);
  wrap.insertAdjacentHTML('beforeend', icon('pencil', { size: big ? 20 : 16, cls: 'mtitle-ico' }));
  return wrap;
}

function listbox(items, key, big) {
  const box = document.createElement('div');
  box.className = 'mthumbs' + (big ? ' big' : '');
  box.setAttribute('role', 'listbox');
  box.setAttribute('aria-multiselectable', 'true');
  box.setAttribute('aria-label', `${monthName(key)} 사진`);
  box.setAttribute('aria-describedby', 'thumbHelp');
  items.forEach((it, i) => box.append(thumbEl(it, big, i === 0, key === 'out')));
  return box;
}

function thumbEl(it, big, first, out) {
  const d = document.createElement('div'), W = big ? 240 : 160, H = big ? 180 : 120, c = mk(W, H), src = asSrc(it.sample ? it.src : it.thumb);
  d.className = 'th' + (it.bad ? ' bad' : '') + (needsCheck(it) ? ' guessed' : '') + (it.type === 'video' ? ' vid' : '') + (sel.has(it.id) ? ' sel' : '');
  d.dataset.id = String(it.id);
  d.setAttribute('role', 'option');
  d.setAttribute('aria-selected', String(sel.has(it.id)));
  d.setAttribute('aria-label', describe(it));
  d.tabIndex = first ? 0 : -1;
  if (src) cover(c.getContext('2d', SOFT), src, 0, 0, W, H);
  d.append(c);
  if (!src) { const ph = document.createElement('span'); ph.className = 'th-ph'; ph.innerHTML = icon(it.type === 'video' ? 'video' : 'photo', { size: 24 }); d.append(ph); }
  // 영상은 사진과 한눈에 갈리게 골드 테두리(app.css .th.vid)와 가운데 큰 카메라를 붙인다(12-11 사용자 요청). 꾸밈이라 누르거나 끌면
  // 아래 칸이 받는다. 열 수 없는 영상은 가운데에 안내 글이 있어서, 그림이 없는 영상은 이미 가운데에 아이콘이 있어서 넣지 않는다.
  if (it.type === 'video' && src && !it.bad) { const mark = document.createElement('span'); mark.className = 'th-mark' + (it.clip ? ' cut' : ''); mark.innerHTML = icon('video', { size: big ? 32 : 20 }); d.append(mark); }
  const dt = document.createElement('span'), dd = it.date;
  dt.className = 'th-date';
  dt.textContent = `${out ? dd.getFullYear() + '.' : ''}${dd.getMonth() + 1}.${dd.getDate()}`;
  if (it.guessed) { const g = document.createElement('span'); g.className = 'th-guess'; g.textContent = ' 추정'; dt.append(g); }
  d.append(dt);
  if (it.type === 'video') {
    const ok = clipable(it), v = document.createElement(ok ? 'button' : 'span'), c = ok ? clipOf(it) : null;
    v.className = 'th-vid' + (it.clip ? ' cut' : '');
    if (ok) { v.type = 'button'; v.tabIndex = -1; v.dataset.act = 'clip'; v.title = `쓸 부분 고르기 (지금 ${rangeOf(c)})`; v.setAttribute('aria-hidden', 'true'); }
    v.innerHTML = `${icon('video', { size: 16 })}<span class="th-dur">${c ? rangeOf(c) : fmt(it.dur)}</span>`;
    d.append(v);
  }
  // 시간이나 모습을 따로 정한 것: 펼친 칸에는 오른쪽 아래에 글로 보인다(F1-23)
  if (big && ownText(it)) { const o = document.createElement('span'); o.className = 'th-own'; o.textContent = ownText(it); d.append(o); }
  // 문구나 중심, 시간, 모습을 정한 사진: 왼쪽 위 연필 표시(꾸밈)
  if (it.type === 'photo' && (it.caption || it.focus || ownText(it))) { const b = document.createElement('span'); b.className = 'th-cap'; b.title = it.caption || ownText(it) || '중심을 정한 사진'; b.innerHTML = icon('pencil', { size: 16 }); d.append(b); }
  if (it.bad) { const w = document.createElement('span'); w.className = 'th-warn'; w.textContent = '열 수 없는 형식'; d.append(w); }
  const ck = document.createElement('span');
  ck.className = 'th-check';
  ck.innerHTML = icon('check', { size: 16 });
  const x = document.createElement('button');
  x.type = 'button';
  x.className = 'th-x';
  x.tabIndex = -1;
  x.dataset.act = 'remove';
  x.title = '빼기';
  x.setAttribute('aria-hidden', 'true');
  x.innerHTML = icon('close', { size: 16 });
  d.append(ck, x);
  return d;
}

function paintSel() {
  for (const t of document.querySelectorAll('#months .th')) {
    const on = sel.has(+t.dataset.id);
    t.classList.toggle('sel', on);
    t.setAttribute('aria-selected', String(on));
  }
}
function clearSel() { sel.clear(); anchor = null; paintSel(); }
function setRoving(th) {
  const box = th.parentElement;
  if (!box) return;
  for (const t of box.children) if (t.classList.contains('th')) t.tabIndex = t === th ? 0 : -1;
}

/* ---------- 포커스 되살리기 ---------- */
function focusInfo(el) {
  const th = el.closest('.th');
  if (th) return { id: +th.dataset.id };
  if (el.matches('.mtitle')) return { key: keyFrom(el), title: true, a: el.selectionStart, b: el.selectionEnd };
  if (el.dataset.act) return { key: keyFrom(el), act: el.dataset.act };
  return null;
}
function restoreFocus(prev) {
  const want = focusAfter || prev;
  focusAfter = null;
  if (!want) return;
  const host = $('#months'), cell = want.key != null ? host.querySelector(`[data-key="${want.key}"]`) : null;
  let el = null;
  if (want.id != null) el = host.querySelector(`.th[data-id="${want.id}"]`);
  else if (want.title && cell) el = cell.querySelector('.mtitle');
  else if (want.act && cell) el = cell.querySelector(`[data-act="${want.act}"]`) || cell.querySelector('[data-act="open"]');
  if (!el && cell) el = cell.querySelector('[data-act="open"]');
  if (!el) return;
  if (el.classList.contains('th')) setRoving(el);
  el.focus({ preventScroll: false });
  if (want.title && el.setSelectionRange && want.a != null) el.setSelectionRange(want.a, want.b);
}
// 옮기거나 뺀 사진 대신 같은 칸의 이웃 사진에 포커스를 둔다(계속 정리할 수 있게).
function focusNeighbor(th, ids) {
  if (!th || !th.isConnected || !th.parentElement) return;
  const all = [...th.parentElement.querySelectorAll('.th')], i = all.indexOf(th), keep = (x) => !ids.includes(+x.dataset.id);
  const n = all.slice(i + 1).find(keep) || all.slice(0, i).reverse().find(keep);
  focusAfter = n ? { id: +n.dataset.id } : { key: keyFrom(th), act: 'open' };
}

/* ---------- 옮기기, 빼기, 되돌리기 ---------- */
function pushUndo(e) {
  undo.push(e);
  while (undo.length > UNDO_MAX) release(undo.shift());
}
function release(e) {
  if (!e || e.kind !== 'remove') return;
  for (const { it } of e.items) { try { if (it.thumb && it.thumb.close) it.thumb.close(); if (it.input && it.input.dispose) it.input.dispose(); } catch (er) { /* 이미 닫힘 */ } }
}
export function clearUndo() { while (undo.length) release(undo.pop()); clearSel(); openKey = null; }
// 칸이 바뀔 때(연도별·월별 정리를 켜고 끌 때): 고른 것과 펼친 칸을 푼다. 되돌리기 기록은 그대로 쓴다(달과 순서 값은 같은 뜻이다).
export function resetBoardView() { closeMenu(false); clearSel(); openKey = null; }

// ids 를 key 칸의 index 자리(옮기는 사진을 뺀 목록 기준)에 넣는다. 날짜(it.date)는 바꾸지 않는다.
// key 가 달 칸이면 그 달로, 해 칸이면(월별 정리를 끈 보드) 놓은 자리 앞 사진의 달로(없으면 뒤 사진의 달, 빈 해면 시작하는 달) 넣는다.
// 다만 해 칸에서 옮기는 사진의 달이 앞뒤 사진의 달 사이에 있으면 이미 그 자리이므로 아무것도 바꾸지 않고, 뒤 사진과 같은 달이면 그 달에 둔다
// (달이 바뀌면 찍은 날짜 글이 빠지므로, F3-11, 꼭 바꿔야 할 때만 바꾼다).
// 달 칸을 늘어놓은 보드에서 해를 받으면(여러 해의 타임라인에 놓기, 메뉴의 다른 해) 달은 그대로 두고 해만 바꾼다.
export function moveItems(ids, key, index = Infinity) {
  const items = ids.map(byId).filter(Boolean);
  if (!items.length || key === 'out') return false;
  if (isYearKey(key) && byM()) return moveToYear(items, key);
  const old = items.map((it) => ({ it, gkey: it.gkey, sk: it.sk, placed: it.placed })), was = listOf(key).map((i) => i.id).join();
  const all = listOf(key).filter((i) => !items.includes(i)), ai = clamp(index, 0, all.length), p0 = all[ai - 1], n0 = all[ai];
  const lo = p0 ? p0.gkey : -Infinity, hi = n0 ? n0.gkey : Infinity, stay = isYearKey(key) && items.every((it) => syOf(it.gkey) === key && it.gkey > lo && it.gkey < hi);
  const g = !isYearKey(key) ? key : n0 && items.every((it) => it.gkey === n0.gkey) ? n0.gkey : p0 ? p0.gkey : n0 ? n0.gkey : gkeyIn(key, S.opt.startM);
  const rest = S.items.filter((i) => i.gkey === g && !items.includes(i)).sort(byOrder);
  const prev = p0 && p0.gkey === g ? p0 : null, next = n0 && n0.gkey === g ? n0 : null, at = next ? rest.indexOf(next) : prev ? rest.indexOf(prev) + 1 : rest.length, n = items.length;
  if (stay) { /* 제 달이 앞뒤 달 사이: 그대로 */ } else if (prev && next && !(next.sk - prev.sk > 1e-3)) {
    // 같은 초에 찍은 사진(연사) 사이: 사이 값이 없으므로 그 달의 순서 값을 차례대로 다시 매긴다(되돌리기에 함께 적는다).
    for (const r of rest) old.push({ it: r, gkey: r.gkey, sk: r.sk, placed: r.placed });
    const base = rest[0].sk;
    [...rest.slice(0, at), ...items, ...rest.slice(at)].forEach((it, k) => { it.gkey = g; it.sk = base + k; });
  } else if (prev || next) {
    const a = prev ? prev.sk : next.sk - 1000 * (n + 1), b = next ? next.sk : prev.sk + 1000 * (n + 1);
    items.forEach((it, k) => { it.gkey = g; it.sk = a + ((b - a) * (k + 1)) / (n + 1); });
  } else for (const it of items) it.gkey = g;
  if (old.every((o) => o.gkey === o.it.gkey) && listOf(key).map((i) => i.id).join() === was) { for (const o of old) { o.it.gkey = o.gkey; o.it.sk = o.sk; } return false; }
  // 사용자가 달을 정해 준 사진은 '날짜 확인 필요'에서 뺀다(날짜 자체는 여전히 추정이라 날짜 글은 그리지 않는다).
  for (const it of items) if (it.guessed) it.placed = true;
  pushUndo({ kind: 'move', changes: old });
  emit('items');
  return true;
}

// 달은 그대로 두고 해만 y 학년도로 바꾼다(순서 값은 그대로).
function moveToYear(items, y) {
  const ch = items.filter((it) => it.gkey !== gkeyIn(y, it.gkey % 100));
  if (!ch.length) return false;
  pushUndo({ kind: 'move', changes: ch.map((it) => ({ it, gkey: it.gkey, sk: it.sk, placed: it.placed })) });
  for (const it of ch) { it.gkey = gkeyIn(y, it.gkey % 100); if (it.guessed) it.placed = true; }
  emit('items');
  return true;
}

export function removeItems(ids) {
  const rm = S.items.filter((i) => ids.includes(i.id));
  if (!rm.length) return 0;
  const word = thing(rm.map((i) => i.id));
  pushUndo({ kind: 'remove', items: rm.map((it) => ({ it, at: S.items.indexOf(it) })) });
  S.items = S.items.filter((i) => !ids.includes(i.id));
  for (const it of rm) { sel.delete(it.id); if (it.file) removed.add(savedKey(it.file)); emit('item-removed', it); }
  emit('items');
  toast(`${word} 뺐어요. Ctrl+Z로 되돌릴 수 있어요.`);
  return rm.length;
}

export function undoLast() {
  const e = undo.pop();
  if (!e) { toast('되돌릴 것이 없어요.'); return false; }
  if (e.kind === 'remove') for (const { it, at } of e.items.slice().sort((a, b) => a.at - b.at)) { S.items.splice(Math.min(at, S.items.length), 0, it); if (it.file) removed.delete(savedKey(it.file)); }
  else if (e.kind === 'own') for (const c of e.changes) { c.it.sec = c.sec; c.it.scene = c.scene; }
  else if (e.kind === 'clip') { e.it.clip = e.clip; e.it.scene = e.scene; if (e.thumb) e.it.thumb = e.thumb; }
  else if (e.kind === 'photo') { e.it.caption = e.caption; e.it.focus = e.focus; e.it.sec = e.sec; e.it.scene = e.scene; }
  else for (const c of e.changes) { c.it.gkey = c.gkey; c.it.sk = c.sk; c.it.placed = c.placed; }
  emit('items');
  toast('되돌렸어요.');
  return true;
}

/* ---------- 영상 쓸 부분 고르기 (F1-15) ---------- */
function clipFor(it, done) {
  if (!clipable(it)) return;
  const id = it.id;
  closeMenu(false);
  openClip(it, {
    onApply: (next, thumb, more) => applyClip(it, next, thumb, more),
    onClose: () => { if (done) { done(); return; } const el = document.querySelector(`#months .th[data-id="${id}"]`); if (el) { setRoving(el); el.focus({ preventScroll: true }); } },
  });
}
// next 가 undefined 면 쓸 부분은 그대로이고 모습(more.scene)만 바뀐 것이다
function applyClip(it, next, thumb, more = {}) {
  if (!S.items.includes(it)) return;
  pushUndo({ kind: 'clip', it, clip: it.clip || null, thumb: it.thumb, scene: it.scene });
  if ('scene' in more) it.scene = more.scene || undefined;
  if (next === undefined) { emit('items'); toast(ownSaid(more, '이 영상')); return; }
  it.clip = next;
  if (thumb) it.thumb = thumb;
  emit('items');
  const c = clipOf(it);
  toast(next ? `쓸 부분을 ${rangeOf(c)}(${lenText(c.end - c.start)})로 정했어요.` : `처음 ${lenText(c.end)}를 써요.`);
}

/* ---------- 사진 다듬기: 문구와 중심 (F1-17, photo.js) ---------- */
// 시간·모습을 바꾼 뒤의 알림
function ownSaid(v, who) {
  const a = [v.sec && `${secText(v.sec)} 동안`, v.scene && `「${sceneName(v.scene)}」 모습으로`].filter(Boolean).join(' ');
  return a ? `${who}만 ${a} 나와요.` : `${who}${who.endsWith('개') ? '는' : '은'} 전체 설정을 따라요.`;
}
const photoable = (it) => !!it && it.type === 'photo' && !it.bad;
function photoFor(it, done) {
  if (!photoable(it)) return;
  const id = it.id;
  closeMenu(false);
  openPhoto(it, {
    onApply: ({ caption, focus, same, ...more }) => {
      if (!S.items.includes(it)) return;
      pushUndo({ kind: 'photo', it, caption: it.caption, focus: it.focus, sec: it.sec, scene: it.scene });
      it.caption = caption || undefined;
      it.focus = focus || undefined;
      if ('sec' in more) it.sec = more.sec || undefined;
      if ('scene' in more) it.scene = more.scene || undefined;
      emit('items');
      if ('sec' in more || 'scene' in more) { toast(ownSaid(more, '이 사진')); return; }
      toast(caption ? `문구를 「${caption}」로 정했어요.` : focus ? '중심을 정했어요.' : '문구와 중심을 지웠어요.');
    },
    onClose: () => { if (done) { done(); return; } const el = document.querySelector(`#months .th[data-id="${id}"]`); if (el) { setRoving(el); el.focus({ preventScroll: true }); } },
  });
}
/* ---------- 여러 장의 시간·모습 (F1-23, own.js) ---------- */
function setOwn(list, v) {
  const ch = list.filter((it) => ('sec' in v && it.type === 'photo' && (it.sec || null) !== v.sec) || ('scene' in v && (it.scene || null) !== v.scene));
  if (!ch.length) return 0;
  pushUndo({ kind: 'own', changes: ch.map((it) => ({ it, sec: it.sec, scene: it.scene })) });
  for (const it of ch) { if ('sec' in v && it.type === 'photo') it.sec = v.sec || undefined; if ('scene' in v) it.scene = v.scene || undefined; }
  emit('items');
  return ch.length;
}
function ownFor(ids) {
  const list = ids.map(byId).filter((it) => it && !it.bad);
  closeMenu(false);
  if (!list.length) return;
  openOwn(list, {
    onApply: (v) => { const now = list.filter((it) => S.items.includes(it)); if (now.length) { setOwn(now, v); toast(ownSaid(v, `고른 ${now.length}개`)); } },
    onClose: () => { const el = document.querySelector(`#months .th[data-id="${ids[0]}"]`); if (el) { setRoving(el); el.focus({ preventScroll: true }); } },
  });
}
// 따로 정한 것을 모두 지워 전체 설정을 따르게 한다. what: 'sec'(4단계) 또는 'scene'(1·3단계). Ctrl+Z(2단계)로 되돌린다.
export function clearOwn(what) { return setOwn(S.items, { [what]: null }); }
export const ownItems = (what) => S.items.filter((it) => usable(it) && (what === 'sec' ? secOf(it) > 0 : !!sceneOf(it)));
// 미리보기에서 지금 나오는 사진·영상을 바로 고친다(재생 막대의 연필, main.js). done: 창이 닫힌 뒤
export function editItem(it, done) { if (photoable(it)) photoFor(it, done); else clipFor(it, done); }
// 사진 정리 창(F1-18, tidy.js): 고른 사진을 한 번에 뺀다(Ctrl+Z 한 번으로 되돌린다).
export function tidyBoard() { openTidy({ onApply: (ids) => removeItems(ids) }); }

/* ---------- 펼치기 ---------- */
export function openMonth(key) {
  if (!listOf(key).length) return;
  openKey = key;
  const first = listOf(key)[0];
  focusAfter = first ? { id: first.id } : null;
  renderBoard();
  $('#board').scrollTop = 0;
}
export function closeMonth() {
  if (openKey == null) return;
  const k = openKey;
  openKey = null;
  focusAfter = { key: k, act: 'open' };
  renderBoard();
}

// 월 타임라인을 누르면: 펼친 상태면 그 달을 펼치고, 아니면 보드의 그 칸으로 간다.
export function goMonth(key) {
  if (openKey != null) { if (listOf(key).length) { openMonth(key); return; } closeMonth(); }
  const c = $(`#months [data-key="${key}"]`);
  if (!c) return;
  c.scrollIntoView({ block: 'nearest', behavior: reducedMotion() ? 'auto' : 'smooth' });
  flash([c]);
}

// 패널의 '날짜 확인 필요' 같은 목록을 누르면 해당 사진을 강조한다.
export function highlight(pred) {
  const match = S.items.filter(pred).sort(byOrder);
  if (!match.length) return;
  const visible = () => [...document.querySelectorAll('#months .th')].filter((t) => match.some((i) => i.id === +t.dataset.id));
  let els = visible();
  if (!els.length) { openMonth(keyOf(match[0])); els = visible(); }
  if (!els.length) return;
  els[0].scrollIntoView({ block: 'nearest', behavior: reducedMotion() ? 'auto' : 'smooth' });
  flash(els);
}
function flash(els) { for (const el of els) { el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); } }

/* ---------- 월 옮기기 메뉴 (F1-8) ---------- */
function openMenu(th, at) {
  closeMenu(false);
  const id = +th.dataset.id, ids = sel.has(id) ? orderedSel() : [id];
  const cur = new Set(ids.map((x) => keyOf(byId(x)))), m = document.createElement('div'), title = document.createElement('p');
  const one = ids.length === 1 ? byId(ids[0]) : null;
  m.className = 'menu';
  m.setAttribute('role', 'menu');
  const mv = byM() ? '월 옮기기' : '옮기기', fit = ids.filter((x) => !byId(x).bad).length;
  m.setAttribute('aria-label', clipable(one) ? `쓸 부분 고르기와 ${mv}` : photoable(one) ? `문구·시간·모습 정하기와 ${mv}` : `${ids.length > 1 ? ids.length + '개 ' : ''}${mv}`);
  if (ids.length > 1 && fit) { // 여러 장이면 맨 위에 '시간·모습 한 번에 정하기'(F1-23)
    const b = document.createElement('button'), sep = document.createElement('div');
    b.type = 'button';
    b.className = 'menu-item menu-clip';
    b.setAttribute('role', 'menuitem');
    b.tabIndex = -1;
    b.dataset.act = 'own';
    b.innerHTML = `<span class="menu-ico">${icon('clock', { size: 16 })}시간·모습 한 번에 정하기</span>`;
    sep.className = 'menu-sep';
    sep.setAttribute('role', 'separator');
    m.append(b, sep);
  }
  if (photoable(one)) { // 사진 하나면 맨 위에 '문구·시간·모습 정하기'
    const b = document.createElement('button'), sep = document.createElement('div'), sub = document.createElement('span');
    b.type = 'button';
    b.className = 'menu-item menu-clip';
    b.setAttribute('role', 'menuitem');
    b.tabIndex = -1;
    b.dataset.act = 'photo';
    b.innerHTML = `<span class="menu-ico">${icon('pencil', { size: 16 })}문구·시간·모습 정하기</span>`;
    sub.className = 'menu-sub';
    sub.textContent = one.caption ? (one.caption.length > 8 ? one.caption.slice(0, 8) + '…' : one.caption) : '';
    b.append(sub);
    sep.className = 'menu-sep';
    sep.setAttribute('role', 'separator');
    m.append(b, sep);
  }
  if (clipable(one)) { // 영상 하나면 맨 위에 '쓸 부분 고르기'
    const b = document.createElement('button'), sep = document.createElement('div');
    b.type = 'button';
    b.className = 'menu-item menu-clip';
    b.setAttribute('role', 'menuitem');
    b.tabIndex = -1;
    b.dataset.act = 'clip';
    b.innerHTML = `<span class="menu-ico">${icon('film', { size: 16 })}쓸 부분 고르기</span><span class="menu-sub">${rangeOf(clipOf(one))}</span>`;
    sep.className = 'menu-sep';
    sep.setAttribute('role', 'separator');
    m.append(b, sep);
  }
  title.className = 'menu-title';
  title.setAttribute('aria-hidden', 'true');
  // 옮길 곳: 달 칸이면 그 사진이 놓인 해의 열두 달(여러 해를 늘어놓았으면 그 아래에 다른 해), 해 칸이면 해들
  const y0 = byY() ? syOf(byId(ids[0]).gkey) : S.year, years = shownYears();
  const targets = byM() ? [...yearKeys(y0), ...(byY() ? years.filter((y) => y !== y0) : [])] : years;
  title.textContent = (ids.length > 1 ? `${ids.length}개를 옮길 ${unitName()}` : `옮길 ${unitName()}`) + (byM() && byY() ? ` · ${yearName(y0)}` : '');
  m.append(title);
  let focusEl = null;
  for (const key of targets) {
    if (byM() && isYearKey(key)) { // 다른 해: 달은 그대로 두고 해만 바꾼다
      if (key === targets.find(isYearKey)) { const sep = document.createElement('div'); sep.className = 'menu-sep'; sep.setAttribute('role', 'separator'); m.append(sep); }
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'menu-item'; b.setAttribute('role', 'menuitem'); b.tabIndex = -1; b.dataset.key = String(key);
      b.innerHTML = `<span>${toName(key)}</span><span class="menu-sub">같은 달</span>`;
      m.append(b);
      continue;
    }
    const b = document.createElement('button'), here = cur.size === 1 && cur.has(key);
    b.type = 'button';
    b.className = 'menu-item';
    b.setAttribute('role', 'menuitem');
    b.tabIndex = -1;
    b.dataset.key = String(key);
    const confirm = here && ids.every((x) => needsCheck(byId(x)));
    b.innerHTML = `<span>${shortName(key)}</span><span class="menu-sub">${confirm ? `이 ${unitName()}가 맞아요`.replace('달가', '달이') : here ? `지금 ${unitName()}` : listOf(key).length + '개'}</span>`;
    if (confirm) { b.dataset.act = 'confirm'; focusEl = b; }
    else if (here) { b.setAttribute('aria-disabled', 'true'); focusEl = b; }
    m.append(b);
  }
  document.body.append(m);
  // 사진 옆(오른쪽, 자리가 없으면 왼쪽)에 사진 높이 가운데로 띄운다. 마우스 오른쪽 단추로 열면 누른 자리에 띄운다.
  const r = th.getBoundingClientRect(), mw = m.offsetWidth, mh = m.offsetHeight;
  let x, y;
  if (at) { x = at.x; y = at.y + mh > innerHeight - 8 ? at.y - mh : at.y; }
  else { x = r.right + 8 + mw <= innerWidth - 8 ? r.right + 8 : r.left - 8 - mw; y = r.top + r.height / 2 - mh / 2; }
  m.style.left = clamp(x, 8, Math.max(8, innerWidth - mw - 8)) + 'px';
  m.style.top = clamp(y, 8, Math.max(8, innerHeight - mh - 8)) + 'px';
  menu = { el: m, th, ids };
  m.addEventListener('keydown', menuKey);
  m.addEventListener('click', (e) => { const b = e.target.closest('.menu-item'); if (b) choose(b); });
  (focusEl || m.querySelector('.menu-item')).focus();
  setTimeout(() => document.addEventListener('pointerdown', outside, true));
}
function outside(e) { if (menu && !menu.el.contains(e.target)) closeMenu(false); }
function closeMenu(ret) {
  if (!menu) return;
  const { el, th } = menu;
  menu = null;
  el.remove();
  document.removeEventListener('pointerdown', outside, true);
  if (ret && th && th.isConnected) th.focus();
}
function menuKey(e) {
  const items = [...menu.el.querySelectorAll('.menu-item')], i = items.indexOf(document.activeElement);
  const go = (j) => { e.preventDefault(); items[(j + items.length) % items.length].focus(); };
  if (e.key === 'ArrowDown') go(i + 1);
  else if (e.key === 'ArrowUp') go(i - 1);
  else if (e.key === 'Home') go(0);
  else if (e.key === 'End') go(items.length - 1);
  else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); choose(document.activeElement); }
  else if (e.key === 'Escape' || e.key === 'Tab') { e.preventDefault(); e.stopPropagation(); closeMenu(true); }
}
function choose(b) {
  if (!b || !menu || b.getAttribute('aria-disabled') === 'true') return;
  if (b.dataset.act === 'clip') { clipFor(byId(menu.ids[0])); return; }
  if (b.dataset.act === 'own') { ownFor(menu.ids); return; }
  if (b.dataset.act === 'photo') { photoFor(byId(menu.ids[0])); return; }
  if (b.dataset.act === 'confirm') { const its = menu.ids.map(byId).filter(Boolean); closeMenu(true); pushUndo({ kind: 'move', changes: its.map((it) => ({ it, gkey: it.gkey, sk: it.sk, placed: it.placed })) }); for (const it of its) it.placed = true; emit('items'); toast(`이 ${unitName()}로 정했어요.`); return; }
  const key = +b.dataset.key, { th, ids } = menu, word = thing(ids);
  focusNeighbor(th, ids);
  closeMenu(false);
  if (moveItems(ids, key)) toast(`${word} ${toName(key)} 옮겼어요.`);
}

/* ---------- 끌어서 옮기기 (F1-6, F1-7) ---------- */
function onDown(e) {
  if (e.button !== 0 || e.target.closest('[data-act="remove"], [data-act="clip"], .mtitle-wrap')) return;
  const th = e.target.closest('.th');
  if (!th) return;
  closeMenu(false);
  if (drag) endDrag();
  drag = { th, id: +th.dataset.id, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, pid: e.pointerId, touch: e.pointerType === 'touch', on: false };
  if (drag.touch) drag.timer = setTimeout(() => { if (drag && !drag.on) startDrag(); }, 350);
  addEventListener('pointermove', onMove, true);
  addEventListener('pointerup', onUp, true);
  addEventListener('pointercancel', onCancel, true);
}
function onMove(e) {
  if (!drag || e.pointerId !== drag.pid) return;
  drag.x = e.clientX;
  drag.y = e.clientY;
  if (!drag.on) {
    const far = Math.hypot(drag.x - drag.x0, drag.y - drag.y0) > (drag.touch ? 10 : 5);
    if (!far) return;
    if (drag.touch) { endDrag(); return; } // 길게 누르기 전에 움직이면 스크롤로 본다
    startDrag();
  }
  e.preventDefault();
  track();
}
function startDrag() {
  const d = drag;
  d.on = true;
  if (!sel.has(d.id)) { sel.clear(); sel.add(d.id); anchor = d.id; paintSel(); }
  d.ids = orderedSel();
  try { d.th.setPointerCapture(d.pid); } catch (er) { /* 이미 끝남 */ }
  const g = document.createElement('div'), c = mk(120, 90), it = byId(d.id), src = it && asSrc(it.sample ? it.src : it.thumb);
  g.className = 'drag-ghost' + (d.ids.length > 1 ? ' stack' : '');
  if (src) cover(c.getContext('2d', SOFT), src, 0, 0, 120, 90);
  g.append(c);
  if (d.ids.length > 1) { const n = document.createElement('span'); n.className = 'drag-count'; n.textContent = String(d.ids.length); g.append(n); }
  const line = document.createElement('div');
  line.className = 'ins-line';
  line.hidden = true;
  document.body.append(g, line);
  d.ghost = g;
  d.line = line;
  document.body.classList.add('is-dragging');
  for (const t of document.querySelectorAll('#months .th')) if (d.ids.includes(+t.dataset.id)) t.classList.add('lifting');
  d.scrollT = setInterval(autoScroll, 16);
  addEventListener('keydown', dragKey, true);
  track();
}
function track() {
  const d = drag;
  d.ghost.style.transform = `translate(${d.x + 14}px, ${d.y + 12}px) rotate(-3deg)`;
  const t = hitTest(d.x, d.y);
  for (const el of document.querySelectorAll('.drop-on')) el.classList.remove('drop-on');
  d.line.hidden = true;
  d.target = t;
  if (!t) return;
  if (t.tl) { t.tl.classList.add('drop-on'); return; }
  if (t.box) t.box.classList.add('drop-on');
  const ref = t.th || (t.end && t.last);
  if (ref) {
    const r = ref.getBoundingClientRect(), after = t.th ? t.after : true;
    d.line.style.left = (after ? r.right + 3 : r.left - 3) + 'px';
    d.line.style.top = r.top + 'px';
    d.line.style.height = r.height + 'px';
    d.line.hidden = false;
  }
}
function hitTest(x, y) {
  const el = document.elementFromPoint(x, y);
  if (!el) return null;
  const tl = el.closest('#timeline .tl-cell');
  if (tl) return { key: +tl.dataset.key, index: Infinity, tl };
  const box = el.closest('#months [data-key]');
  if (!box || box.classList.contains('yhead')) return null; // 해 머리는 놓는 칸이 아니다
  const key = keyFrom(box);
  if (key === 'out') return null; // '학년도 밖'으로는 옮기지 않는다
  const th = el.closest('.th'), lb = el.closest('.mthumbs');
  if (th) {
    const tid = +th.dataset.id, r = th.getBoundingClientRect();
    if (drag.ids.includes(tid)) return { key, self: true, box };
    return { key, ref: tid, after: x > r.left + r.width / 2, th, box };
  }
  const ths = [...box.querySelectorAll('.th')].filter((t) => !drag.ids.includes(+t.dataset.id));
  if (lb && ths.length) { // 사진 사이 빈틈: 가장 가까운 사진 옆
    let best = null, bd = Infinity;
    for (const t of ths) { const r = t.getBoundingClientRect(), dd = Math.hypot(x - clamp(x, r.left, r.right), y - clamp(y, r.top, r.bottom)); if (dd < bd) { bd = dd; best = t; } }
    const r = best.getBoundingClientRect();
    return { key, ref: +best.dataset.id, after: x > r.left + r.width / 2, th: best, box };
  }
  return { key, index: Infinity, end: true, last: ths[ths.length - 1] || null, box };
}
function indexFor(t, ids) {
  if (t.ref == null) return Infinity;
  const rest = listOf(t.key).filter((i) => !ids.includes(i.id)), k = rest.findIndex((i) => i.id === t.ref);
  return k < 0 ? Infinity : k + (t.after ? 1 : 0);
}
function autoScroll() {
  if (!drag || !drag.on) return;
  const b = $('#board'), y = drag.y, E = 48;
  if (b.scrollHeight > b.clientHeight + 1) {
    const r = b.getBoundingClientRect();
    let v = 0;
    if (y < r.top + E && y > r.top - 24) v = -Math.ceil((r.top + E - y) / 4);
    else if (y > r.bottom - E && y <= r.bottom) v = Math.ceil((y - (r.bottom - E)) / 4);
    if (v) { b.scrollTop += v; track(); }
  } else {
    let v = 0;
    if (y < E) v = -Math.ceil((E - y) / 4);
    else if (y > innerHeight - E) v = Math.ceil((y - (innerHeight - E)) / 4);
    if (v) { scrollBy(0, v); track(); }
  }
}
function dragKey(e) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); endDrag(); } }
function onUp(e) {
  if (!drag || e.pointerId !== drag.pid) return;
  const d = drag, t = d.on ? d.target : null;
  if (d.on) { suppressClick = true; setTimeout(() => { suppressClick = false; }, 0); }
  endDrag();
  if (!t || t.self || t.key == null) return;
  const from = new Set(d.ids.map((id) => keyOf(byId(id)))), same = from.size === 1 && from.has(t.key);
  if (moveItems(d.ids, t.key, indexFor(t, d.ids))) toast(same ? '순서를 바꿨어요.' : `${thing(d.ids)} ${toName(t.key)} 옮겼어요.`);
}
function onCancel(e) { if (drag && e.pointerId === drag.pid) endDrag(); }
function endDrag() {
  const d = drag;
  if (!d) return;
  drag = null;
  clearTimeout(d.timer);
  clearInterval(d.scrollT);
  removeEventListener('pointermove', onMove, true);
  removeEventListener('pointerup', onUp, true);
  removeEventListener('pointercancel', onCancel, true);
  removeEventListener('keydown', dragKey, true);
  if (d.ghost) d.ghost.remove();
  if (d.line) d.line.remove();
  try { if (d.th.hasPointerCapture && d.th.hasPointerCapture(d.pid)) d.th.releasePointerCapture(d.pid); } catch (er) { /* 이미 끝남 */ }
  document.body.classList.remove('is-dragging');
  for (const el of document.querySelectorAll('.lifting, .drop-on')) el.classList.remove('lifting', 'drop-on');
  if (pendingRender) { pendingRender = false; renderBoard(); }
}

/* ---------- 고르기, 키보드 ---------- */
function clickSelect(id, e) {
  if (e.shiftKey && anchor != null) {
    const a = byId(anchor), b = byId(id);
    if (a && b && keyOf(a) === keyOf(b)) {
      const list = listOf(keyOf(b)), i = list.indexOf(a), j = list.indexOf(b);
      if (!(e.ctrlKey || e.metaKey)) sel.clear();
      for (const it of list.slice(Math.min(i, j), Math.max(i, j) + 1)) sel.add(it.id);
      paintSel();
      return;
    }
  }
  if (e.ctrlKey || e.metaKey) { if (sel.has(id)) sel.delete(id); else sel.add(id); anchor = id; paintSel(); return; }
  sel.clear();
  sel.add(id);
  anchor = id;
  paintSel();
}
function onClick(e) {
  if (suppressClick) { suppressClick = false; return; }
  const act = e.target.closest('[data-act]'), th = e.target.closest('.th');
  if (act && act.dataset.act === 'clip' && th) { e.stopPropagation(); clipFor(byId(th.dataset.id)); return; }
  if (act && act.dataset.act === 'remove' && th) {
    e.stopPropagation();
    const id = +th.dataset.id;
    focusNeighbor(th, [id]);
    removeItems([id]);
    return;
  }
  if (th) { clickSelect(+th.dataset.id, e); return; }
  if (act) { if (act.dataset.act === 'open') openMonth(keyFrom(act)); else if (act.dataset.act === 'close') closeMonth(); return; }
  if (e.target.closest('input, button')) return;
  const cell = e.target.closest('.mcell');
  if (cell && !cell.classList.contains('empty')) openMonth(keyFrom(cell));
}
function onKey(e) {
  const th = e.target.closest && e.target.closest('.th');
  if (!th || e.target !== th) {
    if (e.key === 'Escape' && openKey != null && !isTyping(e.target)) { e.preventDefault(); closeMonth(); }
    return;
  }
  const id = +th.dataset.id;
  if (e.key === 'Enter') {
    e.preventDefault();
    if (!sel.has(id)) { sel.clear(); sel.add(id); anchor = id; paintSel(); }
    openMenu(th);
  } else if (e.key === 'Delete') {
    e.preventDefault();
    const ids = sel.has(id) && sel.size > 1 ? orderedSel() : [id];
    focusNeighbor(th, ids);
    removeItems(ids);
  } else if (e.key === ' ') {
    e.preventDefault();
    if (sel.has(id)) sel.delete(id); else sel.add(id);
    anchor = id;
    paintSel();
  } else if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(e.key)) {
    e.preventDefault();
    const all = [...th.parentElement.children].filter((x) => x.classList.contains('th')), i = all.indexOf(th);
    const cols = Math.max(1, all.filter((x) => x.offsetTop === all[0].offsetTop).length);
    const j = clamp({ ArrowLeft: i - 1, ArrowRight: i + 1, ArrowUp: i - cols, ArrowDown: i + cols, Home: 0, End: all.length - 1 }[e.key], 0, all.length - 1);
    if (j !== i) { setRoving(all[j]); all[j].focus(); }
  } else if (e.key === 'Escape') {
    e.preventDefault();
    if (sel.size) clearSel(); else if (openKey != null) closeMonth();
  }
}

export function bindBoard() {
  const host = $('#months');
  host.addEventListener('click', onClick);
  host.addEventListener('keydown', onKey);
  host.addEventListener('pointerdown', onDown);
  host.addEventListener('focusin', (e) => { const th = e.target.closest('.th'); if (th) setRoving(th); });
  host.addEventListener('dblclick', (e) => {
    const th = e.target.closest('.th');
    if (th && !e.target.closest('[data-act]')) { const it = byId(th.dataset.id); if (it && it.type === 'video') clipFor(it); else photoFor(it); }
  });
  host.addEventListener('input', (e) => {
    if (!e.target.matches('.mtitle')) return;
    S.chapters[keyFrom(e.target)] = e.target.value;
    emit('chapters');
  });
  host.addEventListener('contextmenu', (e) => {
    const th = e.target.closest('.th');
    if (!th) return;
    e.preventDefault();
    const id = +th.dataset.id;
    if (!sel.has(id)) { sel.clear(); sel.add(id); anchor = id; paintSel(); }
    setRoving(th);
    th.focus();
    openMenu(th, { x: e.clientX, y: e.clientY });
  });
  $('#board').addEventListener('click', (e) => { if (!e.target.closest('.th, .mcell, .mopen, .yhead')) clearSel(); });
  $('#board').addEventListener('scroll', () => closeMenu(false), { passive: true });
  addEventListener('resize', () => closeMenu(false));
  // 길게 눌러 끄는 동안 화면이 스크롤되지 않게 한다(터치).
  document.addEventListener('touchmove', (e) => { if (drag && drag.on && e.cancelable) e.preventDefault(); }, { passive: false });
  document.addEventListener('keydown', (e) => {
    if (UI.step !== STEP.photos || clipIsOpen() || isTyping(e.target) || e.altKey || e.shiftKey || !(e.ctrlKey || e.metaKey)) return;
    if (e.key === 'z' || e.key === 'Z' || e.code === 'KeyZ') { e.preventDefault(); undoLast(); }
  });
}

export const boardInfo = () => ({ sel: orderedSel(), openKey, undo: undo.length, dragging: !!(drag && drag.on), menu: !!menu });
