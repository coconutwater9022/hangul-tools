const test = require('node:test');
const assert = require('node:assert/strict');
const N = require('../src/assets/naesin.js');

test('경계값: 100명', () => {
  assert.equal(N.grade(10, 1, 100).grade, 1);
  assert.equal(N.grade(11, 1, 100).grade, 2);
  assert.equal(N.grade(34, 1, 100).grade, 2);
  assert.equal(N.grade(35, 1, 100).grade, 3);
  assert.equal(N.grade(66, 1, 100).grade, 3);
  assert.equal(N.grade(90, 1, 100).grade, 4);
  assert.equal(N.grade(91, 1, 100).grade, 5);
  assert.equal(N.grade(100, 1, 100).grade, 5);
});

test('동석차는 중간석차로', () => {
  // 9등 3명 → 중간석차 10 → 10% → 1등급
  const r = N.grade(9, 3, 100);
  assert.equal(r.midRank, 10);
  assert.equal(r.grade, 1);
  // 9등 4명 → 중간석차 10.5 → 2등급
  assert.equal(N.grade(9, 4, 100).grade, 2);
});

test('인원이 적으면 1등급이 없을 수 있다', () => {
  assert.deepEqual(N.cutoffs(9), [0, 3, 5, 8, 9]);
  assert.equal(N.grade(1, 1, 9).grade, 2); // 11.1% > 10%
  assert.deepEqual(N.cutoffs(100), [10, 34, 66, 90, 100]);
  assert.deepEqual(N.cutoffs(250), [25, 85, 165, 225, 250]);
});

test('잘못된 입력', () => {
  assert.equal(N.grade(0, 1, 10), null);
  assert.equal(N.grade(10, 2, 10), null); // 10~11등은 10명 안에 없음
  assert.equal(N.grade(1, 1, 0), null);
  assert.equal(N.cutoffs(0), null);
});

test('성취도', () => {
  assert.deepEqual([95, 90, 89.9, 80, 75, 60, 59].map(N.achievement), ['A', 'A', 'B', 'B', 'C', 'D', 'E']);
  assert.equal(N.achievement(101), null);
});

test('학점 가중 평균', () => {
  const r = N.average([{ grade: 1, credits: 4 }, { grade: 2, credits: 2 }, { grade: '', credits: 3 }]);
  assert.equal(r.credits, 6);
  assert.equal(r.average.toFixed(3), '1.333');
  assert.equal(N.average([]), null);
});
