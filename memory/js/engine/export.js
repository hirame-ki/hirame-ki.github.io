// 영상 만들기와 저장 (PRD 4.6, 7.6, 8.3). 시안 reference/prototype.html 의 testAudio, audioCodec, exportVideo, fileName, saveBlob 을
// 이름과 동작 그대로 옮겼다. 시안의 전역 값 cancelReq(그만두기)와 dlP(Claude 아티팩트의 downloads 기능)는 이 모듈 안에 두고,
// 화면(js/ui/make.js)은 requestCancel 과 resetCancel 로 그만두기를 알린다.
// 바꾼 곳: saveBlob 은 12-11 사용자 요청으로 저장 창(바탕화면에서 시작)을 먼저 쓰고, 어디에 저장했는지 돌려준다.
// 휴대폰·태블릿(12-11 사용자가 휴대폰 브라우저 넷으로 해 봄): 저장 창은 브라우저마다 되기도 안 되기도 해서 쓰지 않는다.
// 안드로이드는 일반 다운로드로 바로 저장하고(갤러리의 다운로드 앨범에 보인다), 아이폰·아이패드는 공유 창으로 저장한다.
// 다운로드가 됐는지는 알 수 없으므로, 화면(make.js)이 저장 알림 창에서 shareBlob(공유 창으로 저장할 곳 고르기)을 따로 부를 수 있다.
// 12-11 검토로 더한 것(만든 영상의 그림은 같다): primeFonts(글꼴 조각 미리 받기), 준비 단계의 그만두기 확인,
// 만들다 오류가 나면 인코더를 닫기(output.cancel), 소리 인코딩 오류를 바로 알아채기. 끝까지 읽지 못한 영상 수(badClips)를 돌려주기.
// 12-27 사용자 보고(6분 영상이 100%에서 실패하고, 사양을 낮춰 다시 만들면 10%에서 실패): 메모리를 한꺼번에 쓰던 곳을 나눴다(PRD 8.5).
// 완성 파일은 조각으로 받아 모으고(pieces), 소리는 나눠 섞고(audio.js mixParts), 글꼴 조각을 받을 때는 원본 사진을 열지 않는다(primeFonts).
import { sceneOf, S, lookOf } from '../state.js';
import { toast, mb, yieldUI, mk, isPC, isIOS } from '../util.js';
import { buildPlan } from './plan.js';
import { Renderer, gfxLost, wipe } from './renderer.js';
import { fontsReady } from './themes.js';
import { mixParts } from './audio.js';

// PRD 8.2: 브라우저에 AAC 인코더가 없을 때 쓰는 WASM AAC. 시안은 1.66.4, 이 앱은 1.66.6.
export const AAC_URL = 'https://cdn.jsdelivr.net/npm/@mediabunny/aac-encoder@1.66.6/dist/bundles/mediabunny-aac-encoder.min.mjs';

let cancelReq = false, dlP = null;
export const requestCancel = () => { cancelReq = true; };
export const resetCancel = () => { cancelReq = false; };

