# 슬라이드 엔진 (Slide Engine)

AI가 만든 수업 슬라이드(HTML)가 불러 쓰는 엔진이다. 디자인·모션·발표 기능은 엔진이 책임지고, AI는 구조와 내용, 테마 변수만 쓴다.
명세는 `docs/03_OUTPUT_TEMPLATES.md` §9, 옵션과의 대응은 `docs/02_OPTIONS.md`.

## 파일

| 파일 | 내용 |
|---|---|
| `slide-engine.css` | 레이아웃, 그래프, 위젯, 모션, 직접 수정 막대, 인쇄 스타일 |
| `slide-engine.js` | 화면 맞춤, 이동·전환, 위젯, 발표 기능, 아이콘 |
| `themes/{이름}.css` | 디자인 한 종이 파일 하나. 색 버전(`data-tone`)은 같은 파일 안에 있다. 색·글꼴·표지 구성·장식·모션이 든 완성된 디자인 |
| `../samples/reference-deck.html` | 레퍼런스 덱. 레이아웃·위젯 확인용 |
| `../samples/showcase.html` | 웹앱 미리보기의 원본. 주소로 디자인·색·주제를 바꾼다: `?t=ocean&tone=deep&topic=water` (`topic=qa`는 모든 장 형식 40장, `topic=max`는 글이 가장 많은 41장, `long=1`은 긴 표지 제목). 그 밖의 값은 파일 안에 적혀 있다 |

크기: CSS 약 83KB + JS 약 152KB (압축 전. jsDelivr가 압축해 보내면 약 68KB). 테마는 하나에 12~38KB(압축하면 3~10KB)이고 쓰는 것 하나만 불러온다.

## 불러오는 주소

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/hirame-ki/slide-engine@v1.3.0/engine/slide-engine.css">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/hirame-ki/slide-engine@v1.3.0/engine/themes/studio.css">   <!-- 테마 팩을 쓸 때만 -->
<script src="https://cdn.jsdelivr.net/gh/hirame-ki/slide-engine@v1.3.0/engine/slide-engine.js"></script>
```


- 저장소 `hirame-ki/slide-engine`에 `engine/`과 `samples/` 폴더를 그대로 올린다 (GitHub 웹에서 파일 끌어다 놓기).
- 태그는 GitHub 웹의 **Releases → Draft a new release**에서 `v1.0.0`으로 만든다. 태그가 있어야 위 주소가 열린다.
- 웹앱(`index.html`)의 `ENGINE_REPO`, `ENGINE_TAG` 두 값이 이 주소를 만든다. 엔진을 고쳐 새 태그를 만들면 `ENGINE_TAG`도 함께 바꾼다.
- 한 번 만든 태그의 파일은 바꾸지 않는다 (이미 만든 슬라이드가 그 주소를 쓰고 있다). 고치면 새 태그를 만든다.

## 기본 구조

```html
<main class="deck" data-ratio="16:9" data-size="l" data-motion="subtle" data-features="stagger draw pen zoom edit overview help progress"
  data-head-font="pretendard" data-deco="dots">
  <section class="slide layout-cover">
    <p class="kicker">과목 · 단원</p>
    <h1>수업 제목</h1>
    <aside class="notes">발표자 노트</aside>
  </section>
