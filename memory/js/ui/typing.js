// 휴대폰에서 글을 쓰는 동안의 화면 (PRD F5-7, 12-15 사용자 요청 "자막을 클릭하면 화면과 자막창이 다 보이게").
// 화면 키보드가 뜨면 안드로이드 크롬과 아이폰 사파리는 화면 크기를 그대로 두고 보이는 자리만 위로 민다. 그래서 위에 붙여 둔
// 상단 바와 작은 미리보기가 화면 밖으로 나가, 쓰는 글이 영상에 어떻게 나오는지 보려면 위아래로 오가야 했다.
// - 안드로이드 크롬: index.html 의 viewport 에 interactive-widget=resizes-content 를 두어 화면 크기 자체가 줄게 한다.
// - 그 설정을 모르는 브라우저(아이폰): 밀린 만큼(--vv-top)을 visualViewport 에서 재어 미리보기를 내려 붙인다.
// 5단계 글 칸에 쓰는 동안(키보드가 떠 있을 때만) 상단 바와 이전·다음 줄을 숨기고, 미리보기를 크게 맨 위에, 쓰는 칸을 바로 아래에 둔다.
// 키보드가 없는 좁은 창(PC)에서는 지금처럼 작은 미리보기가 따라온다.
import { $ } from '../util.js';

export const typing = { on: false, room: Infinity }; // room: 미리보기가 쓸 수 있는 높이(main.js 의 sizeScreen)

const GAP = 8; // 미리보기 위아래 틈
const KEEP = 124; // 미리보기 아래에 남겨 둘 높이: 쓰는 칸과 다음 칸
const KB = 120; // 이만큼 넘게 줄면 키보드가 뜬 것으로 본다(주소창이 접히고 펴지는 것은 60px 안팎)

export function bindTyping(changed) {
  const root = document.documentElement, vv = window.visualViewport, mq = matchMedia('(max-width: 899px)');
  let width = 0, full = 0, raf = 0, timers = [];
  const field = () => { const a = document.activeElement; return a && a.matches('#textBox input, #textBox textarea') ? a : null; };
  const seen = () => (vv ? vv.height * vv.scale : innerHeight); // 키보드를 뺀 보이는 높이
  const top = () => (vv ? Math.max(0, vv.offsetTop) : 0);

  // 쓰는 칸을 미리보기 바로 아래로 옮긴다. 자막은 다음 칸까지 보이게 위쪽에 붙인다.
  function place() {
    const el = field();
    if (!typing.on || !el) return;
    const r = (el.closest('.cap-row, .text-fields .field') || el).getBoundingClientRect();
    const from = top() + GAP + $('#screenWrap').offsetHeight + GAP, spare = top() + seen() - from - r.height;
    const dy = Math.round(r.top - from - Math.max(4, Math.min(12, spare / 2)));
    if (Math.abs(dy) > 1) scrollBy({ top: dy, behavior: 'instant' });
  }
  const settle = () => { for (const t of timers) clearTimeout(t); timers = []; };
  // 브라우저도 키보드가 뜬 뒤에 쓰는 칸을 찾아 움직이므로 조금 뒤에 두 번 더 맞춘다. 그 사이 손으로 내리면 그만둔다.
  const placeSoon = () => { settle(); place(); timers = [setTimeout(place, 120), setTimeout(place, 350)]; };

  function look() {
    raf = 0;
    const h = seen(), w = root.clientWidth;
    // 화면을 돌리면 온전한 높이를 새로 잰다. 쓰는 중에 돌렸으면 키보드가 떠 있는 채이므로 그대로 이어 간다.
    if (w !== width) { width = w; full = typing.on ? h + KB + 1 : 0; }
    full = Math.max(full, h, innerHeight);
    const on = mq.matches && !$('#viewer').hidden && !!field() && full - h > KB, was = typing.on;
    const room = on ? Math.round(h) - KEEP - GAP * 2 : Infinity, moved = on !== was || room !== typing.room;
    typing.on = on;
    typing.room = room;
    root.classList.toggle('typing', on);
    root.style.setProperty('--vv-top', (on ? Math.round(top()) : 0) + 'px');
    root.style.setProperty('--kb', (on ? Math.max(0, Math.round(innerHeight - h)) : 0) + 'px');
    if (!moved) return;
    changed();
    if (on) { root.style.setProperty('--pv-h', $('#screenWrap').offsetHeight + 'px'); placeSoon(); } else settle();
  }
  const ask = () => { if (!raf) raf = requestAnimationFrame(look); };

  // 다음 자막으로 넘어갈 때는 떠나기와 들어오기가 잇달아 오므로, 한 화면 뒤에 한 번만 본다
  document.addEventListener('focusin', () => { ask(); if (typing.on && field()) requestAnimationFrame(placeSoon); });
  document.addEventListener('focusout', ask);
  addEventListener('touchstart', settle, { passive: true });
  addEventListener('wheel', settle, { passive: true });
  addEventListener('resize', ask);
  if (vv) { vv.addEventListener('resize', ask); vv.addEventListener('scroll', ask); }
  look();
}
