// 5단계 오프닝·엔딩 (PRD 4.5): 영상 제목, 부제, 마무리 인사, 보내는 사람, 이름 위 제목, 명렬표 붙여넣기와 이름 칩. 그 아래에 사진 자막 목록(captions.js, F5-6).
// - 입력칸에 포커스하면 무대가 그 장면(오프닝 또는 엔딩)으로 가서 입력을 바로 보여 준다(F5-4).
// - 이름은 저장하지 않는다(F5-5). S.names 는 화면에만 있고 localStorage 에는 S.opt 만 저장된다.
// - 이름 뽑기는 엔진의 parseNames(시안 그대로)를 쓴다. 다만 명렬표 머리글 가운데 시안이 거르지 않는
//   '성별', '학번', '생년월일', '비고' 같은 낱말과, 띄어 쓴 성별('강하린 여')은 여기서 한 번 더 거른다(F5-2).
import { $, toast } from '../util.js';
import { S, on } from '../state.js';
import { parseNames } from '../engine/plan.js';
import { changed, replanSoon, seekScene, showGuests, stageState } from './stage.js';
import { icon } from './icons.js';
import { captionBox, bindCaptions } from './captions.js';

const HEADS = new Set(['성별', '학번', '생년월일', '비고', '출석번호', '학년', '반', '이름(한글)', '학생명', '학생 이름', '연번', '순번']);
// 시안 parseNames 는 앞의 숫자와 '번'을 먼저 떼고 거르므로 머리글 '번호'가 '호'로 남는다. 머리글 칸은 미리 뺀다.
const HEAD_CELLS = new Set([...HEADS, '번호', '이름', '성명']);
const dropHeads = (txt) => String(txt || '').split(/\r?\n/).map((l) => l.split(/[\t,;]+/).filter((c) => !HEAD_CELLS.has(c.trim())).join('\t')).join('\n');
export const cleanNames = (txt) => parseNames(dropHeads(txt)).map((n) => n.replace(/\s+(남|여|남자|여자)$/, '')).filter((n) => n && !HEADS.has(n));
const MAX = 80;
// 80명을 넘게 붙여 넣었는지 알려면 자르기 전 목록이 필요하다. 줄마다 뽑아 합치면 parseNames 와 같은 순서가 된다.
const namesOf = (txt) => { const out = [], seen = new Set(); for (const line of String(txt || '').split(/\r?\n/)) for (const n of cleanNames(line)) if (!seen.has(n)) { seen.add(n); out.push(n); } return out; };

const FIELDS = [
  ['title', '영상 제목', 40, 'intro'],
  ['sub', '부제', 40, 'intro'],
  ['msg', '마무리 인사', 40, 'msg'],
  ['from', '보내는 사람', 30, 'msg'],
  // 12-15 사용자 요청: '함께한 우리 반'이 박혀 있어 학급용으로밖에 쓸 수 없었다
  ['cast', '이름 위 제목', 30, 'names', '예: 함께한 선생님들', '이름을 넣으면 그 위에 나와요. 비우면 이름만 나와요.'],
];
let focusScene = null; // 지금 포커스한 입력칸이 보여 주는 장면
// 칸에 들어가거나(이미 들어가 있어도) 다시 누르면 그 글이 나오는 장면으로 간다. 이름이 아직 없으면 예시 이름으로 이름 화면을 보여 준다.
function follow(el, scene) {
  const go = () => { focusScene = scene; showGuests(scene === 'names'); seekScene(scene); };
  el.addEventListener('focusin', go);
  el.addEventListener('click', go);
  el.addEventListener('focusout', () => { focusScene = null; showGuests(false); });
}

function field([k, label, max, scene, sample, hint]) {
  const f = document.createElement('div'), l = document.createElement('label'), inp = document.createElement('input');
  f.className = 'field';
  l.className = 'field-label';
  l.htmlFor = 'o-' + k;
  l.textContent = label;
  inp.type = 'text';
  inp.id = 'o-' + k;
  inp.maxLength = max;
  inp.autocomplete = 'off';
  inp.value = S.opt[k];
  if (sample) inp.placeholder = sample;
  inp.addEventListener('input', () => { S.opt[k] = inp.value; changed(); });
  follow(inp, scene);
  f.append(l, inp);
  if (hint) {
    const p = document.createElement('p');
    p.className = 'hint small';
    p.id = 'h-' + k;
    p.textContent = hint;
    inp.setAttribute('aria-describedby', p.id);
    f.append(p);
  }
  return f;
}

