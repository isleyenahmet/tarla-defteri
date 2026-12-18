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
- [ ] 2.3b Konuşma hafızası: yarım kalan kaydı tutma, eksik bilgiyle tamamlama, ✅/❌ onay
  - Karar: Google Sheets yerine n8n **Data Tables** (`bekleyen`, `islemler`); onay için Telegram **sohbet klavyesi** (inline/callback değil)
  - [x] Parça 1: Data Tables oluşturuldu – 18.12.2026
  - [x] Parça 2: Hafizayi oku (Always Output Data) → Karar ver [src/n8n/karar_ver.js] → Rota (ayristir/onayla/iptal/bilgi); Ajan prompt v2 – 18.12.2026
    - ✅ System Message temizlendi (`prompts/ayristirici_v2_sistem.txt` ile yeniden yapıştırıldı)
  - [ ] Parça 3: Kaydi coz ve ozetle v2 (durum: eksik / onay_bekliyor) → Hafizaya yaz (Upsert) → Onay sorusu (✅/❌ klavye)
  - [ ] Parça 4: onayla → islemler'e ekle + hafızayı temizle; iptal; bilgi
- [ ] 2.4 Onaylanan kayıt → Google Sheets
- [ ] 2.5 Bekleme süresi kontrolü (kodla) + erken hasat uyarısı
- [ ] 2.6 Sabah hatırlatıcısı (zamanlanmış akış)
- [ ] 2.7 Hasat partisi → QR + izlenebilirlik sayfası
- [ ] 2.8 Aylık ÜKD raporu
- [ ] 2.9 (Bonus) İlaç kutusu karekodu / etiket fotoğrafından ilaç tanıma

## Faz 3 – Test ve sunum
- [ ] 15 test cümlesiyle ölçüm (başarı oranı kaydedildi)
- [ ] Demo senaryosu baştan sona 3 kez sorunsuz çalıştı
- [ ] Demo videosu yedeği kaydedildi (canlı demo bozulursa)
- [ ] Rapor + sunum
