#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = findWorkspaceRoot();
const requireFromWorkspace = createRequire(path.join(ROOT, 'package.json'));
const { chromium } = requireFromWorkspace('playwright');
const DEFAULT_CONFIG = path.join(ROOT, 'social-media-content.config.json');
const PAGE_WIDTH = 1080;
const PAGE_HEIGHT = 1440;
const SKILL_DIR = path.resolve(__dirname, '..');
const BRAND_ASSET_DIR = path.join(SKILL_DIR, 'assets', 'brand');

main().catch((error) => {
  console.error(error?.message || String(error));
  process.exit(1);
});

async function main() {
  const { command, options } = parseCli(process.argv.slice(2));
  if (!command || command === 'help' || options.help) {
    printHelp();
    return;
  }

  const config = readJson(options.config || DEFAULT_CONFIG);

  switch (command) {
    case 'config:show':
      console.log(JSON.stringify(config, null, 2));
      return;
    case 'brand:get':
      console.log(JSON.stringify(await getBrandProfile(config), null, 2));
      return;
    case 'brand:add':
      await addBrandProfileRecord(config, options);
      return;
    case 'posts:list':
      await listPosts(config);
      return;
    case 'post:create':
      await createPost(config, options);
      return;
    case 'post:update':
      await updatePost(config, options);
      return;
    case 'render:xhs':
      await renderXiaohongshu(config, options);
      return;
    case 'upload:xhs':
      await uploadXiaohongshu(config, options);
      return;
    default:
      throw new Error(`Unknown command: ${command}`);
  }
}

function printHelp() {
  console.log(`social-content

Commands:
  config:show
  brand:get
  brand:add --key <key> --value <text> [--category voice|visual|workflow|template] [--notes <text>]
  posts:list
  post:create --title <text> --idea <text> [--type viewpoint|longform|mixed|undecided]
  post:update --record-id <rec_id> [--cover <text>] [--caption <text>] [--hashtags <text>] [--slides-file <json>] [--status finalized]
  render:xhs --record-id <rec_id> [--out <dir>] [--variant editorial|dark]
  upload:xhs --record-id <rec_id> --dir <rendered-output-dir>

Global:
  --config <path>`);
}

function parseCli(argv) {
  const command = argv[0];
  const options = {};
  for (let i = 1; i < argv.length; i += 1) {
    const token = argv[i];
    if (!token.startsWith('--')) {
      continue;
    }
    const key = token.slice(2).replace(/-([a-z])/g, (_, char) => char.toUpperCase());
    const next = argv[i + 1];
    if (!next || next.startsWith('--')) {
      options[key] = true;
    } else {
      options[key] = next;
      i += 1;
    }
  }
  return { command, options };
}

function findWorkspaceRoot() {
  let current = process.cwd();
  while (current !== path.dirname(current)) {
    if (fs.existsSync(path.join(current, '.git')) || fs.existsSync(path.join(current, 'social-media-content.config.json'))) {
      return current;
    }
    current = path.dirname(current);
  }
  return process.cwd();
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(path.resolve(filePath), 'utf8'));
}

function writeJson(filePath, data) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, `${JSON.stringify(data, null, 2)}\n`);
}

function requireOption(options, key) {
  if (!options[key]) {
    throw new Error(`Missing required option --${key.replace(/[A-Z]/g, (char) => `-${char.toLowerCase()}`)}`);
  }
  return options[key];
}

function runLark(config, args, { parseJson = true } = {}) {
  const profile = config.larkProfile;
  if (!profile) {
    throw new Error('Missing larkProfile in config.');
  }

  const result = spawnSync(
    'npx',
    ['--yes', '@larksuite/cli', '--profile', profile, ...args],
    { cwd: ROOT, encoding: 'utf8', maxBuffer: 20 * 1024 * 1024 }
  );

  if (result.status !== 0) {
    const stderr = result.stderr?.trim();
    const stdout = result.stdout?.trim();
    throw new Error(`lark-cli failed:\n${stderr || stdout || '(no output)'}`);
  }

  const output = result.stdout.trim();
  if (!parseJson) {
    return output;
  }
  if (!output) {
    return null;
  }
  return parseLarkJsonOutput(output);
}

