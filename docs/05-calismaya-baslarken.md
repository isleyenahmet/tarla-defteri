# Çalışmaya Başlarken (her oturumda)

Bilgisayar açıldıktan sonra:

1. **Docker Desktop**'ı aç → sol altta yeşil **"Engine running"** yazısını bekle.
2. Başlat menüsünden **Ubuntu**'yu aç (yönetici olarak değil, normal şekilde).
3. **1. sekme – n8n:**
   ```bash
   cd ~/tarla
   docker compose -f ./n8n/compose.yml up -d
   ```
4. **2. sekme – tünel** (Ubuntu penceresinde üstteki **+** ile yeni sekme aç):
   ```bash
   ngrok http 5678 --url https://rift-reaction-oil.ngrok-free.dev
   ```
   `Session Status: online` görünmeli. Bu sekme açık kaldığı sürece Telegram mesajları n8n'e ulaşır. **Bu sekmeye başka komut yazma.**
5. n8n'i her zaman **http://localhost:5678** adresinden kullan (tünel adresinden değil).
6. VS Code'da `C:\Users\isley\projeler\tarla-defteri` klasörünü aç.

## Çalışmayı bitirirken
1. 2. sekmede (ngrok) **Ctrl + C** → tünel kapanır. Çalışmadığın zaman tünel kapalı kalsın.
2. 1. sekmede:
   ```bash
   cd ~/tarla
   docker compose -f ./n8n/compose.yml down
   ```
   (Verileri silmez, sadece durdurur.) Sonra Docker Desktop'ı kapatabilirsin.

## Sorun çıkarsa
| Belirti | Çözüm |
|---|---|
| `permission denied ... docker.sock` / `daemon is not running` | Docker Desktop açık mı, "Engine running" mi? Değilse bekle. |
| `docker compose` bulunamıyor | Ubuntu'yu kapat → PowerShell'de `wsl --shutdown` → Docker Desktop'ı tepsiden **Quit** et, yeniden aç → Ubuntu'yu yeniden aç |
| `localhost:5678` açılmıyor / "Cannot GET /" | n8n açılıyor olabilir, 1-2 dk bekleyip Ctrl+F5. Olmazsa `docker ps` → listede `n8n-n8n-1` var mı? |
| Bot mesajlara cevap vermiyor | ngrok sekmesi açık ve `online` mı? n8n'de iş akışı **Publish** edilmiş mi? |
| Tünel adresi tarayıcıda boş sayfa | Normal; n8n arayüzü tünelden kullanılmıyor. Telegram'ı etkilemez. |
| "n8n can't listen for test executions at the same time as listening for production ones" | Akış yayında. Kural: **geliştirirken Unpublish, bitince Publish.** (Publish ⌄ → Unpublish → Execute ile test → Publish). Küçük değişikliklerde doğrudan Publish edip gerçek mesajla da denenebilir; sonuç **Executions** sekmesinde görünür. |
| "Publish" yanında sarı nokta | Yayında bir sürüm var ama editörde yayınlanmamış değişiklikler de var. |

## ⚠️ Asla çalıştırma
`docker compose -f ./n8n/compose.yml down -v` → `-v` tüm n8n verilerini siler.
