/* 계산기 페이지 공용 UI 도우미 */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var val = function (id) { var e = $(id); return e ? e.value : ''; };
  /** stats 상자 채우기: items = [[라벨, 값, 강조?], ...] */
  function stats(id, items) {
    var box = $(id); box.innerHTML = '';
    items.forEach(function (it) {
      var d = document.createElement('div');
      d.className = 'stat' + (it[2] ? ' main' : '');
      var k = document.createElement('div'); k.className = 'k'; k.textContent = it[0];
      var v = document.createElement('div'); v.className = 'v'; v.textContent = it[1];
      d.appendChild(k); d.appendChild(v); box.appendChild(d);
    });
  }
  /** ids의 input/change 때 fn 실행, 처음에도 한 번 */
  function on(ids, fn) {
    ids.forEach(function (id) { var e = $(id); if (e) { e.addEventListener('input', fn); e.addEventListener('change', fn); } });
    fn();
  }
  var w = function (n) { return isFinite(n) ? Calc.won(n) + '원' : '-'; };
  window.UI = { $: $, val: val, stats: stats, on: on, w: w };
})();
