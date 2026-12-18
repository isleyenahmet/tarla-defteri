// n8n Code düğümü: "Kaydi coz ve ozetle"
// Mod: Run Once for Each Item  |  Dil: JavaScript
//
// Görevi: Ayrıştırıcı Ajan'ın (Gemini) cevabındaki JSON'u çözmek, kodla doğrulamak
// ve çiftçiye gönderilecek okunaklı özeti hazırlamak.
// Tasarım kuralı: LLM hesap yapmaz. Doğrulama ve biçimlendirme burada, kodla yapılır.
//
// Sürüm: v2.1 (18.12.2026)
//   v2.1 – Sağlam JSON çözme: tüm cevap parçaları birleştiriliyor, ilk "{" ile son "}" arası alınıyor.
//   v2.0 – Konuşma hafızası: girdi artık "Karar ver" düğümünden geliyor. Çıktıya
//          durum (eksik / onay_bekliyor / yok / hata), hafizaya_yaz, birikmis_metin,
//          kayit_json ve chat_id eklendi. Bilgiler tamamsa "💾 Kaydedeyim mi?" sorulur.
//   v1.2 – "bugün", "dün", "pazartesi", "3 gün önce", "15 Aralık", "15.12" gibi ifadeler kodla gerçek tarihe
//          çevriliyor ve özette parantez içinde gösteriliyor: "dün (16.12.2026)".
//          Her işleme "tarih" alanı (yyyy-MM-dd) eklendi.
//   v1.1 – Uyarı varken "bilgiler tam" denmesi düzeltildi; miktar Türkçe biçimde (0,5).
//   v1   – İlk sürüm.

// Şimdilik sabit; 2.4 adımında Google Sheets "parseller" sayfasından okunacak.
const KAYITLI_PARSELLER = [1, 2, 3];

const ETIKET = {
  ilaclama: '🧪 İlaçlama',
  gubreleme: '🌱 Gübreleme',
  sulama: '💧 Sulama',
  hasat: '🧺 Hasat',
  diger: '📌 Diğer',
};

// ---------- Tarih çözümleme (LLM değil, kod hesaplar) ----------
// Sunucu saat diliminden bağımsız olsun diye Türkiye saatiyle çalışıyoruz.
const BUGUN = DateTime.now().setZone('Europe/Istanbul').startOf('day');

const GUNLER = [
  // Uzun adlar önce: "cumartesi" "cuma"dan, "pazartesi" "pazar"dan önce denenmeli
  ['cumartesi', 6], ['pazartesi', 1], ['carsamba', 3], ['persembe', 4],
  ['sali', 2], ['cuma', 5], ['pazar', 7],
];
const SAYILAR = {
  bir: 1, iki: 2, uc: 3, dort: 4, bes: 5, alti: 6, yedi: 7, sekiz: 8, dokuz: 9, on: 10,
};

function sadelestir(metin) {
  return String(metin)
    .toLocaleLowerCase('tr-TR')
    .replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ı/g, 'i')
    .replace(/ö/g, 'o').replace(/ş/g, 's').replace(/ü/g, 'u');
}

// Döner: { tarih: DateTime | null, varsayilan: boolean }
function tarihCoz(ifade) {
  if (ifade == null || String(ifade).trim() === '') {
    return { tarih: BUGUN, varsayilan: true };
  }
  const s = sadelestir(ifade);

  if (/(evvelsi|onceki) gun/.test(s)) return { tarih: BUGUN.minus({ days: 2 }), varsayilan: false };
  if (/\bdun\b/.test(s)) return { tarih: BUGUN.minus({ days: 1 }), varsayilan: false };
  if (/\byarin\b/.test(s)) return { tarih: BUGUN.plus({ days: 1 }), varsayilan: false };

  // "3 gün önce", "üç gün önce"
  const once = s.match(/(\d+|bir|iki|uc|dort|bes|alti|yedi|sekiz|dokuz|on)\s+gun\s+once/);
  if (once) {
    const n = /\d+/.test(once[1]) ? Number(once[1]) : SAYILAR[once[1]];
    return { tarih: BUGUN.minus({ days: n }), varsayilan: false };
  }

  // Açık tarih: "15 Aralık", "15 aralik 2026", "15.12", "15/12/2026"
  const AYLAR = ['ocak', 'subat', 'mart', 'nisan', 'mayis', 'haziran', 'temmuz',
    'agustos', 'eylul', 'ekim', 'kasim', 'aralik'];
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

  // Gün adı: "pazartesi", "geçen salı" → geçmişteki en yakın o gün
  for (const [ad, no] of GUNLER) {
    if (s.includes(ad)) {
      let fark = (BUGUN.weekday - no + 7) % 7;
      if (fark === 0 && s.includes('gecen')) fark = 7;
      return { tarih: BUGUN.minus({ days: fark }), varsayilan: false };
    }
  }

  // "bugün", "bu sabah", "sabah", "öğlen", "akşam", "az önce" → bugün
  // \bgece\b: "geçen" kelimesindeki "gece" ile karışmasın
  if (/(bugun|sabah|ogle|aksam|\bgece\b|az once|simdi|demin)/.test(s)) {
    return { tarih: BUGUN, varsayilan: false };
  }

  return { tarih: null, varsayilan: false }; // anlaşılamadı
}

// "Karar ver" düğümünden: son mesaj, birikmiş metin (ajan_metni), chat_id, kaynak
const girdi = $('Karar ver').first().json;

