# 엔딩 크레딧이 쓰는 외부 구성요소

엔딩 크레딧은 아래 라이브러리와 글꼴, 전환 효과를 씁니다. 라이브러리는 원본을 고치지 않고 jsDelivr에서 버전을 고정해 그대로 불러옵니다. 사진, 영상, 이름은 어디로도 보내지 않고 브라우저 안에서만 처리합니다.

## 라이브러리

| 이름 | 버전 | 라이선스 | 불러오는 주소 | 원본 |
| --- | --- | --- | --- | --- |
| Mediabunny | 1.66.6 | MPL-2.0 | https://cdn.jsdelivr.net/npm/mediabunny@1.66.6/dist/bundles/mediabunny.min.mjs | https://github.com/Vanilagy/mediabunny |
| @mediabunny/aac-encoder | 1.66.6 | MPL-2.0 (안에 든 FFmpeg AAC 인코더는 LGPL-2.1 이상) | https://cdn.jsdelivr.net/npm/@mediabunny/aac-encoder@1.66.6/dist/bundles/mediabunny-aac-encoder.min.mjs | https://github.com/Vanilagy/mediabunny |
| heic-to | 1.6.7 | LGPL-3.0 | https://cdn.jsdelivr.net/npm/heic-to@1.6.7/dist/csp/heic-to.js | https://github.com/hoppergee/heic-to |

- Mediabunny는 영상을 읽고 MP4를 만들 때 씁니다.
- @mediabunny/aac-encoder는 브라우저에 AAC 인코더가 없을 때만 불러옵니다.
- heic-to는 HEIC 사진이 들어올 때만 불러옵니다.
- LGPL 구성요소(heic-to, FFmpeg AAC 인코더)는 앱 코드와 섞지 않은 별도 파일입니다. 위 주소의 파일을 같은 이름의 다른 판으로 바꿔 쓸 수 있습니다.

## 글꼴

