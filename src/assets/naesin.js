/* 고교 내신 5등급제(2025 고1부터) 계산. 브라우저(window.Naesin)·Node 공용. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Naesin = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // 누적 비율(%): 1등급 10, 2등급 34, 3등급 66, 4등급 90, 5등급 100
  var CUM = [10, 34, 66, 90, 100];

  /**
   * 석차와 동석차 수로 등급을 구한다.
   * 동석차가 있으면 중간석차 = 석차 + (동석차 수 - 1) / 2 를 쓰고,
   * 중간석차 백분율 = 중간석차 / 수강자 수 × 100 이 누적 비율 이하인 첫 등급을 준다.
   */
  function grade(rank, ties, total) {
    rank = Number(rank); ties = Number(ties) || 1; total = Number(total);
    if (!(total > 0) || !(rank >= 1) || ties < 1 || rank + ties - 1 > total) return null;
    var mid = rank + (ties - 1) / 2;
    var pct = mid / total * 100;
    for (var g = 0; g < CUM.length; g++) if (pct <= CUM[g] + 1e-9) return { grade: g + 1, midRank: mid, percent: pct };
    return { grade: 5, midRank: mid, percent: pct };
  }

  /** 동점자가 없을 때 등급별 마지막 석차. 인원이 적으면 1등급이 0명일 수 있다. */
  function cutoffs(total) {
    total = Number(total);
    if (!(total > 0)) return null;
    return CUM.map(function (c) { return Math.floor(total * c / 100 + 1e-9); });
  }

  /** 성취율(원점수 기준 %) → 성취도 A~E */
  function achievement(score) {
    score = Number(score);
    if (!(score >= 0 && score <= 100)) return null;
    return score >= 90 ? 'A' : score >= 80 ? 'B' : score >= 70 ? 'C' : score >= 60 ? 'D' : 'E';
  }

  /** 학점(단위) 가중 평균 등급. rows: [{grade, credits}] */
  function average(rows) {
    var sum = 0, cr = 0;
    rows.forEach(function (r) {
      var g = Number(r.grade), c = Number(r.credits);
      if (g >= 1 && g <= 5 && c > 0) { sum += g * c; cr += c; }
    });
    return cr ? { average: sum / cr, credits: cr } : null;
  }

  return { CUM: CUM, grade: grade, cutoffs: cutoffs, achievement: achievement, average: average };
});
