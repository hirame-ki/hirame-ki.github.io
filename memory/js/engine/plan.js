// 영상 구성 (PRD 7장): 장면 계획, 박자 맞춤, 전환 고르기. 시안의 '영상 구성'을 이름과 동작 그대로 옮겼다.
// 바꾼 곳은 네 군데다.
// - sortedItems: 학년도 밖 사진은 넣지 않는다(PRD F1-4, state.js 의 usable).
// - 영상 장면: 쓸 부분(PRD F1-15)을 clipOf 로 읽는다. 고르지 않은 영상은 시안과 같은 값이다.
// - 박자 맞춤의 영상 상한: 시작점부터 영상 끝까지 남은 길이를 넘지 않는다(PRD 7.5).
// - 박자 맞춤의 하한(12-11 검토): 사진·챕터는 전환(Tr)보다 짧은 박 수로 줄이지 않는다. 장면이 2 × Tr 보다 짧으면 들어오는 전환이 끝나기 전에 끊긴다.
// - 연도별·월별 정리(12-24 사용자 요청, PRD F1-21): 월별 정리를 끄면 달 챕터를 넣지 않고, 연도별 정리를 켜면 해가 바뀌는 자리에 해 챕터(year, no)를 넣는다.
//   기본값(월별 켬, 연도별 끔)의 계획은 시안과 같다.
// - 사진마다 따로 정한 시간(12-29 사용자 요청, PRD F1-23): it.sec 이 있는 사진(own)은 그 시간을 쓰고, 음악 길이 맞추기는 나머지 사진으로만 한다.
// - 음악 길이에 맞추기(12-11 사용자 요청): fitPhoto 가 줄어드는 전환 길이까지 넣어 풀고, 박자 맞춤 뒤 fitBeats 로 다듬는다(PRD 7.5).
import { clamp, rng, hash } from '../util.js';
import { S, SPEEDS, SEASON_FX, seasonOf, th, usable, byOrder, clipOf, secOf, syOf, binOf } from '../state.js';
import { kbParams } from './draw.js';
import { GLD } from './gl.js';

