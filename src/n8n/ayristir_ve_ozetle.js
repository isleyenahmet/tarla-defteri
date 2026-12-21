// n8n Code düğümü: "Kaydi coz ve ozetle"
// Mod: Run Once for Each Item  |  Dil: JavaScript
//
// Görevi: Ayrıştırıcı Ajan'ın (Gemini) cevabındaki JSON'u çözmek, kodla doğrulamak,
// ilaç kataloğu ve tarla defteriyle karşılaştırmak ve çiftçiye gidecek özeti hazırlamak.
// Tasarım kuralı: LLM hesap yapmaz. Tarih, bekleme süresi, eşleştirme ve doğrulama burada, kodla yapılır.
//
// Girdiler (düğüm adlarıyla okunur):
//   Karar ver          → son mesaj, birikmiş metin, chat_id, kaynak
//   Ayristirici Ajan   → Gemini cevabı
//   Katalog topla      → ilac_katalogu tablosu (tek listede: json.katalog)
//   Defter topla       → bu sohbetin onaylı ilaçlama kayıtları (tek listede: json.defter)
//   Parsel topla       → parseller tablosu (tek listede: json.parseller)
//
// Sürüm: v3.2 (21.12.2026)
//   v3.2 – Parseller "parseller" tablosundan okunuyor (Parsel topla). Parsel adı/ürünle anlatılırsa
//          ("ev önündeki domates", "elmalar") parsel numarasına çevriliyor; belirsizse soruluyor.
//   v3.1 – Birim standartlaştırma: "kilo/kilogram" → kg, "gram/gr" → g, "litre/lt" → l, "çuval" → çuval ...
//   v3.0 – Bekleme süresi kontrolü: ilaç adı katalogla bulanık eşleştiriliyor ("test b" → TEST-B),
//          ilaçlamada en erken güvenli hasat tarihi hesaplanıyor, hasatta defter + katalogla
//          bekleme süresi kontrol ediliyor, katalogda olmayan ilaç bildiriliyor.
//          Engelleyici uyarılar (kayıt eksik sayılır) ile bilgi notları (kayıt yine onaya sunulur) ayrıldı.
//          Katalogda olmayan ilaçla ilaçlanmış parselde hasat "güvenli" sayılmaz (bekleme_uyuldu: bilinmiyor).
//   v2.1 – Sağlam JSON çözme.  v2.0 – Konuşma hafızası alanları.
//   v1.2 – Tarih çözümleme.     v1.1 – Uyarı varken "bilgiler tam" denmesi düzeltildi.  v1 – İlk sürüm.

// ---------- Parseller (v3.2): "parseller" tablosundan ----------
// Tablo okunamazsa (düğüm yoksa / boşsa) yedek olarak data/parseller.csv'deki değerler kullanılır.
const YEDEK_PARSELLER = [
  { parsel_no: 1, parsel_adi: 'Yukarı bahçe', urun: 'elma' },
  { parsel_no: 2, parsel_adi: 'Dere kenarı', urun: 'patates' },
  { parsel_no: 3, parsel_adi: 'Ev önü', urun: 'domates' },
];
let PARSELLER = [];
try {
  PARSELLER = ($('Parsel topla').first().json.parseller || []).filter((r) => r && r.parsel_no != null);
} catch (e) { /* düğüm yoksa yedeğe düş */ }
if (!PARSELLER.length) PARSELLER = YEDEK_PARSELLER;
const PARSEL = Object.fromEntries(PARSELLER.map((r) => [Number(r.parsel_no), r]));
const KAYITLI_PARSELLER = Object.keys(PARSEL).map(Number).sort((a, b) => a - b);
const parselEtiketi = (no) => {
  const r = PARSEL[Number(no)];
  return r ? `${no} (${[r.parsel_adi, r.urun].filter(Boolean).join(' · ')})` : String(no);
};
const parselListesi = () =>
  PARSELLER.map((r) => `${r.parsel_no} – ${r.parsel_adi || 'adsız'}${r.urun ? ` (${r.urun})` : ''}`).join(', ');

// "ev önündeki domatese" → aday parseller. Türkçe ekleri için kelime başı (önek) eşleştirmesi yapılır.
function parselBul(ifade) {
  const kelimeler = sadelestir(ifade).replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(Boolean);
  const varMi = (w) => kelimeler.some((k) => k.startsWith(w) || (w.length > 3 && k.startsWith(w.slice(0, -1))));
  return PARSELLER.filter((r) => {
    const ad = sadelestir(r.parsel_adi).replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter((w) => w.length >= 2);
    const urun = sadelestir(r.urun).replace(/[^a-z0-9]/g, '');
    const adUyar = ad.length > 0 && ad.every(varMi);
    const urunUyar = urun.length >= 3 && varMi(urun);
    return adUyar || urunUyar;
  });
}

