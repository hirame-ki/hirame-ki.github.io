// 색감, 비네트, 그레인, 빛 번짐 (PRD 4.3). 시안의 CAN_FILTER, FILTERS 와 Renderer.look·vig·grain 을 옮겼다.
import { mk, rng } from '../util.js';
import { S, th } from '../state.js';

export const CAN_FILTER = (() => { try { const c = mk(2, 2).getContext('2d'); c.filter = 'blur(1px)'; return c.filter === 'blur(1px)'; } catch (e) { return false; } })();
export const FILTERS = { warm: 'sepia(0.16) saturate(1.12) brightness(1.03)', film: 'sepia(0.3) saturate(0.9) contrast(0.93) brightness(1.05)', mono: 'grayscale(1) contrast(1.12)', bright: 'saturate(1.28) contrast(1.06)' };

// 시안 Renderer.look(t). this 자리에 렌더러(R)를 받는다. 렌더러의 C 캔버스를 색감을 입혀 out 캔버스에 옮긴다.
// 렌더러가 장면마다 withScene 안에서 부르므로 th() 는 그 장면의 테마다. L 을 주지 않으면 렌더러의 색감(R.lk).
export function look(R, t, L = R.lk, ctx = R.ctx) {
  const { W, H } = R; ctx.save(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  if (L !== 'none' && CAN_FILTER && FILTERS[L]) { ctx.filter = FILTERS[L]; ctx.drawImage(R.C, 0, 0); ctx.filter = 'none'; }
  else {
    ctx.drawImage(R.C, 0, 0);
    if (L === 'mono') { ctx.globalCompositeOperation = 'saturation'; ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, W, H); }
    else if (L === 'warm' || L === 'film') { ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = L === 'film' ? 'rgba(255,150,70,.4)' : 'rgba(255,170,90,.28)'; ctx.fillRect(0, 0, W, H); }
    ctx.globalCompositeOperation = 'source-over';
  }
  if (L === 'film') { const x = W * (0.5 + 0.45 * Math.sin(t * 0.23)), y = H * (0.3 + 0.25 * Math.sin(t * 0.31 + 1)), a = 0.1 + 0.07 * Math.sin(t * 0.7), g = ctx.createRadialGradient(x, y, 0, x, y, W * 0.6); g.addColorStop(0, `rgba(255,140,60,${a})`); g.addColorStop(1, 'rgba(255,90,40,0)'); ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over'; }
  // 납작한 색면으로 그린 테마(themes2.js 의 flat)는 테마 기본 색감일 때 가장자리를 어둡게 하지 않는다. 색감을 직접 고르면 그대로 어둡게 한다.
  const flat = th().flat && S.opt.look === 'theme';
  if ((L === 'film' || L === 'warm' || L === 'mono') && !flat) ctx.drawImage(vig(R), 0, 0);
  if (L === 'film' || L === 'mono') { const tiles = grain(R); ctx.globalAlpha = L === 'film' ? 0.1 : 0.07; ctx.globalCompositeOperation = 'overlay'; ctx.fillStyle = ctx.createPattern(tiles[Math.floor(t * 24) % tiles.length], 'repeat'); ctx.fillRect(0, 0, W, H); }
  ctx.restore();
}
// 시안 Renderer.vig(), Renderer.grain(). 렌더러마다 한 번 만들어 둔다.
export function vig(R) { if (R._vig) return R._vig; const { W, H } = R, c = mk(W, H), x = c.getContext('2d'), g = x.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, W * 0.62); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.45)'); x.fillStyle = g; x.fillRect(0, 0, W, H); return (R._vig = c); }
export function grain(R) { if (R._gr) return R._gr; const r = rng(7); R._gr = [0, 1, 2, 3].map(() => { const c = mk(192, 192), x = c.getContext('2d'), d = x.createImageData(192, 192); for (let i = 0; i < d.data.length; i += 4) { d.data[i] = d.data[i + 1] = d.data[i + 2] = 128 + (r() - 0.5) * 255; d.data[i + 3] = 255; } x.putImageData(d, 0, 0); return c; }); return R._gr; }