function parseLarkJsonOutput(output) {
  try {
    return JSON.parse(output);
  } catch {
    const jsonStart = output.search(/[\[{]/);
    if (jsonStart >= 0) {
      const candidate = output.slice(jsonStart).trim();
      try {
        return JSON.parse(candidate);
      } catch {
        // Fall through to the clearer error below.
      }
    }
    throw new Error(`Failed to parse lark-cli JSON output:\n${output}`);
  }
}

function table(config, name) {
  const value = config.tables?.[name];
  if (!value) {
    throw new Error(`Missing table config: ${name}`);
  }
  return value;
}

async function getBrandProfile(config) {
  const response = runLark(config, [
    'base', '+record-list',
    '--as', 'user',
    '--base-token', config.baseToken,
    '--table-id', table(config, 'brandProfile'),
    '--field-id', 'Key',
    '--field-id', 'Value',
    '--field-id', 'Category',
    '--field-id', 'Notes',
    '--limit', '200',
    '--format', 'json'
  ]);

  const rows = rowsFromListResponse(response);
  const profile = {};
  for (const row of rows) {
    const key = String(row.fields.Key || '').trim();
    if (!key) {
      continue;
    }
    profile[key] = {
      value: normalizeCell(row.fields.Value),
      category: normalizeCell(row.fields.Category),
      notes: normalizeCell(row.fields.Notes)
    };
  }
  return profile;
}

async function addBrandProfileRecord(config, options) {
  const key = requireOption(options, 'key');
  const value = requireOption(options, 'value');
  const category = options.category || 'voice';
  const notes = options.notes || '';

  const response = runLark(config, [
    'base', '+record-batch-create',
    '--as', 'user',
    '--base-token', config.baseToken,
    '--table-id', table(config, 'brandProfile'),
    '--json', JSON.stringify({
      fields: ['Key', 'Value', 'Category', 'Notes'],
      rows: [[key, value, category, notes]]
    }),
    '--format', 'json'
  ]);
  console.log(JSON.stringify(response, null, 2));
}

async function listPosts(config) {
  const response = runLark(config, [
    'base', '+record-list',
    '--as', 'user',
    '--base-token', config.baseToken,
    '--table-id', table(config, 'posts'),
    '--field-id', 'Idea Title',
    '--field-id', 'Post Type',
    '--field-id', 'Status',
    '--field-id', 'Created At',
    '--limit', '100',
    '--format', 'json'
  ]);
  const rows = rowsFromListResponse(response);
  if (!rows.length) {
    console.log('No posts.');
    return;
  }
  for (const row of rows) {
    console.log(`${row.recordId}\t${normalizeCell(row.fields['Idea Title'])}\t${normalizeCell(row.fields['Post Type'])}\t${normalizeCell(row.fields.Status)}`);
  }
}

async function createPost(config, options) {
  const title = requireOption(options, 'title');
  const idea = requireOption(options, 'idea');
  const postType = options.type || 'undecided';
  const brand = await getBrandProfile(config);
  const brandVersion = brand.brand_version?.value || 'unknown';
  const createdAt = formatDateTime(new Date());

  const response = runLark(config, [
    'base', '+record-batch-create',
    '--as', 'user',
    '--base-token', config.baseToken,
    '--table-id', table(config, 'posts'),
    '--json', JSON.stringify({
      fields: ['Idea Title', 'Raw Idea', 'Post Type', 'Status', 'Created At', 'Brand Version'],
      rows: [[title, idea, postType, 'idea', createdAt, brandVersion]]
    }),
    '--format', 'json'
  ]);

  console.log(JSON.stringify(response, null, 2));
}

async function updatePost(config, options) {
  const recordId = requireOption(options, 'recordId');
  const patch = {};
  if (options.title) patch['Idea Title'] = options.title;
  if (options.type) patch['Post Type'] = options.type;
  if (options.status) patch.Status = options.status;
  if (options.idea) patch['Raw Idea'] = options.idea;
  if (options.thesis) patch['Final Thesis'] = options.thesis;
  if (options.cover) patch['Cover Text'] = options.cover;
  if (options.caption) patch.Caption = options.caption;
  if (options.hashtags) patch.Hashtags = options.hashtags;
  if (options.slidesFile) patch['Slides JSON'] = fs.readFileSync(path.resolve(options.slidesFile), 'utf8');

  if (!Object.keys(patch).length) {
    throw new Error('Nothing to update. Pass at least one patch option.');
  }

  const response = patchPost(config, recordId, patch);
  console.log(JSON.stringify(response, null, 2));
}

async function renderXiaohongshu(config, options) {
  const recordId = requireOption(options, 'recordId');
  const brand = await getBrandProfile(config);
  const post = getPost(config, recordId);
  const normalized = normalizePost(post);
  const visualVariant = options.variant || 'editorial';
  const packageName = `${slugify(normalized.title || recordId)}-${recordId.slice(-6)}`;
  const outDir = path.resolve(options.out || path.join(ROOT, config.outputDir || 'outputs', packageName));
  fs.mkdirSync(outDir, { recursive: true });

  const pages = buildXhsPages(normalized, brand);
  const hasBodyPages = pages.length > 1;
  const manifest = {
    platform: 'xiaohongshu',
    publishMode: config.platforms?.xiaohongshu?.publishMode || 'manual',
    recordId,
    title: normalized.title,
    postType: normalized.postType,
    visualVariant,
    brandVersion: brand.brand_version?.value || normalized.brandVersion || 'unknown',
    generatedAt: new Date().toISOString(),
    baseUrl: config.baseUrl,
    caption: normalized.caption,
    hashtags: normalized.hashtags,
    files: []
  };

  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: PAGE_WIDTH, height: PAGE_HEIGHT }, deviceScaleFactor: 1 });
    for (let i = 0; i < pages.length; i += 1) {
      const item = pages[i];
      const fileName = `${String(i + 1).padStart(2, '0')}-${item.role || 'page'}.png`;
      const filePath = path.join(outDir, fileName);
      await page.setContent(renderHtml(item, normalized, brand, {
        visualVariant,
        hasBodyPages,
        pageIndex: i,
        pageCount: pages.length
      }), { waitUntil: 'networkidle' });
      await fitContent(page);
      await page.screenshot({ path: filePath, clip: { x: 0, y: 0, width: PAGE_WIDTH, height: PAGE_HEIGHT } });
      manifest.files.push({
        fileName,
        path: filePath,
        assetType: item.role === 'cover' ? 'cover_image' : 'longform_image'
      });
    }
  } finally {
    await browser.close();
  }

  writeJson(path.join(outDir, 'manifest.json'), manifest);
  if (normalized.caption) {
    fs.writeFileSync(path.join(outDir, 'caption.txt'), `${normalized.caption.trim()}\n`);
  }
  if (normalized.hashtags) {
    fs.writeFileSync(path.join(outDir, 'hashtags.txt'), `${normalized.hashtags.trim()}\n`);
  }

  patchPost(config, recordId, {
    Status: 'rendered',
    'Output Manifest': JSON.stringify({
      platform: manifest.platform,
      generatedAt: manifest.generatedAt,
      visualVariant: manifest.visualVariant,
      outputDir: outDir,
      files: manifest.files.map((file) => file.fileName)
    })
  });

  console.log(JSON.stringify({ ok: true, outDir, files: manifest.files.map((file) => file.fileName) }, null, 2));
}

