// n8n Code düğümü: "Sayfayi olustur"   (iş akışı: 04 - Parti Sayfasi)
// Mod: Run Once for All Items  |  Dil: JavaScript
//
// Görevi: QR okutulunca açılan "Ürün Pasaportu" web sayfasının HTML'ini üretmek.
//
// Girdiler (düğüm adlarıyla okunur):
//   Partiyi bul    → islemler tablosunda parti_no'su eşleşen hasat satırı (yoksa boş öğe)
//   Gecmisi topla  → aynı çiftçinin tüm kayıtları (tek listede: json.gecmis)
//   Parsel topla   → parseller tablosu (tek listede: json.parseller)
//
// Çıktı: { html, bulundu }
//
// Güvenlik: Sayfa herkese açık. chat_id, ham metin gibi kişisel bilgiler gösterilmez;
// tüm metinler HTML'e kaçış karakterleriyle (escape) yazılır.
//
// Sürüm: v2 (21.12.2026)
//   v2 – Ürün ve parsel adı "parseller" tablosundan (Parsel topla).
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
const PARSEL = Object.fromEntries(PARSEL_TABLOSU.map((r) => [Number(r.parsel_no), r]));
const buyukHarf = (t) => (t ? t.charAt(0).toLocaleUpperCase('tr-TR') + t.slice(1) : t);
const GECMIS_GUN = 180; // Hasattan önceki kaç günlük işlem gösterilsin

const parti = $('Partiyi bul').first().json || {};
const gecmis = ($('Gecmisi topla').first().json.gecmis || []).filter((r) => r && r.id != null);

const kac = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const tarihYaz = (iso) => {
  const t = DateTime.fromISO(String(iso || ''), { zone: 'Europe/Istanbul' });
  return t.isValid ? t.setLocale('tr').toFormat('d LLLL yyyy') : '—';
};
const miktarYaz = (m, b) => (m != null && m !== '' ? `${Number(m).toLocaleString('tr-TR')} ${kac(b || '')}`.trim() : '');

const STIL = `
  *{box-sizing:border-box} body{margin:0;font-family:-apple-system,Segoe UI,Roboto,sans-serif;background:#f4f1e8;color:#2d2a22}
  .kap{max-width:560px;margin:0 auto;padding:20px 16px 40px}
  .ust{display:flex;align-items:center;gap:10px;margin-bottom:14px}
  .logo{width:44px;height:44px;border-radius:12px;background:#f4a261;display:grid;place-items:center;font-size:24px}
  .ust h1{font-size:18px;margin:0} .ust p{margin:0;font-size:12px;color:#7a715e}
  .kart{background:#fff;border-radius:16px;padding:18px;margin-bottom:14px;box-shadow:0 2px 10px rgba(80,60,20,.07)}
  .urun{font-size:26px;font-weight:700;margin:0 0 4px} .parti{font-family:ui-monospace,Consolas,monospace;font-size:13px;color:#7a715e}
  .izgara{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:14px}
  .kutu{background:#f8f6f0;border-radius:10px;padding:10px} .kutu b{display:block;font-size:11px;color:#7a715e;font-weight:600;text-transform:uppercase;letter-spacing:.04em}
  .kutu span{font-size:15px;font-weight:600}
  .rozet{border-radius:12px;padding:14px;font-weight:600;display:flex;gap:10px;align-items:flex-start}
  .rozet small{display:block;font-weight:400;font-size:13px;margin-top:3px}
  .yesil{background:#e6f4e1;color:#2f6b1f} .kirmizi{background:#fde8e6;color:#a1271b} .sari{background:#fff4d6;color:#8a5a00} .gri{background:#eee;color:#555}
  h2{font-size:15px;margin:0 0 10px}
  .olay{display:flex;gap:12px;padding:10px 0;border-top:1px solid #f0ece2} .olay:first-of-type{border-top:0}
  .ikon{font-size:20px;width:28px;text-align:center} .olay .t{font-size:12px;color:#7a715e} .olay .a{font-weight:600}
  .olay .d{font-size:13px;color:#4a4536}
  .bos{color:#7a715e;font-size:14px}
  .qr{text-align:center} .qr img{width:160px;height:160px}
  .not{font-size:12px;color:#7a715e;line-height:1.5;text-align:center;margin-top:18px}
`;

function sayfa(govde, baslik) {
  return `<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${kac(baslik)}</title><style>${STIL}</style></head>
<body><div class="kap">
<div class="ust"><div class="logo">🌾</div><div><h1>Tarla Defteri</h1><p>Ürün Pasaportu · tarladan sofraya</p></div></div>
${govde}
<p class="not">Bu sayfa, üreticinin sesli/yazılı beyanlarından otomatik tutulan kayıtlarla üretilmiştir.<br>
Karar destek amaçlıdır; resmi belge değildir. Bekleme süreleri için ürün etiketi esastır.<br>
Prototip · Tarla Defteri ders projesi</p>
</div></body></html>`;
}

// ---- Parti bulunamadı ----
if (!parti.parti_no) {
  const html = sayfa(
    `<div class="kart"><p class="urun">Parti bulunamadı</p>
     <p class="bos">QR kodundaki parti numarası kayıtlarda yok ya da hatalı. Etiketi kontrol edin.</p></div>`,
    'Parti bulunamadı'
  );
  return [{ json: { html, bulundu: false } }];
}

