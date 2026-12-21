<p align="center">
  <img src="assets/bot-avatar-yuvarlak.png" alt="Sesli Tarla Defteri" width="140">
</p>

<h1 align="center">🌾 Sesli Tarla Defteri</h1>

<p align="center"><b>Konuşarak tutulan dijital Üretici Kayıt Defteri</b><br>
n8n · Google Gemini · Telegram</p>

---

Çiftçi tarlada Telegram'a bir sesli mesaj bırakır:

> “Bugün dere kenarındaki patatese 1 kilo TEST-A attım.”

Sistem sesi yazıya döker, cümleden **tarih, parsel, işlem, ilaç ve miktarı** çıkarır, eksik bilgiyi sorar ve çiftçinin onayından sonra deftere yazar. İlacın hasat öncesi **bekleme süresini** katalogdan bulup en erken güvenli hasat tarihini hesaplar, erken hasatta uyarır ve her hasat partisi için **QR kodlu bir Ürün Pasaportu** üretir.

> ⚠️ Bu proje bir **karar destek aracıdır**. Bekleme süreleri ve dozlar için her zaman ürün etiketi esastır. Depodaki ilaç kataloğu kurgusaldır (TEST-A, TEST-B).

## Nasıl görünüyor?

<table>
  <tr>
    <td align="center" width="25%"><img src="assets/ekran-1-sesli-kayit.svg" alt="Sesli mesajla ilaçlama kaydı ve onay" width="200"></td>
    <td align="center" width="25%"><img src="assets/ekran-2-erken-hasat.svg" alt="Erken hasat uyarısı ve QR kodlu parti etiketi" width="200"></td>
    <td align="center" width="25%"><img src="assets/ekran-3-sabah-hatirlatmasi.svg" alt="Her sabah gelen tarla durumu hatırlatması" width="200"></td>
    <td align="center" width="25%"><img src="assets/ekran-4-aylik-rapor.svg" alt="/rapor komutuyla gelen aylık Excel defteri" width="200"></td>
  </tr>
  <tr>
    <td align="center"><b>1. Sesli kayıt</b><br><sub>Parsel, ilaç ve miktar anlaşılır; güvenli hasat tarihi hesaplanır</sub></td>
    <td align="center"><b>2. Erken hasat</b><br><sub>Bekleme süresi dolmadıysa uyarır; partiye QR kod verir</sub></td>
    <td align="center"><b>3. Sabah hatırlatması</b><br><sub>Her gün 08:00'de parsel başına kalan gün</sub></td>
    <td align="center"><b>4. Aylık rapor</b><br><sub><code>/rapor</code> ile Üretici Kayıt Defteri Excel olarak gelir</sub></td>
  </tr>
</table>

<sub>Ekranlar temsilîdir; mesaj biçimleri botun gerçek çıktılarından alınmıştır. Örneklerdeki ilaç adları kurgusaldır.</sub>

## Özellikler

- 🎙️ **Sesli veya yazılı kayıt** – ilaçlama, gübreleme, sulama, hasat
- ❓ **Eksik bilgiyi sorar** – birden fazla mesajı hafızada birleştirir
- 🧮 **Bekleme süresi hesabı** – güvenli hasat = uygulama tarihi + katalogdaki süre
- 🚫 **Erken hasat uyarısı** – kayıt engellenmez, “uyulmadı” olarak işaretlenir
- ✅ **Onaylı kayıt** – Evet / Hayır klavyesiyle
- ☀️ **Sabah hatırlatması** – her gün 08:00'de parsel başına kalan gün
- 📦 **QR Ürün Pasaportu** – alıcı okutunca partinin tarla geçmişini görür
- 📒 **`/rapor`** – aylık Üretici Kayıt Defteri Excel dosyası olarak gelir

## Tasarım ilkesi

**Yapay zekâ yalnızca anlar; hesabı ve kararı kod verir.**
Gemini iki yerde kullanılır: sesi yazıya dökmek ve cümleyi JSON'a çevirmek. Tarih çözümleme, parsel ve ilaç eşleştirme (Levenshtein), bekleme süresi kontrolü ve parti numarası üretimi deterministik JavaScript kodundadır. Çiftçinin ham cümlesi her kayıtla birlikte saklanır.

```
Telegram (ses/yazı) → Sesi yazıya dök [Gemini] → Hafıza + karar
   → Ayrıştırıcı ajan [Gemini] → Kontrol kodu (tarih, parsel, bekleme)
   → Özet + onay → Dijital defter (islemler)
        ├─ QR Ürün Pasaportu   (04 - Parti Sayfasi)
        ├─ Sabah hatırlatması  (03 - Sabah Hatirlatici)
        └─ /rapor → Excel      (02 - Tarla Asistani)
```