async function uploadXiaohongshu(config, options) {
  const recordId = requireOption(options, 'recordId');
  const dir = path.resolve(requireOption(options, 'dir'));
  const manifestPath = path.join(dir, 'manifest.json');
  if (!fs.existsSync(manifestPath)) {
    throw new Error(`Missing manifest: ${manifestPath}`);
  }
  const manifest = readJson(manifestPath);
  const files = [
    ...manifest.files.map((file) => ({ ...file, path: path.resolve(file.path) })),
    ...optionalTextAssets(dir)
  ].filter((file) => fs.existsSync(file.path));

  const created = [];
  for (const file of files) {
    const assetName = `${recordId}-${file.fileName}`;
    const createResponse = runLark(config, [
      'base', '+record-batch-create',
      '--as', 'user',
      '--base-token', config.baseToken,
      '--table-id', table(config, 'generatedAssets'),
      '--json', JSON.stringify({
        fields: ['Asset Name', 'Post ID', 'Asset Type', 'Generation Notes'],
        rows: [[assetName, recordId, file.assetType, `Generated by social-media-content at ${new Date().toISOString()}`]]
      }),
      '--format', 'json'
    ]);
    const assetRecordId = firstCreatedRecordId(createResponse);
    if (!assetRecordId) {
      throw new Error(`Could not determine created asset record ID for ${file.fileName}`);
    }
    runLark(config, [
      'base', '+record-upload-attachment',
      '--as', 'user',
      '--base-token', config.baseToken,
      '--table-id', table(config, 'generatedAssets'),
      '--record-id', assetRecordId,
      '--field-id', 'Asset File',
      '--file', relativeWorkspacePath(file.path),
      '--format', 'json'
    ]);
    created.push({ assetRecordId, fileName: file.fileName });
  }

  patchPost(config, recordId, { Status: 'ready_to_publish' });
  console.log(JSON.stringify({ ok: true, uploaded: created }, null, 2));
}

