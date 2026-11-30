import { chromium } from '@playwright/test';
const F = process.cwd() + '/tests/qa/fixtures';
const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-video-capture=${F}/camera.y4m`, `--use-file-for-fake-audio-capture=${F}/en.wav`] });
const ctx = await b.newContext({ permissions: ['camera', 'microphone'] });
const p = await ctx.newPage();
await p.goto('http://localhost:3400/');
const mean = await p.evaluate(async () => {
  const s = await navigator.mediaDevices.getUserMedia({ video: true });
  const vd = document.createElement('video'); vd.srcObject = s; vd.muted = true; await vd.play(); await new Promise(r => setTimeout(r, 800));
  const c = document.createElement('canvas'); c.width = vd.videoWidth; c.height = vd.videoHeight; const g = c.getContext('2d'); g.drawImage(vd, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height).data; let t = 0; for (let i = 0; i < d.length; i += 4) t += d[i];
  return { w: c.width, h: c.height, mean: t / (d.length / 4) };
});
console.log('camera', mean);
// Mic consent: how many taps on "Allow microphone"?
await p.getByTestId('pick-minoxidil-5').click(); await p.getByTestId('start-week').click();
await p.locator('[data-testid="record-seal"]:visible').click();
let taps = 0;
for (; taps < 3; ) {
  await p.locator('[data-testid="mic-allow"]:visible').click(); taps++;
  const rec = await p.locator('[data-testid="record-stop"]:visible').waitFor({ timeout: 3000 }).then(() => true, () => false);
  if (rec) break;
}
console.log('allow taps needed:', taps, 'recording:', await p.locator('[data-testid="record-stop"]:visible').count());
await b.close();
