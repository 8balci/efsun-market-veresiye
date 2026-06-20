# Efsun Market - Veresiye Defteri

Efsun Market için turuncu temalı veresiye takip uygulaması. Müşteri kaydı, borç/ödeme işlemleri ve otomatik bakiye özeti içerir. Telefonun ana ekranına gerçek bir uygulama gibi eklenebilir (PWA).

## Telefona Ana Ekran Uygulaması Olarak Ekleme

Vercel'e yükledikten sonra, sana verilen linki telefonunda aç:

**iPhone (Safari):**
1. Linki **Safari**'de aç (Chrome'da değil — iOS'ta sadece Safari bunu destekler)
2. Alttaki paylaş ikonuna (kare + yukarı ok) dokun
3. "Ana Ekrana Ekle" seçeneğine dokun
4. "Ekle" de — artık ana ekranda Efsun Market ikonu var, dokununca tam ekran açılır

**Android (Chrome):**
1. Linki Chrome'da aç
2. Sağ üstteki ⋮ (üç nokta) menüsüne dokun
3. "Ana ekrana ekle" veya "Uygulama yükle" seçeneğine dokun
4. Onayla — ikon ana ekrana eklenir

Eklendikten sonra tarayıcı çubuğu görünmez, gerçek bir uygulama gibi açılır ve çalışır.

## Veri Kalıcılığı

Bütün müşteri ve işlem verileri tarayıcının **localStorage**'ında saklanır. Sayfayı yenilesen, sekmeyi kapatıp açsan ya da bilgisayarı kapatsan bile veriler kaybolmaz — çünkü veri tarayıcıya, o cihaza özel olarak kaydedilir.

⚠️ Önemli: Veriler tarayıcıya bağlıdır, hesaba değil. Yani:
- Farklı bir bilgisayardan veya telefondan açarsan, veriler görünmez (her cihaz kendi verisini tutar).
- Tarayıcı geçmişini/verilerini temizlersen veriler silinir.
- Gizli sekme (incognito) kullanırsan, sekme kapanınca veriler gider.

Günlük kullanım için normal bir sekmede, hep aynı tarayıcıdan (örn. telefonundaki Chrome) açman yeterli.

## Yerel Geliştirme

```bash
npm install
npm run dev
```

## Vercel'e Yükleme

### Yöntem 1 — Vercel CLI ile (en hızlı)
```bash
npm install -g vercel
vercel
```
Sorulara cevap verip yönlendirmeyi takip et. Komut sonunda sana bir URL verecek.

### Yöntem 2 — GitHub üzerinden
1. Bu klasörü bir GitHub reposuna yükle.
2. vercel.com'a git, "New Project" de, reposunu seç.
3. Vercel ayarları otomatik algılar (Vite projesi). "Deploy" butonuna bas.
4. Birkaç saniye içinde canlı linkin hazır olur.

Build ayarları (gerekirse manuel girmen için):
- Framework Preset: Vite
- Build Command: `npm run build`
- Output Directory: `dist`