function optionalTextAssets(dir) {
  const assets = [];
  const caption = path.join(dir, 'caption.txt');
  const hashtags = path.join(dir, 'hashtags.txt');
  const manifest = path.join(dir, 'manifest.json');
  if (fs.existsSync(caption)) assets.push({ fileName: 'caption.txt', path: caption, assetType: 'caption' });
  if (fs.existsSync(hashtags)) assets.push({ fileName: 'hashtags.txt', path: hashtags, assetType: 'hashtags' });
  if (fs.existsSync(manifest)) assets.push({ fileName: 'manifest.json', path: manifest, assetType: 'manifest' });
  return assets;
}

function getPost(config, recordId) {
  const response = runLark(config, [
    'base', '+record-get',
    '--as', 'user',
    '--base-token', config.baseToken,
    '--table-id', table(config, 'posts'),
    '--record-id', recordId,
    '--format', 'json'
  ]);
  const rows = rowsFromListResponse(response);
  const row = rows.find((item) => item.recordId === recordId) || rows[0];
  if (!row) {
    throw new Error(`Post not found: ${recordId}`);
  }
  return row.fields;
}

function patchPost(config, recordId, patch) {
  return runLark(config, [
    'base', '+record-batch-update',
    '--as', 'user',
    '--base-token', config.baseToken,
    '--table-id', table(config, 'posts'),
    '--json', JSON.stringify({ record_id_list: [recordId], patch }),
    '--format', 'json'
  ]);
}

function rowsFromListResponse(response) {
  const data = response?.data || {};
  const fields = data.fields || [];
  const rows = data.data || [];
  const recordIds = data.record_id_list || data.recordIds || [];

  if (Array.isArray(rows)) {
    return rows.map((row, index) => {
      if (Array.isArray(row)) {
        const values = {};
        fields.forEach((field, fieldIndex) => {
          values[field] = row[fieldIndex];
        });
        return { recordId: recordIds[index], fields: values };
      }
      const recordId = row.record_id || row.recordId || recordIds[index];
      const values = row.fields || row;
      return { recordId, fields: values };
    });
  }

  if (Array.isArray(data.records)) {
    return data.records.map((record) => ({
      recordId: record.record_id || record.recordId,
      fields: record.fields || {}
    }));
  }
  return [];
}

function firstCreatedRecordId(response) {
  const data = response?.data || {};
  if (Array.isArray(data.record_id_list) && data.record_id_list[0]) return data.record_id_list[0];
  if (Array.isArray(data.recordIdList) && data.recordIdList[0]) return data.recordIdList[0];
  if (Array.isArray(data.records) && data.records[0]) return data.records[0].record_id || data.records[0].recordId;
  if (Array.isArray(data.record_ids) && data.record_ids[0]) return data.record_ids[0];
  return null;
}

