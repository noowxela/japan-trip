#!/usr/bin/env node
/**
 * verify-japan-trip helper. Run from the japan-trip repo root:
 *   node .cursor/skills/verify-japan-trip/scripts/verify.mjs launch
 *   node .cursor/skills/verify-japan-trip/scripts/verify.mjs doctor
 *   node .cursor/skills/verify-japan-trip/scripts/verify.mjs drive <phrases|settings|setup-notice|nav>
 *   node .cursor/skills/verify-japan-trip/scripts/verify.mjs cleanup
 *
 * Env: VERIFY_PORT (default 4311), VERIFY_EVIDENCE (default /tmp/verify-japan-trip-evidence),
 *      PLAYWRIGHT (path to playwright index.mjs if it does not resolve from this repo).
 * State: /tmp/verify-japan-trip-run/{run.json,server.log}
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const SKILL_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ROOT = path.resolve(SKILL_DIR, '../../..');
const STATE_DIR = '/tmp/verify-japan-trip-run';
const STATE_FILE = path.join(STATE_DIR, 'run.json');
const LOG_FILE = path.join(STATE_DIR, 'server.log');
const EVIDENCE = process.env.VERIFY_EVIDENCE || '/tmp/verify-japan-trip-evidence';
const PORT = Number(process.env.VERIFY_PORT || 4311);
const BASE = `http://127.0.0.1:${PORT}`;

const readState = () => (fs.existsSync(STATE_FILE) ? JSON.parse(fs.readFileSync(STATE_FILE, 'utf8')) : null);
function alive(pid) { try { process.kill(pid, 0); return true; } catch { return false; } }
function portOpen(port) {
  return new Promise((resolve) => {
    const s = net.connect({ host: '127.0.0.1', port }, () => { s.end(); resolve(true); });
    s.on('error', () => resolve(false));
  });
}
async function status(url) { try { return (await fetch(url)).status; } catch { return 0; } }

async function launch() {
  const st = readState();
  if (st && alive(st.pid)) throw new Error(`verification server already running (pid ${st.pid}, port ${st.port}); run cleanup first`);
  if (await portOpen(PORT)) throw new Error(`port ${PORT} is taken by a process this run did not start; set VERIFY_PORT to a free port`);
  fs.mkdirSync(STATE_DIR, { recursive: true });
  const log = fs.openSync(LOG_FILE, 'a');
  if (!fs.existsSync(path.join(ROOT, 'node_modules', 'next'))) {
    const ci = spawn('npm', ['ci', '--no-audit', '--no-fund'], { cwd: ROOT, stdio: ['ignore', log, log] });
    if ((await new Promise((r) => ci.on('close', r))) !== 0) throw new Error(`npm ci failed; see ${LOG_FILE}`);
  }
  fs.writeSync(log, `\n--- build ${new Date().toISOString()} ---\n`);
  const build = spawn('npm', ['run', 'build'], { cwd: ROOT, stdio: ['ignore', log, log] });
  if ((await new Promise((r) => build.on('close', r))) !== 0) throw new Error(`npm run build failed; see ${LOG_FILE}`);
  const child = spawn(path.join(ROOT, 'node_modules', '.bin', 'next'), ['start', '-p', String(PORT), '-H', '127.0.0.1'], {
    cwd: ROOT, detached: true, stdio: ['ignore', log, log], env: { ...process.env, PORT: String(PORT) },
  });
  child.unref();
  fs.closeSync(log);
  fs.writeFileSync(STATE_FILE, JSON.stringify({ pid: child.pid, port: PORT, startedAt: new Date().toISOString() }, null, 2));
  const t0 = Date.now();
  while (Date.now() - t0 < 90000) {
    if ((await status(`${BASE}/settings`)) === 200) {
      console.log(JSON.stringify({ ok: true, url: BASE, pid: child.pid, port: PORT, log: LOG_FILE }));
      return;
    }
    await new Promise((r) => setTimeout(r, 400));
  }
  try { process.kill(-child.pid, 'SIGTERM'); } catch {}
  throw new Error(`next start did not answer 200 on ${BASE}/settings within 90s; see ${LOG_FILE}`);
}

async function doctor() {
  const st = readState();
  const problems = [];
  if (!st) problems.push('no run.json: this verification run did not launch a server');
  else {
    if (!alive(st.pid)) problems.push(`pid ${st.pid} is not running`);
    if (st.port !== PORT) problems.push(`state port ${st.port} != VERIFY_PORT ${PORT}`);
  }
  const code = await status(`${BASE}/settings`);
  if (code !== 200) problems.push(`GET ${BASE}/settings -> ${code}`);
  let notion = 'unknown';
  try {
    const html = await (await fetch(`${BASE}/`)).text();
    notion = /尚未配置 Notion|Not configured/.test(html) ? 'not configured (trip-data journeys are blocked)' : 'configured or cached';
  } catch {}
  console.log(JSON.stringify({ ok: problems.length === 0, url: BASE, pid: st?.pid ?? null, notion, problems }, null, 2));
  if (problems.length) process.exit(1);
}

async function loadChromium() {
  const req = createRequire(path.join(ROOT, 'package.json'));
  const tries = [process.env.PLAYWRIGHT, 'playwright', 'playwright-core'].filter(Boolean);
  for (const t of tries) {
    try {
      if (t.startsWith("/")) { const m = await import(pathToFileURL(t).href); return m.chromium || m.default?.chromium; }
      const m = await import(pathToFileURL(req.resolve(t)).href); return m.chromium || m.default?.chromium;
    } catch {}
  }
  throw new Error('Playwright not found. Run `npm i --no-save playwright` in the repo or set PLAYWRIGHT=/abs/path/to/playwright/index.mjs');
}

async function openBrowser() {
  const st = readState();
  if (!st || !alive(st.pid)) throw new Error('doctor would fail: run launch first');
  const chromium = await loadChromium();
  let browser;
  try { browser = await chromium.launch({ channel: 'chrome', headless: true }); }
  catch { browser = await chromium.launch({ headless: true }); }
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'zh-CN', serviceWorkers: 'block' });
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message.slice(0, 300)));
  return { browser, page, errors };
}

async function proof(name, page, region, extra = {}) {
  const dir = path.join(EVIDENCE, name);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'aria.txt'), await region.ariaSnapshot());
  await page.screenshot({ path: path.join(dir, 'page.png') });
  fs.writeFileSync(path.join(dir, 'meta.json'), JSON.stringify({ feature: name, url: page.url(), at: new Date().toISOString(), ...extra }, null, 2));
  console.log(JSON.stringify({ ok: true, feature: name, url: page.url(), evidence: dir }));
}

const assert = (cond, msg) => { if (!cond) throw new Error(`assertion failed: ${msg}`); };

async function drive(feature) {
  const { browser, page, errors } = await openBrowser();
  try {
    if (feature === 'phrases') {
      await page.goto(`${BASE}/phrases`, { waitUntil: 'networkidle' });
      await page.getByRole('heading', { level: 1, name: '常用日语' }).waitFor();
      const all = await page.getByRole('listitem').count();
      // Action: filter by category 紧急
      await page.getByRole('toolbar', { name: '分类' }).getByRole('button', { name: '紧急' }).click();
      await page.waitForTimeout(300);
      const urgent = await page.getByRole('listitem').count();
      assert(urgent > 0 && urgent < all, `紧急 filter should narrow the list (all=${all}, urgent=${urgent})`);
      // Action: open the first card full screen, then close it
      const first = page.getByRole('listitem').first().getByRole('button');
      const label = (await first.innerText()).split('\n')[0];
      await first.click();
      const dialog = page.getByRole('dialog').filter({ hasText: label }).last();
      await dialog.waitFor();
      await proof('phrases', page, page.locator('body'), { action: `category 紧急 (${all} -> ${urgent} cards), opened card ${label}`, pageErrors: errors });
      return;
    }
    if (feature === 'settings') {
      await page.goto(`${BASE}/settings`, { waitUntil: 'networkidle' });
      await page.getByRole('heading', { level: 1, name: '更多' }).waitFor();
      await page.getByRole('group', { name: '语言' }).getByRole('button', { name: 'English' }).click();
      await page.getByRole('heading', { level: 1, name: 'More' }).waitFor();
      await page.getByRole('group', { name: 'Appearance' }).getByRole('button', { name: 'Dark' }).click();
      await page.waitForTimeout(300);
      const theme = await page.evaluate(() => document.documentElement.dataset.theme || document.documentElement.className);
      const pressed = await page.getByRole('group', { name: 'Appearance' }).getByRole('button', { name: 'Dark' }).getAttribute('aria-pressed');
      assert(pressed === 'true', 'Dark button is not pressed');
      await page.reload({ waitUntil: 'networkidle' });
      await page.getByRole('heading', { level: 1, name: 'More' }).waitFor();
      await proof('settings', page, page.locator('main'), { action: 'switched language to English and appearance to Dark, reloaded', theme, pageErrors: errors });
      return;
    }
    if (feature === 'setup-notice') {
      await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
      const main = page.locator('main');
      const text = await main.innerText();
      const unconfigured = /尚未配置 Notion/.test(text);
      await proof('setup-notice', page, main, { notionConfigured: !unconfigured, pageErrors: errors });
      if (unconfigured) console.log('NOTE: Notion is not configured here; overview/schedule/map/budget show the setup notice. Trip-data journeys need NOTION_* env.');
      return;
    }
    if (feature === 'nav') {
      await page.goto(`${BASE}/settings`, { waitUntil: 'networkidle' });
      const nav = page.getByRole('navigation', { name: '主导航' });
      const seen = [];
      // /schedule without Notion shows only 返回总览 (no bottom nav), so step through the tabs that keep it.
      for (const [link, expect] of [['总览', '/'], ['地图', '/map'], ['花费', '/budget'], ['更多', '/settings']]) {
        await nav.getByRole('link', { name: link }).click();
        await page.waitForURL((u) => new URL(u).pathname === expect, { timeout: 15000 });
        seen.push(`${link} -> ${new URL(page.url()).pathname}`);
      }
      await page.goto(`${BASE}/schedule`, { waitUntil: 'networkidle' });
      const scheduleNav = await page.getByRole('navigation', { name: '主导航' }).count();
      seen.push(`/schedule bottom nav present: ${scheduleNav > 0}`);
      await proof('nav', page, page.locator('body'), { action: seen, pageErrors: errors });
      return;
    }
    throw new Error(`unknown feature ${feature}; use phrases | settings | setup-notice | nav`);
  } finally {
    await browser.close();
  }
}

async function cleanup() {
  const st = readState();
  if (st && alive(st.pid)) {
    try { process.kill(-st.pid, 'SIGTERM'); } catch { try { process.kill(st.pid, 'SIGTERM'); } catch {} }
    const t0 = Date.now();
    while (alive(st.pid) && Date.now() - t0 < 8000) await new Promise((r) => setTimeout(r, 200));
    if (alive(st.pid)) { try { process.kill(-st.pid, 'SIGKILL'); } catch {} }
  }
  fs.rmSync(STATE_DIR, { recursive: true, force: true });
  const kept = fs.existsSync(EVIDENCE) ? fs.readdirSync(EVIDENCE) : [];
  console.log(JSON.stringify({ ok: true, stopped: st?.pid ?? null, evidenceKept: kept, evidence: EVIDENCE }));
}

const [cmd, arg] = process.argv.slice(2);
try {
  if (cmd === 'launch') await launch();
  else if (cmd === 'doctor') await doctor();
  else if (cmd === 'drive') await drive(arg);
  else if (cmd === 'cleanup') await cleanup();
  else { console.error('usage: verify.mjs launch | doctor | drive <feature> | cleanup'); process.exit(2); }
} catch (e) {
  console.error(JSON.stringify({ ok: false, error: e.message }));
  process.exit(1);
}
