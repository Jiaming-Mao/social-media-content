#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const root = process.cwd();
const requireFromWorkspace = createRequire(path.join(root, 'package.json'));
const { chromium } = requireFromWorkspace('playwright');
const outDir = path.join(root, 'outputs', 'brand-options');
const skillDir = path.resolve(__dirname, '..');
const brandDir = path.join(skillDir, 'assets', 'brand');
const W = 1080;
const H = 1440;

const assets = {
  iconDarkTile: dataUri('icon-dark-tile.svg'),
  iconLightTile: dataUri('icon-light-tile.svg'),
  wordmarkDark: dataUri('wordmark-dark.svg'),
  wordmarkLight: dataUri('wordmark-light.svg'),
  markLight: dataUri('mark-light.svg')
};

const copy = {
  idea: '个人品牌不是多发内容，\n而是持续展示判断力。',
  longTitle: '个人品牌不是内容生产，\n而是判断力复利',
  longSubtitle: '真正有用的不是每天追热点，而是让别人逐渐知道你怎么看问题、怎么做取舍。',
  bodyA: [
    '很多人做个人品牌，会先问自己要不要日更、要不要追热点、要不要把所有平台都铺满。',
    '但我越来越觉得，内容只是载体。真正稳定产生识别度的，是你反复展示出来的判断力。',
    '别人看过你几次表达之后，能知道你相信什么、不相信什么，以及你面对复杂问题时会怎么取舍。'
  ]
};

fs.mkdirSync(outDir, { recursive: true });

const pages = [
  ['viewpoint-01-editorial.png', viewpointEditorial()],
  ['viewpoint-02-dark.png', viewpointDark()],
  ['viewpoint-03-memo.png', viewpointMemo()],
  ['longform-01-cover.png', longCoverEditorial()],
  ['longform-01-body.png', longBodyEditorial()],
  ['longform-02-cover.png', longCoverDark()],
  ['longform-02-body.png', longBodyDark()],
  ['longform-03-cover.png', longCoverMemo()],
  ['longform-03-body.png', longBodyMemo()]
];

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  for (const [name, html] of pages) {
    await page.setContent(html, { waitUntil: 'networkidle' });
    await page.screenshot({ path: path.join(outDir, name), clip: { x: 0, y: 0, width: W, height: H } });
  }

  await renderContactSheet(browser, 'viewpoint-options.png', [
    ['Option A / quiet editorial', 'viewpoint-01-editorial.png'],
    ['Option B / dark statement', 'viewpoint-02-dark.png'],
    ['Option C / structured memo', 'viewpoint-03-memo.png']
  ]);

  await renderContactSheet(browser, 'longform-options.png', [
    ['A cover', 'longform-01-cover.png'],
    ['A body', 'longform-01-body.png'],
    ['B cover', 'longform-02-cover.png'],
    ['B body', 'longform-02-body.png'],
    ['C cover', 'longform-03-cover.png'],
    ['C body', 'longform-03-body.png']
  ], 2);
} finally {
  await browser.close();
}

console.log(JSON.stringify({ ok: true, outDir }, null, 2));

function dataUri(fileName) {
  const filePath = path.join(brandDir, fileName);
  const content = fs.readFileSync(filePath);
  return `data:image/svg+xml;base64,${content.toString('base64')}`;
}

