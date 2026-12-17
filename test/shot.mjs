// Screenshots of the scene for visual work and debugging: loads dev.html (npm run build:dev: the page plus the hooks in
// src/dev.js) on Low in headless Chrome (SwiftShader), dives in, and saves out/shot-<n>.png after each step in the list.
//   node shot.mjs [steps] [patch.json]
// steps, separated by commas: a key (1-8 are the viewpoints), "cam=x/y/z/yaw/pitch" (puts the camera there),
// "page" (hides the 3D canvas). Default: none, the start view.
// patch.json, for debugging: [["text in the WGSL", "replacement"], ...], applied to each shader module as it is made.
import { createServer } from 'node:http';
import { readFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer';

const here = path.dirname(fileURLToPath(import.meta.url));
const keys = (process.argv[2] || '').split(',').filter(Boolean);
const patch = process.argv[3] ? JSON.parse(readFileSync(process.argv[3], 'utf8')) : [];
const html = readFileSync(path.join(here, '../dev.html'));
const server = createServer((req, res) => { res.setHeader('Content-Type', 'text/html; charset=utf-8'); res.end(html); });
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
mkdirSync(path.join(here, 'out'), { recursive: true });
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));

const browser = await puppeteer.launch({
  headless: true, protocolTimeout: 300_000,
  args: ['--enable-unsafe-webgpu', '--enable-unsafe-swiftshader', '--use-webgpu-adapter=swiftshader', '--enable-features=Vulkan',
    '--use-vulkan=swiftshader', '--use-angle=swiftshader', '--no-sandbox', '--window-size=960,540'],
});
const tab = await browser.newPage();
await tab.setViewport({ width: 960, height: 540 });
tab.on('pageerror', (e) => console.log('exception: ' + e.message));
tab.on('console', (m) => { if (m.type() === 'error' || m.text().startsWith('patch ')) console.log('console: ' + m.text().slice(0, 400)); });
await tab.evaluateOnNewDocument((patch) => {
  localStorage.abyssal = '2'; localStorage.abyssalMute = '1';
  const csm = GPUDevice.prototype.createShaderModule;
  GPUDevice.prototype.createShaderModule = function (d) {
    let code = d.code;
    for (const [a, b] of patch) { const n = code.split(a).length - 1; if (n) { console.log(`patch applied ${n}x: ${a.slice(0, 60)}`); code = code.split(a).join(b); } }
    return csm.call(this, { ...d, code });
  };
}, patch);
await tab.goto(`http://127.0.0.1:${server.address().port}/`);
await tab.waitForFunction(() => document.body.className === 'm' || document.body.className.includes('e'), { timeout: 300_000, polling: 1000 });
await tab.click('#d');
await wait(4000);
let n = 0;
for (const k of keys.length ? keys : ['start']) {
  n++;
  if (k.startsWith('cam=')) { await tab.evaluate((a) => window.camTo(...a), k.slice(4).split('/').map(Number)); await wait(4000); }
  else if (k === 'page') await tab.evaluate(() => { document.getElementById('c').style.visibility = 'hidden'; });
  else if (k !== 'start') { await tab.keyboard.press(/^\d$/.test(k) ? `Digit${k}` : `Key${k.toUpperCase()}`); await wait(4000); }
  const f = path.join('out', `shot-${n}.png`);
  await tab.screenshot({ path: path.join(here, f) });
  console.log(`${f}: ${k}`);
}
await browser.close();
server.close();