// ---- Rozet: bekleme süresi durumu ----
const ROZET = {
  evet: ['yesil', '✅', 'Bekleme sürelerine uyuldu', 'Hasat, kayıtlı ilaçlamaların bekleme süreleri dolduktan sonra yapıldı.'],
  hayir: ['kirmizi', '🚫', 'Bekleme süresi dolmadan hasat edildi', 'Üretici, sistem uyarısına rağmen hasadı kaydetti.'],
  bilinmiyor: ['sari', '⚠️', 'Bekleme süresi doğrulanamadı', 'Parselde kataloğumuzda bulunmayan bir ürün kullanılmış.'],
};
const [renk, ikon, rozetBaslik, rozetAciklama] =
  ROZET[parti.bekleme_uyuldu] || ['gri', '❔', 'Bekleme süresi bilgisi yok', 'Bu kayıt için kontrol yapılmamış.'];

// ---- Parsel geçmişi: bu hasattan önceki işlemler ----
const hasatT = DateTime.fromISO(String(parti.tarih), { zone: 'Europe/Istanbul' });
const IKON = { ilaclama: '🧪', gubreleme: '🌱', sulama: '💧', hasat: '🧺', diger: '📌' };
const AD = { ilaclama: 'İlaçlama', gubreleme: 'Gübreleme', sulama: 'Sulama', hasat: 'Hasat', diger: 'Diğer' };

const olaylar = gecmis
  .filter((r) => Number(r.parsel_no) === Number(parti.parsel_no))
  .filter((r) => r.islem_tipi !== 'hasat' || r.parti_no === parti.parti_no)
  .filter((r) => {
    const t = DateTime.fromISO(String(r.tarih), { zone: 'Europe/Istanbul' });
    return t.isValid && hasatT.isValid && t <= hasatT && hasatT.diff(t, 'days').days <= GECMIS_GUN;
  })
  .sort((a, b) => String(b.tarih).localeCompare(String(a.tarih)) || (b.id - a.id));

const olayHtml = olaylar.length
  ? olaylar
      .map((r) => {
        const detay = [];
        if (r.ilac_adi) detay.push(`Ürün: ${kac(r.ilac_adi)}`);
        const m = miktarYaz(r.miktar, r.birim);
        if (m) detay.push(`Miktar: ${m}`);
        if (r.islem_tipi === 'ilaclama' && r.guvenli_hasat) detay.push(`En erken güvenli hasat: ${tarihYaz(r.guvenli_hasat)}`);
        if (r.islem_tipi === 'ilaclama' && r.ilac_adi && !r.guvenli_hasat) detay.push('Bekleme süresi katalogda yok');
        return `<div class="olay"><div class="ikon">${IKON[r.islem_tipi] || '📌'}</div><div>
          <div class="t">${tarihYaz(r.tarih)}</div>
          <div class="a">${AD[r.islem_tipi] || kac(r.islem_tipi)}</div>
          ${detay.length ? `<div class="d">${detay.join(' · ')}</div>` : ''}</div></div>`;
      })
      .join('')
  : '<p class="bos">Bu parsel için son 6 ayda kayıtlı işlem yok.</p>';

const parselBilgi = PARSEL[Number(parti.parsel_no)] || {};
const urun = buyukHarf(parselBilgi.urun) || 'Ürün';
const link = `https://rift-reaction-oil.ngrok-free.dev/webhook/parti?no=${encodeURIComponent(parti.parti_no)}`;
const qr = 'https://api.qrserver.com/v1/create-qr-code/?size=320x320&margin=10&data=' + encodeURIComponent(link);

const govde = `
<div class="kart">
  <p class="urun">${kac(urun)}</p>
  <div class="parti">Parti: ${kac(parti.parti_no)}</div>
  <div class="izgara">
    <div class="kutu"><b>Hasat tarihi</b><span>${tarihYaz(parti.tarih)}</span></div>
    <div class="kutu"><b>Miktar</b><span>${miktarYaz(parti.miktar, parti.birim) || '—'}</span></div>
    <div class="kutu"><b>Parsel</b><span>${kac(parti.parsel_no)}${parselBilgi.parsel_adi ? ` – ${kac(parselBilgi.parsel_adi)}` : ' numaralı parsel'}</span></div>
    <div class="kutu"><b>Kayıt</b><span>${parti.kaynak === 'ses' ? '🎙️ Sesli beyan' : '⌨️ Yazılı beyan'}</span></div>
  </div>
</div>
<div class="rozet ${renk}"><div>${ikon}</div><div>${rozetBaslik}<small>${rozetAciklama}</small></div></div>
<div class="kart" style="margin-top:14px"><h2>📖 Parsel geçmişi (hasattan önceki 6 ay)</h2>${olayHtml}</div>
<div class="kart qr"><img src="${qr}" alt="Parti QR kodu"><div class="parti">${kac(parti.parti_no)}</div></div>`;

return [{ json: { html: sayfa(govde, `${urun} – ${parti.parti_no}`), bulundu: true } }];
