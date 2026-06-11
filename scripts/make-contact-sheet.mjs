#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { createRequire } from 'node:module';

const requireFromWorkspace = createRequire(path.join(process.cwd(), 'package.json'));
const { chromium } = requireFromWorkspace('playwright');

const dir = path.resolve(process.argv[2] || '');
if (!dir || !fs.existsSync(dir)) {
  console.error('Usage: node make-contact-sheet.mjs <image-dir>');
  process.exit(1);
}

const files = fs.readdirSync(dir).filter((file) => /^\d+-.+\.png$/.test(file)).sort();
const columns = 4;
const thumbW = 270;
const thumbH = 360;
const gap = 24;
const labelH = 32;
const rows = Math.ceil(files.length / columns);
const width = columns * thumbW + (columns + 1) * gap;
const height = rows * (thumbH + labelH) + (rows + 1) * gap;

const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    * { box-sizing: border-box; }
    html, body {
      margin: 0;
      width: ${width}px;
      height: ${height}px;
      background: #ECE8E1;
      font-family: ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif;
    }
    main {
      padding: ${gap}px;
      display: grid;
      grid-template-columns: repeat(${columns}, ${thumbW}px);
      gap: ${gap}px;
    }
    .label {
      height: ${labelH}px;
      color: #2B2D33;
      font-size: 16px;
      font-weight: 750;
      display: flex;
      align-items: center;
    }
    img {
      width: ${thumbW}px;
      height: ${thumbH}px;
      object-fit: cover;
      display: block;
      box-shadow: 0 10px 32px rgba(43,45,51,.16);
      background: white;
    }
  </style>
</head>
<body>
  <main>
    ${files.map((file) => `<section><div class="label">${escapeHtml(file)}</div><img src="${pngDataUri(path.join(dir, file))}"></section>`).join('')}
  </main>
</body>
</html>`;

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
  await page.setContent(html, { waitUntil: 'networkidle' });
  await page.screenshot({ path: path.join(dir, 'contact-sheet.png'), clip: { x: 0, y: 0, width, height } });
} finally {
  await browser.close();
}

console.log(path.join(dir, 'contact-sheet.png'));

function pngDataUri(filePath) {
  return `data:image/png;base64,${fs.readFileSync(filePath).toString('base64')}`;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}
