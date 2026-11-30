// Draws the QA test photos in a headless browser canvas (no image tools needed).
import { chromium } from '@playwright/test';
import { writeFileSync } from 'node:fs';
const out = new URL('.', import.meta.url).pathname;
const b = await chromium.launch();
const p = await b.newPage();
const shots = await p.evaluate(() => {
  const mk = (draw, blur = 0) => {
    const c = document.createElement('canvas'); c.width = 800; c.height = 600;
    const g = c.getContext('2d'); draw(g);
    if (blur) { const d = document.createElement('canvas'); d.width = 800; d.height = 600; const h = d.getContext('2d'); h.filter = `blur(${blur}px)`; h.drawImage(c, 0, 0); return d.toDataURL('image/jpeg', 0.85); }
    return c.toDataURL('image/jpeg', 0.85);
  };
  const scalp = (g) => { g.fillStyle = '#d9a983'; g.fillRect(0, 0, 800, 600); g.strokeStyle = '#2b1a10'; g.lineWidth = 2;
    for (let i = 0; i < 1400; i++) { const x = (i * 97) % 800, y = (i * 61) % 600; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 8, y + 20, x + 4, y + 40); g.stroke(); } };
  return {
    plain: mk((g) => { g.fillStyle = '#7aa6c2'; g.fillRect(0, 0, 800, 600); }),
    scalp: mk(scalp),
    blurry: mk(scalp, 14),
    dark: mk((g) => { scalp(g); g.fillStyle = 'rgba(0,0,0,0.9)'; g.fillRect(0, 0, 800, 600); }),
    drain: mk((g) => { g.fillStyle = '#e8e8e8'; g.fillRect(0, 0, 800, 600); g.fillStyle = '#9a9a9a'; g.beginPath(); g.arc(400, 300, 120, 0, 7); g.fill();
      g.strokeStyle = '#1b120c'; g.lineWidth = 1.5; for (let i = 0; i < 60; i++) { g.beginPath(); const a = i * 0.7; g.moveTo(400 + Math.cos(a) * 30, 300 + Math.sin(a) * 30); g.bezierCurveTo(300 + i * 3, 200, 500 - i * 2, 420, 260 + i * 5, 380 - i * 2); g.stroke(); } }),
    label: mk((g) => { g.fillStyle = '#f4f1ea'; g.fillRect(0, 0, 800, 600); g.fillStyle = '#fff'; g.fillRect(200, 60, 400, 480); g.strokeStyle = '#222'; g.lineWidth = 4; g.strokeRect(200, 60, 400, 480);
      g.fillStyle = '#111'; g.font = 'bold 40px sans-serif'; g.fillText('Minoxidil 5%', 240, 160); g.font = '26px sans-serif'; g.fillText('Topical solution 60 ml', 240, 210);
      g.fillText('Batch: MX2611', 240, 400); g.fillText('EXP: 08/2027', 240, 440); g.fillStyle = '#e8c34a'; g.fillRect(240, 250, 320, 100); }),
  };
});
for (const [k, v] of Object.entries(shots)) writeFileSync(`${out}${k}.jpg`, Buffer.from(v.split(',')[1], 'base64'));
await b.close();
console.log('images:', Object.keys(shots).join(', '));
