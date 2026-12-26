// Ozbekistan'i Kesfedin: sabit kimlikler, kok rotalar, kategori sluglari ve menu etiketleri
export const LANGS = ['tr', 'en', 'uz', 'ru'];
export const SITE = 'https://www.alfaturkgroup.com';
export const ROOT = { tr: 'ozbekistani-kesfedin', en: 'discover-uzbekistan', ru: 'otkroyte-uzbekistan', uz: 'ozbekistonni-kashf-eting' };
export const MENU = { tr: 'Özbekistan’ı Keşfedin', en: 'Discover Uzbekistan', ru: 'Откройте Узбекистан', uz: 'O‘zbekistonni kashf eting' };
export const SUBMENU = { tr: 'Özbekistan’ı Keşfedin alt menüsü', en: 'Discover Uzbekistan submenu', ru: 'Подменю: Откройте Узбекистан', uz: 'O‘zbekistonni kashf eting: ichki menyu' };
// id: [slug, ad] — inceleme periyodu gun cinsinden (sartname 8.2)
export const CATS = [
  { id: 'k01', days: 365, tr: ['ozbekistan-hakkinda', 'Özbekistan Hakkında'], en: ['about-uzbekistan', 'About Uzbekistan'], ru: ['ob-uzbekistane', 'Об Узбекистане'], uz: ['ozbekiston-haqida', 'O‘zbekiston haqida'] },
  { id: 'k02', days: 365, tr: ['tarih-ve-medeniyet', 'Tarih ve Medeniyet'], en: ['history-and-civilisation', 'History and Civilisation'], ru: ['istoriya-i-tsivilizatsiya', 'История и цивилизация'], uz: ['tarix-va-sivilizatsiya', 'Tarix va sivilizatsiya'] },
  { id: 'k03', days: 365, tr: ['kultur-ve-gelenekler', 'Kültür ve Gelenekler'], en: ['culture-and-traditions', 'Culture and Traditions'], ru: ['kultura-i-traditsii', 'Культура и традиции'], uz: ['madaniyat-va-ananalar', 'Madaniyat va an’analar'] },
  { id: 'k04', days: 365, tr: ['gastronomi', 'Gastronomi'], en: ['gastronomy', 'Gastronomy'], ru: ['gastronomiya', 'Гастрономия'], uz: ['gastronomiya', 'Gastronomiya'] },
  { id: 'k05', days: 180, tr: ['sehirler-ve-bolgeler', 'Şehirler ve Bölgeler'], en: ['cities-and-regions', 'Cities and Regions'], ru: ['goroda-i-regiony', 'Города и регионы'], uz: ['shaharlar-va-hududlar', 'Shaharlar va hududlar'] },
  { id: 'k06', days: 90, tr: ['gunluk-yasam', 'Günlük Yaşam'], en: ['daily-life', 'Daily Life'], ru: ['povsednevnaya-zhizn', 'Повседневная жизнь'], uz: ['kundalik-hayot', 'Kundalik hayot'] },
  { id: 'k07', days: 90, tr: ['egitim-ve-akademik-yasam', 'Eğitim ve Akademik Yaşam'], en: ['education-and-academic-life', 'Education and Academic Life'], ru: ['obrazovanie-i-akademicheskaya-zhizn', 'Образование и академическая жизнь'], uz: ['talim-va-akademik-hayot', 'Ta’lim va akademik hayot'] },
  { id: 'k08', days: 90, tr: ['saglik-sistemi', 'Sağlık Sistemi'], en: ['healthcare-system', 'Healthcare System'], ru: ['sistema-zdravookhraneniya', 'Система здравоохранения'], uz: ['sogliqni-saqlash-tizimi', 'Sog‘liqni saqlash tizimi'] },
  { id: 'k09', days: 180, tr: ['turizm-ve-seyahat', 'Turizm ve Seyahat'], en: ['tourism-and-travel', 'Tourism and Travel'], ru: ['turizm-i-puteshestviya', 'Туризм и путешествия'], uz: ['turizm-va-sayohat', 'Turizm va sayohat'] },
  { id: 'k10', days: 30, tr: ['ekonomi-ve-is-dunyasi', 'Ekonomi ve İş Dünyası'], en: ['economy-and-business', 'Economy and Business'], ru: ['ekonomika-i-biznes', 'Экономика и бизнес'], uz: ['iqtisodiyot-va-biznes', 'Iqtisodiyot va biznes'] },
  { id: 'k11', days: 30, tr: ['devlet-ve-kamu-sistemi', 'Devlet ve Kamu Sistemi'], en: ['government-and-public-system', 'Government and Public System'], ru: ['gosudarstvo-i-upravlenie', 'Государство и управление'], uz: ['davlat-va-boshqaruv-tizimi', 'Davlat va boshqaruv tizimi'] },
  { id: 'k12', days: 30, tr: ['turkiye-ozbekistan-iliskileri', 'Türkiye–Özbekistan İlişkileri'], en: ['turkiye-uzbekistan-relations', 'Türkiye–Uzbekistan Relations'], ru: ['otnosheniya-turtsii-i-uzbekistana', 'Отношения Турции и Узбекистана'], uz: ['turkiya-ozbekiston-munosabatlari', 'Turkiya–O‘zbekiston munosabatlari'] },
];
export const hubUrl = (l) => `/${l}/${ROOT[l]}/`;
export const catUrl = (l, c) => `${hubUrl(l)}${c[l][0]}/`;
// Kategori periyodundan sik kontrol gerektiren sayfalar: vize ve mevzuat 7 gun, ulasim 90 gun (sartname 8.2)
export const DAYS = { 'k06-08': 7, 'k09-01': 7, 'k10-04': 7, 'k10-06': 7, 'k11-08': 7, 'k09-02': 90, 'k09-03': 90 };