</main>
```

- 테마는 `:root`의 변수 8개(`--bg` `--surface` `--ink` `--ink-2` `--accent` `--accent-ink` `--accent-2` `--radius`)로 정한다.
- `<main>` 속성과 장 안에서 쓰는 표시는 `docs/03_OUTPUT_TEMPLATES.md` §9-2 표와 같다.
- `data-features`가 아예 없으면 `stagger draw pen zoom edit overview help progress`로 본다.

## 테마 (디자인)

```html
<link rel="stylesheet" href="…/engine/slide-engine.css">
<link rel="stylesheet" href="…/engine/themes/pop.css">
…
<main class="deck" data-theme="pop" data-tone="mint" data-ratio="16:9" data-motion="subtle" data-features="stagger draw …">
```

<!--THEMES-->
디자인 56종, 색 버전 226가지.

| 값 | 이름 | 색 (`data-tone` 값, 첫째는 기본) | 제목 등장 | 전환 | 배경 입자 |
|---|---|---|---|---|---|
| `album` | 사진첩 | 크림 · 크라프트 `kraft` · 하늘 `sky` · 밤 `dark` | write | fade | – |
| `archive` | 옛 기록 | 세피아 · 흑백 `gray` · 올리브 `olive` · 청색 공문 `navy` | mask | wipe | – |
| `bento` | 벤토 | 라이트 · 웜톤 `warm` · 쿨톤 `cool` · 다크 `dark` | mask | zoom | – |
| `block` | 블록 | 빨강 · 파랑 `blue` · 초록 `green` · 노랑 `yellow` | pop | push | – |
| `blueprint` | 설계도 | 청사진 · 백도면 `white` · 크라프트 `kraft` · 커팅 매트 `green` | chars | wipe | – |
| `book` | 펼친 책 | 크림 · 남색 양장 `navy` · 초록 양장 `forest` · 장미 `rose` | mask | cover | – |
| `botanic` | 보태닉 | 그린 · 가을 `autumn` · 벚꽃 `cherry` · 겨울 `winter` | blur | fade | petals |
| `brief` | 브리핑 | 네이비 · 그린 `green` · 와인 `wine` · 차콜 `amber` | mask | fade | – |
| `cafe` | 카페 | 라테 · 말차 `olive` · 딸기 `rose` · 칠판 메뉴 `dark` | write | fade | – |
| `chalk` | 칠판 | 초록 · 블랙 `black` · 네이비 `navy` · 화이트보드 `white` | write | wipe | dust |
| `cinema` | 영화 | 극장 · 낮 상영 `ivory` · 청록 `teal` · 시상식 `gold` | mask | curtain | – |
| `code` | 코드 편집기 | 밝은 창 · 어두운 창 `dark` · 미색 `paper` · 민트 `mint` | chars | fade | – |
| `comic` | 만화 | 팝 · 흑백 `mono` · 민트 `mint` · 밤하늘 `night` | pop | curtain | – |
| `cork` | 게시판 | 코르크 · 펠트 `felt` · 타공판 `peg` · 화이트보드 `white` | pop | cover | – |
| `cosmos` | 코스모스 | 골드 · 오로라 `aurora` · 마스 `mars` · 문 `moon` | chars | zoom | stars |
| `crayon` | 크레파스 | 도화지 · 하늘 `sky` · 분홍 `pink` · 밤 `black` | write | cover | – |
| `duo` | 듀오 | 코발트 · 토마토 `tomato` · 포레스트 `forest` · 머스터드 `mustard` | mask | cover | – |
| `folder` | 서류철 | 마닐라 · 파랑 `blue` · 민트 `mint` · 분홍 `pink` | mask | cover | – |
| `gridpaper` | 모눈 공책 | 파랑 · 초록 `green` · 리갈 패드 `yellow` · 분홍 `pink` | write | wipe | – |
| `hanji` | 한지 | 쪽빛 · 단청 `red` · 비취 `jade` · 먹빛 `ink` | mask | curtain | – |
| `info` | 인포그래픽 | 청록 · 옐로 `sun` · 베리 `berry` · 나이트 `night` | mask | push | – |
| `keynote` | 무대 | 검정 · 남색 `navy` · 흰 무대 `white` · 와인 `wine` | blur | fade | – |
| `lab` | 실험실 | 청록 · 오렌지 `orange` · 라임 `lime` · 네이비 `navy` | mask | push | bubbles |
| `letter` | 편지 | 항공우편 · 분홍 편지 `pink` · 민트 `mint` · 크라프트 `kraft` | write | cover | – |
| `line` | 라인 | 살구 · 세이지 `sage` · 스카이 `sky` · 샌드 `sand` | blur | fade | – |
| `magazine` | 매거진 | 클래식 · 네이비 `navy` · 올리브 `olive` · 누아르 `noir` | blur | fade | – |
| `map` | 지도 | 종이 지도 · 해도 `sea` · 지형도 `topo` · 밤 지도 `night` | mask | wipe | – |
| `metro` | 노선도 | 낮 · 심야 `night` · 파스텔 `pastel` · 한 노선 `mono` | mask | push | – |
| `mondrian` | 색면 | 원색 · 파스텔 `pastel` · 모노 `mono` · 어스 `earth` | mask | push | – |
| `mono` | 모노 | 화이트 · 블랙 `black` · 샌드 `sand` · 스카이 `sky` | chars | push | – |
| `museum` | 미술관 | 흰 벽 · 초록 벽 `green` · 자주 벽 `wine` · 모래 벽 `beige` | blur | fade | – |
| `music` | 음악 | 크림 · 재즈 `jazz` · 핑크 `pastel` · 민트 `mint` | mask | wipe | – |
| `news` | 신문 | 조간 · 호외 `white` · 석간 `dark` · 주말판 `salmon` | blur | wipe | – |
| `note` | 공책 | 노랑 · 크라프트 `kraft` · 블루 `blue` · 민트 `mint` | write | cover | – |
| `ocean` | 바다 | 라군 · 심해 `deep` · 산호 `coral` · 모래 `sand` | mask | wipe | bubbles |
| `paint` | 물감 | 삼원색 · 흙 `earth` · 파스텔 `pastel` · 야경 `night` | write | wipe | – |
| `papercut` | 색종이 | 봄 · 여름 `summer` · 가을 `autumn` · 겨울 `winter` | pop | cover | petals |
| `party` | 축제 | 원색 · 파스텔 `pastel` · 골드 `gold` · 겨울 `xmas` | pop | iris | confetti |
| `patchwork` | 조각보 | 빨강 체크 · 깅엄 `blue` · 올리브 `olive` · 겨자 `mustard` | pop | wipe | – |
| `pixel` | 픽셀 게임 | 풀밭 · 하늘 `sky` · 던전 `night` · 사탕 `candy` | pop | iris | – |
| `planner` | 플래너 | 노랑 형광펜 · 분홍 `pink` · 파랑 `blue` · 초록 `green` | write | cover | – |
| `pop` | 팝 | 레몬 · 민트 `mint` · 스카이 `sky` · 피치 `peach` · 그레이프 `grape` | pop | curtain | – |
| `poster` | 포스터 | 빨강 · 파랑 `blue` · 노랑 `yellow` · 초록 `green` | chars | push | – |
| `quizshow` | 퀴즈쇼 | 블루 · 레드 `red` · 그린 `green` · 나이트 `night` | pop | zoom | confetti |
| `retro` | 레트로 | 오렌지 · 민트 `mint` · 선셋 `sunset` · 미드나잇 `midnight` | mask | curtain | – |
| `riso` | 리소 인쇄 | 분홍 파랑 · 주황 초록 `orange` · 초록 빨강 `green` · 빨강 남색 `red` | pop | wipe | – |
| `season` | 사계절 | 봄 벚꽃 · 여름 숲 `summer` · 가을 단풍 `autumn` · 겨울 눈 `winter` | mask | fade | petals |
| `sky` | 하늘 | 맑은 낮 · 노을 `sunset` · 밤하늘 `night` · 비 갠 뒤 `mint` | blur | fade | – |
| `sport` | 운동장 | 트랙 · 잔디 `field` · 코트 `court` · 메달 `gold` | chars | push | – |
| `studio` | 스튜디오 | 블루 · 레드 `red` · 포레스트 `forest` · 머스터드 `mustard` · 나이트 `night` | mask | wipe | – |
| `sumuk` | 수묵 | 먹 · 매화 `plum` · 대나무 `bamboo` · 달밤 `night` | blur | fade | – |
| `textbook` | 교과서 | 하늘 · 새싹 `green` · 진달래 `pink` · 남색 `navy` | mask | wipe | – |
| `ticket` | 티켓 | 에어 · 크라프트 `kraft` · 민트 `mint` · 로즈 `rose` | mask | push | – |
| `watercolor` | 수채화 | 수국 · 들풀 `green` · 노을 `sunset` · 안개 `gray` | blur | fade | – |
| `worksheet` | 활동지 | 먹색 · 파랑 `blue` · 초록 `green` · 빨강 `red` | mask | wipe | – |
| `zoo` | 동물 친구 | 아기 곰 · 토끼 `rabbit` · 개구리 `frog` · 펭귄 `penguin` | pop | iris | – |
<!--THEMES-END-->

- 테마 CSS 파일 이름과 `data-theme` 값은 같아야 한다. 테마 CSS 줄이 없으면 엔진이 자기 주소 옆의 `themes/{이름}.css`를 불러온다.
- `data-theme`이 있으면 `data-deco`는 무시한다. `data-head-font`를 적으면 테마의 제목 글꼴 대신 그 글꼴을 쓴다.
- `data-enter` · `data-transition` · `data-bg-motion`을 적으면 그 값이 테마의 모션보다 앞선다. 적지 않으면 테마가 정한 모션이 나온다.
- 색 바꾸기: 테마 CSS 다음의 `<style>`에서 `:root` 변수 8개(`--bg` `--surface` `--ink` `--ink-2` `--accent` `--accent-ink` `--accent-2` `--on-accent`)를 덮어쓴다. 구성과 모션은 그대로 두고 색만 바뀐다.
- 엔진은 장마다 `<div class="se-deco"><i>×6</i></div>`를 넣고 테마가 그 여섯 칸으로 장식을 그린다. 저장한 파일에는 남지 않는다.
- 새 테마를 만들 때: `[data-theme=이름]{--t-name:이름; --t-title:…; --t-transition:…; --t-particles:…}`를 꼭 넣는다 (`--t-name`으로 테마 CSS가 불러와졌는지 확인한다). 움직임은 `.se-m[data-theme=이름] .slide.is-active …`에만 건다 (`se-m`은 모션이 켜져 있을 때만 붙는다).
- 확인: `samples/reference-deck.html?theme=pop` (오른쪽 위 버튼으로도 바꿀 수 있다).
- `data-tone`은 색만 바꾼다. 없으면 기본 색이다. 색 규칙은 테마 파일 맨 끝에 모여 있다.

## 모션 그래픽 (v1.3.0)

모든 장이 세 겹으로 움직인다. `data-motion="none"`이면 모두 꺼진다. 기기의 애니메이션 효과가 꺼져 있을 때도(`prefers-reduced-motion`) 멈춘 채로 보여 주는데, 이때는 **M**을 누르면 움직이고 그 브라우저가 기억한다(처음 넘길 때 한 번 알려 준다).

| 겹 | 맡는 곳 | 내용 |
|---|---|---|
| 등장 | 엔진 | 화면 전환, 모든 장의 제목 등장 효과(테마의 `--t-title`), 아이콘 선 그리기, 번호 튀어나오기, 표 줄마다 나오기, 비교 칸 양쪽에서 들어오기, 벤 원 겹치기, 그래프 그리기 |
| 내용 속 반복 | 엔진 | 단계·연표 번호가 차례로 뛰기, 순환 그림을 도는 점, 강조한 막대·점, 전면 사진의 느린 확대 |
| 배경 | 테마 | 그 디자인의 사물이 계속 천천히 움직인다. 모든 장 형식에 1개 이상 |

- **M** 키(`SlideEngine.toggle('motion')`)를 누르면 계속 도는 움직임만 멈춘다.
- 테마가 불러 쓰는 키프레임: `se-i-float`(`--mx` `--my`) · `se-i-sway`(`--mr`) · `se-i-spin` · `se-i-pulse`(`--ms`) · `se-i-twinkle`(`--mo`) · `se-i-blink` · `se-i-beat` · `se-i-ring` · `se-i-orbit`. `translate`·`rotate`·`scale`·`opacity`만 쓰므로 `transform`과 겹쳐 걸 수 있다.
- 엔진의 등장 규칙은 `:where()`로 우선순위를 낮춰 두어 테마가 쉽게 바꿀 수 있다.

## 명세에 더한 것 (구현하면서 정한 것)

| 항목 | 내용 |
|---|---|
| 큰 숫자 단위 | `<span class="count" data-to="97" data-unit="%">` — 단위를 작게 붙인다 |
| 그래프 강조 | `<div class="bar hl" …>` — 강조할 막대. 없으면 가장 큰 값을 강조한다. 단위는 `.chart`의 `data-unit` |
| 빈자리 줄이기 (v1.3.0) | 목표·카드·단계·표·문제처럼 덩어리가 하나인 장에서 내용이 적으면 글과 상자를 1.05~1.45배(퀴즈 1.3배, 인용 1.6배까지)로 키운다(`--se-grow`). 카드·비교·단계·연표의 설명 글이 그래도 작으면 그 글만 1.25배까지 더 키운다(`--se-pz`). 사진+설명, 용어 장의 글도 자리가 남으면 커진다. 제목이 이미 큰 디자인은 사진 옆의 설명 글만 1.4배까지 키운다. 카드 제목 높이도 맞춘다. `data-size="xl"`이면 칸의 소제목도 설명 글보다 크게 키운다(`--se-hs`). 한 문장 장의 짧은 문장은 화면 폭의 3분의 2까지 키우고, 한 줄이 그만큼 길면 두 줄로 나누어 키운다. 저장한 파일에는 남지 않는다 |
| 제목의 줄 나누기 (v1.3.0) | 두 줄이 넘는 제목·한 문장·질문을 뜻이 끊기지 않는 자리에서 나눈다(「지진은 왜 특정한 곳에서 / 자주 일어날까」). 짧은 강조는 갈라지지 않는다. 저장한 파일에는 남지 않는다 |
| 꺾은선 값 글자 (v1.3.0) | 선과 겹치지 않는 쪽으로 비켜 앉는다 |
| 큰 숫자 쉼표 (v1.3.0) | 1만부터, `data-unit`이 있으면 1천부터 쉼표를 찍는다(단위가 「년」이면 찍지 않는다) |
| 직접 수정 막대 (v1.3.0) | E 키 → 글자를 누르면 글씨체·크기·두께·색·정렬·형광펜을 바꾼다. 쓴 글씨체는 `<main data-fonts="…">`에 남는다. 색·크기는 그 글자의 `style`에 남는다. 그래프·큰 숫자·정답·빈칸·QR 주소·코드·타이머 시간·뽑기 번호·투표 보기는 그 위에 뜨는 「그래프 고치기」 같은 단추를 눌러 고친다. 고치는 동안에는 클릭 단계(`.step`)가 모두 보이고, 나타나는 움직임 없이 바로 넘어간다 |
| 되돌리기 · 앞으로 (v1.3.0) | 직접 수정 막대의 맨 앞 단추 또는 Ctrl+Z · Ctrl+Y(Ctrl+Shift+Z). 글자, 글씨 모양, 사진·영상, 그래프·정답, 장 넣기·복사·옮기기·지우기를 한 단계씩 100단계까지 되돌린다. 「취소」도 한 단계라 다시 고치기를 켜고 되돌리면 살아난다. 저장한 파일에는 남지 않는다 |
| 장 지우기 (v1.3.0) | 막대의 「이 장 지우기」, 또는 막대의 쪽 번호(3 / 19)를 눌러 전체 보기에서 그림을 보며 지운다. 마지막 한 장은 지우지 않는다 |
| 영상 칸 (v1.3.0) | 사진 칸에 영상 파일을 끌어다 놓거나 유튜브 주소를 붙인다. `<figure class="img-slot" data-video="주소나 파일 이름">`. 큰 파일은 저장 파일에 담지 않고 이름만 적으므로 같은 폴더에 둔다. 컴퓨터에서 파일로 열면 유튜브가 막히는 일이 있어 `yt.html`(웹앱 폴더)을 거친다. 주소를 바꾸려면 `<main data-yt-relay="…">` |
| 그래프 종류 (v1.3.0) | `data-type="bar"`(가로) · `column`(세로) · `line`(꺾은선) · `combo`(막대+꺾은선, 두 축) · `ratio`(띠) · `pie`(원). 계열이 여럿이면 `data-series`, 눈금은 `data-min` `data-max`. `combo`는 `data-unit="mm,℃" data-series="강수량,기온"`에 `data-value="380,25"` |
| 확인 문제 (v1.3.0) | 객관식 `.quiz` · `.quiz.ox` (답을 고르면 답이 아닌 쪽이 흐려진다) · 초성 `.quiz.initials` · 단답·서술형 `.quiz.short`(「답 보기」를 누르면 `.why`가 나온다) |
| 순환 그림 (v1.3.0) | `<div class="map cycle">` — 차례대로 화살표가 도는 그림 |
| 사진 모음·큰 사진 (v1.3.0) | `layout-gallery`(2~4장) · `layout-media`(한 장이나 영상 하나) |
| 글 넘침 안전장치 | 한 장의 내용이 화면을 넘치면 그 장만 최대 80%(아주 큰 글자는 70%)까지 줄여 보여 준다 (잘림 방지) |
| 클릭으로 넘기기 | 마우스는 왼쪽 1/3 = 이전, 나머지 = 다음. 터치는 왼쪽·오른쪽 1/3, 가운데는 도구 막대 |
| 도구 막대 | 키보드가 없는 전자칠판용. 마우스를 움직이거나 가운데를 누르면 왼쪽 아래에 나온다 |
| 한글 입력 상태 | 단축키는 자판 위치(`code`)로 읽어서 한/영 상태와 상관없이 동작한다 |
| 사진 줄이기 | 600KB가 넘는 사진은 긴 쪽 1920px JPEG로 줄여 넣는다 (저장 파일이 커지지 않게) |
| 사진 찾기 (v1.2.0) | 사진 칸의 [사진 찾기]를 누르면 위키미디어 공용(자유 이용 사진)에서 찾는다. 처음 낱말은 `data-hint`의 영어 부분. 고른 사진은 1280px로 받아 파일 안에 담고, `<figure data-credit="사진: 작가 · 라이선스 · Wikimedia Commons">`로 출처를 적어 칸 구석에 보여 준다. 찾을 낱말은 사용자의 브라우저에서 commons.wikimedia.org로 바로 간다(다른 곳으로 보내지 않는다). 끄려면 `.deck`에 `data-photo-search="off"` |
| 사진 출처 | `<figure class="img-slot" data-credit="…">` — 사진 칸 구석에 작게 보인다. 사진을 지우거나 내 사진으로 바꾸면 사라진다 |
| 바깥에서 쓰는 함수 | `SlideEngine.go(n)` `next()` `prev()` `toggle('pen'…)` `html()` `refresh()` `index` `total` |

## 밖에서 불러오는 것 (모두 버전 고정, 쓸 때만)

| 무엇 | 주소 | 언제 |
|---|---|---|
| Pretendard 1.3.9 | cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9 | 항상 (없으면 시스템 글꼴) |
| 제목 글꼴 (Gowun Dodum, Jua, Noto Serif KR, Black Han Sans) | fonts.googleapis.com | `data-head-font`가 그 값일 때 |
| Noto Sans JP / SC | fonts.googleapis.com | `data-lang-extra="ja"`/`"zh"` |
| KaTeX 0.16.11 | cdn.jsdelivr.net/npm/katex@0.16.11 | `data-features`에 `math` |
| qrcode-generator 1.4.4 | cdn.jsdelivr.net/npm/qrcode-generator@1.4.4 | `.qr`이 있을 때 (실패하면 주소를 글자로) |

## 아이콘

40종 + 화면용 6종. 모두 이 엔진을 위해 24×24 선 아이콘으로 직접 그린 것이라 따로 밝힐 라이선스가 없다.
(명세는 Lucide·Tabler 중 하나를 쓰도록 했지만, 경로를 옮겨 적는 과정의 오류와 고지 의무를 피하려고 직접 그렸다.)
이름: `book` `pencil` `bulb` `question` `check` `x` `clock` `users` `user` `chat` `globe` `map` `calendar` `star` `heart` `flag` `target` `chart` `search` `camera` `music` `film` `home` `leaf` `sun` `cloud` `water` `fire` `school` `trophy` `puzzle` `key` `link` `list` `arrow-right` `quote` `info` `alert` `gift` `scale`

## 필요한 브라우저

2023년 이후의 Chrome·Edge·웨일·Safari. CSS `color-mix()`, `:has()`, 개별 변형 속성(`scale`, `translate`), `zoom`을 쓴다.
'이어지는 전환(morph)'은 View Transitions를 지원하는 브라우저에서만 되고, 아니면 페이드로 바뀐다.

## 버전 기록

| 버전 | 날짜 | 내용 |
|---|---|---|
| v1.0.0 | 2026-11-20 | 첫 버전 |
| v1.0.1 | 2026-11-20 | 공개한 클릭 단계·빈칸 정답이 다른 장 위로 비쳐 보이던 문제 수정. 학습목표·요약·목차·퀴즈 보기 안에 `<mark>`·`<b>`를 넣으면 글자가 깨지던 문제 수정. blob 장식에서 질문 장의 물음표가 묻히던 문제 수정. 크기 맞춤 보강(ResizeObserver) |
| v1.1.0 | 2026-11-20 | 테마 팩 8종(`data-theme`, `themes/*.css`), 장식 칸, 큰 제목 등장 효과 5종, 전환 4종 추가(wipe·iris·cover·curtain), 배경 입자 5종 추가(stars·snow·petals·bubbles·confetti), 정답 축하 색종이, `--on-accent` 변수, `data-head-font="pretendard"` 규칙. 기존 파일은 그대로 동작한다 |
| v1.2.0 | 2026-11-20 | 사진 칸에 [사진 찾기](위키미디어 공용 검색 → 파일 안에 담기), 사진 출처 표시(`data-credit`), 빈 사진 칸 버튼 두 개([내 사진 고르기]·[사진 찾기]), 낮은 칸에서는 아이콘·검색어 숨김. |
| v1.3.0 | 2026-12-29 | 디자인을 56종으로 늘리고 색 버전(`data-tone`)을 넣음. 모든 장에 모션 그래픽, M 키(애니메이션 효과가 꺼진 컴퓨터에서는 움직임 켜기). 직접 수정 막대(되돌리기·앞으로, 장 지우기), 영상 칸, 세로 막대·꺾은선·원 그래프, 순환 그림, 사진 모음, 빈자리 줄이기. 기존 파일은 그대로 동작한다 |

## 라이선스

MIT
