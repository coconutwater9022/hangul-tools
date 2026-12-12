/* 한글 조각 퍼즐: 하루 한 단어. 단어를 자모 조각으로 흩어 놓고, 주제 힌트로 원래 단어를 맞힌다. 브라우저(window.Puzzle)·Node 공용. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Puzzle = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'.split('');
  var JUNG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'.split('');
  var JONG = ['', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];

  // [단어, 주제]. 2~4글자의 흔한 낱말.
  var WORDS = [
    ['사과', '과일'], ['바나나', '과일'], ['수박', '과일'], ['딸기', '과일'], ['복숭아', '과일'], ['포도', '과일'], ['귤', '과일'], ['참외', '과일'], ['자두', '과일'], ['망고', '과일'],
    ['김치', '음식'], ['떡볶이', '음식'], ['비빔밥', '음식'], ['라면', '음식'], ['김밥', '음식'], ['불고기', '음식'], ['냉면', '음식'], ['만두', '음식'], ['순두부', '음식'], ['삼겹살', '음식'],
    ['호랑이', '동물'], ['고양이', '동물'], ['강아지', '동물'], ['코끼리', '동물'], ['다람쥐', '동물'], ['펭귄', '동물'], ['기린', '동물'], ['거북이', '동물'], ['오리', '동물'], ['여우', '동물'],
    ['연필', '학용품'], ['지우개', '학용품'], ['공책', '학용품'], ['필통', '학용품'], ['가위', '학용품'], ['풀', '학용품'], ['자', '학용품'], ['색연필', '학용품'], ['형광펜', '학용품'], ['책가방', '학용품'],
    ['서울', '도시'], ['부산', '도시'], ['대구', '도시'], ['인천', '도시'], ['광주', '도시'], ['대전', '도시'], ['울산', '도시'], ['제주', '도시'], ['수원', '도시'], ['전주', '도시'],
    ['축구', '운동'], ['야구', '운동'], ['농구', '운동'], ['배구', '운동'], ['수영', '운동'], ['태권도', '운동'], ['탁구', '운동'], ['줄넘기', '운동'], ['달리기', '운동'], ['배드민턴', '운동'],
    ['봄', '계절·날씨'], ['여름', '계절·날씨'], ['가을', '계절·날씨'], ['겨울', '계절·날씨'], ['무지개', '계절·날씨'], ['눈사람', '계절·날씨'], ['장마', '계절·날씨'], ['태풍', '계절·날씨'], ['소나기', '계절·날씨'], ['안개', '계절·날씨'],
    ['냉장고', '집 안 물건'], ['세탁기', '집 안 물건'], ['텔레비전', '집 안 물건'], ['의자', '집 안 물건'], ['침대', '집 안 물건'], ['거울', '집 안 물건'], ['시계', '집 안 물건'], ['우산', '집 안 물건'], ['베개', '집 안 물건'], ['이불', '집 안 물건'],
    ['의사', '직업'], ['선생님', '직업'], ['소방관', '직업'], ['경찰관', '직업'], ['요리사', '직업'], ['가수', '직업'], ['화가', '직업'], ['기자', '직업'], ['약사', '직업'], ['농부', '직업'],
    ['기차', '탈것'], ['비행기', '탈것'], ['자전거', '탈것'], ['버스', '탈것'], ['지하철', '탈것'], ['택시', '탈것'], ['배', '탈것'], ['오토바이', '탈것'], ['헬리콥터', '탈것'], ['트럭', '탈것'],
    ['피아노', '악기'], ['기타', '악기'], ['바이올린', '악기'], ['드럼', '악기'], ['장구', '악기'], ['가야금', '악기'], ['리코더', '악기'], ['하모니카', '악기'], ['첼로', '악기'], ['플루트', '악기'],
    ['해바라기', '꽃·나무'], ['장미', '꽃·나무'], ['진달래', '꽃·나무'], ['개나리', '꽃·나무'], ['무궁화', '꽃·나무'], ['소나무', '꽃·나무'], ['벚꽃', '꽃·나무'], ['국화', '꽃·나무'], ['튤립', '꽃·나무'], ['은행나무', '꽃·나무']
  ];

  /** 한 글자 → [초, 중, 종] (종성 없으면 두 개) */
  function decomposeSyllable(ch) {
    var c = ch.charCodeAt(0) - 0xac00;
    if (c < 0 || c > 11171) return [ch];
    var cho = Math.floor(c / 588), jung = Math.floor(c % 588 / 28), jong = c % 28;
    return jong ? [CHO[cho], JUNG[jung], JONG[jong]] : [CHO[cho], JUNG[jung]];
  }
  function decompose(word) { return Array.from(word).reduce(function (a, ch) { return a.concat(decomposeSyllable(ch)); }, []); }
  function chosung(word) { return Array.from(word).map(function (ch) { return decomposeSyllable(ch)[0]; }).join(''); }

  // 결정적 난수 (mulberry32)
  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function shuffle(arr, seed) {
    var a = arr.slice(), r = rng(seed);
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    // 섞은 결과가 원래 순서와 같으면 한 칸 돌린다
    if (a.length > 1 && a.join('') === arr.join('')) a.push(a.shift());
    return a;
  }

  var EPOCH = Date.UTC(2026, 11, 1); // 1회 = 2026-12-01 (한국 날짜 기준)
  /** 한국 시간 날짜 기준 회차 (1부터) */
  function dayNumber(date) {
    var d = date || new Date();
    var kst = new Date(d.getTime() + 9 * 3600e3);
    return Math.floor((Date.UTC(kst.getUTCFullYear(), kst.getUTCMonth(), kst.getUTCDate()) - EPOCH) / 864e5) + 1;
  }
  /** 회차 → 문제. 연속한 날이 같은 주제가 되지 않도록 서로소 보폭으로 고른다. */
  function puzzle(n) {
    var i = ((n - 1) * 37 % WORDS.length + WORDS.length) % WORDS.length;
    var w = WORDS[i][0];
    return { number: n, word: w, topic: WORDS[i][1], length: Array.from(w).length, tiles: shuffle(decompose(w), n * 7919 + 1), chosung: chosung(w) };
  }
  function check(p, guess) { return String(guess || '').normalize('NFC').replace(/\s+/g, '') === p.word; }

  /** 공유용 결과 문구 (정답은 넣지 않는다) */
  function shareText(p, tries, hints, url) {
    return '한글 조각 퍼즐 #' + p.number + ' ' + (p.length) + '글자\n'
      + '🧩'.repeat(Math.min(tries, 10)) + ' ' + tries + '번 만에 ' + (hints ? '(힌트 ' + hints + '개)' : '(힌트 없이)') + '\n' + (url || '');
  }

  return { WORDS: WORDS, decompose: decompose, chosung: chosung, shuffle: shuffle, dayNumber: dayNumber, puzzle: puzzle, check: check, shareText: shareText };
});
