// n8n Code düğümü: "QR hazirla"   (iş akışı: 02 - Tarla Asistani, onayla yolu)
// Mod: Run Once for All Items  |  Dil: JavaScript
//
// Görevi: Az önce deftere yazılan hasat kayıtları için parti sayfasının adresini ve
// QR kod resminin adresini hazırlamak. Hasat yoksa hiçbir şey döndürmez (QR gönderilmez).
//
// QR resmi goQR (api.qrserver.com) ile üretilir: ücretsiz, anahtar gerektirmez.
//
// Sürüm: v1 (19.12.2026)

// ngrok sabit adresin (N8N_WEBHOOK_URL ile aynı). Adres değişirse yalnızca burayı güncelle.
const SITE = 'https://SENIN-ALAN-ADIN.ngrok-free.dev';  // <- kendi ngrok/sunucu adresini yaz

const hasatlar = $('Kayitlari hazirla')
  .all()
  .map((i) => i.json)
  .filter((r) => r.islem_tipi === 'hasat' && r.parti_no);

return hasatlar.map((r) => {
  const link = `${SITE}/webhook/parti?no=${encodeURIComponent(r.parti_no)}`;
  const qr =
    'https://api.qrserver.com/v1/create-qr-code/?size=600x600&margin=20&data=' +
    encodeURIComponent(link);
  const miktar = r.miktar != null ? ` – ${Number(r.miktar).toLocaleString('tr-TR')} ${r.birim || ''}`.trimEnd() : '';
  const durum =
    r.bekleme_uyuldu === 'hayir'
      ? '🚫 Bekleme süresi dolmadan hasat edildi'
      : r.bekleme_uyuldu === 'bilinmiyor'
        ? '⚠️ Bekleme süresi doğrulanamadı'
        : '✅ Bekleme sürelerine uyuldu';
  return {
    json: {
      chat_id: r.chat_id,
      parti_no: r.parti_no,
      link,
      qr,
      aciklama:
        `📦 Parti: ${r.parti_no}\n` +
        `🧺 Parsel ${r.parsel_no}${miktar}\n` +
        `${durum}\n\n` +
        `Bu QR'ı kasaya/etikete yapıştır. Okutan kişi ürünün tarla geçmişini görür:\n${link}`,
    },
  };
});
