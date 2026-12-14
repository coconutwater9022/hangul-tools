#!/usr/bin/env node
// 정적 사이트 빌드: src/pages/*.html 을 src/layout.html 에 끼워 dist/ 로 만든다. 의존성 없음.
//   SITE_URL=https://example.github.io/repo  (canonical, sitemap에 쓰임. 없으면 생략)
//   ADSENSE_CLIENT=ca-pub-XXXXXXXXXXXXXXXX   (승인 후에만. 넣으면 광고 스크립트와 ads.txt 생성)
//   GOATCOUNTER=code                          (GoatCounter 방문 통계. 쿠키 없음)
//   CONTACT_EMAIL=...                        (소개·개인정보 페이지의 연락처. 없으면 GitHub 이슈 안내)
//   EXPLICIT_INDEX=1                         (링크를 x/index.html 로. Hugging Face 정적 Space 등)
'use strict';
const fs = require('fs');
const path = require('path');

const SRC = path.join(__dirname, 'src');
const OUT = path.join(__dirname, 'dist');
const SITE_URL = (process.env.SITE_URL || '').replace(/\/$/, '');
const ADSENSE = process.env.ADSENSE_CLIENT || '';
const CONTACT = process.env.CONTACT_EMAIL || '';
const GOATCOUNTER = (process.env.GOATCOUNTER || '').replace(/[^a-z0-9-]/g, '');
const REPO_URL = (process.env.REPO_URL || '').replace(/\/$/, '');
// EXPLICIT_INDEX=1: 상대 링크 'x/'를 'x/index.html'로 (폴더 주소를 index.html로 이어 주지 않는 호스팅용)
const EXPLICIT_INDEX = !!process.env.EXPLICIT_INDEX;
const explicit = html => EXPLICIT_INDEX ? html.replace(/href="([^":#?]*\/)"/g, 'href="$1index.html"') : html;

const NAV = [
  ['char-count/', '글자수 세기'],
  ['nfc-fix/', '자소 분리 복원'],
  ['calc/', '생활 계산기'],
  ['study/', '학생 도구'],
  ['puzzle/', '오늘의 퍼즐'],
  ['guide/', '가이드'],
];

const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

function parse(file) {
  const raw = fs.readFileSync(file, 'utf8');
  const m = raw.match(/^<!--\s*([\s\S]*?)-->\s*/);
  const meta = {};
  if (m) for (const line of m[1].split('\n')) {
    const i = line.indexOf(':');
    if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  }
  return { meta, body: m ? raw.slice(m[0].length) : raw };
}

// <!--ads-->…<!--/ads--> 는 광고가 있을 때만, <!--noads-->…<!--/noads--> 는 없을 때만 남긴다.
function adBlocks(body) {
  const drop = ADSENSE ? 'noads' : 'ads', keep = ADSENSE ? 'ads' : 'noads';
  return body
    .replace(new RegExp(`<!--${drop}-->[\\s\\S]*?<!--/${drop}-->\\n?`, 'g'), '')
    .replace(new RegExp(`<!--/?${keep}-->\\n?`, 'g'), '')
    .replace(GOATCOUNTER ? /<!--nostats-->[\s\S]*?<!--\/nostats-->\n?/g : /<!--stats-->[\s\S]*?<!--\/stats-->\n?/g, '')
    .replace(GOATCOUNTER ? /<!--\/?stats-->\n?/g : /<!--\/?nostats-->\n?/g, '');
}

function render(layout, slug, { meta, body }) {
  body = adBlocks(body);
  const depth = slug === '' ? 0 : slug.split('/').filter(Boolean).length;
  const root = depth ? '../'.repeat(depth) : './';
  const nav = NAV.map(([href, label]) =>
    `<a href="${root}${href}"${slug.startsWith(href) ? ' aria-current="page"' : ''}>${label}</a>`).join('');
  const head = [
    SITE_URL ? `<link rel="canonical" href="${SITE_URL}/${slug}">` : '',
    GOATCOUNTER ? `<script data-goatcounter="https://${GOATCOUNTER}.goatcounter.com/count" async src="https://gc.zgo.at/count.js"></script>` : '',
    ADSENSE ? `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE}" crossorigin="anonymous"></script>` : '',
  ].filter(Boolean).join('\n');
  const contact = CONTACT
    ? `<a href="mailto:${esc(CONTACT)}">${esc(CONTACT)}</a>`
    : (REPO_URL ? `<a href="${esc(REPO_URL)}/issues">GitHub 저장소 이슈</a>` : '이 사이트의 GitHub 저장소 이슈');
  return layout
    .replace(/{{title}}/g, esc(meta.title || '한글 도구함'))
    .replace(/{{description}}/g, esc(meta.description || ''))
    .replace('{{head}}', head)
    .replace('{{nav}}', nav)
    .replace('{{scripts}}', (meta.scripts || '').split(/[ ,]+/).filter(Boolean)
      .map(js => `<script src="${root}assets/${js}"></script>`).join('\n'))
    .replace(/{{root}}/g, root)
    .replace('{{body}}', body.replace(/{{root}}/g, root).replace(/{{contact}}/g, contact))
    .replace('{{year}}', String(new Date().getFullYear()));
}

function copyDir(a, b) {
  fs.mkdirSync(b, { recursive: true });
  for (const e of fs.readdirSync(a, { withFileTypes: true })) {
    const s = path.join(a, e.name), d = path.join(b, e.name);
    e.isDirectory() ? copyDir(s, d) : fs.copyFileSync(s, d);
  }
}

fs.rmSync(OUT, { recursive: true, force: true });
copyDir(path.join(SRC, 'assets'), path.join(OUT, 'assets'));
const layout = fs.readFileSync(path.join(SRC, 'layout.html'), 'utf8');
const slugs = [];
// src/pages/a.html → a/, src/pages/guide/index.html → guide/, src/pages/guide/b.html → guide/b/
function listPages(dir, prefix = '') {
  return fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name)).flatMap(e =>
    e.isDirectory() ? listPages(path.join(dir, e.name), prefix + e.name + '/')
      : e.name.endsWith('.html') ? [[path.join(dir, e.name), prefix + (e.name === 'index.html' ? '' : e.name.slice(0, -5) + '/')]] : []);
}
for (const [file, slug] of listPages(path.join(SRC, 'pages'))) {
  const dir = path.join(OUT, slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), explicit(render(layout, slug, parse(file))));
  slugs.push(slug);
}
fs.writeFileSync(path.join(OUT, '.nojekyll'), '');
// 검색엔진 소유 확인 파일 등: src/root/* 를 dist/ 맨 위에 그대로 복사
const ROOT = path.join(SRC, 'root');
if (fs.existsSync(ROOT)) for (const f of fs.readdirSync(ROOT)) fs.copyFileSync(path.join(ROOT, f), path.join(OUT, f));
fs.writeFileSync(path.join(OUT, 'robots.txt'),
  'User-agent: *\nAllow: /\n' + (SITE_URL ? `Sitemap: ${SITE_URL}/sitemap.xml\n` : ''));
if (SITE_URL) {
  const today = new Date().toISOString().slice(0, 10);
  fs.writeFileSync(path.join(OUT, 'sitemap.xml'),
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    slugs.map(s => `  <url><loc>${SITE_URL}/${s}</loc><lastmod>${today}</lastmod></url>`).join('\n') +
    '\n</urlset>\n');
}
if (ADSENSE) {
  fs.writeFileSync(path.join(OUT, 'ads.txt'),
    `google.com, ${ADSENSE.replace(/^ca-/, '')}, DIRECT, f08c47fec0942fa0\n`);
}
console.log(`built ${slugs.length} pages -> dist/` +
  (SITE_URL ? '' : '  (SITE_URL 없음: canonical·sitemap 생략)') +
  (ADSENSE ? '' : '  (ADSENSE_CLIENT 없음: 광고 없음)'));
