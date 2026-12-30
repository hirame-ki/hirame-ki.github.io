// 오프닝(js/ui/opening.js)을 보여 줄지 문서 머리에서 먼저 정한다(PRD FC-5).
// 모듈이 늦게 돌아 앱 화면이 잠깐 보였다가 가려지는 일을 막으려고, 보통 스크립트로 html 에 splash-on 을 붙인다.
// 보여 주지 않는 때: 시험 모드(?test, ?nosplash. 단 ?splash 가 있으면 보여 줌), [다음부터 안 보기](S.opt.splash === false),
// 파일로 연 때(file://), 움직임 줄이기 설정, 뒤에서 열린 탭,
// 사진을 넣어 둔 탭을 브라우저가 끝냈다가 다시 연 때(ui/reopened.js 가 2단계에서 까닭을 알린다).
// opening.js 가 4초 안에 돌지 않으면(받기 실패 등) 덮개를 걷어 앱이 가려진 채로 남지 않게 한다.
(function () {
  var html = document.documentElement;
  try {
    var q = new URLSearchParams(location.search);
    if ((q.has('test') || q.has('nosplash')) && !q.has('splash')) return;
    if (location.protocol === 'file:' || document.hidden) return;
    try { if (sessionStorage.getItem('class-year-live')) return; } catch (e) { /* 저장소 없음 */ }
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var opt = null;
    try { opt = JSON.parse(localStorage.getItem('class-year-video') || 'null'); } catch (e) { opt = null; }
    if (opt && opt.splash === false) return;
    html.classList.add('splash-on');
    setTimeout(function () { if (!html.classList.contains('splash-js')) html.classList.remove('splash-on'); }, 4000);
  } catch (e) {
    html.classList.remove('splash-on');
  }
})();
