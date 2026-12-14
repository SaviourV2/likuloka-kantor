// Payment notifications from the phone: an iPhone Shortcut posts the text of a notification, SMS, e-mail or Wallet
// transaction to /tele/dompet/inbox?k=<key>. The key says whose phone it is (Kevin's or Mey's; made on /dompet,
// only its hash is kept). Claude reads amount, shop and app; nothing is recorded yet. The bot asks in that person's
// private chat which pos it belongs to, and records it only when they tap one: choosing the category themselves is
// the point (a moment of reflection), so no pos is guessed. "Abaikan" drops it (top-ups, own transfers).
import { cleanText, json, now, witaDate } from '../common.js';
import { addTx, MEMBERS, ownerLabel, posWithSpend, rp } from './db.js';
import { parseMessage } from './parse.js';
import { budgetWarnings, esc, posLine, tanggal, textTotals } from './report.js';
import { saveTgState, send, tg, tgState } from './telegram.js';

export const INBOX_PATH = '/tele/dompet/inbox';
// Notifications that do not name their app: their title says which one it is.
const APP_HINTS = [
  [/^Financial Diary\b/i, 'BCA'],   // myBCA: "Financial Diary / You spent IDR 50,000.00 at Shopping."
];

const sha256 = async t => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map(b => b.toString(16).padStart(2, '0')).join('');
const randomKey = () => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(24)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

/** From /dompet: a new address for one member's phone (the old one stops working). The key is shown once. */
export async function newInboxKey(env, member, origin) {
  if (!MEMBERS[member]) throw new Error('Pilih Kevin atau Mey');
  const key = randomKey(), s = await tgState(env);
  s.inbox ||= {};
  s.inbox[member] = { hash: await sha256(key), at: now(), last_at: null, count: 0 };
  await saveTgState(env, s);
  return `${(env.DOMPET_WEBHOOK_BASE || origin).replace(/\/$/, '')}${INBOX_PATH}?k=${key}`;
}
export async function dropInboxKey(env, member) {
  const s = await tgState(env);
  if (s.inbox) delete s.inbox[member];
  await saveTgState(env, s);
}
/** Whose addresses exist, when made and last used (never the key). */
export const inboxStatus = s => Object.fromEntries(Object.entries(s.inbox || {}).map(([m, v]) => [m, { at: v.at, last_at: v.last_at, count: v.count || 0 }]));

/** POST from a Shortcut. Body: JSON { text, app?, title? } or plain text. Answers at once; the work runs after. */
export async function handleInbox(req, env, ctx, url) {
  const key = url.searchParams.get('k') || req.headers.get('x-dompet-key') || '';
  if (key.length < 20) return json({ error: 'kunci tidak ada' }, 403);
  const s = await tgState(env), hash = await sha256(key);
  const member = Object.keys(MEMBERS).find(m => s.inbox?.[m]?.hash === hash);
  if (!member) return json({ error: 'kunci tidak dikenal' }, 403);
  let d = {};
  const type = req.headers.get('content-type') || '';
  if (type.includes('json')) d = await req.json().catch(() => ({}));
  else d = { text: await req.text().catch(() => '') };
  const text = String([d.title, d.text ?? d.body ?? d.message].filter(Boolean).join('\n')).slice(0, 3000).trim();
  const app = cleanText(d.app, 40) || APP_HINTS.find(([re]) => re.test(text))?.[1] || null;
  if (text.length < 4) return json({ ok: true, skipped: 'kosong' });
  s.inbox[member].last_at = now(); s.inbox[member].count = (s.inbox[member].count || 0) + 1;
  await saveTgState(env, s);
  const job = readNotification(env, member, app, text).catch(e => console.error('dompet inbox', e));
  ctx.waitUntil(job);
  return json({ ok: true, member });
}

/** Reads one notification and asks the member on Telegram which pos it goes to. */
async function readNotification(env, member, app, text) {
  // The same notification twice within 15 minutes (Shortcuts can fire twice) is ignored.
  const since = new Date(Date.now() - 15 * 60e3).toISOString();
  const dup = await env.DB.prepare('SELECT id FROM dompet_inbox WHERE member = ? AND raw = ? AND created_at >= ? LIMIT 1').bind(member, text, since).first();
  if (dup) return;
  const s = await tgState(env), chat = s.chats?.[member];
  const today = witaDate();
  let out;
  try { out = await parseMessage(env, { text, today, pos: [], sender: MEMBERS[member], where: 'notification', app }); }
  catch (e) { if (chat) await send(env, chat.id, `⚠️ Notifikasi${app ? ' ' + esc(app) : ''} tidak terbaca: ${esc(e.message)}`); return; }
  for (const it of (out.items || []).filter(i => (i.type === 'expense' || i.type === 'income') && i.amount > 0)) {
    const date = /^\d{4}-\d{2}-\d{2}$/.test(it.date) && it.date <= today ? it.date : today;
    const row = await env.DB.prepare(`INSERT INTO dompet_inbox (member, app, raw, kind, date, amount, merchant, note, account, created_at)
      VALUES (?,?,?,?,?,?,?,?,?,?) RETURNING id`).bind(member, app, text, it.type, date, Math.round(it.amount), cleanText(it.merchant, 80) || null,
      cleanText(it.note, 200) || null, cleanText(it.account, 40) || app, now()).first();
    if (!chat) continue; // waits for /notif once the chat is paired
    const m = await ask(env, chat.id, member, { id: row.id, member, app, kind: it.type, date, amount: Math.round(it.amount), merchant: it.merchant, note: it.note, account: it.account || app });
    if (m?.message_id) await env.DB.prepare('UPDATE dompet_inbox SET tg_msg = ? WHERE id = ?').bind(m.message_id, row.id).run();
  }
}

