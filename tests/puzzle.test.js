const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../src/assets/puzzle.js');

test('자모 분해', () => {
  assert.deepEqual(P.decompose('닭'), ['ㄷ', 'ㅏ', 'ㄺ']);
  assert.deepEqual(P.decompose('사과'), ['ㅅ', 'ㅏ', 'ㄱ', 'ㅘ']);
  assert.equal(P.chosung('호랑이'), 'ㅎㄹㅇ');
});

test('조각은 원래 자모의 순열이고 원래 순서와 다르다', () => {
  for (let n = 1; n <= P.WORDS.length; n++) {
    const p = P.puzzle(n);
    assert.deepEqual([...p.tiles].sort(), P.decompose(p.word).sort());
    if (p.tiles.length > 1) assert.notEqual(p.tiles.join(''), P.decompose(p.word).join(''));
  }
});

test('같은 회차는 항상 같은 문제, 단어 목록을 한 바퀴 돌며 모두 나온다', () => {
  assert.deepEqual(P.puzzle(5), P.puzzle(5));
  const seen = new Set();
  for (let n = 1; n <= P.WORDS.length; n++) seen.add(P.puzzle(n).word);
  assert.equal(seen.size, P.WORDS.length);
});

test('단어 중복 없음', () => {
  assert.equal(new Set(P.WORDS.map(w => w[0])).size, P.WORDS.length);
});

test('회차는 한국 날짜 기준', () => {
  assert.equal(P.dayNumber(new Date('2026-12-01T00:00:00+09:00')), 1);
  assert.equal(P.dayNumber(new Date('2026-11-30T15:00:00Z')), 1); // KST 12-01 00:00
  assert.equal(P.dayNumber(new Date('2026-12-12T23:59:00+09:00')), 12);
});

test('정답 확인은 공백·NFD 무시', () => {
  const p = P.puzzle(1);
  assert.ok(P.check(p, ' ' + p.word.normalize('NFD') + ' '));
  assert.ok(!P.check(p, '틀린답'));
});

test('공유 문구에 정답이 없다', () => {
  const p = P.puzzle(3);
  assert.ok(!P.shareText(p, 2, 1).includes(p.word));
});
