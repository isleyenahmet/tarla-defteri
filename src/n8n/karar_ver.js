// n8n Code düğümü: "Karar ver"
// Mod: Run Once for All Items  |  Dil: JavaScript
//
// Görevi: Botun kısa süreli hafızasına ("bekleyen" tablosu) bakıp gelen mesajla ne
// yapılacağına karar vermek. LLM kullanılmaz; karar tamamen kodla verilir.
//
// Rotalar:
//   ayristir → mesaj Ayrıştırıcı Ajan'a gider (yarım kayıt varsa önceki metinle birleştirilir)
//   onayla   → onay bekleyen kayıt var ve çiftçi "evet" dedi → deftere yaz
//   iptal    → yarım/onay bekleyen kayıt var ve çiftçi "hayır / iptal" dedi → hafızayı sil
//   bilgi    → çiftçi "evet/hayır" dedi ama bekleyen kayıt yok
//
// Sürüm: v1 (18.12.2026)

const ZAMAN_ASIMI_DK = 30; // Bu kadar dakikadan eski yarım kayıt unutulur

const girdi = $('Metni hazirla').first().json;
const chatId = String($('Telegram Trigger').first().json.message.chat.id);
const metin = String(girdi.ham_metin || '').trim();

// "Hafizayi oku" düğümünün çıktısı: bu sohbete ait bekleyen satır(lar).
// "Always Output Data" açık olduğu için kayıt yoksa boş bir öğe gelir; onu ayıklıyoruz.
const satirlar = $input
  .all()
  .map((i) => i.json)
  .filter((r) => r && r.id != null)
  .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));

let bekleyen = satirlar[0] || null;
let zamanAsimi = false;
if (bekleyen) {
  const yasDk = (Date.now() - new Date(bekleyen.updatedAt).getTime()) / 60000;
  if (yasDk > ZAMAN_ASIMI_DK) {
    zamanAsimi = true;
    bekleyen = null; // Eski yarım kayıt yok sayılır; yeni mesaj sıfırdan değerlendirilir
  }
}

// Türkçe karakterleri ve emojileri sadeleştir: "✅ Evet" → "evet"
const sade = metin
  .toLocaleLowerCase('tr-TR')
  .replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ı/g, 'i')
  .replace(/ö/g, 'o').replace(/ş/g, 's').replace(/ü/g, 'u')
  .replace(/[^a-z0-9\s]/g, ' ')
  .replace(/\s+/g, ' ')
  .trim();
const kelimeSayisi = sade ? sade.split(' ').length : 0;
const kisa = kelimeSayisi > 0 && kelimeSayisi <= 3 && !/\d/.test(sade);

const EVET = /\b(evet|tamam|kaydet|onayla|onayliyorum|olur|dogru|aynen)\b/;
const HAYIR = /\b(hayir|iptal|vazgec|vazgectim|kaydetme|sil)\b/;

const evetMi = kisa && EVET.test(sade) && !HAYIR.test(sade);
const hayirMi = kisa && HAYIR.test(sade);

let rota;
let ajanMetni = metin;

if (bekleyen && bekleyen.durum === 'onay_bekliyor' && evetMi) {
  rota = 'onayla';
} else if (bekleyen && hayirMi) {
  rota = 'iptal';
} else if (!bekleyen && (evetMi || hayirMi)) {
  rota = 'bilgi';
} else if (bekleyen) {
  // Yarım ya da onay bekleyen kayıt + yeni mesaj = birlikte yeniden ayrıştır.
  // (Ör. "3'e steril attım" + "yarım kilo"  ya da  "... 3'e attım" + "yok 2 numaraydı")
  rota = 'ayristir';
  ajanMetni = `${bekleyen.birikmis_metin}\n${metin}`;
} else {
  rota = 'ayristir';
}

return [
  {
    json: {
      rota,
      chat_id: chatId,
      ham_metin: metin,
      kaynak: girdi.kaynak,
      ajan_metni: ajanMetni,
      bekleyen_var: Boolean(bekleyen),
      bekleyen_durum: bekleyen ? bekleyen.durum : null,
      bekleyen_kayit_json: bekleyen ? bekleyen.kayit_json : null,
      zaman_asimi: zamanAsimi,
    },
  },
];
