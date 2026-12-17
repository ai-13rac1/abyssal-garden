// Checks the built page in headless Chrome, with WebGPU on the SwiftShader CPU renderer, in two steps:
//   1. Each detail level (Low, Medium, High) up to the start of the seabed stage. Every shader module and render pipeline
//      is made before that stage, so this finds compile and validation errors in a few seconds per level.
//   2. A full load on Low, to the menu, then the scene without the menu. SwiftShader runs the GPU work on the CPU, so this
//      takes about a minute; most of it is the seabed density field and the lighting bakes.
// Fails on a GPU error, a console error, a page exception, or a page that does not get where it should.
//   node smoke.mjs [page]       page: ../index.html. Screenshots go to out/.
import { createServer } from 'node:http';
import { readFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer';

const here = path.dirname(fileURLToPath(import.meta.url));
const page = path.resolve(here, process.argv[2] || '../index.html');
const NAMES = ['High', 'Medium', 'Low'];
const LOAD_MS = 300_000; // the full load on Low: about 60-90 s on a 6-core machine
const SETTLE_MS = 3_000; // after the last pipeline is made: time for the GPU process to report errors
const RUN_MS = 5_000; // the scene runs this long before each screenshot

const html = readFileSync(page);
const server = createServer((req, res) => { res.setHeader('Content-Type', 'text/html; charset=utf-8'); res.end(html); });
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const url = `http://127.0.0.1:${server.address().port}/`;
mkdirSync(path.join(here, 'out'), { recursive: true });

const browser = await puppeteer.launch({
  headless: true,
  protocolTimeout: LOAD_MS, // a busy CPU renderer answers slowly, even to a screenshot
  // SwiftShader through Vulkan; without the Vulkan flags Chrome destroys the device about 40 s into the load
  args: ['--enable-unsafe-webgpu', '--enable-unsafe-swiftshader', '--use-webgpu-adapter=swiftshader', '--enable-features=Vulkan',
    '--use-vulkan=swiftshader', '--use-angle=swiftshader', '--no-sandbox', '--window-size=480,270'],
});
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));

// opens the page at level lv; returns the tab and the list that collects its errors
// quick: submit no GPU work from the seabed stage on. A closed tab does not cancel work it submitted, so the next tab
// would wait for this one's density field.
async function open(lv, quick) {
  const errors = [];
  const tab = await browser.newPage();
  await tab.setViewport({ width: 480, height: 270 }); // few pixels: the CPU renderer draws each frame faster
  tab.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  tab.on('pageerror', (e) => errors.push('exception: ' + e.message));
  await tab.evaluateOnNewDocument((lv, quick) => {
    // the detail level is the first field of localStorage.abyssal (quality.js); a set level is not tuned down at load
    localStorage.abyssal = String(lv); localStorage.abyssalMute = '1';
    if (quick) { // from the seabed stage on, no GPU work is sent and a readback never ends: the page waits there
      const later = () => /Sculpting/.test(document.getElementById('s')?.textContent);
      const sub = GPUQueue.prototype.submit, map = GPUBuffer.prototype.mapAsync;
      GPUQueue.prototype.submit = function (b) { if (!later()) sub.call(this, b); };
      GPUBuffer.prototype.mapAsync = function (...a) { return later() ? new Promise(() => {}) : map.apply(this, a); };
    }
    // shader compile errors with their lines, and the reason a device is lost (the page shows only its own message)
    const csm = GPUDevice.prototype.createShaderModule;
    GPUDevice.prototype.createShaderModule = function (d) {
      const m = csm.call(this, d);
      // the build puts each module on one line, so show the code around the error, not its line number
      m.getCompilationInfo().then((ci) => { for (const x of ci.messages) if (x.type === 'error') console.error(`WGSL: ${x.message}\n    at: ${d.code.slice(Math.max(0, x.offset - 80), x.offset + x.length + 40)}`); });
      return m;
    };
    const rd = GPUAdapter.prototype.requestDevice;
    GPUAdapter.prototype.requestDevice = async function (...a) { const d = await rd.apply(this, a); d.lost.then((l) => { if (l.reason !== 'destroyed' || !document.hidden) console.error(`device lost: ${l.reason}: ${l.message}`); }); return d; };
  }, lv, quick);
  await tab.goto(url);
  return { tab, errors };
}
const stage = (tab) => tab.evaluate(() => [document.body.className, document.getElementById('s')?.textContent || '']);
const report = (name, errors, extra) => {
  console.log(`${name}: ${errors.length ? 'FAIL' : 'ok'}${extra ? ` (${extra})` : ''}`);
  for (const e of errors) console.log('  ' + e.slice(0, 2000));
  return errors.length ? 1 : 0;
};

let failed = 0;
// 1. each level up to the seabed stage
for (const lv of [2, 1, 0]) {
  const t0 = Date.now();
  const { tab, errors } = await open(lv, true);
  try {
    await tab.waitForFunction(() => /Sculpting/.test(document.getElementById('s')?.textContent) || document.body.className.includes('e'), { timeout: 60_000, polling: 100 });
  } catch { errors.push('the page did not reach the seabed stage in 60 s'); }
  await wait(SETTLE_MS);
  const [cls, msg] = await stage(tab);
  if (cls.includes('e')) errors.push(`the page stopped: "${msg}"`);
  failed += report(`${NAMES[lv]}, shaders and pipelines`, errors, `${((Date.now() - t0) / 1000).toFixed(0)} s`);
  await tab.close();
}
// 2. a full load on Low; not after a failure in step 1, which this would only repeat more slowly
if (!failed) {
  const t0 = Date.now();
  const { tab, errors } = await open(2);
  let cls = '';
  try {
    await tab.waitForFunction(() => document.body.className === 'm' || document.body.className.includes('e'), { timeout: LOAD_MS, polling: 1000 });
  } catch { errors.push(`the page did not reach the menu in ${LOAD_MS / 1000} s`); }
  const loadS = ((Date.now() - t0) / 1000).toFixed(0);
  [cls] = await stage(tab);
  if (cls === 'm') {
    await wait(RUN_MS);
    await tab.screenshot({ path: path.join(here, 'out', 'low-menu.png') });
    await tab.click('#d'); // dive in: the scene without the menu's blur
    await wait(RUN_MS);
    await tab.screenshot({ path: path.join(here, 'out', 'low-scene.png') });
  } else {
    const [, msg] = await stage(tab);
    errors.push(`the page did not reach the menu (state "${cls}", message "${msg}")`);
    await tab.screenshot({ path: path.join(here, 'out', 'low-failed.png') });
  }
  failed += report('Low, full load', errors, `load ${loadS} s`);
  await tab.close();
}
await browser.close();
server.close();
process.exit(failed ? 1 : 0);