## Klasör yapısı

| Klasör | İçerik |
|---|---|
| `n8n/` | Dışa aktarılmış iş akışları (01 test botu, 02 ana asistan, 03 sabah hatırlatıcı, 04 parti sayfası) |
| `src/n8n/` | Code düğümlerinin JavaScript kaynakları |
| `prompts/` | Ayrıştırıcı ajanın sistem mesajı ve sürümleri |
| `data/` | Örnek ilaç kataloğu ve parsel listesi (kurgusal) |
| `docs/` | Yol haritası, kapsam, veri modeli, test cümleleri, çalıştırma notları |
| `assets/` | Bot avatarı ve görseller |

## Kurulum

Gerekenler: Docker, bir Telegram botu ([@BotFather](https://t.me/BotFather)), bir [Gemini API anahtarı](https://aistudio.google.com/) ve Telegram'ın ulaşabileceği bir HTTPS adresi (ör. ngrok'un ücretsiz sabit alan adı).

1. **n8n'i çalıştır** (Docker). `.env.example` dosyasını `.env` olarak kopyalayıp kendi değerlerini yaz; `N8N_WEBHOOK_URL` (bazı kurulumlarda `WEBHOOK_URL`) HTTPS adresin olmalı.
2. **Tüneli aç:** `ngrok http 5678 --url https://SENIN-ALAN-ADIN.ngrok-free.dev`
3. **Kimlik bilgilerini ekle:** n8n'de *Credentials* ekranından Telegram ve Google Gemini hesaplarını tanımla.
4. **Veri tablolarını oluştur:** n8n *Data tables* altında aşağıdaki dört tabloyu aç (kolonların tümü metin olabilir). `ilac_katalogu` ve `parseller` için `data/*.csv` dosyalarındaki örnek satırları kullanabilirsin.

   | Tablo | Kolonlar |
   |---|---|
   | `islemler` | tarih, parsel_no, islem_tipi, ilac_adi, miktar, birim, ham_metin, kaynak, chat_id, guvenli_hasat, bekleme_uyuldu, parti_no |
   | `bekleyen` | chat_id, birikmis_metin, kayit_json, durum |
   | `ilac_katalogu` | ilac_adi, etken_madde, grup, hedef_urun, bekleme_suresi_gun, doz_min, doz_max, doz_birimi, kaynak, not |
   | `parseller` | parsel_no, parsel_adi, urun, alan_dekar, konum |

   Tasarım notları: [docs/02-veri-modeli.md](docs/02-veri-modeli.md)
5. **İş akışlarını içe aktar:** `n8n/` klasöründeki JSON dosyalarını *Import from File* ile yükle, her düğümde kendi kimlik bilgini ve tablolarını seç.
6. **Adresi güncelle:** `QR hazirla` düğümündeki `SITE` sabitini kendi HTTPS adresinle değiştir.
7. **Yayınla:** 02, 03 ve 04'ü *Publish* et ve bota bir mesaj gönder.

Ayrıntılı çalıştırma ve sorun giderme notları: [docs/05-calismaya-baslarken.md](docs/05-calismaya-baslarken.md)

## Kullanım örnekleri

| Mesaj | Sonuç |
|---|---|
| `Bugün yukarı bahçeye ilaç attım.` (sesli) | Parsel tanınır, ilaç ve miktar sorulur |
| `300 gram test b` | Kayıt tamamlanır, güvenli hasat tarihi hesaplanır, onay istenir |
| `Bugün yukarı bahçeden 500 kilo elma topladım.` | Bekleme süresi dolmadıysa uyarı, onayda QR kod |
| `/rapor`, `/rapor geçen ay`, `/rapor kasım` | Aylık defter Excel olarak gelir |

## Sınırlar

- İlaç kataloğu kurgusaldır; gerçek kullanımda ruhsatlı ürün etiketlerinden doldurulmalıdır.
- Resmî Bakanlık sistemine veri göndermez.
- Gemini'nin ücretsiz katmanında gönderilen veriler model geliştirmede kullanılabilir; gerçek kişisel veriyle çalışırken bunu göz önünde bulundurun.

---

### English summary

**Sesli Tarla Defteri** (“Voice Field Notebook”) turns a farmer's Telegram voice notes into a digital pesticide/field-operation log required by Turkish regulations. Built with **n8n**, **Google Gemini** and the **Telegram Bot API**. The LLM only parses language; dates, pre-harvest interval checks and record decisions are done in deterministic code. Features: voice logging with follow-up questions, pre-harvest interval tracking and early-harvest warnings, daily reminders, a QR-coded product passport per harvest lot, and a monthly Excel report via `/rapor`. Decision-support only: always follow the product label.

## Lisans

[MIT](LICENSE) © 2026 Ahmet İşleyen
