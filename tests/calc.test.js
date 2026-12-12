const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../src/assets/calc.js');

const near = (a, b, eps = 1) => assert.ok(Math.abs(a - b) <= eps, `${a} ≉ ${b}`);

test('원리금균등: 1억, 연 4%, 30년', () => {
  const r = C.loanEqualPayment(100000000, 4, 360);
  near(r.monthly, 477415, 1); // 표준 공식값
  near(r.rows.at(-1).balance, 0, 0.01);
  near(r.total, r.monthly * 360, 5);
});

test('원리금균등 0%는 원금 ÷ 개월', () => {
  assert.equal(C.loanEqualPayment(1200000, 0, 12).monthly, 100000);
});

test('원금균등: 1,200만, 연 12%, 12개월', () => {
  const r = C.loanEqualPrincipal(12000000, 12, 12);
  near(r.first, 1000000 + 120000);
  near(r.last, 1000000 + 10000);
  near(r.totalInterest, 780000); // 10000 × (12+…+1)
});

test('만기일시', () => {
  const r = C.loanBullet(10000000, 6, 12);
  near(r.monthly, 50000); near(r.totalInterest, 600000);
});

test('예금 1천만, 3.5%, 12개월, 일반과세 15.4%', () => {
  const r = C.deposit(10000000, 3.5, 12);
  near(r.interest, 350000); assert.equal(r.tax, 53900); near(r.net, 10296100);
});

test('적금 월 10만, 5%, 12개월', () => {
  const r = C.savings(100000, 5, 12);
  assert.equal(r.principal, 1200000);
  near(r.interest, 32500); // 100000 × 0.05/12 × 78
  assert.equal(r.tax, 5000); // 32500 × 15.4% = 5005 → 10원 미만 절사
  near(C.savings(100000, 5, 12, 'none').net, 1232500);
});

test('퇴직금: 3년 재직, 3개월 900만(92일)', () => {
  const r = C.severance('2023-01-01', '2026-01-01', 9000000, 92);
  assert.equal(r.serviceDays, 1096);
  near(r.avgDaily, 97826.09, 0.01);
  near(r.amount, 97826.09 * 30 * 1096 / 365, 1);
  assert.equal(C.severance('2025-06-01', '2026-01-01', 9000000, 92).eligible, false);
});

test('주휴수당', () => {
  assert.equal(C.weeklyHolidayPay(10320, 40).pay, 82560);
  assert.equal(C.weeklyHolidayPay(10320, 20).pay, 41280);
  assert.equal(C.weeklyHolidayPay(10320, 14).eligible, false);
  assert.equal(C.weeklyHolidayPay(10320, 52).hours, 8);
});

test('최저임금 월 환산 209시간', () => {
  const r = C.hourlyToMonthly(10320, 40);
  assert.equal(r.monthlyHours, 209);
  assert.equal(r.monthly, 2156880); // 고용노동부 발표 월 환산액
});

test('부가세', () => {
  assert.deepEqual(C.vatFromSupply(100000), { supply: 100000, vat: 10000, total: 110000 });
  assert.deepEqual(C.vatFromTotal(110000), { supply: 100000, vat: 10000, total: 110000 });
});

test('평수', () => {
  near(C.pyeongToM2(1), 3.3058, 0.0001);
  near(C.m2ToPyeong(84), 25.41, 0.01);
});

test('퍼센트', () => {
  assert.equal(C.percentOf(200, 15), 30);
  assert.equal(C.changeRate(80, 100), 25);
  assert.deepEqual(C.discount(50000, 20), { sale: 40000, saved: 10000 });
});

test('날짜와 만 나이', () => {
  assert.equal(C.daysBetween('2026-12-12', '2027-01-01'), 20);
  assert.equal(C.fmtDate(C.addDays('2026-12-25', 100)), '2027-04-04');
  assert.equal(C.toDate('2026-02-30'), null);
  assert.equal(C.manAge('2010-12-13', '2026-12-12').age, 15);
  assert.equal(C.manAge('2010-12-12', '2026-12-12').age, 16);
  assert.equal(C.manAge('2010-12-12', '2026-12-12').koreanAge, 17);
});

test('수행평가 반영 점수', () => {
  const r = C.weightedScore([{ score: 90, max: 100, weight: 30 }, { score: 18, max: 20, weight: 20 }]);
  near(r.score, 27 + 18, 1e-9);
  assert.equal(r.weightSum, 50);
});

test('원고지 매수', () => {
  const r = C.manuscript('가'.repeat(19) + '\n' + '나'.repeat(40));
  // 문단1: 20칸 → 1줄, 문단2: 41칸 → 3줄
  assert.equal(r.lines, 4); assert.equal(r.pages, 1);
  assert.equal(C.manuscript('가'.repeat(199)).pages, 1);
  assert.equal(C.manuscript('가'.repeat(200)).pages, 2);
});

test('전월세 전환', () => {
  assert.deepEqual(C.jeonseToMonthly(300000000, 100000000, 4.5), { monthly: 750000, converted: 200000000 });
  assert.equal(C.jeonseToMonthly(1e8, 2e8, 4.5), null);
  assert.equal(C.monthlyToJeonse(100000000, 750000, 4.5).jeonse, 300000000);
  assert.equal(C.conversionRate(300000000, 100000000, 900000).toFixed(2), '5.40');
});
test('단가 비교', () => {
  const r = C.unitPrices([{ price: 3980, amount: 500 }, { price: 9900, amount: 1500 }, { price: '', amount: '' }, { price: 5000, amount: 500, count: 2 }], 100);
  assert.equal(Math.round(r[0].unit), 796);
  assert.equal(r[1].unit, 660);
  assert.equal(r[3].unit, 500);
  assert.ok(r[3].cheapest && !r[1].cheapest);
  assert.ok(!isFinite(r[2].unit));
});
test('유류비', () => {
  assert.deepEqual(C.fuelCost(300, 12.5, 1650, 2), { liters: 24, cost: 39600, perPerson: 19800, perKm: 132 });
  assert.equal(C.fuelCost(100, 0, 1650), null);
});
