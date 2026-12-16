# Kapsam

## Problem (tek cümle)
Çiftçiler ilaçlama ve hasat kayıtlarını düzenli tutamıyor; bu hem yasal kayıt yükümlülüğünü aksatıyor hem de ilacın bekleme süresi dolmadan hasat yapılması riskini doğuruyor.

## Çözüm (tek cümle)
Çiftçinin sesli mesajlarını yapay zekâ ajanlarıyla düzenli kayıtlara dönüştüren, bekleme süresini kendiliğinden takip edip uyaran ve hasada izlenebilirlik etiketi üreten bir Telegram asistanı.

## Hedef kullanıcı
Tek bir çiftçi; 3 parsel; meyve-sebze üretimi. Akıllı telefon kullanıyor, yazmak yerine konuşmayı tercih ediyor.

## MVP'de VAR
- Telegram üzerinden sesli ve yazılı mesaj
- İşlem tipleri: ilaçlama, gübreleme, sulama, hasat
- Eksik bilgi sorma + kaydetmeden önce onay
- Google Sheets'te kayıt
- Bekleme süresi hesabı, erken hasat uyarısı, sabah hatırlatması
- Hasat partisi için QR etiket ve basit izlenebilirlik sayfası
- Aylık rapor (PDF veya Excel)

## MVP'de YOK (bilinçli olarak)
- WhatsApp (Telegram'a göre kurulumu çok daha zor)
- Birden fazla çiftçi / kullanıcı hesabı
- İnternet yokken çalışma
- Bakanlık sistemlerine (ÇKS, BKÜ Takip Sistemi) gerçek entegrasyon
- Hastalık teşhisi veya ilaç önerisi (sistem ilaç önermez, yalnızca kaydeder ve kontrol eder)
- Mobil uygulama

## Başarı ölçütleri
| Ölçüt | Hedef |
|---|---|
| Test cümlelerinin doğru ayrıştırılması | 15 cümleden en az 12'si |
| Erken hasat girişiminin yakalanması | %100 (kodla hesaplandığı için kaçmamalı) |
| Katalogda olmayan ilacın fark edilmesi | %100 |
| Uçtan uca demo senaryosu | 3 denemede 3 başarılı |
| Sesli mesajdan onay sorusuna kadar geçen süre | 15 saniyenin altında |

## Riskler ve önlemler
| Risk | Önlem |
|---|---|
| İlaç adları yanlış tanınır | Onay adımı; katalogdaki adlarla bulanık eşleştirme; ileride karekod okuma |
| LLM tarih/hesap hatası | Hesaplar kodla yapılır, LLM yalnızca ayrıştırır |
| Yanlış bekleme süresi verisi | Değerler gerçek etiketten girilir, kaynak sütununda fotoğraf adı tutulur |
| Telegram webhook (HTTPS) sorunu | Tünel servisi; yedek olarak n8n Cloud deneme sürümü |
| Canlı demo bozulur | Önceden kaydedilmiş demo videosu |
| Gemini ücretsiz katman limitleri | Testleri dakikada birkaç istekle sınırlı tut; limitler Google AI Studio'dan izlenir |
| Ücretsiz katmanda veri gizliliği | Testlerde gerçek kişi bilgisi kullanılmaz |
