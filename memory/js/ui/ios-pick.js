// 아이폰·아이패드에서 사진 고르기 (PRD F1-20, 12-21 사용자 보고: 사진을 고르고 체크를 눌러도 창이 그대로 있고, 창을 닫으면 사진이 없다)
// 아이폰의 사진 고르기 창은 고른 것을 하나씩 차례로 준비하고(iCloud 에서 내려받기, 사진은 JPEG 로, 영상은 H.264 로 바꾸기)
// 마지막 것까지 끝나야 닫힌다. 그동안 달라지는 것이 거의 없어 체크가 눌리지 않은 것처럼 보이고, 기다리다 창을 닫으면 하나도 넘어오지 않는다.
// 하나라도 준비하지 못하면(인터넷이 끊김, 저장 공간이 모자람) 창은 저절로 닫히지만 역시 하나도 넘어오지 않는다.
// WebKit 버그 325067 이고 아이폰의 브라우저는 모두 WebKit 이라 같다. accept 에 HEIC 를 적거나 빼도 달라지지 않는다.
// 창이 닫히기 전에는 페이지에 아무 알림도 오지 않고, 그 창 위에 글을 띄울 수도 없다. 그래서 페이지가 할 수 있는 것만 한다.
// 1) 사진과 영상을 따로 고르게 한다. 오래 걸리는 영상이 사진 묶음에 섞이지 않는다.
// 2) 고르기 전에, 체크를 한 번만 누르고 기다려야 한다는 것과 나눠 고르면 덜 기다린다는 것을 알린다.
// 3) 한참 열려 있던 창이 파일 없이 닫히면 까닭과 할 일을 알린다.
// 4) 기다리는 동안과 불러오는 동안 화면이 저절로 꺼지지 않게 한다.
import { $, isIOS, reducedMotion } from '../util.js';
import { on } from '../state.js';
import { importing } from '../media/import.js';
import { icon } from './icons.js';

// 창이 이 시간(ms)보다 오래 열려 있다가 파일 없이 닫히면 알린다. 잘못 열었다가 바로 닫은 것은 알리지 않는다.
const WAITED = 5000;

// 안내 상자는 둘이다: 사진 놓는 곳(사진이 없을 때)과 패널(사진이 있을 때). 글은 같고, 한 번에 하나만 보인다(css).
// kind: '' 는 고르기 전의 안내, 'photo'·'video' 는 그것을 고르던 창이 파일 없이 닫힌 뒤의 안내
let shown = null;
function showTip(kind) {
  if (shown === kind) return;
  shown = kind;
  const ua = navigator.userAgent, phone = /iPhone|iPod/.test(ua), ver = (ua.match(/Version\/(\d+)/) || [])[1];
  // 고르기를 마치는 단추는 iOS 26 부터 체크, 그 전에는 「추가」다. 사파리만 제 버전을 알려 준다.
  const done = !ver ? '체크(또는 추가)' : +ver >= 26 ? '체크' : '「추가」', what = kind === 'video' ? '영상' : '사진';
  const [title, ...lines] = kind ? [
    `${what}이 들어오지 않았나요?`,
    `${done}를 누른 뒤 창을 직접 닫으면 ${what}이 들어오지 않아요. 저절로 닫힐 때까지 기다려 주세요.`,
    `오래 걸리면 ${kind === 'video' ? '짧은 영상 하나만' : '10장만'} 골라 다시 해 보세요. 저절로 닫혔는데도 비어 있으면 와이파이와 ${phone ? '아이폰' : '아이패드'} 저장 공간을 확인해 주세요.`,
  ] : [
    `${done}는 한 번만 누르고 기다려 주세요`,
    `${phone ? '아이폰이' : '아이패드가'} 사진을 준비하는 동안 창이 멈춘 듯 그대로 있다가 저절로 닫혀요.`,
    '20장쯤씩 여러 번 나눠 넣으면 덜 기다려요. 영상은 한두 개씩 골라 주세요.',
  ];
  for (const box of [$('#pickWait'), $('#addWait')]) {
    const text = document.createElement('div'), b = document.createElement('b');
    b.textContent = title;
    text.append(b, ...lines.map((l) => { const p = document.createElement('p'); p.textContent = l; return p; }));
    box.innerHTML = `<span class="pw-ico">${icon(kind ? 'info' : 'check', { size: 20 })}</span>`;
    box.append(text);
    box.classList.toggle('info', !kind);
    box.hidden = false;
  }
}

// 화면 켜 두기. 못 쓰는 브라우저(iOS 16.4 전)나 거절되는 때(저전력 모드)에는 그냥 넘어간다. 페이지가 가려지면 브라우저가 알아서 푼다.
let awake = false, asking = false, lock = null;
async function keepAwake(yes) {
  awake = yes;
  if (!yes) { if (lock) lock.release().catch(() => {}); lock = null; return; }
  if (!navigator.wakeLock || asking || (lock && !lock.released)) return;
  asking = true;
  try {
    const l = await navigator.wakeLock.request('screen');
    if (awake) lock = l; else l.release().catch(() => {}); // 받는 사이에 창이 닫혔으면 바로 놓는다
  } catch (e) { /* 켜 두지 못해도 고르기는 그대로 된다 */ }
  asking = false;
}
const rest = () => { if (!importing) keepAwake(false); }; // 불러오는 중에 창을 또 열었다 닫아도, 다 불러올 때까지는 켜 둔다

export function bindIosPick() {
  if (!isIOS()) return;
  document.documentElement.classList.add('ios');
  $('#fileInput').accept = 'image/*';
  $('#pickFiles').lastChild.textContent = '사진 고르기';
  $('#addFiles').lastChild.textContent = '사진 추가';
  $('.dz-sub').textContent = '찍은 날짜를 읽어서 달별로 나눠 드려요.'; // '한꺼번에 여러 장'을 권하지 않는다
  for (const id of ['#pickVideos', '#addVideos']) $(id).hidden = false;
  for (const [id, box] of [['#pickFiles', 'pickWait'], ['#pickVideos', 'pickWait'], ['#addFiles', 'addWait'], ['#addVideos', 'addWait']]) $(id).setAttribute('aria-describedby', box);
  showTip('');
  for (const [id, kind] of [['#fileInput', 'photo'], ['#videoInput', 'video']]) {
    const inp = $(id);
    let opened = 0;
    inp.addEventListener('click', () => { opened = performance.now(); keepAwake(true); });
    inp.addEventListener('change', () => { showTip(''); keepAwake(true); }); // 창이 떠 있는 동안 풀렸을 수 있어, 불러오는 동안 다시 켠다
    inp.addEventListener('cancel', () => {
      rest();
      if (performance.now() - opened < WAITED) return;
      showTip(kind);
      const box = [$('#pickWait'), $('#addWait')].find((b) => b.offsetParent);
      if (box) box.scrollIntoView({ block: 'nearest', behavior: reducedMotion() ? 'auto' : 'smooth' });
    });
  }
  on('import', (d) => { if (d.phase === 'end' || d.phase === 'none') rest(); });
}