function normalizePost(fields) {
  return {
    title: normalizeCell(fields['Idea Title']),
    postType: normalizeCell(fields['Post Type']) || 'undecided',
    status: normalizeCell(fields.Status),
    rawIdea: normalizeCell(fields['Raw Idea']),
    finalThesis: normalizeCell(fields['Final Thesis']),
    coverText: normalizeCell(fields['Cover Text']),
    caption: normalizeCell(fields.Caption),
    hashtags: normalizeCell(fields.Hashtags),
    slidesJson: normalizeCell(fields['Slides JSON']),
    brandVersion: normalizeCell(fields['Brand Version'])
  };
}

function normalizeCell(value) {
  if (value == null) return '';
  if (Array.isArray(value)) {
    if (value.length === 1) return normalizeCell(value[0]);
    return value.map((item) => normalizeCell(item)).filter(Boolean).join(', ');
  }
  if (typeof value === 'object') {
    if ('text' in value) return normalizeCell(value.text);
    if ('name' in value) return normalizeCell(value.name);
    return JSON.stringify(value);
  }
  return String(value);
}

function buildXhsPages(post, brand) {
  const slides = parseSlides(post.slidesJson);
  const isLongformPost = post.postType === 'longform' || post.postType === 'mixed';
  const coverText = post.coverText || post.finalThesis || (isLongformPost ? (post.title || firstSentence(post.rawIdea)) : (post.rawIdea || post.title));
  const pages = [];

  pages.push({
    role: 'cover',
    kind: 'cover',
    blocks: [{ type: 'cover', text: coverText }]
  });

  if (slides.length) {
    pages.push(...slides.map((page, index) => ({
      role: `page-${index + 1}`,
      kind: page.kind || 'text',
      blocks: normalizeBlocks(page.blocks || page)
    })));
    return pages;
  }

  if (isLongformPost) {
    const text = post.finalThesis || post.rawIdea;
    const fallbackPages = autoPaginate(text);
    pages.push(...fallbackPages.map((blocks, index) => ({
      role: `page-${index + 1}`,
      kind: 'text',
      blocks
    })));
  }

  return pages;
}

function firstSentence(text) {
  const clean = String(text || '').trim();
  const match = clean.match(/^(.+?[。！？!?])(?:\s|$)/);
  return (match?.[1] || clean).slice(0, 80);
}

function parseSlides(raw) {
  if (!raw || !raw.trim()) return [];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed;
    if (Array.isArray(parsed.pages)) return parsed.pages;
    return [];
  } catch {
    return autoPaginate(raw).map((blocks) => ({ kind: 'text', blocks }));
  }
}

function normalizeBlocks(input) {
  if (Array.isArray(input)) {
    return input.map((block) => {
      if (typeof block === 'string') return { type: 'paragraph', text: block };
      return { type: block.type || 'paragraph', text: String(block.text || '') };
    }).filter((block) => block.text.trim());
  }
  if (typeof input === 'string') {
    return [{ type: 'paragraph', text: input }];
  }
  return [];
}

function autoPaginate(text) {
  const clean = String(text || '').trim();
  if (!clean) return [];
  const paragraphs = clean.split(/\n{2,}/).map((item) => item.trim()).filter(Boolean);
  const pages = [];
  let current = [];
  let count = 0;

  for (const paragraph of paragraphs.length ? paragraphs : splitIntoChunks(clean, 160)) {
    const size = paragraph.length;
    if (current.length && count + size > 260) {
      pages.push(current);
      current = [];
      count = 0;
    }
    current.push({ type: current.length === 0 && pages.length === 0 ? 'heading' : 'paragraph', text: paragraph });
    count += size;
  }
  if (current.length) pages.push(current);
  return pages;
}

function splitIntoChunks(text, size) {
  const chunks = [];
  for (let i = 0; i < text.length; i += size) {
    chunks.push(text.slice(i, i + size));
  }
  return chunks;
}

