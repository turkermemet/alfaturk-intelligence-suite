import { load, render, plain } from '../lib.mjs';
const D = load(new URL('../../../content/explore', import.meta.url).pathname); const only = process.argv[2] || ''; const out = [...D.err]; const min = { hub: 180, category: 130, article: 210 };
const known = (r) => /^k(0[1-9]|1[0-2])(-0[1-8])?$/.test(r) || r === 'hub'; let n = 0; const rows = []; const slugs = {}, titles = {}, paras = {};
for (const g of D.groups) { const sets = {}, hs = {};
  for (const l of ['tr', 'en', 'ru', 'uz']) { const x = g.t[l]; if (!x) { out.push(`${g.id}: ${l} yok`); continue; } n++; const bad = [], c = [];
    render(x.body, l, D, c, bad); const lead = [...x.L.matchAll(/\[\^([\w-]+)\]/g)].map((m) => m[1]); sets[l] = [...new Set([...c, ...lead])].sort().join(); hs[l] = x.body.filter((b) => b.startsWith('## ')).length;
    for (const b of bad) { const m = b.match(/hedefi yok: (\S+)/); if (!(m && known(m[1]))) out.push(`${g.id}/${l}: ${b}`); }
    const txt = x.L + ' ' + x.body.map((b) => b.replace(/\[\^[\w-]+\]/g, '').replace(/\]\([^)]+\)/g, ']')).join(' '); const w = (txt.match(/[\p{L}\p{N}]+(?:[’‘'.,-][\p{L}\p{N}]+)*/gu) || []).length; if (!only || g.id.startsWith(only)) rows.push([g.id, l, w]);
    if (w < (g.type === 'article' && l !== 'en' ? 165 : min[g.type])) out.push(`${g.id}/${l}: ${w} kelime`); if (x.T.length > 68) out.push(`${g.id}/${l}: T ${x.T.length}`); if (x.D.length < 70 || x.D.length > 170) out.push(`${g.id}/${l}: D ${x.D.length}`);
    if (!x.T || !x.H || !x.L) out.push(`${g.id}/${l}: eksik alan`); if (g.type === 'article' && !x.slug) out.push(`${g.id}/${l}: slug yok`);
    for (const [k, v, m] of [['slug', x.slug && `${l}/${g.cat?.id}/${x.slug}`, slugs], ['T', `${l}/${x.T}`, titles], ['H', `${l}/${x.H}`, titles]]) if (v) { if (m[v] && m[v] !== g.id) out.push(`${g.id}/${l}: ${k} tekrar ${m[v]}`); m[v] = g.id; }
    const all = [x.T, x.H, x.D, x.L, x.S, ...x.body].join('\n'); if (/['"]/.test(all.replace(/\d'/g, ''))) out.push(`${g.id}/${l}: duz kesme/tirnak: ${all.match(/.{12}['"].{8}/)?.[0]}`);
    if (l !== 'ru' && /[а-яё]/i.test(all.replace(/ў|ғ/gi, ''))) out.push(`${g.id}/${l}: kiril: ${all.match(/.{0,15}[а-яё]+.{0,15}/i)[0]}`); if (l === 'en' && /[ığşİ]/.test(all)) out.push(`${g.id}/en: turkce harf: ${all.match(/.{0,15}[ığşİ].{0,15}/)[0]}`); if (l === 'uz' && /[ığşıçöü]/i.test(all.replace(/YÖK/g, ''))) out.push(`${g.id}/uz: ${all.match(/.{0,15}[ğşçöüı].{0,15}/i)?.[0]}`);
    if (/danışman|consult|консульт|maslahatchi|≈|yönetici özeti/i.test(all)) out.push(`${g.id}/${l}: yasak kelime: ${all.match(/.{0,20}(danışman|consult|консульт|maslahatchi|≈).{0,10}/i)?.[0]}`);
    for (const b of x.body) if (b.length > 90 && !b.startsWith('|')) { if (paras[b]) out.push(`${g.id}/${l}: paragraf tekrar ${paras[b]}`); paras[b] = g.id; } }
  if (new Set(Object.values(sets)).size > 1) out.push(`${g.id}: kaynak kumesi farkli ${JSON.stringify(sets)}`); if (new Set(Object.values(hs)).size > 1) out.push(`${g.id}: baslik sayisi ${JSON.stringify(hs)}`);
  if (g.type === 'article' && !g.rel.length) out.push(`${g.id}: rel yok`); for (const r of g.rel) if (!known(r)) out.push(`${g.id}: rel ${r}`); if (/^k0[234]/.test(g.id) && g.svc.length) out.push(`${g.id}: svc olamaz`); if (g.img && !D.A[g.img]) out.push(`${g.id}: gorsel yok ${g.img}`); if (!g.checked) out.push(`${g.id}: checked yok`); }
const used = new Set(D.groups.flatMap((g) => JSON.stringify(g.t).match(/\[\^[\w-]+\]/g) || []).map((x) => x.slice(2, -1)));
console.log(`grup ${D.groups.length}, sayfa ${n}, kaynak ${Object.keys(D.S).length} (kullanilmayan: ${Object.keys(D.S).filter((k) => !used.has(k)).join(' ')})`);
const by = {}; for (const [i, l, w] of rows) (by[i] ||= []).push(l + w); console.log(Object.entries(by).map(([i, v]) => i + ' ' + v.join(' ')).join('\n')); console.log(out.length ? out.slice(0, 60).join('\n') : 'HATA 0');
