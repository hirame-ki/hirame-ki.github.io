// 그래픽이 끊겼다 돌아온 뒤 그림 되살리기 (PRD 8.5, 2026-12-13 사용자 보고 "화면이 갑자기 하얗게 변하고 다시 켜진 뒤 그림이 안 보이고 색으로 채워진다").
// 브라우저의 그래픽 프로세스가 죽었다 다시 살아나면(그래픽 드라이버 오류, 그래픽 메모리 부족, 절전에서 깨어남) 화면이 한 번 번쩍이고
// 캔버스에 그려 둔 그림이 모두 지워진다. 브라우저는 캔버스마다 contextlost, 이어서 contextrestored 를 알릴 뿐 다시 그려 주지 않는다.
// - 한 번 그려 두는 그림(사진 썸네일, 타일 보관본)은 일반 메모리에 두어(util.js 의 SOFT) 아예 지워지지 않는다.
// - 나머지(미리보기, 옵션 타일, 음악 물결, 렌더러가 보관한 배경·WebGL)는 여기서 'gfx' 를 알려 다시 그리게 한다.
// 이 알림들은 위로 번지지(bubble) 않으므로 문서에서 내려가는 길(capture)에 받는다. 문서에 붙은 캔버스는 #pv 가 늘 있다.
import { toast } from '../util.js';
import { emit } from '../state.js';
import { resetRenderers, markGfxLost } from '../engine/renderer.js';

let t = 0, count = 0;
function restored() {
  clearTimeout(t);
  t = setTimeout(() => {
    count++;
    resetRenderers();
    emit('gfx');
    toast('그래픽이 잠깐 끊겼다가 돌아와서 화면을 다시 그렸어요.', 5000);
  }, 200);
}
export const gfxRestores = () => count;
export function bindRecover() {
  document.addEventListener('contextlost', markGfxLost, true);
  document.addEventListener('webglcontextlost', markGfxLost, true);
  document.addEventListener('contextrestored', restored, true);
  document.addEventListener('webglcontextrestored', restored, true);
}