| 이름 | 버전 | 라이선스 | 불러오는 주소 | 원본 |
| --- | --- | --- | --- | --- |
| Pretendard | 1.3.9 | SIL OFL 1.1 | https://cdn.jsdelivr.net/npm/pretendard@1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.css | https://github.com/orioncactus/pretendard |
| Gowun Batang | Google Fonts 제공판 | SIL OFL 1.1 | https://fonts.googleapis.com/css2?family=Gowun+Batang | https://fonts.google.com/specimen/Gowun+Batang |
| Jua | Google Fonts 제공판 | SIL OFL 1.1 | https://fonts.googleapis.com/css2?family=Jua | https://fonts.google.com/specimen/Jua |
| Noto Serif KR | Google Fonts 제공판 | SIL OFL 1.1 | https://fonts.googleapis.com/css2?family=Noto+Serif+KR | https://fonts.google.com/noto/specimen/Noto+Serif+KR |
| Anton | Google Fonts 제공판 | SIL OFL 1.1 | https://fonts.googleapis.com/css2?family=Anton | https://fonts.google.com/specimen/Anton |
| Instrument Serif | Google Fonts 제공판 | SIL OFL 1.1 | https://fonts.googleapis.com/css2?family=Instrument+Serif | https://fonts.google.com/specimen/Instrument+Serif |
| Gaegu | Google Fonts 제공판 | SIL OFL 1.1 | https://fonts.googleapis.com/css2?family=Gaegu | https://fonts.google.com/specimen/Gaegu |
| Black Han Sans | Google Fonts 제공판 | SIL OFL 1.1 | https://fonts.googleapis.com/css2?family=Black+Han+Sans | https://fonts.google.com/specimen/Black+Han+Sans |
| Gowun Dodum | Google Fonts 제공판 | SIL OFL 1.1 | https://fonts.googleapis.com/css2?family=Gowun+Dodum | https://fonts.google.com/specimen/Gowun+Dodum |
| Bagel Fat One | Google Fonts 제공판 | SIL OFL 1.1 | https://fonts.googleapis.com/css2?family=Bagel+Fat+One | https://fonts.google.com/specimen/Bagel+Fat+One |
| Do Hyeon | Google Fonts 제공판 | SIL OFL 1.1 | https://fonts.googleapis.com/css2?family=Do+Hyeon | https://fonts.google.com/specimen/Do+Hyeon |
| Gasoek One | Google Fonts 제공판 | SIL OFL 1.1 | https://fonts.googleapis.com/css2?family=Gasoek+One | https://fonts.google.com/specimen/Gasoek+One |
| Hahmlet | Google Fonts 제공판 | SIL OFL 1.1 | https://fonts.googleapis.com/css2?family=Hahmlet | https://fonts.google.com/specimen/Hahmlet |
| Song Myung | Google Fonts 제공판 | SIL OFL 1.1 | https://fonts.googleapis.com/css2?family=Song+Myung | https://fonts.google.com/specimen/Song+Myung |
| Gugi | Google Fonts 제공판 | SIL OFL 1.1 | https://fonts.googleapis.com/css2?family=Gugi | https://fonts.google.com/specimen/Gugi |
| Yeon Sung | Google Fonts 제공판 | SIL OFL 1.1 | https://fonts.googleapis.com/css2?family=Yeon+Sung | https://fonts.google.com/specimen/Yeon+Sung |
| Gamja Flower | Google Fonts 제공판 | SIL OFL 1.1 | https://fonts.googleapis.com/css2?family=Gamja+Flower | https://fonts.google.com/specimen/Gamja+Flower |
| Hi Melody | Google Fonts 제공판 | SIL OFL 1.1 | https://fonts.googleapis.com/css2?family=Hi+Melody | https://fonts.google.com/specimen/Hi+Melody |
| Poor Story | Google Fonts 제공판 | SIL OFL 1.1 | https://fonts.googleapis.com/css2?family=Poor+Story | https://fonts.google.com/specimen/Poor+Story |
| Diphylleia | Google Fonts 제공판 | SIL OFL 1.1 | https://fonts.googleapis.com/css2?family=Diphylleia | https://fonts.google.com/specimen/Diphylleia |
| Orbit | Google Fonts 제공판 | SIL OFL 1.1 | https://fonts.googleapis.com/css2?family=Orbit | https://fonts.google.com/specimen/Orbit |
| Paperlogy | 2024 배포판(ExtraBold, Black) | SIL OFL 1.1 | assets/fonts/Paperlogy-8ExtraBold.woff2, assets/fonts/Paperlogy-9Black.woff2 (이 사이트에 함께 둠) | https://www.sandollcloud.com/free-font/21071/Paperlogy |

- Pretendard는 화면 글꼴이고, Paperlogy(페이퍼로지)는 화면의 큰 제목에만 씁니다. 나머지 여섯은 영상 안의 글꼴(테마 글꼴)입니다.
- Gaegu(개구), Black Han Sans(검은고딕), Gowun Dodum(고운돋움)은 영상 테마와 화면의 구역별 글씨체에 씁니다.
- Bagel Fat One(베이글), Do Hyeon(도현), Gasoek One(가석), Hahmlet(함렛), Song Myung(송명), Gugi(구기), Yeon Sung(연성), Gamja Flower(감자꽃), Hi Melody(하이멜로디), Poor Story(푸어스토리), Diphylleia(디필레이아), Orbit(오르빗)은 2026-12-13 에 더한 영상 글씨체입니다. 테마마다 어울리는 것을 쓰고, 1단계의 「글씨체」에서 고를 수 있습니다.

## 기본 음악

