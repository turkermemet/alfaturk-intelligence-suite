// Arama dizini: node tools/explore/index.mjs [site koku] [cikti koku]. Kesfedin + mevcut Bilgi Bankasi + hizmet sayfalari. Icerik degisince yeniden calistirilir.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { LANGS } from './routes.mjs'; import { load, plain, kompakt } from './lib.mjs';
const here = path.dirname(fileURLToPath(import.meta.url)); const root = path.resolve(process.argv[2] || path.join(here, '../..')); const out = path.resolve(process.argv[3] || root); const dir = path.join(here, '../../content/explore'); const D = load(dir);
const SYN = {}; for (const l of LANGS) SYN[l] = []; for (const ln of fs.readFileSync(path.join(dir, 'synonyms.tsv'), 'utf8').split('\n')) { if (!ln.trim() || ln.startsWith('#')) continue; const [l, g] = ln.split('\t'); SYN[l].push(g.split(',').map((x) => x.trim())); }
const clean = (s) => s.replace(/\[\^[^\]]+\]/g, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/[*|#>]/g, ' ').replace(/\s+/g, ' ').trim();
const walk = (d) => fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : e.name === 'index.html' ? [path.join(d, e.name)] : []) : [];
fs.mkdirSync(path.join(out, 'data/explore'), { recursive: true });
for (const l of LANGS) {
  const docs = D.groups.filter((g) => g.t[l]).map((g) => { const t = g.t[l], K = kompakt(g, l); return { g: g.id, u: t.url, t: t.H, d: t.D, c: g.cat?.id || '', k: 'explore', b: clean((K ? [t.T, t.S, K.giris || '', ...K.body] : [t.T, t.S, t.L, ...t.body]).join(' ')) }; });
  for (const [sec, k] of [['guides', 'kb'], ['missions', 'kb'], ['sectors', 'kb'], ['markets', 'kb'], ['reports', 'kb'], ['services', 'service']]) for (const f of walk(path.join(root, l, sec))) {
    const h = fs.readFileSync(f, 'utf8'); if (/<meta name="robots" content="[^"]*noindex/.test(h)) continue; const t = h.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1], d = h.match(/<meta name="description" content="([^"]*)"/)?.[1]; const m = h.match(/<main[\s\S]*?<\/main>/)?.[0]; if (!t || !d || !m) { console.warn('atlandi:', f); continue; }
    docs.push({ g: '', u: '/' + path.relative(root, path.dirname(f)).split(path.sep).join('/') + '/', t: plain(t), d: plain(d), c: '', k, b: plain(m.replace(/<(script|style)[\s\S]*?<\/\1>/g, ' ')).slice(0, 6000) }); }
  const ef = path.join(out, `data/explore/index-${l}.json`); const eski = new Map(fs.existsSync(ef) ? JSON.parse(fs.readFileSync(ef, 'utf8')).docs.map((x) => [x.u, x.e]) : []); for (const x of docs) if (eski.get(x.u)) x.e = eski.get(x.u); // vectors.py'nin ekledigi anlam vektoru korunur
  fs.writeFileSync(path.join(out, `data/explore/index-${l}.json`), JSON.stringify({ lang: l, docs, syn: SYN[l] })); console.log(l, docs.length, 'belge', Math.round(fs.statSync(path.join(out, `data/explore/index-${l}.json`)).size / 1024), 'KB');
}
