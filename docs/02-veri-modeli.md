# Veri Modeli

Google Sheets'te tek dosya, dört sayfa (sekme). Sayfa ve sütun adları ASCII ve küçük harf; n8n'de hata çıkmaması için.

## 1. `parseller`
| Sütun | Tür | Örnek | Not |
|---|---|---|---|
| parsel_no | sayı | 2 | Çiftçinin konuşurken kullandığı numara |
| parsel_adi | metin | Dere kenarı | Çiftçi "dere kenarındaki tarla" da diyebilir |
| urun | metin | patates | |
| alan_dekar | sayı | 3 | |
| konum | metin | Niğde, Merkez | İsteğe bağlı |

## 2. `ilac_katalogu`
Kaynağı `data/ilac_katalogu.csv`. **Değerler yalnızca gerçek ürün etiketinden girilir.**
| Sütun | Tür | Örnek | Not |
|---|---|---|---|
| ilac_adi | metin | | Ticari ad, etikette yazdığı gibi |
| etken_madde | metin | | Direnç uyarısı için |
| grup | metin | fungisit / insektisit / herbisit | |
| hedef_urun | metin | domates | Etikette bu ürün için ruhsatlı mı? |
| bekleme_suresi_gun | sayı | | Son ilaçlama ile hasat arası gün |
| doz_min / doz_max | sayı | | |
| doz_birimi | metin | ml/100 L su | |
| kaynak | metin | etiket_01.jpg | Değerin hangi fotoğraftan alındığı |

## 3. `islemler`
| Sütun | Tür | Örnek | Not |
|---|---|---|---|
| islem_id | metin | ISL-20261216-001 | Kodla üretilir |
| tarih | tarih | 2026-12-16 | İşlemin yapıldığı gün ("dün" → kodla hesaplanır) |
| parsel_no | sayı | 2 | |
| islem_tipi | metin | ilaclama | `ilaclama` / `gubreleme` / `sulama` / `hasat` / `diger` |
| ilac_adi | metin | | Yalnızca ilaçlamada; katalogdaki adla eşleşmiş hali |
| miktar | sayı | 500 | |
| birim | metin | g | |
| guvenli_hasat_tarihi | tarih | 2026-12-23 | Kodla hesaplanır: tarih + bekleme_suresi_gun |
| ham_metin | metin | "bu sabah iki numaraya..." | Denetlenebilirlik için |
| onay | metin | evet | Çiftçi onaylamadan `beklemede` |
| kayit_zamani | tarih-saat | | |

## 4. `hasat_partileri`
| Sütun | Tür | Örnek |
|---|---|---|
| parti_no | metin | HSD-2026-004 |
| parsel_no | sayı | 2 |
| hasat_tarihi | tarih | |
| miktar_kg | sayı | |
| bekleme_uyuldu | evet/hayır | Kodla hesaplanır |
| qr_link | metin | |

---

## LLM'den beklenen JSON (Ayrıştırıcı Ajan çıktısı)
LLM **yalnızca** bunu üretir; hesap yapmaz, ilaç bilgisi eklemez.
```json
{
  "niyet": "kayit | soru | duzeltme | diger",
  "islemler": [
    {
      "islem_tipi": "ilaclama",
      "parsel_no": 2,
      "tarih_ifadesi": "bu sabah",
      "ilac_adi_duyulan": "X",
      "miktar": 500,
      "birim": "g"
    }
  ],
  "eksik_alanlar": ["parsel_no"],
  "sorulacak_soru": "Hangi parsele attın?"
}
```
Notlar:
- `tarih_ifadesi` metin olarak döner ("dün", "pazartesi"); gerçek tarihe **kod** çevirir.
- `ilac_adi_duyulan` çiftçinin söylediği haliyle döner; katalogla eşleştirmeyi **kod** yapar.
- Bir cümlede birden fazla işlem olabilir, bu yüzden `islemler` bir liste.

## Bekleme kontrolü mantığı (kodla)
```
parselin_guvenli_hasat_tarihi =
    EN BÜYÜK( islem.tarih + katalog[islem.ilac].bekleme_suresi_gun )
    // o parseldeki, onaylanmış tüm ilaçlama işlemleri üzerinden

hasat isteği geldiğinde:
    eğer bugün < parselin_guvenli_hasat_tarihi:
        UYARI: "X gün daha beklemelisin (en erken: <tarih>)"
    değilse:
        hasat kaydını al, parti oluştur, QR üret

ilaç katalogda yoksa:
    kaydı al ama "bilinmeyen ilaç – bekleme süresi hesaplanamadı, etiketi kontrol et" uyarısı ver
```