// Gemini cevabını bul. Cevap birden fazla parçaya bölünebildiği için tüm parçaları birleştiriyoruz
// (n8n sürümüne göre alan adı da değişebilir).
const parcalar = Array.isArray($json?.content?.parts) ? $json.content.parts : [];
const cevap =
  parcalar.map((p) => p?.text || '').join('\n').trim() ||
  $json?.text ||
  (typeof $json?.content === 'string' ? $json.content : '');

// Cevaptan yalnızca JSON kısmını al: ilk "{" ile son "}" arası.
// Böylece "JSON: {...}", ```json ... ``` ya da baştaki/sondaki açıklamalar sorun olmaz.
let kayit;
try {
  const metin = String(cevap);
  const ilk = metin.indexOf('{');
  const son = metin.lastIndexOf('}');
  const temiz = ilk >= 0 && son > ilk ? metin.slice(ilk, son + 1) : metin;
  kayit = JSON.parse(temiz);
} catch (e) {
  return {
    json: {
      hata: true,
      ham_metin: girdi.ham_metin,
      kaynak: girdi.kaynak,
      chat_id: girdi.chat_id,
      ham_cevap: cevap,
      durum: 'hata',
      hafizaya_yaz: false, // Hafızadaki yarım kayda dokunma
      ozet: '⚠️ Mesajını tam anlayamadım. Biraz daha açık şekilde tekrar söyler misin?',
    },
  };
}

const islemler = Array.isArray(kayit.islemler) ? kayit.islemler : [];
const uyarilar = [];

const satirlar = islemler.map((i) => {
  const parca = [];
  const parsel =
    i.parsel_no != null
      ? String(i.parsel_no)
      : i.parsel_adi_duyulan
        ? `"${i.parsel_adi_duyulan}"`
        : '❔';
  parca.push(`${ETIKET[i.islem_tipi] || i.islem_tipi} – Parsel ${parsel}`);
  const { tarih, varsayilan } = tarihCoz(i.tarih_ifadesi);
  i.tarih = tarih ? tarih.toISODate() : null; // Sheets'e yazılacak biçim: 2026-12-17
  const gosterim = tarih ? tarih.toFormat('dd.MM.yyyy') : null;
  if (varsayilan) {
    parca.push(`   Tarih: bugün (${gosterim}) – tarih söylenmedi`);
  } else if (tarih) {
    parca.push(`   Tarih: ${i.tarih_ifadesi} (${gosterim})`);
  } else {
    parca.push(`   Tarih: ${i.tarih_ifadesi} (❔ tarih anlaşılamadı)`);
    uyarilar.push(`⚠️ "${i.tarih_ifadesi}" ifadesinden tarihi çıkaramadım (ör. "dün", "pazartesi" ya da "15 Aralık" diyebilirsin).`);
  }

  if (i.islem_tipi === 'ilaclama' || i.ilac_adi_duyulan) {
    parca.push(`   İlaç: ${i.ilac_adi_duyulan || '❔'}`);
  }
  if (i.miktar != null || ['ilaclama', 'gubreleme'].includes(i.islem_tipi)) {
    // Türkçe sayı biçimi: 0.5 → "0,5"
    const miktarYazi =
      i.miktar != null
        ? `${Number(i.miktar).toLocaleString('tr-TR')} ${i.birim || ''}`.trim()
        : '❔';
    parca.push(`   Miktar: ${miktarYazi}`);
  }

  // Kodla doğrulama: parsel kayıtlı mı?
  if (i.parsel_no != null && !KAYITLI_PARSELLER.includes(Number(i.parsel_no))) {
    uyarilar.push(`⚠️ ${i.parsel_no} numaralı parsel kayıtlı değil. Kayıtlı parsellerin: ${KAYITLI_PARSELLER.join(', ')}.`);
  }
  return parca.join('\n');
});

let ozet;
let durum = 'yok'; // eksik | onay_bekliyor | yok
if (kayit.niyet === 'kayit' && satirlar.length > 0) {
  ozet = '📝 Anladığım:\n\n' + satirlar.join('\n\n');
  if (uyarilar.length) ozet += '\n\n' + uyarilar.join('\n');

  // Kodla karar: uyarı varsa kayıt tam sayılmaz (v1.1 düzeltmesi)
  if (kayit.sorulacak_soru) {
    durum = 'eksik';
    ozet += `\n\n❓ ${kayit.sorulacak_soru}`;
  } else if (uyarilar.length) {
    durum = 'eksik';
    ozet += '\n\n❓ Uyarıdaki bilgiyi düzeltip tekrar söyler misin?';
  } else {
    durum = 'onay_bekliyor';
    ozet += '\n\n💾 Kaydedeyim mi?';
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

// Hafızaya yazılacak tam kayıt (tarih alanları dahil)
const kayitJson = JSON.stringify({
  ...kayit,
  islemler,
  birikmis_metin: girdi.ajan_metni,
  kaynak: girdi.kaynak,
});

return {
  json: {
    ...kayit,
    ham_metin: girdi.ham_metin,
    kaynak: girdi.kaynak,
    chat_id: girdi.chat_id,
    birikmis_metin: girdi.ajan_metni,
    kayit_json: kayitJson,
    uyarilar,
    durum,
    hafizaya_yaz: durum === 'eksik' || durum === 'onay_bekliyor',
    ozet,
  },
};
