// 436 sayfayi mevcut site sablonundan uretir. node tools/explore/build.mjs [site koku] [cikti koku]
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { LANGS, SITE, CATS, MENU, hubUrl, catUrl } from './routes.mjs'; import { patch } from './patch-nav.mjs';
import { load, render, UI, esc, fmt, target, plain } from './lib.mjs';
const here = path.dirname(fileURLToPath(import.meta.url)); const root = path.resolve(process.argv[2] || path.join(here, '../..')); const out = path.resolve(process.argv[3] || root);
const D = load(path.join(here, '../../content/explore')); const bad = [...D.err]; const N = '’';
const svcName = {}; const shell = {};
for (const l of LANGS) {
  const s = patch(fs.readFileSync(path.join(root, l, 'services/index.html'), 'utf8'), l);
  const body = s.slice(s.indexOf('</head>')); const icons = s.match(/<link rel="icon"[\s\S]*?<link rel="stylesheet" href="\/css\/style\.css">/)[0];
  const head = body.slice(body.indexOf('<body'), body.indexOf('<main')).replace(/<body[^>]*>/, `<body class="l3" data-lang="${l}">`).replace(/ aria-current="page"/g, '');
  shell[l] = { icons, head, foot: body.slice(body.indexOf('</main>') + 7) };
  for (const f of fs.readdirSync(path.join(root, l, 'services'))) { const p = path.join(root, l, 'services', f, 'index.html'); if (fs.existsSync(p)) svcName[`${l}:${f}`] = plain(fs.readFileSync(p, 'utf8').match(/<h1[^>]*>([\s\S]*?)<\/h1>/)[1]); }
}
const card = (g, l, meta) => `<a class="card news-card" href="${g.t[l].url}"><span class="news-meta">${esc(meta)}</span><h3>${esc(g.t[l].S)}</h3><p>${esc(g.t[l].D)}</p><span class="more">${UI[l].more}</span></a>`;
const searchBox = (l, cat) => { const u = UI[l]; return `<form class="xp-ara" role="search" data-xp-search data-cat="${cat}" data-tur="${u.type}" data-kat="${u.cat}" data-any="${u.any}" action="${hubUrl(l)}" method="get"><label for="xp-q">${u.search}</label><div class="xp-satir"><input id="xp-q" name="q" type="search" maxlength="120" autocomplete="off" placeholder="${u.ph}" aria-describedby="xp-durum"><button class="btn btn-gold" type="submit">${u.go}</button></div><p id="xp-durum" class="muted" role="status" aria-live="polite"></p><div id="xp-sonuc"></div></form>`; };
const img = (g, l) => { const a = D.A[g.img]; if (!a) { if (g.img) bad.push(`${g.id}: gorsel kaydi yok ${g.img}`); return ''; } const b = `/assets/explore/${g.img}`;
  return `<figure><img src="${b}-960.webp" srcset="${b}-480.webp 480w, ${b}-960.webp 960w" sizes="(max-width:820px) calc(100vw - 2rem), 780px" width="960" height="${a.h}" alt="${esc(a.alt[l])}" fetchpriority="high"><figcaption class="note">${esc(a.alt[l])}. ${UI[l].photo}: ${esc(a.author)}, <a rel="noopener" target="_blank" href="${esc(a.license_url)}">${esc(a.license)}</a>, <a rel="noopener" target="_blank" href="${esc(a.page)}">Wikimedia Commons</a></figcaption></figure>`; };
