# 03. 출력물 · 슬라이드 디자인 규칙 · 엔진 명세 (2026-12-29 리뉴얼)

웹앱이 만들어 내는 것(스킬·프롬프트)의 형태와, 그 결과로 AI가 만드는 슬라이드의 품질 기준을 정한다.
**품질의 원천은 네 가지다: ① 템플릿(§10) ② 엔진의 레이아웃과 모션(§9) ③ 고정 규칙(§3, §5) ④ 출력 전 자체 검수(§5).**

글의 원본은 index.html의 함수다. 이 문서는 구성과 까닭을 적는다. 문장을 고칠 때는 함수를 고친다.

| 글 | 만드는 함수 | 스킬에서의 자리 |
|---|---|---|
| 본문 (13절) | `buildBody(ai, sel, inline)` | `SKILL.md` |
| 레이아웃 | `buildLayouts()` ← `LAYOUTS`, `ICONS` | `references/layouts.md` |
| 디자인 규칙 | `buildRules()` | `references/design-rules.md` |
| 템플릿 표 | `buildTemplates(list)` ← `CATALOG` | `references/templates.md` |

---

## 1. 출력 개요

| 받기 | 파일 | 만드는 곳 |
|---|---|---|
| 스킬 (Claude·ChatGPT) | `lesson-slides.zip` 안에 `lesson-slides/SKILL.md` + `references/` 3개 | `getSkill()` |
| 스킬 (Gemini) | `lesson-slides-gemini.zip` 안에 맨 위 `SKILL.md` + `references/` 3개 | `getSkill()` |
| 프롬프트 | 글 하나 (약 2만 자). 끝에 `[수업자료]` 칸 | `getPrompt()` → `buildPrompt()` |

프롬프트는 AI별로 머리말과 저장 안내(`AI.{이름}`)만 다르다.

## 2. 템플릿을 고르는 규칙 (SKILL.md §2)

고른 것에 따라 세 가지 글이 나온다.

| 받은 것 | §2의 글 |
|---|---|
| 하나 | 기본은 그 템플릿과 색. 이름을 말하면 다른 템플릿으로 바꾼다 |
| 여러 개 | 담은 이름을 적고, 그 가운데서 고른다 |
| 전부 | 표의 모든 템플릿에서 고른다 |

여러 개·전부일 때 고르는 차례:

1. 요청에 템플릿이나 색 이름이 있으면 그것.
2. 없으면 표를 끝까지 훑어 학교급·어울리는 수업·분위기가 자료와 맞는 것을 5~8종 추린다. 짧은 자료(A4 1쪽, 1,500자쯤 아래)에는 글 양 「많이」를, 긴 자료(3쪽, 4,500자쯤 위)에는 「적게」를 뺀다. 색이 모두 어두운 템플릿은 「어울리는 수업」에 이 자료의 **주제**가 적혀 있을 때만 넣는다(과목만 같으면 넣지 않는다).
3. **표지 제목을 먼저 정하고**(자료 제목에서 학년·과목·단원 번호를 뺀 말. 공백을 빼고 20자가 넘으면 줄인다) 그 글자 수(공백은 빼고 문장 부호는 넣음)를 후보 수로 나눈 나머지 + 1번째를 쓴다. 색도 같은 글자 수로 같은 계산을 한다(가를 까닭이 없으면 그 템플릿의 색이 모두 후보다). → AI가 늘 고르던 무난한 것으로 쏠리지 않고 자료마다 다른 디자인이 나온다. (어두움) 색은 주제가 우주·밤·영화·공연일 때만 후보에 넣는다.
4. 첫 줄에 「템플릿: 이름 · 색 | 학년 · 수업 시간 · 장 수」를 적는다. 「다른 템플릿으로」라고 하면 앞에서 쓴 것을 뺀 다음 후보.

스킬의 `templates.md`에는 늘 모든 템플릿이 들어 있다. 프롬프트에는 고른 것만 넣는다(하나면 표를 빼고 값만).

## 3. SKILL.md의 절

1 입력 · 2 템플릿 · 3 수업 설계 · 4 자료에 맞춘 형식 · 5 작업 순서 · 6 글쓰기 · 7 출력 형식 · 8 레이아웃 · 9 사진·영상 · 10 수업 활동 · 11 말로 바꿀 수 있는 것 · 12 하지 않는 것 · 13 답의 형식

