// 5단계 사진 자막 목록 (PRD F5-6, 12-12 사용자 요청 "자막을 넣는 칸을 쉽고 간편하게").
// 영상에 나오는 차례대로 작은 사진과 입력칸을 한 줄씩 늘어놓는다. 달이 바뀌는 자리에는 달 이름을 둔다.
// - 쓰는 글은 사진 다듬기(F1-17, photo.js)의 한 줄 문구와 같은 것이다(it.caption, 24자까지). 영상에 그리는 일은 엔진이 이미 한다(engine/draw.js caption).
// - 칸에 포커스하면 무대가 멈추고 그 사진 장면(자막이 다 나온 때)으로 가서, 쓰는 대로 바로 보여 준다.
// - Enter 는 다음 사진, 위·아래 화살표는 앞·뒤 사진으로 간다.
// - 영상 클립에는 자막을 넣지 않는다(F1-17 과 같다). 파일은 바꾸지 않고, 작업 파일(project.js)에는 문구가 함께 담긴다.
import { $, SOFT } from '../util.js';
import { S, on, emit } from '../state.js';
import { cover, asSrc } from '../engine/draw.js';
import { CAP_MAX } from './photo.js';
import { stageState, seekTo, setPlaying, requestRedraw } from './stage.js';

const tidy = (v) => String(v || '').replace(/\s+/g, ' ').trim().slice(0, CAP_MAX);
let shownIds = null; // 지금 목록에 늘어놓은 사진 차례(다시 그릴지 가린다)
const rows = new Map(); // 사진 id → { it, inp, before }

// 영상에 나오는 사진(예시 계획의 사진은 뺀다)을 나오는 차례대로
function photosOf(P) {
  const seen = new Set(), out = [];
  for (const s of P ? P.segs : []) if (s.kind === 'photo' && s.item && !seen.has(s.item.id) && S.items.includes(s.item)) { seen.add(s.item.id); out.push(s.item); }
  return out;
}
const segOf = (it) => { const P = stageState().plan; return P ? P.segs.find((s) => s.kind === 'photo' && s.item === it) : null; };

export function captionBox() {
  const box = document.createElement('div');
  box.className = 'field caps';
  box.id = 'capBox';
  box.innerHTML = `
    <div class="names-top"><span class="field-label" id="capLabel">사진 자막</span><span class="names-count" id="capCount" aria-live="polite"></span></div>
    <p class="hint small" id="capHint">사진이 나오는 동안 화면 아래에 나와요(${CAP_MAX}자까지). Enter를 누르면 다음 사진으로 가요.</p>
    <ul class="cap-list" id="capList" aria-labelledby="capLabel"></ul>
    <p class="hint small" id="capEmpty" hidden>사진을 넣으면 여기에 자막 칸이 생겨요.</p>`;
  shownIds = null;
  rows.clear();
  return box;
}

function count() {
  const n = [...rows.values()].filter((r) => r.it.caption).length;
  $('#capCount').textContent = `${n} / ${rows.size}장`;
}

function thumb(it) {
  const c = document.createElement('canvas'), src = asSrc(it.sample ? it.src : it.thumb);
  c.className = 'cap-pic';
  c.width = 112; c.height = 84;
  c.setAttribute('aria-hidden', 'true');
  if (src) { try { cover(c.getContext('2d', SOFT), src, 0, 0, 112, 84); } catch (e) { /* 썸네일이 닫힘 */ } }
  return c;
}

function row(it, n) {
  const li = document.createElement('li'), inp = document.createElement('input'), d = it.date;
  li.className = 'cap-row';
  li.dataset.id = it.id;
  inp.type = 'text';
  inp.maxLength = CAP_MAX;
  inp.autocomplete = 'off';
  inp.enterKeyHint = 'next';
  inp.value = it.caption || '';
  inp.setAttribute('aria-label', `${n}번째 사진 자막${d && !it.guessed ? `, ${d.getMonth() + 1}월 ${d.getDate()}일` : ''}`);
  inp.setAttribute('aria-describedby', 'capHint');
  if (n === 1) inp.placeholder = '예: 체육대회 계주 1등!';
  const r = { it, inp, before: it.caption || '' };
  inp.addEventListener('focus', () => {
    r.before = it.caption || '';
    const s = segOf(it), P = stageState().plan;
    if (!s) return;
    if (stageState().playing) setPlaying(false);
    seekTo(s.start + Math.min(s.dur * 0.6, P.Tr + 0.4)); // 전환이 끝나고 자막이 다 나온 때
  });
  inp.addEventListener('input', () => { it.caption = tidy(inp.value) || undefined; count(); requestRedraw(); });
  // 칸을 떠나면 글을 다듬어 보이고, 바뀌었으면 알린다(월별 보드의 연필 표시, 만든 영상이 옛것이 됐다는 표시)
  inp.addEventListener('blur', () => {
    inp.value = it.caption || '';
    if ((it.caption || '') !== r.before) { r.before = it.caption || ''; emit('items'); }
  });
  inp.addEventListener('keydown', (e) => {
    if (e.isComposing || e.keyCode === 229) return;
    const step = e.key === 'Enter' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    e.stopPropagation();
    const list = [...$('#capList').querySelectorAll('input')], next = list[list.indexOf(inp) + step];
    if (next) { next.focus(); next.select(); } else if (e.key === 'Enter') inp.blur();
  });
  li.append(thumb(it), inp);
  rows.set(it.id, r);
  return li;
}

// 계획이 바뀔 때마다 부른다. 사진 차례가 그대로면 글만 맞추고, 달라졌으면 다시 늘어놓는다. 5단계가 보일 때만 그린다.
function sync(P) {
  const host = $('#capList');
  if (!host || host.closest('.step-body').hidden) return;
  const list = photosOf(P), ids = list.map((it) => it.id).join(',');
  if (ids !== shownIds) {
    const had = document.activeElement && document.activeElement.closest ? document.activeElement.closest('.cap-row') : null, hadId = had ? +had.dataset.id : null;
    shownIds = ids;
    rows.clear();
    host.textContent = '';
    let month = null;
    list.forEach((it, i) => {
      if (it.gkey !== month) { month = it.gkey; const h = document.createElement('li'); h.className = 'cap-month'; h.textContent = `${S.opt.byYear ? Math.floor(month / 100) + '년 ' : ''}${month % 100}월`; host.append(h); }
      host.append(row(it, i + 1));
    });
    $('#capEmpty').hidden = list.length > 0;
    $('#capHint').hidden = !list.length;
    if (hadId != null && rows.has(hadId)) rows.get(hadId).inp.focus({ preventScroll: true });
  } else {
    for (const r of rows.values()) if (document.activeElement !== r.inp && r.inp.value !== (r.it.caption || '')) r.inp.value = r.it.caption || '';
  }
  count();
}

export function bindCaptions() {
  on('plan', sync);
}
