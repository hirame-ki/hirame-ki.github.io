/* 테마: 달토끼 우주 (PRD 3-1 · 3-2, 원본 '우주' 재해석)
   배경: 큰 보름달 위(둥근 지평선과 둔덕 세 겹·구덩이·달 바위), 성운과 비스듬한 미리내(은하수), 지구, 멀리 떠오르는 고리 행성.
   시끄러우면 별빛이 지지직 흐려진다(3-1). 별·행성·로켓도 얼굴을 넣은 캐릭터로 그린다(3-2). */
(function () {
  'use strict';

  /* ───────── 배경 (6-3: 하늘·성운·미리내 → 지구·고리 행성 → 달 땅 세 겹 / 앞쪽 달 바위) ─────────
     2026-12-08 새 그림(사용자 「B로 사파리부터」 뒤 나머지 테마도): 펜 선 없이 Shh.art.brush로 덩어리마다 세 톤.
     깊은 남보라 하늘에 은은한 성운, 가장자리가 부드러운 미리내(은하수), 낮과 밤이 나뉜 지구, 줄무늬 고리 행성,
     빛 받는 테와 그늘진 오목한 바닥이 있는 달 구덩이. 빛(해)은 왼쪽 위에서 온다.
     자리(우주 띠·달 바닥, 앞 바위 두 곳 hides)는 예전과 같다. 배경의 별·행성은 얼굴 없이(친구와 헷갈리지 않게) */
  function draw() {
    const K = Shh.art.brush('sp', 1203);
    const { R, P, E, C, G, tone, tone3 } = K;
    const starD = Shh.char.h.starD;
    const MOON = ['#FFFBEA', '#F1E9C9', '#DCD0A6', '#C9BC8E'];   // 빛 테·기본·그늘·깊은 그늘
    const twinkles = (list, sec) => G(list.map((s) => P(starD(s[0], s[1], s[2], s[2] * 0.3, 4), '#FFF6D8')).join(''), 'data-twinkle="' + sec + '" data-over');
    /* 달 구덩이: 앞쪽 둔덕(아래 테)만 밝게 솟고, 오목한 안쪽은 해 쪽(왼쪽 위) 벽이 그늘, 반대쪽 바닥은 밝다.
       col = [앞 테, 깊은 그늘, 밝은 바닥] — 테가 둘레 전체를 감싸면 도넛·선처럼 보인다 */
    const crater = (x, y, rx, col) => {
      const ry = rx * 0.34, c = col || ['#FAF4DE', MOON[3], MOON[2]];
      return E(x + rx * 0.02, y + ry * 0.14, rx * 1.03, ry * 1.04, c[0]) + E(x, y, rx * 0.94, ry * 0.86, c[1]) + E(x + rx * 0.07, y + ry * 0.2, rx * 0.74, ry * 0.54, c[2]);
    };

    /* ── 하늘: 깊은 남보라, 아래로 갈수록 보랏빛. 은은한 성운 ── */
    const sky = K.linear('sky', [[0, '#14173E'], [0.45, '#24225C'], [0.8, '#3A3378'], [1, '#4A3F86']]);
    const neb = (name, col, o) => K.radial(name, [[0, col, o], [0.5, col, o * 0.45], [1, col, 0]]);
    const nebV = neb('nv', '#8C7AE6', 0.3), nebP = neb('np', '#E58CC8', 0.18), nebT = neb('nt', '#5FC4D9', 0.14);
    const mw = neb('mw', '#D6CEFA', 0.24), mwc = K.radial('mwc', [[0, '#FFF4E2', 0.22], [1, '#FFF4E2', 0]]), rift = K.radial('rift', [[0, '#14173E', 0.4], [1, '#14173E', 0]]);
    const sg = K.radial('sg', [[0, '#FFFFFF', 0.5], [0.3, '#E8E4FF', 0.16], [1, '#E8E4FF', 0]]);
    const atmo = K.radial('atmo', [[0.6, '#7FB8F0', 0.42], [1, '#7FB8F0', 0]]);
    let back = '<rect x="0" y="0" width="1920" height="1080" fill="' + sky + '"/>' +
      E(620, 470, 520, 230, nebV, 'transform="rotate(-24 620 470)"') + E(1280, 230, 420, 170, nebP, 'transform="rotate(-24 1280 230)"') + E(220, 640, 360, 150, nebT, 'transform="rotate(-24 220 640)"');
    /* 미리내: 왼쪽 아래에서 오른쪽 위로. 넓은 빛 → 밝은 속 → 가는 어두운 먼지 길(빛 번짐 타원을 띠 따라 겹친다) */
    const along = (t, off) => [-100 + 2120 * t + off * 0.34, 690 - 760 * t + off];   // off: 띠에서 비켜난 거리
    const rot = (p) => 'transform="rotate(-20 ' + p[0].toFixed(0) + ' ' + p[1].toFixed(0) + ')"';
    let band = '';
    for (let i = 0; i <= 14; i++) { const p = along(i / 14, R(-20, 20)); band += E(p[0], p[1], R(170, 230), R(70, 100), mw, rot(p)); }
    for (let i = 0; i <= 10; i++) { const p = along(i / 10 + R(-0.03, 0.03), R(-14, 14)); band += E(p[0], p[1], R(90, 140), R(24, 40), mwc, rot(p)); }
    for (let i = 0; i < 5; i++) { const p = along(0.12 + i * 0.19 + R(-0.03, 0.03), R(18, 34)); band += E(p[0], p[1], R(80, 140), R(10, 18), rift, rot(p)); }
    back += G(band);
    let dots = '', milky = '';
    for (let i = 0; i < 90; i++) dots += C(R(0, 1920), R(0, 720), R(1.1, 2.8), ['#FFFFFF', '#FFF3C4', '#C9D6FF'][i % 3], 'opacity="' + R(0.45, 1).toFixed(2) + '"');
    for (let i = 0; i < 150; i++) { const p = along(R(0, 1), (R(0, 1) + R(0, 1) + R(0, 1) - 1.5) * 150); milky += C(p[0], p[1], R(0.8, 2.4), '#FFFFFF', 'opacity="' + R(0.3, 0.9).toFixed(2) + '"'); }
    back += G(dots + milky);
    /* 조금 큰 별: 둘레가 은은하게 번진다 */
    back += [[1040, 420, 2.6], [640, 92, 2.2], [1560, 520, 2.4], [90, 470, 2.2], [1820, 110, 2]].map((s) => C(s[0], s[1], s[2] * 7, sg) + C(s[0], s[1], s[2], '#FFFFFF')).join('');
    back += twinkles([[140, 120, 13], [520, 260, 9], [880, 80, 12], [1240, 300, 9], [1520, 110, 14], [1830, 260, 10]], 2.4) +
      twinkles([[360, 420, 9], [700, 170, 11], [1060, 230, 9], [1380, 60, 10], [1700, 420, 9], [80, 330, 10]], 3.2);
    /* 멀리 작은 행성 하나(얼굴 없음) */
    back += C(1236, 168, 17, '#3B8496') + C(1233, 165, 15.4, '#5BB3C6') + C(1229, 160, 8, '#93D6E1', 'opacity=".6"');

    /* ── 지구: 왼쪽 위는 낮(밝은 바다·초록 땅·흰 구름), 오른쪽 아래는 밤 그늘. 둘레에 푸른 대기 ── */
    const land = ['M246 178 Q280 156 302 174 Q320 196 298 214 Q276 230 262 214 Q240 200 246 178Z', 'M318 236 Q352 224 368 250 Q372 278 346 292 Q322 298 318 270 Q312 252 318 236Z', 'M236 252 Q256 246 266 262 Q270 282 250 288 Q234 280 236 252Z'];
    back += C(300, 230, 112, atmo) +
      K.clipWith('<circle cx="300" cy="230" r="76"/>',
        C(300, 230, 76, '#2C66AD') + C(292, 222, 74, '#4A93D8') + C(282, 210, 54, '#64AAE6', 'opacity=".55"') +
        land.map((d) => tone(d, '#78C488', '#4F9A66', -3, 3)).join('') +
        E(282, 248, 34, 8, '#FFFFFF', 'opacity=".85"') + E(330, 196, 26, 7, '#FFFFFF', 'opacity=".8"') + E(262, 290, 22, 6, '#FFFFFF', 'opacity=".75"') + E(240, 214, 14, 4.5, '#FFFFFF', 'opacity=".7"') +
        C(352, 262, 84, '#10123A', 'opacity=".34"') + C(366, 276, 76, '#10123A', 'opacity=".22"')) +
      P('M236 186 A76 76 0 0 1 300 154', 'none', 'stroke="#C4E2FF" stroke-width="3" stroke-linecap="round" opacity=".7"');

    /* ── 멀리 떠오르는 고리 행성(얼굴 없는 풍경): 뒤 고리 → 행성(줄무늬·밤 그늘) → 앞 고리 ── */
    const RING = 'transform="rotate(-10 1700 772)"';
    back += P('M1450 772 A250 62 0 1 1 1950 772 A250 62 0 1 1 1450 772Z M1520 772 A180 40 0 1 0 1880 772 A180 40 0 1 0 1520 772Z', '#9A8BCB', 'fill-rule="evenodd" ' + RING) +
      K.clipWith('<circle cx="1700" cy="770" r="170"/>',
        C(1700, 770, 170, '#6F5DAA') + C(1690, 760, 166, '#8C7AC2') +
        P('M1520 636 Q1700 612 1880 636 L1880 650 Q1700 626 1520 650Z', '#A797DA', 'opacity=".8"') +
        P('M1520 690 Q1700 664 1880 690 L1880 712 Q1700 686 1520 712Z', '#7A68AF', 'opacity=".85"') +
        P('M1520 744 Q1700 716 1880 744 L1880 772 Q1700 744 1520 772Z', '#7A68AF', 'opacity=".85"') +
        E(1636, 664, 56, 17, '#B6A8E2', 'opacity=".7" transform="rotate(-12 1636 664)"') +
        C(1772, 818, 200, '#10123A', 'opacity=".3"')) +
      P('M1450 772 A250 62 0 0 0 1950 772 L1880 772 A180 40 0 0 1 1520 772Z', '#B9ABE4', RING) +
      P('M1450 772 A250 62 0 0 0 1950 772 L1938 772 A238 56 0 0 1 1462 772Z', '#D5CAF3', RING);

    /* ── 큰 보름달의 둥근 땅: 먼 지평선 → 가운데 둔덕 → 앞 둔덕. 겹마다 윗가장자리는 햇빛을 받아 밝다 ── */
    const hz = 'M0 820 Q960 690 1920 820 L1920 1080 L0 1080Z';
    const mid = 'M-10 884 C320 862 700 850 1000 852 C1320 854 1640 866 1930 884 L1930 1090 L-10 1090Z';
    const near = 'M-10 992 C500 968 1300 1002 1930 974 L1930 1090 L-10 1090Z';
    back += P(hz, MOON[0]) + P(hz, K.linear('moon', [[0, '#F6EFD4'], [0.5, '#EFE7C6'], [1, '#E8DEB8']]), 'transform="translate(0 6)"');
    back += [[760, 806, 26], [420, 826, 18], [1360, 818, 16], [1760, 846, 22], [560, 790, 12], [1080, 784, 14]].map((c) => crater(c[0], c[1], c[2])).join('');
    back += P(mid, '#F3EBCD') + P(mid, '#E6DCB5', 'transform="translate(0 5)"');
    back += [[520, 920, 44], [1180, 918, 56], [1420, 946, 36], [760, 950, 20]].map((c) => crater(c[0], c[1], c[2])).join('');
    /* 토끼 발자국과 작은 돌 */
    back += [[860, 924], [900, 940], [944, 930], [984, 946], [1030, 936]].map((p) => E(p[0], p[1], 6, 3.4, MOON[2]) + E(p[0] + 10, p[1] - 2, 3.4, 2.4, MOON[2])).join('');
    const pebble = (s) => tone3(K.blobPts(s[0], s[1], s[2] * 1.5, s[2], 8, 0.08, 0.5), [MOON[0], MOON[2], MOON[3]], [-s[2] * 0.3, -s[2] * 0.3], [-s[2] * 0.15, -s[2] * 0.2]);
    back += [[470, 966, 8], [1340, 900, 7], [700, 900, 6], [1100, 960, 5]].map(pebble).join('');
    back += P(near, '#EDE4C2') + P(near, '#DED2A8', 'transform="translate(0 6)"');
    back += [[640, 1036, 44], [1000, 1040, 30], [1320, 1048, 26]].map((c) => crater(c[0], c[1], c[2])).join('');
    back += [[1236, 1006, 8], [880, 1012, 7]].map(pebble).join('');

    /* ── 앞쪽 달 바위: 친구들 앞. 달토끼가 빼꼼 내다보는 자리(hides, 윗면이 꼭대기 선 가까이 평평하게) ──
       큰 바위 뒤에 작은 바위를 겹치고, 오른쪽에 꺾인 면(짙은 판)을 둬 모래 언덕이 아니라 단단한 돌로 보이게 */
    const ROCK = ['#E8E0C4', '#C8BE9A', '#A39878'], FACET = (d) => P(d, '#AFA483', 'opacity=".5"');
    const pock = (x, y, rx) => crater(x, y, rx, ['#E0D7B8', '#A99E7D', '#BDB28E']);
    const rock = (pts, big, extra) => tone3(pts, ROCK, big ? [-20, -28] : [-12, -16], big ? [-8, -12] : [-6, -8], extra);
    let front =
      rock([[-40, 1092], [-30, 990], [10, 932], [80, 902], [170, 892], [260, 896], [340, 914], [392, 950], [410, 1000], [404, 1092]], true,
        FACET('M262 880 L312 962 L296 1100 L430 1100 L430 880Z') + pock(110, 1000, 26) + pock(214, 950, 16) + pock(160, 1056, 18)) +
      rock([[330, 1092], [338, 1020], [370, 984], [420, 972], [468, 990], [490, 1040], [494, 1092]], false, FACET('M440 960 L456 1010 L450 1100 L500 1100 L500 960Z') + pock(410, 1040, 14)) +
      rock(K.blobPts(30, 1070, 74, 40, 9, 0.06, 0.4), false) +
      rock([[1500, 1092], [1506, 1010], [1540, 960], [1610, 924], [1700, 906], [1790, 906], [1860, 926], [1920, 962], [1950, 1010], [1960, 1092]], true,
        FACET('M1812 890 L1856 970 L1846 1100 L1980 1100 L1980 890Z') + pock(1650, 1010, 22) + pock(1760, 960, 16) + pock(1700, 1060, 18) + pock(1890, 1040, 14)) +
      rock([[1420, 1092], [1428, 1040], [1460, 1004], [1510, 990], [1560, 1000], [1590, 1040], [1596, 1092]], false, FACET('M1540 980 L1560 1030 L1552 1100 L1610 1100 L1610 980Z') + pock(1490, 1044, 14));
    front += twinkles([[180, 904, 9], [330, 940, 7], [1720, 912, 8], [1860, 970, 7]], 2.8);

    return { defs: K.defs.join(''), back, front };
  }

  Shh.defineTheme({
    id: 'space', name: '달토끼 우주', desc: '반짝별, 로켓과 방아 찧는 달토끼',
    zones: {
      space: { y: [0.2, 0.6], depth: [0.75, 1] },
      moon: { y: [0.8, 0.9] }
    },
    hides: [{ x: 262, top: 914, w: 320 }, { x: 1720, top: 922, w: 300 }],
    draw,
    weather: 'static', sign: 'stars', confetti: 'stars',
    ambient: [{ id: 'brown', vol: 50 }, { id: 'hum', vol: 40 }],
    palette: {
      sky: ['#14173E', '#4A3F86'],
      far: ['#4A3F86', '#5B4E98'],
      near: ['#F6EFD4', '#E4D9B0'],
      floor: '#EFE7C6',
      dust: '#D8CC9E',      // 밝은 달 바닥에서도 보이게 조금 어둡게
      trail: '#FFE9A8',
      trailAlpha: 1.6,      // 어두운 하늘에서 금빛 선이 회색으로 섞이지 않게
      shock: '#FFE9A8',     // 깜짝 선도 어두운 하늘에서 보이게 금빛으로
      accent: '#6C63D9'
    }
  });

  /* ───────── 달토끼 우주 12종 (3-2): 별·행성·로켓도 얼굴(점 눈, 볼터치)을 넣은 캐릭터 ───────── */
  const D = Shh.defineSpecies;

  D({
    id: 'twinklestar', name: '반짝별', theme: 'space',
    rarity: 'common', size: 0.06, habitat: 'space', move: 'float', idle: ['spin', 'pulse', 'bob'], tall: 124,
    palette: { base: '#FFD95A', shade: '#F2B544', shine: '#FFF3C4' },
    build: (h, c) =>
      h.part('body', h.star(100, 118, 60, 32, c.base, 12) + h.ellipse(80, 92, 7, 4.5, c.shine, -36, 0.9)) +
      h.part('head', h.face({ eyes: [[90, 120], [110, 120]], r: 4.8, blush: [[81, 132, 5.4], [119, 132, 5.4]], mouth: [100, 132, 'smile'], puff: [140, 128] }) + h.anchor(104, 46), [100, 140])
  });

  D({
    id: 'shootingstar', name: '별똥별', theme: 'space',
    rarity: 'common', size: 0.07, habitat: 'space', move: 'fly', idle: ['tail', 'bob'], tall: 112,
    palette: { base: '#FFE27A', tail: '#FFF3C4', tail2: '#FFD95A' },
    build: (h, c) =>
      /* 왼쪽 아래로 길게 끌리는 꼬리 */
      h.part('tail', h.blob('M112 100 Q66 128 16 176 Q74 150 128 128Z', c.tail) + h.blob('M114 108 Q78 132 44 166 Q86 144 124 124Z', c.tail2, 0.6), [120, 114]) +
      h.part('body', h.star(130, 108, 40, 21, c.base, 9)) +
      h.part('head', h.face({ eyes: [[123, 108], [139, 108]], r: 4.2, blush: [[116, 118, 4.6], [146, 118, 4.2]], mouth: [131, 118, 'smile'], puff: [164, 112] }) + h.anchor(132, 52), [130, 126])
  });

  D({
    id: 'comet', name: '혜성', theme: 'space',
    rarity: 'common', size: 0.15, habitat: 'space', move: 'swim', idle: ['tail', 'bob'], tall: 96,
    palette: { base: '#CFEAFB', tail: '#8EC9F0', tail2: '#BFE3F7', shine: '#FFFFFF' },
    build: (h, c) =>
      /* 물결치듯 넓게 퍼지는 푸른 꼬리 */
      h.part('tail', h.blob('M120 84 C90 70 60 62 24 74 Q44 84 36 94 Q58 92 50 106 Q74 104 66 120 Q92 116 96 134 Q112 124 122 138Z', c.tail) +
        h.blob('M118 94 C96 86 74 82 50 88 Q66 96 60 104 Q80 102 76 114 Q96 112 100 126 Q110 118 120 128Z', c.tail2), [124, 110]) +
      h.part('body', h.circle(130, 110, 32, c.base) + h.ellipse(118, 96, 9, 6, c.shine, -30, 0.9)) +
      h.part('head', h.face({ eyes: [[124, 112], [142, 112]], r: 4.8, blush: [[115, 124, 5.2], [150, 123, 4.6]], mouth: [133, 124, 'smile'], puff: [172, 116] }) + h.anchor(134, 62), [130, 130])
  });

  D({
    id: 'satellite', name: '인공위성', theme: 'space',
    rarity: 'common', size: 0.085, habitat: 'space', move: 'swim', idle: ['wing', 'bob'], tall: 108,
    palette: { base: '#DDE3EE', band: '#E9B949', panel: '#4A78C8', grid: '#2F5BA8', dish: '#F4F1EA' },
    build: (h, c) => {
      const panel = (x) => h.blob('M' + x + ' 96 L' + (x + 54) + ' 96 L' + (x + 54) + ' 126 L' + x + ' 126Z', c.panel) +
        h.line('M' + (x + 18) + ' 96 L' + (x + 18) + ' 126 M' + (x + 36) + ' 96 L' + (x + 36) + ' 126 M' + x + ' 111 L' + (x + 54) + ' 111', c.grid, 2);
      return h.part('wing-l', h.pill(62, 111, 80, 111, 5, '#9AA6B8') + panel(8), [76, 111]) +
        h.part('wing-r', h.pill(120, 111, 138, 111, 5, '#9AA6B8') + panel(138), [124, 111]) +
        h.part('body', h.pill(100, 78, 100, 62, 4, '#9AA6B8') + h.ellipse(100, 58, 14, 6, c.dish) +
          h.blob('M76 84 Q76 78 82 78 L118 78 Q124 78 124 84 L124 138 Q124 144 118 144 L82 144 Q76 144 76 138Z', c.base) + h.blob('M76 128 L124 128 L124 138 Q124 144 118 144 L82 144 Q76 144 76 138Z', c.band)) +
        h.part('head', h.face({ eyes: [[92, 104], [108, 104]], r: 4.4, blush: [[85, 115, 4.8], [115, 115, 4.8]], mouth: [100, 115, 'smile'], puff: [134, 140] }) + h.anchor(100, 30), [100, 130]);
    }
  });

  D({
    id: 'ringplanet', name: '고리 행성', theme: 'space',
    rarity: 'common', size: 0.22, habitat: 'space', move: 'swim', idle: ['spin', 'bob'], tall: 104,
    palette: { base: '#F28E74', band: '#E37158', ring: '#F6D79A', shine: '#FFD2C2' },
    build: (h, c) => {
      const ring = '<path d="M26 118 A74 20 0 1 0 174 118 A74 20 0 1 0 26 118Z M52 118 A48 11 0 1 1 148 118 A48 11 0 1 1 52 118Z" fill="' + c.ring + '" fill-rule="evenodd" transform="rotate(-12 100 118)"/>';
      const front = '<path d="M26 118 A74 20 0 0 0 174 118 L148 118 A48 11 0 0 1 52 118Z" fill="' + c.ring + '" transform="rotate(-12 100 118)"/>';
      return h.part('body', ring + h.circle(100, 110, 44, c.base) + h.line('M62 92 Q100 84 138 92 M58 124 Q100 116 142 124', c.band, 7, 0.8) + h.ellipse(84, 86, 10, 6, c.shine, -30, 0.8)) +
        h.part('head', h.face({ eyes: [[91, 106], [109, 106]], r: 4.8, blush: [[81, 118, 5.4], [119, 118, 5.4]], mouth: [100, 118, 'smile'], puff: [150, 100] }) + h.anchor(104, 48), [100, 130]) +
        h.part('ring', front);
    }
  });

  D({
    id: 'bigdipper', name: '북두칠성', theme: 'space',
    rarity: 'common', size: 0.18, habitat: 'space', move: 'float', idle: ['pulse', 'bob'], tall: 104,
    palette: { base: '#FFE27A', line: '#C9D6FF', big: '#FFD95A' },
    build: (h, c) => {
      const pts = [[22, 82], [50, 90], [76, 102], [98, 118], [104, 150], [148, 154], [154, 116]];
      const lines = h.line('M22 82 L50 90 L76 102 L98 118 L104 150 L148 154 L154 116 L98 118', c.line, 3, 0.75);
      return h.part('body', lines + pts.slice(0, 6).map((p, i) => h.star(p[0], p[1], i === 3 ? 13 : 11, i === 3 ? 6 : 5, c.base, 4, 4)).join('') +
        h.star(154, 116, 26, 13, c.big, 7, 5)) +
        h.part('head', h.face({ eyes: [[148, 117], [161, 117]], r: 3.6, blush: [[142, 126, 4], [166, 126, 3.8]], mouth: [154, 126, 'smile'], puff: [182, 120] }) + h.anchor(156, 76), [154, 130]);
    }
  });

  D({
    id: 'rocket', name: '로켓', theme: 'space',
    rarity: 'uncommon', size: 0.17, habitat: 'space', move: 'fly', idle: ['swish', 'bob'], tall: 156,
    palette: { base: '#F4F1EA', nose: '#E5533D', window: '#9ED3F0', rim: '#B8C2D0', flame: '#FFB23E', flame2: '#FFE27A' },
    build: (h, c) => {
      const tilt = (s) => '<g transform="rotate(32 100 110)">' + s + '</g>';
      return h.part('tail', tilt(h.blob('M86 162 Q100 206 114 162Z', c.flame) + h.blob('M92 162 Q100 188 108 162Z', c.flame2)), [100, 158]) +
        h.part('body', tilt(
          h.blob('M72 132 Q60 150 64 166 L82 154Z', c.nose) + h.blob('M128 132 Q140 150 136 166 L118 154Z', c.nose) +
          h.blob('M100 28 Q132 52 130 108 L128 156 Q100 164 72 156 L70 108 Q68 52 100 28Z', c.base) +
          h.blob('M100 28 Q120 42 126 64 Q100 70 74 64 Q80 42 100 28Z', c.nose) +
          h.circle(100, 88, 11, c.rim) + h.circle(100, 88, 7.5, c.window) +
          h.blob('M90 154 L110 154 L108 164 L92 164Z', '#9AA6B8'))) +
        h.part('head', tilt(h.face({ eyes: [[92, 116], [108, 116]], r: 4.6, blush: [[84, 128, 5], [116, 128, 5]], mouth: [100, 128, 'smile'], puff: [120, 140] })) + h.anchor(130, 20), [100, 120]);
    }
  });

  D({
    id: 'orbiter', name: '달 궤도선', theme: 'space',
    rarity: 'uncommon', size: 0.1, habitat: 'space', move: 'swim', idle: ['wing', 'bob'], tall: 112,
    palette: { base: '#E3B23C', crinkle: '#C9962A', panel: '#3F6FC0', grid: '#2B559E', dish: '#F4F1EA' },
    build: (h, c) =>
      /* 한쪽으로 길게 편 태양 전지판 하나 */
      h.part('wing-r', h.pill(52, 116, 72, 116, 5, '#9AA6B8') +
        h.blob('M6 92 L52 92 L52 140 L6 140Z', c.panel) + h.line('M21 92 L21 140 M37 92 L37 140 M6 108 L52 108 M6 124 L52 124', c.grid, 2), [70, 116]) +
      h.part('body', h.blob('M74 88 Q74 82 80 82 L132 82 Q138 82 138 88 L138 146 Q138 152 132 152 L80 152 Q74 152 74 146Z', c.base) +
        h.line('M82 96 L94 102 L88 112 M120 132 L130 126 M112 92 L122 96', c.crinkle, 2, 0.8) +
        h.blob('M96 152 L116 152 L112 164 L100 164Z', '#9AA6B8')) +
      /* 큰 접시 안테나 */
      h.part('ear-r', h.pill(132, 84, 146, 64, 4, '#9AA6B8') + h.blob('M128 56 Q146 34 172 46 Q164 70 140 72Z', c.dish) + h.circle(150, 56, 4, '#9AA6B8'), [134, 82]) +
      h.part('head', h.face({ eyes: [[98, 114], [116, 114]], r: 4.6, blush: [[89, 126, 5], [124, 126, 5]], mouth: [107, 126, 'smile'], puff: [150, 120] }) + h.anchor(106, 40), [106, 140])
  });

  D({
    id: 'magpieflock', name: '오작교 까치 떼', theme: 'space',
    rarity: 'uncommon', size: 0.05, habitat: 'space', move: 'group', group: [3, 5], idle: ['wing', 'tilt'], tall: 96,
    palette: { base: '#2E2F3A', belly: '#FBFDFF', sheen: '#3C5A8A', bill: '#3B3B44', ring: '#FBFDFF' },
    build: (h, c) =>
      h.part('wing-l', h.blob('M94 108 Q78 70 104 54 Q114 80 112 108Z', h.shade(c.base, 0.05)), [104, 108]) +
      h.part('tail', h.blob('M70 116 Q34 112 8 126 Q34 132 72 128Z', c.sheen), [72, 120]) +
      h.part('body', h.ellipse(100, 120, 34, 18, c.base) + h.cls(h.ellipse(104, 128, 22, 9, c.belly), 'i')) +
      h.part('wing-r', h.blob('M88 114 Q70 76 92 58 Q108 82 108 114Z', c.base) + h.blob('M92 104 Q84 86 94 74 Q102 90 102 104Z', c.belly), [100, 112]) +
      h.part('head', h.circle(140, 106, 17, c.base) + h.ellipse(136, 104, 6.4, 7, c.ring) + h.ellipse(148, 104, 6.4, 7, c.ring) + h.beak(155, 110, 0.8, c.bill) +
        h.face({ eyes: [[136, 104], [148, 104]], r: 4, blush: [[130, 115, 4]], puff: [172, 110] }) + h.anchor(140, 70), [134, 118])
  });

  D({
    id: 'milkyribbon', name: '미리내 띠', theme: 'space',
    rarity: 'uncommon', size: 0.16, habitat: 'space', move: 'swim', idle: ['tail', 'bob'], tall: 92,
    palette: { base: '#B9B3F0', core: '#DCD8FA', dot: '#FFFFFF' },
    build: (h, c) =>
      /* 물결치는 빛의 띠: 오른쪽 끝이 머리 */
      h.part('tail', h.blob('M110 96 C84 82 66 120 40 112 C26 108 16 96 6 102 C14 118 30 132 46 132 C72 132 88 108 112 124Z', c.base) +
        h.line('M100 106 C82 100 66 124 44 122 C32 120 22 112 14 110', c.core, 5) + h.spots([[78, 112, 1.8], [56, 120, 1.6], [34, 116, 1.6], [92, 104, 1.4]], c.dot), [110, 110]) +
      h.part('body', h.blob('M104 92 C126 80 160 86 172 104 C182 120 168 138 146 136 C128 134 116 126 104 124Z', c.base) +
        h.line('M112 108 C132 98 156 102 166 114', c.core, 5) + h.spots([[124, 96, 1.6], [158, 94, 1.4]], c.dot)) +
      h.part('head', h.face({ eyes: [[134, 114], [150, 114]], r: 4.4, blush: [[126, 125, 4.6], [158, 124, 4.2]], mouth: [142, 125, 'smile'], puff: [184, 112] }) + h.anchor(142, 62), [140, 130])
  });

  D({
    id: 'moonrabbit', name: '방아 찧는 달토끼', theme: 'space',
    rarity: 'rare', size: 0.16, habitat: 'moon', move: 'hop', idle: ['arms', 'ear', 'tilt'], tall: 160,
    palette: { base: '#FBFAF4', shade: '#E4E1D6', ear: '#F7B9C4', wood: '#C9A06A', mortar: '#A97C50', rice: '#FFFFFF' },
    build: (h, c) =>
      h.shadow(100, 188, 56) +
      h.part('tail', h.circle(56, 160, 10, c.base), [60, 160]) +
      h.part('leg-back', h.foot(70, 184, 13, c.shade)) +
      h.part('body', h.ellipse(78, 146, 27, 34, c.base) + h.cls(h.ellipse(86, 152, 15, 22, '#FFFFFF'), 'i')) +
      h.part('leg-front', h.foot(94, 184, 13, c.shade)) +
      /* 절구와 떡 */
      h.part('hold', h.blob('M118 150 L170 150 Q168 176 152 182 L136 182 Q120 176 118 150Z', c.mortar) + h.ellipse(144, 150, 26, 7, h.shade(c.mortar, 0.12)) +
        h.ellipse(144, 147, 18, 6, c.rice) + h.blob('M136 182 L152 182 L154 188 L134 188Z', h.shade(c.mortar, 0.08))) +
      /* 공이를 든 두 팔: 위아래로 콩콩 */
      h.part('arm-1', h.pill(124, 84, 146, 140, 9, c.wood) + h.pill(141, 128, 149, 146, 14, c.wood) +
        h.ellipse(108, 122, 7, 10, c.shade, -40) + h.ellipse(120, 112, 7, 9.5, c.base, -40), [96, 122]) +
      h.part('head',
        h.part('ear-l', h.ellipse(66, 56, 8.5, 26, c.base, -14) + h.ellipse(66, 58, 4, 17, c.ear, -14), [70, 78]) +
        h.part('ear-r', h.ellipse(86, 50, 8.5, 27, c.base, 10) + h.ellipse(86, 52, 4, 18, c.ear, 10), [84, 74]) +
        h.ellipse(82, 92, 27, 24, c.base) +
        h.face({ eyes: [[78, 92], [94, 92]], r: 4.6, blush: [[70, 103, 5.4], [101, 102, 5]], mouth: [87, 104, 'w'], puff: [118, 98] }) + h.anchor(84, 20), [80, 112])
  });

  D({
    id: 'gyeonwoo', name: '견우·직녀 별', theme: 'space',
    rarity: 'rare', size: 0.14, habitat: 'space', move: 'float', idle: ['pulse', 'bob', 'spin'], tall: 116,
    palette: { base: '#FFD58A', vega: '#CFE3FF', bridge: '#C9D6FF', heart: '#FF9AA2' },
    build: (h, c) =>
      h.part('body',
        /* 둘을 잇는 오작교: 점점이 놓인 작은 다리 */
        h.line('M40 156 Q100 126 160 156', c.bridge, 3, 0.8) + h.spots([[52, 150, 3.2], [70, 143, 3.2], [88, 139, 3.2], [112, 139, 3.2], [130, 143, 3.2], [148, 150, 3.2]], c.bridge) +
        h.star(64, 112, 38, 20, c.base, 9) + h.star(138, 110, 36, 19, c.vega, 9) +
        h.blob('M101 82 Q94 72 100 70 Q104 69 105 74 Q106 69 110 70 Q116 72 109 82 L105 88Z', c.heart)) +
      h.part('head',
        h.face({ eyes: [[57, 113], [71, 113]], r: 4, blush: [[50, 123, 4.4], [78, 123, 4.4]], mouth: [64, 123, 'smile'] }) +
        h.face({ eyes: [[131, 111], [145, 111]], r: 4, blush: [[124, 121, 4.4], [152, 121, 4.4]], mouth: [138, 121, 'smile'], puff: [176, 112] }) + h.anchor(104, 50), [100, 130])
  });
})();
