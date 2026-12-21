// lang/<言語>.js が lang/en.js とそろっているか確かめる（node scripts/check-lang.js [言語...]）
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const dir = path.join(__dirname, '..', 'lang');
const ctx = { window: {} };
vm.createContext(ctx);
for (const f of fs.readdirSync(dir)) vm.runInContext(fs.readFileSync(path.join(dir, f), 'utf8'), ctx, { filename: f });
const L = ctx.window.LANGS;
const en = L.en;
const targets = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(L).filter((c) => c !== 'ja' && c !== 'en');
let bad = 0;
const err = (c, m) => { console.log(`✗ ${c}: ${m}`); bad++; };
for (const c of targets) {
  const l = L[c];
  if (!l) { err(c, 'ファイルがない'); continue; }
  if (!l.label) err(c, 'label がない');
  if (l.dir !== 'ltr' && l.dir !== 'rtl') err(c, 'dir は ltr か rtl');
  for (const k of Object.keys(en.text)) {
    const a = en.text[k], b = l.text[k];
    if (b === undefined) { err(c, `text.${k} がない`); continue; }
    if (typeof a !== typeof b) { err(c, `text.${k} の型が違う`); continue; }
    if (typeof a === 'function') {
      if (a.length !== b.length) err(c, `text.${k} の引数の数が違う`);
      for (const args of [[1, 1, 1, 1], [2, 2, 2, 2], [3, 18, '64.8', 0], [20, 5, '12.3', 2]]) {
        const v = b(...args);
        if (typeof v !== 'string' || /undefined|NaN/.test(v)) err(c, `text.${k}(${args}) → ${v}`);
      }
    }
    if (Array.isArray(a) && a.length !== b.length) err(c, `text.${k} の数が違う`);
  }
  for (const k of Object.keys(l.text)) if (!(k in en.text)) err(c, `text.${k} は en にない`);
  const names = l.names || {};
  for (const y of Object.keys(en.names)) {
    const n = names[y];
    if (!n) err(c, `names.${y} がない`);
    else if ([...n].length > 24) err(c, `names.${y} が長い（${n}）`);
  }
  for (const y of Object.keys(names)) if (!(y in en.names)) err(c, `names.${y} は en にない`);
  const src = fs.readFileSync(path.join(dir, `${c}.js`), 'utf8');
  if ((src.match(/web-only:start/g) || []).length !== 2 || (src.match(/web-only:end/g) || []).length !== 2) err(c, 'web-only の目印は 2 組（シェアとストアリンク）');
  if (!bad) console.log(`✓ ${c}: ${Object.keys(names).length} names, ${Object.keys(l.text).length} texts`);
}
process.exit(bad ? 1 : 0);