- **3 수업 설계**: 학습목표 1~3개 → 도입 3장 → 전개(2~4덩어리, 덩어리마다 설명 → 보여 주기 → 묻기) → 정리 → 확인 문제 2~3장. 기본 14~20장, 자료가 A4 1쪽보다 짧으면 전개를 4~7장으로 줄여 10~14장(같은 말을 되풀이해 늘리지 않는다). 질문만 있는 장은 3장까지. 초등 1~2학년은 항목마다 짧은 한 문장. 자료에 확인 문제가 있으면 그것을 먼저 쓰고 모자란 만큼만 새로 만들어 모두 2~3문항. 발표자 노트에 말할 내용·질문과 예상 답·시간.
- **4 자료에 맞춘 형식**: 자료에 그래프·수치·표·연도·절차·순환·비교·낱말·원문·영상 주소가 있으면 미리보기에 없던 형식이라도 그 장을 만든다. 숫자를 읽을 수 없는 그래프 그림은 지어내지 않고 사진 칸으로 둔다. 시간에 따른 변화뿐 아니라 한 값에 따라 달라지는 다른 값(가격과 수요량)도 꺾은선으로 그린다.
- **8 레이아웃**: 같은 레이아웃은 잇달아 2장까지. 확인 문제는 3장까지 이어져도 된다.
- **6 글쓰기**: 이해를 돕는 예문은 만들어도 되지만 실제 일이나 통계처럼 쓰지 않고 노트에 「만든 예」라고 적는다. 「[확인 필요]」는 연도·수치·인용처럼 사실인지 살펴야 하는 것에만 붙인다.
- **9 출처**: 통계·그래프 아래 `small.credit`, 인용문과 원문에는 `cite`, 꾸민 값이면 「예시 자료」.
- **13 결과를 내는 방법**은 AI마다 다르다(`AI.{이름}.out`): Claude·ChatGPT는 내려받는 파일, Gemini는 캔버스의 HTML 문서 하나(안 되면 코드 블록).
- 위의 문구는 다른 AI에게 스킬만 주고 실제로 만들게 한 뒤, 두 가지로 읽히거나 어긋난 곳을 고친 것이다(2026-12-29, `_test/renewal/out/e2e`).
- 되묻지 않는다. 답의 첫 줄은 「템플릿: 이름 · 색 | 학년 · 수업 시간 · 장 수」이고, 가정한 것에는 「(가정)」을 붙인다. 그다음 HTML 파일 하나, 확인할 곳, 쓰는 법.

## 4. references

- **layouts.md**: 레이아웃마다 언제 · 글 양 · HTML 구조 · 덧붙이는 설명. 끝에 장 안에서 쓰는 표시와 아이콘 이름.
- **design-rules.md**: §1 원칙 · §2 디자인 참조가 왔을 때 · §3 글자와 배치 · §4 사진·아이콘·데이터 · §5 움직임 · §6 검수 체크리스트.
- **templates.md**: 이름 · `data-theme` · 색(`data-tone`) · `data-size` · `data-space` · 글 양 · 그림 · 분위기 · 모습 · 어울리는 수업 · 학교급.

## 5. 디자인 규칙의 요점

- 한 장 한 메시지, 위계, 여백, 일관성, 절제.
- 디자인 참조가 오면 색 8개(`--bg` `--surface` `--ink` `--ink-2` `--accent` `--accent-ink` `--accent-2` `--on-accent`)만 가까운 템플릿에 덮어쓴다. 글자색은 대비 4.5:1 이상.
- 움직임: 모든 장에 들어가며 엔진과 테마가 맡는다. AI는 내용에 맞는 레이아웃을 골라 움직임이 뜻을 갖게 한다.
- 하지 않는 것(AI 티): 템플릿에 없는 색·그라데이션·그림자, 이모지 아이콘, 모든 장 카드 3개, 가운데 정렬 본문, 과장 문구, 느낌표 남발.

## 8. 검증 규칙 (`skillError()`)

| 항목 | 규칙 |
|---|---|
| 스킬 이름 | 1~64자, `^[a-z0-9]+(-[a-z0-9]+)*$`, `claude`·`anthropic` 금지. 지금은 `lesson-slides` 고정 |
| 파일 이름 | 정확히 `SKILL.md` |
| description | 1~1,024자, `<` `>` 금지, 큰따옴표로 감싸기 |
| 본문 길이 | 500줄 이하 (지금 약 180줄) |

근거: 06_SOURCES (Anthropic 스킬 작성 지침, Claude 업로드 오류 목록, Gemini 이름 규칙).

---

## 9. 슬라이드 엔진 명세

### 9-1. 파일과 버전

- `engine/slide-engine.css`, `engine/slide-engine.js` (+ 필요하면 `.min` 버전), 테마 팩 `engine/themes/{이름}.css` (v1.1.0부터)
- 주소: `https://cdn.jsdelivr.net/gh/{계정}/{저장소}@{태그}/engine/slide-engine.css` (js 동일)
- 태그는 `v1.0.0` 형식. 호환이 깨지면 메이저 버전을 올리고 이전 태그는 유지한다. 변경 기록은 `engine/README.md`.
- 크기: v1.3.0은 CSS 약 83KB + JS 약 152KB (압축 전. 내려받을 때는 압축돼 약 68KB). 테마는 따로 불러오며 하나에 12~38KB(압축하면 3~10KB). 선택 기능(KaTeX, QR)은 쓸 때만 고정 버전 CDN에서 불러온다.

### 9-2. HTML 계약

`<main class="deck">` 속성 (오른쪽 칸은 예전 옵션 번호다. 지금 스킬이 쓰는 것은 `data-theme` `data-tone` `data-size` `data-space` `data-ratio` `data-motion` `data-footer` `data-icon` `data-features`이고 나머지는 예전 파일을 위해 남아 있다):

