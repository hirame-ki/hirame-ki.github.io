/* 쉿! 친구들이 와요 — 부품 인형 친구 (2026-12-09 시범, 사용자 요청 「이미지 AI 그림으로 부드럽게 움직이는 캐릭터」)
   AI가 그린 친구 그림을 부품(몸·머리·다리·꼬리·날개)으로 나눈 자료(js/puppet-data.js — .claude/shh-tests/puppet.py가 만듦)로
   200×200 판 SVG를 짠다. 부품마다 모음 그림(img/puppet/<종>.webp)의 한 칸을 잘라 보여 주고, 관절(data-pivot)·부위 이름은
   지금 친구와 같아서 motion.js의 걸음·숨쉬기·대기 동작이 그대로 걸린다. 그림 부품은 펜 선이 없어 다시 칠해도 가벼우므로
   부위 움직임을 몇 장만 고치지 않고 매 장면 고친다(motion.js fine).
   12-09 순록·홍관조 시범 뒤 사용자 「남은 친구도 바꾸기」: 크리스마스 친구 12종을 모두 그림 친구로 바꿔 끼운다.
   원래 코드 그림 친구는 <id>-code 로 남긴다 — 등장 목록(speciesOf)에 넣지 않아 장면엔 안 나오고, 비교 시험 도구만
   Shh.spawner.arrive('reindeer-code', { preview: true })처럼 부른다 */
(function () {
  const D = Shh.puppetData || {};
  const r2 = (v) => Math.round(v * 100) / 100;

  /* 부품 하나 = 관절 그룹 안에 모음 그림의 한 칸만 보이는 작은 svg 창 */
  function markup(pid, h) {
    const d = D[pid];
    if (!d) return '';
    let out = '';
    d.sets.forEach((s, si) => {
      const vx = (x) => s.ox + s.k * x, vy = (y) => s.oy + s.k * y;
      if (si === 0 && s.shadow) out += h.shadow(100, 188, s.shadow);
      s.parts.forEach((p) => {
        const img = '<svg x="' + r2(vx(p.x)) + '" y="' + r2(vy(p.y)) + '" width="' + r2(p.w * s.k) + '" height="' + r2(p.h * s.k) +
          '" viewBox="' + p.a.join(' ') + '" preserveAspectRatio="none"><image href="' + d.img + '" width="' + d.aw + '" height="' + d.ah + '"/></svg>';
        let g = h.part(p.n, img, p.pv ? [vx(p.pv[0]), vy(p.pv[1])] : null);
        if (p.cls) g = h.cls(g, p.cls);
        out += g;
      });
      if (s.anchor) out += h.anchor(r2(s.anchor[0]), r2(s.anchor[1]));
    });
    return out;
  }

  /* 모음 그림을 미리 받아 풀어 둔다: 친구가 처음 나올 때 빈 그림으로 한 번 깜빡이지 않게 */
  const keep = [];
  Object.keys(D).forEach((pid) => {
    const im = new Image();
    im.src = D[pid].img;
    if (im.decode) im.decode().catch(() => {});
    keep.push(im);
  });

  /* 바꿔 끼우기: 원래 친구의 이름·크기·사는 곳·움직임은 그대로 받고 그림·대기 동작만 바꾼다.
     headAmp 고개 동작 크기, legAmp 다리 흔들기 크기(뿌리 이음매가 드러나는 그림은 덜), flapNear·flapFar 날개 범위[내려침, 위] */
  function swap(id, extra) {
    const sp0 = Shh.species[id];
    if (!sp0 || !D[id] || sp0.puppet) return;
    Shh.species[id + '-code'] = Object.assign({}, sp0, { id: id + '-code' });
    Shh.species[id] = Object.assign({}, sp0, { puppet: id, noPen: true, build: (h) => markup(id, h) }, extra || {});
  }
  swap('reindeer', { tall: 176, idle: ['tail', 'tilt', 'graze'], headAmp: 0.45 });
  swap('cardinal', { idle: ['tilt', 'peck'], headAmp: 0.45 });
  swap('snowyowl', { idle: ['tilt', 'bob'], headAmp: 0.55, flapNear: [-42, 4], flapFar: [36, -4] });
  swap('santa', { idle: ['tilt', 'arms'], headAmp: 0.6, legAmp: 0.55 });
  swap('snowman', { idle: ['tilt', 'arms', 'sway'], headAmp: 0.7 });
  swap('gingerbread', { idle: ['tilt', 'arms', 'sway'], headAmp: 0.7, legAmp: 0.8 });
  swap('giftbox', { idle: ['tilt', 'puff', 'arms'] });
  swap('penguin', { idle: ['flap', 'sway'] });   // 머리가 몸과 한 장이라 고개 동작 없음, 뒤뚱 걸음(waddle)은 그대로
  swap('teddy', { idle: ['tilt', 'arms'], headAmp: 0.7 });
  swap('fox', { idle: ['tail', 'tilt'], headAmp: 0.5 });
  swap('bells', { idle: ['arms', 'tail', 'bob'] });   // 두 종이 흔들리고(arms) 추(tail)가 딸랑
  swap('snowflake', { idle: ['spin', 'bob'] });
  /* 다른 맵 친구(12-09 숲·시골·사파리·제주·우주): 자료에 swap 값이 있으면 그대로 바꿔 끼운다
     (.claude/shh-tests/specs_<테마>.py 의 'swap' — idle·headAmp·legAmp·tall …) */
  Object.keys(D).forEach((id) => { if (D[id].swap) swap(id, D[id].swap); });

  Shh.puppet = { markup, data: D };
})();
