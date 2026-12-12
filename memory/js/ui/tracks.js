// 기본 음악 25곡 (12-11 사용자 요청: 작별 영상에 어울리게 잔잔하고 따뜻한 곡을 늘리고, 무겁게 들리는 클래식풍 곡은 뺐다.
// 12-12 사용자 요청: 빠른 곡을 5곡 더해 8곡으로 늘렸다).
// 파일은 assets/music/<id>.mp3 이고, 곡을 고르거나 미리 들을 때만 이 사이트에서 받는다. 사진, 영상, 이름과는 상관없다.
// 모두 CC0(저작권을 포기한 곡)이다. 곡 정보와 원본 주소는 LICENSES.md '기본 음악'에 있다.
// 분위기 이름과 묶음은 곡을 올린 곳(FreePD)의 설명과 잰 빠르기·음 밀도로 정했다. dur 는 파일 길이(초)다.
export const TEMPOS = [['slow', '잔잔한 곡'], ['mid', '따뜻한 곡'], ['fast', '빠른 곡']];

export const TRACKS = [
  { id: 'nostalgic-piano', name: '그리운 피아노', tag: '피아노', tempo: 'slow', dur: 193.4, title: 'Nostalgic Piano', by: 'Rafael Krux', lic: 'CC0' },
  { id: 'emotional-piano', name: '뭉클한 피아노', tag: '피아노', tempo: 'slow', dur: 132.3, title: 'Emotional Piano', by: 'Rafael Krux', lic: 'CC0' },
  { id: 'lovely-piano-song', name: '다정한 피아노', tag: '피아노', tempo: 'slow', dur: 95.8, title: 'Lovely Piano Song', by: 'Rafael Krux', lic: 'CC0' },
  { id: 'dreamy-piano-fantasy', name: '꿈결 피아노', tag: '피아노', tempo: 'slow', dur: 158.9, title: 'Dreamy Piano Fantasy', by: 'Rafael Krux', lic: 'CC0' },
  { id: 'motions', name: '고마운 마음', tag: '피아노·현악', tempo: 'slow', dur: 115.8, title: 'Motions', by: 'Rafael Krux', lic: 'CC0' },
  { id: 'shining-stars', name: '반짝이는 별', tag: '피아노·합창', tempo: 'slow', dur: 139.8, title: 'Shining Stars', by: 'Rafael Krux', lic: 'CC0' },
  { id: 'patience-party', name: '아쉬운 작별', tag: '통기타', tempo: 'slow', dur: 241.9, title: 'Patience Party', by: 'Kevin MacLeod', lic: 'CC0' },
  { id: 'connecting-rainbows', name: '추억의 하프', tag: '하프', tempo: 'slow', dur: 112.0, title: 'Connecting Rainbows', by: 'Kevin MacLeod', lic: 'CC0' },
  { id: 'joeys-song', name: '포근한 감성', tag: '피아노·기타', tempo: 'slow', dur: 206.6, title: "Joey's Song", by: 'Kevin MacLeod', lic: 'CC0' },
  { id: 'study-and-relax', name: '몽글몽글', tag: '로파이', tempo: 'slow', dur: 217.7, title: 'Study and Relax', by: 'Kevin MacLeod', lic: 'CC0' },
  { id: 'champ-de-tournesol', name: '따뜻한 기타', tag: '통기타', tempo: 'mid', dur: 116.4, title: 'Champ de tournesol', by: 'Komiku', lic: 'CC0' },
  { id: 'la-citadelle', name: '산책길 기타', tag: '통기타', tempo: 'mid', dur: 159.4, title: 'La Citadelle', by: 'Komiku', lic: 'CC0' },
  { id: 'wisdom-in-the-sun', name: '평화로운 오후', tag: '기타·종', tempo: 'mid', dur: 153.1, title: 'Wisdom in the Sun', by: 'Kevin MacLeod', lic: 'CC0' },
  { id: 'pond', name: '잔물결', tag: '부드럽고 산뜻한', tempo: 'mid', dur: 149.8, title: 'Pond', by: 'Rafael Krux', lic: 'CC0' },
  { id: 'sincere-love', name: '진심을 담아', tag: '우쿨렐레', tempo: 'mid', dur: 101.0, title: 'Sincere Love', by: 'Monplaisir', lic: 'CC0' },
  { id: 'from-page-to-practice', name: '새로운 시작', tag: '설레는 느낌', tempo: 'mid', dur: 134.5, title: 'From Page to Practice', by: 'Bryan Teoh', lic: 'CC0' },
  { id: 'advertime', name: '밝은 내일', tag: '기타·피아노', tempo: 'mid', dur: 132.5, title: 'Advertime', by: 'Rafael Krux', lic: 'CC0' },
  { id: 'pickled-pink', name: '명랑한 우쿨렐레', tag: '우쿨렐레', tempo: 'fast', dur: 175.0, title: 'Pickled Pink', by: 'Kevin MacLeod', lic: 'CC0' },
  { id: 'and-just-like-that', name: '귀여운 놀이', tag: '통통 튀는', tempo: 'fast', dur: 109.1, title: 'And Just Like That', by: 'Bryan Teoh', lic: 'CC0' },
  { id: 'city-sunshine', name: '신나는 햇살', tag: '경쾌한 리듬', tempo: 'fast', dur: 182.6, title: 'City Sunshine', by: 'Kevin MacLeod', lic: 'CC0' },
  { id: 'funshine', name: '즐거운 소풍', tag: '밝고 경쾌한', tempo: 'fast', dur: 162.2, title: 'Funshine', by: 'Kevin MacLeod', lic: 'CC0' },
  { id: 'inventing-flight', name: '날아오르는 꿈', tag: '힘차게 달리는', tempo: 'fast', dur: 140.3, title: 'Inventing Flight', by: 'Bryan Teoh', lic: 'CC0' },
  { id: 'going-bananas', name: '장난꾸러기', tag: '익살스러운', tempo: 'fast', dur: 136.5, title: 'Going Bananas', by: 'Bryan Teoh', lic: 'CC0' },
  { id: 'wakka-wakka', name: '신나는 쉬는 시간', tag: '흥겨운 리듬', tempo: 'fast', dur: 117.9, title: 'Wakka Wakka', by: 'Bryan Teoh', lic: 'CC0' },
  { id: 'my-giant-bunny-friend', name: '깡충깡충', tag: '발랄한', tempo: 'fast', dur: 161.8, title: 'My Giant Bunny Friend', by: 'Bryan Teoh', lic: 'CC0' },
];

export const trackUrl = (t) => `assets/music/${t.id}.mp3`;
export const trackCredit = (t) => `${t.by} 「${t.title}」 · ${t.lic}`;
