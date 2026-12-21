// n8n Code düğümü: "Sabah raporu"   (iş akışı: 03 - Sabah Hatirlatici)
// Mod: Run Once for All Items  |  Dil: JavaScript
//
// Görevi: Her sabah, her çiftçi (chat_id) için parsellerin hasat durumunu hesaplayıp
// Telegram'a gidecek mesajı hazırlamak. Hesap tamamen kodla yapılır (LLM yok).
//
// Girdiler (düğüm adlarıyla okunur):
//   Katalog topla → ilac_katalogu tablosu (json.katalog)
//   Defter topla  → tüm onaylı ilaçlama kayıtları (json.defter)
//   Parsel topla  → parseller tablosu (json.parseller)
//
// Çıktı: her çiftçi için bir öğe → { chat_id, mesaj }
//
// Sürüm: v2 (21.12.2026)
//   v2 – Parseller "parseller" tablosundan (Parsel topla); satırlarda parsel adı ve ürün yazıyor.
//   v1 – İlk sürüm.

const YEDEK_PARSELLER = [
  { parsel_no: 1, parsel_adi: 'Yukarı bahçe', urun: 'elma' },
  { parsel_no: 2, parsel_adi: 'Dere kenarı', urun: 'patates' },
  { parsel_no: 3, parsel_adi: 'Ev önü', urun: 'domates' },
];
let PARSEL_TABLOSU = [];
try {
  PARSEL_TABLOSU = ($('Parsel topla').first().json.parseller || []).filter((r) => r && r.parsel_no != null);
} catch (e) { /* düğüm yoksa yedeğe düş */ }
if (!PARSEL_TABLOSU.length) PARSEL_TABLOSU = YEDEK_PARSELLER;
const PARSELLER = PARSEL_TABLOSU.map((r) => Number(r.parsel_no)).sort((a, b) => a - b);
const PARSEL = Object.fromEntries(PARSEL_TABLOSU.map((r) => [Number(r.parsel_no), r]));
const ad = (no) => {
  const r = PARSEL[no];
  return r ? `Parsel ${no} (${[r.parsel_adi, r.urun].filter(Boolean).join(' · ')})` : `Parsel ${no}`;
};

const BUGUN = DateTime.now().setZone('Europe/Istanbul').startOf('day');
const gg = (t) => t.toFormat('dd.MM.yyyy');

const katalog = ($('Katalog topla').first().json.katalog || []).filter((r) => r && r.ilac_adi);
const defter = ($('Defter topla').first().json.defter || []).filter((r) => r && r.tarih && r.chat_id);

// ---- Bulanık ilaç eşleştirme (ayristir_ve_ozetle.js ile aynı mantık) ----
function sadelestir(metin) {
  return String(metin ?? '')
    .toLocaleLowerCase('tr-TR')
    .replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ı/g, 'i')
    .replace(/ö/g, 'o').replace(/ş/g, 's').replace(/ü/g, 'u');
}
const anahtar = (ad) => sadelestir(ad).replace(/[^a-z0-9]/g, '');
function mesafe(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
  }
  return d[a.length][b.length];
}
function ilacBul(duyulan) {
  const k = anahtar(duyulan);
  if (!k) return null;
  let enIyi = null;
  let enAz = Infinity;
  for (const r of katalog) {
    const m = mesafe(k, anahtar(r.ilac_adi));
    if (m < enAz) { enAz = m; enIyi = r; }
  }
  const esik = k.length <= 4 ? 0 : k.length <= 8 ? 1 : 2;
  return enIyi && enAz <= esik ? enIyi : null;
}

// ---- Bir çiftçinin bir parseli için durum ----
function parselDurumu(kayitlar, parselNo) {
  let enGec = null;
  const bilinmeyen = [];
  for (const r of kayitlar) {
    if (Number(r.parsel_no) !== Number(parselNo)) continue;
    const k = ilacBul(r.ilac_adi);
    const ilaclama = DateTime.fromISO(String(r.tarih), { zone: 'Europe/Istanbul' }).startOf('day');
    if (!ilaclama.isValid) continue;
    if (!k) {
      bilinmeyen.push(`"${r.ilac_adi || 'adı yok'}" (${gg(ilaclama)})`);
      continue;
    }
    const t = ilaclama.plus({ days: Number(k.bekleme_suresi_gun) || 0 });
    if (!enGec || t > enGec.tarih) enGec = { tarih: t, ilac: k.ilac_adi };
  }

  if (enGec && enGec.tarih > BUGUN) {
    const kalan = Math.round(enGec.tarih.diff(BUGUN, 'days').days);
    let satir = `🔴 ${ad(parselNo)}: ${kalan} gün daha bekle (en erken hasat: ${gg(enGec.tarih)} – ${enGec.ilac})`;
    if (bilinmeyen.length) satir += `\n     ⚠️ Ayrıca doğrulanamayan: ${bilinmeyen.join(', ')}`;
    return { satir, sira: 1 };
  }
  if (bilinmeyen.length) {
    return { satir: `🟡 ${ad(parselNo)}: bekleme süresi doğrulanamadı – ${bilinmeyen.join(', ')} katalogda yok`, sira: 2 };
  }
  if (enGec && enGec.tarih.hasSame(BUGUN, 'day')) {
    return { satir: `🎉 ${ad(parselNo)}: BUGÜNDEN İTİBAREN hasada uygun! (${enGec.ilac} bekleme süresi doldu)`, sira: 0 };
  }
  if (enGec) {
    return { satir: `🟢 ${ad(parselNo)}: hasada uygun (bekleme süresi ${gg(enGec.tarih)} tarihinde doldu)`, sira: 3 };
  }
  return { satir: `⚪ ${ad(parselNo)}: kayıtlı ilaçlama yok`, sira: 4 };
}

// ---- Her çiftçi için bir mesaj ----
const ciftciler = [...new Set(defter.map((r) => String(r.chat_id)))];

return ciftciler.map((chatId) => {
  const kayitlar = defter.filter((r) => String(r.chat_id) === chatId);
  const durumlar = PARSELLER.map((p) => parselDurumu(kayitlar, p)).sort((a, b) => a.sira - b.sira);
  const mesaj =
    `☀️ Günaydın! Tarla durumu – ${gg(BUGUN)}\n\n` +
    durumlar.map((d) => d.satir).join('\n') +
    '\n\n(Karar destek bilgisidir; ürün etiketi esastır.)';
  return { json: { chat_id: chatId, mesaj } };
});
