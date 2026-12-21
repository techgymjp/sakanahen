// Android アプリに同梱する Web ファイルを www/ にコピーする
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const out = path.join(root, 'www');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out);
for (const item of ['index.html', 'style.css', 'data.js', 'i18n.js', 'sound.js', 'ads.js', 'game.js', 'lang']) {
  fs.cpSync(path.join(root, item), path.join(out, item), { recursive: true });
}
// アプリ（Android / iOS）に同梱するときは、Web 版だけの部分（Google Play へのリンクなど）を取り除く。
// iOS の審査では、端末によって出し分ける機能は「審査中に隠した機能」（Guideline 5.6）と見なされるため、
// アプリには最初から入れない（techgymjp/chabudai と同じ方法）
const appBuild = process.env.APP_BUILD === '1';
const mode = process.env.ADMOB_MODE === 'production' ? 'production' : 'test';
const platform = process.env.APP_PLATFORM;
if (appBuild) {
  if (platform !== 'android' && platform !== 'ios') {
    console.error('APP_PLATFORM=android または APP_PLATFORM=ios を指定してください');
    process.exit(1);
  }
  const strip = (rel, re, label) => {
    const file = path.join(out, rel);
    const before = fs.readFileSync(file, 'utf8');
    const after = before.replace(re, '');
    if (after === before) {
      console.error(`${rel} に ${label} の目印が見つかりません`);
      process.exit(1);
    }
    fs.writeFileSync(file, after);
  };
  const js = (tag) => new RegExp(`[ \\t]*// ${tag}:start[\\s\\S]*?// ${tag}:end\\n?`, 'g');
  strip('index.html', /[ \t]*<!-- web-only -->[\s\S]*?<!-- \/web-only -->\n?/g, 'web-only');
  strip('game.js', js('web-only'), 'web-only');
  // 各言語の文言ファイル（lang/<言語>.js）にある Web 版だけの文言（シェアボタン・Google Play へのリンク）
  for (const f of fs.readdirSync(path.join(out, 'lang'))) strip(`lang/${f}`, js('web-only'), 'web-only');
  strip('style.css', /[ \t]*\/\* web-only:start \*\/[\s\S]*?\/\* web-only:end \*\/\n?/g, 'web-only');
  // ほかの OS 向けのコードも入れない（iOS 版に Android の戻るボタン処理、Android 版に iOS の ATT 処理を残さない）
  if (platform === 'ios') strip('game.js', js('android-only'), 'android-only');
  else strip('ads.js', js('ios-only'), 'ios-only');
  // 目印だけ残っている行（もう一方の OS 用）を消す
  for (const rel of ['ads.js', 'game.js']) {
    const file = path.join(out, rel);
    fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace(/^[ \t]*\/\/ (ios|android)-only:(start|end)\n/gm, ''));
  }
  const other = platform === 'ios' ? 'android' : 'ios';
  const units = require('./ad-units');
  const otherIds = [...Object.values(units[other].test), ...Object.values(units[other].production)];
  const langFiles = fs.readdirSync(path.join(out, 'lang')).map((f) => `lang/${f}`);
  for (const rel of ['index.html', 'game.js', 'i18n.js', 'style.css', 'ads.js', 'sound.js', 'data.js', ...langFiles]) {
    const text = fs.readFileSync(path.join(out, rel), 'utf8');
    if (/play\.google\.com|web-only|store-link|storeLink|share-x|share-copy|og:|twitter:|x\.com\/intent|social-plugins\.line|facebook\.com\/sharer|clipboard|getPlatform|-only:/.test(text)) {
      console.error(`${rel} に Web 版だけ・ほかの OS だけの部分が残っています`);
      process.exit(1);
    }
    if (otherIds.some((id) => text.includes(id))) {
      console.error(`${rel} に ${other} の広告 ID が残っています`);
      process.exit(1);
    }
    if (platform === 'ios' && /exitApp|backButton/.test(text)) {
      console.error(`${rel} に Android だけの処理が残っています`);
      process.exit(1);
    }
    if (platform === 'android' && /AppTrackingTransparency|trackingAuthorization/i.test(text)) {
      console.error(`${rel} に iOS だけの処理が残っています`);
      process.exit(1);
    }
  }
  // 広告の設定：この OS・このモードの広告ユニット ID だけを入れる
  const ids = units[platform][mode];
  if (mode === 'production' && Object.values(ids).some((id) => id.includes('3940256099942544'))) {
    console.error('本番ビルドにテスト用の広告 ID が入っています');
    process.exit(1);
  }
  fs.writeFileSync(path.join(out, 'ads-config.js'),
    `// ビルド時に生成\nwindow.AD_CONFIG = ${JSON.stringify({ platform, mode, units: ids })};\n`);
} else {
  // Web 版は広告なし
  fs.writeFileSync(path.join(out, 'ads-config.js'), '// ビルド時に生成\nwindow.AD_CONFIG = null;\n');
}
// タイトル画面に出すバージョン（CI では VERSION_NAME / VERSION_CODE を使う）
const version = process.env.VERSION_CODE
  ? `v${process.env.VERSION_NAME || require('../package.json').version} (build ${process.env.VERSION_CODE})`
  : 'dev';
fs.writeFileSync(path.join(out, 'build-info.js'), `// ビルド時に生成\nwindow.APP_VERSION = '${version}';\n`);
console.log(`built web assets into www/ (${appBuild ? `app: ${platform}` : 'web'}, ads: ${appBuild ? mode : 'none'}, version: ${version})`);
