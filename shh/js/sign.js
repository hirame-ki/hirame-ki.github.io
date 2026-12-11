/* 쉿! 친구들이 와요 — sign.js
   활동 표지판 (PRD 4-6): 문구 20자·2줄, 프리셋, 테마별 모양(3-1), 끌어서 이동, 크기 3단계, 글자 자동 맞춤.
   모양: 우리 숲 = 통나무 팻말 · 시골 할머니댁 = 대문 현판 · 제주 바다 = 해초 감긴 현무암 돌판
         사파리 초원 = 아카시아 나무판 · 크리스마스 = 눈 쌓인 호랑가시 판 · 달토끼 우주 = 별자리 글씨판 */
(function () {
  'use strict';

  const S = Shh.store;
  const $ = (id) => document.getElementById(id);
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const PRESETS = ['집중 시간', '조용히 독서 중', '짝 활동 중', '모둠 활동 중', '시험 중', '자습 시간', '정리 시간'];   // S1
  const ICONS = [
    { id: 'none', name: '그림 없음' }, { id: 'book', name: '책' }, { id: 'pencil', name: '연필' },
    { id: 'pair', name: '짝' }, { id: 'group', name: '모둠' }, { id: 'shh', name: '쉿' }
  ];
  const MAX_W = 0.66;   // 화면 너비의 66%를 넘지 않게 글자를 줄인다 (S3)

  /* 테마별 장식 (코드로 그림) */
  const ART = {
    log: '<i class="rope l"></i><i class="rope r"></i>' +
      '<svg class="deco grain" viewBox="0 0 100 40" preserveAspectRatio="none"><path d="M6 12 Q30 8 52 12 T96 11 M8 30 Q34 34 60 29 T94 31" fill="none" stroke="#9B7146" stroke-width="1.6" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>' +
      '<svg class="deco leaf" viewBox="0 0 44 30"><ellipse cx="15" cy="17" rx="13" ry="6.5" fill="#6FA37A" transform="rotate(-24 15 17)"/><ellipse cx="29" cy="12" rx="11" ry="5.5" fill="#8DB36B" transform="rotate(20 29 12)"/></svg>',
    gate: '<svg class="deco roof" viewBox="0 0 200 30" preserveAspectRatio="none"><path d="M0 30 Q6 12 20 9 Q100 -3 180 9 Q194 12 200 30Z" fill="#6E7B8B"/>' +
      [14, 38, 62, 86, 110, 134, 158, 182].map((x) => '<ellipse cx="' + (x + 2) + '" cy="27" rx="11" ry="5" fill="#5D6978"/>').join('') + '</svg>' +
      '<i class="frame"></i>',
    basalt: [[9, 24], [22, 70], [84, 20], [92, 62], [55, 84]].map((p) => '<i class="pore" style="left:' + p[0] + '%;top:' + p[1] + '%"></i>').join('') +
      '<svg class="deco weed" viewBox="0 0 34 70"><path d="M11 70 Q0 52 11 38 Q22 24 11 8" fill="none" stroke="#5DBB8A" stroke-width="5.5" stroke-linecap="round"/><path d="M24 70 Q32 56 23 46 Q15 36 24 24" fill="none" stroke="#4AA678" stroke-width="4.5" stroke-linecap="round"/></svg>' +
      '<svg class="deco coral" viewBox="0 0 30 24"><circle cx="9" cy="14" r="7" fill="#F28AB2"/><circle cx="19" cy="10" r="6" fill="#FFB26B"/></svg>',
    /* 사파리: 주황 나무판 위에 아카시아 한 그루, 아래에 마른 풀 */
    savanna: '<svg class="deco acacia" viewBox="0 0 60 40"><path d="M30 40 L30 18 M30 24 Q20 16 12 12 M30 22 Q40 14 48 10" fill="none" stroke="#6E4E36" stroke-width="3.4" stroke-linecap="round"/>' +
      '<ellipse cx="14" cy="11" rx="12" ry="4" fill="#7C9C4E"/><ellipse cx="32" cy="8" rx="18" ry="5" fill="#8DAE5A"/><ellipse cx="48" cy="10" rx="10" ry="3.5" fill="#7C9C4E"/></svg>' +
      '<svg class="deco grass" viewBox="0 0 40 30"><path d="M4 30 Q2 14 8 4 Q10 18 12 30Z M14 30 Q14 10 22 0 Q22 16 22 30Z M24 30 Q28 16 36 10 Q32 22 32 30Z" fill="#D2AE4A"/></svg>',
    /* 크리스마스: 눈 쌓인 빨간 판 + 호랑가시나무 잎과 열매 */
    holly: '<svg class="deco snowcap" viewBox="0 0 200 24" preserveAspectRatio="none"><path d="M0 24 Q2 6 16 6 Q30 0 46 8 Q60 2 76 8 Q92 0 108 7 Q124 1 140 8 Q156 2 170 7 Q190 4 200 24Z" fill="#FFFFFF"/></svg>' +
      '<svg class="deco holly" viewBox="0 0 48 34"><path d="M24 20 Q14 4 2 10 Q8 14 6 20 Q14 18 24 20Z" fill="#3E8E5E"/><path d="M24 20 Q34 4 46 10 Q40 14 42 20 Q34 18 24 20Z" fill="#4FA06C"/>' +
      '<circle cx="20" cy="24" r="5" fill="#D2453A"/><circle cx="28" cy="25" r="5" fill="#E2574A"/><circle cx="24" cy="18" r="4.4" fill="#C23B31"/></svg>',
    /* 달토끼 우주: 별자리 선으로 이은 글씨판 (3-1) */
    stars: '<svg class="deco constel" viewBox="0 0 100 40" preserveAspectRatio="none"><path d="M3 6 L14 3 L22 9 M78 4 L90 8 L97 3 M4 34 L12 37 M86 36 L96 33" fill="none" stroke="#C9D6FF" stroke-width="1.2" opacity=".75" vector-effect="non-scaling-stroke"/></svg>' +
      [[3, 15], [14, 7.5], [22, 22.5], [78, 10], [90, 20], [97, 7.5], [4, 85], [12, 92.5], [86, 90], [96, 82.5]].map((p) => '<i class="star" style="left:' + p[0] + '%;top:' + p[1] + '%"></i>').join('')
  };

  function build() {
    $('sign-presets').innerHTML = PRESETS.map((t) => '<button type="button" class="chip" data-sign-text="' + esc(t) + '">' + esc(t) + '</button>').join('');
    $('sign-icons').innerHTML = ICONS.map((ic) =>
      '<button type="button" data-set="sign.icon:' + ic.id + '" title="' + ic.name + '" aria-label="' + ic.name + '"><svg class="ico" aria-hidden="true"><use href="#i-' + ic.id + '"/></svg></button>').join('');
  }
  /* 20자, 두 줄까지 (S1) */
  const clean = (text) => String(text).replace(/\r/g, '').split('\n').slice(0, 2).join('\n').slice(0, 20);

  let artKey = '';
  function render() {
    const sign = S.get('sign'), text = clean(sign.text).trim(), el = $('sign');
    const kind = (Shh.theme(S.get('themeId')) || {}).sign || 'log';
    el.hidden = !sign.visible || !text;
    el.dataset.size = sign.size;
    if (artKey !== kind) { artKey = kind; $('sign-art').innerHTML = ART[kind] || ''; }
    $('sign-text').textContent = text;
    $('sign-ico').style.display = sign.icon === 'none' ? 'none' : '';
    $('sign-ico').firstElementChild.setAttribute('href', '#i-' + sign.icon);
    if (document.activeElement !== $('sign-input')) $('sign-input').value = sign.text;
    document.querySelectorAll('[data-sign-text]').forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.signText === text)));
    fit();
  }

  /* 글자 크기 자동 맞춤 (S3) + 화면 밖으로 나가지 않게 */
  function fit() {
    const el = $('sign');
    if (el.hidden) return;
    el.style.fontSize = '';
    const base = parseFloat(getComputedStyle(el).fontSize), w = el.getBoundingClientRect().width, max = window.innerWidth * MAX_W;
    if (w > max) el.style.fontSize = Math.max(base * 0.35, base * max / w).toFixed(2) + 'px';
    const r = el.getBoundingClientRect(), pos = S.get('sign.pos');
    const hx = Math.min(0.5, (r.width / 2 + 8) / window.innerWidth), hy = Math.min(0.5, (r.height / 2 + 8) / window.innerHeight);
    /* 휴대폰(12-11): 위 단추 줄이 화면 폭을 거의 다 써서 표지판이 겹친다 → 단추 줄 아래로 내린다 */
    let top0 = hy;
    if (window.innerWidth <= 600 || window.innerHeight <= 500) {
      const tl = document.querySelector('.corner-tl');
      if (tl) top0 = Math.min(0.5, Math.max(hy, (tl.getBoundingClientRect().bottom + r.height / 2 + 8) / window.innerHeight));
    }
    el.style.left = clamp(pos[0], hx, 1 - hx) * 100 + '%';
    el.style.top = clamp(pos[1], top0, 1 - hy) * 100 + '%';
  }
  window.addEventListener('resize', fit);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);

  $('sign-input').addEventListener('input', (e) => {
    const v = clean(e.target.value);
    if (v !== e.target.value) e.target.value = v;
    S.set('sign.text', v);
  });
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-sign-text]');
    if (el) S.patch({ 'sign.text': el.dataset.signText, 'sign.visible': true });
  });

  /* 끌어서 옮기기 (S2): 화면 밖으로 나가지 않게 잡아 두고, 놓을 때 자리를 저장한다 */
  (function () {
    const el = $('sign'), EDGE = 8;
    let drag = null;
    el.addEventListener('pointerdown', (e) => {
      if (e.button) return;
      const r = el.getBoundingClientRect();
      drag = { id: e.pointerId, dx: e.clientX - (r.left + r.width / 2), dy: e.clientY - (r.top + r.height / 2), hw: r.width / 2, hh: r.height / 2, pos: null };
      try { el.setPointerCapture(e.pointerId); } catch (err) { /* 무시 */ }
      el.classList.add('is-dragging');
      e.preventDefault();
    });
    el.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const w = window.innerWidth, h = window.innerHeight;
      const x = clamp(e.clientX - drag.dx, drag.hw + EDGE, w - drag.hw - EDGE) / w;
      const y = clamp(e.clientY - drag.dy, drag.hh + EDGE, h - drag.hh - EDGE) / h;
      drag.pos = [Math.round(x * 1000) / 1000, Math.round(y * 1000) / 1000];
      el.style.left = x * 100 + '%';
      el.style.top = y * 100 + '%';
    });
    function drop(e) {
      if (!drag || e.pointerId !== drag.id) return;
      const pos = drag.pos;
      drag = null;
      el.classList.remove('is-dragging');
      if (pos) S.set('sign.pos', pos);
    }
    el.addEventListener('pointerup', drop);
    el.addEventListener('pointercancel', drop);
  })();

  build();
  Shh.sign = { render, fit };
})();
