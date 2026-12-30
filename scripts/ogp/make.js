// Web 版の OGP 画像 ogp.jpg（1200x630）を作る。全言語で使うので、題名・説明文などの文字は入れない
// （主役の魚へんの漢字と、魚の絵だけ）。使い方: node scripts/ogp/make.js
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const out = path.join(__dirname, '..', '..', 'ogp.jpg');

// 魚の絵（右向き）。c=体の色、d=ひれの色
const fish = (x, y, w, c, d, flip = false, rot = 0) => `
<svg style="position:absolute;left:${x}px;top:${y}px;width:${w}px;transform:rotate(${rot}deg)${flip ? ' scaleX(-1)' : ''}" viewBox="0 0 200 120">
  <path d="M38 60 L4 22 Q0 60 4 98 Z" fill="${d}" stroke="#1f3f9f" stroke-width="5" stroke-linejoin="round"/>
  <path d="M86 22 Q100 2 128 14 L120 30 Z" fill="${d}" stroke="#1f3f9f" stroke-width="5" stroke-linejoin="round"/>
  <ellipse cx="108" cy="60" rx="76" ry="42" fill="${c}" stroke="#1f3f9f" stroke-width="5"/>
  <path d="M84 70 Q98 90 90 104 Q80 92 74 74 Z" fill="${d}" stroke="#1f3f9f" stroke-width="4" stroke-linejoin="round"/>
  <path d="M130 26 Q118 60 130 94" fill="none" stroke="${d}" stroke-width="7" stroke-linecap="round"/>
  <circle cx="152" cy="50" r="12" fill="#fff" stroke="#1f3f9f" stroke-width="4"/>
  <circle cx="155" cy="51" r="6" fill="#1d2340"/>
  <path d="M170 74 Q176 78 182 72" fill="none" stroke="#1f3f9f" stroke-width="4" stroke-linecap="round"/>
</svg>`;
const bubble = (x, y, s) => `<div class="b" style="left:${x}px;top:${y}px;width:${s}px;height:${s}px"></div>`;
const tiles = ['鮪', '鰯', '鱈', '鯛', '鱚'];

const html = `<!doctype html><html lang="ja"><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Noto+Serif+JP:wght@700&display=block" rel="stylesheet">
<style>
html,body{margin:0;width:1200px;height:630px;overflow:hidden;position:relative;
  background:linear-gradient(160deg,#55d6ff 0%,#3a8cff 100%);}
.wave{position:absolute;left:0;right:0;bottom:0;height:120px;background:linear-gradient(180deg,rgba(255,255,255,0) 0,rgba(30,80,200,.25) 100%);}
.b{position:absolute;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff 0,rgba(255,255,255,.5) 25%,rgba(255,255,255,.15) 60%);border:2px solid rgba(255,255,255,.7);}
.icon{position:absolute;left:84px;top:118px;width:370px;height:370px;border-radius:72px;background:#ffd23f;box-shadow:0 20px 0 #e0a800,0 30px 50px rgba(0,30,90,.3);
  transform:rotate(-6deg);display:flex;align-items:center;justify-content:center;font:700 280px/1 'Noto Serif JP',serif;color:#ff5d8f;}
.tiles{position:absolute;left:540px;top:392px;display:flex;gap:20px;}
.tiles span{width:110px;height:110px;border-radius:22px;background:#fff;box-shadow:0 9px 0 #2c56c9;display:flex;align-items:center;justify-content:center;
  font:700 74px/1 'Noto Serif JP',serif;color:#1d2340;}
.tiles span:nth-child(odd){transform:translateY(-14px);}
</style></head><body>
<div class="wave"></div>
${bubble(30, 30, 52)}${bubble(1110, 36, 64)}${bubble(500, 70, 30)}${bubble(1080, 560, 44)}${bubble(480, 548, 36)}${bubble(1150, 300, 26)}
${fish(560, 70, 290, '#ff8a3d', '#ffc23d', false, -6)}
${fish(890, 190, 230, '#ff6f9c', '#ffd0e0', true, 4)}
${fish(640, 250, 150, '#ffe14d', '#ff9f43', false, 3)}
${bubble(880, 86, 22)}${bubble(910, 58, 14)}${bubble(560, 200, 18)}
<div class="icon">魚</div>
<div class="tiles">${tiles.map((k) => `<span>${k}</span>`).join('')}</div>
</body></html>`;

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
  await p.setContent(html, { waitUntil: 'networkidle' });
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: out, type: 'jpeg', quality: 90 });
  await b.close();
  console.log(out, fs.statSync(out).size);
})();