const ETIKET = {
  ilaclama: '🧪 İlaçlama',
  gubreleme: '🌱 Gübreleme',
  sulama: '💧 Sulama',
  hasat: '🧺 Hasat',
  diger: '📌 Diğer',
};

// ---------- Yardımcılar ----------
const BUGUN = DateTime.now().setZone('Europe/Istanbul').startOf('day');

function sadelestir(metin) {
  return String(metin ?? '')
    .toLocaleLowerCase('tr-TR')
    .replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ı/g, 'i')
    .replace(/ö/g, 'o').replace(/ş/g, 's').replace(/ü/g, 'u');
}
const gg = (t) => t.toFormat('dd.MM.yyyy');
const sayi = (n) => Number(n).toLocaleString('tr-TR');

// ---------- Tarih çözümleme (v1.2) ----------
const GUNLER = [
  ['cumartesi', 6], ['pazartesi', 1], ['carsamba', 3], ['persembe', 4],
  ['sali', 2], ['cuma', 5], ['pazar', 7],
];
const SAYILAR = { bir: 1, iki: 2, uc: 3, dort: 4, bes: 5, alti: 6, yedi: 7, sekiz: 8, dokuz: 9, on: 10 };
const AYLAR = ['ocak', 'subat', 'mart', 'nisan', 'mayis', 'haziran', 'temmuz',
  'agustos', 'eylul', 'ekim', 'kasim', 'aralik'];

function tarihCoz(ifade) {
  if (ifade == null || String(ifade).trim() === '') return { tarih: BUGUN, varsayilan: true };
  const s = sadelestir(ifade);

  if (/(evvelsi|onceki) gun/.test(s)) return { tarih: BUGUN.minus({ days: 2 }), varsayilan: false };
  if (/\bdun\b/.test(s)) return { tarih: BUGUN.minus({ days: 1 }), varsayilan: false };
  if (/\byarin\b/.test(s)) return { tarih: BUGUN.plus({ days: 1 }), varsayilan: false };

  const once = s.match(/(\d+|bir|iki|uc|dort|bes|alti|yedi|sekiz|dokuz|on)\s+gun\s+once/);
  if (once) {
    const n = /\d+/.test(once[1]) ? Number(once[1]) : SAYILAR[once[1]];
    return { tarih: BUGUN.minus({ days: n }), varsayilan: false };
  }

  const ayli = s.match(/(\d{1,2})\s+(ocak|subat|mart|nisan|mayis|haziran|temmuz|agustos|eylul|ekim|kasim|aralik)(?:\s+(\d{4}))?/);
  const noktali = s.match(/\b(\d{1,2})[./](\d{1,2})(?:[./](\d{2,4}))?\b/);
  if (ayli || noktali) {
    const gun = Number((ayli || noktali)[1]);
    const ay = ayli ? AYLAR.indexOf(ayli[2]) + 1 : Number(noktali[2]);
    let yil = Number((ayli ? ayli[3] : noktali[3]) || BUGUN.year);
    if (yil < 100) yil += 2000;
    const t = DateTime.fromObject({ year: yil, month: ay, day: gun }, { zone: 'Europe/Istanbul' });
    if (t.isValid) return { tarih: t, varsayilan: false };
  }

  for (const [ad, no] of GUNLER) {
    if (s.includes(ad)) {
      let fark = (BUGUN.weekday - no + 7) % 7;
      if (fark === 0 && s.includes('gecen')) fark = 7;
      return { tarih: BUGUN.minus({ days: fark }), varsayilan: false };
    }
  }

  // \bgece\b: "geçen" kelimesindeki "gece" ile karışmasın
  if (/(bugun|sabah|ogle|aksam|\bgece\b|az once|simdi|demin)/.test(s)) {
    return { tarih: BUGUN, varsayilan: false };
  }
  return { tarih: null, varsayilan: false };
}