function renderHtml(page, post, brand, context = {}) {
  const palette = parsePalette(brand.visual_palette?.value);
  const signature = brand.visual_signature?.value || 'Jiaming';
  const isCover = page.kind === 'cover';
  const isLongform = Boolean(context.hasBodyPages);
  const darkCover = isCover && context.visualVariant === 'dark';
  const label = isLongform ? 'LONGFORM' : 'VIEWPOINT';
  const pageNumber = String(context.pageIndex + 1).padStart(2, '0');
  const blocks = page.blocks.map((block) => renderBlock(block)).join('\n');
  const bodyClass = [
    isCover ? 'cover' : 'text-page',
    isLongform ? 'longform' : 'viewpoint',
    darkCover ? 'dark' : 'light'
  ].join(' ');
  const wordmark = darkCover ? brandAssetDataUri('wordmark-light.svg') : brandAssetDataUri('wordmark-dark.svg');
  const icon = darkCover ? brandAssetDataUri('mark-light.svg') : brandAssetDataUri('icon-light-tile.svg');
  const watermark = darkCover ? brandAssetDataUri('mark-light.svg') : '';

  return `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <style>
    :root {
      --bg: ${darkCover ? '#2B2D33' : palette.bg};
      --text: ${darkCover ? '#FFFFFF' : palette.text};
      --accent: ${darkCover ? '#FFFFFF' : palette.accent};
      --muted: ${darkCover ? '#C9CDD3' : palette.muted};
      --rule: ${darkCover ? 'rgba(255,255,255,.16)' : 'rgba(43,45,51,.10)'};
      --scale: 1;
    }
    * { box-sizing: border-box; }
    html, body {
      margin: 0;
      width: ${PAGE_WIDTH}px;
      height: ${PAGE_HEIGHT}px;
      background: var(--bg);
      color: var(--text);
      font-family: ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", Arial, sans-serif;
      letter-spacing: 0;
    }
    .page {
      width: ${PAGE_WIDTH}px;
      height: ${PAGE_HEIGHT}px;
      padding: 92px 88px 78px;
      position: relative;
      overflow: hidden;
    }
    .top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      position: relative;
      z-index: 2;
    }
    .mini-icon {
      width: 78px;
      height: 78px;
      object-fit: contain;
    }
    .longform .mini-icon {
      width: 62px;
      height: 62px;
    }
    .wordmark {
      width: ${isLongform ? '260px' : '250px'};
      object-fit: contain;
    }
    .label {
      color: var(--muted);
      font-size: 25px;
      line-height: 1;
      font-weight: 780;
      text-transform: uppercase;
    }
    .content {
      position: absolute;
      left: 88px;
      right: 88px;
      top: ${isCover ? (isLongform ? '340px' : '400px') : '150px'};
      bottom: ${isCover ? '182px' : '118px'};
      display: flex;
      flex-direction: column;
      justify-content: ${isCover ? 'flex-start' : 'flex-start'};
      gap: calc(${isCover ? '34px' : '34px'} * var(--scale));
      transform: scale(var(--scale));
      transform-origin: top left;
      width: calc((100% - 176px) / var(--scale));
      z-index: 2;
    }
    .viewpoint.cover .content {
      top: 405px;
      bottom: 260px;
      justify-content: flex-start;
    }
    .dark.viewpoint.cover .content {
      top: 372px;
    }
    .cover-text {
      font-size: ${isLongform ? '96px' : '100px'};
      line-height: ${isLongform ? '1.16' : '1.17'};
      font-weight: 830;
      white-space: pre-wrap;
      color: var(--text);
    }
    .dark .cover-text {
      font-size: ${isLongform ? '100px' : '104px'};
      line-height: 1.13;
    }
    .heading {
      font-size: 58px;
      line-height: 1.36;
      font-weight: 820;
      white-space: pre-wrap;
    }
    .paragraph {
      font-size: 58px;
      line-height: 1.36;
      font-weight: 650;
      white-space: pre-wrap;
    }
    .emphasis {
      font-size: 60px;
      line-height: 1.34;
      font-weight: 820;
      white-space: pre-wrap;
    }
    .quote {
      color: var(--accent);
      font-size: 60px;
      line-height: 1.34;
      font-weight: 820;
      white-space: pre-wrap;
    }
    .subline {
      font-size: 54px;
      line-height: 1.36;
      font-weight: 620;
      color: var(--muted);
      max-width: 760px;
      white-space: pre-wrap;
    }
    .brand-lockup {
      position: absolute;
      left: 88px;
      bottom: 160px;
      width: ${darkCover ? '310px' : '250px'};
      z-index: 2;
    }
    .viewpoint.cover .brand-lockup {
      bottom: 160px;
    }
    .longform.cover .brand-lockup {
      left: 88px;
      top: 96px;
      bottom: auto;
      width: 260px;
    }
    .footer {
      position: absolute;
      left: 88px;
      right: 88px;
      bottom: 60px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      color: var(--muted);
      font-size: 22px;
      font-weight: 700;
      border-top: 2px solid var(--rule);
      padding-top: 22px;
      z-index: 2;
    }
    .watermark {
      position: absolute;
      right: -42px;
      top: ${isLongform ? '360px' : '-10px'};
      width: ${isLongform ? '540px' : '430px'};
      opacity: ${darkCover ? '.075' : '0'};
      z-index: 1;
    }
    .quiet-orbit {
      position: absolute;
      right: -90px;
      top: 94px;
      width: 430px;
      height: 430px;
      border: 2px solid rgba(43,45,51,.08);
      border-radius: 50%;
      display: ${!darkCover && !isLongform && isCover ? 'block' : 'none'};
      z-index: 1;
    }
  </style>
</head>
<body class="${bodyClass}">
  <main class="page">
    ${watermark ? `<img class="watermark" src="${watermark}">` : ''}
    <div class="quiet-orbit"></div>
    <header class="top">
      ${isLongform && isCover ? `<img class="wordmark" src="${wordmark}">` : `<img class="mini-icon" src="${icon}">`}
      <div class="label">${escapeHtml(isCover ? `${label} / ${pageNumber}` : pageNumber)}</div>
    </header>
    <section class="content" id="content">
      ${blocks}
    </section>
    ${isCover ? `<img class="brand-lockup" src="${wordmark}">` : ''}
    <footer class="footer">
      <div>${escapeHtml(signature)}</div>
      <div>${escapeHtml(isCover ? (isLongform ? `${pageNumber} / cover` : 'personal brand notes') : `${pageNumber}`)}</div>
    </footer>
  </main>
</body>
</html>`;
}

