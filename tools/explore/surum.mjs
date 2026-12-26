// Stil ve betik adreslerine icerik ozetinden surum ekler (tarayicida eski dosya kalmasin). css/js degisince yeniden calistirilir.
// node tools/explore/surum.mjs <site koku> [--dil=tr] [--remove]
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { LANGS } from './routes.mjs';
const root = process.argv[2]; const rm = process.argv.includes('--remove'); const dil = process.argv.find((x) => x.startsWith('--dil='))?.slice(6).split(','); const oz = (s) => crypto.createHash('sha256').update(s).digest('hex').slice(0, 8);
const oku = (f) => fs.readFileSync(path.join(root, f), 'utf8'); const yaz = (f, a, b) => { if (a === b) return 0; fs.writeFileSync(path.join(root, f), b); return 1; };
const m = oku('js/main.js'); yaz('js/main.js', m, m.replace(/'\.\/(menu|dock|adres)\.js(?:\?v=\w+)?'/g, (_, f) => rm ? `'./${f}.js'` : `'./${f}.js?v=${oz(oku(`js/${f}.js`))}'`));
const V = Object.fromEntries(['css/style.css', 'css/explore.css', 'js/main.js', 'js/explore.js', 'css/partners.css', 'js/partners.js'].map((f) => [f, oz(oku(f))])); let n = 0;
for (const l of dil ? LANGS.filter((x) => dil.includes(x)) : LANGS) for (const f of fs.readdirSync(path.join(root, l), { recursive: true })) if (String(f).endsWith('.html')) { const p = path.join(l, String(f)), s = oku(p); n += yaz(p, s, s.replace(/((?:href|src)="\/)((?:css|js)\/(?:style|explore|main|partners)\.(?:css|js))(?:\?v=\w+)?"/g, (_, a, b) => rm ? `${a}${b}"` : `${a}${b}?v=${V[b]}"`)); }
console.log(`surum: ${n} sayfa`, rm ? 'kaldirildi' : JSON.stringify(V));
