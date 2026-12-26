// Ozbekistan'i Kesfedin: yayin kilidi, site haritasi, editoryal is akisi, kaynak kontrolu
const ROOTS = { tr: '/tr/ozbekistani-kesfedin/', en: '/en/discover-uzbekistan/', ru: '/ru/otkroyte-uzbekistan/', uz: '/uz/ozbekistonni-kashf-eting/' };
const LOC = ['tr', 'en', 'uz', 'ru']; const SITE = 'https://www.alfaturkgroup.com';
const now = () => new Date().toISOString(); const day = (d = new Date()) => d.toISOString().slice(0, 10);
const J = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
const cut = (v, n) => String(v ?? '').trim().slice(0, n);
const preview = (env) => env.XP_PREVIEW === '1';
const hex = async (t) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map((x) => x.toString(16).padStart(2, '0')).join('').slice(0, 32);

export const isExplore = (p) => Object.values(ROOTS).some((r) => p === r.slice(0, -1) || p.startsWith(r)) || p.startsWith('/data/explore/') || p === '/sitemap.xml';

let memo = { at: 0, ids: null };
async function published(env) {
  if (memo.ids && Date.now() - memo.at < 60000) return memo.ids;
  const { results } = await env.DB.prepare("SELECT t.group_id AS g,t.locale AS l,t.url AS u,g.updated_at AS d FROM xp_translations t JOIN xp_groups g ON g.id=t.group_id WHERE g.status='published'").all();
  memo = { at: Date.now(), ids: results }; return results;
}
// Yayinlanmamis grup uretimde 404 doner; dort dil ayni anda acilir. Onizlemede acilir ama dizine kapalidir.
export async function serveExplore(request, env, url) {
  const p = url.pathname; let rows = []; try { rows = await published(env); } catch { /* tablo yoksa hicbir taslak acilmaz */ }
  if (p === '/sitemap.xml') {
    const res = await env.ASSETS.fetch(request); if (!rows.length || res.status !== 200 || request.method !== 'GET') return res;
    const by = {}; for (const r of rows) (by[r.g] ||= {})[r.l] = r;
    const x = Object.values(by).flatMap((g) => Object.values(g).map((r) => `<url><loc>${SITE}${r.u}</loc><lastmod>${r.d.slice(0, 10)}</lastmod>${LOC.filter((l) => g[l]).map((l) => `<xhtml:link rel="alternate" hreflang="${l}" href="${SITE}${g[l].u}"/>`).join('')}${g.tr ? `<xhtml:link rel="alternate" hreflang="x-default" href="${SITE}${g.tr.u}"/>` : ''}</url>`)).join('');
    const h = new Headers(res.headers); h.delete('ETag'); h.delete('Content-Length'); return new Response((await res.text()).replace('</urlset>', x + '</urlset>'), { status: 200, headers: h });
  }
  const live = new Set(rows.map((r) => r.u));
  if (p.startsWith('/data/explore/')) {
    const res = await env.ASSETS.fetch(request); if (preview(env) || res.status !== 200 || !/index-(tr|en|ru|uz)\.json$/.test(p)) return res;
    const d = await res.json(); d.docs = d.docs.filter((x) => !x.g || live.has(x.u)); return new Response(JSON.stringify(d), { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=300' } });
  }
  const res = await env.ASSETS.fetch(request); if (res.status !== 200) return res;
  if (live.has(p)) return res;
  if (!preview(env)) { const nf = await env.ASSETS.fetch(new Request(new URL('/404.html', url.origin))); return new Response(nf.body, { status: 404, headers: { 'Content-Type': 'text/html; charset=utf-8', 'X-Robots-Tag': 'noindex', 'Cache-Control': 'no-store' } }); }
  const r = new Response(res.body, res); r.headers.set('X-Robots-Tag', 'noindex, nofollow'); r.headers.set('X-XP-Status', 'draft'); r.headers.set('Cache-Control', 'no-store'); return r;
}

const task = (env, t) => env.DB.prepare("INSERT INTO xp_tasks(kind,dedupe,group_id,source_id,due,priority,status,role,detail,created_at) VALUES(?1,?2,?3,?4,?5,?6,?7,?8,?9,?10) ON CONFLICT(dedupe) WHERE status <> 'done' DO NOTHING")
  .bind(t.kind, t.dedupe, t.group || null, t.source || null, t.due || day(), t.priority || 2, t.status || 'open', t.role || 'editor', cut(t.detail, 500), now()).run();
const rev = async (env, g, l, actor, action, reason, snap) => { const v = await env.DB.prepare('SELECT COALESCE(MAX(version),0) AS v FROM xp_revisions WHERE group_id=?1').bind(g).first();
  return env.DB.prepare('INSERT INTO xp_revisions(group_id,locale,version,prev,actor,at,action,reason,snapshot) VALUES(?1,?2,?3,?4,?5,?6,?7,?8,?9)').bind(g, l, v.v + 1, v.v || null, actor, now(), action, cut(reason, 500), snap ? JSON.stringify(snap) : null).run(); };

// durum gecisleri: [izinli roller, kaynak durumlar]
const FLOW = { review: [['editor', 'admin'], ['draft', 'blocked', 'recheck']], draft: [['editor', 'admin'], ['review', 'approved', 'blocked', 'recheck']], approved: [['admin'], ['review']], published: [['admin'], ['approved']], blocked: [['admin', 'editor'], ['draft', 'review', 'approved', 'recheck']], recheck: [['admin'], ['published']] };
async function gaps(env, id) {
  const { results: t } = await env.DB.prepare('SELECT locale,editorial_status AS e,translation_status AS c,source_status AS s FROM xp_translations WHERE group_id=?1').bind(id).all(); const m = [];
  for (const l of LOC) { const x = t.find((y) => y.locale === l); if (!x) m.push(`${l}: çeviri yok`); else { if (x.e !== 'ok') m.push(`${l}: editoryal kontrol bekliyor`); if (x.c !== 'ok') m.push(`${l}: çeviri kontrolü bekliyor`); if (x.s !== 'ok') m.push(`${l}: kaynak kontrolü bekliyor`); } }
  const s = await env.DB.prepare("SELECT COUNT(*) AS n,SUM(CASE WHEN s.status<>'verified' THEN 1 ELSE 0 END) AS b FROM xp_group_sources x JOIN xp_sources s ON s.id=x.source_id WHERE x.group_id=?1").bind(id).first();
  if (!s.n) m.push('kaynak kaydı yok'); else if (s.b) m.push(`${s.b} kaynak doğrulanmış değil`);
  const a = await env.DB.prepare("SELECT COUNT(*) AS n FROM xp_assets WHERE group_id=?1 AND rights<>'verified'").bind(id).first(); if (a.n) m.push('görsel hakkı doğrulanmamış'); return m;
}
export async function exploreAdmin(request, env, url, role, audit) {
  const q = url.searchParams, m = request.method;
  if (m === 'GET') {
    const v = q.get('view') || 'groups';
    if (v === 'groups') return J((await env.DB.prepare("SELECT g.*,t.title,t.url,(SELECT COUNT(*) FROM xp_translations x WHERE x.group_id=g.id) AS langs,(SELECT COUNT(*) FROM xp_tasks k WHERE k.group_id=g.id AND k.status<>'done') AS tasks FROM xp_groups g LEFT JOIN xp_translations t ON t.group_id=g.id AND t.locale='tr' ORDER BY g.sort LIMIT 500").all()).results);
    if (v === 'group') { const id = cut(q.get('id'), 12); const all = (s) => env.DB.prepare(s).bind(id).all().then((r) => r.results);
      return J({ group: await env.DB.prepare('SELECT * FROM xp_groups WHERE id=?1').bind(id).first(), translations: await all('SELECT * FROM xp_translations WHERE group_id=?1'), sources: await all('SELECT s.* FROM xp_sources s JOIN xp_group_sources x ON x.source_id=s.id WHERE x.group_id=?1'), revisions: await all('SELECT id,locale,version,prev,actor,at,action,reason FROM xp_revisions WHERE group_id=?1 ORDER BY id DESC LIMIT 50'), gaps: await gaps(env, id) }); }
    if (v === 'tasks') return J((await env.DB.prepare("SELECT * FROM xp_tasks WHERE status<>'done' ORDER BY priority,due LIMIT 300").all()).results);
    if (v === 'sources') return J((await env.DB.prepare('SELECT id,url,publisher,title,period,checked_at,status,last_run,last_http FROM xp_sources ORDER BY id LIMIT 500').all()).results);
    if (v === 'misses') return J((await env.DB.prepare('SELECT * FROM xp_misses ORDER BY n DESC LIMIT 200').all()).results);
    if (v === 'export') return J((await env.DB.prepare("SELECT group_id,locale,title,description,body,revision FROM xp_translations WHERE revision>1 AND editorial_status='ok'").all()).results);
    return J({ error: 'view' }, 400);
  }
  if (m !== 'POST') return J({ error: 'method' }, 405);
  const raw = await request.text(); if (raw.length > 200000) return J({ error: 'too_large' }, 413); let b; try { b = JSON.parse(raw); } catch { return J({ error: 'bad_json' }, 400); }
  const id = cut(b.id, 12); const g = id ? await env.DB.prepare('SELECT * FROM xp_groups WHERE id=?1').bind(id).first() : null;
  if (b.action === 'status') {
    const f = Object.hasOwn(FLOW, b.to) ? FLOW[b.to] : null; if (!g || !f) return J({ error: 'Geçersiz istek' }, 400);
    if (!f[0].includes(role)) return J({ error: 'forbidden' }, 403); if (!f[1].includes(g.status)) return J({ error: `${g.status} durumundan ${b.to} durumuna geçilemez` }, 409);
    if (b.to === 'published' || b.to === 'approved') { const miss = await gaps(env, id); if (miss.length) return J({ error: 'Yayın engelli', gaps: miss }, 409); }
    await env.DB.prepare('UPDATE xp_groups SET status=?1,updated_at=?2,published_at=CASE WHEN ?1=\'published\' THEN COALESCE(published_at,?2) ELSE published_at END WHERE id=?3').bind(b.to, now(), id).run(); memo.at = 0;
    await rev(env, id, null, role, `status:${g.status}>${b.to}`, b.reason); await audit(env, role, 'explore.status', `${id} ${g.status}>${b.to}`); return J({ ok: true });
  }
  if (b.action === 'check') { // dil bazli insan kontrolu
    const col = { editorial: 'editorial_status', translation: 'translation_status', source: 'source_status' }[b.field]; if (!g || !col || !LOC.includes(b.locale) || !['ok', 'pending'].includes(b.value)) return J({ error: 'Geçersiz istek' }, 400);
    await env.DB.prepare(`UPDATE xp_translations SET ${col}=?1 WHERE group_id=?2 AND locale=?3`).bind(b.value, id, b.locale).run(); await rev(env, id, b.locale, role, `check:${b.field}=${b.value}`, b.reason); return J({ ok: true });
  }
  if (b.action === 'edit') {
    const t = g && await env.DB.prepare('SELECT * FROM xp_translations WHERE group_id=?1 AND locale=?2').bind(id, cut(b.locale, 2)).first(); if (!t) return J({ error: 'Geçersiz istek' }, 400);
    if (Number(b.revision) !== t.revision) return J({ error: 'Kayıt bu sırada değişti; sayfayı yenileyin' }, 409);
    const n = { title: cut(b.title, 200), description: cut(b.description, 320), body: cut(b.body, 60000) }; if (!n.title || !n.description || !n.body || /<\/?[a-z!]/i.test(n.title + n.description + n.body)) return J({ error: 'Alanlar boş olamaz ve HTML içeremez' }, 400);
    await rev(env, id, b.locale, role, 'edit', b.reason, { title: t.title, description: t.description, body: t.body, revision: t.revision });
    await env.DB.prepare("UPDATE xp_translations SET title=?1,description=?2,body=?3,hash=?4,revision=revision+1,editorial_status='pending',translation_status='pending',source_status='pending' WHERE group_id=?5 AND locale=?6").bind(n.title, n.description, n.body, await hex(n.body), id, b.locale).run();
    for (const l of LOC) if (l !== b.locale) { await env.DB.prepare("UPDATE xp_translations SET translation_status='pending' WHERE group_id=?1 AND locale=?2").bind(id, l).run(); await task(env, { kind: 'translation_sync', dedupe: `sync:${id}:${l}`, group: id, detail: `${b.locale} metni değişti; ${l} sürümünü eşitleyin` }); }
    if (g.status === 'approved') await env.DB.prepare("UPDATE xp_groups SET status='review',updated_at=?1 WHERE id=?2").bind(now(), id).run();
    await audit(env, role, 'explore.edit', `${id}/${b.locale}`); return J({ ok: true, revision: t.revision + 1 });
  }
  if (b.action === 'reviewed') { if (!g) return J({ error: 'Geçersiz istek' }, 400); await env.DB.prepare('UPDATE xp_groups SET checked_at=?1,updated_at=?2 WHERE id=?3').bind(day(), now(), id).run(); await env.DB.prepare("UPDATE xp_tasks SET status='done',closed_at=?1,closed_by=?2 WHERE dedupe=?3 AND status<>'done'").bind(now(), role, `due:${id}`).run(); await rev(env, id, null, role, 'reviewed', b.reason); return J({ ok: true }); }
  if (b.action === 'draft_request') { if (!g || !['draft', 'translation'].includes(b.kind)) return J({ error: 'Geçersiz istek' }, 400); const ready = typeof env.XP_DRAFT_PROVIDER?.draft === 'function'; await task(env, { kind: `ai_${b.kind}`, dedupe: `ai:${b.kind}:${id}`, group: id, status: ready ? 'open' : 'waiting_provider', detail: ready ? b.reason : 'Bağlı yapay zekâ sağlayıcısı yok; görev elle işlenmek üzere kuyrukta' }); return J({ ok: true, provider: ready }); }
  if (b.action === 'source') { if (role !== 'admin') return J({ error: 'forbidden' }, 403); if (!['verified', 'changed', 'unreachable'].includes(b.status)) return J({ error: 'Geçersiz istek' }, 400); await env.DB.prepare('UPDATE xp_sources SET status=?1,checked_at=?2 WHERE id=?3').bind(b.status, day(), cut(b.source, 40)).run(); await audit(env, role, 'explore.source', `${cut(b.source, 40)} ${b.status}`); return J({ ok: true }); }
  if (b.action === 'task_done') { await env.DB.prepare("UPDATE xp_tasks SET status='done',closed_at=?1,closed_by=?2 WHERE id=?3 AND status<>'done'").bind(now(), role, Number(b.task) || 0).run(); return J({ ok: true }); }
  if (b.action === 'run_checks') { if (role !== 'admin') return J({ error: 'forbidden' }, 403); return J(await exploreCron(env, b.sources === true)); }
  return J({ error: 'action' }, 400);
}

// Sonucsuz aramalar: IP/oturum tutulmaz, kisisel veri olabilecek terimler atilir, yalniz sayac artar
export async function exploreMiss(request, env) {
  const raw = await request.text(); if (raw.length > 2000) return J({ error: 'too_large' }, 413); let b; try { b = JSON.parse(raw); } catch { return J({ error: 'bad_json' }, 400); }
  const q = cut(b.q, 80).toLowerCase().replace(/\s+/g, ' '); if (!LOC.includes(b.lang) || q.length < 3 || /[@<>]|https?:|\d{5,}/.test(q)) return J({ ok: true, stored: false });
  await env.DB.prepare('INSERT INTO xp_misses(lang,term,n,last_day) VALUES(?1,?2,1,?3) ON CONFLICT(lang,term) DO UPDATE SET n=n+1,last_day=?3').bind(b.lang, q, day()).run();
  const r = await env.DB.prepare('SELECT n FROM xp_misses WHERE lang=?1 AND term=?2').bind(b.lang, q).first(); if (r.n >= 3) await task(env, { kind: 'search_gap', dedupe: `miss:${b.lang}:${q}`, priority: 3, detail: `Sonuçsuz arama (${b.lang}): ${q}` });
  return J({ ok: true, stored: true });
}

// SSRF: yalniz kayitli https adresleri, herkese acik alan adi, varsayilan port, en fazla 3 yonlendirme
export function safeUrl(u) { let x; try { x = new URL(u); } catch { return null; } const h = x.hostname.toLowerCase(); if (x.protocol !== 'https:' || x.port || x.username || x.password || /^[\d.]+$/.test(h) || h.startsWith('[') || !h.includes('.') || /(^|\.)(localhost|local|internal|lan|home|arpa|test|invalid|example)$/.test(h)) return null; return x; }
async function robotsOk(x, cache, f) { let t = cache.get(x.host); if (t === undefined) { try { const r = await f(`https://${x.host}/robots.txt`, { signal: AbortSignal.timeout(5000), redirect: 'manual' }); t = r.status === 200 ? (await r.text()).slice(0, 50000) : ''; } catch { t = ''; } cache.set(x.host, t); }
  let on = false; for (const l of t.split('\n')) { const a = l.match(/^\s*user-agent:\s*(.+?)\s*$/i); if (a) { on = a[1] === '*'; continue; } const dd = on && l.match(/^\s*disallow:\s*(\/\S*)/i); if (dd && (x.pathname + x.search).startsWith(dd[1].replace(/\*.*$/, ''))) return false; } return true; }
export async function probe(url, f = fetch, cache = new Map()) {
  let x = safeUrl(url); if (!x) return { state: 'refused' }; if (!await robotsOk(x, cache, f)) return { state: 'robots' };
  try { for (let i = 0; i < 4; i++) { const r = await f(x.href, { redirect: 'manual', signal: AbortSignal.timeout(8000), headers: { Accept: 'text/html,application/pdf,*/*' } });
    if (r.status >= 300 && r.status < 400) { x = safeUrl(new URL(r.headers.get('location') || '', x).href); if (!x) return { state: 'refused' }; continue; }
    if (r.status !== 200) return { state: 'http', http: r.status }; const t = (await r.text()).slice(0, 300000).replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<[^>]+>/g, ' ').replace(/\s+/g, ' '); return { state: 'ok', http: 200, hash: await hex(t) }; } return { state: 'redirects' }; } catch { return { state: 'timeout' }; }
}
export async function exploreCron(env, external = env.XP_SOURCE_CHECK === 'on', f = fetch) {
  const out = { due: 0, checked: 0, changed: 0, failed: 0 };
  const { results: d } = await env.DB.prepare("SELECT id,review_days,checked_at FROM xp_groups WHERE date(checked_at,'+'||review_days||' days')<=date('now')").all();
  for (const g of d) { await task(env, { kind: 'periodic_review', dedupe: `due:${g.id}`, group: g.id, priority: g.review_days <= 30 ? 1 : 2, detail: `Son kontrol ${g.checked_at}, periyot ${g.review_days} gün` }); out.due++; }
  if (!external) return out; const cache = new Map();
  const { results: s } = await env.DB.prepare("SELECT * FROM xp_sources ORDER BY COALESCE(last_run,'') LIMIT 15").all();
  for (const x of s) { const r = await probe(x.url, f, cache); out.checked++; const g = await env.DB.prepare('SELECT group_id FROM xp_group_sources WHERE source_id=?1 LIMIT 1').bind(x.id).first();
    if (r.state === 'ok') { const ch = x.body_hash && x.body_hash !== r.hash; await env.DB.prepare('UPDATE xp_sources SET last_run=?1,last_http=200,body_hash=?2 WHERE id=?3').bind(now(), r.hash, x.id).run(); if (ch) { out.changed++; await task(env, { kind: 'source_changed', dedupe: `chg:${x.id}`, source: x.id, group: g?.group_id, priority: 1, detail: `Kaynak metni değişti: ${x.url}` }); } }
    else { out.failed++; await env.DB.prepare('UPDATE xp_sources SET last_run=?1,last_http=?2 WHERE id=?3').bind(now(), r.http || 0, x.id).run(); if (r.state !== 'robots') await task(env, { kind: 'source_unreachable', dedupe: `dead:${x.id}`, source: x.id, group: g?.group_id, priority: 1, detail: `Kaynağa erişilemedi (${r.state}${r.http ? ' ' + r.http : ''}): ${x.url}` }); } }
  return out;
}
