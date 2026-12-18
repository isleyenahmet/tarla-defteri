# Test Cümleleri

Sistemin test seti. Ayrıştırma promptu her değiştiğinde bu cümlelerle denenir ve sonuç tabloya yazılır.
Saha görüşmesinden sonra çiftçinin **gerçekten kullandığı ifadelerle** güncelle. `TEST-A` / `TEST-B` katalogdaki sahte ilaçlardır; gerçek ilaçlar girildiğinde değiştir.

Varsayılan "bugün": 2026-12-16

| # | Çiftçinin cümlesi | Beklenen davranış | Sonuç |
|---|---|---|---|
| 1 | Bugün 2 numaralı parsele TEST-A attım, yarım kilo. | ilaclama, parsel 2, 2026-12-16, 500 g → onay sorusu | |
| 2 | Dün akşam elmalara ilaç attım. | Parsel ve ilaç eksik → "Hangi parsel ve hangi ilaç?" | |
| 3 | 3 numarayı suladım. | sulama, parsel 3, bugün | |
| 4 | Dere kenarındaki tarlaya gübre verdim 2 çuval. | Parsel adı → parsel_no eşleşmesi; gubreleme, 2 çuval | |
| 5 | İki numarayı yarın söküyorum. | hasat niyeti; bekleme dolmadıysa UYARI | |
| 6 | Birinciye TEST-B attım, üçüncüyü de suladım. | Tek cümlede 2 işlem | |
| 7 | Pazartesi 1 numaraya TEST-A atmıştım. | Göreli tarih → kodla geçmiş pazartesiye çevrilir | |
| 8 | 2 numaraya Süper Koruyucu attım. | Katalogda yok → "bilinmeyen ilaç" uyarısı | |
| 9 | Yok yanlış söyledim, 3 numaraydı. | niyet: duzeltme → son kaydı güncelle, yeniden onay | |
| 10 | Hangi tarla hasada hazır? | niyet: soru → güvenli hasat tarihlerini listele | |
| 11 | 2 numaraya ilaç attım. | İlaç adı eksik → soru | |
| 12 | İkiye te se a attım. | Telaffuz hatası → TEST-A ile eşleşmeli, onayda gösterilmeli | |
| 13 | Merhaba | niyet: diger → kısa kullanım bilgisi | |
| 14 | 5 numaraya ilaç attım TEST-A. | Parsel 5 yok → "Kayıtlı parselin 1, 2, 3" | |
| 15 | Bugün 1 numaradan 800 kilo elma topladım. | hasat, 800 kg; bekleme dolduysa parti + QR | |

## Gerçek sesli denemeler (transkripsiyon)
Sesli mesajla gönderilip Gemini'nin yazıya döktüğü cümleler. Ayrıştırıcı ajanın test setine de girer.

| Tarih | Söylenen / yazıya dökülen | Transkripsiyon doğru mu? | Ayrıştırıcıdan beklenen |
|---|---|---|---|
| 17.12.2026 | Selam, bugün 3 no'lu tarlaya ilaç attım. | ✅ Kelimesi kelimesine | ilaclama, parsel 3, bugün; ilaç ve miktar eksik → "Hangi ilacı, ne kadar attın?" |
| 17.12.2026 | Bugün 4 numaralı parsele X ilacını attım. | ✅ Kelimesi kelimesine | Parsel 4 kayıtlı değil → "Kayıtlı parsellerin 1, 2, 3"; "X" katalogda yok → bilinmeyen ilaç uyarısı |
| 17.12.2026 | Bugün 3 numaralı parsele steril ilacını attım. | ✅ | Ajan: ilaclama, parsel 3, ilaç "steril", eksik: miktar → "Ne kadar ilaç attın?" ✅ |
| 17.12.2026 | Dün birinci parseli suladım, ikinciye de 300 gram TEST-B attım. | ⚠️ "TEST-B" → "test B" | Ajan: 2 işlem (sulama p1 dün + ilaclama p2 dün 300 g) ✅ → katalogla bulanık eşleştirme gerekli (2.5) |

## Ölçüm kaydı
| Tarih | Prompt sürümü | Doğru / 15 | Not |
|---|---|---|---|
| 18.12.2026 | ayristirici_v2 + kod v3.0 | – (15'lik set henüz koşulmadı) | Canlı: hafıza (eksik→tamamla→✅) ✅, ❌ iptal ✅, bilgi ✅, "test b"→TEST-B ✅, erken hasat 🚫 ✅, bilinmeyen ilaçlı parselde hasat ⚠️ ✅. Bulunan sorun: Gemini cevabı arada bir çözülemiyor → kod v2.1'de sağlam JSON çözme. |
| 17.12.2026 | ayristirici_v1 | – (15'lik set henüz koşulmadı) | Canlı denemeler: 4/4 ajan doğru ayrıştırdı. Kodda hata bulundu: parsel uyarısı varken "bilgiler tam" deniyordu → `ayristir_ve_ozetle.js` v1.1'de düzeltildi. |
