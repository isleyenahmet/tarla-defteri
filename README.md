# 🌾 Tarla Defteri

**Konuşarak tutulan dijital Üretici Kayıt Defteri.**

Çiftçi tarlada Telegram'a sesli mesaj bırakır ("bugün 2 numaralı parsele X ilacını attım"). Yapay zekâ ajanları kaydı çıkarır, onaylatır, saklar; ilacın hasat öncesi bekleme süresini takip eder, erken hasatta uyarır ve hasat partisi için QR izlenebilirlik etiketi üretir.

## Neden?
- Bazı ürünlerde Üretici Kayıt Defteri tutmak yasal zorunluluk; ama tarlada form doldurmak gerçekçi değil.
- Bekleme süresi dolmadan yapılan hasat, gıdada kalıntı riski ve ihracatta ret demek.

## Durum
Faz 0 – Tasarım. Ayrıntılar: [docs/00-yol-haritasi.md](docs/00-yol-haritasi.md)

## Dokümanlar
| Dosya | İçerik |
|---|---|
| [00-yol-haritasi](docs/00-yol-haritasi.md) | Fazlar ve yapılacaklar listesi |
| [01-kapsam](docs/01-kapsam.md) | Problem, MVP sınırı, başarı ölçütleri |
| [02-veri-modeli](docs/02-veri-modeli.md) | Tablolar, JSON şeması, bekleme kontrolü mantığı |
| [03-test-cumleleri](docs/03-test-cumleleri.md) | Sistemin test seti |
| [04-saha-gorusmesi](docs/04-saha-gorusmesi.md) | Çiftçi/bayi görüşme soruları ve fotoğraf listesi |

> ⚠️ Bu sistem bir karar destek aracıdır. Bekleme süreleri ve dozlar için ürün etiketi esastır.
