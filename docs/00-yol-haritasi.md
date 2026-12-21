# Yol Haritası

İşaretlemeyi unutma: `[ ]` → `[x]`

## Faz 0 – Tasarım (kod yok)
- [x] Proje klasörü ve doküman iskeleti
- [ ] `01-kapsam.md` gözden geçirildi, gerekirse düzeltildi
- [ ] Saha görüşmesi yapıldı (`04-saha-gorusmesi.md`)
- [ ] 4-5 gerçek ilaç etiketi fotoğraflandı → `data/etiketler/`
- [ ] `data/ilac_katalogu.csv` gerçek etiket değerleriyle dolduruldu (TEST satırları silindi)
- [ ] Test cümleleri sahadan duyulan gerçek ifadelerle zenginleştirildi
- [ ] Veri modeli son haline getirildi

## Faz 1 – Kurulum (Windows)
- [x] Docker Desktop (WSL 2 ile) – v29.6.1
- [x] Gemini API anahtarı (Google AI Studio) → `.env`
- [x] WSL Ubuntu + Docker Desktop'ta WSL Integration açık (kullanıcı `docker` grubunda)
- [x] n8n 3.6.5 kuruldu (Ubuntu `~/tarla/n8n`, `docker compose -f ./n8n/compose.yml up -d`)
- [x] n8n sahip hesabı oluşturuldu (güçlü şifre) + ücretsiz lisans
- [x] Telegram botu (@BotFather → token → `.env`) + profil resmi (`assets/bot-avatar.png`)
- [x] Tünel: ngrok, sabit adres `https://rift-reaction-oil.ngrok-free.dev`
- [x] `N8N_WEBHOOK_URL` + `N8N_PROXY_HOPS=1` → Ubuntu `~/tarla/n8n/.env` (yedek: `.env.yedek`)
- [ ] Google Sheets dosyası + n8n Google kimlik bilgisi
- [ ] Git deposu + GitHub (`.env` repoya girmediği kontrol edildi)

## Faz 2 – İnşa (her adım çalışmadan sonrakine geçme)
- [x] 2.1 Yankı botu: mesajı aynen geri gönderir (n8n: `01 - Yanki Botu`, yayında, sürüm "v1 - Yanki botu") – 17.12.2026
- [x] 2.2 Sesli mesaj → metin → geri gönder (n8n: `02 - Tarla Asistani`; If "Yazili mi?" → Telegram Get a file → Gemini "Transcribe a recording" (gemini-3.5-flash-lite) → Telegram) – 17.12.2026
  - Not: `gemini-2.5-flash` yeni kullanıcılara kapalı; model `Gemini 3.5 Flash Lite`. Metin yolu: `$json.content.parts[0].text`
  - Not: `01 - Yanki Botu` yayından kaldırıldı (bir bot = tek tetikleyici)
- [x] 2.3a Metin → JSON kayıt + eksik bilgi sorusu (Metni hazirla → Ayristirici Ajan [prompts/ayristirici_v1.md] → Kaydi coz ve ozetle [src/n8n/ayristir_ve_ozetle.js] → Ozeti gonder) – 17.12.2026
  - v2.1: Tarih ifadeleri kodla gerçek tarihe çevriliyor ("dün akşam (16.12.2026)"), işleme `tarih` alanı eklendi – 17.12.2026
- [x] 2.3b Konuşma hafızası: yarım kalan kaydı tutma, eksik bilgiyle tamamlama, ✅/❌ onay – 18.12.2026 (21 düğüm)
  - Test: eksik → tamamlama → ✅ onay → `islemler`'e yazıldı, `bekleyen` temizlendi ✅ | ❌ iptal ✅ | 2. kayıt (sulama, p1) ✅
  - Not: n8n saat dilimi varsayılan (America/New_York, -05:00) → sabah hatırlatıcısından önce `GENERIC_TIMEZONE=Europe/Istanbul` eklenecek
  - Karar: Google Sheets yerine n8n **Data Tables** (`bekleyen`, `islemler`); onay için Telegram **sohbet klavyesi** (inline/callback değil)
  - [x] Parça 1: Data Tables oluşturuldu – 18.12.2026
  - [x] Parça 2: Hafizayi oku (Always Output Data) → Karar ver [src/n8n/karar_ver.js] → Rota (ayristir/onayla/iptal/bilgi); Ajan prompt v2 – 18.12.2026
    - ✅ System Message temizlendi (`prompts/ayristirici_v2_sistem.txt` ile yeniden yapıştırıldı)
  - [x] Parça 3: Kaydi coz ve ozetle v2.1 (durum: eksik / onay_bekliyor; sağlam JSON çözme) → Hafizaya yaz (Upsert) → Onay sorusu (✅/❌ klavye)
  - [x] Parça 4: onayla → Kayitlari hazirla [src/n8n/kayitlari_hazirla.js] → Islemlere ekle → Hafizayi temizle → Kaydedildi; iptal; bilgi