4단계의 기본 음악 25곡은 `assets/music/`에 MP3(128kbps)로 담아 두고, 곡을 고르거나 미리 들을 때만 이 사이트에서 받습니다. 앞뒤 무음을 자르고 소리 크기를 고르게 맞춘 것 말고는 고치지 않았습니다. 모두 CC0(저작권을 포기한 곡)이라 출처를 밝히지 않아도 쓸 수 있지만, 고마운 마음으로 적어 둡니다. FreePD 곡은 FreePD.com이 문을 닫은 뒤 Internet Archive에 보관된 파일을 받았습니다(괄호 안은 그 안의 폴더). FreePD.com은 올린 곡을 모두 'Creative Commons 0, No Attribution'으로 내놓았고, 곡마다 지은이는 보관된 FreePD.com 쪽(web.archive.org)과 파일에 적힌 정보로 확인했습니다.

| 앱 이름 | 파일 | 곡 | 지은이·연주 | 라이선스 | 원본 |
| --- | --- | --- | --- | --- | --- |
| 그리운 피아노 | nostalgic-piano.mp3 | Nostalgic Piano | Rafael Krux | CC0 1.0 | https://archive.org/details/freepd (romantic) |
| 뭉클한 피아노 | emotional-piano.mp3 | Emotional Piano | Rafael Krux | CC0 1.0 | https://archive.org/details/freepd (Page2) |
| 다정한 피아노 | lovely-piano-song.mp3 | Lovely Piano Song | Rafael Krux | CC0 1.0 | https://archive.org/details/freepd (romantic) |
| 꿈결 피아노 | dreamy-piano-fantasy.mp3 | Dreamy Piano Fantasy | Rafael Krux | CC0 1.0 | https://archive.org/details/freepd (Page2) |
| 고마운 마음 | motions.mp3 | Motions | Rafael Krux | CC0 1.0 | https://archive.org/details/freepd (upbeat) |
| 반짝이는 별 | shining-stars.mp3 | Shining Stars | Rafael Krux | CC0 1.0 | https://archive.org/details/freepd (romantic) |
| 아쉬운 작별 | patience-party.mp3 | Patience Party | Kevin MacLeod | CC0 1.0 | https://archive.org/details/freepd (romantic) |
| 추억의 하프 | connecting-rainbows.mp3 | Connecting Rainbows | Kevin MacLeod | CC0 1.0 | https://archive.org/details/freepd (world) |
| 포근한 감성 | joeys-song.mp3 | Joey's Song | Kevin MacLeod | CC0 1.0 | https://archive.org/details/freepd (comedy) |
| 몽글몽글 | study-and-relax.mp3 | Study and Relax | Kevin MacLeod | CC0 1.0 | https://archive.org/details/freepd (featured) |
| 따뜻한 기타 | champ-de-tournesol.mp3 | Champ de tournesol | Komiku | CC0 1.0 | https://freemusicarchive.org/music/Komiku/Its_time_for_adventure_/Komiku_-_Its_time_for_adventure_-_03_Champ_de_tournesol |
| 산책길 기타 | la-citadelle.mp3 | La Citadelle | Komiku | CC0 1.0 | https://freemusicarchive.org/music/Komiku/Its_time_for_adventure_/Komiku_-_Its_time_for_adventure_-_05_La_Citadelle |
| 평화로운 오후 | wisdom-in-the-sun.mp3 | Wisdom in the Sun | Kevin MacLeod | CC0 1.0 | https://archive.org/details/freepd (misc) |
| 잔물결 | pond.mp3 | Pond | Rafael Krux | CC0 1.0 | https://archive.org/details/freepd (romantic) |
| 진심을 담아 | sincere-love.mp3 | Sincere Love | Monplaisir | CC0 1.0 | https://archive.org/details/freepd (Page2) |
| 새로운 시작 | from-page-to-practice.mp3 | From Page to Practice | Bryan Teoh | CC0 1.0 | https://archive.org/details/freepd (upbeat) |
| 밝은 내일 | advertime.mp3 | Advertime | Rafael Krux | CC0 1.0 | https://archive.org/details/freepd (upbeat) |
| 명랑한 우쿨렐레 | pickled-pink.mp3 | Pickled Pink | Kevin MacLeod | CC0 1.0 | https://archive.org/details/freepd (upbeat) |
| 귀여운 놀이 | and-just-like-that.mp3 | And Just Like That | Bryan Teoh | CC0 1.0 | https://archive.org/details/freepd (upbeat) |
| 신나는 햇살 | city-sunshine.mp3 | City Sunshine | Kevin MacLeod | CC0 1.0 | https://archive.org/details/freepd (upbeat) |
| 즐거운 소풍 | funshine.mp3 | Funshine | Kevin MacLeod | CC0 1.0 | https://archive.org/details/freepd (upbeat) |
| 날아오르는 꿈 | inventing-flight.mp3 | Inventing Flight | Bryan Teoh | CC0 1.0 | https://archive.org/details/freepd (upbeat) |
| 장난꾸러기 | going-bananas.mp3 | Going Bananas | Bryan Teoh | CC0 1.0 | https://archive.org/details/freepd (comedy) |
| 신나는 쉬는 시간 | wakka-wakka.mp3 | Wakka Wakka | Bryan Teoh | CC0 1.0 | https://archive.org/details/freepd (comedy) |
| 깡충깡충 | my-giant-bunny-friend.mp3 | My Giant Bunny Friend | Bryan Teoh | CC0 1.0 | https://archive.org/details/freepd (comedy) |

