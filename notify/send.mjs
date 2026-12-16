// スケジュール帳：アプリを閉じていても通知を送る
// GitHub Actions から5分ごとに実行。前回から今までの間に「お知らせする時間」になったものを送る。
//   ・予定ごとの🔔通知（例：15分前、当日の朝9:00、前日の夜20:00）
//   ・毎朝のまとめ（今日の勤務・予定・ToDo）… アプリの設定で時間を選んだ人だけ
// 必要なシークレット：FIREBASE_SA（サービスアカウントのJSON）、VAPID_PRIVATE
import admin from 'firebase-admin';
import webpush from 'web-push';

const VAPID_PUBLIC = 'BACbmPITLHcG4-QCS_9mKGSNSyvLJGZPIbQGrlOOnsicOZDbc3pUEX0nmSdzZw7t3dd3mG0NhUwQuXmtRnF8q7w';
const APP_URL = 'https://sereness25-cyber.github.io/schedule/';
const JST = 9 * 3600e3, MIN = 60e3, DAY = 864e5;
const WK = ['日', '月', '火', '水', '木', '金', '土'];

if (!process.env.FIREBASE_SA || !process.env.VAPID_PRIVATE){ console.log('シークレット（FIREBASE_SA / VAPID_PRIVATE）がまだ設定されていません'); process.exit(0); }
admin.initializeApp({ credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SA)) });
webpush.setVapidDetails(APP_URL, VAPID_PUBLIC, process.env.VAPID_PRIVATE);
const db = admin.firestore();

