// Mevcut dosyalara kucuk, geri alinabilir eklemeler. node integrate.mjs <site koku> [--remove]. Her ekleme tam bir kez bulunmali; yoksa hicbir dosya yazilmaz.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)); const root = process.argv[2]; const rm = process.argv.includes('--remove'); const rd = (f) => fs.readFileSync(path.join(here, f), 'utf8');
const E = [
  ['worker/index.js', '\nconst REPORTS = new Set([', "\nimport { isExplore, serveExplore, exploreAdmin, exploreMiss, exploreCron } from './explore.js';\nconst REPORTS = new Set(["],
  ['worker/index.js', "        if (p === '/api/report-access' && request.method === 'POST')", "        if (p === '/api/explore-miss' && request.method === 'POST') { await limited(env, request, 'explore', 20); return await exploreMiss(request, env); }\n        if (p === '/api/report-access' && request.method === 'POST')"],
  ['worker/index.js', "\n    return env.ASSETS.fetch(request);\n  }\n};", "\n    if (isExplore(p)) return serveExplore(request, env, url);\n    return env.ASSETS.fetch(request);\n  }\n};"],
  ['worker/index.js', "  if (sub === 'content') {", "  if (sub === 'explore') return exploreAdmin(request, env, url, role, audit);\n\n  if (sub === 'content') {"],
  ['worker/index.js', '    ctx.waitUntil(purgeExpired(env));', "    ctx.waitUntil(purgeExpired(env));\n    ctx.waitUntil(exploreCron(env).catch((e) => console.error('explore', e)));"],
  ['js/admin.js', "partners: 'Partnerler', media:", "partners: 'Partnerler', explore: 'Özbekistan’ı Keşfedin', media:"],
  ['js/admin.js', "  if (k === 'media') return media();", "  if (k === 'explore') return window.exploreView({ M, el, api, role });\n  if (k === 'media') return media();"],
  ['admin/index.html', '<script src="/js/admin.js"></script>', '<script src="/js/admin-explore.js"></script><script src="/js/admin.js"></script>'],
  ['js/consent.js', 'if (loaded || !GA_ID) return; loaded = true;', 'if (loaded || !GA_ID || /^(127\\.0\\.0\\.1|localhost)$/.test(location.hostname)) return; loaded = true; // yerel onizleme canli olcume kayit gondermez'],
  ['wrangler.jsonc', '"run_worker_first": ["/api/*",', '"run_worker_first": ["/api/*", "/tr/ozbekistani-kesfedin/*", "/en/discover-uzbekistan/*", "/ru/otkroyte-uzbekistan/*", "/uz/ozbekistonni-kashf-eting/*", "/data/explore/*", "/sitemap.xml",'],
];
const F = {}; const bad = []; const get = (f) => (F[f] ??= fs.readFileSync(path.join(root, f), 'utf8').replace(/\r\n/g, '\n'));
const crlf = {}; for (const [f, a, b] of E) { crlf[f] ??= fs.readFileSync(path.join(root, f), 'utf8').includes('\r\n'); const s = get(f), [x, y] = rm ? [b, a] : [a, b]; if (!rm && s.includes(b)) continue; if (s.split(x).length !== 2) { if (rm && !s.includes(b)) continue; bad.push(`${f}: ${x.slice(0, 50).trim()} (${s.split(x).length - 1} eslesme)`); continue; } F[f] = s.replace(x, () => y); }
for (const [f, add] of [['css/style.css', rd('nav-style.css')], ['css/home-v3-nav.css', rd('home-nav-style.css')], ['.assetsignore', '\ntools\ncontent\n']]) { const s = get(f); crlf[f] = fs.readFileSync(path.join(root, f), 'utf8').includes('\r\n'); F[f] = rm ? s.replace(add, () => '') : s.includes(add) ? s : s + add; }
if (bad.length) { console.error('YAZILMADI:\n' + bad.join('\n')); process.exit(1); }
for (const [f, s] of Object.entries(F)) fs.writeFileSync(path.join(root, f), crlf[f] ? s.replace(/\n/g, '\r\n') : s); console.log((rm ? 'geri alindi: ' : 'eklendi: ') + Object.keys(F).join(', '));
