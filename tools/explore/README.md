# Özbekistan'ı Keşfedin: kurulum ve derleme

1 merkez + 12 kategori + 96 detay = 109 konu, 4 dil (tr, en, ru, uz) = 436 sayfa.

**Durum: taslak, yayınlanmadı.** Bu depoda sitenin kendisi yoktur. Sayfa üretici, üst menü, alt bilgi ve hizmet adlarını mevcut siteden okur; bu yüzden derleme için sitenin bir çalışma kopyası gerekir. Depodaki klasörler site köküne göre yerleştirilmiştir.

## Klasörler

| Yol | İçerik |
|---|---|
| `content/explore/` | Metinler (`hub.txt`, `k01a`–`k12b.txt`), kaynak kayıtları (`sources.tsv`), terimler, eş anlamlılar, görsel lisans kayıtları (`assets.json`), sayfa listesi (`icerik-envanteri.csv`) |
| `assets/explore/` | Lisanslı 5 fotoğraf, iki boyutta |
| `tools/explore/` | Üretici, menü yaması, arama dizini, tohum, denetim, kurulum |
| `tools/explore/test/` | Test betikleri |
| `worker/explore.js` | Yayın kilidi, site haritası, yönetim API'si, kaynak kontrolü |
| `js/`, `css/` | Arama, sayfa davranışı, yönetim paneli sekmesi, stiller |
| `migrations/` | Veritabanı şeması, geri alma, başlangıç verisi |
| `data/explore/` | Üretilmiş arama dizini (`index-*`) ve anlam vektörleri (`vec-*`) |

`tools/explore/manifest.json`, `migrations/seed/explore_seed.sql` ve `data/explore/*` üretilmiş dosyalardır. 436 HTML sayfası depoda yoktur, derlemede oluşur.

## Tek komutla kurulum (yalnız yerel)

Gerekenler: Node 22+, çalışma kopyasında kurulu `wrangler`.

    node tools/explore/kur.mjs <site çalışma kopyası>
    node tools/explore/kur.mjs <site çalışma kopyası> --baslat     # sonraki açılışlar
    node tools/explore/kur.mjs <site çalışma kopyası> --geri-al    # eklenenleri kaldırır

Hedefin `package.json` dosyasında `CALISMA KOPYASI`, `wrangler.jsonc` dosyasında `alfaturk-group-onizleme` yazmıyorsa veya `routes` tanımlıysa kurulum hiçbir dosyaya dokunmadan durur. Yayına alma komutu içermez.

## Adım adım derleme

Depodaki klasörler çalışma kopyasına kopyalandıktan sonra, çalışma kopyasının içinde:

    node tools/explore/patch-nav.mjs .        # mevcut sayfalara menü öğesi (--remove geri alır)
    node tools/explore/integrate.mjs .        # 8 mevcut dosyaya küçük ekler (--remove geri alır)
    node tools/explore/build.mjs . .          # 436 sayfa + manifest.json
    node tools/explore/seed.mjs               # migrations/seed/explore_seed.sql
    npx wrangler d1 migrations apply alfaturk-db --local --persist-to .wrangler/state
    npx wrangler d1 execute alfaturk-db --local --persist-to .wrangler/state --file migrations/seed/explore_seed.sql
    npx wrangler dev --local --persist-to .wrangler/state --port 8787 --ip 127.0.0.1

Taslakların yerelde açılması için `.dev.vars` içinde `XP_PREVIEW=1` ile yerel `ADMIN_TOKEN`, `EDITOR_TOKEN`, `REPORT_SECRET` değerleri gerekir; `kur.mjs` bunları rastgele üretir. `.dev.vars` depoya eklenmez. `XP_PREVIEW` yoksa yayınlanmamış sayfalar 404 verir.

## Arama dizinini yeniden üretme (yalnız metin değişince)

    node tools/explore/index.mjs . .                         # index-*.json; mevcut vektörleri siler
    python -I tools/explore/vectors.py data/explore <model klasörü>

Model: `minishlab/potion-multilingual-128M` (MIT, yaklaşık 530 MB, depoda yok): `model.safetensors` ve `tokenizer.json`. Python paketleri: `numpy`, `safetensors`, `tokenizers`. `index.mjs` tek başına çalıştırılırsa anlam araması vektörsüz kalır.

## Denetim ve testler

    node tools/explore/audit.mjs http://127.0.0.1:8787        # 436 sayfa, bağlantı, kaynak
    node tools/explore/test-search.mjs data/explore           # arama
    node tools/explore/test/lint.mjs                          # içerik kuralları
    node tools/explore/test/sayi.mjs                          # dört dilde sayı karşılaştırması
    XP_SITE=<çalışma kopyası> node tools/explore/test/worker.mjs   # yetki, yayın kilidi (sahte D1)

Tarayıcı testleri Playwright ister; `XP_URL` önizleme adresi, `XP_SITE` çalışma kopyasıdır:

    node tools/explore/test/sayfa.cjs tr 360,768,1440
    node tools/explore/test/islev.cjs
    XP_ADMIN=<anahtar> XP_EDITOR=<anahtar> node tools/explore/test/panel.cjs
    XP_ESKI=<değişiklik öncesi site adresi> node tools/explore/test/regres.cjs 360,1440
    bash tools/explore/test/lighthouse.sh <ad> <adres yolu> <m|d>

`panel.cjs` yerel veritabanına deneme kaydı yazar; yalnız yerel önizlemede çalıştırın.
