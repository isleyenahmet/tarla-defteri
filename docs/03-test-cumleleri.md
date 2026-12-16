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

## Ölçüm kaydı
| Tarih | Prompt sürümü | Doğru / 15 | Not |
|---|---|---|---|
| | | | |
