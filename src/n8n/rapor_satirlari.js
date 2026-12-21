// n8n Code düğümü: "Rapor satirlari"   (iş akışı: 02 - Tarla Asistani, rapor yolu)
// Mod: Run Once for All Items  |  Dil: JavaScript
//
// Görevi: Çiftçinin istediği ayın onaylı kayıtlarını "Üretici Kayıt Defteri" satırlarına
// dönüştürmek. Çıktıdaki her öğe Excel'de bir satır olur (Convert to File → XLSX).
// Sütun adları Türkçe; Excel'i açan kişi doğrudan okuyabilsin.
//
// Girdiler (düğüm adlarıyla okunur):
//   Karar ver          → chat_id, rapor_ay (yyyy-MM), rapor_ay_adi ("Aralık 2026")
//   Defterin tamami    → bu çiftçinin islemler tablosundaki tüm satırları
//   Rapor parselleri   → parseller tablosu
//
// Sürüm: v1 (21.12.2026)

const BOLGE = { zone: 'Europe/Istanbul' };
const karar = $('Karar ver').first().json;
const bas = DateTime.fromISO(`${karar.rapor_ay}-01`, BOLGE).startOf('month');
const son = bas.endOf('month');

const PARSEL = Object.fromEntries(
  $('Rapor parselleri').all().map((i) => i.json).filter((r) => r && r.parsel_no != null)
    .map((r) => [Number(r.parsel_no), r])
);

const ISLEM = { ilaclama: 'İlaçlama', gubreleme: 'Gübreleme', sulama: 'Sulama', hasat: 'Hasat', diger: 'Diğer' };
const BEKLEME = { evet: 'Evet', hayir: 'HAYIR – süre dolmadan hasat', bilinmiyor: 'Doğrulanamadı' };
const gg = (iso) => {
  const t = DateTime.fromISO(String(iso || ''), BOLGE);
  return t.isValid ? t.toFormat('dd.MM.yyyy') : '';
};

const kayitlar = $('Defterin tamami')
  .all()
  .map((i) => i.json)
  .filter((r) => r && r.id != null && r.tarih)
  .filter((r) => {
    const t = DateTime.fromISO(String(r.tarih), BOLGE);
    return t.isValid && t >= bas && t <= son;
  })
  .sort((a, b) => String(a.tarih).localeCompare(String(b.tarih)) || a.id - b.id);

if (!kayitlar.length) {
  return [{ json: { Bilgi: `${karar.rapor_ay_adi} döneminde onaylanmış kayıt yok.` } }];
}

return kayitlar.map((r, n) => {
  const p = PARSEL[Number(r.parsel_no)] || {};
  return {
    json: {
      'Sıra': n + 1,
      'Tarih': gg(r.tarih),
      'Parsel No': r.parsel_no ?? '',
      'Parsel Adı': p.parsel_adi || '',
      'Ürün': p.urun || '',
      'İşlem': ISLEM[r.islem_tipi] || r.islem_tipi || '',
      'Kullanılan Ürün (İlaç/Gübre)': r.ilac_adi || '',
      'Miktar': r.miktar ?? '',
      'Birim': r.birim || '',
      'En Erken Güvenli Hasat': r.islem_tipi === 'ilaclama' ? gg(r.guvenli_hasat) || 'Katalogda yok' : '',
      'Bekleme Süresine Uyuldu mu': r.islem_tipi === 'hasat' ? BEKLEME[r.bekleme_uyuldu] || '' : '',
      'Parti No': r.parti_no || '',
      'Kayıt Şekli': r.kaynak === 'ses' ? 'Sesli' : r.kaynak === 'yazi' ? 'Yazılı' : '',
      'Çiftçinin Beyanı': String(r.ham_metin || '').replace(/\s*\n\s*/g, ' / '),
    },
  };
});