export function parseNames(txt) {
  const out = [], seen = new Set(), skip = new Set(['남', '여', '남자', '여자', 'M', 'F', '이름', '성명', '번호']);
  for (const line of String(txt || '').split(/\r?\n/)) {
    for (let p of line.split(/[\t,;]+/)) { p = p.replace(/^[\s\d.\-)번]+/, '').trim(); if (!p || p.length > 20 || skip.has(p) || /^\d+$/.test(p) || seen.has(p)) continue; seen.add(p); out.push(p); }
  }
  return out.slice(0, 80);
}
export function fxOf(s) { const o = S.opt.fx; if (o === 'none') return null; if (o !== 'auto') return o; if (s.kind === 'intro') return 'sparkle'; if (s.kind === 'ending') return 'confetti'; return SEASON_FX[seasonOf(s.month)] || null; }
// 시안: S.items.filter((i) => !i.bad).sort(...). 정렬 순서(달, 그다음 sk)는 같다.
export const sortedItems = () => S.items.filter(usable).sort(byOrder);
// 칸마다 묶기. keyOf 를 주지 않으면 달(gkey)로 묶는다.
export function groupsOf(items, keyOf = (it) => it.gkey) { const g = []; for (const it of items) { const key = keyOf(it); let last = g[g.length - 1]; if (!last || last.key !== key) g.push((last = { key, items: [] })); last.items.push(it); } return g; }
// 영상 장면. 쓸 부분을 고르지 않은 영상은 시안과 같이 처음부터 min(클립 최대 길이, 영상 길이)이고 최소 1.5초다.
const videoSeg = (it, month, bin) => { const c = clipOf(it); return { kind: 'video', item: it, month, bin, dur: c.dur, clipStart: c.start }; };
// 음악 길이에 맞추기(PRD 7.5): 영상 길이가 곡 길이(M)와 같아지는 사진 한 장 길이(1.6~8초). 시안은 전환 길이 Tr 을 그대로 두고
// 풀었는데, 사진이 2초 안쪽으로 짧아지면 buildPlan 이 Tr 을 (가장 짧은 장면 ÷ 2.2)로 줄여 영상이 곡보다 몇십 초 길어졌다.
// 그래서 줄어든 Tr 까지 넣어 푼다. c 는 사진이 아닌 장면이 정하는 Tr 상한이다.
function fitPhoto(segs, nPhoto, M, Tr0) {
  const rest = segs.filter((s) => s.kind !== 'photo' || s.own), fixed = rest.reduce((a, s) => a + s.dur, 0), n1 = segs.length - 1;
  const c = Math.min(Tr0, Math.min(...rest.map((s) => s.dur)) / 2.2);
  let pd = (M - fixed + c * n1) / nPhoto; // 전환이 c 일 때
  if (pd < 2.2 * c) { const k = nPhoto - n1 / 2.2; pd = k > 0 ? (M - fixed) / k : 2.2 * c; } // 사진이 가장 짧아 전환이 사진 ÷ 2.2 일 때
  return clamp(pd, 1.6, 8);
}
// 박자 맞춤 뒤 다듬기: 사진은 모두 같은 쪽으로 반올림되어 영상이 곡과 (사진 수 × 반 박)까지 어긋날 수 있다.
// 고르게 흩어 고른 사진 몇 장에 한 박씩 더하거나 빼서 곡 길이와 반 박 안으로 맞춘다. 사진 한 장은 1.6~8초 안에서, 전환 두 번(2 × Tr)보다
// 짧아지지 않게만 바꾼다(더 짧으면 renderer.js active 가 들어오는 전환을 끝나기 전에 끊는다).
function fitBeats(segs, M, Tr, beat) {
  const ph = segs.filter((s) => s.kind === 'photo' && !s.own), len = () => segs.reduce((a, s, i) => a + s.dur - (i < segs.length - 1 ? Tr : 0), 0);
  const lo = Math.max(1, Math.ceil(Math.max(1.6 - Tr, Tr) / beat - 1e-6)), hi = Math.max(lo, Math.floor((8 - Tr) / beat + 1e-6));
  let D = Math.round((M - len()) / beat);
  for (let pass = 0; D && pass < 64; pass++) {
    const step = Math.sign(D), want = Math.min(Math.abs(D), ph.length); let done = 0;
    for (let i = 0; i < ph.length && done < want; i++) {
      if (Math.floor(((i + 1) * want) / ph.length) === Math.floor((i * want) / ph.length)) continue;
      const n = Math.round((ph[i].dur - Tr) / beat) + step;
      if (n < lo || n > hi) continue;
      ph[i].dur = n * beat + Tr; done++;
    }
    if (!done) break;
    D -= step * done;
  }
}
export function buildPlan() {
  const items = sortedItems(), m = S.music, names = parseNames(S.names), byM = S.opt.byMonth !== false, byY = !!S.opt.byYear;
  // groups: 보드의 칸과 같은 묶음(달, 월별 정리를 끄면 해). 장면 이름의 '몇 번째 / 몇 장'을 여기서 센다.
  const groups = groupsOf(items, binOf), years = byY ? groupsOf(items, (it) => syOf(it.gkey)) : [];
  // 음악 시작 위치(12-11 사용자 요청): 곡의 off 초부터 튼다. 맞출 곡 길이와 박자 위치도 그만큼 당긴다.
  const off = m ? clamp(m.start || 0, 0, Math.max(0, m.dur - 1)) : 0, mdur = m ? m.dur - off : 0;
  const segs = [{ kind: 'intro', dur: 4.5 }];
  // 해 챕터는 그 해의 첫 사진 앞에, 달 챕터는 그 달의 첫 사진 앞에 둔다. 해 챕터의 month 는 그 해 첫 사진의 달이다(계절 색·입자에 쓴다).
  let yi = -1, mk = null;
  for (const g of byM ? groups : [{ items }]) {
    for (const it of g.items) {
      const month = it.gkey % 100;
      if (byY && (yi < 0 || years[yi].key !== syOf(it.gkey))) { const y = years[++yi]; segs.push({ kind: 'chapter', key: y.key, year: y.key, no: yi + 1, month, dur: 2.6, items: y.items }); }
      if (byM && mk !== g.key) { mk = g.key; segs.push({ kind: 'chapter', key: g.key, month, dur: 2.6, items: g.items }); }
      segs.push(it.type === 'video' ? videoSeg(it, month, binOf(it)) : { kind: 'photo', item: it, month, bin: binOf(it), dur: secOf(it) || S.opt.psec, own: secOf(it) > 0 });
    }
  }
  segs.push({ kind: 'ending', dur: names.length ? clamp(5 + names.length * 0.32, 6, 30) + 3.6 : 6 });
  const free = (s) => s.kind === 'photo' && !s.own, nPhoto = segs.filter(free).length, fit = !!(m && S.opt.fit && nPhoto);
  let Tr = SPEEDS[S.opt.speed] ? SPEEDS[S.opt.speed][1] : 0.9;
  if (fit) { const pd = fitPhoto(segs, nPhoto, mdur, Tr); for (const s of segs) if (free(s)) s.dur = pd; }
  Tr = Math.min(Tr, Math.min(...segs.map((s) => s.dur)) / 2.2);
  let beat = 0;
  if (m && S.opt.beat && m.bpm) {
    beat = 60 / m.bpm; const ph = (((m.phase - off) % beat) + beat) % beat;
    segs[0].dur = ph + Math.max(1, Math.round((4.5 - Tr / 2 - ph) / beat)) * beat + Tr / 2;
    for (let i = 1; i < segs.length - 1; i++) { const s = segs[i]; let n = Math.max(1, Math.round((s.dur - Tr) / beat), s.kind === 'video' ? 1 : Math.ceil(Tr / beat - 1e-6)); if (s.kind === 'video') n = Math.max(1, Math.min(n, Math.floor(((s.item.dur || 3) - s.clipStart - Tr) / beat))); s.dur = n * beat + Tr; }
    if (fit) fitBeats(segs, mdur, Tr, beat);
  }
  const custom = S.opt.trans.filter((n) => GLD[n]), pool = custom.length ? custom : th().trans, r = rng(hash(S.opt.theme + ':' + items.length));
  let t = 0, prev = '', lastItem = null;
  segs.forEach((s, i) => {
    s.i = i; s.start = t; t += s.dur - (i < segs.length - 1 ? Tr : 0);
    s.seed = s.item ? hash('k' + s.item.id) : hash(s.kind + i);
    if (i > 0) {
      const sea = seasonOf(s.month); let name = 'Fade';
      if (!custom.length && s.kind === 'chapter' && !s.year && sea === 'spring') name = 'PetalGust';
      else if (!custom.length && s.kind === 'chapter' && !s.year && sea === 'winter') name = 'Snowflake';
      else if (s.kind === 'ending') name = pool.includes('Dreamy') ? 'Dreamy' : 'Fade';
      else for (let k = 0; k < 5; k++) { name = pool[Math.floor(r() * pool.length)]; if (name !== prev || pool.length < 2) break; }
      s.tr = name; prev = name;
    }
    s.fx = fxOf(s); if (s.kind === 'photo') s.kb = kbParams(s.seed);
    if (s.item) { s.prevItem = lastItem; if (lastItem) lastItem._seg.nextItem = s.item; lastItem = s.item; s.item._seg = s; }
  });
  return { segs, total: t, Tr, beat, names, groups, musicOffset: off };
}