| 속성 | 값 | 옵션 |
|---|---|---|
| `data-ratio` | `16:9` · `4:3` | B1 |
| `data-size` | `m` · `l` · `xl` | B2 |
| `data-space` | `loose` · `normal` · `tight` | B6 |
| `data-title` | `left` · `center` | C3 |
| `data-motion` | `none` · `subtle` · `lively` | E1 |
| `data-enter` | `rise` · `fade` · `blur` · `scale` · `mask` · `type` | E2 |
| `data-transition` | `none` · `fade` · `push` · `zoom` · `morph` | E5 |
| `data-speed` | `slow` · `normal` · `fast` | E10 |
| `data-bg-motion` | `none` · `flow` · `float` · `particles` | E8 |
| `data-img-filter` | `none` · `mono` · `duo` · `dim` | D4 |
| `data-img-shape` | `rect` · `round` · `circle` · `arch` | D3 |
| `data-icon` | `line` · `fill` | D5 |
| `data-footer` | `none` · `page` · `page-title` | I8 |
| `data-head-font` | §10-2 값 | B7 · 테마 |
| `data-deco` | `none` · `dots` · `lines` · `blob` · `frame` · `paper` · `stripe` | 기본형 테마 |
| `data-theme` | 템플릿 이름 (§10-3). 있으면 `data-deco`는 무시한다 | 템플릿 |
| `data-tone` | 그 템플릿의 색 이름. 없으면 기본 색 | 색 |
| `data-fonts` | 직접 수정에서 쓴 글씨체 이름 (엔진이 적는다) | 직접 수정 |
| `data-yt-relay` | 파일로 열었을 때 유튜브를 거쳐 갈 주소 (기본은 웹앱의 `yt.html`) | 영상 |
| `data-lang-extra` | `ja` · `zh` (외국어 글꼴 추가) | H1 |
| `data-features` | 공백으로 구분: `stagger` `draw` `kenburns` `stage` `pen` `spotlight` `zoom` `edit` `overview` `help` `presenter` `progress` `hc` `math` `noprint` | E3 E7 E9 A3 F7 F8 F9 I3 I6 I7 I2 I9 J1 H3 I4 |

`<section class="slide layout-…">` 안에서 쓰는 것:

| 표시 | 뜻 |
|---|---|
| `class="step"` | 클릭할 때마다 하나씩 등장 (E4) |
| `data-stage="도입"` | 수업 단계 표시 (A3) |
| `data-morph="이름"` | 이어지는 전환에서 같은 요소로 연결 (E5 morph) |
| `<aside class="notes">` | 발표자 노트 (section 마지막 자식) |
| `<figure class="img-slot" data-hint="검색어"><img alt="…"></figure>` | 사진 칸 (img 없으면 빈 칸) |
| `<figure class="img-slot" data-video="유튜브 주소나 파일 이름" data-hint="영상: …">` | 영상 칸 (v1.3.0) |
| `<mark>`, `.em-color`, `.em-underline`, `<b>` | 강조 (B5) — `.draw`를 붙이면 그리는 모션 (E6) |
| `<span class="count" data-to="1234">` | 숫자 올라가기 (E6) |
| `<p class="words">` | 단어 하나씩 등장 (E6) |
| `<small class="credit">` | 출처 (D6) |
| `<i class="ico" data-i="이름"></i>` | 아이콘 (§9-7) |
| `<ruby>단어<rt>읽기</rt></ruby>` | 읽기 표기 (H1) |

### 9-3. 화면 맞춤과 조작

- 논리 크기 1920×1080 (4:3은 1440×1080)으로 그리고 화면에 맞게 비율 유지 확대·축소. 남는 부분은 `--bg`로 채운다.
- 단축키:

| 키 | 동작 |
|---|---|
| → · Space · PageDown · Enter | 다음 (클릭 단계 먼저) |
| ← · PageUp | 이전 |
| Home · End | 처음 · 끝 |
| 숫자 + Enter | 해당 장으로 |
| F | 전체 화면 |
| O | 전체 보기 (overview) |
| N | 발표자 노트 보기 |
| P | 발표자 화면 (presenter) |
| E | 편집 모드 (edit), Ctrl+S 저장, Ctrl+Z 되돌리기, Ctrl+Y · Ctrl+Shift+Z 앞으로 (v1.3.0) |
| D · C | 판서 펜 (pen) · 지우기 |
| L | 스포트라이트 (spotlight) |
| M | 배경 움직임 멈추기·다시 (v1.3.0) |
| B · W | 검은 화면 · 흰 화면 |
| H | 고대비 (hc) |
| ? | 단축키 안내 (help) |
| Esc | 열린 것 닫기 |

- 터치: 좌우 밀기, 화면 왼쪽·오른쪽 1/3 탭.
- 주소 `#3` 같은 해시로 해당 장 열기. 마지막 장 기억은 sessionStorage (try/catch).
- 기능이 `data-features`에 없으면 그 단축키는 동작하지 않고 안내에도 나오지 않는다.

### 9-4. 레이아웃 (layouts.md의 원본)