// ---- 日付（日本時間） ----
const pad = n => String(n).padStart(2, '0');
const keyOf = t => { const d = new Date(t + JST); return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`; };
const at = (k, hm = '00:00') => { const [y, m, d] = k.split('-').map(Number), [h, mi] = hm.split(':').map(Number); return Date.UTC(y, m - 1, d, h, mi) - JST; };
const dayNum = k => { const [y, m, d] = k.split('-').map(Number); return Date.UTC(y, m - 1, d) / DAY; };
const wday = k => new Date(dayNum(k) * DAY).getUTCDay();
const addDays = (k, n) => keyOf(at(k) + n * DAY + 12 * 3600e3);
const label = k => { const [, m, d] = k.split('-').map(Number); return `${m}/${d}（${WK[wday(k)]}）`; };

// アプリと同じ繰り返しの判定
function occurs(e, k){
  if (!e.repeat) return e.date === k;
  if (k < e.date || (e.until && k > e.until) || (e.skip || []).includes(k)) return false;
  const a = e.date;
  switch (e.repeat){
    case 'daily': return true;
    case 'weekdays': return wday(k) > 0 && wday(k) < 6;
    case 'weekly': return wday(a) === wday(k);
    case 'biweekly': return (dayNum(k) - dayNum(a)) % 14 === 0;
    case 'monthly': return a.slice(8) === k.slice(8);
    case 'yearly': return a.slice(5) === k.slice(5);
  }
  return false;
}
const tstr = e => e.time ? e.time + (e.end ? '〜' + e.end : '') : '終日';

async function forUser(uid, now){
  const items = await db.collection('users').doc(uid).collection('items').get();
  const subs = [], events = [], todos = [], snoozes = [], shifts = {}; let types = [], prefs = {};
  for (const d of items.docs){
    const x = d.data();
    if (x.kind === 'push' && x.endpoint) subs.push({ id:d.id, sub:{ endpoint:x.endpoint, keys:x.keys } });
    else if (x.kind === 'event') events.push(x);
    else if (x.kind === 'todo') todos.push({ ...x, id:d.id });
    else if (x.kind === 'snooze') snoozes.push({ ...x, id:d.id });
    else if (x.kind === 'shifts') for (const [dd, v] of Object.entries(x.days || {})) shifts[`${x.month}-${dd}`] = v;
    else if (x.kind === 'types') types = x.list || [];
    else if (x.kind === 'prefs') prefs = x;
  }
  if (!subs.length) return;

  const stRef = db.collection('users').doc(uid).collection('state').doc('push');
  const st = (await stRef.get()).data() || {};
  const from = Math.max(st.last || now - 10 * MIN, now - 3 * 3600e3);   // 長く止まっていても、さかのぼるのは3時間まで
  const LEAD = 2 * MIN;   // 5分ごとの実行でも遅れにくいよう、2分前から送る
  const inWin = t => t > from + LEAD && t <= now + LEAD;
  const out = [];

  // 予定ごとの🔔
  for (let k = addDays(keyOf(from), -1); k <= addDays(keyOf(now + LEAD), 2); k = addDays(k, 1)){
    for (const e of events){
      if (!occurs(e, k)) continue;
      const rems = [...new Set([e.remind, e.remind2].filter(r => r !== '' && r != null && Number.isFinite(Number(r))).map(String))];
      rems.forEach((r, i) => {
        const t = at(k, e.time || '00:00') - Number(r) * MIN;
        if (inWin(t)) out.push({ title:'🔔 ' + e.title, body:`${k === keyOf(now) ? '今日' : label(k)} ${tstr(e)}`, tag:`${e.id}@${k}${i ? '#2' : ''}`, k });
      });
    }
  }

  // 手動実行で「テスト通知」にチェックしたとき
  for (const x of todos){
    if (x.done || !x.due || !/^\d\d:\d\d$/.test(x.time || '')) continue;
    if (inWin(at(x.due, x.time))) out.push({ title:'🔔 ☐ ' + x.title, body:`${x.due === keyOf(now) ? '今日' : label(x.due)} ToDo ${x.time}`, tag:`td:${x.id}@${x.due}`, k:x.due, td:x.id });
  }

  // 「あとでもう一度」（通知から ⏰ を選んだもの）
  const snzRef = id => db.collection('users').doc(uid).collection('items').doc(id);
  for (const z of snoozes){
    const t = Number(z.at) || 0;
    if (inWin(t)) out.push({ title:'🔔 ' + (z.title || 'お知らせ'), body:'⏰ ' + (z.when || 'もう一度お知らせします'), tag:'snz:' + z.id, k:z.k || '', td:z.td || '' });
    if (t <= now + LEAD) await snzRef(z.id).delete().catch(() => {});
  }
  if (process.env.TEST === 'true') out.push({ title:'🔔 テスト通知', body:'アプリを閉じていても、通知が届いています', tag:'test@' + now, plain:true });

  // 毎朝のまとめ
  const morning = typeof prefs.morning === 'string' ? prefs.morning : '07:00';
  if (/^\d\d:\d\d$/.test(morning)){
    for (const k of new Set([keyOf(from + LEAD), keyOf(now + LEAD)])){
      if (!inWin(at(k, morning))) continue;
      const lines = [], t = types.find(x => x.id === shifts[k]);
      if (t) lines.push(`勤務：${t.name}${t.start ? ` ${t.start}〜${t.end}` : ''}`);
      const es = events.filter(e => occurs(e, k)).sort((a, b) => (a.time || '').localeCompare(b.time || ''));
      if (es.length) lines.push('予定：' + es.map(e => `${e.time || ''}${e.time ? ' ' : ''}${e.title}`).join('、'));
      const due = todos.filter(x => !x.done && x.due === k), late = todos.filter(x => !x.done && x.due && x.due < k);
      if (due.length) lines.push('ToDo（今日まで）：' + due.sort((a, b) => (a.time || '99').localeCompare(b.time || '99')).map(x => (x.time ? x.time + ' ' : '') + x.title).join('、'));
      if (late.length) lines.push(`期限切れのToDo：${late.length}件`);
      if (lines.length) out.push({ title:`📅 今日 ${label(k)}`, body:lines.join('\n'), tag:'morning@' + k, plain:true });
    }
  }

  for (const n of out){
    for (const s of subs){
      try { await webpush.sendNotification(s.sub, JSON.stringify({ ...n, url:APP_URL }), { TTL:3600, urgency:'high' }); }
      catch (err){
        if (err.statusCode === 404 || err.statusCode === 410){ await db.collection('users').doc(uid).collection('items').doc(s.id).delete(); }
        else console.error('送信失敗', err.statusCode || err.message);
      }
    }
  }
  await stRef.set({ last:now }, { merge:true });
  console.log(`${uid.slice(0, 6)}…: ${out.length}件`);
}

const now = Date.now();
const users = await db.collection('users').listDocuments();
for (const u of users){ try { await forUser(u.id, now); } catch (e){ console.error(u.id.slice(0, 6), e.message); } }
console.log('完了', new Date(now + JST).toISOString().replace('Z', '+09:00'), `ユーザー${users.length}人`);
