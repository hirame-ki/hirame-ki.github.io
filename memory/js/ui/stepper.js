// 상단 리본 스테퍼와 단계 이동 규칙 (PRD 3장)
// - 지나온 단계와 지금 단계만 누를 수 있다. 아직 안 간 단계는 흐리게 두고, 마우스를 올리면 안내를 띄운다.
// - 단계 아래에 고른 값을 작게 요약한다.
// - 좁은 화면(900px 미만)에서는 '3/6 꾸미기'처럼 줄인다.
import { icon } from './icons.js';

export const STEPS = [
  { name: '사진 넣기', desc: '1년 동안 찍은 사진과 영상을 넣으면 찍은 날짜를 읽어 달별로 나눠 드려요.' },
  { name: '테마', desc: '영상의 분위기를 골라요. 카드에 마우스를 가까이 대면 움직이는 미리보기가 나와요.' },
  { name: '꾸미기', desc: '고른 프레임·특수효과·색감은 영상 전체에 들어가고, 전환 효과는 고른 것 중에서 장면마다 무작위로 바뀌어요.' },
  { name: '음악·시간', desc: '기본 음악을 고르거나 내 음악을 넣고, 사진 한 장이 나오는 시간을 정해요.' },
  { name: '오프닝·엔딩', desc: '영상 제목과 마무리 인사, 함께한 친구들 이름을 적어요.' },
  { name: '만들기', desc: '해상도와 화질을 고르고 MP4 영상을 만들어요.' },
];
export const TODO_TIP = '앞 단계를 먼저 마쳐 주세요';

export function renderStepper(host, shortEl, { step, reached, summaries }, onGo) {
  // 단추를 새로 만들기 때문에, 키보드로 스테퍼에 있던 포커스는 같은 단계 단추로 되돌린다.
  const had = host.contains(document.activeElement) ? document.activeElement.dataset.step : null;
  host.textContent = '';
  STEPS.forEach((s, i) => {
    const n = i + 1, li = document.createElement('li'), b = document.createElement('button');
    const state = n === step ? 'current' : n <= reached ? 'done' : 'todo';
    li.className = state;
    b.type = 'button';
    b.className = 'step is-' + state;
    b.dataset.step = String(n);
    const num = document.createElement('span'), txt = document.createElement('span'), name = document.createElement('span'), sum = document.createElement('span');
    num.className = 'num';
    if (state === 'done') num.innerHTML = icon('check', { size: 16 }); else num.textContent = String(n);
    txt.className = 'txt'; name.className = 'name'; sum.className = 'sum';
    name.textContent = s.name;
    sum.textContent = summaries[i] || '';
    txt.append(name, sum);
    b.append(num, txt);
    b.setAttribute('aria-label', `${n}단계 ${s.name}${summaries[i] ? ', ' + summaries[i] : ''}`);
    if (state === 'current') b.setAttribute('aria-current', 'step');
    if (state === 'todo') { b.setAttribute('aria-disabled', 'true'); b.dataset.tip = TODO_TIP; }
    b.addEventListener('click', () => { if (state !== 'todo') onGo(n); });
    li.append(b);
    host.append(li);
  });
  const back = had && host.querySelector(`[data-step="${had}"]`);
  if (back) back.focus({ preventScroll: true });
  shortEl.textContent = `${step}/${STEPS.length} ${STEPS[step - 1].name}`;
}

// data-tip 이 있는 요소에 마우스를 올리거나 포커스하면 말풍선을 띄운다.
export function bindTips(tipEl) {
  const show = (el) => {
    const r = el.getBoundingClientRect();
    tipEl.textContent = el.dataset.tip;
    tipEl.hidden = false;
    const w = tipEl.offsetWidth;
    tipEl.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px';
    tipEl.style.top = r.bottom + 8 + 'px';
  };
  const hide = () => { tipEl.hidden = true; };
  document.addEventListener('pointerover', (e) => { const el = e.target.closest && e.target.closest('[data-tip]'); if (el) show(el); else hide(); });
  document.addEventListener('focusin', (e) => { const el = e.target.closest && e.target.closest('[data-tip]'); if (el) show(el); else hide(); });
  document.addEventListener('focusout', hide);
  addEventListener('scroll', hide, true);
}
