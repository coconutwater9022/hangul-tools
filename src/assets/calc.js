/* 생활·직장·학생 계산기 로직. 브라우저(window.Calc)·Node 공용. 금액은 원 단위. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Calc = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var num = function (v) { var n = Number(String(v).replace(/[,\s원%]/g, '')); return isFinite(n) ? n : NaN; };
  var won = function (n) { return Math.round(n).toLocaleString('ko-KR'); };

  // ── 최저임금 (고용노동부 고시) ──
  var MIN_WAGE = { 2026: 10320, 2027: 10700 };

  // ── 대출 상환 ──
  /** 원리금균등: 매달 같은 금액. rate는 연이율(%) */
  function loanEqualPayment(principal, ratePct, months) {
    var P = num(principal), r = num(ratePct) / 100 / 12, n = Math.round(num(months));
    if (!(P > 0) || !(n > 0) || !(r >= 0)) return null;
    var pay = r === 0 ? P / n : P * r * Math.pow(1 + r, n) / (Math.pow(1 + r, n) - 1);
    var bal = P, rows = [], totalInt = 0;
    for (var i = 1; i <= n; i++) {
      var it = bal * r, pr = i === n ? bal : pay - it;
      bal -= pr; totalInt += it;
      rows.push({ month: i, payment: pr + it, principal: pr, interest: it, balance: Math.max(bal, 0) });
    }
    return { monthly: pay, totalInterest: totalInt, total: P + totalInt, rows: rows };
  }
  /** 원금균등: 원금은 매달 같고 이자는 줄어든다 */
  function loanEqualPrincipal(principal, ratePct, months) {
    var P = num(principal), r = num(ratePct) / 100 / 12, n = Math.round(num(months));
    if (!(P > 0) || !(n > 0) || !(r >= 0)) return null;
    var pr = P / n, bal = P, rows = [], totalInt = 0;
    for (var i = 1; i <= n; i++) {
      var it = bal * r; bal -= pr; totalInt += it;
      rows.push({ month: i, payment: pr + it, principal: pr, interest: it, balance: Math.max(bal, 0) });
    }
    return { first: rows[0].payment, last: rows[n - 1].payment, totalInterest: totalInt, total: P + totalInt, rows: rows };
  }
  /** 만기일시: 매달 이자만, 만기에 원금 */
  function loanBullet(principal, ratePct, months) {
    var P = num(principal), r = num(ratePct) / 100 / 12, n = Math.round(num(months));
    if (!(P > 0) || !(n > 0) || !(r >= 0)) return null;
    return { monthly: P * r, totalInterest: P * r * n, total: P + P * r * n };
  }

  // ── 예금·적금 (단리, 세전·세후) ──
  var TAX = { normal: 0.154, preferential: 0.095, none: 0 };
  /** 예금: 목돈을 한 번에. months개월, 연이율 단리 */
  function deposit(amount, ratePct, months, taxType) {
    var A = num(amount), r = num(ratePct) / 100, n = num(months), t = TAX[taxType || 'normal'];
    if (!(A > 0) || !(n > 0) || !(r >= 0) || t === undefined) return null;
    var interest = A * r * n / 12, tax = Math.floor(interest * t / 10) * 10;
    return { interest: interest, tax: tax, net: A + interest - tax };
  }
  /** 적금: 매달 같은 금액 납입. 이자 = 월납입 × 연이율/12 × n(n+1)/2 */
  function savings(monthly, ratePct, months, taxType) {
    var M = num(monthly), r = num(ratePct) / 100, n = Math.round(num(months)), t = TAX[taxType || 'normal'];
    if (!(M > 0) || !(n > 0) || !(r >= 0) || t === undefined) return null;
    var principal = M * n, interest = M * r / 12 * n * (n + 1) / 2, tax = Math.floor(interest * t / 10) * 10;
    return { principal: principal, interest: interest, tax: tax, net: principal + interest - tax };
  }

  // ── 퇴직금 (근로자퇴직급여 보장법) ──
  /**
   * 1일 평균임금 = 퇴직 전 3개월 임금 총액 ÷ 그 기간의 총 일수
   * 퇴직금 = 1일 평균임금 × 30 × (재직 일수 ÷ 365). 재직 1년 미만이면 0.
   * wages3m: 퇴직 전 3개월 임금 합, days3m: 그 3개월의 달력 일수(89~92),
   * bonusYear: 1년간 상여금, leaveYear: 1년간 연차수당 (각각 3/12만 더한다)
   */
  function severance(startDate, endDate, wages3m, days3m, bonusYear, leaveYear) {
    var s = toDate(startDate), e = toDate(endDate), W = num(wages3m), D = num(days3m) || 0;
    if (!s || !e || !(e > s) || !(W >= 0)) return null;
    if (!D) { var b = new Date(e); b.setMonth(b.getMonth() - 3); D = daysBetween(b, e); }
    var extra = ((num(bonusYear) || 0) + (num(leaveYear) || 0)) * 3 / 12;
    var service = daysBetween(s, e); // 퇴직일(마지막 근무 다음 날) 기준
    var avgDaily = (W + extra) / D;
    return { serviceDays: service, avgDaily: avgDaily, eligible: service >= 365, amount: service >= 365 ? avgDaily * 30 * service / 365 : 0 };
  }

  // ── 주휴수당 ──
  /** 주 소정근로 15시간 이상이면 (주 근로시간 ÷ 40) × 8 × 시급, 40시간 넘으면 8시간분 */
  function weeklyHolidayPay(hourly, weeklyHours) {
    var w = num(hourly), h = num(weeklyHours);
    if (!(w > 0) || !(h > 0)) return null;
    if (h < 15) return { eligible: false, hours: 0, pay: 0 };
    var hours = Math.min(h, 40) / 40 * 8;
    return { eligible: true, hours: hours, pay: hours * w };
  }
  /** 시급 → 주급·월급(주휴 포함, 월 평균 주수 365/7/12) */
  function hourlyToMonthly(hourly, weeklyHours) {
    var w = num(hourly), h = num(weeklyHours);
    if (!(w > 0) || !(h > 0)) return null;
    var hol = weeklyHolidayPay(w, h), paidHoursWeek = h + hol.hours;
    var weeksPerMonth = 365 / 7 / 12;
    var monthHours = Math.round(paidHoursWeek * weeksPerMonth);
    return { weekly: w * h + hol.pay, monthlyHours: monthHours, monthly: w * monthHours };
  }

  // ── 부가세 ──
  function vatFromSupply(supply) { var s = num(supply); if (!(s >= 0)) return null; var v = Math.floor(s * 0.1); return { supply: s, vat: v, total: s + v }; }
  function vatFromTotal(total) { var t = num(total); if (!(t >= 0)) return null; var s = Math.round(t / 1.1); return { supply: s, vat: t - s, total: t }; }

  // ── 평수 ──
  var M2_PER_PYEONG = 400 / 121; // 1평 = 400/121 ㎡ ≈ 3.3058
  function pyeongToM2(p) { var v = num(p); return v >= 0 ? v * M2_PER_PYEONG : NaN; }
  function m2ToPyeong(m) { var v = num(m); return v >= 0 ? v / M2_PER_PYEONG : NaN; }

  // ── 퍼센트 ──
  function percentOf(a, pct) { return num(a) * num(pct) / 100; }
  function changeRate(from, to) { var a = num(from), b = num(to); return a ? (b - a) / a * 100 : NaN; }
  function discount(price, pct) { var p = num(price), d = num(pct); return { sale: p * (1 - d / 100), saved: p * d / 100 }; }

  // ── 날짜 ──
  function toDate(v) {
    if (v instanceof Date) return isNaN(v) ? null : new Date(v.getFullYear(), v.getMonth(), v.getDate());
    var m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(String(v || '').trim());
    if (!m) return null;
    var d = new Date(+m[1], +m[2] - 1, +m[3]);
    return d.getMonth() === +m[2] - 1 ? d : null;
  }
  function daysBetween(a, b) { // 달력 일수 차이 (b - a)
    var x = toDate(a), y = toDate(b);
    if (!x || !y) return NaN;
    return Math.round((Date.UTC(y.getFullYear(), y.getMonth(), y.getDate()) - Date.UTC(x.getFullYear(), x.getMonth(), x.getDate())) / 864e5);
  }
  function addDays(a, n) { var d = toDate(a); if (!d) return null; d.setDate(d.getDate() + Math.round(num(n))); return d; }
  function fmtDate(d) { return d ? d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') : ''; }
  /** 만 나이 (2023-06-28부터 법적·사회적 나이 기준) */
  function manAge(birth, on) {
    var b = toDate(birth), d = toDate(on || new Date());
    if (!b || !d || d < b) return null;
    var age = d.getFullYear() - b.getFullYear();
    if (d.getMonth() < b.getMonth() || (d.getMonth() === b.getMonth() && d.getDate() < b.getDate())) age--;
    return { age: age, yearAge: d.getFullYear() - b.getFullYear(), koreanAge: d.getFullYear() - b.getFullYear() + 1 };
  }

  // ── 학생: 수행평가 반영 점수 ──
  /** items: [{score, max, weight}] → 반영 점수 합 (weight는 반영 비율 %) */
  function weightedScore(items) {
    var total = 0, wsum = 0;
    for (var i = 0; i < items.length; i++) {
      var s = num(items[i].score), m = num(items[i].max), w = num(items[i].weight);
      if (!(m > 0) || !(w >= 0) || !(s >= 0) || s > m) continue;
      total += s / m * w; wsum += w;
    }
    return wsum ? { score: total, weightSum: wsum } : null;
  }

  // ── 학생: 원고지 매수 ──
  /**
   * 200자 원고지(한 줄 20칸, 10줄) 기준 대략 매수.
   * 문단 첫 칸은 들여쓰기 1칸, 문단이 끝난 줄의 남은 칸은 비운다. 글자·공백·문장부호는 1칸.
   */
  function manuscript(text, cols, rowsPerPage) {
    cols = cols || 20; rowsPerPage = rowsPerPage || 10;
    var paras = String(text).split(/\n+/).map(function (p) { return p.trim(); }).filter(Boolean);
    var lines = 0, cells = 0;
    paras.forEach(function (p) {
      var n = Array.from(p).length + 1; // 들여쓰기 1칸
      cells += n; lines += Math.ceil(n / cols);
    });
    return { paragraphs: paras.length, cells: cells, lines: lines, pages: lines ? Math.ceil(lines / rowsPerPage) : 0, exactPages: lines / rowsPerPage };
  }

  // ── 전월세 전환 ──
  /** 전세 → 월세: (전세금 − 새 보증금) × 전환율 ÷ 12 */
  function jeonseToMonthly(jeonse, deposit, ratePct) {
    var J = num(jeonse), D = num(deposit), r = num(ratePct) / 100;
    if (!(J > 0) || !(D >= 0) || D > J || !(r > 0)) return null;
    return { monthly: Math.round((J - D) * r / 12), converted: J - D };
  }
  /** 월세 → 전세: 보증금 + 월세 × 12 ÷ 전환율 */
  function monthlyToJeonse(deposit, monthly, ratePct) {
    var D = num(deposit), M = num(monthly), r = num(ratePct) / 100;
    if (!(D >= 0) || !(M > 0) || !(r > 0)) return null;
    return { jeonse: Math.round(D + M * 12 / r), converted: Math.round(M * 12 / r) };
  }
  /** 실제 전환율(%) = 월세 × 12 ÷ (전세금 − 보증금) × 100 */
  function conversionRate(jeonse, deposit, monthly) {
    var J = num(jeonse), D = num(deposit), M = num(monthly);
    if (!(J > D) || !(M > 0)) return NaN;
    return M * 12 / (J - D) * 100;
  }

  // ── 단가 비교 ──
  /** items: [{price, amount, count}] → 기준량(per)당 가격과 가장 싼 것 */
  function unitPrices(items, per) {
    per = num(per) > 0 ? num(per) : 100;
    var rows = items.map(function (it, i) {
      var p = num(it.price), a = num(it.amount), c = (it.count === '' || it.count == null) ? 1 : num(it.count);
      var ok = p >= 0 && a > 0 && c > 0;
      return { i: i, unit: ok ? p / (a * c) * per : NaN };
    });
    var valid = rows.filter(function (r) { return isFinite(r.unit); });
    var min = valid.length ? Math.min.apply(null, valid.map(function (r) { return r.unit; })) : NaN;
    rows.forEach(function (r) { r.cheapest = valid.length > 1 && r.unit === min; r.vsMin = isFinite(r.unit) && min > 0 ? (r.unit / min - 1) * 100 : NaN; });
    return rows;
  }

  // ── 유류비 ──
  function fuelCost(km, kmPerL, pricePerL, people) {
    var K = num(km), E = num(kmPerL), P = num(pricePerL), n = num(people) > 0 ? Math.round(num(people)) : 1;
    if (!(K >= 0) || !(E > 0) || !(P >= 0)) return null;
    var liters = K / E, cost = liters * P;
    return { liters: liters, cost: Math.round(cost), perPerson: Math.round(cost / n), perKm: P / E };
  }

  return {
    MIN_WAGE: MIN_WAGE, won: won, num: num,
    loanEqualPayment: loanEqualPayment, loanEqualPrincipal: loanEqualPrincipal, loanBullet: loanBullet,
    deposit: deposit, savings: savings, severance: severance,
    weeklyHolidayPay: weeklyHolidayPay, hourlyToMonthly: hourlyToMonthly,
    vatFromSupply: vatFromSupply, vatFromTotal: vatFromTotal,
    M2_PER_PYEONG: M2_PER_PYEONG, pyeongToM2: pyeongToM2, m2ToPyeong: m2ToPyeong,
    percentOf: percentOf, changeRate: changeRate, discount: discount,
    toDate: toDate, daysBetween: daysBetween, addDays: addDays, fmtDate: fmtDate, manAge: manAge,
    weightedScore: weightedScore, manuscript: manuscript,
    jeonseToMonthly: jeonseToMonthly, monthlyToJeonse: monthlyToJeonse, conversionRate: conversionRate,
    unitPrices: unitPrices, fuelCost: fuelCost
  };
});
