// n8n Code düğümü: "Kayitlari hazirla"
// Mod: Run Once for All Items  |  Dil: JavaScript
//
// Görevi: Onaylanan yarım kaydı ("bekleyen" tablosundaki kayit_json) çözüp
// "islemler" tablosuna yazılacak satırlara bölmek. Bir mesajda birden fazla işlem
// olabileceği için her işlem ayrı bir satır olur.
//
// Sürüm: v2 (18.12.2026)
//   v2 – ilac_adi katalogdaki doğru ad; guvenli_hasat ve bekleme_uyuldu sütunları eklendi.
//   v1 – İlk sürüm.

const karar = $('Karar ver').first().json;
const kayit = JSON.parse(karar.bekleyen_kayit_json || '{}');
const islemler = Array.isArray(kayit.islemler) ? kayit.islemler : [];

return islemler.map((i) => ({
  json: {
    tarih: i.tarih ?? '',
    parsel_no: i.parsel_no ?? null,
    islem_tipi: i.islem_tipi ?? '',
    ilac_adi: i.ilac_adi_katalog || i.ilac_adi_duyulan || '',
    miktar: i.miktar ?? null,
    birim: i.birim ?? '',
    ham_metin: kayit.birikmis_metin ?? '',
    kaynak: kayit.kaynak ?? '',
    chat_id: karar.chat_id,
    guvenli_hasat: i.guvenli_hasat ?? '',
    bekleme_uyuldu: i.bekleme_uyuldu ?? '',
  },
}));
