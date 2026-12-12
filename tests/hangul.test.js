// 실행: node --test tests/
const test = require('node:test');
const assert = require('node:assert/strict');
const H = require('../src/assets/hangul.js');

test('공백 포함/제외, 단어, 줄', () => {
  const r = H.count('안녕 하세요\n반가워요');
  assert.equal(r.withSpaces, 11);
  assert.equal(r.withoutSpaces, 9);
  assert.equal(r.words, 3);
  assert.equal(r.lines, 2);
});

test('줄바꿈을 2글자로 세는 옵션', () => {
  assert.equal(H.count('가\n나').withSpaces, 3);
  assert.equal(H.count('가\n나', { crlf: true }).withSpaces, 4);
  assert.equal(H.count('가\r\n나').withSpaces, 3); // 입력의 CRLF는 먼저 하나로 정리
});

test('바이트: 레거시(한글 2) / UTF-8(한글 3)', () => {
  const r = H.count('가a 1');
  assert.equal(r.bytesLegacy, 5);
  assert.equal(r.bytesUtf8, 6);
});

test('이모지는 1글자', () => {
  assert.equal(H.count('👍🏽').withSpaces, 1);
  assert.equal(H.count('👍🏽').jsLength, 4);
});

test('빈 문자열', () => {
  const r = H.count('');
  assert.deepEqual([r.withSpaces, r.words, r.lines], [0, 0, 0]);
});

test('자소 분리 감지와 복원', () => {
  const nfd = '한글 파일.txt'.normalize('NFD');
  assert.equal(H.countDecomposed(nfd), 4); // 한·글·파·일
  assert.equal(H.toNFC(nfd), '한글 파일.txt');
  assert.equal(H.countDecomposed('한글'), 0);
});

test('초성 추출', () => {
  assert.equal(H.chosung('대한민국 만세!'), 'ㄷㅎㅁㄱ ㅁㅅ!');
  assert.equal(H.chosung('대한민국 만세!', false), 'ㄷㅎㅁㄱ ㅁㅅ');
  assert.equal(H.chosung('한글'.normalize('NFD')), 'ㅎㄱ');
});