// ---------- Birim standartlaştırma (v3.1) ----------
// Ajan bazen çiftçinin kelimesini aynen yazıyor ("800 kilo"). Defterde tek tip birim olsun.
const BIRIMLER = {
  kg: ['kg', 'kilo', 'kilogram', 'kilogr', 'kgr'],
  g: ['g', 'gr', 'gram', 'grm'],
  ton: ['ton'],
  l: ['l', 'lt', 'litre', 'liter'],
  ml: ['ml', 'mililitre', 'mililiter', 'cc'],
  'çuval': ['cuval', 'cuvallar'],
  kasa: ['kasa', 'kasalar'],
  adet: ['adet', 'tane'],
  dakika: ['dk', 'dakika'],
  saat: ['saat', 'sa'],
};
function birimDuzelt(b) {
  if (b == null || String(b).trim() === '') return b ?? null;
  const k = sadelestir(b).replace(/[^a-z]/g, '');
  for (const [std, esler] of Object.entries(BIRIMLER)) if (esler.includes(k)) return std;
  return String(b).trim(); // Tanımadığımız birimi olduğu gibi bırak
}

// ---------- İlaç kataloğu ve bulanık eşleştirme (v3.0) ----------
const katalog = ($('Katalog topla').first().json.katalog || []).filter((r) => r && r.ilac_adi);
const defter = ($('Defter topla').first().json.defter || []).filter((r) => r && r.tarih);

// "TEST-B", "test b", "Test B" → "testb"
const anahtar = (ad) => sadelestir(ad).replace(/[^a-z0-9]/g, '');

function mesafe(a, b) {
  // Levenshtein: bir kelimeyi diğerine çevirmek için gereken en az harf değişikliği
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
  }
  return d[a.length][b.length];
}

// Döner: katalog satırı veya null. Kısa adlarda tam eşleşme, uzun adlarda 1-2 harf hata payı.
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

// ---------- Ajan cevabını çöz (v2.1) ----------
const girdi = $('Karar ver').first().json;
const ajan = $('Ayristirici Ajan').first().json;
const parcalar = Array.isArray(ajan?.content?.parts) ? ajan.content.parts : [];
const cevap =
  parcalar.map((p) => p?.text || '').join('\n').trim() ||
  ajan?.text ||
  (typeof ajan?.content === 'string' ? ajan.content : '');

let kayit;
try {
  const metin = String(cevap);
  const ilk = metin.indexOf('{');
  const son = metin.lastIndexOf('}');
  kayit = JSON.parse(ilk >= 0 && son > ilk ? metin.slice(ilk, son + 1) : metin);
} catch (e) {
  return {
    json: {
      hata: true,
      ham_metin: girdi.ham_metin,
      kaynak: girdi.kaynak,
      chat_id: girdi.chat_id,
      ham_cevap: cevap,
      durum: 'hata',
      hafizaya_yaz: false,
      ozet: '⚠️ Mesajını tam anlayamadım. Biraz daha açık şekilde tekrar söyler misin?',
    },
  };
}

const islemler = Array.isArray(kayit.islemler) ? kayit.islemler : [];
const engelleyici = []; // Kayıt eksik sayılır, düzeltme istenir
const notlar = [];      // Kayıt yine onaya sunulur, ama çiftçi bilgilendirilir

// ---------- 1. tur: tarih ve ilaç eşleştirme ----------
for (const i of islemler) {
  i.birim = birimDuzelt(i.birim);
  if (i.parsel_no == null && i.parsel_adi_duyulan) {
    const adaylar = parselBul(i.parsel_adi_duyulan);
    if (adaylar.length === 1) {
      i.parsel_no = Number(adaylar[0].parsel_no);
      i._parselKaynak = i.parsel_adi_duyulan;
    } else if (adaylar.length > 1) {
      i._parselBelirsiz = adaylar.map((r) => parselEtiketi(r.parsel_no)).join(' mi, ') + ' mi?';
    } else {
      i._parselBilinmiyor = true;
    }
  }
  const { tarih, varsayilan } = tarihCoz(i.tarih_ifadesi);
  i._tarih = tarih;
  i._varsayilan = varsayilan;
  i.tarih = tarih ? tarih.toISODate() : null;

  if (i.ilac_adi_duyulan) {
    const r = ilacBul(i.ilac_adi_duyulan);
    i.ilac_adi_katalog = r ? r.ilac_adi : null;
    i.bekleme_suresi_gun = r ? Number(r.bekleme_suresi_gun) : null;
  }
  if (i.islem_tipi === 'ilaclama' && tarih && i.bekleme_suresi_gun != null) {
    i.guvenli_hasat = tarih.plus({ days: i.bekleme_suresi_gun }).toISODate();
  }
}

