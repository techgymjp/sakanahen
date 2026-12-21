// 各言語のゲーム画面を撮る（アプリ用ビルド www/ を、広告などをまねた状態で開く）
// 使い方: APP_BUILD=1 APP_PLATFORM=android node scripts/build-web.js && node scripts/store-play/capture.js <出力先> [言語...]
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const www = path.join(__dirname, '..', '..', 'www');
const out = process.argv[2];
const langs = process.argv.slice(3);

const init = (lang) => {
  // 同じ問題が出るように乱数を固定する
  let seed = 7;
  Math.random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  localStorage.setItem('sakanahen-lang', lang);
  localStorage.setItem('sakanahen-mute', '0');
  const L = {};
  const fire = (e, d) => setTimeout(() => (L[e] || []).forEach((f) => f(d || {})), 30);
  const AdMob = new Proxy({}, { get: (_, k) => (k === 'then' ? undefined : async (...a) => {
    if (k === 'addListener') { (L[a[0]] = L[a[0]] || []).push(a[1]); return { remove() {} }; }
    if (k === 'showInterstitial') fire('interstitialAdDismissed');
    if (k === 'requestConsentInfo') return { status: 'OBTAINED', canRequestAds: true, privacyOptionsRequirementStatus: 'NOT_REQUIRED' };
    if (k === 'trackingAuthorizationStatus') return { status: 'authorized' };
    return {};
  }) });
  const stub = () => new Proxy({}, { get: (_, k) => (k === 'then' ? undefined : async () => ({ remove() {} })) });
  window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android', Plugins: { AdMob, App: stub(), Share: stub() } };
};

(async () => {
  const b = await chromium.launch();
  for (const lang of langs) {
    const ctx = await b.newContext({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 3 });
    const p = await ctx.newPage();
    const errs = [];
    p.on('pageerror', (e) => errs.push(e.message));
    await p.addInitScript(init, lang);
    await p.goto('file://' + www + '/index.html');
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(1500);
    const dir = path.join(out, lang);
    fs.mkdirSync(dir, { recursive: true });
    const shot = async (name, wait = 400) => {
      await p.evaluate(() => document.fonts.ready);
      await p.waitForTimeout(wait);
      await p.screenshot({ path: path.join(dir, name + '.png') });
    };
    // 泡と魚のアニメーションは止める（撮るたびに位置が変わらないように）
    await p.addStyleTag({ content: '.pulse{animation:none!important}' });
    // 1 ゲーム遊ぶ（2 問だけまちがえる）。途中の画面を撮る
    await p.evaluate(() => startGame());
    const pick = (ok) => p.evaluate((ok) => { const q = game.qs[game.index]; const i = q.choices.findIndex((c) => c.correct === ok); answer(i); }, ok);
    for (let i = 0; i < 20; i++) {
      await p.waitForFunction(() => game.phase === 'question');
      await p.waitForTimeout(250);
      if (i === 0) await shot('easy');
      if (i === 9) await shot('hard');
      // 1 問 3 秒ほどかけたことにする（タイムが現実的になるように）
      await p.evaluate(() => { game.qStart -= 2600 + (game.index % 5) * 300; });
      await pick(!(i === 4 || i === 13));
      if (i === 0) await shot('correct', 250);
      // まちがえたら、やり直しの案内を待たずに次へ
      await p.waitForFunction(() => game.phase !== 'feedback' || game.index > 19 || document.getElementById('screen-result').classList.contains('active'), null, { timeout: 4000 }).catch(() => {});
      if (await p.evaluate(() => game.phase === 'redo')) await p.evaluate(() => { closeRedo(); next(); });
    }
    await p.waitForFunction(() => document.getElementById('screen-result').classList.contains('active'), null, { timeout: 8000 });
    await p.waitForTimeout(600);
    await shot('result');
    await p.evaluate(() => renderZukan());
    await shot('zukan');
    await p.evaluate(() => { show('screen-title'); renderBest(); });
    await shot('title');
    await p.evaluate(() => show('screen-howto'));
    await shot('howto');
    // はみ出しの点検：横にはみ出した要素
    const over = await p.evaluate(() => {
      const res = [];
      for (const id of ['screen-title', 'screen-howto', 'screen-quiz', 'screen-result', 'screen-zukan', 'screen-rank', 'screen-pause']) {
        show(id);
        for (const el of document.querySelectorAll(`#${id} *`)) {
          if (!el.offsetParent || el.children.length) continue;
          const r = el.getBoundingClientRect();
          if (r.right > innerWidth + 1 || r.left < -1 || el.scrollWidth > el.clientWidth + 2) res.push(`${id} ${el.tagName}.${el.className}: ${el.textContent.slice(0, 30)}`);
        }
      }
      show('screen-title');
      return res;
    });
    console.log(`${lang}: errors=${errs.length ? errs.join(' / ') : 'none'} overflow=${over.length ? '\n  ' + over.join('\n  ') : 'none'}`);
    await ctx.close();
  }
  await b.close();
})();
