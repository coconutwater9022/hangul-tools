/* 한글 도구함 핵심 로직. 브라우저(window.Hangul)와 Node(require) 양쪽에서 쓴다. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Hangul = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var CHO = ['ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
  var SBASE = 0xac00, SLAST = 0xd7a3, PER_CHO = 21 * 28;

  var segmenter = (typeof Intl !== 'undefined' && Intl.Segmenter)
    ? new Intl.Segmenter('ko', { granularity: 'grapheme' }) : null;

  /** 사람이 보는 글자 단위(이모지·결합 문자 포함 1글자)로 센다. */
  function graphemes(text) {
    if (segmenter) { var n = 0; for (var _ of segmenter.segment(text)) n++; return n; }
    return Array.from(text).length;
  }

  /** EUC-KR(완성형) 방식 바이트: ASCII 1, 그 밖 2. 채용 사이트의 '바이트' 제한이 대개 이 방식이다. */
  function bytesLegacy(text) {
    var n = 0;
    for (var ch of text) n += ch.codePointAt(0) < 0x80 ? 1 : 2;
    return n;
  }

  function bytesUtf8(text) {
    var n = 0;
    for (var ch of text) {
      var c = ch.codePointAt(0);
      n += c < 0x80 ? 1 : c < 0x800 ? 2 : c < 0x10000 ? 3 : 4;
    }
    return n;
  }

  /**
   * 글자 수를 여러 기준으로 센다.
   * opts.crlf: 줄바꿈을 2글자(\r\n)로 센다. 일부 채용 사이트·윈도 기반 입력창이 이렇게 센다.
   */
  function count(text, opts) {
    opts = opts || {};
    text = String(text).replace(/\r\n?/g, '\n');
    var newlines = (text.match(/\n/g) || []).length;
    var t = opts.crlf ? text.replace(/\n/g, '\r\n') : text;
    var noSpace = text.replace(/\s/g, '');
    var trimmed = text.trim();
    return {
      // Intl.Segmenter는 \r\n을 1글자로 묶으므로 CRLF 기준일 때는 줄바꿈 수를 따로 더한다.
      withSpaces: graphemes(text) + (opts.crlf ? newlines : 0),
      withoutSpaces: graphemes(noSpace),
      words: trimmed ? trimmed.split(/\s+/).length : 0,
      lines: text ? newlines + 1 : 0,
      newlines: newlines,
      bytesLegacy: bytesLegacy(t),
      bytesUtf8: bytesUtf8(t),
      jsLength: t.length
    };
  }

  /** 맥에서 넘어온 '자소 분리'(NFD) 한글이 몇 군데 있는지 센다. */
  function countDecomposed(text) {
    var m = String(text).match(/[ᄀ-ᅟ][ᅠ-ᆧ][ᆨ-ᇿ]?/g);
    return m ? m.length : 0;
  }

  /** 자소 분리 한글을 완성형(NFC)으로 합친다. */
  function toNFC(text) { return String(text).normalize('NFC'); }

  /** 초성만 뽑는다. keepOthers=false면 한글 음절이 아닌 글자는 버린다(공백은 유지). */
  function chosung(text, keepOthers) {
    if (keepOthers === undefined) keepOthers = true;
    var out = '';
    for (var ch of toNFC(text)) {
      var c = ch.codePointAt(0);
      if (c >= SBASE && c <= SLAST) out += CHO[Math.floor((c - SBASE) / PER_CHO)];
      else if (keepOthers || /\s/.test(ch)) out += ch;
    }
    return out;
  }

  return {
    count: count, graphemes: graphemes, bytesLegacy: bytesLegacy, bytesUtf8: bytesUtf8,
    countDecomposed: countDecomposed, toNFC: toNFC, chosung: chosung
  };
});
