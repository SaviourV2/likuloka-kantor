// The Dompet bot's menu: what Kevin and Mey can send, and what each kind of input is for. /menu (also /start,
// /bantuan) shows an overview with buttons; each button opens one section in the same message (m:<section>), and
// the quick buttons run a report (q:<query>). In private chats a small keyboard under the text box stays visible.

/** Sections of the menu. `kevin` marks what only Kevin can record. Text is Telegram HTML. */
export const SECTIONS = {
  catat: {
    button: '📝 Catat lewat teks',
    text: () => `📝 <b>Catat lewat teks</b>
Tulis seperti chat biasa; tanggal, toko dan pos dibaca otomatis.

<b>Pengeluaran</b>
• <code>makan siang babi guling 45rb</code>
• <code>gojek 23k kemarin</code>
• <code>listrik 450rb</code> · <code>bensin 50rb cash</code>
• Banyak sekaligus: <code>kopi 25rb, parkir 5rb, roti 18rb</code>

<b>Pemasukan</b>
• <code>gaji masuk 15jt ke BCA</code> · <code>dapat transfer 500rb dari klien</code>

<b>Angka</b>: 25rb = 25k = 25.000 · 1,5jt = 1.500.000 · 2M = 2 miliar
<b>Tanggal</b>: tanpa tanggal = hari ini; bisa "kemarin", "senin", "tgl 3".`,
  },
  foto: {
    button: '📸 Foto & file',
    text: who => `📸 <b>Foto, screenshot & file</b>
Kirim sebagai foto atau file; boleh tambah keterangan (mis. "ini bersama", "kemarin").

<b>Pengeluaran & pemasukan</b>
• Struk / nota belanja, restoran, apotek → 1 catatan total
• Screenshot mutasi m-banking (BCA, Mandiri, BRI, BNI, Jago, SeaBank …) → tiap baris dicatat
• Riwayat e-wallet (GoPay, OVO, DANA, ShopeePay) dan Gojek / Grab
• Invoice / tagihan (listrik, internet, sekolah, langganan)
• PDF e-statement / rekening koran (maks 15 MB)
${who === 'mey' ? '' : `
<b>Kevin saja</b>
• Bukti beli / jual Bitcoin (Indodax, Pintu, Tokocrypto, Binance, Reku)
• Bukti penempatan deposito, reksa dana, SBN / obligasi
`}
<b>Tidak dicatat</b> (dilaporkan sebagai "dilewati"): transfer antar rekening sendiri atau antara Kevin & Mey, top-up e-wallet, bayar tagihan kartu kredit, tarik tunai, mata uang asing.
Tips: satu halaman per foto, potong bagian yang tidak perlu.`,
  },
  bersama: {
    button: '👥 Bersama atau sendiri',
    text: () => `👥 <b>Bersama atau sendiri</b>
Setiap pos punya pemilik: 👥 <b>Bersama</b>, <b>Kevin</b> atau <b>Mey</b>.

• Di <b>grup</b> maupun <b>chat pribadi</b>: pengeluaran masuk pos <b>pengirimnya</b> (pesan Kevin → pos Kevin, pesan Mey → pos Mey).
• Masuk 👥 Bersama kalau untuk berdua: ditulis <code>bersama</code>, <code>berdua</code>, <code>kita</code>, <code>patungan</code>, atau kebutuhan rumah yang cocok dengan pos bersama (mis. 🏡 Rumah). Contoh: <code>galon 20rb</code>, <code>belanja dapur berdua 320rb</code>.
• Dicatat bersama dari chat pribadi? Grup diberi tahu.
• Pengeluaran bersama satu kantong (tidak dihitung siapa utang siapa).
• Kevin dan Mey bisa melihat semua catatan; Bitcoin, investasi dan portofolio khusus Kevin.
• Salah masuk? Tekan 🏷 Ganti pos di bawah catatan.`,
  },
  pos: {
    button: '🏷 Pos & budget',
    text: () => `🏷 <b>Pos & budget</b>
Pos = kategori pengeluaran dengan ritme <b>harian</b>, <b>mingguan</b> atau <b>bulanan</b>, dan budget per ritme itu.

• <code>buat pos Kopi harian budget 50rb</code>
• <code>budget makan 150rb sehari</code>
• <code>buat pos Belanja dapur bersama mingguan 1jt</code>
• <code>budget langganan 300rb sebulan</code>

Peringatan muncul di 80% (⚠️) dan saat lewat budget (⛔). Lihat semua: /pos.
Pos baru juga dibuat otomatis kalau tidak ada yang cocok.`,
  },
  laporan: {
    button: '📊 Laporan & perintah',
    text: who => `📊 <b>Laporan & perintah</b>
/hari: pengeluaran hari ini per pos dan per orang
/minggu: minggu ini (sejak Senin), dibanding minggu lalu
/bulan: bulan ini, perkiraan akhir bulan, dibanding bulan lalu
/pos: semua pos dan sisa budget
/btc: harga Bitcoin${who === 'mey' ? '' : ' dan portofolio Kevin'}
/ihsg: IHSG hari ini
${who === 'mey' ? '' : `/bunga: bunga investasi hari ini (Kevin)
/porto: total portofolio (Kevin)
`}/rekap: rekap lengkap sekarang
/batal: hapus catatan terakhirku
/menu: menu ini

Bisa juga bertanya biasa: <code>minggu ini habis berapa?</code>, <code>sisa budget makan?</code>
Rekap otomatis tiap malam 21:00 WITA di chat pribadi.`,
  },
  btc: {
    button: '₿ Bitcoin & investasi',
    kevin: true,
    text: who => who === 'mey' ? `₿ <b>Bitcoin & investasi</b>
Khusus Kevin. Mey bisa melihat harga Bitcoin (/btc) dan IHSG (/ihsg).` : `₿ <b>Bitcoin & investasi</b> (khusus Kevin)

<b>Bitcoin</b>
• <code>beli btc 0,002 seharga 3,1jt</code> · <code>jual btc 0,001 dapat 1,6jt</code>
• Screenshot bukti beli / jual dari exchange
→ saldo BTC, modal rata-rata, nilai sekarang, untung / rugi

<b>Investasi berbunga</b>
• <code>deposito BCA 50jt 4,5% 6 bulan mulai 1 nov</code>
• <code>reksa dana pasar uang 25jt 5,2%</code>
• <code>ORI027 100jt 6,3% jatuh tempo 15 maret 2029</code>
→ bunga bersih per hari (setelah pajak), total terkumpul, jatuh tempo

Lihat: /btc /bunga /porto`,
  },
  notif: {
    button: '🔔 Notifikasi otomatis',
    text: () => `🔔 <b>Notifikasi otomatis dari HP</b>
Shortcut di iPhone bisa meneruskan notifikasi pembayaran (GoPay, DANA, BCA, ShopeePay, SMS bank, e-mail bukti transaksi, Wallet) ke Dompet.

• Bot lalu bertanya di chat pribadi: <b>masuk pos mana?</b> Pilih pos (termasuk 👥 Bersama), atau <b>Abaikan</b> untuk top-up / transfer ke rekening sendiri.
• Tidak ada yang tercatat sebelum dipilih: memilih pos sendiri adalah bagian dari refleksi.
• Promo, kode OTP dan notifikasi login diabaikan otomatis.
• /notif: tampilkan lagi yang belum diberi pos. Rekap malam juga mengingatkan.
• Alamat Shortcut dibuat Kevin di halaman Dompet (tab Bot Telegram), satu untuk Kevin dan satu untuk Mey.`,
  },
  koreksi: {
    button: '✏️ Koreksi & hapus',
    text: who => `✏️ <b>Koreksi & hapus</b>
• 🗑 di bawah catatan: hapus catatan itu
• 🏷 Ganti pos: pindahkan ke pos lain (juga dari / ke 👥 Bersama)
• /batal: hapus semua yang tercatat dari pesan terakhirku
• Salah jumlah? Hapus lalu kirim ulang.${who === 'mey' ? '' : `
• Ubah apa saja, pos, budget, unduh CSV: halaman Dompet di kantor.likuloka.com/dompet (Kevin)`}`,
  },
};