const describe = r => `${r.kind === 'income' ? '💰' : '💳'} <b>${rp(r.amount)}</b>${r.merchant ? ' · ' + esc(r.merchant) : ''}${r.note && r.note !== r.merchant ? ` (${esc(r.note)})` : ''}` +
  `\n${esc(r.account || r.app || 'Notifikasi')} · ${tanggal(r.date)}${r.date !== witaDate() ? ` ${r.date.slice(0, 4)}` : ''}`;

/** The question with buttons: one per pos (Bersama and the member's own), Abaikan; income just asks to confirm. */
async function ask(env, chatId, member, r) {
  const rows = [];
  if (r.kind === 'income') rows.push([{ text: '✅ Catat pemasukan', callback_data: `i:${r.id}:in` }]);
  else {
    const pos = await posWithSpend(env, witaDate(), { owners: ['bersama', member] });
    for (let i = 0; i < pos.length; i += 2) rows.push(pos.slice(i, i + 2).map(p => ({ text: `${p.emoji || ''} ${p.name}${p.owner === 'bersama' ? ' 👥' : ''}`.trim(), callback_data: `i:${r.id}:${p.id}` })));
  }
  rows.push([{ text: '↪️ Abaikan (bukan pengeluaran)', callback_data: `i:${r.id}:x` }]);
  const q = r.kind === 'income' ? 'Pemasukan masuk. Catat?' : 'Masuk pos mana?';
  return send(env, chatId, `🔔 ${describe(r)}\n\n${q}`, { reply_markup: { inline_keyboard: rows } });
}

/** Button i:<inbox id>:<pos id | in | x>. Records with the chosen pos, or drops the notification. */
export async function inboxCallback(env, cb, { chatId, member }, id, choice, answer) {
  const msgId = cb.message.message_id;
  const r = await env.DB.prepare('SELECT * FROM dompet_inbox WHERE id = ?').bind(Number(id)).first();
  if (!r || r.member !== member) return answer('Tidak ditemukan');
  if (r.status !== 'pending') return answer(r.status === 'recorded' ? 'Sudah dicatat' : 'Sudah diabaikan');
  const edit = text => tg(env, 'editMessageText', { chat_id: chatId, message_id: msgId, text, parse_mode: 'HTML' }).catch(() => send(env, chatId, text));
  if (choice === 'x') {
    await env.DB.prepare("UPDATE dompet_inbox SET status = 'ignored', decided_at = ? WHERE id = ?").bind(now(), r.id).run();
    await answer('Diabaikan');
    return edit(`↪️ <s>${describe(r).replace(/<\/?b>/g, '')}</s>\nDiabaikan.`);
  }
  const res = await addTx(env, { kind: r.kind, date: r.date, amount: r.amount, pos_id: r.kind === 'expense' ? Number(choice) : undefined, merchant: r.merchant,
    note: r.note, account: r.account, source: 'notification', member, owners: ['bersama', member] });
  await env.DB.prepare("UPDATE dompet_inbox SET status = 'recorded', tx_id = ?, decided_at = ? WHERE id = ?").bind(res.tx.id, now(), r.id).run();
  await answer('Dicatat');
  const today = witaDate(), L = [`✅ ${describe(r)}`];
  if (res.pos) L.push(`→ ${res.pos.emoji || ''} ${esc(res.pos.name)} · ${ownerLabel(res.pos.owner)}${res.duplicate_of ? ` ⚠️ mirip #${res.duplicate_of}` : ''}`);
  if (res.pos) {
    const p = (await posWithSpend(env, today)).find(x => x.id === res.pos.id);
    L.push('', await textTotals(env, today, res.pos.owner), ...(p?.budget ? [posLine(p)] : []), ...budgetWarnings(p ? [p] : []));
  }
  await edit(L.join('\n'));
  // Shared spending: tell the group (or the partner), as for shared spending recorded in a private chat.
  if (res.pos?.owner === 'bersama') {
    const s = await tgState(env), partner = Object.keys(MEMBERS).find(k => k !== member && s.chats[k]);
    const target = s.chats.group?.id || (partner && s.chats[partner].id);
    if (target && target !== chatId) await send(env, target, `🧾 ${MEMBERS[member]} mencatat pengeluaran bersama:\n${res.pos.emoji || ''} <b>${rp(r.amount)}</b> ${esc(res.pos.name)}${r.merchant ? ' · ' + esc(r.merchant) : ''}`).catch(() => {});
  }
}

/** /notif: the member's notifications still waiting for a pos, asked again (newest 10). */
export async function resendPending(env, chatId, member) {
  const { results } = await env.DB.prepare("SELECT * FROM dompet_inbox WHERE member = ? AND status = 'pending' ORDER BY id DESC LIMIT 10").bind(member).all();
  if (!results.length) return send(env, chatId, '✅ Tidak ada notifikasi yang menunggu pos.');
  await send(env, chatId, `🔔 ${results.length} notifikasi menunggu pos:`);
  for (const r of results.reverse()) {
    const m = await ask(env, chatId, member, r);
    if (m?.message_id) await env.DB.prepare('UPDATE dompet_inbox SET tg_msg = ? WHERE id = ?').bind(m.message_id, r.id).run();
  }
}

/** Line for the evening recap: how many of the member's notifications still wait for a pos. */
export async function pendingLine(env, member) {
  const r = await env.DB.prepare("SELECT COUNT(*) AS n, COALESCE(SUM(amount), 0) AS s FROM dompet_inbox WHERE member = ? AND status = 'pending'").bind(member).first().catch(() => null);
  return r?.n ? `🔔 ${r.n} notifikasi belum diberi pos (${rp(r.s)}). Ketik /notif.` : null;
}

