// Icerik ayristirici + kaynak kayitlari + gorunum etiketleri
import fs from 'node:fs'; import path from 'node:path';
import { LANGS, CATS, DAYS, hubUrl, catUrl } from './routes.mjs';
export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const UI = {
  tr: { src: 'Kaynaklar', rel: 'İlgili konular', all: 'Bu kategorideki konular', cats: 'Kategoriler', more: 'Devamını oku →', back: '← ', ed: 'Editoryal sorumluluk: AlfaTürk Group', chk: 'Son içerik kontrolü', per: 'Kontrol periyodu', day: 'gün', dis: 'Bu sayfa genel bilgilendirme amaçlıdır; güncel durum ilgili resmî kurumdan teyit edilmelidir.', acc: 'erişim', photo: 'Fotoğraf', search: 'Özbekistan hakkında arayın', ph: 'Konu, şehir veya soru yazın…', go: 'Ara', type: 'Tür', cat: 'Kategori', any: 'Tümü', home: 'AlfaTürk' },
  en: { src: 'Sources', rel: 'Related topics', all: 'Topics in this category', cats: 'Categories', more: 'Read more →', back: '← ', ed: 'Editorial responsibility: AlfaTürk Group', chk: 'Content last checked', per: 'Review cycle', day: 'days', dis: 'This page is general information; confirm the current position with the relevant official body.', acc: 'accessed', photo: 'Photo', search: 'Search about Uzbekistan', ph: 'Type a topic, city or question…', go: 'Search', type: 'Type', cat: 'Category', any: 'All', home: 'AlfaTürk' },
  ru: { src: 'Источники', rel: 'Связанные темы', all: 'Темы этой категории', cats: 'Категории', more: 'Читать далее →', back: '← ', ed: 'Редакционная ответственность: AlfaTürk Group', chk: 'Последняя проверка содержания', per: 'Период проверки', day: 'дн.', dis: 'Страница носит общий информационный характер; актуальные условия уточняйте в уполномоченном органе.', acc: 'дата обращения', photo: 'Фото', search: 'Поиск по Узбекистану', ph: 'Введите тему, город или вопрос…', go: 'Найти', type: 'Тип', cat: 'Категория', any: 'Все', home: 'AlfaTürk' },
  uz: { src: 'Manbalar', rel: 'Aloqador mavzular', all: 'Ushbu bo‘limdagi mavzular', cats: 'Bo‘limlar', more: 'Batafsil →', back: '← ', ed: 'Tahririyat mas’uliyati: AlfaTürk Group', chk: 'Kontent oxirgi marta tekshirilgan', per: 'Tekshirish davri', day: 'kun', dis: 'Sahifa umumiy ma’lumot uchun; amaldagi holatni vakolatli davlat organidan aniqlashtiring.', acc: 'murojaat sanasi', photo: 'Surat', search: 'O‘zbekiston haqida qidiring', ph: 'Mavzu, shahar yoki savol yozing…', go: 'Qidirish', type: 'Turi', cat: 'Bo‘lim', any: 'Barchasi', home: 'AlfaTürk' },
};
const MON = { tr: 'Ocak Şubat Mart Nisan Mayıs Haziran Temmuz Ağustos Eylül Ekim Kasım Aralık', en: 'January February March April May June July August September October November December', ru: 'января февраля марта апреля мая июня июля августа сентября октября ноября декабря', uz: 'yanvar fevral mart aprel may iyun iyul avgust sentabr oktabr noyabr dekabr' };
export const fmt = (iso, l) => { const [y, m, d] = iso.split('-').map(Number); const n = MON[l].split(' ')[m - 1]; return l === 'uz' ? `${y}-yil ${d}-${n}` : l === 'ru' ? `${d} ${n} ${y} г.` : `${d} ${n} ${y}`; };
// Bilgi Bankasi hedefleri: yalniz o dilde gercekten var olan sayfa; yoksa en yakin mevcut sayfa
const G = '/tr/guides/';
export const KB = {
  fairs: { tr: G + 'ozbekistan-fuarlari/', uz: '/uz/guides/ozbekiston-korgazmalari/', en: '/en/missions/', ru: '/ru/missions/' },
  company: { tr: G + 'ozbekistanda-sirket-kurma-ve-yatirim-rehberi-2026/', x: 'services/local/' }, export: { tr: G + 'ozbekistana-ihracat-rehberi/', x: 'services/trade/' },
  dist: { tr: G + 'ozbekistanda-distributor-nasil-bulunur/', x: 'services/dist/' }, tenders: { tr: G + 'ozbekistan-kamu-ihalelerine-katilim/', x: 'services/tenders/' },
  build: { tr: G + 'ozbekistan-insaat-sektoru-ve-yeni-taskent-rehberi/', x: 'sectors/construction/' }, news: { x: 'news/' }, reports: { x: 'reports/' }, faq: { x: '#sss' }, sectors: { x: 'sectors/' }, market: { x: '#home-markets' }, contact: { x: 'contact/' },
};
export function load(dir) {
  const S = {}; const err = [];
  for (const ln of fs.readFileSync(path.join(dir, 'sources.tsv'), 'utf8').split('\n')) {
    if (!ln.trim() || ln.startsWith('#')) continue; const [id, url, pub, title, lang, period, checked, status, claim] = ln.split('\t');
    if (S[id]) err.push(`kaynak kimligi tekrar: ${id}`); if (!/^https?:\/\//.test(url || '') || !checked || !status) err.push(`kaynak eksik alan: ${id}`); S[id] = { id, url, pub, title, lang, period, checked, status, claim };
  }
  const A = fs.existsSync(path.join(dir, 'assets.json')) ? JSON.parse(fs.readFileSync(path.join(dir, 'assets.json'), 'utf8')) : {};
  const groups = [];
  // terms.tsv: anahtar, tr, en, ru, uz. Metinde {anahtar}; {n:1234.5} dile gore sayi; {{ad}} ortak tablo (@t ad)
  const TM = {}; const tf = path.join(dir, 'terms.tsv');
  if (fs.existsSync(tf)) for (const ln of fs.readFileSync(tf, 'utf8').split('\n')) { if (!ln.trim() || ln.startsWith('#')) continue; const [k, ...v] = ln.split('\t'); if (v.length !== 4 || TM[k]) err.push(`terim hatali: ${k}`); TM[k] = Object.fromEntries(LANGS.map((l, i) => [l, v[['tr', 'en', 'ru', 'uz'].indexOf(l)]])); }
  const num = (v, l) => { const [i, d] = v.split('.'); const neg = i.startsWith('-'); const g = i.replace('-', '').replace(/\B(?=(\d{3})+$)/g, l === 'en' ? ',' : l === 'tr' ? '.' : '\u00a0'); return (neg ? '\u2212' : '') + g + (d ? (l === 'en' ? '.' : ',') + d : ''); };
  const sub = (s, l, id) => s.replace(/\{n:(-?[\d.]+)\}/g, (_, v) => num(v, l)).replace(/\{([a-z][a-z0-9_-]*)\}/g, (_, k) => { if (!TM[k]) { err.push(`${id}/${l}: terim yok: ${k}`); return ''; } return TM[k][l]; });
  for (const f of fs.readdirSync(dir).filter((x) => /^k\d\d.*\.txt$/.test(x) || x === 'hub.txt').sort()) {
    let g = null, t = null;
    for (const raw of fs.readFileSync(path.join(dir, f), 'utf8').split('\n')) {
      const ln = raw.replace(/\s+$/, ''); let m;
      if ((m = ln.match(/^#(hub|k\d\d(?:-\d\d)?)$/))) { g = { id: m[1], file: f, svc: [], kb: [], rel: [], img: '', checked: '', t: {} }; groups.push(g); t = null; continue; }
      if (g && (m = ln.match(/^@t ([a-z0-9]+)$/))) { t = { tab: true, body: ((g.tab ||= {})[m[1]] = []) }; continue; }
      if ((m = ln.match(/^@(tr|en|ru|uz)(?: ([a-z0-9-]+))?$/))) { t = g.t[m[1]] = { slug: m[2] || '', T: '', H: '', D: '', L: '', S: '', body: [] }; continue; }
      if (g && !t && (m = ln.match(/^(svc|kb|rel): (.*)$/))) { g[m[1]] = m[2].split(',').map((x) => x.trim()).filter(Boolean); continue; }
      if (g && !t && (m = ln.match(/^(img|checked): (.*)$/))) { g[m[1]] = m[2].trim(); continue; }
      if (t && !t.tab && (m = ln.match(/^([THDLS]): (.*)$/))) { t[m[1]] = m[2]; continue; }
      if (t) t.body.push(ln); else if (ln.trim()) err.push(`${f}: baglamsiz satir: ${ln.slice(0, 60)}`);
    }
  }
  for (const g of groups) for (const l of LANGS) { const x = g.t[l]; if (!x) continue;
    for (const k of ['T', 'H', 'D', 'L', 'S']) x[k] = sub(x[k], l, g.id);
    x.body = x.body.flatMap((ln) => { const m = ln.match(/^\{\{([a-z0-9]+)\}\}$/); if (!m) return [ln]; const tb = g.tab?.[m[1]]; if (!tb) { err.push(`${g.id}: tablo yok: ${m[1]}`); return []; }
      return ['', ...tb.filter((r) => r.trim()).map((r) => r.replace(/(^|\|)\s*(-?\d{1,9}(?:\.\d+)?)\s*(?=\||$)/g, (_, p, v) => `${p} ${num(v, l)} `)).map((r) => '| ' + r), '']; }).map((ln) => sub(ln, l, g.id)); }
  const byId = Object.fromEntries(groups.map((g) => [g.id, g]));
  for (const g of groups) {
    g.type = g.id === 'hub' ? 'hub' : g.id.length === 3 ? 'category' : 'article'; g.cat = CATS.find((c) => c.id === g.id.slice(0, 3)) || null; g.days = DAYS[g.id] || g.cat?.days || 30;
    for (const l of LANGS) if (g.t[l]) { const x = g.t[l]; x.url = g.type === 'hub' ? hubUrl(l) : g.type === 'category' ? catUrl(l, g.cat) : `${catUrl(l, g.cat)}${x.slug}/`; x.S ||= x.H; }
  }
  return { S, A, groups, byId, err };
}
export const target = (ref, l, D) => { let m;
  if (ref === 'hub' || /^k\d\d(-\d\d)?$/.test(ref)) return D.byId[ref]?.t[l]?.url || '';
  if ((m = ref.match(/^s:(\w+)$/))) return `/${l}/services/${m[1]}/`;
  if ((m = ref.match(/^kb:(\w+)$/))) { const k = KB[m[1]]; return k ? k[l] || (k.x !== undefined ? `/${l}/${k.x}` : '') : ''; }
  return /^https:\/\//.test(ref) ? ref : ''; };
export function render(body, l, D, cites, bad) {
  const inl = (s) => esc(s).replace(/\[\^([\w-]+)\]/g, (_, id) => { if (!D.S[id]) { bad.push(`kaynak yok: ${id}`); return ''; } let n = cites.indexOf(id); if (n < 0) n = cites.push(id) - 1; return `\u2060<sup><a href="#kaynak-${n + 1}">[${n + 1}]</a></sup>`; })
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, tx, ref) => { const u = target(ref, l, D); if (!u) { bad.push(`baglanti hedefi yok: ${ref}`); return tx; } return u.startsWith('https:') ? `<a rel="noopener" target="_blank" href="${esc(u)}">${tx}</a>` : `<a href="${u}">${tx}</a>`; })
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  const out = []; let list = [], ol = [], tab = [], par = [];
  const fl = () => { if (par.length) out.push(`<p>${inl(par.join(' '))}</p>`); if (list.length) out.push(`<ul>${list.map((x) => `<li>${inl(x)}</li>`).join('')}</ul>`);
    if (ol.length) out.push(`<ol>${ol.map((x) => `<li>${inl(x)}</li>`).join('')}</ol>`);
    if (tab.length) { const [h, ...r] = tab; out.push(`<div class="table-wrap" role="region" tabindex="0"><table><thead><tr>${h.map((c) => `<th scope="col">${inl(c)}</th>`).join('')}</tr></thead><tbody>${r.map((x) => `<tr>${x.map((c) => `<td>${inl(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`); if (r.some((x) => x.length !== h.length)) bad.push('tablo sutun sayisi'); } par = []; list = []; ol = []; tab = []; };
  for (const ln of body) {
    if (!ln.trim()) { fl(); continue; } let m;
    if ((m = ln.match(/^(##|###) (.*)$/))) { fl(); out.push(`<h${m[1].length}>${inl(m[2])}</h${m[1].length}>`); }
    else if ((m = ln.match(/^(\d+)\. (.*)$/)) && Number(m[1]) === ol.length + 1) { if (par.length || tab.length || list.length) fl(); ol.push(m[2]); }
    else if (ln.startsWith('- ')) { if (par.length || tab.length || ol.length) fl(); list.push(ln.slice(2)); }
    else if (ln.startsWith('|')) { if (par.length || list.length || ol.length) fl(); tab.push(ln.replace(/^\||\|$/g, '').split('|').map((x) => x.trim())); }
    else if (ln.startsWith('> ')) { fl(); out.push(`<p class="note">${inl(ln.slice(2))}</p>`); }
    else { if (list.length || tab.length || ol.length) fl(); par.push(ln); }
  } fl(); return out.join('\n');
}
// Kategori ve konu sayfalarinin kompakt duzeni: geri dugmesi yok, giris metni kategoride yok, konuda govdenin basinda; bolumler iki sutun, kaynaklar kucuk italik.
// Dile gore acilir; tum dillere gecince diller: LANGS yapilir. cikar: gosterilmeyen "##" bolumlerinin sirasi (0'dan) ve hizmet dugmesi.
export const KOMPAKT = { diller: LANGS, cikar: { k01: { bolum: [2], hizmet: true } } };
export const kompakt = (g, l) => { if (g.type === 'hub' || !KOMPAKT.diller.includes(l)) return null; if (g.type === 'article') return { body: g.t[l].body, svc: g.svc, giris: g.t[l].L }; const c = KOMPAKT.cikar[g.id] || {}; let i = -1; return { body: g.t[l].body.filter((ln) => { if (/^## /.test(ln)) i++; return !c.bolum?.includes(i); }), svc: c.hizmet ? [] : g.svc }; };
export const plain = (h) => h.replace(/<sup>.*?<\/sup>/g, '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