- [ ] 2.4 Onaylanan kayıt → Google Sheets
- [x] 2.5 Bekleme süresi kontrolü (kodla) + erken hasat uyarısı – 18.12.2026
  - Data Table `ilac_katalogu` (TEST-A 7 gün, TEST-B 14 gün – SAHTE); `islemler`'e `guvenli_hasat`, `bekleme_uyuldu` eklendi
  - Ajan → Katalogu oku → Katalog topla → Defteri oku → Defter topla → Kaydi coz ve ozetle v3.0
  - Bulanık ilaç eşleştirme (Levenshtein), güvenli hasat tarihi, erken hasat 🚫 uyarısı (engellemez, `bekleme_uyuldu=hayir`), katalogda olmayan ilaç ⚠️
  - Testler: "test b"→TEST-B + 01.01.2027 ✅ | erken hasat "13 gün daha" ✅ | bilinmeyen ilaçlı parselde hasat "doğrulayamadım" ✅
- [x] 2.6 Sabah hatırlatıcısı (zamanlanmış akış) – 19.12.2026
  - n8n saat dilimi: `GENERIC_TIMEZONE=Europe/Istanbul`, `TZ=Europe/Istanbul` (Ubuntu `~/tarla/n8n/.env`)
  - İş akışı `03 - Sabah Hatirlatici`: Her sabah 08:00 → Katalogu oku → Katalog topla → Defteri oku (ilaclama, tüm çiftçiler) → Defter topla → Sabah raporu [src/n8n/sabah_raporu.js] → Raporu gonder
  - Test: elle tetiklendi, rapor Telegram'a geldi (🔴 P1 13 gün, 🔴 P2 6 gün, 🟡 P3 doğrulanamadı) ✅
  - Not: Zamanlanmış görev yalnızca bilgisayar + n8n açıkken çalışır; sunumda elle tetiklenecek. Gerçek kullanımda 7/24 sunucu gerekir.
- [x] 2.7 Hasat partisi → QR + izlenebilirlik sayfası – 19.12.2026
  - `islemler`'e `parti_no` eklendi; Kayitlari hazirla v3 hasada tahmin edilemeyen parti no veriyor (TD-261219-P2-FZU62G)
  - 02 onayla yolu: Kaydedildi → QR hazirla [src/n8n/qr_hazirla.js] → QR gonder (Telegram Send Photo, QR: api.qrserver.com)
  - Yeni iş akışı `04 - Parti Sayfasi`: Webhook GET /webhook/parti?no=… → Partiyi bul → Gecmisi oku → Gecmisi topla → Sayfayi olustur [src/n8n/parti_sayfasi.js] → Respond to Webhook (text/html; utf-8)
  - Test: erken hasat (P2, 800 kg) → QR telefonda okutuldu → "Ürün Pasaportu" kırmızı rozetle açıldı ✅
  - Not: ngrok ücretsiz planda tarayıcıdan ilk girişte uyarı sayfası çıkar ("Visit Site"); gerçek kullanımda kendi alan adı gerekir
- [x] 2.7b İyileştirmeler – 21.12.2026
  - Birim standartlaştırma (kod v3.1): kilo→kg, gram→g, litre→l, çuval, tane→adet
  - Data Table `parseller` (parsel_no, parsel_adi, urun, alan_dekar); 02/03/04 akışlarına "Parselleri oku → Parsel topla"
  - Kod v3.2: parsel adı/ürünle anlatım çözülüyor ("ev önündeki domates" → Parsel 3), belirsizse soruluyor; sabah raporu v2 ve parti sayfası v2 parsel adlarını gösteriyor
  - Not: 19.12 tarihli eski hasat kaydında birim "kilo" kaldı (yeni kayıtlar "kg")
- [x] 2.8 Aylık ÜKD raporu – 21.12.2026
  - `/rapor`, `/rapor geçen ay`, `/rapor kasım`, `/rapor 2026-11` → Karar ver v2 tanır (ajana gitmez)
  - Rota → rapor: Rapor parselleri → Defterin tamami (Execute Once) → Rapor satirlari [src/n8n/rapor_satirlari.js] → Excel'e cevir (Convert to XLSX) → Raporu gonder (Telegram Send Document)
  - Test: Tarla-Defteri-2026-12.xlsx, sayfa "Aralık 2026", 14 Türkçe sütun, 5 kayıt (beyan sütunu dahil) ✅
  - İsteğe bağlı ek: her ayın 1'inde "/rapor yazarak defterini alabilirsin" hatırlatması (03 akışına ikinci zamanlayıcı)
- [ ] 2.9 (Bonus) İlaç kutusu karekodu / etiket fotoğrafından ilaç tanıma

## Faz 3 – Test ve sunum
- [ ] 15 test cümlesiyle ölçüm (başarı oranı kaydedildi)
- [ ] Demo senaryosu baştan sona 3 kez sorunsuz çalıştı
- [ ] Demo videosu yedeği kaydedildi (canlı demo bozulursa)
- [ ] Rapor + sunum
