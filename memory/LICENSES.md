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
| Nanum Pen Script | Google Fonts 제공판 | SIL OFL 1.1 | https://fonts.googleapis.com/css2?family=Nanum+Pen+Script | https://fonts.google.com/specimen/Nanum+Pen+Script |
| Gaegu | Google Fonts 제공판 | SIL OFL 1.1 | https://fonts.googleapis.com/css2?family=Gaegu | https://fonts.google.com/specimen/Gaegu |
| Black Han Sans | Google Fonts 제공판 | SIL OFL 1.1 | https://fonts.googleapis.com/css2?family=Black+Han+Sans | https://fonts.google.com/specimen/Black+Han+Sans |
| Gowun Dodum | Google Fonts 제공판 | SIL OFL 1.1 | https://fonts.googleapis.com/css2?family=Gowun+Dodum | https://fonts.google.com/specimen/Gowun+Dodum |

- Pretendard는 화면 글꼴이고, 나머지 여섯은 영상 안의 글꼴(테마 글꼴)입니다.
- Gaegu(개구), Black Han Sans(검은고딕), Gowun Dodum(고운돋움)은 새 테마(스케치북, 수채화, 맑은 하늘, 코르크 게시판, 학급 신문, 팝 색종이, 별빛 밤하늘)에 씁니다.

## 기본 음악

4단계의 기본 음악 20곡은 `assets/music/`에 MP3(128kbps)로 담아 두고, 곡을 고르거나 미리 들을 때만 이 사이트에서 받습니다. 앞뒤 무음을 자르고 소리 크기를 고르게 맞춘 것 말고는 고치지 않았습니다. 모두 CC0(저작권을 포기한 곡)이라 출처를 밝히지 않아도 쓸 수 있지만, 고마운 마음으로 적어 둡니다. FreePD 곡은 FreePD.com이 문을 닫은 뒤 Internet Archive에 보관된 파일을 받았습니다(괄호 안은 그 안의 폴더). FreePD.com은 올린 곡을 모두 'Creative Commons 0, No Attribution'으로 내놓았고, 곡마다 지은이는 보관된 FreePD.com 쪽(web.archive.org)과 파일에 적힌 정보로 확인했습니다.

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

- 곡 목록과 앱 이름은 `js/ui/tracks.js`에 있습니다. 분위기 이름과 묶음(잔잔한 곡, 따뜻한 곡, 빠른 곡)은 곡을 올린 곳의 설명과 잰 빠르기·음 밀도로 정했습니다.
- 퍼블릭 도메인이나 CC0 곡도 유튜브 같은 곳에서 드물게 저작권 알림이 잘못 뜰 수 있습니다. 그때는 위 원본 주소를 근거로 이의를 제기할 수 있습니다.

## 시작 소개 사진

앱을 열 때 나오는 시작 소개(약 8초)의 달 사진 12장은 `assets/splash/`에 300×225 WebP로 줄여 담았습니다. 모두 워드프레스 사진 디렉터리(https://wordpress.org/photos/)의 CC0 1.0 사진입니다(https://creativecommons.org/publicdomain/zero/1.0/deed.ko). 출처를 밝히지 않아도 되지만 아래에 적어 둡니다. 이 디렉터리는 사람 얼굴, 눈에 띄는 상표, 개인 정보가 보이는 사진을 받지 않습니다.

| 파일 | 달 | 원래 제목 | 올린 사람 | 사진 페이지 |
| --- | --- | --- | --- | --- |
| m03.webp | 3월 | A classroom featuring stone walls and a uniquely… | sweekar7 | https://wordpress.org/photos/photo/9106978ad3/ |
| m04.webp | 4월 | Japan, Osaka, suburb, Sakura, spring. White flowers and… | Yukinobu Asakawa | https://wordpress.org/photos/photo/80266cf747/ |
| m05.webp | 5월 | A person is holding a small golden trophy… | appealdahal | https://wordpress.org/photos/photo/86669467f2/ |
| m06.webp | 6월 | Close-up of a vibrant blue and periwinkle hydrangea… | Raúl Castro Acuña | https://wordpress.org/photos/photo/2836b15b5d/ |
| m07.webp | 7월 | Hand holding a slice of watermelon with red… | appealdahal | https://wordpress.org/photos/photo/9466a14386/ |
| m08.webp | 8월 | A small rocky islet topped with a lone… | andresper07 | https://wordpress.org/photos/photo/2446b145bd/ |
| m09.webp | 9월 | Two bright yellow sulfur cosmos flowers blooming among… | lfonseca70447 | https://wordpress.org/photos/photo/9286a5199e/ |
| m10.webp | 10월 | Red maple leaves stand out among green and… | 渡邉厚夫(たいちょ渡邉) | https://wordpress.org/photos/photo/6166b05aa2/ |
| m11.webp | 11월 | Japan, Osaka, suburb, ginkgo, autumn, blue sky | Yukinobu Asakawa | https://wordpress.org/photos/photo/63366cd82b/ |
| m12.webp | 12월 | A Christmas tree with lots of large gold… | genepine | https://wordpress.org/photos/photo/7896960e9f/ |
| m01.webp | 1월 | Sunrise over the clouds seen from a mountaintop.… | Som Shrestha | https://wordpress.org/photos/photo/3016aac26d/ |
| m02.webp | 2월 | Photo which is about unity of friends, Sunset… | Sanyogg Shelar | https://wordpress.org/photos/photo/900639d668/ |

- 같은 폴더의 테마 화면 8장(t-polaroid, t-film, t-chalk, t-sky, t-pop, t-news, v-open, v-end)은 이 가운데 4장(4월, 7월, 10월, 12월)으로 엔딩 크레딧이 직접 그린 장면입니다. 엔딩의 이름은 지어낸 이름입니다.
- 사진 속 날짜(달 이름 아래 글자)는 소개를 위해 붙인 것이고, 실제로 찍은 날짜와 장소는 다릅니다.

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