function baseStyle({ bg = '#F8F5EF', text = '#2B2D33', muted = '#777B82', accent = '#2B2D33' } = {}) {
  return `<style>
    * { box-sizing: border-box; }
    html, body { margin: 0; width: ${W}px; height: ${H}px; }
    body {
      background: ${bg};
      color: ${text};
      font-family: ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", Arial, sans-serif;
      letter-spacing: 0;
    }
    .page { position: relative; width: ${W}px; height: ${H}px; overflow: hidden; padding: 92px 88px 78px; }
    .top { display: flex; align-items: center; justify-content: space-between; }
    .label { font-size: 25px; line-height: 1; font-weight: 760; color: ${muted}; }
    .mini-icon { width: 78px; height: 78px; object-fit: contain; }
    .wordmark { object-fit: contain; }
    .footer { position: absolute; left: 88px; right: 88px; bottom: 72px; display: flex; align-items: center; justify-content: space-between; color: ${muted}; font-size: 24px; font-weight: 700; border-top: 2px solid color-mix(in srgb, ${text} 12%, transparent); padding-top: 28px; }
    .body-text { font-size: 38px; line-height: 1.52; font-weight: 460; }
    .emphasis { font-size: 48px; line-height: 1.34; font-weight: 780; }
  </style>`;
}

function viewpointEditorial() {
  return `<!doctype html><html><head>${baseStyle()}</head><body>
    <main class="page">
      <div class="top">
        <img class="mini-icon" src="${assets.iconLightTile}">
        <div class="label">VIEWPOINT / 001</div>
      </div>
      <img src="${assets.wordmarkDark}" style="position:absolute; left:88px; bottom:160px; width:250px; opacity:.92;">
      <section style="position:absolute; left:88px; right:88px; top:435px;">
        <div style="font-size:72px; line-height:1.17; font-weight:820; white-space:pre-wrap;">${escapeHtml(copy.idea)}</div>
      </section>
      <div style="position:absolute; right:-90px; top:94px; width:430px; height:430px; border:2px solid rgba(43,45,51,.08); border-radius:50%;"></div>
      <footer class="footer"><span>Jiaming</span><span>personal brand notes</span></footer>
    </main>
  </body></html>`;
}

function viewpointDark() {
  return `<!doctype html><html><head>${baseStyle({ bg: '#2B2D33', text: '#FFFFFF', muted: '#C9CDD3', accent: '#FFFFFF' })}</head><body>
    <main class="page">
      <img src="${assets.markLight}" style="position:absolute; right:-36px; top:-10px; width:430px; opacity:.08;">
      <div class="top">
        <img class="mini-icon" src="${assets.iconDarkTile}" style="border-radius:18px;">
        <div class="label" style="color:#E7E9EC;">观点</div>
      </div>
      <section style="position:absolute; left:88px; right:118px; top:392px;">
        <div style="font-size:78px; line-height:1.12; font-weight:830; white-space:pre-wrap;">${escapeHtml(copy.idea)}</div>
      </section>
      <img src="${assets.wordmarkLight}" style="position:absolute; left:88px; bottom:178px; width:310px;">
      <footer class="footer" style="border-color:rgba(255,255,255,.16); color:#C9CDD3;"><span>Jiaming</span><span>001</span></footer>
    </main>
  </body></html>`;
}

function viewpointMemo() {
  return `<!doctype html><html><head>${baseStyle({ bg: '#FAF8F4', text: '#2B2D33', muted: '#6B6F76' })}</head><body>
    <main class="page" style="padding-left:178px;">
      <aside style="position:absolute; left:0; top:0; bottom:0; width:126px; background:#2B2D33;">
        <img src="${assets.markLight}" style="position:absolute; left:26px; top:82px; width:74px;">
        <div style="position:absolute; left:0; right:0; bottom:86px; transform:rotate(-90deg); color:white; font-size:22px; font-weight:780; letter-spacing:0; white-space:nowrap;">JIAMING PLAYGROUND</div>
      </aside>
      <div class="label" style="margin-top:20px;">FIELD NOTE</div>
      <section style="position:absolute; left:178px; right:84px; top:410px;">
        <div style="font-size:68px; line-height:1.2; font-weight:820; white-space:pre-wrap;">${escapeHtml(copy.idea)}</div>
      </section>
      <div style="position:absolute; left:178px; bottom:178px; right:84px; font-size:30px; line-height:1.46; color:#666B73; font-weight:560;">内容只是载体。稳定的判断力，才会慢慢变成识别度。</div>
      <footer class="footer" style="left:178px;"><span>Jiaming</span><span>viewpoint</span></footer>
    </main>
  </body></html>`;
}

