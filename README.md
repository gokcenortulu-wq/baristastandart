# BaristaStandart (AI Vision Destekli)

Alsancak, Hilltown, Bayraklı ve Urla şubeleri için Espresso & Süt kalibrasyon sistemi.

## Klasör Yapısı
- `index.html` — Ön yüz (Barista & HQ panelleri, AI fotoğraf okuma entegrasyonlu)
- `netlify/functions/analyze.js` — Gemini Vision API köprüsü (sunucusuz fonksiyon)
- `netlify.toml` — Netlify yayınlama ayarı

## Kurulum ve Yayınlama (Netlify)
1. Google AI Studio'dan ücretsiz bir **Gemini API Key** alın.
2. Bu ZIP içeriğini bir GitHub deposuna yükleyin (veya Netlify CLI / Netlify Drop ile bağlayın).
3. Netlify panelinde: **Site configuration → Environment variables → Add a variable** kısmından:
   - Key: `GEMINI_API_KEY`
   - Value: `<Sizin Gemini API Anahtarınız>`
4. Siteyi yeniden deploy edin.

## Kullanım
- Barista fotoğraf çektiğinde sistem otomatik olarak **/.netlify/functions/analyze** adresine gönderir.
- Tartı gramajı, termometre sıcaklığı ve süt köpüğü kalitesi okunup form alanlarına otomatik yazılır.
- Merkez Takip Paneli (HQ) varsayılan PIN kodu: **`1234`**
