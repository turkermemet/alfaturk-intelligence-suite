// Mevcut sayfalarin ortak menusune tek bir oge ekler. Tekrar calistirilabilir; --remove geri alir.
// Kullanim: node patch-nav.mjs <kaynak kok> [hedef kok] [--remove] [--dil=tr,en]
import fs from 'node:fs'; import path from 'node:path';
import { LANGS, MENU, SUBMENU, CATS, hubUrl, catUrl } from './routes.mjs';
const li = (l) => CATS.map((c) => `<li><a href="${catUrl(l, c)}">${c[l][1]}</a></li>`).join('');
export const inner = (l) => `<li class="has-sub sub-explore"><a href="${hubUrl(l)}" aria-haspopup="true" aria-expanded="false">${MENU[l]}</a><ul class="submenu">${li(l)}</ul></li>`;
export const home = (l) => `<li class="hx-has"><a href="${hubUrl(l)}">${MENU[l]}</a><button type="button" class="hx-subbtn" aria-expanded="false" aria-controls="hx-sub-explore" aria-label="${SUBMENU[l]}"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2"/></svg></button><ul class="hx-sub" id="hx-sub-explore">${li(l)}</ul></li>`;
// Ana sayfa: masaustu menusu her dilde 1101 px ustunde (26.12.2026: 8 oge, <link media> + data-navbp ayni deger)
const BP = 1101, BP0 = 1180, V0 = 28, V1 = 36;
const bp = (s, l, rm) => { const [a, b, x, y] = rm ? [BP, BP0, V1, V0] : [BP0, BP, V0, V1];
  return s.replace(`data-navbp="${a}"`, `data-navbp="${b}"`).replace(`home-v3-nav.css?v=${x}" media="(min-width:${a}px)"`, `home-v3-nav.css?v=${y}" media="(min-width:${b}px)"`); };
// 26.12.2026: Ticaret Heyetleri ve Ulkeler ust menuden kalkti; eski sablon gelse de geri donmez
const KALKAN = (l) => new RegExp(`<li(?: class="[^"]*")?><a href="/${l}/(?:missions|markets)/"[^>]*>[^<]*</a>(?:</li>|(?:<button[\\s\\S]*?</button>)?<ul class="(?:submenu|hx-sub)"[\\s\\S]*?</ul></li>)`, 'g');
// 26.12.2026: Partner Agi acilir alt menu; maddeler Partner Agi sayfasindaki kategorilerle ayni (#kod o kategoriyi suzer)
const PKOD = ['log', 'cus', 'leg', 'hot', 'tra', 'int', 'sup', 'rep', 'med', 'tec'];
export const PARTNER = {
  tr: ['Partner Ağı', 'Partner Ağı alt menüsü', 'Lojistik', 'Gümrük', 'Hukuk ve Mali İşler', 'Otel ve Konaklama', 'Ulaşım', 'Tercümanlık ve Rehberlik', 'Tedarikçiler', 'Ticari Temsilciler', 'Medya ve İletişim', 'Teknoloji ve Yazılım'],
  en: ['Partner Network', 'Partner Network submenu', 'Logistics', 'Customs', 'Legal &amp; Finance', 'Hotels &amp; Accommodation', 'Transport', 'Interpreting &amp; Guiding', 'Suppliers', 'Commercial Representatives', 'Media &amp; Communications', 'Technology &amp; Software'],
  ru: ['Партнёрская сеть', 'Подменю: Партнёрская сеть', 'Логистика', 'Таможня', 'Право и финансы', 'Отели и размещение', 'Транспорт', 'Переводчики и гиды', 'Поставщики', 'Торговые представители', 'Медиа и коммуникации', 'Технологии и ПО'],
  uz: ['Hamkorlar tarmog‘i', 'Hamkorlar tarmog‘i: ichki menyu', 'Logistika', 'Bojxona', 'Huquq va moliya', 'Mehmonxona va joylashtirish', 'Transport', 'Tarjimonlik va yo‘lboshchilik', 'Yetkazib beruvchilar', 'Savdo vakillari', 'Media va kommunikatsiya', 'Texnologiya va dasturiy ta’minot'],
};
const partnerLi = (l) => PKOD.map((k, i) => `<li><a href="/${l}/partners/#${k}">${PARTNER[l][i + 2]}</a></li>`).join('');
export const partner = (h, l) => h.replace(new RegExp(`<li><a href="/${l}/partners/"( aria-current="page")?>[^<]*</a></li>`), (_, c = '') => h.includes('hx-nav')
  ? `<li class="hx-has"><a href="/${l}/partners/">${PARTNER[l][0]}</a><button type="button" class="hx-subbtn" aria-expanded="false" aria-controls="hx-sub-partners" aria-label="${PARTNER[l][1]}"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2"/></svg></button><ul class="hx-sub" id="hx-sub-partners">${partnerLi(l)}</ul></li>`
  : `<li class="has-sub"><a href="/${l}/partners/"${c} aria-haspopup="true" aria-expanded="false">${PARTNER[l][0]}</a><ul class="submenu">${partnerLi(l)}</ul></li>`);