export function renderTexts() {
  const host = $('#textBox');
  host.innerHTML = `
    <div class="text-fields" id="tFields"></div>
    <div class="field names">
      <div class="names-top"><label class="field-label" for="o-names">함께한 사람들 이름</label><span class="names-count" id="nCount" aria-live="polite">0명</span></div>
      <textarea id="o-names" rows="3" autocomplete="off" spellcheck="false" placeholder="명렬표를 그대로 붙여 넣어도 돼요. 번호와 성별은 빼고 이름만 남겨요."></textarea>
      <div class="chips" id="nChips" role="list" aria-label="엔딩 크레딧 이름"></div>
      <p class="hint small with-ico">${icon('lock', { size: 16 })}<span>이름은 저장하지 않고 이 화면에서만 써요</span></p>
    </div>`;
  $('#tFields').append(...FIELDS.map(field));
  host.append(captionBox());
  const ta = $('#o-names');
  ta.value = namesOf(S.names).join('\n');
  // 붙여 넣으면 바로 이름만 남긴다(F5-2). 손으로 쓰는 중에는 칩만 바꾸고, 칸을 떠날 때 한 줄에 한 명으로 정리한다.
  ta.addEventListener('paste', (e) => {
    const txt = e.clipboardData && e.clipboardData.getData('text');
    if (txt == null) return;
    e.preventDefault();
    const before = ta.value.slice(0, ta.selectionStart), after = ta.value.slice(ta.selectionEnd);
    setNames(namesOf(before + '\n' + txt + '\n' + after), true);
  });
  ta.addEventListener('input', () => setNames(namesOf(ta.value), false));
  ta.addEventListener('change', () => setNames(namesOf(ta.value), true));
  follow(ta, 'names');
  follow($('#nChips'), 'names');
  renderChips();
}

// 이름 목록을 바꾼다. tidy 면 입력칸도 한 줄에 한 명으로 고쳐 쓴다.
function setNames(list, tidy) {
  const over = list.length > MAX;
  list = list.slice(0, MAX);
  S.names = list.join('\n');
  if (tidy) $('#o-names').value = S.names;
  renderChips();
  replanSoon();
  if (tidy && over) toast(`이름은 ${MAX}명까지 넣을 수 있어요. ${MAX + 1}번째부터는 뺐어요.`);
}

function renderChips() {
  const host = $('#nChips'), list = namesOf(S.names);
  $('#nCount').textContent = `${list.length}명`;
  host.textContent = '';
  list.forEach((n, i) => {
    const c = document.createElement('span'), name = document.createElement('button'), x = document.createElement('button');
    c.className = 'chip';
    c.setAttribute('role', 'listitem');
    name.type = 'button';
    name.className = 'chip-name';
    name.textContent = n;
    name.setAttribute('aria-label', `${n} 고치기`);
    name.addEventListener('click', () => editChip(c, i));
    x.type = 'button';
    x.className = 'chip-x';
    x.setAttribute('aria-label', `${n} 빼기`);
    x.innerHTML = icon('close', { size: 16 });
    x.addEventListener('click', () => {
      const l = namesOf(S.names);
      l.splice(i, 1);
      setNames(l, true);
      const next = $('#nChips').children[Math.min(i, l.length - 1)];
      (next ? next.querySelector('.chip-x') : $('#o-names')).focus();
    });
    c.append(name, x);
    host.append(c);
  });
}

// 칩 고치기: 그 자리에 입력칸을 열고 Enter나 칸을 떠나면 반영, Esc면 그대로 둔다. 비우면 뺀다.
function editChip(chip, i) {
  const l = namesOf(S.names), inp = document.createElement('input');
  inp.type = 'text';
  inp.className = 'chip-edit';
  inp.value = l[i];
  inp.maxLength = 20;
  inp.setAttribute('aria-label', `${l[i]} 이름 고치기`);
  let done = false;
  const finish = (save) => {
    if (done) return;
    done = true;
    const v = inp.value.trim();
    if (save) { if (v) l[i] = v; else l.splice(i, 1); setNames(namesOf(l.join('\n')), true); } else renderChips();
    const c = $('#nChips').children[Math.min(i, $('#nChips').children.length - 1)];
    if (c) c.querySelector('.chip-name').focus();
  };
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); finish(true); } else if (e.key === 'Escape') { e.preventDefault(); finish(false); } });
  inp.addEventListener('blur', () => finish(true));
  chip.replaceWith(inp);
  inp.focus();
  inp.select();
}

export function bindTexts() {
  renderTexts();
  bindCaptions();
  // 글을 바꾸면 계획이 다시 만들어진다. 엔딩 길이가 바뀌므로 포커스한 칸의 장면으로 다시 맞춘다.
  on('plan', () => { if (focusScene && !stageState().playing && $('#textBox').contains(document.activeElement)) seekScene(focusScene); });
}