모든 레이아웃은 엔진 CSS가 디자인을 책임진다. AI는 구조만 쓴다.

**항상 포함**

| 레이아웃 | 언제 | 구조 | 제한 |
|---|---|---|---|
| `layout-cover` 표지 | 첫 장 | `p.kicker` · `h1` · `p.sub` · (선택) `p.meta` · (선택) `figure.img-slot` | 제목 2줄 |
| `layout-section` 섹션 구분 | 큰 단원 시작 | `p.num`(01) · `h2` · `p.sub` | 제목 1줄 |
| `layout-goals` 학습목표 | A2 | `h2` · `ol.goals > li` | 3개 이하 |
| `layout-agenda` 목차 | A2 | `h2` · `ol.agenda > li` (현재 항목 `aria-current`) | 6개 이하 |
| `layout-summary` 핵심 요약 | A2 | `h2` · `ul.points > li` | 4개 이하 |
| `layout-exit` 형성평가 | A2·F1 | `h2` · `.quiz` 1~3개 | 3문항 이하 |
| `layout-next` 다음 차시 | A2 | `h2` · `p` | 2줄 |
| `layout-refs` 참고자료 | A2 | `h2` · `ul.refs > li` | 6개 이하 |

**고를 수 있음 (C1)**

| 레이아웃 | 언제 | 구조 | 제한 |
|---|---|---|---|
| `layout-statement` 한 문장 크게 | 핵심 주장·정의 | `p.big` · (선택) `p.by` | 40자 이하 |
| `layout-cards` 카드 | 나란한 2~4개 개념 | `h2` · `.cards > .card > (i.ico) h3 + p` | 카드 2~4개, 카드 제목 12자, 본문 2줄 |
| `layout-compare` 2단 비교 | A vs B | `h2` · `.cols > .col > h3 + ul` (선택 `.vs`) | 한쪽 3항목 |
| `layout-steps` 단계·과정 | 순서가 있는 과정 | `h2` · `ol.steps > li > h3 + p` | 3~5단계, 설명 1줄 |
| `layout-timeline` 연표 | 시간 순서 | `h2` · `ol.timeline > li > time + h3 + p` | 3~6개 |
| `layout-table` 표 | 여러 기준 비교 | `h2` · `table` (`thead` 첫 행) | 머리행을 빼고 5행 × 4열 이하 |
| `layout-split` 사진+설명 | 사진이 중요한 설명 | `.media > figure.img-slot` · `.text > h2 + p/ul` · `data-side="left|right"` | 본문 4줄 |
| `layout-fullbleed` 전면 사진 | 분위기·장면 | `figure.img-slot.bg` · `.overlay > h2 + p` | 제목 1줄 + 1줄 |
| `layout-number` 큰 숫자 | 통계 1~3개 | `.stats > .stat > span.count + p.label` + `small.credit` | 3개 이하 |
| `layout-quote` 인용 | 인용문 | `blockquote > p + cite` | 3줄 |
| `layout-mindmap` 개념도 | 중심 개념과 하위 개념 | `.map > .center + .branch × 3~6` | 가지 6개 이하 |
| `layout-venn` 벤 다이어그램 | 공통점·차이점 | `.venn > .set.a + .set.b + .overlap` (각 `h3 + ul`) | 각 3항목 |
| `layout-question` 질문 | 생각해 보기·발문 | `p.q` · (선택) `p.hint` · (선택) `.timer` | 질문 2줄 |
| `layout-vocab` 용어 카드 | 어휘·용어 | `.vocab > .term + .meaning + .example` | 1장에 1~3개 |
| `layout-chart` 그래프 | 수치 비교 | `h2` · `.chart[data-type="bar|column|line|combo|ratio|pie"] > .bar[data-value][data-label]` + `small.credit`. 계열이 여럿이면 `data-series`. `combo`는 막대+꺾은선(두 축, 기후 그래프): `data-unit="mm,℃" data-series="강수량,기온"` + `data-value="380,25"` | 막대·원 8개, 꺾은선·combo 12개, 계열 3개 이하 |
| `layout-mindmap` 순환 그림 (v1.3.0) | 돌고 도는 과정 | `h2` · `.map.cycle > .branch × 3~6` | 6개 이하 |
| `layout-gallery` 사진 모음 (v1.3.0) | 여러 장을 견줄 때 | `h2` · `.gallery > .shot × 2~4 > figure.img-slot + p` | 4장 이하 |
| `layout-media` 큰 사진·영상 (v1.3.0) | 한 장이나 영상 하나를 크게 | `h2` · `figure.img-slot` | 1개 |

**기능에 딸린 레이아웃**: `layout-activity` (F6: `h2` · `.activity > .role + .time + .output` · 선택 `.timer`), `section.handout` (I5).

엔진 CSS는 각 레이아웃을 `data-size`·`data-space`·`data-title`·`--radius`·`data-deco`에 맞춰 자동으로 조정한다. 레이아웃마다 레퍼런스 덱(§11)에서 5개 테마로 확인한다.

### 9-5. 모션 구현

