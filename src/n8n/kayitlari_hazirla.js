// n8n Code düğümü: "Kayitlari hazirla"
// Mod: Run Once for All Items  |  Dil: JavaScript
//
// Görevi: Onaylanan yarım kaydı ("bekleyen" tablosundaki kayit_json) çözüp
// "islemler" tablosuna yazılacak satırlara bölmek. Bir mesajda birden fazla işlem
// olabileceği için her işlem ayrı bir satır olur. Hasat satırlarına parti numarası verilir.
//
// Sürüm: v3 (19.12.2026)
//   v3 – Hasat işlemlerine tahmin edilemeyen parti numarası (parti_no) eklendi: TD-261219-P2-K7QXMA
//   v2 – ilac_adi katalogdaki doğru ad; guvenli_hasat ve bekleme_uyuldu sütunları eklendi.
//   v1 – İlk sürüm.

const karar = $('Karar ver').first().json;
const kayit = JSON.parse(karar.bekleyen_kayit_json || '{}');
const islemler = Array.isArray(kayit.islemler) ? kayit.islemler : [];

// Parti numarası: tarih + parsel + 6 rastgele karakter.
// Sayfa herkese açık olduğu için sıralı numara kullanılmaz (tahmin edilip başkasının kaydı görülmesin).
// Karışabilecek harfler (0/O, 1/I/L) bilerek çıkarıldı.
const HARFLER = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
function partiNo(tarih, parsel) {
  let rastgele = '';
  for (let k = 0; k < 6; k++) rastgele += HARFLER[Math.floor(Math.random() * HARFLER.length)];
  const t = String(tarih || '').replace(/-/g, '').slice(2) || 'TARIHSIZ'; // 2026-12-19 → 261219
  return `TD-${t}-P${parsel ?? 'X'}-${rastgele}`;
}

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
    parti_no: i.islem_tipi === 'hasat' ? partiNo(i.tarih, i.parsel_no) : '',
  },
}));