// Bir parselin en erken güvenli hasat tarihi: defterdeki onaylı ilaçlamalar + bu mesajdaki ilaçlamalar
function parselGuvenliHasat(parselNo) {
  const adaylar = [
    ...defter.map((r) => ({ parsel_no: r.parsel_no, tarih: r.tarih, ilac: r.ilac_adi })),
    ...islemler
      .filter((i) => i.islem_tipi === 'ilaclama' && i.tarih)
      .map((i) => ({ parsel_no: i.parsel_no, tarih: i.tarih, ilac: i.ilac_adi_katalog || i.ilac_adi_duyulan })),
  ];
  let enGec = null;
  const bilinmeyen = []; // Katalogda olmayan ilaçla yapılmış ilaçlamalar: bekleme süresi doğrulanamaz
  for (const a of adaylar) {
    if (Number(a.parsel_no) !== Number(parselNo)) continue;
    const r = ilacBul(a.ilac);
    if (!r) {
      bilinmeyen.push({ ilac: a.ilac || '(adı yok)', tarih: a.tarih });
      continue;
    }
    const t = DateTime.fromISO(String(a.tarih), { zone: 'Europe/Istanbul' })
      .startOf('day')
      .plus({ days: Number(r.bekleme_suresi_gun) || 0 });
    if (t.isValid && (!enGec || t > enGec.tarih)) enGec = { tarih: t, ilac: r.ilac_adi, ilaclama: a.tarih };
  }
  return { enGec, bilinmeyen };
}

// ---------- 2. tur: özet satırları ve kontroller ----------
const satirlar = islemler.map((i) => {
  const parca = [];
  const parsel =
    i.parsel_no != null ? parselEtiketi(i.parsel_no) : i.parsel_adi_duyulan ? `"${i.parsel_adi_duyulan}"` : '❔';
  parca.push(`${ETIKET[i.islem_tipi] || i.islem_tipi} – Parsel ${parsel}`);
  if (i._parselKaynak) parca.push(`   ("${i._parselKaynak}" → Parsel ${i.parsel_no} olarak anladım)`);
  if (i._parselBelirsiz) engelleyici.push(`⚠️ "${i.parsel_adi_duyulan}" birden fazla parsele uyuyor: Parsel ${i._parselBelirsiz}`);
  if (i._parselBilinmiyor) engelleyici.push(`⚠️ "${i.parsel_adi_duyulan}" hangi parsel, anlayamadım. Kayıtlı parsellerin: ${parselListesi()}.`);

  // Tarih
  if (i._varsayilan) parca.push(`   Tarih: bugün (${gg(i._tarih)}) – tarih söylenmedi`);
  else if (i._tarih) parca.push(`   Tarih: ${i.tarih_ifadesi} (${gg(i._tarih)})`);
  else {
    parca.push(`   Tarih: ${i.tarih_ifadesi} (❔ tarih anlaşılamadı)`);
    engelleyici.push(`⚠️ "${i.tarih_ifadesi}" ifadesinden tarihi çıkaramadım (ör. "dün", "pazartesi" ya da "15 Aralık" diyebilirsin).`);
  }

  // İlaç
  if (i.islem_tipi === 'ilaclama' || i.ilac_adi_duyulan) {
    if (!i.ilac_adi_duyulan) parca.push('   İlaç: ❔');
    else if (i.ilac_adi_katalog) {
      const farkli = sadelestir(i.ilac_adi_duyulan).trim() !== sadelestir(i.ilac_adi_katalog).trim();
      parca.push(`   İlaç: ${i.ilac_adi_katalog}${farkli ? ` ("${i.ilac_adi_duyulan}" olarak duydum)` : ''}`);
    } else {
      parca.push(`   İlaç: ${i.ilac_adi_duyulan} (katalogda yok)`);
      notlar.push(`⚠️ "${i.ilac_adi_duyulan}" ilaç kataloğunda yok, bekleme süresini hesaplayamadım. Lütfen ürün etiketini kontrol et.`);
    }
  }

  // Miktar
  if (i.miktar != null || ['ilaclama', 'gubreleme', 'hasat'].includes(i.islem_tipi)) {
    parca.push(`   Miktar: ${i.miktar != null ? `${sayi(i.miktar)} ${i.birim || ''}`.trim() : '❔'}`);
  }

  // Parsel kayıtlı mı?
  if (i.parsel_no != null && !KAYITLI_PARSELLER.includes(Number(i.parsel_no))) {
    engelleyici.push(`⚠️ ${i.parsel_no} numaralı parsel kayıtlı değil. Kayıtlı parsellerin: ${parselListesi()}.`);
  }

  // İlaçlama → güvenli hasat tarihi
  if (i.islem_tipi === 'ilaclama' && i.guvenli_hasat) {
    const t = DateTime.fromISO(i.guvenli_hasat, { zone: 'Europe/Istanbul' });
    parca.push(`   🛡️ En erken güvenli hasat: ${gg(t)} (bekleme süresi ${i.bekleme_suresi_gun} gün)`);
  }

  // Hasat → bekleme süresi doldu mu?
  if (i.islem_tipi === 'hasat' && i.parsel_no != null && i._tarih) {
    const { enGec: g, bilinmeyen } = parselGuvenliHasat(i.parsel_no);
    if (g && i._tarih < g.tarih) {
      i.bekleme_uyuldu = 'hayir';
      const kalan = Math.round(g.tarih.diff(i._tarih, 'days').days);
      notlar.push(
        `🚫 DİKKAT: Parsel ${i.parsel_no} için bekleme süresi DOLMADI!\n` +
        `   Son ilaçlama: ${g.ilac} (${gg(DateTime.fromISO(String(g.ilaclama)))})\n` +
        `   En erken güvenli hasat: ${gg(g.tarih)} → ${kalan} gün daha beklemelisin.\n` +
        '   (Karar destek bilgisidir; ürün etiketi esastır.)'
      );
    } else if (bilinmeyen.length) {
      // Bilinen ilaçlar açısından sorun yok ama katalogda olmayan ilaç var: "güvenli" deme
      i.bekleme_uyuldu = 'bilinmiyor';
      const liste = bilinmeyen.map((b) => `"${b.ilac}" (${gg(DateTime.fromISO(String(b.tarih)))})`).join(', ');
      notlar.push(
        `⚠️ Parsel ${i.parsel_no} için bekleme süresini doğrulayamadım: ${liste} ilaç kataloğunda yok.\n` +
        '   Hasattan önce bu ürünlerin etiketindeki bekleme süresini kontrol et.'
      );
    } else if (g) {
      i.bekleme_uyuldu = 'evet';
      parca.push(`   ✅ Bekleme süresi dolmuş (en erken güvenli hasat: ${gg(g.tarih)}).`);
    } else {
      i.bekleme_uyuldu = 'evet';
      parca.push('   ✅ Bu parselde kayıtlı bir ilaçlama yok.');
    }
  }
  return parca.join('\n');
});

