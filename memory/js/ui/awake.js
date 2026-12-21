// 화면 켜 두기 (Screen Wake Lock)
// 휴대폰은 한동안 만지지 않으면 화면이 저절로 꺼지고, 화면이 꺼지면 브라우저가 하던 일을 멈춘다. 그래서 오래 걸리는 일을 하는 동안 켜 둔다.
// 쓰는 곳: 아이폰의 사진 고르기(ios-pick.js, F1-20 의 'pick'), 휴대폰에서 영상 만들기(make.js, F6-8 의 'make')
// - 누른 바로 그때 처음 켜야 한다. 사파리는 사용자가 누른 직후에만 허락하고, 한 번 허락하면 그 뒤로는 누르지 않아도 켤 수 있다.
// - 페이지가 가려지면(다른 앱에 다녀옴) 브라우저가 알아서 푼다. 돌아왔을 때 아직 필요하면 다시 켠다.
// - 못 쓰는 브라우저(iOS 16.4 전)나 거절되는 때(배터리가 얼마 없음)에는 그냥 넘어간다. 하던 일은 그대로 된다.
const need = new Set(); // 지금 켜 두어야 하는 까닭
let asking = false, lock = null;

async function sync() {
  if (!need.size) { if (lock) lock.release().catch(() => {}); lock = null; return; }
  if (!navigator.wakeLock || asking || (lock && !lock.released) || document.visibilityState !== 'visible') return;
  asking = true;
  try {
    const l = await navigator.wakeLock.request('screen');
    if (need.size) lock = l; else l.release().catch(() => {}); // 받는 사이에 일이 끝났으면 바로 놓는다
  } catch (e) { /* 켜 두지 못해도 하던 일은 그대로 된다 */ }
  asking = false;
}

export function keepAwake(why, yes) {
  if (yes) need.add(why); else need.delete(why);
  sync();
}
document.addEventListener('visibilitychange', sync);