**모든 장에 모션 그래픽이 들어간다 (v1.3.0, 사용자 요구 2026-12-29).** 세 겹이다.

1. 등장: 화면 전환 + 모든 장의 제목 등장(테마의 `--t-title`) + 형식별 등장(번호 튀어나오기, 아이콘 그려지기, 표 줄마다 나오기, 비교 칸 양쪽에서, 벤 원 겹치기, 그래프 그리기, 용어 뒤집기 등)
2. 내용 속 반복: 단계·연표 번호가 차례로 뛰기, 순환 그림을 도는 점, 강조 막대
3. 배경: 테마의 사물이 계속 천천히 움직인다. 모든 장 형식에 1개 이상 (`_test/renewal/motion.mjs check`로 40장을 모두 확인한다)

`M`을 누르면 2·3만 멈춘다. 아래는 v1.0~1.2부터 있던 규칙이다.


- 등장(E2): 요소별 keyframes. 지속 0.5초 × 속도 배율(E10), 감속 곡선 `cubic-bezier(.2,.8,.2,1)`.
- 차례 등장(E3): 요소 순서대로 `--i`를 매겨 지연 0.08초 × i. 한 장 전체 1초 안에 끝나게 최대 지연을 제한.
- 클릭 단계(E4): `.step`을 순서대로 공개. 이전으로 가면 하나씩 숨김. 인쇄·전체 보기에서는 모두 보임. 고치는 동안에도 모두 보이고, 막대의 ‹ ›는 단계가 아니라 장을 넘긴다.
- 화면 전환(E5): fade · push · zoom은 CSS. morph는 View Transitions API(`document.startViewTransition`)로 같은 `data-morph` 요소를 연결하고, 지원하지 않는 브라우저는 fade로 대체.
- 글자 강조(E6): 형광펜 = 배경 그라데이션 크기 0→100%, 밑줄 = 선 길이 0→100%, 카운트업 = 1초 동안 숫자 증가, 단어 하나씩 = 단어 단위 0.06초 간격.
- 선 그리기(E7): SVG `stroke-dasharray`/`dashoffset`, 연결된 상자가 나타난 뒤에 그려지도록 지연.
- 배경 움직임(E8): flow = 큰 그라데이션 천천히 이동(20초 이상 주기), float = 도형 3~5개 느린 이동, particles = 입자 30개 이하 캔버스. 본문 장에서는 끈다.
- 사진 확대(E9): 12초 동안 1.0→1.08배.
- 동작 줄이기(`prefers-reduced-motion: reduce`)이면 모든 움직임을 끄고 최종 상태를 바로 보여 준다. 교실 컴퓨터는 윈도우의 애니메이션 효과가 꺼져 있는 일이 많아서, 처음 넘길 때 「M을 누르면 움직여요」라고 알리고 M을 누르면 그 브라우저에서는 계속 움직인다(v1.3.0). 깜빡임은 1초에 3번을 넘지 않는다.
- 테마 팩 (v1.1.0): `data-theme`이 있으면 엔진이 장마다 장식 칸 `<div class="se-deco"><i>×6</i></div>`를 넣고(저장 파일에는 남지 않음), 테마 CSS가 그 모양과 움직임을 정한다. 테마 CSS는 변수로 모션을 알린다.
  - `--t-title`: 표지·섹션·한 문장·질문 장의 큰 제목이 나타나는 방식. `mask`(단어가 아래에서 밀려 올라옴) · `chars`(글자 하나씩) · `pop`(단어가 튀어나옴) · `write`(왼쪽부터 써 나감) · `blur`(흐림에서 선명하게)
  - `--t-transition`: `data-transition`이 없을 때의 전환. 기존 값에 `wipe`(닦아내기) · `iris`(원이 열림) · `cover`(위로 덮기) · `curtain`(색 막 세 장이 지나감)이 더해졌다
  - `--t-particles`: `data-bg-motion`이 없을 때 표지·섹션·한 문장·질문 장의 배경 입자. `dust` · `stars` · `snow` · `petals` · `bubbles` · `confetti`
  - `--t-celebrate: 1`: 객관식·O·X 퀴즈를 맞히면 색종이가 터진다 (`data-motion="lively"`일 때도 터진다)
- 테마 CSS가 불러와지지 않았으면 엔진이 자기 주소 옆의 `themes/{이름}.css`를 불러온 뒤 시작한다.

### 9-6. 위젯 마크업과 동작

