// 撮ったゲーム画面に見出しの帯を付けて、Google Play 用のスクリーンショットとフィーチャーグラフィックを作る
// 使い方: node scripts/store-play/compose.js <capture.js の出力先>
// 出力: docs/store/play/<locale>/screenshots/1.jpg〜6.jpg（1080x1920）と feature-graphic.png（1024x500）
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const repo = path.join(__dirname, '..', '..');
const cap = process.argv[2];
const data = JSON.parse(fs.readFileSync(path.join(__dirname, 'captions.json'), 'utf8'));
const order = data._order;
const only = process.argv.slice(3);
const fam = (f) => f.replace(/ /g, '+');
const fonts = (f) => `<link href="https://fonts.googleapis.com/css2?family=${fam(f)}:wght@800;900&family=Noto+Serif+JP:wght@700&display=block" rel="stylesheet">`;
const b64 = (f) => 'data:image/png;base64,' + fs.readFileSync(f).toString('base64');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

function shotHtml(d, text, img, first) {
  return `<!doctype html><html lang="${d.lang}" dir="${d.rtl ? 'rtl' : 'ltr'}"><head><meta charset="utf-8">${fonts(d.font)}<style>
  html,body{margin:0;width:1080px;height:1920px;overflow:hidden;background:linear-gradient(180deg,#4fd1ff 0%,#3b9dff 55%,#2f6ef5 100%);}
  .band{height:340px;display:flex;align-items:center;justify-content:center;padding:0 60px;box-sizing:border-box;}
  .cap{font-family:'${d.font}',sans-serif;font-weight:900;color:#fff;font-size:${first ? 100 : 78}px;line-height:1.22;text-align:center;
    white-space:pre-line;word-break:keep-all;overflow-wrap:break-word;text-shadow:0 6px 0 #1f4fbf,0 0 18px rgba(0,40,120,.35);}
  .frame{position:absolute;left:50%;top:352px;transform:translateX(-50%);width:872px;height:1550px;border-radius:44px;overflow:hidden;
    box-shadow:0 18px 40px rgba(0,30,90,.45);border:8px solid #fff;}
  .frame img{width:100%;height:100%;display:block;object-fit:cover;object-position:top;}
  </style></head><body><div class="band"><div class="cap" id="cap">${esc(text)}</div></div><div class="frame"><img src="${img}"></div></body></html>`;
}
function fgHtml(d) {
  const t = d.title; const i = t.search(/[:：]/);
  const l1 = i > 0 ? t.slice(0, i).trim() : t, l2 = i > 0 ? t.slice(i + 1).trim() : '';
  const tiles = ['鮪', '鰯', '鱈', '鰶', '鱚'].map((k) => `<span>${k}</span>`).join('');
  return `<!doctype html><html lang="${d.lang}"><head><meta charset="utf-8">${fonts(d.font)}<style>
  html,body{margin:0;width:1024px;height:500px;overflow:hidden;background:linear-gradient(160deg,#55d6ff 0%,#3a8cff 100%);position:relative;font-family:'${d.font}',sans-serif;}
  .b{position:absolute;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff 0,rgba(255,255,255,.5) 25%,rgba(255,255,255,.15) 60%);border:2px solid rgba(255,255,255,.7);}
  .icon{position:absolute;left:62px;top:98px;width:268px;height:268px;border-radius:52px;background:#ffd23f;box-shadow:0 16px 0 #e0a800;transform:rotate(-6deg);
    display:flex;align-items:center;justify-content:center;font:700 200px 'Noto Serif JP',serif;color:#ff5d8f;}
  .txt{position:absolute;left:372px;right:40px;top:20px;height:320px;display:flex;flex-direction:column;justify-content:center;color:#fff;text-shadow:0 5px 0 #1f4fbf;font-weight:900;}
  .l1{font-size:80px;line-height:1.12;white-space:nowrap;}
  .l2{font-size:54px;line-height:1.2;margin-top:6px;white-space:nowrap;}
  .tiles{position:absolute;left:372px;top:362px;display:flex;gap:14px;}
  .tiles span{width:76px;height:76px;border-radius:14px;background:#fff;box-shadow:0 7px 0 #2c56c9;display:flex;align-items:center;justify-content:center;font:700 50px 'Noto Serif JP',serif;color:#1d2340;}
  </style></head><body>
  <div class="b" style="left:20px;top:20px;width:44px;height:44px"></div><div class="b" style="left:940px;top:40px;width:54px;height:54px"></div>
  <div class="b" style="left:330px;top:400px;width:58px;height:58px"></div><div class="b" style="left:900px;top:380px;width:38px;height:38px"></div>
  <div class="icon">魚</div>
  <div class="txt" dir="${d.rtl ? 'rtl' : 'ltr'}" style="text-align:${d.rtl ? 'right' : 'left'}"><div class="l1" id="l1">${esc(l1)}</div>${l2 ? `<div class="l2" id="l2">${esc(l2)}</div>` : ''}</div>
  <div class="tiles">${tiles}</div></body></html>`;
}

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  const report = [];
  for (const [loc, d] of Object.entries(data)) {
    if (loc.startsWith('_') || (only.length && !only.includes(loc))) continue;
    const dir = path.join(repo, 'docs/store/play', loc);
    fs.rmSync(path.join(dir, 'screenshots'), { recursive: true, force: true });
    fs.mkdirSync(path.join(dir, 'screenshots'), { recursive: true });
    for (let n = 0; n < order.length; n++) {
      await p.setViewportSize({ width: 1080, height: 1920 });
      await p.setContent(shotHtml(d, d.c[n], b64(path.join(cap, d.lang, order[n] + '.png')), n === 0), { waitUntil: 'networkidle' });
      await p.evaluate(() => document.fonts.ready);
      // 2 行に収まるまで文字を小さくする
      const r = await p.evaluate(() => {
        const c = document.getElementById('cap');
        let s = parseFloat(getComputedStyle(c).fontSize);
        const lines = () => Math.round(c.getBoundingClientRect().height / (s * 1.22));
        while ((lines() > 2 || c.scrollWidth > c.clientWidth) && s > 46) { s -= 2; c.style.fontSize = s + 'px'; }
        return [s, lines()];
      });
      report.push(`${loc} ${n + 1}: ${r[0]}px ${r[1]} line(s)`);
      await p.screenshot({ path: path.join(dir, 'screenshots', `${n + 1}.jpg`), type: 'jpeg', quality: 90 });
    }
    await p.setViewportSize({ width: 1024, height: 500 });
    await p.setContent(fgHtml(d), { waitUntil: 'networkidle' });
    await p.evaluate(() => document.fonts.ready);
    const fit = await p.evaluate(() => ['l1', 'l2'].map((id) => {
      const e = document.getElementById(id); if (!e) return null;
      let s = parseFloat(getComputedStyle(e).fontSize);
      while (e.scrollWidth > e.parentElement.clientWidth && s > 26) { s -= 2; e.style.fontSize = s + 'px'; }
      return s;
    }));
    report.push(`${loc} feature: ${fit}`);
    // 透過なし（JPEG を経由せず、背景を塗った PNG）
    await p.screenshot({ path: path.join(dir, 'feature-graphic.png'), omitBackground: false });
  }
  console.log(report.join('\n'));
  await b.close();
})();
