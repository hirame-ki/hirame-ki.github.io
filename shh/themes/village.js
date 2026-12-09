/* 테마: 시골 할머니댁 (PRD 3-1, 5-4)
   배경: 가을 시골 — 기와집·돌담·장독대, 감나무, 평상, 계단 논과 허수아비. 시끄러우면 먹구름과 소나기가 온다. */
(function () {
  'use strict';

  /* ───────── 배경 (6-3: 하늘 → 먼 배경 → 가까운 배경 / 앞쪽 장독·볏짚) ─────────
     2026-12-08 새 그림(사용자 「B로 사파리부터」 뒤 나머지 테마도): 펜 선 없이 Shh.art.brush로 덩어리마다 세 톤.
     가을 시골 — 겹겹 둥근 산, 단풍 든 뒷동산과 초가 두 채, 누렇게 익어 가는 계단 논과 허수아비, 돌담,
     기와집(서까래·막새·툇마루·댓돌 위 고무신), 장독대, 평상과 감 소쿠리, 고추 말리는 멍석, 감나무와 코스모스.
     해는 왼쪽 위(친구 명암과 같은 쪽). 자리(용마루·감나무 가지·돌담 위, 앞 장독·볏짚 더미)는 예전과 같다 */
  function draw() {
    const K = Shh.art.brush('vi', 1209);
    const { R, shift, P, E, C, G, smooth, ridge, blobPts, tone, tone3, limb, tuft, flower, cloud } = K;
    const RT = (x, y, w, h, fill, rx, a) => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '"' + (rx ? ' rx="' + rx + '"' : '') + ' fill="' + fill + '"' + (a ? ' ' + a : '') + '/>';
    const LN = (d, col, w, a) => '<path d="' + d + '" fill="none" stroke="' + col + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"' + (a ? ' ' + a : '') + '/>';
    const along = (pts, x) => {   // 꺾은선 능선에서 x 자리의 높이
      for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const a = pts[i - 1], b = pts[i], t = (x - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * t; }
      return pts[pts.length - 1][1];
    };
    const CLOUD = ['#FFFDF8', '#F1E6DA', '#FFFFFF'];
    const STONE = [['#E6E1D6', '#CBC4B6', '#ABA293'], ['#E1DDD3', '#C3BEB2', '#A39D90'], ['#EADFCB', '#D1C3A9', '#B1A288']];
    const JAR = [['#A06A4D', '#7C4D37', '#5D3727'], ['#966250', '#704536', '#523225'], ['#A8724F', '#86573E', '#653D2B']];   // 옹기: 빛·기본·그늘
    const BARK = ['#9C7758', '#765741'];
    const WOOD = ['#C49A6C', '#A77B52', '#83603F'];
    const GRASS = ['#9DC274', '#76A15A'], TALL = ['#8FBB6B', '#6A9A51'];

    /* 옹기: 어깨가 넓고 밑이 좁다. 왼쪽 위가 빛, 배에 손으로 그은 물결 무늬 */
    const jar = (x, y, s, col) => {
      const body = 'M-24 -64 C-50 -56 -52 -20 -30 0 L30 0 C52 -20 50 -56 24 -64Z';
      return G(K.clip(body, P(body, col[2]) + P(body, col[1], 'transform="translate(-7 -3)"') + E(-27, -38, 6, 15, col[0], 'opacity=".8"') +
          LN('M-46 -34 q8 -6 16 0 t16 0 t16 0 t16 0 t16 0 t16 0', col[0], 2.2, 'opacity=".55"')) +
        E(0, -64, 26, 7, col[2]) + E(0, -69, 30, 9, col[1]) + E(-3, -71, 25, 6.5, col[0]) + E(0, -78, 8, 4.5, col[1]) + E(-1.5, -79.5, 5.5, 2.6, col[0]),
      'transform="translate(' + x + ' ' + y + ') scale(' + s + ')"');
    };
    /* 감: 오른쪽 아래가 살짝 그늘, 왼쪽 위에 윤, 꼭지는 네 갈래 */
    const kam = (x, y, r) => {
      const q = r * 0.42, cy = y - r + 2;
      return C(x, y, r, '#E2742A') + C(x - r * 0.16, y - r * 0.18, r * 0.82, '#F18D3A') + C(x - r * 0.38, y - r * 0.38, r * 0.22, '#FFD09A') +
        P('M' + x + ' ' + (cy - q) + 'L' + (x + q * 0.35) + ' ' + (cy - q * 0.3) + 'L' + (x + q) + ' ' + cy + 'L' + (x + q * 0.35) + ' ' + (cy + q * 0.3) + 'L' + x + ' ' + (cy + q) +
          'L' + (x - q * 0.35) + ' ' + (cy + q * 0.3) + 'L' + (x - q) + ' ' + cy + 'L' + (x - q * 0.35) + ' ' + (cy - q * 0.3) + 'Z', '#5C7A3A');
    };

    /* ── 하늘: 맑은 가을 하늘, 아래로 갈수록 따뜻한 크림색. 해는 왼쪽 위 ── */
    const sky = K.linear('sky', [[0, '#BCDCEB'], [0.38, '#D8EAEA'], [0.64, '#F4EEDA'], [1, '#FAE8CB']]);
    const glow = K.radial('glow', [[0, '#FFF8E2', 0.95], [0.3, '#FFF1D0', 0.55], [0.62, '#F8EBD2', 0.2], [1, '#F8EBD2', 0]]);
    const haze = K.linear('haze', [[0, '#F2F1E4', 0], [0.6, '#F2F1E4', 0.5], [1, '#F2F1E4', 0.12]]);
    const yard = K.linear('yard', [[0, '#EAD4A3'], [1, '#E1C68F']]);
    const eave = K.linear('eave', [[0, '#3E3229', 0.4], [1, '#3E3229', 0]]);
    K.defs.push('<linearGradient id="' + K.id('roof') + '" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#717E8F"/><stop offset=".55" stop-color="#5F6B7B"/><stop offset="1" stop-color="#535E6D"/></linearGradient>');

    let back = '<rect width="1920" height="1080" fill="' + sky + '"/>' +
      C(660, 190, 360, glow) + C(660, 190, 76, '#FFF2CF') + C(656, 186, 60, '#FFFBEC') +
      cloud(1040, 150, 250, 76, 120, CLOUD) + cloud(1560, 262, 210, 62, 96, CLOUD) + cloud(110, 330, 190, 56, 140, CLOUD, 0.8) +
      G([[0, 0], [34, 14], [62, -6], [92, 20], [24, 38]].map((p) => '<path d="M' + (1120 + p[0] - 9) + ' ' + (290 + p[1] - 4) + ' q5 -3 9 4 q4 -7 9 -4" fill="none" stroke="#7E8C82" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>').join(''), 'data-flock="82"');

    /* ── 겹겹 둥근 산: 멀수록 푸르고 연하게, 능선 위는 해를 받아 살짝 밝다 ── */
    const m1 = [[-20, 440], [130, 400], [280, 418], [440, 370], [600, 398], [760, 382], [920, 408], [1080, 374], [1240, 402], [1400, 362], [1580, 392], [1740, 372], [1940, 398]];
    back += P(ridge(m1), '#D3E1DC') + P(ridge(shift(m1, 0, 7)), '#C7D8D3');
    const m2 = [[-20, 494], [170, 460], [350, 480], [530, 442], [710, 468], [900, 448], [1100, 476], [1300, 452], [1500, 480], [1700, 450], [1940, 468]];
    back += P(ridge(m2), '#BFD4C8') + P(ridge(shift(m2, 0, 7)), '#B2CABD') + RT(0, 420, 1920, 160, haze);

    /* ── 뒷동산: 둥근 나무 꼭대기가 이어진 숲, 군데군데 단풍. 기슭에 초가 두 채 ── */
    const hb = [[-20, 552], [200, 534], [420, 546], [640, 526], [860, 540], [1080, 524], [1300, 538], [1520, 522], [1740, 536], [1940, 526]];
    let crowns = '', lit = '';
    for (let x = -10; x < 1940; x += R(24, 38)) {
      const y = along(hb, x) + 4, r = R(13, 22), k = R(0, 1);
      const c = k < 0.08 ? ['#CFC37A', '#DCD08E'] : k < 0.14 ? ['#CFA47C', '#DCB48E'] : ['#9EBF8E', '#AFCC9E'];
      crowns += C(x, y - r * 0.4, r, c[0]);
      lit += C(x - r * 0.18, y - r * 0.56, r * 0.9, c[1]);
    }
    back += G(lit) + G(crowns) + P(ridge(hb), '#9EBF8E');
    const hut = (x, y, s) => G(RT(-15, -16, 30, 16, '#EFE1C2') + RT(-15, -16, 5, 16, '#F8EFDA') + RT(-4, -12, 8, 12, '#9E7550') +
      P('M-22 -13 Q-20 -34 0 -36 Q20 -34 22 -13 Q0 -9 -22 -13Z', '#D2AC5A') + P('M-22 -13 Q-20 -34 0 -36 Q-7 -30 -10 -12Z', '#E3C176') +
      P('M-22 -13 Q0 -9 22 -13 L22 -10 Q0 -5 -22 -10Z', '#B48F45'), 'transform="translate(' + x + ' ' + y + ') scale(' + s + ')"');
    back += hut(870, 549, 1) + hut(924, 553, 0.8);

    /* ── 계단 논: 멀수록 연두, 가까울수록 금빛. 논둑은 풀색 줄, 가까운 논에는 벼 포기 줄 ── */
    [[556, '#D6D48C'], [574, '#D5CC74'], [598, '#DAC865'], [628, '#DFC259'], [664, '#E4BD4F']].forEach((t, i) => {
      const y = t[0], pts = [[-20, y + 2], [300, y - 4], [640, y + 3], [980, y - 3], [1320, y + 2], [1660, y - 4], [1940, y + 1]];
      back += P(ridge(pts), t[1]);
      for (let k = 1; k <= i - 1; k++) back += LN(smooth(shift(pts, 0, k * (8 + i * 3)), false), '#C2A044', 3 + i * 0.4, 'stroke-dasharray="1.5 ' + (7 + i * 2) + '" opacity=".75"');
      back += LN(smooth(pts, false), '#A9B262', 4.5) + LN(smooth(shift(pts, 0, -2.5), false), '#E6E4A8', 1.6, 'opacity=".9"');
    });

    /* ── 허수아비: 논 가운데서 천천히 흔들린다(바닥 가운데가 축) ── */
    const scare = (x, y) => {
      const shirt = 'M' + (x - 40) + ' ' + (y - 100) + ' L' + (x + 40) + ' ' + (y - 100) + ' L' + (x + 33) + ' ' + (y - 44) + ' L' + (x - 33) + ' ' + (y - 44) + 'Z';
      const hand = (sx) => P('M' + (x + sx * 50) + ' ' + (y - 92) + ' l' + (sx * 20) + ' -9 l' + (sx * -5) + ' 8 l' + (sx * 19) + ' 2 l' + (sx * -19) + ' 5 l' + (sx * 6) + ' 9Z', '#E3C46C');
      let fringe = 'M' + (x - 33) + ' ' + (y - 46);
      for (let i = 0; i < 11; i++) fringe += ' l3 ' + (i % 2 ? -8 : 10) + ' l3 ' + (i % 2 ? 8 : -10);
      return tone(limb([x, y], [x, y - 60], [x, y - 118], 10, 8), WOOD[1], WOOD[2], -2, 0) +
        tone(limb([x - 56, y - 86], [x, y - 88], [x + 56, y - 86], 8, 8), WOOD[1], WOOD[2], 0, 2) +
        hand(-1) + hand(1) + P(fringe + 'Z', '#E3C46C') +
        tone(shirt, '#8BAFCB', '#6C90AE', -5, 3) +
        P('M' + (x - 40) + ' ' + (y - 100) + ' L' + (x - 58) + ' ' + (y - 76) + ' L' + (x - 44) + ' ' + (y - 70) + ' L' + (x - 36) + ' ' + (y - 84) + 'Z', '#7FA3C1') +
        P('M' + (x + 40) + ' ' + (y - 100) + ' L' + (x + 58) + ' ' + (y - 76) + ' L' + (x + 44) + ' ' + (y - 70) + ' L' + (x + 36) + ' ' + (y - 84) + 'Z', '#6C90AE') +
        RT(x + 8, y - 72, 14, 14, '#E8B86C', 2, 'transform="rotate(8 ' + (x + 15) + ' ' + (y - 65) + ')"') +
        P('M' + (x - 12) + ' ' + (y - 100) + ' L' + x + ' ' + (y - 88) + ' L' + (x + 12) + ' ' + (y - 100) + 'Z', '#F2E2BE') +
        C(x, y - 118, 21, '#E5CF9F') + C(x - 3, y - 121, 19, '#F4E5C2') +
        C(x - 7, y - 118, 2.6, '#5A4636') + C(x + 8, y - 118, 2.6, '#5A4636') + LN('M' + (x - 5) + ' ' + (y - 110) + ' Q' + (x + 1) + ' ' + (y - 105) + ' ' + (x + 7) + ' ' + (y - 110), '#5A4636', 2.4) +
        C(x - 12, y - 111, 4, '#F2A48C', 'opacity=".5"') + C(x + 13, y - 111, 4, '#F2A48C', 'opacity=".5"') +
        E(x, y - 132, 42, 9, '#CF9A3C') + E(x - 4, y - 134, 37, 6.5, '#E4B455') +
        P('M' + (x - 20) + ' ' + (y - 133) + ' Q' + (x - 18) + ' ' + (y - 158) + ' ' + x + ' ' + (y - 160) + ' Q' + (x + 18) + ' ' + (y - 158) + ' ' + (x + 20) + ' ' + (y - 133) + 'Z', '#D9A441') +
        P('M' + (x - 20) + ' ' + (y - 133) + ' Q' + (x - 18) + ' ' + (y - 158) + ' ' + x + ' ' + (y - 160) + ' Q' + (x - 8) + ' ' + (y - 150) + ' ' + (x - 10) + ' ' + (y - 133) + 'Z', '#E7BD5E') +
        RT(x - 20, y - 141, 40, 7, '#B5452F', 2);
    };
    back += G(scare(700, 668), 'data-sway="5,2"');

    /* ── 돌담: 둥근 돌 두 줄. 윗줄 돌 위가 새가 앉는 자리(zones.roof의 760,682) ── */
    const wall = (x0, x1, top) => {
      let s = RT(x0, top + 8, x1 - x0, 64, '#A99D89');
      [[top + 47, 0], [top + 16, 28]].forEach((row) => {
        for (let x = x0 + row[1]; x < x1 + 20; x += R(50, 60)) {
          const rx = R(24, 31), ry = R(13, 16), col = STONE[Math.floor(R(0, 2.999))];
          s += tone3(blobPts(x, row[0] + R(-1.5, 1.5), rx, ry, 9, 0.08), col, [-rx * 0.16, -ry * 0.3], [-rx * 0.08, -ry * 0.2]);
        }
      });
      return s;
    };
    back += wall(-20, 1112, 682) + tone3(blobPts(760, 691, 36, 12, 9, 0.04), STONE[0], [-5, -4], [-3, -3]) + wall(1790, 1950, 682);

    /* ── 마당 ── */
    back += P(ridge([[-20, 746], [400, 740], [800, 748], [1200, 742], [1600, 748], [1940, 740]]), yard) +
      P(ridge([[-20, 752], [400, 746], [800, 754], [1200, 748], [1600, 754], [1940, 746]], 762), '#D9BD86', 'opacity=".5"') +
      P(ridge([[-20, 1000], [500, 978], [1300, 1010], [1940, 982]]), '#DFC28A');

    /* ── 기와집: 굴뚝과 연기, 기단, 기둥·창호, 툇마루, 서까래, 기와 지붕(막새·추녀·용마루) ── */
    back += tone('M1858 612 L1898 612 L1898 752 L1858 752Z', '#CFC5B2', '#AEA391', -5, 0) +
      LN('M1858 644 L1898 644 M1858 676 L1898 676 M1858 708 L1898 708 M1858 740 L1898 740 M1876 612 L1876 644 M1886 644 L1886 676 M1870 676 L1870 708 M1884 708 L1884 740', '#B4A994', 2) +
      P('M1850 614 Q1878 596 1906 614 L1902 620 L1854 620Z', '#5F6B7B') + P('M1850 614 Q1878 596 1906 614 L1898 611 Q1878 602 1858 611Z', '#7A8798');
    back += G(C(1878, 574, 16, '#FFFFFF') + C(1892, 554, 12, '#FFFFFF') + C(1882, 534, 9, '#FFFFFF'), 'data-rise="7" data-over');
    back += RT(1112, 748, 676, 8, '#E4DFD4', 3) + RT(1112, 756, 676, 26, '#CBC4B6') + RT(1112, 778, 676, 4, '#B9B1A2') +
      LN([1196, 1280, 1364, 1448, 1532, 1616, 1700].map((x) => 'M' + x + ' 760 L' + x + ' 778').join(' '), '#B4AC9D', 2);
    back += RT(1146, 736, 608, 14, '#6E5139') + [1160, 1300, 1440, 1590, 1726].map((x) => RT(x, 736, 14, 14, WOOD[2])).join('');
    back += RT(1150, 588, 600, 140, '#F3E8D0') + RT(1150, 700, 600, 26, '#B88E62') + RT(1150, 700, 600, 4, '#CDA477');
    const lattice = (x, y, w, h) => {
      let d = '';
      for (let lx = x + 10; lx < x + w - 4; lx += 10) d += 'M' + lx + ' ' + y + ' L' + lx + ' ' + (y + h) + ' ';
      [0.12, 0.5, 0.88].forEach((f) => { const yy = y + h * f; for (let k = -1; k <= 1; k++) d += 'M' + x + ' ' + (yy + k * 4) + ' L' + (x + w) + ' ' + (yy + k * 4) + ' '; });
      return RT(x - 5, y - 5, w + 10, h + 10, WOOD[1], 3) + RT(x, y, w, h, '#FBF4E2') + LN(d, '#BE996F', 1.6) + RT(x - 5, y - 5, w + 10, 3, WOOD[0], 2);
    };
    back += lattice(1196, 612, 124, 76) + lattice(1380, 606, 74, 124) + lattice(1460, 606, 74, 124) + lattice(1588, 612, 124, 76) +
      C(1449, 668, 2.6, '#7A5A3E') + C(1465, 668, 2.6, '#7A5A3E');
    back += [1150, 1346, 1548, 1732].map((x) => tone('M' + x + ' 580 L' + (x + 18) + ' 580 L' + (x + 18) + ' 738 L' + x + ' 738Z', WOOD[1], WOOD[2], -4, 0) + RT(x, 580, 4, 158, WOOD[0])).join('');
    back += RT(1136, 724, 628, 14, '#D6A876', 4) + RT(1136, 724, 628, 4, '#E5BE8E', 2) + RT(1136, 734, 628, 4, '#A97B4F') +
      LN([1188, 1240, 1292, 1344, 1396, 1448, 1500, 1552, 1604, 1656, 1708].map((x) => 'M' + x + ' 729 L' + x + ' 734').join(' '), '#B98A5A', 1.6);
    back += RT(1142, 572, 616, 16, WOOD[1], 3) + RT(1142, 572, 616, 4, WOOD[0], 2) + RT(1142, 588, 616, 32, eave);
    let rafters = '';
    for (let x = 1076; x <= 1826; x += 25) { const u = (x - 1056) / 788, y = 582 + 72 * u * (1 - u); rafters += C(x, y, 5, '#B98E62') + C(x - 1, y - 1, 3.3, '#E2C49A'); }
    back += rafters;
    const roofD = 'M1056 574 Q1178 550 1224 446 Q1450 458 1676 446 Q1722 550 1844 574 Q1450 610 1056 574Z';
    let tiles = '', ends = '';
    for (let i = 0; i <= 15; i++) {
      const t = i / 15, xt = 1232 + t * 436, xb = 1074 + t * 752, u = (xb - 1056) / 788, yb = 574 + 72 * u * (1 - u);
      const d = 'M' + xt.toFixed(1) + ' 450 Q' + (xt + (xb - xt) * 0.3).toFixed(1) + ' ' + ((450 + yb) / 2 + 12).toFixed(1) + ' ' + xb.toFixed(1) + ' ' + (yb - 4).toFixed(1);
      tiles += LN(d, '#7D8A9B', 9) + LN(d, '#98A5B5', 2.4, 'transform="translate(-2.5 0)"');
      ends += C(xb, yb + 1, 8.5, '#66748A') + C(xb - 1.6, yb - 0.4, 6, '#8996A7');
    }
    back += K.clip(roofD, P(roofD, 'url(#' + K.id('roof') + ')') + tiles) + LN('M1058 576 Q1450 612 1842 576', '#47515E', 6) + ends;
    back += LN('M1228 448 Q1182 548 1060 572', '#4B5664', 13) + LN('M1672 448 Q1718 548 1840 572', '#4B5664', 13) +
      LN('M1225 444 Q1179 543 1058 566', '#6E7B8C', 3.5) + LN('M1675 444 Q1721 543 1842 566', '#6E7B8C', 3.5) +
      LN('M1062 572 q-12 2 -18 -9', '#4B5664', 11) + LN('M1838 572 q12 2 18 -9', '#4B5664', 11);
    back += LN('M1216 460 Q1450 472 1684 460', '#E6E0D3', 5) + LN('M1214 450 Q1450 462 1686 450', '#4A5361', 20) + LN('M1216 443 Q1450 455 1684 443', '#6C7786', 4) +
      C(1210, 446, 13, '#56616F') + C(1206, 442, 8.5, '#7C8898') + C(1690, 446, 13, '#56616F') + C(1686, 442, 8.5, '#7C8898');
    /* 댓돌과 고무신 한 켤레 */
    const shoe = (x, y) => P('M' + (x - 13) + ' ' + y + ' Q' + (x - 15) + ' ' + (y - 8) + ' ' + (x - 5) + ' ' + (y - 9) + ' L' + (x + 8) + ' ' + (y - 9) + ' Q' + (x + 15) + ' ' + (y - 7) + ' ' + (x + 14) + ' ' + y + 'Z', '#F6F7F9') + E(x + 1, y - 8, 8, 2.4, '#A9B9C9');
    back += E(1458, 794, 74, 7, '#CDB27E') + RT(1398, 776, 120, 16, '#CFC8BA', 5) + RT(1398, 776, 120, 5, '#E3DED3', 3) + shoe(1444, 780) + shoe(1474, 782);

    /* ── 장독대 ── */
    back += E(992, 776, 124, 9, '#CDB27E') + RT(884, 752, 214, 8, '#DAD3C6', 4) + RT(884, 758, 214, 16, '#BFB7A7', 4) +
      jar(930, 756, 0.86, JAR[0]) + jar(1052, 756, 1.02, JAR[1]) + jar(990, 760, 0.72, JAR[2]);

    /* ── 평상과 감 소쿠리 ── */
    back += E(746, 876, 150, 11, '#D2B680') + RT(632, 838, 14, 34, WOOD[2], 3) + RT(846, 838, 14, 34, WOOD[2], 3) +
      P('M640 800 L852 800 L872 822 L620 822Z', '#DDB07C') + LN('M684 800 L672 822 M728 800 L720 822 M772 800 L768 822 M816 800 L816 822', '#C89A66', 2) +
      RT(620, 822, 252, 18, '#B78857', 4) + RT(620, 822, 252, 4, '#CDA06F', 2) +
      E(790, 810, 38, 10, '#B88C58') + E(790, 806, 35, 8, '#D6B27C') + LN('M760 806 Q790 812 820 806 M766 802 Q790 806 814 802', '#C29A64', 1.4) +
      kam(774, 798, 10) + kam(806, 799, 9.5) + kam(790, 792, 10) + kam(786, 803, 9);

    /* ── 고추 말리는 멍석 ── */
    back += E(1322, 872, 104, 11, '#D2B680') + E(1320, 856, 96, 22, '#CFB27A') + E(1320, 853, 91, 19, '#E0C792') +
      '<ellipse cx="1320" cy="853" rx="64" ry="13" fill="none" stroke="#CDAF78" stroke-width="2"/><ellipse cx="1320" cy="853" rx="36" ry="7" fill="none" stroke="#CDAF78" stroke-width="2"/>' +
      [[1270, 852, -24], [1294, 845, 12], [1318, 858, -8], [1344, 848, 30], [1368, 856, -14], [1306, 846, 40], [1282, 861, 6], [1356, 863, -36], [1334, 840, 18]].map((p) =>
        G(P('M-12 0 Q-4 -6 12 -1 Q2 4 -12 0Z', '#D8412F') + LN('M-8 -1.5 Q0 -4 8 -1.5', '#F27058', 1.6) + LN('M-12 0 l-4 -2', '#4E7A35', 2.4), 'transform="translate(' + p[0] + ' ' + p[1] + ') rotate(' + p[2] + ')"')).join('');

    /* ── 마당 풀·돌·감잎, 담 밑 코스모스 ── */
    back += [[560, 900, 150, 14], [1180, 960, 170, 15], [300, 1010, 120, 12], [1560, 880, 120, 11]].map((p) => E(p[0], p[1], p[2], p[3], '#F1DFB6', 'opacity=".6"')).join('');
    back += [[420, 880, 9], [980, 884, 7], [1640, 990, 9], [700, 1002, 8], [1100, 930, 6], [210, 960, 7]].map((s) =>
      tone3(blobPts(s[0], s[1], s[2] * 1.5, s[2], 8, 0.08, 0.5), ['#E2CDA1', '#CDB383', '#B59C6E'], [-s[2] * 0.3, -s[2] * 0.3], [-s[2] * 0.15, -s[2] * 0.2])).join('');
    back += [[540, 904, 20, '#E0763A'], [1180, 944, -30, '#E0A63C'], [300, 1012, 10, '#D9553E'], [880, 968, 60, '#E0763A'], [1460, 902, -50, '#D9553E'], [640, 1040, 30, '#E0A63C'], [1700, 862, 15, '#E0763A']]
      .map((f) => P('M-11 0 Q-3 -7 11 0 Q-3 7 -11 0Z', f[3], 'transform="translate(' + f[0] + ' ' + f[1] + ') rotate(' + f[2] + ')"')).join('');
    back += [[60, 774, 0.8], [470, 768, 0.7], [1100, 792, 0.8], [1860, 770, 0.9], [240, 930, 0.9], [1050, 960, 1], [1560, 930, 0.8], [640, 756, 0.6], [860, 760, 0.6]].map((t) => tuft(t[0], t[1], t[2], GRASS)).join('');
    const cosmos = (x, y, h, col) => LN('M' + x + ' ' + y + ' Q' + (x - 4) + ' ' + (y - h * 0.5) + ' ' + (x + 2) + ' ' + (y - h), '#7FA35A', 2) + flower(x + 2, y - h, 7, col, '#F2C94C');
    back += [[488, 750, 54, '#F3A6C2'], [504, 752, 72, '#FFFFFF'], [522, 750, 46, '#E9739E'], [542, 752, 64, '#F3A6C2'], [562, 750, 44, '#FFFFFF'], [580, 752, 58, '#E9739E'],
      [40, 750, 50, '#FFFFFF'], [58, 752, 66, '#F3A6C2'], [78, 750, 44, '#E9739E'], [96, 752, 60, '#FFFFFF']].map((c) => cosmos(c[0], c[1], c[2], c[3])).join('');

    /* ── 감나무: 오른쪽 가지 끝(452,504)은 참새·까치가 앉는 자리. 잎 덩어리와 윗가지는 함께 흔들린다 ── */
    back += E(332, 828, 132, 12, '#D5BA85') + tone(limb([322, 830], [314, 660], [338, 472], 48, 24), BARK[0], BARK[1], -5, 0) +
      [[[334, 570], [420, 522], [496, 500], 19, 7], [[330, 632], [268, 598], [204, 586], 16, 6]].map((l) => tone(limb(l[0], l[1], l[2], l[3], l[4]), BARK[0], BARK[1], -l[3] * 0.3, 0)).join('') +
      LN('M318 760 q8 -6 14 0 M314 700 q7 -5 13 0 M322 640 q6 -4 12 0 M330 560 q5 -4 11 0', '#6A4D39', 2.4);
    /* 잎 지붕: 둥근 잎 뭉치를 뒤(짙게)→앞(밝게)으로 겹친다. 뭉치마다 왼쪽 위 빛 테, 오른쪽 아래 그늘 */
    const LEAF = { d: ['#86A85E', '#6A8B47', '#506D35'], m: ['#B0C874', '#8EAA57', '#6E8B41'], y: ['#D3DE8E', '#B6C66A', '#96A84F'] };
    const bub = (x, y, r, col) => C(x, y, r, col[2]) + C(x - r * 0.1, y - r * 0.14, r * 0.83, col[0]) + C(x - r * 0.03, y - r * 0.05, r * 0.86, col[1]);
    let crown = [[[338, 488], [298, 410], [244, 350], 15, 6], [[340, 478], [392, 402], [440, 340], 14, 5], [[338, 474], [342, 384], [350, 300], 14, 6]]
      .map((l) => tone(limb(l[0], l[1], l[2], l[3], l[4]), BARK[0], BARK[1], -l[3] * 0.3, 0)).join('');
    crown += [[250, 296, 66, 'd'], [432, 298, 64, 'd'], [342, 214, 72, 'd'], [176, 372, 54, 'd'], [498, 376, 52, 'd'], [290, 160, 50, 'd'], [402, 166, 52, 'd'],
      [214, 250, 56, 'm'], [466, 246, 54, 'm'], [340, 282, 70, 'm'], [262, 352, 62, 'm'], [424, 350, 62, 'm'], [148, 424, 46, 'm'], [532, 424, 44, 'm'], [344, 156, 48, 'm'],
      [208, 432, 52, 'y'], [300, 424, 60, 'm'], [392, 430, 58, 'y'], [474, 440, 48, 'm'], [340, 364, 58, 'm'], [248, 206, 46, 'y'], [434, 206, 46, 'm']]
      .map((c) => bub(c[0], c[1], c[2], LEAF[c[3]])).join('');
    crown += [[196, 446], [270, 380], [330, 470], [404, 430], [486, 418], [300, 280], [380, 330], [452, 286], [242, 316], [356, 214], [214, 372], [462, 356], [300, 404], [410, 196], [262, 206]]
      .map((p, i) => kam(p[0], p[1], 15 - (i % 3))).join('');
    back += G(crown, 'data-sway="5,1" data-pivot="340 470"');

    /* ── 앞쪽 장독과 볏짚 더미: 친구들이 빼꼼 내다보는 자리(hides) ── */
    let front = E(292, 1086, 280, 22, '#CDB07B') + jar(150, 1090, 2.5, JAR[1]) + jar(430, 1096, 2.3, JAR[2]) + jar(292, 1100, 3, JAR[0]);
    const stackD = 'M1540 1080 C1528 968 1610 884 1712 878 C1814 884 1896 968 1884 1080Z';
    let straw = '';
    for (let i = 0; i <= 24; i++) {
      const x0 = 1548 + i * 13.5, top = 1712 + (x0 - 1712) * 0.3;
      straw += LN('M' + x0.toFixed(1) + ' 1082 Q' + (x0 + (x0 - 1712) * 0.08).toFixed(1) + ' 970 ' + top.toFixed(1) + ' 884', i % 2 ? '#B98F3F' : '#F1D88F', 3, 'opacity=".55"');
    }
    front += E(1712, 1080, 200, 16, '#C9AA72') +
      K.clip(stackD, P(stackD, '#E2BE63') + P('M1712 878 C1814 884 1896 968 1884 1080 L1790 1080 C1800 980 1770 900 1712 878Z', '#C79E48') +
        P('M1540 1080 C1528 968 1610 884 1712 878 C1650 890 1574 970 1572 1080Z', '#F0D584') + straw +
        LN('M1590 958 Q1712 988 1834 958', '#A57532', 9) + LN('M1590 954 Q1712 984 1834 954', '#C99A4E', 3) +
        LN('M1560 1030 Q1712 1064 1864 1030', '#A57532', 9) + LN('M1560 1026 Q1712 1060 1864 1026', '#C99A4E', 3)) +
      P('M1688 886 Q1712 840 1736 886Z', '#D9B35A') + P('M1688 886 Q1704 852 1712 842 Q1706 862 1704 886Z', '#EBCB78') + LN('M1712 842 l-6 -10 M1712 842 l2 -12 M1712 842 l8 -9', '#D9B35A', 2.4);
    front += tuft(30, 1076, 2.2, TALL, 'data-sway="4,3"') + tuft(560, 1080, 1.8, GRASS, 'data-sway="4.4,3"') + tuft(1500, 1076, 2, GRASS, 'data-sway="3.8,3"') +
      tuft(1900, 1080, 2.2, TALL, 'data-sway="4.2,3"') + tuft(900, 1084, 1.5, GRASS, 'data-sway="4,4"');

    return { defs: K.defs.join(''), back, front };
  }

  Shh.defineTheme({
    id: 'village', name: '시골 할머니댁', desc: '병아리, 송아지와 삽살개',
    zones: {
      ground: { y: [0.77, 0.9] },
      /* 새가 앉는 자리: 기와 용마루 셋, 감나무 가지 둘, 돌담, 장독 뚜껑 둘, 평상 (12-09 늘림, 앉은 새는 4마리까지) */
      roof: { points: [[1310, 444], [1590, 444], [452, 504], [760, 682], [1450, 446], [232, 594], [1040, 680], [934, 690], [660, 806]], depth: 0.82, max: 4 },
      sky: { y: [0.08, 0.36] }
    },
    hides: [{ x: 290, top: 905, w: 360 }, { x: 1712, top: 925, w: 300 }],
    draw,
    weather: 'shower', sign: 'gate', confetti: 'petals',
    ambient: [{ id: 'stream', vol: 60 }, { id: 'crickets', vol: 25 }],
    palette: {
      sky: ['#BCDCEB', '#F4EEDA'],
      far: ['#BFD4C8', '#9EBF8E'],
      near: ['#DAC865', '#8FAB59'],
      floor: '#EAD4A3',
      dust: '#F3E5C4',   // 발밑 먼지(움직임 자국)
      accent: '#F28C38'
    }
  });

  /* ───────── 시골 할머니댁 12종 (3-2) ───────── */
  const D = Shh.defineSpecies;
  const DARK_RING = '#6A6878';

  D({
    id: 'chick', name: '병아리', theme: 'village',
    rarity: 'common', size: 0.045, habitat: 'ground', move: 'hop', idle: ['peck', 'wing', 'tilt'], tall: 118,
    palette: { base: '#FFD95A', shade: '#F2BE3A', belly: '#FFEB9C', beak: '#F28C38' },
    build: (h, c, kit) => kit.bird(c, {
      body: [94, 152, 33, 29], shadow: 36,
      tail: h.blob('M66 148 Q50 138 54 126 Q66 130 74 142Z', c.shade),
      wing: h.blob('M70 150 Q72 132 92 136 Q100 152 84 164 Q72 162 70 150Z', c.shade),
      wingPivot: [90, 140],
      legFill: c.beak,
      head: {
        at: [110, 108, 30, 28],
        back: h.blob('M104 82 Q100 68 110 70 Q112 62 120 70 Q128 70 122 84Z', c.base),
        beak: { s: 0.85, fill: c.beak, dx: 0.6, dy: 0.42 }
      }
    })
  });

  D({
    id: 'hen', name: '암탉', theme: 'village',
    rarity: 'common', size: 0.075, habitat: 'ground', move: 'walk', idle: ['peck', 'tail', 'wing'], tall: 134,
    palette: { base: '#D99A5B', belly: '#F7E3C0', comb: '#E5533D', beak: '#F2B03D' },
    build: (h, c, kit) => kit.bird(c, {
      body: [92, 148, 38, 32], bodyDeg: -6, legFill: c.beak,
      tail: h.blob('M62 146 Q32 134 36 96 Q50 98 56 112 Q58 94 74 98 Q78 122 82 140Z', c.shade), tailPivot: [66, 140],
      wing: h.blob('M66 148 Q70 126 96 132 Q106 152 88 166 Q70 164 66 148Z', c.shade), wingPivot: [92, 136],
      head: {
        at: [118, 100, 26, 25],
        back: h.blob('M104 82 Q101 62 112 68 Q116 55 124 68 Q135 62 132 82Z', c.comb),   // 볏
        front: h.ellipse(135, 122, 5, 8, c.comb),                                           // 턱볏
        beak: { s: 0.9, fill: c.beak }
      }
    })
  });

  D({
    id: 'duck', name: '오리', theme: 'village',
    rarity: 'common', size: 0.07, habitat: 'ground', move: 'walk', waddle: true, idle: ['tail', 'tilt', 'wing'], tall: 124,   // 뒤뚱뒤뚱 걷기
    palette: { base: '#FFFAF0', shade: '#E9DDC8', belly: '#FFFDF8', bill: '#F2A03D' },
    build: (h, c, kit) => kit.bird(c, {
      body: [90, 152, 40, 27], bodyDeg: -4, legFill: c.bill, legs: [84, 104], legW: 5,
      tail: h.blob('M56 150 Q34 138 40 116 Q56 122 70 142Z', c.base), tailPivot: [60, 146],
      wing: h.blob('M64 152 Q70 132 98 138 Q106 156 88 168 Q68 168 64 152Z', c.shade), wingPivot: [92, 142],
      bodyMark: h.blob('M104 152 Q100 120 112 104 L136 110 Q128 132 130 154Z', c.base),   // 목
      head: {
        at: [124, 98, 24, 23], mouth: false, blush: 'left', puff: [174, 112],
        /* 넓적한 부리 */
        front: h.blob('M139 107 Q158 105 164 111 Q161 119 139 118 Q135 112 139 107Z', c.bill)
      }
    })
  });

  D({
    id: 'sparrow', name: '참새', theme: 'village',
    rarity: 'common', size: 0.048, habitat: 'roof', move: 'fly', forage: 'hop', idle: ['tilt', 'wing', 'peck'], tall: 116,
    palette: { base: '#B98A5A', belly: '#F3E6D0', cap: '#8A5A33', dark: '#4A3A32' },
    build: (h, c, kit) => kit.bird(c, {
      body: [94, 152, 31, 28], shadow: 32, legFill: '#C99A76',
      tail: h.blob('M68 152 Q46 154 36 142 Q52 134 74 142Z', c.cap),
      wing: h.blob('M70 150 Q74 130 94 136 Q102 154 86 166 Q72 164 70 150Z', c.cap) + h.stripes(['M76 146 Q84 142 92 146', 'M76 154 Q84 150 90 154'], c.belly, 3),
      wingPivot: [90, 138],
      head: {
        at: [110, 108, 28, 27],
        mark: h.ellipse(118, 114, 20, 16, c.belly) + h.blob('M86 98 Q90 78 111 79 Q130 80 135 97 Q111 88 86 98Z', c.cap) + h.ellipse(124, 129, 7.5, 4.6, c.dark),
        beak: { s: 0.8, fill: c.dark }
      }
    })
  });

  D({
    id: 'cat', name: '고양이', theme: 'village',
    rarity: 'common', size: 0.07, habitat: 'ground', move: 'walk', idle: ['tail', 'ear', 'tilt'], tall: 138,
    palette: { base: '#F0A857', belly: '#FFF3DC', stripe: '#D98A3C', ear: '#F7C6B8' },
    build: (h, c, kit) => kit.critter(c, {
      tail: h.limb('M72 178 C40 184 28 156 42 136 C50 124 62 130 58 140', c.base, 11) + h.line('M49 128 C56 126 61 132 58 140', c.stripe, 11),
      tailPivot: [72, 176],
      bodyMark: h.stripes(['M68 140 Q75 135 83 138', 'M66 152 Q74 147 84 150'], c.stripe, 4.4),
      head: {
        at: [112, 102, 36, 31],
        ears: [{ x: 88, y: 78, type: 'pointy-soft', s: 0.95, inner: c.ear, deg: -16 }, { x: 136, y: 74, type: 'pointy-soft', s: 0.95, inner: c.ear, deg: 14 }],
        mark: h.stripes(['M104 73 Q105 80 104 87', 'M114 71 Q115 79 114 87', 'M124 73 Q125 80 124 87'], c.stripe, 4) + h.ellipse(117, 119, 19, 12, c.belly),
        nose: { r: 2.6, dy: 1.5, fill: '#E58E8E' }, mouthY: 0.58,
        front: h.stripes(['M88 113 L77 110', 'M88 119 L77 121', 'M144 112 L154 108', 'M144 118 L155 119'], c.stripe, 1.9)
      }
    })
  });

  D({
    id: 'puppy', name: '바둑이 강아지', theme: 'village',
    rarity: 'common', size: 0.075, habitat: 'ground', move: 'walk', idle: ['swish', 'ear', 'tilt'], tall: 136,
    palette: { base: '#FFF6E6', shade: '#EADBC2', belly: '#FFFDF8', patch: '#B98052' },
    build: (h, c, kit) => kit.critter(c, {
      tail: h.blob('M66 172 Q44 162 48 138 Q60 142 76 162Z', c.base) + h.circle(51, 144, 6.5, c.patch), tailPivot: [70, 168],
      bodyMark: h.ellipse(78, 146, 13, 11, c.patch, -20),
      head: {
        at: [112, 104, 35, 32],
        ears: [{ x: 84, y: 86, type: 'leaf', deg: -150, s: 1.05, fill: c.patch }, { x: 140, y: 82, type: 'leaf', deg: 150, s: 1.05, fill: c.patch }],
        mark: h.ellipse(128, 106, 13, 14.5, '#D9A878') + h.ellipse(117, 122, 18, 12, c.belly),
        nose: { r: 3.2, dy: 1 }, mouthY: 0.6
      }
    })
  });

  D({
    id: 'goat', name: '염소', theme: 'village',
    rarity: 'uncommon', size: 0.13, habitat: 'ground', move: 'walk', idle: ['graze', 'ear', 'tail'], tall: 148,
    palette: { base: '#F3EBDD', shade: '#DDD0BC', belly: '#FFFDF8', horn: '#B8A78F', hoof: '#6E5A48', ear: '#F2C4B8' },
    build: (h, c, kit) => kit.quad(c, {
      body: [86, 136, 43, 27], legW: 11, hoof: c.hoof,
      tail: h.blob('M46 124 Q34 112 40 102 Q52 108 54 122Z', c.base),
      head: {
        at: [140, 88, 27, 26],
        back: h.limb('M132 68 Q127 52 117 49', c.horn, 7) + h.limb('M147 64 Q146 48 136 43', c.horn, 7),   // 작고 둥근 뿔
        ears: [{ x: 119, y: 80, type: 'leaf', s: 0.9, inner: c.ear, deg: -78 }, { x: 161, y: 76, type: 'leaf', s: 0.9, inner: c.ear, deg: 72 }],
        snout: { rx: 12, ry: 8.5, dx: 4, dy: 2, fill: c.belly }, nose: { r: 2.8, dx: 6, dy: 1.5, fill: '#E58E8E' }, mouthY: 0.64,
        front: h.blob('M139 112 Q145 130 151 112 Q145 116 139 112Z', c.shade)   // 수염
      }
    })
  });

  D({
    id: 'calf', name: '송아지', theme: 'village',
    rarity: 'uncommon', size: 0.17, habitat: 'ground', move: 'walk', idle: ['tail', 'ear', 'graze'], tall: 152,
    palette: { base: '#D9A25E', belly: '#EFC68E', muzzle: '#F8E6CA', hoof: '#6E5A48', ear: '#F2C4B8', tuft: '#8A5A33' },
    build: (h, c, kit) => kit.quad(c, {
      body: [86, 134, 46, 30], legW: 13, hoof: c.hoof,
      tail: h.limb('M42 122 Q30 140 34 158', c.shade, 5.5) + h.circle(34, 164, 6.5, c.tuft), tailPivot: [42, 122],
      head: {
        at: [142, 88, 30, 28],
        ears: [{ x: 119, y: 82, type: 'leaf', s: 1, inner: c.ear, deg: -82 }, { x: 166, y: 78, type: 'leaf', s: 1, inner: c.ear, deg: 78 }],
        mark: h.blob('M132 64 Q142 54 152 64 Q142 70 132 64Z', c.light),
        snout: { rx: 16.5, ry: 11.5, dx: 4, dy: 3, fill: c.muzzle }, mouthY: 0.74,
        front: h.spots([[142, 100.5, 1.8], [153, 100.5, 1.8]], '#B98A6A')   // 콧구멍
      }
    })
  });

  D({
    id: 'magpie', name: '까치', theme: 'village',
    rarity: 'uncommon', size: 0.07, habitat: 'roof', move: 'fly', forage: 'hop', idle: ['tail', 'tilt', 'wing'], tall: 126,
    palette: { base: '#3F3D4A', shade: '#2E2C38', belly: '#FFFDF8', blue: '#3E6FB0', bill: '#77757F' },
    build: (h, c, kit) => kit.bird(c, {
      body: [94, 148, 34, 30], legFill: '#6A6878',
      tail: h.blob('M66 146 Q24 150 0 172 Q8 180 20 176 Q48 166 76 160Z', c.base) + h.line('M58 156 Q32 162 12 174', c.blue, 4),
      tailPivot: [68, 150],
      wing: h.blob('M68 148 Q72 126 96 132 Q106 152 88 166 Q70 164 68 148Z', c.blue) + h.ellipse(84, 140, 9, 5, c.belly, -20),
      wingPivot: [92, 136],
      head: {
        at: [114, 104, 27, 26], ring: DARK_RING,
        beak: { s: 1.05, fill: c.bill }
      }
    })
  });

  D({
    id: 'jindo', name: '진돗개', theme: 'village',
    rarity: 'uncommon', size: 0.115, habitat: 'ground', move: 'walk', idle: ['swish', 'ear', 'tilt'], tall: 146,
    badges: ['천연기념물'],
    palette: { base: '#E8B36B', belly: '#FFF1D6', ear: '#F7D3B0' },
    build: (h, c, kit) => kit.quad(c, {
      body: [86, 136, 44, 27], legW: 12, hoof: c.belly,
      /* 등 위로 말려 올라간 꼬리 */
      tail: h.blob('M50 128 C22 124 16 90 40 84 C58 80 64 98 54 106 C46 106 44 114 60 120Z', c.base) + h.ellipse(40, 96, 7, 5, c.belly, -30),
      tailPivot: [52, 124],
      head: {
        at: [138, 92, 29, 27],
        ears: [{ x: 121, y: 70, type: 'pointy-soft', s: 0.9, inner: c.ear, deg: -14 }, { x: 152, y: 66, type: 'pointy-soft', s: 0.9, inner: c.ear, deg: 12 }],
        mark: h.ellipse(142, 105, 21, 12, c.belly),
        nose: { r: 3.2, dx: 5, dy: 1.5 }, mouthY: 0.62
      }
    })
  });

  D({
    id: 'sapsal', name: '삽살개', theme: 'village',
    rarity: 'rare', size: 0.11, habitat: 'ground', move: 'walk', idle: ['swish', 'tilt', 'ear'], tall: 142,
    badges: ['천연기념물'],
    palette: { base: '#A7AEBB', shade: '#8D95A4', light: '#C9CFD9', belly: '#E4E7EC' },
    build: (h, c, kit) => kit.quad(c, {
      body: [84, 138, 46, 28], legW: 14, hoof: c.light, belly: false, neck: false,
      tail: h.blob('M48 134 C18 128 14 92 38 84 C56 80 62 98 52 106 C46 112 50 122 60 126Z', c.light), tailPivot: [52, 130],
      /* 북슬북슬한 털 */
      bodyMark: h.spots([[50, 156, 10], [66, 162, 10], [84, 165, 10], [102, 162, 10], [118, 156, 10]], c.base) + h.stripes(['M58 132 Q62 140 58 148', 'M78 128 Q82 138 78 148', 'M98 130 Q102 140 98 148'], c.shade, 3.4, 0.7),
      head: {
        at: [136, 98, 33, 31],
        ears: [{ x: 108, y: 86, type: 'leaf', s: 1.15, fill: c.shade, deg: -156 }, { x: 163, y: 84, type: 'leaf', s: 1.15, fill: c.shade, deg: 152 }],
        /* 눈 위까지 내려온 앞머리 */
        mark: h.blob('M105 94 Q106 64 136 64 Q168 64 169 94 Q161 85 153 93 Q145 83 137 93 Q129 83 121 93 Q113 85 105 94Z', c.light) + h.ellipse(141, 116, 19, 12.5, c.belly),
        nose: { r: 3.4, dx: 5, dy: 2 }, mouthY: 0.66
      }
    })
  });

  D({
    id: 'ogye', name: '연산오계', theme: 'village',
    rarity: 'rare', size: 0.085, habitat: 'ground', move: 'walk', idle: ['peck', 'tail', 'wing'], tall: 136,
    badges: ['천연기념물'],
    palette: { base: '#3D3D4B', shade: '#2B2B36', belly: '#4C4C5C', comb: '#9A4F74', bill: '#7C7C8A' },
    build: (h, c, kit) => kit.bird(c, {
      body: [92, 148, 38, 32], bodyDeg: -6, legFill: '#6A6878',
      tail: h.blob('M64 148 Q26 140 28 92 Q44 92 50 108 Q50 86 68 90 Q76 118 82 140Z', c.shade) + h.stripes(['M40 104 Q46 122 62 136', 'M58 100 Q62 118 72 132'], c.belly, 3.4),
      tailPivot: [66, 140],
      wing: h.blob('M66 148 Q70 126 96 132 Q106 152 88 166 Q70 164 66 148Z', c.belly), wingPivot: [92, 136],
      head: {
        at: [118, 100, 26, 25], ring: DARK_RING,
        back: h.blob('M104 82 Q101 62 112 68 Q116 55 124 68 Q135 62 132 82Z', c.comb),
        front: h.ellipse(135, 122, 5, 8, c.comb),
        beak: { s: 0.9, fill: c.bill }
      }
    })
  });
})();