function longCoverEditorial() {
  return `<!doctype html><html><head>${baseStyle()}</head><body>
    <main class="page">
      <div class="top">
        <img src="${assets.wordmarkDark}" class="wordmark" style="width:260px;">
        <div class="label">LONGFORM / 001</div>
      </div>
      <section style="position:absolute; left:88px; right:88px; top:360px;">
        <div style="font-size:70px; line-height:1.16; font-weight:830; white-space:pre-wrap;">${escapeHtml(copy.longTitle)}</div>
        <div style="margin-top:54px; width:760px; font-size:34px; line-height:1.48; color:#666B73; font-weight:520;">${escapeHtml(copy.longSubtitle)}</div>
      </section>
      <footer class="footer"><span>Jiaming</span><span>01 / cover</span></footer>
    </main>
  </body></html>`;
}

function longBodyEditorial() {
  return `<!doctype html><html><head>${baseStyle()}</head><body>
    <main class="page">
      <div class="top">
        <img class="mini-icon" src="${assets.iconLightTile}" style="width:62px;height:62px;">
        <div class="label">02</div>
      </div>
      <section style="position:absolute; left:88px; right:88px; top:238px;">
        <div class="emphasis" style="margin-bottom:52px;">内容只是载体。真正稳定产生识别度的，是你反复展示出来的判断力。</div>
        ${copy.bodyA.map((text) => `<p class="body-text">${escapeHtml(text)}</p>`).join('')}
      </section>
      <footer class="footer"><span>Jiaming</span><span>personal brand notes</span></footer>
    </main>
  </body></html>`;
}

function longCoverDark() {
  return `<!doctype html><html><head>${baseStyle({ bg: '#2B2D33', text: '#FFFFFF', muted: '#C9CDD3' })}</head><body>
    <main class="page">
      <img src="${assets.markLight}" style="position:absolute; right:-44px; bottom:160px; width:540px; opacity:.075;">
      <div class="top">
        <img src="${assets.wordmarkLight}" class="wordmark" style="width:285px;">
        <div class="label" style="color:#E7E9EC;">LONGFORM</div>
      </div>
      <section style="position:absolute; left:88px; right:88px; top:392px;">
        <div style="font-size:76px; line-height:1.13; font-weight:830; white-space:pre-wrap;">${escapeHtml(copy.longTitle)}</div>
        <div style="margin-top:52px; width:760px; font-size:32px; line-height:1.52; color:#C9CDD3; font-weight:520;">${escapeHtml(copy.longSubtitle)}</div>
      </section>
      <footer class="footer" style="border-color:rgba(255,255,255,.16); color:#C9CDD3;"><span>Jiaming</span><span>01</span></footer>
    </main>
  </body></html>`;
}

function longBodyDark() {
  return `<!doctype html><html><head>${baseStyle({ bg: '#FFFFFF', text: '#2B2D33', muted: '#777B82' })}</head><body>
    <main class="page">
      <aside style="position:absolute; left:0; top:0; bottom:0; width:32px; background:#2B2D33;"></aside>
      <div class="top">
        <img src="${assets.wordmarkDark}" class="wordmark" style="width:220px;">
        <div class="label">02 / READING CARD</div>
      </div>
      <section style="position:absolute; left:88px; right:88px; top:245px;">
        <div style="font-size:42px; line-height:1.36; font-weight:800; margin-bottom:52px;">稳定的表达，不是重复自己，而是持续暴露同一种取舍方式。</div>
        ${copy.bodyA.map((text) => `<p class="body-text">${escapeHtml(text)}</p>`).join('')}
      </section>
      <footer class="footer"><span>Jiaming</span><span>02</span></footer>
    </main>
  </body></html>`;
}

