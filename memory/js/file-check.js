// index.html 을 두 번 눌러 열면(file://) 브라우저가 모듈 스크립트를 막아 앱이 켜지지 않는다.
// 그때만 여는 법을 알려 준다. 모듈이 아닌 보통 스크립트라 file:// 에서도 돈다.
if (location.protocol === 'file:') {
  document.addEventListener('DOMContentLoaded', function () {
    var box = document.getElementById('fileNotice');
    if (!box) return;
    // 만드는 폴더(memory-작업)에는 「엔딩크레딧_열기」가 있고, 그 밖(배포한 사본 등)에는 웹 주소로 안내한다.
    var dev = decodeURIComponent(location.pathname).indexOf('/memory-작업/') >= 0;
    var drop = document.getElementById(dev ? 'fileDoWeb' : 'fileDoDev');
    if (drop) drop.remove();
    box.hidden = false;
  });
}
