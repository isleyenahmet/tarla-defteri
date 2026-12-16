# Tarla Defteri – Proje Bağlamı (Claude için)

Bu bir üniversite dersi ödevidir. Amaç: tarımda bir süreci yapay zekâ ajanları ve otomasyonla otomatize etmek.
Ana planlama başka bir sohbette yapılıyor; bu klasörde uygulama işleri yürütülür. Bir şeyi değiştirmeden önce `docs/` altındaki ilgili dokümanı oku.

## Proje ne yapıyor?
Çiftçi Telegram botuna sesli mesaj (veya ilaç kutusu fotoğrafı) gönderir. Sistem:
1. Sesi metne çevirir (Gemini – transkripsiyon)
2. Metinden yapılandırılmış bir kayıt çıkarır (LLM → JSON)
3. Eksik bilgi varsa soru sorar; kaydetmeden önce özeti çiftçiye onaylatır
4. Onaylanan kaydı Google Sheets'e yazar
5. İlacın hasat öncesi bekleme süresine göre "güvenli hasat tarihi" hesaplar, erken hasatta uyarır
6. Her sabah hatırlatma gönderir
7. Hasat partisi için QR izlenebilirlik etiketi üretir
8. Aylık Üretici Kayıt Defteri (ÜKD) raporu üretir

## Mimari
- Orkestrasyon: n8n (Docker Desktop + WSL Ubuntu, resmi one-line setup; adres `http://localhost:5678`)
- Arayüz: Telegram botu (HTTPS webhook → tünel gerekir, `N8N_WEBHOOK_URL`)
- Veri: Google Sheets – şema `docs/02-veri-modeli.md`
- Yapay zekâ: Google Gemini API (ücretsiz katman), n8n'in yerleşik Google Gemini düğümüyle. İki **ayrı** çağrı:
  1. Ses → metin (Transcribe a Recording) – ham metin saklanır
  2. Metin → JSON ayrıştırma – yalnızca dil anlama, hesap yok
  Sesi tek adımda doğrudan JSON'a çevirmek bilinçli olarak tercih edilmedi: ham metin kaybolur, hata ayıklama zorlaşır.
- Yardımcı scriptler: Python (`src/`)

## Değişmez tasarım kuralları
1. **LLM hesap yapmaz.** Tarih farkı, bekleme süresi, doz karşılaştırması gibi her hesap deterministik kodla yapılır (n8n Code düğümü veya Python). LLM yalnızca serbest metni JSON'a çevirir.
2. **İlaç bilgisi yalnızca `data/ilac_katalogu.csv`'den gelir.** LLM hafızasından ilaç adı, bekleme süresi veya doz uydurulmaz. Katalogda olmayan ilaç → "bilinmeyen ilaç, etiketi kontrol et" uyarısı.
3. **Kaydetmeden önce onay.** Hiçbir kayıt çiftçi onaylamadan kesinleşmez.
4. **Ham veri saklanır.** Her kaydın yanında ham ses metni tutulur (denetlenebilirlik).
5. **Sistem karar destek aracıdır.** Uyarı mesajlarında etiketin esas olduğu ve son kararın çiftçide olduğu belirtilir.
6. **Gizli bilgiler `.env` dosyasında.** API anahtarları ve bot token asla repoya girmez.
7. **Testlerde gerçek kişisel veri yok.** Ücretsiz API katmanı kullanıldığı için test ses kayıtlarında ve verilerde gerçek kişi adı, telefon, adres kullanılmaz.

## Klasör yapısı
```
docs/      Tasarım dokümanları (kapsam, veri modeli, test cümleleri, saha görüşmesi, yol haritası)
data/      Katalog ve örnek veriler (CSV)
prompts/   LLM promptları (sürümlü)
src/       Python yardımcı scriptleri (QR, rapor) – ileride
n8n/       n8n akışlarının dışa aktarılmış JSON'ları – ileride
```

## Çalışma tarzı
- Kullanıcı Türkçe konuşur. Dokümanlar ve kod yorumları Türkçe; değişken ve dosya adları ASCII.
- Küçük, test edilebilir adımlar. Bir adım çalışmadan sonrakine geçme.
- `docs/03-test-cumleleri.md` sistemin test setidir; ayrıştırma promptu her değiştiğinde bu cümlelerle denenir.
