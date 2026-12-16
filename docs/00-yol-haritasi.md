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
- [ ] Gemini API anahtarı (Google AI Studio) → `.env`
- [ ] WSL Ubuntu + Docker Desktop'ta WSL Integration açık
- [ ] n8n (Ubuntu terminalinden resmi "one-line setup") + sahip hesabı (güçlü şifre)
- [ ] Telegram botu (@BotFather → token → `.env`)
- [ ] Tünel (ngrok / Cloudflare Tunnel / Pinggy) + `N8N_WEBHOOK_URL`
- [ ] Google Sheets dosyası + n8n Google kimlik bilgisi
- [ ] Git deposu + GitHub (`.env` repoya girmediği kontrol edildi)

## Faz 2 – İnşa (her adım çalışmadan sonrakine geçme)
- [ ] 2.1 Yankı botu: mesajı aynen geri gönderir
- [ ] 2.2 Sesli mesaj → metin → geri gönder
- [ ] 2.3 Metin → JSON kayıt + eksik bilgi sorusu + onay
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