export async function testAudio(MB, codec) {
  try {
    const o = new MB.Output({ format: new MB.Mp4OutputFormat(), target: new MB.BufferTarget() }), a = new MB.AudioBufferSource({ codec, bitrate: MB.QUALITY_MEDIUM });
    o.addAudioTrack(a); await o.start(); await a.add(new AudioBuffer({ length: 4800, numberOfChannels: 2, sampleRate: 48000 })); a.close(); await o.finalize(); return true;
  } catch (e) { console.warn('소리 인코더를 쓸 수 없어요', codec, e); return false; }
}
let codecP = null;
export function audioCodec(MB) {
  return codecP || (codecP = (async () => {
    if (await MB.canEncodeAudio('aac')) return 'aac';
    try { const m = await import(AAC_URL); m.registerAacEncoder(); if (await testAudio(MB, 'aac')) return 'aac'; } catch (e) { console.warn(e); }
    return (await MB.canEncodeAudio('opus')) && (await testAudio(MB, 'opus')) ? 'opus' : null;
  })());
}
// 영상 글꼴은 글자 묶음(unicode-range)별 조각으로 나뉘어 있어, fontsReady 가 받은 조각에 없는 글자는 처음 그릴 때에야 받는다.
// 그러면 이름·챕터 제목이 처음 나오는 몇 프레임이 다른 글꼴로 영상에 들어간다(PRD 7.2). 그래서 만들기 전에 글이 나오는 장면을
// 작게 한 번씩 그려 필요한 조각을 받게 하고, 다 받을 때까지(최대 6초) 기다린다.
async function primeFonts(P) {
  const R = new Renderer(320, 180, 'export'); R.plan = P; R.lk = 'none';
  R.img = (it) => (it.sample ? it.src : null); // 글자만 필요하므로 사진은 썸네일로 그린다. 원본을 읽으면 문구가 있는 사진 모두를 한꺼번에 펼친다(12-27)
  try {
    const seen = new Set(); // 모습을 따로 정한 사진(F1-23)은 글씨체가 다를 수 있어 모습마다 한 장씩 그려 본다
    for (const s of P.segs) {
      if (s.item && !s.item.caption) { const k = sceneOf(s.item); if (seen.has(k)) continue; seen.add(k); } // 문구가 있는 사진은 글자가 다르므로 모두 그려 본다
      const n = s.kind === 'ending' ? Math.ceil(s.dur / 0.5) : 2;
      for (let k = 1; k <= n; k++) R.still(s, (s.dur * k) / (n + 1)); // 전환 없이 그 장면만 그린다(WebGL 을 켜지 않는다)
    }
    await yieldUI();
    await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 6000))]);
  } catch (e) { console.warn('글꼴을 미리 받지 못했어요', e); } finally { R.dispose(); }
}
// 세로 영상(9:16, 12-11 사용자 요청): 가로 장면을 화면 너비에 맞춰 가운데에 놓고, 위아래는 같은 장면을 아주 작게 줄였다가
// 화면을 덮게 키워(흐려진다) 어둡게 깐다. 장면 자체는 가로 영상과 같다.
function tallFrame(x, scene, small) {
  const OW = x.canvas.width, OH = x.canvas.height, sh = Math.round((OW * scene.height) / scene.width / 2) * 2, bw = (OH * scene.width) / scene.height;
  small.getContext('2d').drawImage(scene, 0, 0, small.width, small.height);
  x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
  x.drawImage(small, (OW - bw) / 2, 0, bw, OH);
  x.fillStyle = 'rgba(12,12,14,.42)'; x.fillRect(0, 0, OW, OH);
  x.drawImage(scene, 0, Math.round((OH - sh) / 2), OW, sh);
}
// 완성 파일을 조각(PIECE)으로 받아 모은다(12-27). 전에는 파일 전체를 메모리에 들고 있다가 마지막에 한 덩어리로 합치고 한 번 더 베껴서, 6분 영상이면
// 100%가 된 뒤에 메모리가 모자라 실패했고(RangeError: ArrayBuffer.prototype.resize: Out of memory), 그때 쓴 메모리가 바로 치워지지 않아 다시 만들어도
// 곧 실패했다. 조각은 Blob 으로 바꿔 브라우저에 맡긴다(탭의 메모리를 쓰지 않고, 많으면 브라우저가 임시로 디스크에 두었다가 탭을 닫으면 지운다).
// 파일 앞부분(moov)은 맨 나중에 정해지므로, 이미 받은 자리에 다시 쓰면 그 부분만 갈아 끼운다.
const PIECE = 8 * 1024 * 1024;
export function pieces() {
  let list = []; // { at, blob }: 자리 차례이고 서로 겹치지 않는다
  return {
    write({ data, position: at }) {
      const end = at + data.byteLength, keep = [{ at, blob: new Blob([data]) }];
      for (const p of list) {
        const pe = p.at + p.blob.size;
        if (pe <= at || p.at >= end) { keep.push(p); continue; }
        if (p.at < at) keep.push({ at: p.at, blob: p.blob.slice(0, at - p.at) });
        if (pe > end) keep.push({ at: end, blob: p.blob.slice(end - p.at) });
      }
      list = keep.sort((a, b) => a.at - b.at);
    },
    blob() {
      const parts = []; let n = 0;
      for (const p of list) { if (p.at > n) parts.push(new Uint8Array(p.at - n)); parts.push(p.blob); n = p.at + p.blob.size; }
      return new Blob(parts, { type: 'video/mp4' });
    },
  };
}
// 만드는 중에 그래픽이 끊겼을 때의 안내(ui/make.js 의 failText 가 그대로 보여 준다)
export const GFX_MSG = '만드는 중에 그래픽이 잠깐 끊겨서 멈췄어요. [영상 만들기]를 다시 눌러 주세요.';
export async function exportVideo(ui) {
  const MB = await mb(); await fontsReady;
  const P = buildPlan(); let W = S.opt.res === '720' ? 1280 : 1920, H = S.opt.res === '720' ? 720 : 1080, fps = +S.opt.fps || 30;
  const q = S.opt.quality === 'very' ? MB.QUALITY_VERY_HIGH : MB.QUALITY_HIGH, tall = S.opt.shape === 'tall', can = () => MB.canEncodeVideo('avc', { width: tall ? H : W, height: tall ? W : H, frameRate: fps, bitrate: q });
  let ok = await can(); if (!ok && fps > 30) { fps = 30; ok = await can(); } if (!ok && W > 1280) { W = 1280; H = 720; ok = await can(); }
  if (!ok) throw new Error('이 브라우저는 MP4(H.264) 만들기를 지원하지 않아요. 최신 크롬이나 엣지에서 열어 주세요.');
  ui.stage('소리 준비 중…');
  await primeFonts(P);
  // 소리는 첫 조각만 섞어 보고(섞을 수 없으면 소리 없이 만든다), 나머지는 그림을 그리는 동안 이어서 섞는다.
  const mix = mixParts(P); let part = null; try { part = (await mix.next()).value || null; } catch (e) { console.warn('소리 섞기 실패', e); }
  if (cancelReq) return null;
  const acodec = part ? await audioCodec(MB) : null, N = Math.max(1, Math.round(P.total * fps)), RX = new Renderer(W, H, 'export'); RX.plan = P; RX.lk = lookOf();
  // 'reserve': 파일 앞부분(moov)이 들어갈 자리를 먼저 비워 두고 뒤에서부터 쓴다(전과 같이 앞부분이 파일 맨 앞에 온다). 자리 크기를 정하려면 묶음 수의
  // 상한을 알려 줘야 하고, 넘으면 만들기가 멈추므로 소리는 넉넉히 두 배로 잡는다(AAC 1초 47개, Opus 50개. 남는 자리는 10분에 2MB쯤이다).
  const box = pieces(), target = new MB.StreamTarget(new WritableStream({ write: (c) => box.write(c) }), { chunked: true, chunkSize: PIECE });
  const output = new MB.Output({ format: new MB.Mp4OutputFormat({ fastStart: 'reserve' }), target }), out = tall ? mk(H, W) : RX.out, ox = tall ? out.getContext('2d') : null, small = tall ? mk(64, 36) : null, vsrc = new MB.CanvasSource(out, { codec: 'avc', bitrate: q });
  output.addVideoTrack(vsrc, { frameRate: fps, maximumPacketCount: N + 60 });
  let asrc = null; if (part && acodec) { asrc = new MB.AudioBufferSource({ codec: acodec, bitrate: MB.QUALITY_HIGH }); output.addAudioTrack(asrc, { maximumPacketCount: Math.ceil(P.total * 100) + 500 }); }
  await output.start();
  const lost0 = gfxLost(), t0 = performance.now();
  const sound = async () => { while (part) { if (dead || cancelReq) return; const p = part; part = null; await asrc.add(p); part = (await mix.next()).value || null; } asrc.close(); };
  // 그래픽이 끊기면(PRD 8.5) 그 사이의 프레임이 빈 그림일 수 있고, 인코더가 죽어 vsrc.add 나 output.cancel 이 끝나지 않기도 한다
  // (크롬에서 확인: 8%에서 멈춘 채로 있었다). 그래서 만드는 흐름과 따로 0.2초마다 지켜보다가 끊겼으면 바로 멈춘다.
  let dead = false, watch = 0, aerr = null;
  const audioP = asrc ? sound() : null; if (audioP) audioP.catch((e) => { aerr = e; });
  const lostP = new Promise((_, rej) => { watch = setInterval(() => { if (gfxLost() !== lost0) rej(new Error(GFX_MSG)); }, 200); });
  lostP.catch(() => {});
  const run = async () => {
    for (let f = 0; f < N; f++) {
      if (dead) return false;
      if (cancelReq) { await output.cancel(); return false; }
      if (aerr) throw aerr;
      const t = f / fps; await RX.prepare(t, f, fps); if (dead) return false; RX.draw(t); if (tall) tallFrame(ox, RX.out, small); await vsrc.add(t, 1 / fps);
      if (f % 6 === 0 || f === N - 1) { if (dead) return false; ui.progress(f + 1, N, t0, RX.out, t, P.total); await yieldUI(); }
    }
    vsrc.close(); if (audioP) await audioP;
    if (cancelReq) { await output.cancel(); return false; } // 그림은 다 그렸고 소리를 마저 섞는 동안 그만두었다. 그대로 마무리하면 소리가 잘린 영상이 나온다
    ui.stage('마무리 중…'); await output.finalize();
    return true;
  };
  try {
    const runP = run(); runP.catch(() => {}); // 끊겨서 먼저 멈춘 뒤에 늦게 나는 오류는 버린다
    if (!(await Promise.race([runP, lostP]))) return null;
    if (gfxLost() !== lost0) throw new Error(GFX_MSG);
  } catch (e) {
    dead = true;
    try { await Promise.race([output.cancel(), new Promise((r) => setTimeout(r, 2000))]); } catch (e2) { /* 이미 닫힘 */ }
    throw gfxLost() !== lost0 ? new Error(GFX_MSG) : e;
  } finally { dead = true; clearInterval(watch); RX.dispose(); if (tall) { wipe(out); wipe(small); } }
  // 브라우저가 조각을 보관하지 못했으면(디스크가 꽉 참) 여기서 오류가 난다. '다 만들었어요'가 나온 뒤에 저장이 안 되는 일을 막는다.
  const blob = box.blob(); await blob.slice(0, 16).arrayBuffer();
  return { blob, W: tall ? H : W, H: tall ? W : H, fps, total: P.total, audio: asrc ? acodec : '', failed: RX.failed.size, badClips: RX.badClips.size };
}
export const fileName = () => (S.opt.title || '우리 반 1년').replace(/[\\/:*?"<>|]+/g, ' ').trim().slice(0, 60) + '.mp4';
// 저장할 곳: Claude 아티팩트 안이면 downloads 기능, PC 의 크롬·엣지면 바탕화면에서 여는 저장 창, 아이폰·아이패드면 공유 창,
// 그 밖에는 일반 다운로드(브라우저의 다운로드 폴더).
export const canPickSave = () => isPC() && typeof window.showSaveFilePicker === 'function';
const mp4File = (blob, name) => new File([blob], name, { type: 'video/mp4' });
export function canShareSave() {
  try { return !isPC() && typeof navigator.share === 'function' && typeof navigator.canShare === 'function' && navigator.canShare({ files: [mp4File('', 'a.mp4')] }); } catch (e) { return false; }
}
export const saveWhere = () => (dlP ? 'artifact' : canPickSave() ? 'picker' : isIOS() && canShareSave() ? 'share' : 'download');
// 저장 창이나 공유 창이 정말 떴다가 닫혔는지. 사람이 보고 닫으면 1초 가까이 걸리고, 막혀서 뜨지 못하면 누르자마자 끝난다
// (파일 창을 막아 둔 진짜 크롬에서 0.02~0.04초). 브라우저는 둘을 같은 오류(AbortError)로 알려 주므로 걸린 시간으로 가른다.
const wasOpen = (t0) => performance.now() - t0 > 800;
// 공유 창으로 저장한다. 단추를 누른 직후에만 열린다. 닫으면 'closed', 열지 못하면(누르자마자 닫힌 것도) 'failed'.
export async function shareBlob(blob, name) {
  const t0 = performance.now();
  try { await navigator.share({ files: [mp4File(blob, name)], title: name }); return { ok: true, where: 'share', name }; } catch (e) {
    console.warn('공유 창', e);
    return { ok: false, why: e && e.name === 'AbortError' && wasOpen(t0) ? 'closed' : 'failed' };
  }
}
// 고른 자리에 쓰지 못하면 저장 창이 만들어 둔 0바이트 파일이 남는다. 비어 있을 때만 지운다. 못 지우면 그냥 둔다.
async function dropEmpty(h) { try { if ((await h.getFile()).size === 0) await h.remove(); } catch (e) { /* 그대로 둔다 */ } }
// 돌려주는 값: { ok: true, where, name }(name 은 실제 파일 이름) 또는 { ok: false }. 안 된 까닭은 여기서 알린다.
// 저장 창이 막혔거나('blocked') 고른 자리에 쓰지 못하면('failed') 일반 다운로드로 다시 저장하고, 그 까닭을 why 로 돌려준다.
// where 가 'download' 면 저장됐는지 알 수 없다(브라우저가 막아도 알려 주지 않는다). 화면은 '저장했어요'라고 하지 않는다.
// onWrite 는 고른 자리에 쓰기 시작할 때 부른다. 다 쓸 때까지 큰 영상은 몇 초, USB 는 더 오래 걸린다.
export async function saveBlob(blob, name, onWrite) {
  const d = dlP ? await Promise.race([dlP, new Promise((r) => setTimeout(() => r(null), 1500))]) : null;
  if (d) {
    try { await d.save({ filename: name, data: blob }); return { ok: true, where: 'artifact', name }; } catch (e) { const c = e && e.code; toast(c === 'declined' ? '저장을 취소했어요' : c === 'too_large' ? '파일이 너무 커요. 720p로 다시 만들어 보세요.' : '이 화면에서는 저장할 수 없어요. 브라우저에서 직접 열어 주세요.'); }
    return { ok: false };
  }
  let why = '';
  if (canPickSave()) {
    // 누른 순간 바로 연다(브라우저는 단추를 누른 직후에만 저장 창을 허락한다). 저장 창을 못 열면 일반 다운로드로 저장한다.
    const t0 = performance.now();
    let h = null;
    try { h = await window.showSaveFilePicker({ suggestedName: name, startIn: 'desktop', types: [{ description: 'MP4 영상', accept: { 'video/mp4': ['.mp4'] } }] }); } catch (e) {
      const opened = wasOpen(t0);
      if (opened && e && e.name === 'AbortError') { toast('저장을 취소했어요'); return { ok: false }; }
      why = opened ? 'failed' : 'blocked'; // 창이 떴는데 다른 오류면 고른 파일을 다른 프로그램이 쓰고 있는 것이다
      console.warn('저장 창으로 저장하지 못해 다운로드로 저장해요', e);
    }
    if (h) {
      if (onWrite) onWrite();
      try { const w = await h.createWritable(); await w.write(blob); await w.close(); return { ok: true, where: 'picker', name: h.name }; } catch (e) {
        console.warn('고른 자리에 쓰지 못해 다운로드로 저장해요', e);
        why = 'failed';
        name = h.name; // 저장 창에서 고친 이름
        dropEmpty(h);
      }
    }
  }
  if (isIOS() && canShareSave()) {
    const r = await shareBlob(blob, name);
    if (r.ok) return r;
    if (r.why === 'closed') { toast('저장을 취소했어요'); return { ok: false }; }
  }
  const a = document.createElement('a'), url = URL.createObjectURL(blob); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
  return { ok: true, where: 'download', name, why };
}
// 시안과 같이 앱을 열 때 Claude 아티팩트의 downloads 기능을 미리 청한다(없으면 일반 다운로드).
setTimeout(() => { try { if (window.claude && window.claude.use) dlP = window.claude.use('downloads').catch(() => null); } catch (e) { dlP = null; } }, 0);