- 곡 목록과 앱 이름은 `js/ui/tracks.js`에 있습니다. 분위기 이름과 묶음(잔잔한 곡, 따뜻한 곡, 빠른 곡)은 곡을 올린 곳의 설명과 잰 빠르기·음 밀도로 정했습니다.
- 퍼블릭 도메인이나 CC0 곡도 유튜브 같은 곳에서 드물게 저작권 알림이 잘못 뜰 수 있습니다. 그때는 위 원본 주소를 근거로 이의를 제기할 수 있습니다.

## 화면 그림

`assets/art/` 의 그림 68개(단계 물건, 계절 물건, 폴라로이드 사진 12장, 학교 물건, 스티커, 필름 띠, 색종이)는 이 앱을 만든 사람이 그림 생성 AI(Google Gemini 의 나노바나나)로 직접 만든 그림을 물건마다 오려 WebP 로 줄인 것입니다. 다른 사람의 사진이나 그림을 가져다 쓰지 않았습니다.

- 폴라로이드 속 학교 풍경과 사람은 모두 만들어 낸 그림이고 실제 학교나 사람이 아닙니다.
- 오프닝, 사진 놓는 곳, 단계 머리, 달 이름, 다 만든 화면에 씁니다. 만든 영상에는 들어가지 않습니다.

## 전환 효과

전환 효과 21종은 gl-transitions 3.7.0(MIT)의 GLSL을 `assets/transitions.json`에 담아 씁니다. 원본은 https://github.com/gl-transitions/gl-transitions 입니다. 각 GLSL 머리말에 적힌 저자는 아래와 같습니다.

| 저자 | 전환 |
| --- | --- |
| gre | Fade, Cube, HeartWipe, Snapshot, PhotoDevelop, SlideProjector, Clothesline, SketchDissolve, Highlighter, PaperFold, CardDeal, PetalGust, Snowflake |
| Gaëtan Renaudeau | Directional |
| mikolalysenko | Dreamy |
| rectalogic | CrossZoom |
| Paweł Płóciennik | WaterDrop |
| Sergey Kosarevsky | Swirl |
| bobylito | PolkaDotsCurtain |
| hong | BookFlip |
| Anastasia Dunbar | FilmBurn |

## 라이선스 전문

- MPL-2.0: https://www.mozilla.org/MPL/2.0/
- LGPL-3.0: https://www.gnu.org/licenses/lgpl-3.0.html
- LGPL-2.1: https://www.gnu.org/licenses/old-licenses/lgpl-2.1.html
- MIT(gl-transitions): https://github.com/gl-transitions/gl-transitions/blob/master/LICENSE
- SIL OFL 1.1: https://openfontlicense.org/open-font-license-official-text/
- CC0 1.0: https://creativecommons.org/publicdomain/zero/1.0/