let n = 0; const manifest = [];
for (const g of D.groups) for (const l of LANGS) {
  const t = g.t[l]; if (!t) { bad.push(`${g.id}: ${l} yok`); continue; } const u = UI[l]; const cites = []; const e = [];
  const lead = render([t.L], l, D, cites, e).replace(/^<p>|<\/p>$/g, ''), html = render(t.body, l, D, cites, e); e.forEach((x) => bad.push(`${g.id}/${l}: ${x}`));
  const crumbs = [[u.home, `/${l}/`], [MENU[l], hubUrl(l)]]; if (g.cat) crumbs.push([g.cat[l][1], catUrl(l, g.cat)]); if (g.type === 'article') crumbs.push([t.S, t.url]);
  const kids = g.type === 'category' ? D.groups.filter((x) => x.type === 'article' && x.cat === g.cat && x.t[l]) : g.type === 'hub' ? D.groups.filter((x) => x.type === 'category' && x.t[l]) : g.rel.map((r) => D.byId[r]).filter((x) => x?.t[l]);
  if (g.type === 'article' && kids.length !== g.rel.length) bad.push(`${g.id}: ilgili konu eksik`);
  const src = `<h2>${u.src}</h2><ol>${cites.map((id, i) => { const s = D.S[id]; return `<li id="kaynak-${i + 1}">${esc(s.pub)}: <a rel="noopener" target="_blank" href="${esc(s.url)}" hreflang="${s.lang}">${esc(s.title)}</a>${s.period && s.period !== '-' ? ` (${esc(s.period)})` : ''}, ${u.acc}: ${fmt(s.checked, l)}</li>`; }).join('')}</ol>`;
  const svc = g.svc.map((s) => { const nm = svcName[`${l}:${s}`]; if (!nm) bad.push(`${g.id}: hizmet yok ${s}/${l}`); return `<a class="btn btn-line" data-xp-cta="${g.id}" href="/${l}/services/${s}/">${esc(nm || s)}</a>`; }).join(' ');
  const checked = g.checked; if (!checked) bad.push(`${g.id}: kontrol tarihi yok`);
  const note = `<p class="note">${u.chk}: <time datetime="${checked}">${fmt(checked || '2026-12-26', l)}</time> · ${u.per}: ${g.days} ${u.day} · ${u.ed}. ${u.dis}</p>`;
  const grid = kids.length ? `<h2>${g.type === 'article' ? u.rel : g.type === 'category' ? u.all : u.cats}</h2><div class="grid3 news-grid">${kids.map((x) => card(x, l, x.type === 'category' ? MENU[l] : x.cat[l][1])).join('')}</div>` : '';
  const back = g.type === 'article' ? [catUrl(l, g.cat), g.cat[l][1]] : g.type === 'category' ? [hubUrl(l), MENU[l]] : null;
  const art = `<article class="article">${img(g, l)}\n${html}\n${svc ? `<p>${svc}</p>\n` : ''}${src}${note}</article>`;
  const main = `<main id="main" data-group="${g.id}"><section class="phero"><div class="wrap"><nav class="crumbs" aria-label="Breadcrumb">${crumbs.map(([a, b], i) => i === crumbs.length - 1 ? `<span aria-current="page">${esc(a)}</span>` : `<a href="${b}">${esc(a)}</a><i>/</i>`).join('')}</nav><h1${t.H.length > 44 ? ' class="long-title"' : ''}>${esc(t.H)}</h1><p class="lead">${lead}</p></div></section><section class="sec-body"><div class="wrap">${g.type === 'article' ? art + grid : searchBox(l, g.type === 'hub' ? '' : g.id) + grid + art}${back ? `<p class="article-back"><a class="btn btn-line" href="${back[0]}">${u.back}${esc(back[1])}</a></p>` : ''}</div></section></main>`;
  const url = SITE + t.url; const og = D.A[g.img] ? `${SITE}/assets/explore/${g.img}-960.webp` : `${SITE}/assets/og-card.png`; const title = `${t.T} | AlfaTürk Group`;
  const org = { '@type': 'Organization', name: 'AlfaTürk Group', url: SITE + '/' };
  const ld = [{ '@context': 'https://schema.org', '@type': g.type === 'article' ? 'Article' : 'CollectionPage', ...(g.type === 'article' ? { headline: t.H, author: org, mainEntityOfPage: url, image: [og] } : { name: t.H, url, hasPart: kids.map((x) => ({ '@type': 'WebPage', name: x.t[l].H, url: SITE + x.t[l].url })) }), description: t.D, inLanguage: l, dateModified: checked, publisher: { ...org, logo: { '@type': 'ImageObject', url: SITE + '/assets/logo-simge.png' } }, citation: cites.map((i) => D.S[i].url), about: { '@type': 'Country', name: 'Uzbekistan', identifier: 'UZ' } },
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: crumbs.map(([a, b], i) => ({ '@type': 'ListItem', position: i + 1, name: a, item: SITE + b })) }];
  const alt = LANGS.filter((x) => g.t[x]).map((x) => `<link rel="alternate" hreflang="${x}" href="${SITE}${g.t[x].url}">`).join('') + (g.t.tr ? `<link rel="alternate" hreflang="x-default" href="${SITE}${g.t.tr.url}">` : '');
  const T = esc(title), DD = esc(t.D);
  const meta = `<title>${T}</title><meta name="description" content="${DD}">\n<meta name="theme-color" content="#0B2A3D">\n<link rel="canonical" href="${url}">${alt}\n<meta property="og:title" content="${T}"><meta property="og:description" content="${DD}"><meta property="og:type" content="${g.type === 'article' ? 'article' : 'website'}"><meta property="og:site_name" content="AlfaTürk Group"><meta property="og:url" content="${url}"><meta property="og:image" content="${og}"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${T}"><meta name="twitter:description" content="${DD}"><meta name="twitter:image" content="${og}">`;
  let head = shell[l].head; for (const x of LANGS) if (x !== l && g.t[x]) head = head.replace(new RegExp(`(<a href=")[^"]*("[^>]*data-lang="${x}")`), `$1${g.t[x].url}$2`);
  head = head.replace(`<li class="has-sub sub-explore"><a href="${hubUrl(l)}"`, `<li class="has-sub sub-explore"><a href="${hubUrl(l)}" aria-current="page"`); if (g.cat) head = head.replace(`<li><a href="${catUrl(l, g.cat)}"`, `<li><a href="${catUrl(l, g.cat)}" aria-current="page"`);
  const doc = `<!doctype html><html lang="${l}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">\n${meta}\n${shell[l].icons}<link rel="stylesheet" href="/css/explore.css">${ld.map((x) => `<script type="application/ld+json">${JSON.stringify(x).replace(/</g, '\\u003c')}</script>`).join('')}</head>${head}${main}${shell[l].foot.replace('</body>', '<script type="module" src="/js/explore.js"></script></body>')}`;
  const f = path.join(out, t.url, 'index.html'); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, doc); n++;
  manifest.push({ id: g.id, type: g.type, cat: g.cat?.id || '', lang: l, url: t.url, title: t.H, short: t.S, desc: t.D, days: g.days, checked, sources: cites, text: plain(html) });
}
fs.mkdirSync(path.join(out, 'data'), { recursive: true }); fs.writeFileSync(path.join(here, 'manifest.json'), JSON.stringify(manifest));
console.log(`sayfa: ${n}, grup: ${D.groups.length}, hata: ${bad.length}`); bad.slice(0, 40).forEach((x) => console.log(' -', x)); if (bad.length) process.exitCode = 1;