function longCoverMemo() {
  return `<!doctype html><html><head>${baseStyle({ bg: '#FAF8F4', text: '#2B2D33', muted: '#6B6F76' })}</head><body>
    <main class="page" style="padding-left:178px;">
      <aside style="position:absolute; left:0; top:0; bottom:0; width:126px; background:#2B2D33;">
        <img src="${assets.markLight}" style="position:absolute; left:26px; top:82px; width:74px;">
        <div style="position:absolute; left:0; right:0; bottom:86px; transform:rotate(-90deg); color:white; font-size:22px; font-weight:780; white-space:nowrap;">JIAMING</div>
      </aside>
      <div class="label" style="margin-top:20px;">PLAYGROUND NOTE</div>
      <section style="position:absolute; left:178px; right:84px; top:350px;">
        <div style="font-size:68px; line-height:1.18; font-weight:830; white-space:pre-wrap;">${escapeHtml(copy.longTitle)}</div>
        <div style="margin-top:48px; width:680px; font-size:31px; line-height:1.52; color:#666B73; font-weight:530;">${escapeHtml(copy.longSubtitle)}</div>
      </section>
      <footer class="footer" style="left:178px;"><span>Jiaming</span><span>01 / cover</span></footer>
    </main>
  </body></html>`;
}

function longBodyMemo() {
  return `<!doctype html><html><head>${baseStyle({ bg: '#FAF8F4', text: '#2B2D33', muted: '#6B6F76' })}</head><body>
    <main class="page" style="padding-left:178px;">
      <aside style="position:absolute; left:0; top:0; bottom:0; width:126px; background:#2B2D33;">
        <img src="${assets.markLight}" style="position:absolute; left:28px; top:82px; width:70px;">
      </aside>
      <div class="label" style="margin-top:20px;">02 / BODY</div>
      <section style="position:absolute; left:178px; right:84px; top:232px;">
        <div class="emphasis" style="font-size:44px; margin-bottom:46px;">判断力会通过很多小内容，被反复看见。</div>
        ${copy.bodyA.map((text) => `<p class="body-text" style="font-size:36px;">${escapeHtml(text)}</p>`).join('')}
      </section>
      <footer class="footer" style="left:178px;"><span>Jiaming</span><span>02</span></footer>
    </main>
  </body></html>`;
}

async function renderContactSheet(browser, name, items, rows = 1) {
  const columns = Math.ceil(items.length / rows);
  const thumbW = 360;
  const thumbH = 480;
  const gap = 32;
  const labelH = 48;
  const width = columns * thumbW + (columns + 1) * gap;
  const height = rows * (thumbH + labelH) + (rows + 1) * gap;
  const html = `<!doctype html><html><head><style>
    * { box-sizing: border-box; }
    html, body { margin: 0; width: ${width}px; height: ${height}px; background: #ECE8E1; font-family: ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif; }
    .sheet { padding: ${gap}px; display: grid; grid-template-columns: repeat(${columns}, ${thumbW}px); gap: ${gap}px; }
    .item { width: ${thumbW}px; }
    .label { height: ${labelH}px; color: #2B2D33; font-size: 20px; font-weight: 750; display: flex; align-items: center; }
    img { width: ${thumbW}px; height: ${thumbH}px; object-fit: cover; display: block; box-shadow: 0 12px 42px rgba(43,45,51,.16); }
  </style></head><body><main class="sheet">
    ${items.map(([label, file]) => `<section class="item"><div class="label">${escapeHtml(label)}</div><img src="${pngDataUri(file)}"></section>`).join('')}
  </main></body></html>`;
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
  await page.setContent(html, { waitUntil: 'networkidle' });
  await page.screenshot({ path: path.join(outDir, name), clip: { x: 0, y: 0, width, height } });
  await page.close();
}

function pngDataUri(fileName) {
  const content = fs.readFileSync(path.join(outDir, fileName));
  return `data:image/png;base64,${content.toString('base64')}`;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}
