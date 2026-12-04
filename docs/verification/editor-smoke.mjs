import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { chromium } from 'playwright';

const temporary = await mkdtemp(join(tmpdir(), 'watch-editor-smoke-'));
assert.equal(dirname(resolve(temporary)), resolve(tmpdir()));
const base = 'http://127.0.0.1:3143';
const server = spawn(process.execPath, ['dist/server/server/main.js'], {
  env: { ...process.env, PORT: '3143', HOST: '127.0.0.1', STUDIO_DB_PATH: join(temporary, 'studio.sqlite') },
  stdio: ['ignore', 'pipe', 'pipe'],
});
const output = [];
server.stderr.on('data', chunk => output.push(String(chunk)));
let browser;
const passed = [];
const errors = [];
const badResponses = [];
const record = label => { passed.push(label); console.log(label); };
try {
  await new Promise((ready, reject) => {
    const timer = setTimeout(() => reject(new Error('Server did not start: ' + output.join(''))), 15000);
    server.once('error', reject);
    server.once('exit', code => reject(new Error('Server exited ' + code + ': ' + output.join(''))));
    server.stdout.on('data', chunk => {
      if (String(chunk).includes('listening')) { clearTimeout(timer); ready(); }
    });
  });
  browser = await chromium.launch({
    executablePath: process.env.STUDIO_BROWSER_PATH || chromium.executablePath(),
    headless: true,
    args: ['--enable-unsafe-swiftshader'],
  });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => { if (response.status() >= 400) badResponses.push([response.url(), response.status()]); });
  page.on('dialog', dialog => dialog.accept());
  await page.clock.setFixedTime(new Date('2026-12-03T10:10:25.400'));
  await page.goto(base, { waitUntil: 'networkidle' });
  await page.screenshot({ path: '.audit/studio-landing.png' });
  await page.getByRole('button', { name: 'Create a watch', exact: true }).click();
  const steps = page.getByRole('navigation', { name: 'Assembly steps' });
  await steps.waitFor();
  const inspector = page.getByRole('complementary', { name: 'Design controls' });
  const canvas = page.locator('.stage__canvas');
  assert.equal(await canvas.evaluate(node => !!node.getContext('webgl2') && !node.getContext('webgl2').isContextLost()), true);
  record('Landing opens a real WebGL editor');
  const cornerName = page.getByRole('textbox', { name: 'Design name', exact: true });
  const originalName = await cornerName.inputValue();
  await cornerName.fill('Cancel this name');
  await cornerName.press('Escape');
  assert.equal(await cornerName.inputValue(), originalName);
  await cornerName.fill('My corner title');
  await cornerName.press('Enter');
  assert.equal(await cornerName.evaluate(node => node !== document.activeElement), true);
  assert.equal(await cornerName.inputValue(), 'My corner title');
  record('Corner title edits inline; Enter finishes and Escape restores the name');
  await inspector.getByRole('button', { name: /^Quartz/ }).click();
  assert.equal(await inspector.getByRole('button', { name: 'Tick', exact: true }).getAttribute('aria-pressed'), 'true');
  await inspector.getByRole('button', { name: /^Automatic/ }).click();
  assert.equal(await inspector.getByRole('button', { name: 'Sweep', exact: true }).getAttribute('aria-pressed'), 'true');
  const selectStep = async name => steps.getByRole('button', { name }).click();
  await selectStep(/Case & bezel/);
  const imageHashes = [];
  for (const shape of ['Round', 'Cushion', 'Rectangular']) {
    await inspector.getByRole('button', { name: new RegExp('^' + shape) }).click();
    const bytes = await canvas.screenshot({ path: '.audit/case-' + shape.toLowerCase() + '.png' });
    imageHashes.push(createHash('sha256').update(bytes).digest('hex'));
  }
  assert.equal(new Set(imageHashes).size, 3);
  await inspector.getByRole('button', { name: /^Dive/ }).click();
  await inspector.locator('summary').click();
  await inspector.getByRole('slider', { name: /^Case diameter/ }).focus();
  await page.keyboard.press('Home');
  await inspector.getByRole('slider', { name: /^Case thickness/ }).focus();
  await page.keyboard.press('End');
  await selectStep(/Dial & hands/);
  await inspector.getByRole('button', { name: /^Roman/ }).click();
  await inspector.getByRole('button', { name: 'Day-date', exact: true }).click();
  await inspector.getByRole('button', { name: 'Dial color #2f4f6f', exact: true }).click();
  await inspector.getByRole('button', { name: /^Sword/ }).click();
  await selectStep(/Crown & lugs/);
  await inspector.getByRole('button', { name: /^Onion/ }).click();
  await inspector.getByRole('slider', { name: /^Lug width/ }).focus();
  await page.keyboard.press('End');
  await inspector.getByRole('slider', { name: /^Lug length/ }).focus();
  await page.keyboard.press('End');
  await selectStep(/05 Strap/);
  for (const strap of ['Leather', 'Rubber', 'Fabric', 'Metal']) {
    await inspector.getByRole('button', { name: new RegExp('^' + strap) }).click();
    assert.equal(await inspector.getByRole('button', { name: new RegExp('^' + strap) }).getAttribute('aria-pressed'), 'true');
  }
  await inspector.getByRole('button', { name: 'Strap color #cbc9c2', exact: true }).click();
  record('Every case and strap family, dimensions, dial, hands and crown update');
  const cameras = page.getByRole('group', { name: 'Camera views' });
  await cameras.getByRole('button', { name: 'Front', exact: true }).click();
  const fixedHandsImage = createHash('sha256').update(await canvas.screenshot()).digest('hex');
  await page.clock.setFixedTime(new Date('2026-12-03T22:48:59.900'));
  assert.equal(createHash('sha256').update(await canvas.screenshot()).digest('hex'), fixedHandsImage);
  record('Hands stay at 10:10 when the clock advances');
  await cameras.getByRole('button', { name: '3/4', exact: true }).click();
  const detailImage = createHash('sha256').update(await canvas.screenshot()).digest('hex');
  const framing = page.getByRole('group', { name: 'Watch framing' });
  await framing.getByRole('button', { name: 'Full watch', exact: true }).click();
  assert.notEqual(createHash('sha256').update(await canvas.screenshot()).digest('hex'), detailImage);
  await framing.getByRole('button', { name: 'Detail', exact: true }).click();
  assert.equal(createHash('sha256').update(await canvas.screenshot()).digest('hex'), detailImage);
  record('Detail and full-watch framing differ and return to the same view');
  for (const name of ['Front', 'Side', 'Back', '3/4', 'Front']) {
    await cameras.getByRole('button', { name, exact: true }).click();
    await canvas.screenshot({ path: '.audit/view-' + name.replace('/', '-') + '.png' });
  }
  const frontImage = createHash('sha256').update(await canvas.screenshot()).digest('hex');
  const box = await canvas.boundingBox();
  assert.ok(box);
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 130, box.y + box.height / 2 + 40, { steps: 12 });
  await page.mouse.up();
  await page.mouse.wheel(0, -250);
  await cameras.getByRole('button', { name: 'Front', exact: true }).click();
  assert.equal(createHash('sha256').update(await canvas.screenshot()).digest('hex'), frontImage);
  record('Orbit, zoom and all presets work; repeated Front resets the dragged view');
  await page.getByRole('textbox', { name: 'Design name', exact: true }).fill('Browser smoke watch');
  await page.route('**/api/designs', route => route.abort());
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await page.getByRole('alert').waitFor();
  assert.equal(await page.getByRole('textbox', { name: 'Design name', exact: true }).inputValue(), 'Browser smoke watch');
  await page.unroute('**/api/designs');
  const creation = page.waitForResponse(response => response.request().method() === 'POST' && response.url().endsWith('/api/designs'));
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  const created = await (await creation).json();
  assert.equal(created.config.case.shape, 'rectangular');
  assert.equal(created.config.case.diameterMm, 32);
  assert.equal(created.config.case.thicknessMm, 16);
  assert.equal(created.config.lugs.widthMm, 24);
  assert.equal(created.config.dial.calendar, 'day-date');
  assert.equal(created.config.strap.style, 'metal');
  await page.waitForURL('**/studio/' + created.id);
  await page.reload({ waitUntil: 'networkidle' });
  await steps.waitFor();
  assert.equal(await page.getByRole('textbox', { name: 'Design name', exact: true }).inputValue(), 'Browser smoke watch');
  await page.getByRole('textbox', { name: 'Design name', exact: true }).fill('Updated browser watch');
  const updating = page.waitForResponse(response => response.request().method() === 'PUT');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  const updated = await (await updating).json();
  assert.equal(updated.id, created.id);
  assert.equal(updated.name, 'Updated browser watch');
  await page.waitForFunction(() => document.querySelector('.status')?.textContent === 'Saved');
  record('Failed save retains draft; retry, direct reload and update preserve one design');
  await selectStep(/Review/);
  await inspector.getByRole('button', { name: 'Fullscreen view', exact: true }).click();
  await page.locator('.stage--fullscreen').waitFor();
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('.stage--fullscreen').count(), 0);
  await page.setViewportSize({ width: 1280, height: 800 });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.documentElement.scrollHeight <= innerHeight), true);
  await page.screenshot({ path: '.audit/studio-editor.png' });
  record('Fullscreen and desktop resize fit');
  await page.getByRole('link', { name: 'Saved designs', exact: true }).click();
  await page.getByRole('heading', { name: 'Updated browser watch', exact: true }).waitFor();
  await page.reload({ waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Open', exact: true }).click();
  await steps.waitFor();
  await page.getByRole('link', { name: 'Saved designs', exact: true }).click();
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Delete', exact: true }).click();
  await page.getByText('No saved designs yet.', { exact: true }).waitFor();
  assert.deepEqual(await (await fetch(base + '/api/designs')).json(), []);
  await page.locator('.designs-page__header').getByRole('button', { name: 'Create a watch', exact: true }).click();
  await steps.waitFor();
  await page.getByRole('textbox', { name: 'Design name', exact: true }).fill('Pending save check');
  let releaseSave;
  let reachedServer;
  const holdSave = new Promise(resolveSave => { releaseSave = resolveSave; });
  const stored = new Promise(resolveStored => { reachedServer = resolveStored; });
  await page.route('**/api/designs', async route => {
    if (route.request().method() !== 'POST') return route.continue();
    const response = await route.fetch();
    reachedServer();
    await holdSave;
    await route.fulfill({ response });
  });
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await stored;
  page.removeAllListeners('dialog');
  let prompt = '';
  page.once('dialog', async dialog => { prompt = dialog.message(); await dialog.dismiss(); });
  await page.getByRole('link', { name: 'Saved designs', exact: true }).click();
  assert.match(prompt, /still saving/);
  assert.equal(new URL(page.url()).pathname, '/studio');
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('link', { name: 'Saved designs', exact: true }).click();
  const saveFinished = page.waitForResponse(response => response.request().method() === 'POST');
  releaseSave();
  await saveFinished;
  await page.unroute('**/api/designs');
  await page.getByRole('heading', { name: 'Pending save check', exact: true }).waitFor();
  assert.equal(new URL(page.url()).pathname, '/designs');
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Delete', exact: true }).click();
  await page.getByText('No saved designs yet.', { exact: true }).waitFor();
  record('Pending save navigation can be canceled or explicitly left without stale redirection');
  await page.locator('.designs-page__header').getByRole('button', { name: 'Create a watch', exact: true }).click();
  await steps.waitFor();
  await selectStep(/Case & bezel/);
  await page.evaluate(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      if (type === '2d' && window.__failWatch2D) return null;
      return Reflect.apply(original, this, [type, ...args]);
    };
    window.__failWatch2D = true;
  });
  await inspector.getByRole('button', { name: /^Cushion/ }).click();
  await page.locator('.viewport-notice').waitFor();
  assert.equal(await canvas.isVisible(), true);
  assert.equal(await steps.isVisible(), true);
  await page.screenshot({ path: '.audit/renderer-error.png' });
  await page.evaluate(() => { window.__failWatch2D = false; });
  await inspector.getByRole('button', { name: /^Rectangular/ }).click();
  await page.locator('.viewport-notice').waitFor({ state: 'hidden' });
  record('A real canvas texture failure keeps the editor and previous preview, then recovers');
  assert.deepEqual(errors, []);
  assert.deepEqual(badResponses, []);
  record('Library reload, reopen and confirmed delete work with no runtime or HTTP errors');
  await writeFile('.audit/editor-smoke.json', JSON.stringify({ passed, errors, badResponses }, null, 2));
} catch (error) {
  await writeFile('.audit/editor-smoke.json', JSON.stringify({ passed, errors, badResponses, error: String(error) }, null, 2));
  throw error;
} finally {
  await browser?.close();
  server.kill();
  await new Promise(resolveExit => server.exitCode !== null ? resolveExit() : server.once('exit', resolveExit));
  await rm(temporary, { recursive: true, force: true });
}
