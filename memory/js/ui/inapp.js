// 앱 안의 브라우저(네이버·카카오톡 등)로 열었을 때의 팝업 (PRD 8.3, 12-26 사용자 요청: 빨간 안내를 못 보고 그대로 만드는 사람이 많다)
// - 앱을 열자마자 화면 가운데에 띄우고, 큰 단추를 누르면 크롬(아이폰 카카오톡은 기본 브라우저)으로 옮겨 간다.
//   오프닝은 옮겨 간 브라우저에서 보면 되므로 여기서는 보여 주지 않는다(opening.js).
// - 바깥 브라우저를 바로 여는 주소가 없는 앱(아이폰의 네이버·인스타그램 등)에서는 큰 단추가 주소 복사이고, 여는 방법을 적는다.
// - 닫는 단추는 두지 않는다. 뒤로 가기나 Esc 로 닫으면 패널 맨 위의 빨간 안내가 남고, [영상 만들기]를 누르면 다시 뜬다(make.js).
// - 옮겨 간 뒤에도 이 팝업은 그대로 있다. 앱으로 돌아온 사람이 여기서 이어 만들지 않게 한다.
import { $, inApp, chromeLink } from '../util.js';
import { icon } from './icons.js';

const isAndroid = () => /Android/.test(navigator.userAgent);
let dlg = null;

function build(app) {
  const link = chromeLink(), to = isAndroid() ? '크롬' : link ? '브라우저' : '사파리', toward = to + (to === '크롬' ? '으로' : '로');
  dlg = document.createElement('dialog');
  dlg.className = 'savedlg inappdlg';
  dlg.id = 'inappDlg';
  dlg.setAttribute('aria-labelledby', 'inappTitle');
  dlg.setAttribute('aria-describedby', 'inappText');
  dlg.innerHTML = `<h2 class="saved-title" id="inappTitle">${to}에서 열어야 영상을 저장할 수 있어요</h2>
    <p class="saved-where" id="inappText"></p>
    <input class="inapp-url" id="inappUrl" type="text" readonly aria-label="이 앱의 주소"${link ? ' hidden' : ''}>
    <div class="inapp-act"></div>
    <p class="inapp-msg" id="inappMsg" role="status"></p>`;
  dlg.querySelector('#inappText').textContent = `지금은 ${app} 안에서 열려 있어요. 여기서는 영상을 만들거나 저장할 수 없어요. `
    + (link ? `아래 단추를 누르면 ${toward} 옮겨 가요.` : '주소를 복사해서 사파리 주소창에 붙여 넣어 주세요.');
  const act = dlg.querySelector('.inapp-act');
  if (link) {
    const a = document.createElement('a');
    a.className = 'btn primary';
    a.id = 'inappGo';
    a.href = link;
    a.innerHTML = `${toward} 열기${icon('arrow-right', { size: 20 })}`;
    act.append(a);
  }
  const copy = document.createElement('button');
  copy.type = 'button';
  copy.className = link ? 'btn link' : 'btn primary';
  copy.id = 'inappCopy';
  copy.textContent = link ? '안 열리면 주소 복사' : '주소 복사하기';
  copy.addEventListener('click', () => copyUrl(to));
  act.append(copy);
  dlg.querySelector('#inappUrl').value = location.href;
  document.body.append(dlg);
}

// 앱에 따라 클립보드 기능을 막아 두기도 한다. 막히면 예전 방식으로, 그것도 안 되면 주소를 보여 주고 직접 복사하게 한다.
async function copyUrl(to) {
  const url = $('#inappUrl');
  let ok = false;
  try { await navigator.clipboard.writeText(url.value); ok = true; } catch (e) { /* 아래 방법으로 */ }
  if (!ok) {
    url.hidden = false;
    url.focus();
    url.setSelectionRange(0, url.value.length);
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
  }
  $('#inappMsg').textContent = ok ? `복사했어요. ${to} 주소창에 붙여 넣어 주세요.` : '복사하지 못했어요. 위의 주소를 길게 눌러 복사해 주세요.';
}

// 앱 안의 브라우저면 팝업을 띄우고 true 를 돌려준다.
export function askBrowser() {
  const app = inApp();
  if (!app) return false;
  if (!dlg) build(app);
  if (!dlg.open) dlg.showModal();
  return true;
}
