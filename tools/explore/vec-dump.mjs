// vectors.py icin sozcuk dokumu; katlama/ayirma kurallari arama koduyla ayni kaynaktan gelir
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)); const { fold, tokens } = await import(pathToFileURL(path.join(here, '../../js/explore-search.js')).href); const [, , dir, l, mode] = process.argv;
if (mode === 'fold') fs.writeFileSync(1, JSON.stringify(JSON.parse(fs.readFileSync(0, 'utf8')).map((w) => fold(w, l)))); else {
const ix = JSON.parse(fs.readFileSync(path.join(dir, `index-${l}.json`), 'utf8')); const at = new Map(), face = [], df = [], must = []; const add = (raw) => { const w = tokens(raw, l)[0]; if (!w) return -1; let i = at.get(w); if (i === undefined) { i = at.size; at.set(w, i); face.push(raw.toLocaleLowerCase(l)); df.push(0); must.push(false); } return i; };
const split = (s) => (l === 'tr' || l === 'en' ? s.replace(/(\p{L})[’'][\p{L}]+/gu, '$1') : s).match(/[\p{L}\p{N}’‘]+/gu) || [];
const docs = ix.docs.map((x) => { const t = new Map(); for (const [s, w, m] of [[x.t, 4, 1], [x.d, 2, 1], [x.b, 1, 0]]) for (const r of split(s)) { const i = add(r); if (i < 0) continue; t.set(i, (t.get(i) || 0) + w); if (m) must[i] = true; } for (const i of t.keys()) df[i]++; return [...t].map(([i, n]) => [i, Math.log(1 + n)]); });
for (const g of ix.syn) for (const s of g) for (const r of split(s)) { const i = add(r); if (i >= 0) must[i] = true; }
process.stdout.write(JSON.stringify({ words: [...at.keys()], face, df, must, idf: df.map((n) => Math.log(1 + (ix.docs.length - n + .5) / (n + .5))), docs }));
}