| 위젯 | 마크업 | 동작 |
|---|---|---|
| 퀴즈 (F1) | `<div class="quiz" data-answer="2"><p class="q">질문</p><ol class="opts"><li>…</li></ol><p class="why">해설</p></div>` · O·X는 `class="quiz ox" data-answer="O"` · 초성은 `class="quiz initials" data-answer="정답" data-hint="ㅈㄷ"` · 단답·서술형은 `class="quiz short"`(답은 `.why`에) | 보기 클릭 → 정답은 ✓·색·굵게, 오답은 ✕ 표시, 해설 공개. 답을 고르면 O·X는 답이 아닌 쪽이, 객관식은 고르지 않은 틀린 보기가 흐려진다(v1.3.0). 숫자 키 1~4로 선택. [다시] 버튼. 초성은 「정답 보기」, 단답·서술형은 「답 보기」를 눌러 연다 |
| 빈칸 (F2) | `<span class="blank" data-answer="광합성"></span>` | 클릭·Enter로 정답 공개/숨김 |
| 타이머 (F3) | `<div class="timer" data-sec="180"></div>` | 큰 mm:ss, 시작·멈춤·다시, 프리셋(1·3·5·10분). 끝나면 1초에 1번 이하로 은은하게 맥박 + "끝!" (소리 없음) |
| 뽑기 (F4) | `<div class="picker" data-min="1" data-max="30"></div>` | [뽑기] → 1.2초 이하 슬롯 효과 → 번호. 뽑힌 번호 제외, [초기화] |
| 손들기 (F10) | `<div class="tally" data-options="찬성,반대"></div>` | 선택지별 +/− 버튼, 막대 그래프 |
| QR (F11) | `<div class="qr" data-url="https://…"></div>` | 고정 버전 QR 라이브러리를 그때만 불러와 그림. 실패하면 주소를 글자로 표시 |
| 사진 칸 (D1) | §9-2 | [내 사진 고르기] → 파일 선택, 끌어다 놓기, 붙여 넣기. [사진 찾기](v1.2.0) → 위키미디어 공용 검색, 고르면 1280px 사진을 파일 안에 담고 `data-credit`에 출처를 적어 칸 구석에 보여 준다. 빈 칸은 점선 + 아이콘 + 검색어 표시. 넣은 뒤엔 [찾기]·[바꾸기]·[지우기] |
| 영상 칸 (v1.3.0) | `figure.img-slot[data-video]` | 파일을 끌어다 놓거나 유튜브 주소를 붙인다. 작은 영상은 파일 안에 담고, 큰 영상은 이름만 적어 같은 폴더에 두게 한다. 장이 넘어가면 멈춘다 |
| 편집 (I3) | `data-features`의 `edit` | E 키 → 글자를 누르면 글씨체·크기·두께·색·형광펜·정렬을 막대에서 바꾼다(v1.3.0). 그래프·큰 숫자·정답·빈칸·QR 주소·코드·시간·번호·투표 보기는 그 위의 단추로 고친다. 장 넣기·복사·순서·지우기(막대 또는 쪽 번호를 눌러 연 전체 보기). 고친 것은 모두 [되돌리기]·[앞으로](Ctrl+Z·Ctrl+Y)로 한 단계씩 오간다. 상단 막대 [저장]·[취소]. 저장 = 엔진이 넣은 표시를 지운 깨끗한 HTML(사진 포함)을 내려받기 |
| 판서 (F7) | `pen` | D 키 → 현재 장 위 캔버스. 색 3개(`--ink`, `--accent`, 빨강), 굵기 2단계, C 지우기. 장마다 따로 기억 |
| 스포트라이트 (F8) | `spotlight` | L 키 → 포인터 주변만 밝게 |
| 크게 보기 (F9) | `zoom` | 사진·표 클릭 → 화면 가득, Esc 닫기 |
| 전체 보기 (I6) | `overview` | O 키 → 모든 장 축소 격자, 클릭으로 이동. 고치는 동안에는 막대의 쪽 번호로도 열리고, 장마다 [지우기]가 붙는다(v1.3.0) |
| 발표자 화면 (I2) | `presenter` | P 키 → 새 창: 현재·다음 장, 노트, 경과 시간. 두 창 동기화 |
| 진행 막대 (I9) | `progress` | 화면 맨 아래 4px `--accent` 막대 |
| 쪽 번호 (I8) | `data-footer` | 오른쪽 아래 24px |
| 단계 표시 (A3) | `stage` | 위쪽에 `data-stage` 값들을 작은 구간으로 표시, 현재 강조 |
| 학습지 (I5) | `section.handout` | 화면에는 안 보임. 단축키 안내 창의 [학습지 인쇄] → A4 세로, 빈칸은 밑줄로 인쇄 |
| 고대비 (J1) | `hc` | H 키 → 검정 글자·흰 배경, 장식·배경 움직임 끔 |
| 수식 (H3) | `math` | 고정 버전 KaTeX를 그때만 불러와 `\( \)`, `\[ \]` 렌더 |

### 9-7. 아이콘 세트

- 오픈소스 아이콘(예: Lucide—ISC, Tabler—MIT 중 하나)에서 40개 안팎을 골라 엔진 JS에 SVG로 넣는다. 라이선스 고지를 `engine/README.md`에 둔다.
- 이름 예: `book` `pencil` `bulb` `question` `check` `x` `clock` `users` `user` `chat` `globe` `map` `calendar` `star` `heart` `flag` `target` `chart` `search` `camera` `music` `film` `home` `leaf` `sun` `cloud` `water` `fire` `school` `trophy` `puzzle` `key` `link` `list` `arrow-right` `quote` `info` `alert` `gift` `scale`
- 이름 목록은 layouts.md 끝에 함께 넣는다 (AI가 없는 이름을 쓰지 않게).