const QUICK = [[['📅 Hari ini', 'today'], ['🗓 Minggu ini', 'week'], ['📆 Bulan ini', 'month']], [['🏷 Pos', 'pos'], ['₿ BTC', 'btc'], ['📈 IHSG', 'ihsg']], [['🌙 Rekap', 'rekap']]];

/** The overview message: what can be sent, with a button per section and quick report buttons. */
export function menuMessage(who) {
  const keys = Object.keys(SECTIONS), rows = [];
  for (let i = 0; i < keys.length; i += 2) rows.push(keys.slice(i, i + 2).map(k => ({ text: SECTIONS[k].button, callback_data: 'm:' + k })));
  const quick = QUICK.map(r => r.map(([text, q]) => ({ text, callback_data: 'q:' + q })));
  return {
    text: `👛 <b>Menu Dompet${who === 'group' ? ' bersama' : ''}</b>
Kirim teks, foto struk / screenshot, atau PDF. Pilih bagian di bawah untuk contoh lengkap:

📝 Teks: pengeluaran, pemasukan, banyak sekaligus
📸 Foto & file: struk, mutasi bank, e-wallet, PDF
👥 Bersama atau sendiri: pos siapa yang dipakai
🏷 Pos & budget: buat pos, atur budget
📊 Laporan: /hari /minggu /bulan /pos /rekap
₿ Bitcoin & investasi${who === 'mey' ? ' (khusus Kevin)' : ''}
🔔 Notifikasi otomatis dari HP: /notif
✏️ Koreksi: hapus, ganti pos, /batal

Laporan cepat:`,
    reply_markup: { inline_keyboard: [...rows, ...quick] },
  };
}

/** One section with a button back to the overview. */
export function sectionMessage(key, who) {
  const s = SECTIONS[key];
  if (!s) return null;
  return { text: s.text(who), reply_markup: { inline_keyboard: [[{ text: '⬅️ Menu', callback_data: 'm:home' }]] } };
}

// Keyboard under the text box in private chats, so the menu and the daily reports are one tap away.
export const KEYBOARD = { keyboard: [[{ text: '📋 Menu' }, { text: '📅 Hari ini' }], [{ text: '🗓 Minggu ini' }, { text: '📆 Bulan ini' }]], resize_keyboard: true, is_persistent: true };
/** Text of a keyboard button → the command it stands for. */
export const KEYBOARD_COMMANDS = { '📋 Menu': 'menu', '📅 Hari ini': 'hari', '🗓 Minggu ini': 'minggu', '📆 Bulan ini': 'bulan' };
