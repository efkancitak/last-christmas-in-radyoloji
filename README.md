# Last Christmas in Radyoloji

Beşinci sınıf radyoloji stajı için Türkçe, yılbaşı temalı çalışma seti. Tarayıcıda çalışır; hesap, sunucu veya API anahtarı gerekmez.

## Bölümler

- **Konular:** 17 ünite, 65 kavram. Her kavramda tahmin sorusu, temel fikir, mantık zinciri, sık karışan nokta, karşılaştırma ve konu kontrolü var. Ünite testi ünitenin bütün kontrol sorularını art arda sorar.
- **Sorular:** 51 çıkmış soru, 39 sınav tarzı soru ve 20 sorudan oluşan **Christmas Gift** seti. Her seçeneğin neden doğru ya da yanlış olduğu yanıttan sonra görünür. Çıkmış sorulardan 20 soruluk, süreli bir deneme sınavı açılabilir.
- **Tekrar kartları:** 130 kartın hepsi dört seçeneklidir. Seçim yapınca kart döner, doğru yanıtı ve kavramın kancasını gösterir. Doğru bilinen kart daha seyrek, yanlış bilinen kart kısa süre sonra yeniden gelir.
- **Hata defteri:** Yanlış yanıtlanan sorular ve kartlar burada birikir. Bir soru iki farklı günde doğru çözülünce defterden çıkar.

İlk açılışta röntgen filmi üzerinde yılbaşı ağacı animasyonu oynar. Ayarlardan yeniden oynatılabilir. Ayarlarda tema (koyu, açık, sistem), ana sayfadaki kar yağışı, oturumdaki kart sayısı, sınav planı, son tekrar föyü ve ilerlemeyi indirip yükleme seçenekleri bulunur.

Klavye: `Ctrl + K` arama, `1–4` veya `A–D` seçenek seçme, `Enter` sıradaki kart ya da soru.

## Yerelde çalıştır

Node.js 22 veya üzeriyle proje klasöründe:

```sh
npm test
npm run build
python3 -m http.server 8765 --bind 127.0.0.1 --directory dist
```

Ardından tarayıcıda `http://127.0.0.1:8765/` adresini aç. `index.html` dosyasını çift tıklayarak açmak çalışmaz, içerik dosyaları bir HTTP sunucusu üzerinden yüklenmelidir.

## GitHub Pages

1. GitHub’da `last-christmas-in-radyoloji` adlı yeni bir depo aç ve bu klasörün içeriğini `main` dalına gönder.
2. Depoda **Settings → Pages → Build and deployment → Source** altında **GitHub Actions** seç.
3. **Actions** sekmesinde **Validate and publish** iş akışını çalıştır. Testler geçerse site yayınlanır. Sonraki her `main` gönderiminde bu adımlar kendiliğinden çalışır.

Site adresi genellikle `https://KULLANICI-ADI.github.io/last-christmas-in-radyoloji/` olur.

## İçeriği düzenle

| Dosya | İçerik |
| --- | --- |
| `content/lessons-a.json`, `content/lessons-b.json` | Üniteler, kavramlar, kart soruları ve konu kontrolleri |
| `content/card-options.json` | Her kartın üç yanlış seçeneği |
| `content/past.json` | Çıkmış sorular |
| `content/exam-style.json` | Sınav tarzı sorular |
| `content/gift.json` | Christmas Gift soruları |
| `content/predict.json` | Kavram sayfalarındaki tahmin soruları |
| `content/sources.json` | Kaynak PDF listesi ve sayfa sayıları |

Her kavram ve soru, kaynak PDF adı ve sayfa numarasıyla eşleşir. Özgün PDF’ler depoya eklenmez. Düzenlemeden sonra `npm test` çalıştır; test, her kartın dört seçenekli olduğunu ve kaynak sayfalarının geçerli olduğunu kontrol eder. Mevcut kimlikleri (`id`) değiştirme, tarayıcıdaki ilerleme bu kimliklere bağlıdır.

İlerleme yalnızca kullanılan tarayıcıda saklanır. Başka bir cihaza taşımak için Ayarlar’dan indirip diğer cihazda yükle.
