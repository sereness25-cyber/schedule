// スケジュール帳：iPhoneのカレンダー用「購読カレンダー」を作る
// アプリで「購読用のURLを作る」を押した人の予定を、<出力先>/cal/<トークン>.ics に書き出す。
// GitHub Actions（pages.yml）から実行し、できたファイルをサイトと一緒に公開する。
// 必要なシークレット：FIREBASE_SA（サービスアカウントのJSON）。ない時は何もしない。
// 使い方：node cal.mjs <出力先フォルダ>   … テスト用：node cal.mjs <出力先> --sample <items.json>
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const out = process.argv[2];
if (!out){ console.log('使い方：node cal.mjs <出力先フォルダ>'); process.exit(1); }
const JST = 9 * 3600e3, DAY = 864e5;
const pad = n => String(n).padStart(2, '0');
const keyOf = t => { const d = new Date(t + JST); return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`; };
const addDays = (k, n) => { const [y, m, d] = k.split('-').map(Number); return keyOf(Date.UTC(y, m - 1, d, 12) - JST + n * DAY); };
const TOKEN = /^[a-z0-9]{24,64}$/;

// ---- アプリの icsText と同じ書き方 ----
const esc = t => String(t).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
function fold(line){ const enc = new TextEncoder(); if (enc.encode(line).length <= 74) return line; const r = []; let cur = '', n = 0;
  for (const ch of line){ const b = enc.encode(ch).length; if (n + b > 73){ r.push(cur); cur = ' '; n = 1; } cur += ch; n += b; } r.push(cur); return r.join('\r\n'); }
const dt = (k, t) => k.replace(/-/g, '') + (t ? 'T' + t.replace(':', '') + '00' : '');
const HM = /^\d\d:\d\d$/, DK = /^\d{4}-\d\d-\d\d$/;
const BY = { weekdays:'FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR', daily:'FREQ=DAILY', weekly:'FREQ=WEEKLY', biweekly:'FREQ=WEEKLY;INTERVAL=2', monthly:'FREQ=MONTHLY', yearly:'FREQ=YEARLY' };
const STAMP = '20250101T000000Z'; // 中身が変わった時だけ公開し直すため、作成時刻は固定

export function feedText(items, feed, today){
  const from = addDays(today, -92);
  const events = [], todos = [], shifts = {}; let types = [];
  for (const x of items){
    if (x.kind === 'event') events.push(x);
    else if (x.kind === 'todo') todos.push(x);
    else if (x.kind === 'shifts') for (const [dd, v] of Object.entries(x.days || {})) shifts[`${x.month}-${dd}`] = v;
    else if (x.kind === 'types') types = x.list || [];
  }
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//schedule-book//JA', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'X-WR-CALNAME:スケジュール帳', 'X-WR-TIMEZONE:Asia/Tokyo', 'REFRESH-INTERVAL;VALUE=DURATION:PT1H', 'X-PUBLISHED-TTL:PT1H'];
  let n = 0;
  const ev = [...events].sort((a, b) => String(a.id).localeCompare(String(b.id)));
  for (const e of ev){
    const date = String(e.date || ''), time = HM.test(e.time || '') ? e.time : '', rep = BY[e.repeat] ? e.repeat : '';
    if (!DK.test(date) || !e.id) continue;
    if (!rep && date < from) continue;
    if (rep && e.until && DK.test(e.until) && e.until < from) continue;
    n++;
    L.push('BEGIN:VEVENT', 'UID:' + e.id + '@schedule-book', 'DTSTAMP:' + STAMP, fold('SUMMARY:' + esc(e.title || '（無題）')));
    if (time){
      let endK = date, endT = HM.test(e.end || '') ? e.end : '';
      if (!endT){ const [h, m] = time.split(':').map(Number); endT = h >= 23 ? '23:59' : `${pad(h + 1)}:${pad(m)}`; }
      else if (endT <= time) endK = addDays(date, 1);
      L.push('DTSTART:' + dt(date, time), 'DTEND:' + dt(endK, endT));
    } else L.push('DTSTART;VALUE=DATE:' + dt(date), 'DTEND;VALUE=DATE:' + dt(addDays(date, 1)));
    if (rep) L.push('RRULE:' + BY[rep] + (e.until && DK.test(e.until) ? ';UNTIL=' + dt(e.until, time ? '23:59' : '') : ''));
    if (rep) for (const x of (Array.isArray(e.skip) ? e.skip : []).filter(x => DK.test(x)).sort()) L.push(time ? 'EXDATE:' + dt(x, time) : 'EXDATE;VALUE=DATE:' + dt(x));
    for (const r of [...new Set([e.remind, e.remind2].filter(x => x !== '' && x != null && Number.isFinite(Number(x))).map(Number))]) L.push('BEGIN:VALARM', 'ACTION:DISPLAY', fold('DESCRIPTION:' + esc(e.title || '予定')), 'TRIGGER:' + (r >= 0 ? '-PT' + r + 'M' : 'PT' + (-r) + 'M'), 'END:VALARM');
    L.push('END:VEVENT');
  }
  if (feed.shift) for (const k of Object.keys(shifts).sort()){
    const t = types.find(x => x.id === shifts[k]); if (!t || !DK.test(k) || k < from) continue; n++;
    L.push('BEGIN:VEVENT', 'UID:shift-' + k + '@schedule-book', 'DTSTAMP:' + STAMP, fold('SUMMARY:' + esc('【' + t.name + '】')));
    if (HM.test(t.start || '') && HM.test(t.end || '')) L.push('DTSTART:' + dt(k, t.start), 'DTEND:' + dt(t.end <= t.start ? addDays(k, 1) : k, t.end));
    else L.push('DTSTART;VALUE=DATE:' + dt(k), 'DTEND;VALUE=DATE:' + dt(addDays(k, 1)));
    L.push('END:VEVENT');
  }
  if (feed.todo) for (const x of [...todos].sort((a, b) => String(a.id).localeCompare(String(b.id)))){
    if (x.done || !DK.test(x.due || '') || x.due < from || !x.id) continue; n++;
    const time = HM.test(x.time || '') ? x.time : '';
    L.push('BEGIN:VEVENT', 'UID:todo-' + x.id + '@schedule-book', 'DTSTAMP:' + STAMP, fold('SUMMARY:' + esc('☐ ' + (x.title || 'ToDo'))));
    if (time){ const [h, m] = time.split(':').map(Number); L.push('DTSTART:' + dt(x.due, time), 'DTEND:' + dt(x.due, h >= 23 ? '23:59' : `${pad(h + 1)}:${pad(m)}`)); }
    else L.push('DTSTART;VALUE=DATE:' + dt(x.due), 'DTEND;VALUE=DATE:' + dt(addDays(x.due, 1)));
    L.push('END:VEVENT');
  }
  L.push('END:VCALENDAR');
  return { text:L.join('\r\n') + '\r\n', n };
}

function save(token, text){ mkdirSync(join(out, 'cal'), { recursive:true }); writeFileSync(join(out, 'cal', token + '.ics'), text); }
const today = keyOf(Date.now());

if (process.argv[3] === '--sample'){
  const items = JSON.parse(readFileSync(process.argv[4], 'utf8'));
  const feed = items.find(x => x.kind === 'calfeed');
  const { text, n } = feedText(items, feed, today); save(feed.token, text); console.log(`テスト：${n}件`); process.exit(0);
}
if (!process.env.FIREBASE_SA){ console.log('シークレット（FIREBASE_SA）がないので、購読カレンダーは作りません'); process.exit(0); }
const { default: admin } = await import('firebase-admin');
admin.initializeApp({ credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SA)) });
const db = admin.firestore();
const users = await db.collection('users').listDocuments();
let made = 0;
for (const u of users){
  try {
    const f = (await u.collection('items').doc('calfeed').get()).data();
    if (!f || !TOKEN.test(f.token || '')) continue;
    const items = (await u.collection('items').get()).docs.map(d => ({ ...d.data(), id:d.id }));
    const { text, n } = feedText(items, f, today); save(f.token, text); made++;
    console.log(`${u.id.slice(0, 6)}…: ${n}件`);
  } catch (e){ console.error(u.id.slice(0, 6), e.message); }
}
console.log(`購読カレンダー：${made}人分`);