function renderBlock(block) {
  const type = block.type || 'paragraph';
  if (type === 'cover') {
    return `<div class="cover-text">${escapeHtml(block.text)}</div>`;
  }
  const className = ['heading', 'paragraph', 'emphasis', 'quote', 'subline'].includes(type) ? type : 'paragraph';
  return `<div class="${className}">${escapeHtml(block.text)}</div>`;
}

async function fitContent(page) {
  for (const scale of [1, 0.94, 0.88, 0.82, 0.76, 0.7, 0.64]) {
    await page.evaluate((value) => document.documentElement.style.setProperty('--scale', String(value)), scale);
    const overflow = await page.evaluate(() => {
      const content = document.getElementById('content');
      const footer = document.querySelector('.footer');
      if (!content || !footer) return false;
      const contentBox = content.getBoundingClientRect();
      const footerBox = footer.getBoundingClientRect();
      return contentBox.bottom > footerBox.top - 24;
    });
    if (!overflow) {
      return;
    }
  }
}

function parsePalette(raw = '') {
  const values = String(raw).match(/#[0-9a-fA-F]{3,8}/g) || [];
  return {
    bg: values[0] || '#F8F5EF',
    text: values[1] || '#2B2D33',
    accent: values[2] || '#2B2D33',
    muted: values[3] || '#777B82'
  };
}

function brandAssetDataUri(fileName) {
  const filePath = path.join(BRAND_ASSET_DIR, fileName);
  const content = fs.readFileSync(filePath);
  return `data:image/svg+xml;base64,${content.toString('base64')}`;
}

function escapeHtml(value) {
  return String(value || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function slugify(value) {
  const slug = String(value || 'post')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fa5]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return slug || 'post';
}

function formatDateTime(date) {
  const pad = (number) => String(number).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

function relativeWorkspacePath(filePath) {
  const relative = path.relative(ROOT, path.resolve(filePath));
  if (relative.startsWith('..') || path.isAbsolute(relative)) {
    throw new Error(`File must be inside workspace for upload: ${filePath}`);
  }
  return relative || path.basename(filePath);
}
