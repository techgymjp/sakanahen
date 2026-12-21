const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const data = JSON.parse(fs.readFileSync(__dirname + '/data.json', 'utf8'));
const repo = process.argv[2], outRoot = path.join(repo, 'fastlane/metadata/android');
const store = path.join(repo, 'docs/store');
const SHOTS = ['1-title', '2-real-or-fake', '3-correct', '4-hard-kanji', '5-result'];
const fam = (f) => f.replace(/ /g, '+');
const fontsLink = (f) => `<link href="https://fonts.googleapis.com/css2?family=${fam(f)}:wght@800;900&family=Noto+Serif+JP:wght@700&display=block" rel="stylesheet">`;
const b64 = (f) => 'data:image/png;base64,' + fs.readFileSync(f).toString('base64');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const bg = 'linear-gradient(180deg,#4fd1ff 0%,#3b9dff 55%,#2f6ef5 100%)';
function shotHtml(d, cap, img) {
  return `<!doctype html><html dir="${d.rtl ? 'rtl' : 'ltr'}"><head><meta charset="utf-8">${fontsLink(d.font)}<style>
  html,body{margin:0;width:1080px;height:1920px;overflow:hidden;background:${bg};}
  .band{height:330px;display:flex;align-items:center;justify-content:center;padding:0 70px;box-sizing:border-box;}
  .cap{font-family:'${d.font}',sans-serif;font-weight:900;color:#fff;font-size:76px;line-height:1.25;text-align:center;
    text-shadow:0 5px 0 #1f4fbf, 0 0 18px rgba(0,40,120,.35);white-space:pre-line;word-break:keep-all;}
  .frame{position:absolute;left:50%;top:345px;transform:translateX(-50%);width:880px;height:1564px;border-radius:44px;overflow:hidden;
    box-shadow:0 18px 40px rgba(0,30,90,.45);border:8px solid #fff;}
  .frame img{width:100%;height:100%;display:block;}
  </style></head><body><div class="band"><div class="cap" id="cap">${esc(cap)}</div></div><div class="frame"><img src="${img}"></div></body></html>`;
}
function fgHtml(d) {
  const t = d.title; const i = t.search(/[:：]/);
  const l1 = i > 0 ? t.slice(0, i).trim() : t, l2 = i > 0 ? t.slice(i + 1).trim() : '';
  const tiles = ['鮪', '鰯', '鱈', '鰶', '鱚'].map((k) => `<span>${k}</span>`).join('');
  return `<!doctype html><html><head><meta charset="utf-8">${fontsLink(d.font)}<style>
  html,body{margin:0;width:1024px;height:500px;overflow:hidden;background:linear-gradient(160deg,#55d6ff 0%,#3a8cff 100%);position:relative;font-family:'${d.font}',sans-serif;}
  .b{position:absolute;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff 0,rgba(255,255,255,.5) 25%,rgba(255,255,255,.15) 60%);border:2px solid rgba(255,255,255,.7);}
  .icon{position:absolute;left:62px;top:98px;width:268px;height:268px;border-radius:52px;background:#ffd23f;box-shadow:0 16px 0 #e0a800;transform:rotate(-6deg);
    display:flex;align-items:center;justify-content:center;font:700 200px 'Noto Serif JP',serif;color:#ff5d8f;}
  .txt{position:absolute;left:372px;right:40px;top:0;height:330px;display:flex;flex-direction:column;justify-content:center;color:#fff;
    text-shadow:0 5px 0 #1f4fbf;font-weight:900;}
  .l1{font-size:${d.font.includes('JP') ? 60 : 66}px;line-height:1.15;}
  .l2{font-size:${d.font.includes('JP') ? 44 : 50}px;line-height:1.2;margin-top:8px;}
  .tiles{position:absolute;left:372px;top:358px;display:flex;gap:14px;}
  .tiles span{width:76px;height:76px;border-radius:14px;background:#fff;box-shadow:0 7px 0 #2c56c9;display:flex;align-items:center;justify-content:center;font:700 50px 'Noto Serif JP',serif;color:#1d2340;}
  </style></head><body>
  <div class="b" style="left:20px;top:20px;width:44px;height:44px"></div><div class="b" style="left:940px;top:40px;width:54px;height:54px"></div>
  <div class="b" style="left:330px;top:400px;width:58px;height:58px"></div><div class="b" style="left:900px;top:380px;width:38px;height:38px"></div>
  <div class="icon">魚</div>
  <div class="txt" dir="${d.rtl ? 'rtl' : 'ltr'}" style="text-align:${d.rtl ? 'right' : 'left'}"><div class="l1" id="l1">${esc(l1)}</div>${l2 ? `<div class="l2" id="l2">${esc(l2)}</div>` : ''}</div>
  <div class="tiles">${tiles}</div></body></html>`;
}
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  const report = [];
  for (const [loc, d] of Object.entries(data)) {
    const dir = path.join(outRoot, loc, 'images'); fs.mkdirSync(path.join(dir, 'phoneScreenshots'), { recursive: true });
    for (let n = 0; n < SHOTS.length; n++) {
      await p.setViewportSize({ width: 1080, height: 1920 });
      await p.setContent(shotHtml(d, d.c[n], b64(path.join(store, `${d.shot}-${SHOTS[n]}.png`))), { waitUntil: 'networkidle' });
      await p.evaluate(() => document.fonts.ready);
      // 2 行に収まらなければ文字を小さくする
      const lines = await p.evaluate(() => { const c = document.getElementById('cap'); let s = 76; while (c.getBoundingClientRect().height > 2.2 * s * 1.25 && s > 48) { s -= 2; c.style.fontSize = s + 'px'; } return [s, Math.round(c.getBoundingClientRect().height / (s * 1.25))]; });
      const ok = await p.evaluate((f) => document.fonts.check(`900 40px '${f}'`), d.font);
      report.push(`${loc} ${n + 1} font=${ok} size=${lines[0]} lines=${lines[1]}`);
      await p.screenshot({ path: path.join(dir, 'phoneScreenshots', `${n + 1}.png`) });
    }
    await p.setViewportSize({ width: 1024, height: 500 });
    await p.setContent(fgHtml(d), { waitUntil: 'networkidle' });
    await p.evaluate(() => document.fonts.ready);
    const fit = await p.evaluate(() => { const out = []; for (const id of ['l1', 'l2']) { const e = document.getElementById(id); if (!e) continue; let s = parseFloat(getComputedStyle(e).fontSize); e.style.whiteSpace = 'nowrap'; while (e.scrollWidth > e.parentElement.clientWidth && s > 28) { s -= 2; e.style.fontSize = s + 'px'; } out.push(s); } return out; });
    report.push(`${loc} fg sizes=${fit}`);
    await p.screenshot({ path: path.join(dir, 'featureGraphic.png') });
  }
  console.log(report.join('\n'));
  await b.close();
})();