### 9-8. 인쇄

- `@page`: 16:9는 13.333in × 7.5in, 4:3은 10in × 7.5in, 여백 0. 한 장에 한 슬라이드.
- 인쇄할 때: 클릭 단계 모두 보임, 움직임 끔, 조작 버튼·진행 막대 숨김, 빈 사진 칸은 연한 점선만.
- 학습지 인쇄는 A4 세로 별도 스타일.

### 9-9. 접근성

- section에 `aria-roledescription="slide"`, `aria-label="3 / 12"`. 장이 바뀌면 화면 낭독기용 알림 영역 갱신.
- 모든 버튼에 이름, 포커스 표시, 키보드 조작.
- 퀴즈 정답·오답은 색 + 기호 + 글자로 구분 (J2).

### 9-10. 확인할 브라우저

- Chrome, Edge, 네이버 웨일, Safari 최신 두 버전. 전자칠판의 안드로이드 Chrome. 1080p와 4K 화면.

### 9-11. 오프라인 파일로 바꾸기 (웹앱 기능)

- 사용자가 AI가 만든 HTML 파일을 끌어다 놓으면, 엔진 `<link>`·`<script>`를 웹앱이 가진 같은 버전 엔진 코드로 바꿔 `<style>`·`<script>`로 넣고 내려받게 한다.
- 웹 글꼴은 그대로 두되, 없을 때를 대비한 시스템 글꼴 대체 목록이 엔진에 있다.

### 9-12. 빈자리 줄이기 (v1.3.0)

덩어리가 하나인 장(목표·목차·요약·카드·비교·단계·연표·활동·숫자·퀴즈·표·인용·코드·뽑기·가로 막대)에서 내용이 적으면 엔진이 글과 상자를 1.05~1.45배(퀴즈 1.3배, 인용 1.6배까지)로 키운다 (`--se-grow`). 소제목이 한 줄 더 늘어나거나, 글자가 장 제목의 0.86배를 넘거나, 덩어리가 자리의 4분의 3쯤을 넘게 되면 거기서 멈춘다. 카드·비교·단계·연표는 상자를 키운 뒤에도 칸 안의 설명 글이 작으면 그 글만 1.25배까지 더 키운다 (`--se-pz`). 사진+설명 장은 글 쪽(1.4배까지), 용어 장은 카드 전체(1.35배까지)를 키운다. 사진+설명 장에서 제목이 이미 86px에 이른 디자인은 설명 글만 마저 키운다(합쳐서 1.4배까지, 제목의 0.6~0.8배까지) — 그래서 어느 디자인이든 설명 글이 보통 크기에서 49~50px 언저리가 된다. 카드의 제목과 끝 문장은 높이를 맞춘다. 글자를 아주 크게(`xl`) 하면 칸의 소제목과 확인 문제의 질문도 함께 커져서 언제나 설명 글·보기보다 크다 (`--se-hs`). 한 문장 장의 짧은 문장은 화면 폭의 3분의 2까지 키운다(1.5배까지). 한 줄이 그만큼 길면 두 줄로 나누어 키운다(1.3배까지). 저장한 파일에는 남지 않는다.

꺾은선의 값 글자는 선을 피해 앉는다. 낮은 쪽 선의 값은 점 아래나 옆에, 옆 점으로 가파르게 올라가면 선이 없는 쪽으로 비켜 적는다. 큰 숫자(`.count`)는 1만부터, 단위가 있으면 1천부터 쉼표를 찍는다(「2024년」처럼 해를 나타내면 찍지 않는다).

### 9-13. 제목의 줄 나누기 (v1.3.0)

표지·구역·한 문장·질문·인용·장 제목이 두 줄을 넘으면 엔진이 **뜻이 끊기지 않는 자리**에서 줄을 나눈다. 「지진은 왜 특정한 / 곳에서 자주 일어날까」가 아니라 「지진은 왜 특정한 곳에서 / 자주 일어날까」가 된다.

- 낱말 사이마다 어색한 정도를 매긴다(`AFTER` 표와 `seam()`). 쉼표·마침표, 「~면·~고·~서」 뒤와 「은·는」 뒤는 좋은 자리이고, 꾸미는 말(~한, ~는, ~의), 이어지는 말(할 수 있다, 하고 싶다, 하지 않는다), 수와 단위 사이는 나쁜 자리이다. 여기에 줄 길이의 고르기를 더해 가장 좋은 조합을 고른다(`cutBest()`).
- 줄 수는 브라우저가 나눈 그대로 두고 자리만 바꾼다. 표지·구역·질문은 글자를 14%까지 줄여서 훨씬 자연스러워지면 줄인다(`--se-tsz`).
- 줄바꿈은 `<br data-se="br">`로 넣는다. 크기·비율·글꼴이 바뀌면 다시 나누고, 저장한 파일에는 남지 않는다. 고치는 동안에는 건드리지 않는다.
- 강조(`mark`)가 10자 이하이고 문장의 절반이 안 되면 강조 안에서는 나누지 않는다(`.se-nw`). 따옴표·괄호 안에서도 되도록 나누지 않는다.
- 원문에 `<br>`이 있거나 빈칸·아이콘이 든 문장, 확인 문제의 질문은 그대로 둔다.