// ---------- Özet ve durum ----------
let ozet;
let durum = 'yok'; // eksik | onay_bekliyor | yok
if (kayit.niyet === 'kayit' && satirlar.length > 0) {
  ozet = '📝 Anladığım:\n\n' + satirlar.join('\n\n');
  if (engelleyici.length) ozet += '\n\n' + engelleyici.join('\n');
  if (notlar.length) ozet += '\n\n' + notlar.join('\n\n');

  if (kayit.sorulacak_soru) {
    durum = 'eksik';
    ozet += `\n\n❓ ${kayit.sorulacak_soru}`;
  } else if (engelleyici.length) {
    durum = 'eksik';
    ozet += '\n\n❓ Uyarıdaki bilgiyi düzeltip tekrar söyler misin?';
  } else {
    durum = 'onay_bekliyor';
    const riskli = islemler.some((i) => i.bekleme_uyuldu === 'hayir');
    ozet += riskli ? '\n\n💾 Bu uyarıya rağmen kaydedeyim mi?' : '\n\n💾 Kaydedeyim mi?';
  }
} else if (kayit.niyet === 'soru') {
  ozet = '🔎 Bunu bir soru olarak anladım. Sorgulama özelliği yakında eklenecek.';
} else if (kayit.niyet === 'duzeltme') {
  ozet = '✏️ Bunu bir düzeltme olarak anladım. Düzeltme özelliği yakında eklenecek.';
} else {
  ozet =
    '👋 Merhaba! Tarlada yaptığın işi sesli ya da yazılı anlatabilirsin.\n' +
    'Örnek: "Bugün 2 numaralı parsele 500 gram TEST-A attım."';
}

// Geçici alanları temizle (hafızaya yalnızca düz veri yazılsın)
for (const i of islemler) { delete i._tarih; delete i._varsayilan; delete i._parselKaynak; delete i._parselBelirsiz; delete i._parselBilinmiyor; }

const kayitJson = JSON.stringify({
  ...kayit,
  islemler,
  birikmis_metin: girdi.ajan_metni,
  kaynak: girdi.kaynak,
});

return {
  json: {
    ...kayit,
    islemler,
    ham_metin: girdi.ham_metin,
    kaynak: girdi.kaynak,
    chat_id: girdi.chat_id,
    birikmis_metin: girdi.ajan_metni,
    kayit_json: kayitJson,
    uyarilar: engelleyici,
    notlar,
    durum,
    hafizaya_yaz: durum === 'eksik' || durum === 'onay_bekliyor',
    ozet,
  },
};