// 26.12.2026: menunun basinda ana sayfa simgesi (masaustunde yalniz simge, telefonda simge + yazi)
const ANA = { tr: 'Ana Sayfa', en: 'Home', ru: 'Главная', uz: 'Bosh sahifa' };
const anaLi = (l, hx) => `<li class="nav-home"><a href="/${l}/"${hx ? ' aria-current="page"' : ''} aria-label="${ANA[l]}" title="${ANA[l]}"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M3 11.5 12 4l9 7.5M5.5 9.8V20h4.7v-5.6h3.6V20h4.7V9.8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg><span>${ANA[l]}</span></a></li>`;
export const ana = (h, l) => h.includes('class="nav-home"') ? h : h.replace(/(<nav class="(main|hx-nav)"[^>]*><ul>)/, (_, a, c) => a + anaLi(l, c === 'hx-nav'));
// 26.12.2026: sag ustteki buton is gezisi basvurusu; gezi sayfasi ve formu dort dilde
const GEZI = { tr: ['İş Gezisi Başvurusu', '/tr/missions/ozbekistan-is-gezisi-2027/#basvuru'], en: ['Business Trip Application', '/en/missions/uzbekistan-business-trip-2027/#basvuru'], ru: ['Заявка на деловую поездку', '/ru/missions/delovaya-poezdka-v-uzbekistan-2027/#basvuru'], uz: ['Biznes safariga ariza', '/uz/missions/ozbekistonga-biznes-safar-2027/#basvuru'] };
const UCAK = '<svg class="gz-u" viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path fill="currentColor" d="M21.5 15.5v-1.8l-8-5V3.2a1.5 1.5 0 0 0-3 0v5.5l-8 5v1.8l8-2.5v5.3l-2 1.5v1.5l3.5-1 3.5 1v-1.5l-2-1.5V13z"/></svg>';
// Gezi sayfasinin kendi basvuru dugmesi var: orada ikinci dugme konmaz
const KENDI = 'trip-navtop';
export const gezi = (h, l) => h.includes(KENDI) ? h.replace(/<a class="btn btn-gold sm(?: btn-gezi)?"[^>]*>.*?<\/a>/, '') : h.replace(new RegExp(`<a class="(btn btn-gold sm|hx-btn hx-btn-a)(?:" href="/${l}/apply/">[^<]*| btn-gezi" href="[^"]*">.*?)</a>`), (_, c) => `<a class="${c} btn-gezi" href="${GEZI[l][1]}">${UCAK}${GEZI[l][0]}</a>`);
// 26.12.2026: UzBuild ust menuden kalkti (Fuarlar sayfasinda zaten var); rehber sayfasi durur. Tum rehberler bagi da kalkti
const UZB = /<li><a href="\/\w\w\/guides\/(?:[^"]*uzbuild[^"]*)?"[^>]*>[^<]*<\/a><\/li>/g;
export const sade = (s, l) => s.replace(/<header[\s\S]*?<\/header>/, (h) => gezi(ana(partner(h.replace(KALKAN(l), '').replace(UZB, ''), l), l), l));
const RX = /<li class="has-sub sub-explore">.*?<\/ul><\/li>|<li class="hx-has"><a href="[^"]*">[^<]*<\/a><button[^>]*aria-controls="hx-sub-explore".*?<\/ul><\/li>/s;
export function patch(s, l, remove = false) {
  s = s.replace(RX, ''); if (remove) return bp(s, l, true); s = sade(s, l);
  const a = s.indexOf(`<li class="has-sub sub-mobile"><a href="/${l}/reports/"`);
  if (a > 0) return s.slice(0, a) + inner(l) + s.slice(a);
  const m = s.match(new RegExp(`<li class="hx-has"><a href="/${l}/reports/"`));
  return m ? bp(s.slice(0, m.index) + home(l) + s.slice(m.index), l, false) : s;
}
if (process.argv[1]?.endsWith('patch-nav.mjs')) {
  const [src, dst = src] = process.argv.slice(2).filter((x) => !x.startsWith('--')); const rm = process.argv.includes('--remove'); const dil = process.argv.find((x) => x.startsWith('--dil='))?.slice(6).split(','); const diller = dil ? LANGS.filter((l) => dil.includes(l)) : LANGS;
  let n = 0; const miss = [];
  for (const l of diller) for (const f of fs.readdirSync(path.join(src, l), { recursive: true })) {
    if (!String(f).endsWith('.html')) continue; const p = path.join(l, String(f)); const s = fs.readFileSync(path.join(src, p), 'utf8');
    const o = patch(s, l, rm); if (o === s && !rm) { miss.push(p); continue; }
    fs.mkdirSync(path.dirname(path.join(dst, p)), { recursive: true }); fs.writeFileSync(path.join(dst, p), o); n++;
  }
  console.log(`menu: ${n} sayfa, eklenemeyen ${miss.length}`, miss.slice(0, 10));
}