### 9-14. 엔진 테스트

- `samples/showcase.html?topic=qa`(모든 장 형식 40장)와 `_test/renewal/`의 도구로: 테마마다 `shoot.mjs full`, `contrast.mjs`, `motion.mjs check`. 엔진을 고치면 `engine-check.js`(직접 수정·저장·M 키·키우기), `pdf.mjs`(인쇄).
- 레퍼런스 덱(§11)으로: 기본형 테마 5종, 모든 위젯과 단축키, 동작 줄이기, 4:3.
- 콘솔 오류 0개.

---

## 10. 내장 테마와 글꼴

### 10-1. 내장 테마 토큰 (초안)

| 테마 | bg | surface | ink | ink-2 | accent | accent-ink | accent-2 | 제목 글꼴 | radius | deco |
|---|---|---|---|---|---|---|---|---|---|---|
| 깔끔한 화이트 `white` | #FFFFFF | #F3F4F1 | #16181B | #5B6168 | #FF5A36 | #C2361A | #1E2A44 | pretendard | 16 | dots |
| 따뜻한 종이 `paper` | #FBF7F0 | #F1E9DC | #2B2420 | #6B6058 | #D9643A | #A8461F | #2F5D50 | serif | 8 | paper |
| 차분한 블루그레이 `bluegray` | #F6F8FA | #E8EEF4 | #1A2430 | #566476 | #2F6FE0 | #2457B5 | #F2A93B | pretendard | 12 | lines |
| 싱그러운 그린 `green` | #FFFFFF | #EEF5EA | #142016 | #4E5C50 | #3FAE5A | #23793A | #0F3D2E | rounded | 24 | blob |
| 파스텔 포인트 `pastel` | #FFFDF8 | #FFF1E6 | #222222 | #5E5A55 | #FF8A65 | #B54726 | #6C8EF5 | cute | 28 | blob |

- 값은 초안이다. 구현할 때 대비 계산 스크립트로 `ink`·`ink-2`·`accent-ink`가 `bg`·`surface` 위에서 4.5:1 이상인지 검증하고 맞지 않으면 조정한 뒤 기록한다.

### 10-3. 템플릿 (테마 팩, `engine/themes/{값}.css`)

- 목록과 이름·색·모션 표: `engine/README.md`의 「테마」 (파일에서 만들어 낸다).
- 색은 `:root` 변수 8개로 정한다. 생성 파일의 `<style>`이 이 변수를 덮어쓰면 구성은 그대로 두고 색만 바뀐다. 템플릿에만 있는 보조 색은 테마 안의 변수다.
- 색 버전: 테마 파일 맨 끝의 `[data-theme=…][data-tone=…]` 규칙. 종 수에 넣지 않는다.
- 대비: 모든 색 버전에서 본문·보조·강조 글자가 배경과 면 위에서 4.5:1 이상 (`contrast.mjs`).
- 움직임: 모든 장 형식에 계속 움직이는 사물이 1개 이상 (`motion.mjs check`).
- 특정 캔바·미리캔버스 템플릿을 베끼지 않는다. 흔한 스타일 갈래와 사물에서 새로 그린다.

### 10-2. 제목 글꼴 `data-head-font`

| 값 | 글꼴 | 느낌 (B7) |
|---|---|---|
| `pretendard` | Pretendard Variable (800) | 단정한 고딕 (기본) |
| `rounded` | Gowun Dodum | 부드러운 둥근체 |
| `cute` | Jua | 귀엽고 둥근 제목 (저학년·파스텔) |
| `serif` | Noto Serif KR (700~900) | 진지한 명조 |
| `heavy` | Black Han Sans | 힘 있는 굵은 제목 |

- 본문은 항상 Pretendard Variable. 대체 글꼴: "Apple SD Gothic Neo", "Malgun Gothic", system-ui, sans-serif.
- Pretendard는 jsDelivr 고정 버전, 나머지는 Google Fonts에서 엔진이 필요할 때만 불러온다. 실제 주소와 버전은 구현할 때 확인해 고정한다.
- `data-lang-extra="ja"`이면 일본어 글꼴(Noto Sans JP 또는 Pretendard JP)을, `zh`이면 중국어 글꼴을 추가로 불러온다.

---

## 11. 레퍼런스 덱 `samples/reference-deck.html`

- 엔진으로 만든 기준 덱. 모든 레이아웃·위젯·모션을 담는다. 개발용 테마 전환 버튼(5종)을 둔다.
- 쓰임: 기본형 테마와 위젯 검수. 웹앱 미리보기의 원본은 `samples/showcase.html`(예시 수업 59개 × 9장, `topic=qa` 40장)이다. 디자인마다 표지 그림에 어울리는 수업이 하나씩 있다.
- 수업자료는 사용자에게 받은 테스트 자료를 쓴다 (없으면 중립 주제로 임시 작성하고 표시).
