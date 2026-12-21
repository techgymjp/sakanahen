'use strict';

// 言語の切り替え（文言は lang/<言語>.js）
const LANG_KEY = 'sakanahen-lang';

// 読み → 英語名（英語モードの出題・選択肢・図鑑で使う）
// ひらがな → ローマ字（ヘボン式・長音はそのまま）
const KANA = {
  あ: 'a', い: 'i', う: 'u', え: 'e', お: 'o', か: 'ka', き: 'ki', く: 'ku', け: 'ke', こ: 'ko',
  さ: 'sa', し: 'shi', す: 'su', せ: 'se', そ: 'so', た: 'ta', ち: 'chi', つ: 'tsu', て: 'te', と: 'to',
  な: 'na', に: 'ni', ぬ: 'nu', ね: 'ne', の: 'no', は: 'ha', ひ: 'hi', ふ: 'fu', へ: 'he', ほ: 'ho',
  ま: 'ma', み: 'mi', む: 'mu', め: 'me', も: 'mo', や: 'ya', ゆ: 'yu', よ: 'yo',
  ら: 'ra', り: 'ri', る: 'ru', れ: 're', ろ: 'ro', わ: 'wa', を: 'o', ん: 'n',
  が: 'ga', ぎ: 'gi', ぐ: 'gu', げ: 'ge', ご: 'go', ざ: 'za', じ: 'ji', ず: 'zu', ぜ: 'ze', ぞ: 'zo',
  だ: 'da', ぢ: 'ji', づ: 'zu', で: 'de', ど: 'do', ば: 'ba', び: 'bi', ぶ: 'bu', べ: 'be', ぼ: 'bo',
  ぱ: 'pa', ぴ: 'pi', ぷ: 'pu', ぺ: 'pe', ぽ: 'po',
};
const SMALL = { ゃ: 'ya', ゅ: 'yu', ょ: 'yo' };

function romaji(kana) {
  let out = '';
  let double = false;
  for (let i = 0; i < kana.length; i++) {
    const ch = kana[i];
    if (ch === 'っ') { double = true; continue; }
    let r = KANA[ch] ?? ch;
    const small = SMALL[kana[i + 1]];
    if (small) {
      // しゃ→sha, ちゃ→cha, じゃ→ja, きゃ→kya
      r = /^(sh|ch|j)/.test(r) ? r.slice(0, -1) + small.slice(1) : r.slice(0, -1) + small;
      i++;
    }
    if (double) { out += r[0] === 'c' ? 't' : r[0]; double = false; }
    out += r;
  }
  return out;
}

// 表示する順番（タイトル画面の言語メニュー）
const LANG_ORDER = ['ja', 'en', 'es', 'pt', 'de', 'fr', 'it', 'ko', 'zh-TW', 'id', 'ru', 'vi', 'tr', 'th', 'ar'];
const LANG_CODES = LANG_ORDER.filter((c) => window.LANGS[c]);

// 端末の言語 → このゲームの言語（中国語は繁体字だけ、ないときは英語）
function detectLang(list) {
  for (const raw of list) {
    const l = String(raw || '').toLowerCase();
    if (l.startsWith('zh')) return 'zh-TW';
    if (l.startsWith('in')) return 'id'; // 古い Android はインドネシア語を in と返す
    const base = l.split('-')[0];
    if (LANG_CODES.includes(base)) return base;
  }
  return 'en';
}

let lang = (() => {
  try {
    const saved = localStorage.getItem(LANG_KEY);
    if (LANG_CODES.includes(saved)) return saved;
  } catch {}
  return detectLang(navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || 'en']);
})();

// 足りないキーは英語で補う
const textCache = {};
function T() {
  return textCache[lang] || (textCache[lang] = { ...window.LANGS.en.text, ...window.LANGS[lang].text });
}
function langInfo(code = lang) { return window.LANGS[code]; }

function setLang(l) {
  if (!LANG_CODES.includes(l)) return;
  lang = l;
  try { localStorage.setItem(LANG_KEY, l); } catch {}
}

// 表示用の名前：日本語ならよみ、ほかの言語はその言語の名前（なければ英語名）
function nameOf(yomi) {
  if (lang === 'ja') return yomi;
  const names = langInfo().names || {};
  return names[yomi] || window.LANGS.en.names[yomi];
}

// 正解表示用：日本語は「よみ・よみ」、ほかは「tuna (maguro)」
function describe(item) {
  if (lang === 'ja') return item.y.join('・');
  return `${nameOf(item.y[0])} (${item.y.map(romaji).join(', ')})`;
}
