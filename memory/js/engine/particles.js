// 특수효과 입자 (PRD 7.4). 시안의 PT 와 Renderer.fx 를 옮겼다.
// 입자 위치는 시각(t)과 효과 이름으로만 계산하므로, 같은 시각은 미리보기와 결과에서 같은 그림이 된다.
import { lerp, TAU, rng, hash } from '../util.js';
import { star4 } from './draw.js';
import { S, th } from '../state.js';

export const PT = {
  petal: { n: 28, col: ['#ffc7d4', '#ffb2c5', '#ffe0e8'], sz: [11, 20], sp: [70, 130], sw: 70 },
  snow: { n: 70, col: ['#ffffff'], sz: [3, 8], sp: [35, 85], sw: 30 },
  leaf: { n: 22, col: ['#e0762c', '#c8503a', '#f0a33a', '#9c5a2a'], sz: [13, 22], sp: [70, 120], sw: 80 },
  sparkle: { n: 26, col: ['#fff6d2', '#ffffff', '#ffe39a'], sz: [6, 13], sp: [6, 16], sw: 12 },
  confetti: { n: 80, col: ['#ff5d6c', '#ffd23f', '#3bceac', '#4ea8de', '#b388eb'], sz: [9, 16], sp: [140, 240], sw: 45 },
};

// 시안 Renderer.fx(ctx, type, t, alpha). this 자리에 렌더러(R)를 받는다.
export function fx(R, ctx, type, t, alpha) {
  const P = type && PT[type]; if (!P || alpha <= 0.01) return;
  // 차분한 테마(themes2.js 의 quiet)는 '테마에 맞게'일 때 오프닝의 반짝이를 그리지 않는다. 직접 고른 효과는 그대로 그린다.
  if (S.opt.fx === 'auto' && (th().quiet || []).includes(type)) return;
  const { W, H, s } = R, r = rng(hash(type)), m = 40 * s, span = H + 2 * m;
  // 흰 종이 테마(themes2.js 의 fxCol)는 흰 눈·옅은 반짝이 대신 보이는 색을 쓴다. 난수를 쓰는 차례는 같다.
  const fc = th().fxCol, cols = (fc && fc[type]) || P.col;
  ctx.save();
  for (let i = 0; i < P.n; i++) {
    const x0 = r(), y0 = r(), sp = lerp(P.sp[0], P.sp[1], r()) * s, sz = lerp(P.sz[0], P.sz[1], r()) * s, ph = r() * TAU, rs = (r() - 0.5) * 3, col = cols[Math.floor(r() * cols.length)];
    const y = ((y0 * span + t * sp) % span) - m, x = x0 * W + Math.sin(t * 0.9 + ph) * P.sw * s;
    ctx.globalAlpha = alpha * (type === 'sparkle' ? 0.35 + 0.65 * Math.abs(Math.sin(t * 2.2 + ph)) : 0.9);
    ctx.fillStyle = col; ctx.save(); ctx.translate(x, y); ctx.rotate(ph + t * rs);
    if (type === 'petal') { ctx.beginPath(); ctx.ellipse(0, 0, sz, sz * 0.62, 0, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.ellipse(-sz * 0.2, -sz * 0.12, sz * 0.4, sz * 0.2, 0, 0, TAU); ctx.fill(); }
    else if (type === 'snow') { ctx.beginPath(); ctx.arc(0, 0, sz, 0, TAU); ctx.fill(); }
    else if (type === 'leaf') { ctx.beginPath(); ctx.moveTo(-sz, 0); ctx.quadraticCurveTo(0, -sz * 0.7, sz, 0); ctx.quadraticCurveTo(0, sz * 0.7, -sz, 0); ctx.fill(); }
    else if (type === 'sparkle') star4(ctx, sz);
    else { ctx.scale(1, Math.cos(t * 4 + ph)); ctx.fillRect(-sz / 2, -sz * 0.3, sz, sz * 0.6); }
    ctx.restore();
  }
  ctx.restore();
}
