import { connect, ADMIN_EMAIL } from './data.js';

var $app = document.getElementById('app');
var DB = null;
var S = {
  user: null, ready: false, allow: undefined, members: [], payments: [], fin: [], gallery: [], rsvps: [], past: [], notes: [], contacts: [],
  cfg: {}, draft: {}, editPay: null, editShares: false, authMode: 'in', authMsg: '', busy: false, lastReceipt: null, copyMsg: '', evMsg: '', profEdit: null, mmsg: '', finMonth: ''
};
var subs = [];

// ---------- small helpers ----------
var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
var num = function (v) { var n = parseFloat(v); return isFinite(n) && n > 0 ? n : 0; };
var fmt = function (n) { return Math.round(n).toLocaleString('en-US'); };
var cedi = function (n) { return '\u20b5' + fmt(n); };
var today = function () { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); };
var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
var niceDate = function (iso) { if (!iso) return ''; var d = new Date(iso + 'T00:00:00'); return isNaN(d) ? iso : d.getDate() + ' ' + MON[d.getMonth()] + ' ' + d.getFullYear(); };
var D = function (k) { return S.draft[k] == null ? '' : S.draft[k]; };
var toast = function (t) { var e = document.getElementById('toast'); e.textContent = t; e.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(function () { e.hidden = true; }, 3500); };
var fail = function (e) { console.error(e); toast(/permission|insufficient/i.test(String(e && e.message)) ? 'Not allowed. Check that you are signed in as the right person.' : 'Could not save. Check your internet and try again.'); };
var isAdmin = function () { return !!S.user && S.user.email === ADMIN_EMAIL; };
var me = function () { return S.allow && S.allow.mid ? S.members.filter(function (m) { return m.id === S.allow.mid; })[0] || null : null; };
var myMid = function () { return S.allow && S.allow.mid || null; };
var imgOk = function (u) { return typeof u === 'string' && /^data:image\//.test(u); };
var emailKey = function (e) { return String(e || '').trim().toLowerCase(); };

// ---------- theme ----------
var THEMES = [
  { id: 'gold', label: 'Gold', color: '#F2C230', ink: '#7a5c00', paper: '#F5EEE6', bg: '#070707', deep: '#111111', card: '#15120a', line: '#2a2619', line2: '#3a3526', track: '#1b1810' },
  { id: 'emerald', label: 'Emerald', color: '#3FC79B', ink: '#0b6b4c', paper: '#E6F4EE', bg: '#04100c', deep: '#0a1a14', card: '#0d2119', line: '#1e3d31', line2: '#2c5546', track: '#12281f' },
  { id: 'cyan', label: 'Cyan', color: '#2FE3F0', ink: '#0a6670', paper: '#E5F3F6', bg: '#051218', deep: '#0a1b23', card: '#0c2029', line: '#1b3b48', line2: '#2a5668', track: '#11262f' },
  { id: 'magenta', label: 'Magenta', color: '#FF4FD8', ink: '#a3157f', paper: '#F7E8F4', bg: '#12050f', deep: '#1b0a17', card: '#240c20', line: '#46193e', line2: '#66285b', track: '#2e1029' },
  { id: 'coral', label: 'Coral', color: '#FF8A6B', ink: '#a8391c', paper: '#FAECE6', bg: '#130806', deep: '#1d0f0b', card: '#28140f', line: '#4a2519', line2: '#6b3a29', track: '#33190f' },
  { id: 'violet', label: 'Violet', color: '#A58BFF', ink: '#5b3fc4', paper: '#EEEAFA', bg: '#0a0814', deep: '#120e22', card: '#181330', line: '#2f2755', line2: '#453a7c', track: '#1f1a3c' },
  { id: 'cream', label: 'Cream', color: '#F5EEE6', ink: '#4a4032', paper: '#D9D0BF', bg: '#14110d', deep: '#1c1812', card: '#231e16', line: '#3d3527', line2: '#564b37', track: '#2c261b' }
];
var pref = function (k, d) { try { return localStorage.getItem(k) || d; } catch (e) { return d; } };
var setPref = function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} };
var mix = function (h, f) { var n = parseInt(String(h).slice(1), 16), r = Math.round((n >> 16 & 255) * f), g = Math.round((n >> 8 & 255) * f), b = Math.round((n & 255) * f); return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1); };
var blend = function (a, b, t) { var x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16), c = function (s) { return Math.round((x >> s & 255) * (1 - t) + (y >> s & 255) * t); }; return '#' + ((1 << 24) + (c(16) << 16) + (c(8) << 8) + c(0)).toString(16).slice(1); };
function applyTheme() {
  var id = pref('dl2-theme', 'cyan'), mode = pref('dl2-mode', 'dark');
  var t = THEMES.filter(function (x) { return x.id === id; })[0] || THEMES[2], v = {}, light = mode === 'light', night = mode === 'night';
  if (light) v = { accent: t.ink, bg: blend(t.paper, '#ffffff', .65), deep: blend(t.paper, '#ffffff', .3), card: '#ffffff', line: blend(t.paper, '#000000', .12), line2: blend(t.paper, '#000000', .25), track: blend(t.paper, '#000000', .07), paper: t.paper, fg: '#1a1712', fg2: '#3a352c', fg3: '#6a6458', on: '#ffffff', scheme: 'light' };
  else if (night) v = { accent: mix(t.color, .82), bg: mix(t.bg, .3), deep: mix(t.deep, .45), card: mix(t.card, .55), line: mix(t.line, .7), line2: mix(t.line2, .75), track: mix(t.track, .55), paper: mix(t.paper, .7), fg: '#F5EEE6', fg2: '#e3dcd0', fg3: '#b9b2a6', on: '#111111', scheme: 'dark' };
  else v = { accent: t.color, bg: t.bg, deep: t.deep, card: t.card, line: t.line, line2: t.line2, track: t.track, paper: t.paper, fg: '#F5EEE6', fg2: '#e3dcd0', fg3: '#b9b2a6', on: '#111111', scheme: 'dark' };
  var r = document.documentElement.style;
  ['accent', 'bg', 'deep', 'card', 'line', 'line2', 'track', 'paper', 'fg', 'fg2', 'fg3', 'on'].forEach(function (k) { r.setProperty('--' + k, v[k]); });
  r.setProperty('color-scheme', v.scheme);
  return { id: t.id, mode: mode };
}

// ---------- calculations ----------
function calc() {
  var cfg = S.cfg || {}, ms = S.members.slice().sort(function (a, b) { return (a.order || 0) - (b.order || 0) || String(a.name).localeCompare(b.name); });
  var goal = num(cfg.goal) > 0 ? num(cfg.goal) : 10000, target = cfg.target || '2027-12-31', start = cfg.start || '2026-12-14';
  var paidBy = {}; S.payments.forEach(function (p) { paidBy[p.mid] = (paidBy[p.mid] || 0) + num(p.amt); });
  var ov = cfg.overrides || {}, equal = ms.length ? goal / ms.length : 0, saved = 0, totalShare = 0;
  var DAY = 86400000, sd = new Date(start + 'T00:00:00'), ed = new Date(target + 'T00:00:00');
  var totalDays = isNaN(ed) ? 1 : Math.max(1, (ed - sd) / DAY), elapsed = Math.min(1, Math.max(0, (Date.now() - sd) / DAY / totalDays));
  var weeks = Math.max(1, Math.ceil(totalDays / 7));
  var rows = ms.map(function (m) {
    var share = ov[m.id] !== undefined && ov[m.id] !== '' ? num(ov[m.id]) : Math.round(equal * 100) / 100, paid = paidBy[m.id] || 0;
    saved += paid; totalShare += share;
    var left = Math.max(0, share - paid), perWeek = Math.ceil(left / weeks), gap = share * elapsed - paid, status, behind = false;
    if (share <= 0) status = 'No share set';
    else if (left <= 0) status = 'Share complete';
    else if (gap > share / Math.max(1, totalDays / 7)) { status = 'Behind by ' + cedi(gap); behind = true; }
    else if (paid > share * elapsed + 1) status = 'Ahead of pace';
    else status = 'On pace';
    return { m: m, share: share, paid: paid, left: left, perWeek: perWeek, status: status, behind: behind, pct: share > 0 ? Math.min(100, paid / share * 100) : 0 };
  });
  var spent = 0, otherIn = 0; S.fin.forEach(function (f) { if (f.type === 'in') otherIn += num(f.amt); else spent += num(f.amt); });
  return { rows: rows, goal: goal, target: target, targetText: niceDate(target), saved: saved, totalShare: totalShare, pct: goal > 0 ? Math.min(100, saved / goal * 100) : 0, weeks: weeks, spent: spent, otherIn: otherIn, ms: ms };
}
function rowOf(c, mid) { return c.rows.filter(function (r) { return r.m.id === mid; })[0]; }

function receiptText(c, mid, amt, tid) {
  var r = rowOf(c, mid); if (!r) return '';
  return 'Hello ' + r.m.name + ', your payment to Dazzling & Lame was received.\nAmount: ' + cedi(amt) + '\nTransaction ID: ' + (tid || 'not recorded') + '\nPaid so far: ' + cedi(r.paid) + ' of your ' + cedi(r.share) + ' target\n' +
    (r.left > 0 ? 'Left to reach your target: ' + cedi(r.left) + ' (about ' + cedi(r.perWeek) + ' a week until ' + c.targetText + ')' : 'You have completed your target. Thank you!') + '\nThank you!';
}
function remindText(c, r) {
  return 'Hello ' + r.m.name + ', a friendly reminder from Dazzling & Lame. You are ' + r.status.toLowerCase() + '. Paid so far: ' + cedi(r.paid) + ' of ' + cedi(r.share) + '. To finish by ' + c.targetText + ' you need about ' + cedi(r.perWeek) + ' a week. Thank you!';
}
function phoneOf(mid) { var k = S.contacts.filter(function (x) { return x.id === mid; })[0]; return k && k.phone || ''; }
function waLink(mid, text) {
  var p = String(phoneOf(mid)).replace(/\D/g, ''); if (p.charAt(0) === '0') p = '233' + p.slice(1);
  return 'https://wa.me/' + p + '?text=' + encodeURIComponent(text);
}
async function sendNote(mid, kind, text) {
  await DB.add('notes', { mid: mid, kind: kind, text: text, at: Date.now(), read: false });
  if (S.cfg.smsOn) { var ph = phoneOf(mid); if (ph) await DB.add('outbox', { mid: mid, to: ph, text: text, status: 'pending', at: Date.now() }); }
}
async function runReminders(c, force) {
  var last = S.cfg.lastRemind || '', due = force || !last || (Date.now() - new Date(last + 'T00:00:00')) >= 7 * 86400000;
  if (!due) return 0;
  var list = c.rows.filter(function (r) { return r.behind; });
  for (var i = 0; i < list.length; i++) await sendNote(list[i].m.id, 'behind', remindText(c, list[i]));
  await DB.set('config/group', { lastRemind: today() }, true);
  return list.length;
}

// ---------- subscriptions ----------
function stopSubs() { subs.forEach(function (u) { try { u(); } catch (e) {} }); subs = []; }
function startSubs() {
  stopSubs();
  var rr = function () { render(); }, set = function (k) { return function (rows) { S[k] = rows; rr(); }; }, bad = function (e) { console.error(e); };
  subs.push(DB.sub('members', set('members'), bad));
  subs.push(DB.sub('payments', set('payments'), bad));
  subs.push(DB.sub('fin', set('fin'), bad));
  subs.push(DB.sub('gallery', set('gallery'), bad));
  subs.push(DB.sub('rsvps', set('rsvps'), bad));
  subs.push(DB.sub('events', set('past'), bad));
  subs.push(DB.subDoc('config/group', function (d) { S.cfg = d || {}; rr(); }, bad));
  if (isAdmin()) { subs.push(DB.sub('notes', set('notes'), bad)); subs.push(DB.sub('contacts', set('contacts'), bad)); }
  else if (myMid()) subs.push(DB.subWhere('notes', 'mid', myMid(), set('notes'), bad));
}

// ---------- auth ----------
async function boot() {
  applyTheme();
  try { DB = await connect(); } catch (e) { $app.innerHTML = '<div class="login"><h2 class="h2">Could not start</h2><p class="muted">Check your internet and refresh.</p></div>'; return; }
  DB.onAuth(async function (u) {
    stopSubs(); S.user = u; S.allow = undefined; S.ready = false;
    if (!u) { render(); return; }
    try {
      S.allow = await DB.get('allow/' + emailKey(u.email));
      if (!S.allow && DB.demo && !isAdmin()) S.allow = { mid: (new URLSearchParams(location.search).get('mid')) || null };
    } catch (e) { S.allow = null; }
    S.ready = true; startSubs(); render();
  });
}

// ---------- layout ----------
var NAV = [['', 'Home'], ['members', 'Members'], ['pay', 'Contributions'], ['events', 'Events'], ['gallery', 'Gallery'], ['finance', 'Finance']];
function unread() { return S.notes.filter(function (n) { return !n.read && (isAdmin() ? false : true); }).length; }
function header(route) {
  var th = applyTheme(), un = unread();
  var nav = NAV.map(function (n) { return '<a href="#/' + n[0] + '" class="' + (route === n[0] || (route === 'm' && n[0] === 'members') ? 'on' : '') + '">' + n[1] + '</a>'; }).join('') +
    '<a href="#/alerts" class="' + (route === 'alerts' ? 'on' : '') + '">Alerts' + (un ? '<span class="badge">' + un + '</span>' : '') + '</a>';
  var dots = THEMES.map(function (t) { return '<button class="dot ' + (t.id === th.id ? 'on' : '') + '" style="background:' + t.color + '" data-act="theme" data-v="' + t.id + '" aria-label="' + t.label + ' theme" title="' + t.label + '"></button>'; }).join('');
  var modes = ['light', 'dark', 'night'].map(function (m) { return '<button class="pill ' + (th.mode === m ? 'on' : '') + '" data-act="mode" data-v="' + m + '">' + m.charAt(0).toUpperCase() + m.slice(1) + '</button>'; }).join('');
  return '<header class="hd"><a class="brand" href="#/"><img src="logo.png" alt="Dazzling and Lame logo"><span>Dazzling &amp; Lame</span></a><nav>' + nav + '</nav><div class="tools">' + dots + modes + '<button class="pill" data-act="signout">Sign out</button></div></header>';
}
function render() {
  var a = document.activeElement;
  if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && $app.contains(a) && a.type !== 'file') { S.dirty = true; return; }
  S.dirty = false;
  if (!S.user) { $app.innerHTML = loginView(); return; }
  if (!S.ready) { $app.innerHTML = '<p class="muted" style="padding:40px">Loading...</p>'; return; }
  if (!isAdmin() && !S.allow) { $app.innerHTML = blockedView(); return; }
  var h = location.hash.replace(/^#\/?/, ''), parts = h.split('/'), route = parts[0] || '', arg = parts[1];
  var c = calc(), body;
  if (route === 'members') body = membersView(c);
  else if (route === 'm') body = profileView(c, arg);
  else if (route === 'pay') body = payView(c);
  else if (route === 'events') body = eventsView(c);
  else if (route === 'gallery') body = galleryView();
  else if (route === 'finance') body = financeView(c);
  else if (route === 'alerts') body = alertsView(c);
  else { route = ''; body = homeView(c); }
  $app.innerHTML = header(route) + banner(c) + '<main><div class="wrap">' + body + '<footer>Dazzling &amp; Lame &middot; signed in as ' + esc(S.user.email) + (DB.demo ? ' &middot; DEMO MODE (nothing is saved online)' : '') + '</footer></div></main>';
  if (route === 'alerts') markRead();
  maybeAutoRemind(c);
}
function banner(c) {
  if (isAdmin()) { var n = c.rows.filter(function (r) { return r.behind; }).length; return n ? '<div class="warnbar">' + n + (n === 1 ? ' member is' : ' members are') + ' behind on payments. <a href="#/pay" style="text-decoration:underline">See reminders</a></div>' : ''; }
  var r = myMid() ? rowOf(c, myMid()) : null;
  return r && r.behind ? '<div class="warnbar">You are ' + esc(r.status.toLowerCase()) + '. You need about ' + cedi(r.perWeek) + ' a week to reach your target.</div>' : '';
}
var autoDone = false;
function maybeAutoRemind(c) {
  if (autoDone || !isAdmin() || !S.members.length || !S.cfg) return;
  autoDone = true;
  runReminders(c, false).then(function (n) { if (n) toast('Sent ' + n + ' reminder' + (n > 1 ? 's' : '') + ' to members who are behind.'); }).catch(function () {});
}
function markRead() {
  if (isAdmin()) return;
  S.notes.filter(function (n) { return !n.read; }).forEach(function (n) { DB.set('notes/' + n.id, { read: true }, true).catch(function () {}); });
}

// ---------- views ----------
function loginView() {
  var up = S.authMode === 'up', rs = S.authMode === 'reset';
  return '<div class="login"><div class="brand" style="margin-bottom:14px"><img src="logo.png" alt=""><span>Dazzling &amp; Lame</span></div>' +
    '<h1 class="h2" style="font-size:44px">' + (up ? 'Create my account' : rs ? 'Reset password' : 'Sign in') + '</h1>' +
    '<p class="muted" style="margin-bottom:14px">' + (up ? 'Use the same email the admin added for you.' : rs ? 'We will email you a link to choose a new password.' : 'Members only. Sign in with your email and password.') + '</p>' +
    '<label class="f">Email<input id="lgEmail" type="email" autocomplete="email" value="' + esc(D('lgEmail')) + '" data-d="lgEmail"></label>' +
    (rs ? '' : '<label class="f">Password<input id="lgPass" type="password" autocomplete="' + (up ? 'new-password' : 'current-password') + '" data-d="lgPass" value="' + esc(D('lgPass')) + '"></label>') +
    '<button class="btn" data-act="auth">' + (up ? 'Create account' : rs ? 'Send reset link' : 'Sign in') + '</button>' +
    '<p class="msg">' + esc(S.authMsg) + '</p>' +
    '<p class="muted" style="font-size:15px">' + (up ? '<a href="#" data-act="authmode" data-v="in" style="text-decoration:underline">I already have an account</a>' : '<a href="#" data-act="authmode" data-v="up" style="text-decoration:underline">First time? Create my account</a> &middot; <a href="#" data-act="authmode" data-v="reset" style="text-decoration:underline">Forgot password</a>') + '</p></div>';
}
function blockedView() {
  return '<div class="login"><h1 class="h2" style="font-size:40px">Not added yet</h1><p class="lead">Your email (' + esc(S.user.email) + ') has not been added to the group yet. Ask the admin to add it on the Members page, then sign in again.</p><br><button class="btn o" data-act="signout">Sign out</button></div>';
}
function homeView(c) {
  var r = myMid() ? rowOf(c, myMid()) : null, ev = S.cfg.evDate !== '' && (S.cfg.evName || S.cfg.evDate);
  var mine = r ? '<div class="card" style="margin-top:8px"><div class="lbl">Your progress</div><div class="big">' + cedi(r.paid) + ' <span style="font-size:22px;color:var(--accent)">of ' + cedi(r.share) + '</span></div><div class="bar" style="margin:10px 0"><i style="width:' + r.pct.toFixed(1) + '%"></i></div><p class="muted">' + esc(r.status) + (r.left > 0 ? ' &middot; ' + cedi(r.left) + ' to go, about ' + cedi(r.perWeek) + ' a week until ' + esc(c.targetText) : '') + '</p></div>' : '';
  var evb = '';
  if (S.cfg.evDate && S.cfg.evName) { var past = S.cfg.evDate < today(); evb = '<div class="card" style="margin-top:18px"><div class="lbl">' + (past ? 'Last outing' : 'Next outing') + '</div><div class="big">' + esc(S.cfg.evName) + '</div><p class="muted">' + esc(niceDate(S.cfg.evDate)) + (S.cfg.evPlace ? ' &middot; ' + esc(S.cfg.evPlace) : '') + '</p><br><a class="btn s" href="#/events">See the plan</a></div>'; }
  return '<section class="sec"><span class="tag">Made with love</span><h1 class="h1">Friends who save together, <span style="color:var(--accent)">dazzle together.</span></h1><p class="lead">Our group is saving for ' + cedi(c.goal) + ' by ' + esc(c.targetText) + '. Everyone has their own share and pays whenever they can.</p></section>' +
    '<div class="grid stats"><div class="card"><div class="lbl">Saved so far</div><div class="big">' + cedi(c.saved) + '</div></div><div class="card"><div class="lbl">Yearly target</div><div class="big">' + cedi(c.goal) + '</div></div><div class="card"><div class="lbl">Members</div><div class="big">' + c.rows.length + '</div></div><div class="card"><div class="lbl">Reached</div><div class="big">' + c.pct.toFixed(1) + '%</div></div></div>' +
    '<div class="bar"><i style="width:' + c.pct.toFixed(1) + '%"></i></div>' + mine + evb;
}
function avatar(m) { return '<div class="ph">' + esc((m.name || '?').charAt(0)) + (imgOk(m.photo) ? '<img src="' + m.photo + '" alt="">' : '') + '</div>'; }
function membersView(c) {
  var cards = c.rows.map(function (r) {
    return '<a class="card" href="#/m/' + r.m.id + '" style="display:flex;flex-direction:column;gap:12px">' + avatar(r.m) + '<div class="h2" style="margin:0;font-size:30px">' + esc(r.m.name) + '</div><div class="muted" style="font-size:15px">' + esc(r.m.talent || '[Their work or talent]') + '</div><div class="bar"><i style="width:' + r.pct.toFixed(1) + '%"></i></div><div style="display:flex;justify-content:space-between;font-size:14px"><span>' + cedi(r.paid) + ' of ' + cedi(r.share) + '</span><span style="color:var(--accent);font-weight:600">View profile</span></div></a>';
  }).join('');
  var admin = '';
  if (isAdmin()) {
    var list = c.rows.map(function (r) {
      var k = S.contacts.filter(function (x) { return x.id === r.m.id; })[0] || {};
      return '<div class="row"><span><b>' + esc(r.m.name) + '</b><br><span class="muted" style="font-size:14px">' + esc(k.email || 'no email yet') + (k.phone ? ' &middot; ' + esc(k.phone) : '') + '</span></span><span style="display:flex;gap:8px"><button class="btn o s" data-act="editlogin" data-id="' + r.m.id + '">Email / phone</button><button class="btn o s" data-act="rmmember" data-id="' + r.m.id + '">Remove</button></span></div>';
    }).join('');
    admin = '<div class="card" style="margin-top:28px"><h2 class="h2">Admin: members</h2><p class="muted" style="margin-bottom:12px">Add each person with the email they will sign in with. The phone number is private to you.</p>' +
      '<div class="cols"><label class="f">Name<input data-d="nmName" value="' + esc(D('nmName')) + '"></label><label class="f">Email<input type="email" data-d="nmEmail" value="' + esc(D('nmEmail')) + '"></label><label class="f">Phone (optional)<input data-d="nmPhone" value="' + esc(D('nmPhone')) + '"></label></div>' +
      '<button class="btn" data-act="addmember">Add member</button> ' + (c.rows.length ? '' : '<button class="btn o" data-act="seedmembers">Add the original 10 names</button>') + '<p class="msg">' + esc(S.mmsg) + '</p>' + list + '</div>';
  }
  return '<section class="sec"><span class="tag">The group</span><h1 class="h1">Members</h1><p class="lead">Open a card to see someone\'s profile and how they are doing with their yearly share.</p></section><div class="grid mcards" style="margin-top:24px">' + cards + '</div>' + admin;
}
function lines(t) { return String(t || '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean); }
function profileView(c, id) {
  var r = rowOf(c, id); if (!r) return '<section class="sec"><h1 class="h1">Not found</h1><a class="btn" href="#/members">Back to members</a></section>';
  var m = r.m, can = isAdmin() || myMid() === id, editing = S.profEdit === id && can;
  if (editing) {
    return '<section class="sec"><span class="tag">Edit profile</span><h1 class="h1">' + esc(m.name) + '</h1></section><div class="card" style="max-width:640px">' +
      '<label class="f">Photo<input type="file" accept="image/*" data-act="photo" data-id="' + id + '"></label><p class="msg">' + esc(S.mmsg) + '</p>' +
      '<label class="f">Work or talent<input data-d="pTalent" value="' + esc(D('pTalent')) + '"></label>' +
      '<label class="f">Role in the group<input data-d="pRole" value="' + esc(D('pRole')) + '"></label>' +
      '<label class="f">About<textarea data-d="pBio">' + esc(D('pBio')) + '</textarea></label>' +
      '<label class="f">What ' + esc(m.name) + ' does (one per line)<textarea data-d="pDoes">' + esc(D('pDoes')) + '</textarea></label>' +
      '<label class="f">Get in touch (one per line). Everyone in the group can see this.<textarea data-d="pContact">' + esc(D('pContact')) + '</textarea></label>' +
      '<button class="btn" data-act="saveprofile" data-id="' + id + '">Save profile</button> <button class="btn o" data-act="cancelprofile">Cancel</button></div>';
  }
  var does = lines(m.does).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join(''), contact = lines(m.contact).map(function (x) { return '<p>' + esc(x) + '</p>'; }).join('');
  return '<section class="sec"><div class="cols" style="align-items:center"><div style="max-width:420px">' + avatar(m) + '</div><div><span class="tag">Member since ' + esc(String(m.joined || '2026').slice(0, 4)) + '</span><h1 class="h1">' + esc(m.name) + '</h1><p style="font-family:\'Barlow Condensed\',sans-serif;font-weight:700;font-size:26px;text-transform:uppercase;color:var(--accent)">' + esc(m.talent || '') + '</p>' + (can ? '<br><button class="btn" data-act="editprofile" data-id="' + id + '">Edit profile</button>' : '') + '</div></div></section>' +
    '<div class="grid stats"><div class="card"><div class="lbl">Target share</div><div class="big">' + cedi(r.share) + '</div></div><div class="card"><div class="lbl">Paid so far</div><div class="big">' + cedi(r.paid) + ' <span style="font-size:22px;color:var(--accent)">' + r.pct.toFixed(0) + '%</span></div></div><div class="card"><div class="lbl">Status</div><div class="big" style="font-size:34px;color:' + (r.behind ? 'var(--warn)' : 'var(--accent)') + '">' + esc(r.status) + '</div></div><div class="card"><div class="lbl">Role in the group</div><div class="big" style="font-size:34px">' + esc(m.role || 'MEMBER') + '</div></div></div>' +
    '<div class="paper"><div class="wrap cols"><div><h2 class="h2">About ' + esc(m.name) + '</h2><p>' + esc(m.bio || 'Nothing here yet.') + '</p></div><div><h2 class="h2">What ' + esc(m.name) + ' does</h2><ul style="margin:0;padding-left:20px">' + (does || '<li>Nothing here yet.</li>') + '</ul></div><div><h2 class="h2">Get in touch</h2>' + (contact || '<p>Nothing here yet.</p>') + '</div></div></div><p style="margin-top:24px"><a class="btn o" href="#/members">Back to members</a></p>';
}
function payView(c) {
  var admin = isAdmin(), opts = '<option value="">Choose who paid</option>' + c.rows.map(function (r) { return '<option value="' + r.m.id + '"' + (D('pMid') === r.m.id ? ' selected' : '') + '>' + esc(r.m.name) + '</option>'; }).join('');
  var ranked = c.rows.slice().sort(function (a, b) { return b.pct - a.pct || b.paid - a.paid; });
  var stand = ranked.map(function (r, i) { return '<div class="row" style="display:block"><div style="display:flex;justify-content:space-between;gap:10px"><b>#' + (i + 1) + ' ' + esc(r.m.name) + '</b><span style="color:' + (r.behind ? 'var(--warn)' : 'var(--accent)') + '">' + esc(r.status) + '</span></div><div class="bar" style="margin:8px 0"><i style="width:' + r.pct.toFixed(1) + '%"></i></div><span class="muted" style="font-size:14px">' + cedi(r.paid) + ' of ' + cedi(r.share) + (r.left > 0 ? ' &middot; ' + cedi(r.perWeek) + ' a week' : '') + '</span></div>'; }).join('');
  var pays = S.payments.slice().sort(function (a, b) { return (b.at || 0) - (a.at || 0); });
  var plist = pays.slice(0, 100).map(function (p) {
    var r = rowOf(c, p.mid); if (!r) return '';
    if (admin && S.editPay === p.id) return '<div class="row"><div style="display:flex;flex-wrap:wrap;gap:8px;width:100%"><select data-d="eMid" style="flex:1 1 140px">' + c.rows.map(function (x) { return '<option value="' + x.m.id + '"' + ((D('eMid') || p.mid) === x.m.id ? ' selected' : '') + '>' + esc(x.m.name) + '</option>'; }).join('') + '</select><input type="number" min="0" data-d="eAmt" value="' + esc(D('eAmt')) + '" style="flex:1 1 100px"><input data-d="eTid" placeholder="Transaction ID" value="' + esc(D('eTid')) + '" style="flex:1 1 140px"><button class="btn s" data-act="savepay" data-id="' + p.id + '">Save</button><button class="btn o s" data-act="cancelpay">Cancel</button></div></div>';
    return '<div class="row"><span><b>' + esc(r.m.name) + '</b> <span class="muted">' + esc(niceDate(p.ts)) + '</span>' + (p.tid ? '<br><span class="muted" style="font-size:13px">ID: ' + esc(p.tid) + '</span>' : '') + '</span><span style="display:flex;flex-direction:column;align-items:flex-end;gap:6px"><b style="color:var(--accent)">+ ' + cedi(p.amt) + '</b>' + (admin ? '<span style="display:flex;gap:6px"><button class="btn o s" data-act="receipt" data-id="' + p.id + '">Receipt</button><button class="btn o s" data-act="editpay" data-id="' + p.id + '">Edit</button><button class="btn o s" data-act="delpay" data-id="' + p.id + '">Delete</button></span>' : '') + '</span></div>';
  }).join('') || '<p class="muted">No payments yet.</p>';
  var form = '';
  if (admin) {
    form = '<div class="card"><h2 class="h2">Add a payment</h2><label class="f">Who paid?<select data-d="pMid">' + opts + '</select></label><label class="f">Amount (\u20b5)<input type="number" min="0" placeholder="0" data-d="pAmt" value="' + esc(D('pAmt')) + '"></label><label class="f">Transaction ID<input data-d="pTid" value="' + esc(D('pTid')) + '"></label><button class="btn" data-act="addpay">Add payment</button><p class="msg">' + esc(S.payMsg || '') + '</p>' +
      (S.lastReceipt ? '<div style="border:1px solid var(--accent);border-radius:14px;padding:14px;margin-top:6px"><b style="color:var(--accent)">Payment received. A message was sent to the member\'s Alerts.</b><p class="pre muted" style="font-size:15px;margin:8px 0">' + esc(S.lastReceipt.text) + '</p><div style="display:flex;flex-wrap:wrap;gap:8px"><button class="btn s" data-act="copyrc">Copy message</button><a class="btn o s" target="_blank" rel="noopener" href="' + esc(waLink(S.lastReceipt.mid, S.lastReceipt.text)) + '">Send on WhatsApp</a></div><p class="msg" style="font-size:14px">' + esc(S.copyMsg) + '</p></div>' : '') + '</div>';
  }
  var behind = c.rows.filter(function (r) { return r.behind; });
  var rem = admin && behind.length ? '<div class="card" style="border-color:var(--warn);margin-top:18px"><h2 class="h2" style="color:var(--warn)">Reminders: ' + behind.length + ' behind on payments</h2><p class="muted" style="margin-bottom:8px">Reminders go to members\' Alerts automatically once a week. You can also send them now or on WhatsApp.</p>' + behind.map(function (r) { return '<div class="row"><span><b>' + esc(r.m.name) + '</b><br><span class="muted" style="font-size:14px">' + esc(r.status) + ' &middot; paid ' + cedi(r.paid) + ' of ' + cedi(r.share) + '</span></span><a class="btn o s" target="_blank" rel="noopener" href="' + esc(waLink(r.m.id, remindText(c, r))) + '">WhatsApp</a></div>'; }).join('') + '<br><button class="btn warn" data-act="remindnow">Send reminders to Alerts now</button><p class="msg">' + esc(S.remMsg || '') + '</p></div>' : '';
  var cfgbox = '';
  if (admin) {
    cfgbox = '<div class="card" style="margin-top:18px"><h2 class="h2">Admin: target and shares</h2><div class="cols"><label class="f">Yearly goal (\u20b5)<input type="number" min="0" data-d="cGoal" value="' + esc(D('cGoal') || c.goal) + '"></label><label class="f">Finish by<input type="date" data-d="cTarget" value="' + esc(D('cTarget') || c.target) + '"></label></div><button class="btn" data-act="savecfg">Save</button> <button class="btn o" data-act="toggleshares">' + (S.editShares ? 'Hide' : 'Set') + ' individual shares</button>' +
      (S.editShares ? '<div style="margin-top:14px">' + c.rows.map(function (r) { return '<label class="f" style="flex-direction:row;align-items:center;gap:10px"><span style="flex:0 0 110px">' + esc(r.m.name) + '</span><input type="number" min="0" data-share="' + r.m.id + '" value="' + esc(S.draft['sh_' + r.m.id] != null ? S.draft['sh_' + r.m.id] : r.share) + '" data-d="sh_' + r.m.id + '"></label>'; }).join('') + '<button class="btn" data-act="saveshares">Save shares</button> <button class="btn o" data-act="resetshares">Make everyone equal</button></div>' : '') + '<p class="msg">' + esc(S.cfgMsg || '') + '</p></div>';
  }
  return '<section class="sec"><span class="tag">Everyone has a target</span><h1 class="h1">Our <span style="color:var(--accent)">contributions</span></h1><p class="lead">The yearly target is shared out between the members. Each person pays whenever they can.</p></section>' +
    '<div class="grid stats"><div class="card"><div class="lbl">Saved so far</div><div class="big">' + cedi(c.saved) + '</div></div><div class="card"><div class="lbl">Yearly target</div><div class="big">' + cedi(c.goal) + '</div></div><div class="card"><div class="lbl">Finish by</div><div class="big" style="font-size:34px">' + esc(c.targetText) + '</div></div></div>' +
    '<div class="cols">' + form + '<div class="card"><h2 class="h2">Latest payments</h2><div class="scroll" style="max-height:345px">' + plist + '</div></div></div>' + rem +
    '<div class="card" style="margin-top:18px"><h2 class="h2">Where everyone stands</h2>' + stand + '</div>' + cfgbox;
}
function eventsView(c) {
  var cfg = S.cfg, admin = isAdmin(), mid = myMid(), going = S.rsvps.filter(function (x) { return x.going; });
  var names = going.map(function (g) { var m = S.members.filter(function (q) { return q.id === g.id; })[0]; return m ? m.name : ''; }).filter(Boolean);
  var has = !!(cfg.evName && cfg.evDate), mine = going.some(function (g) { return g.id === mid; });
  var ed = admin ? '<div class="card" style="margin-top:18px"><h2 class="h2">Admin: edit the event</h2><div class="cols"><label class="f">Name<input data-d="eName" value="' + esc(D('eName') || cfg.evName || '') + '"></label><label class="f">Date<input type="date" data-d="eDate" value="' + esc(D('eDate') || cfg.evDate || '') + '"></label></div><div class="cols"><label class="f">Place<input data-d="ePlace" value="' + esc(D('ePlace') || cfg.evPlace || '') + '"></label><label class="f">Budget (\u20b5)<input type="number" min="0" data-d="eBudget" value="' + esc(D('eBudget') || cfg.evBudget || '') + '"></label></div><label class="f">The plan (one per line)<textarea data-d="ePlan">' + esc(D('ePlan') || cfg.evPlan || '') + '</textarea></label><label class="f">What to bring (one per line)<textarea data-d="eBring">' + esc(D('eBring') || cfg.evBring || '') + '</textarea></label><button class="btn" data-act="saveevent">Save event</button> ' + (has ? '<button class="btn o" data-act="finishevent">Finish this event</button>' : '') + '<p class="msg">' + esc(S.evMsg) + '</p></div>' : '';
  var main = has ? '<div class="grid stats"><div class="card"><div class="lbl">Date</div><div class="big" style="font-size:34px">' + esc(niceDate(cfg.evDate)) + '</div></div><div class="card"><div class="lbl">Place</div><div class="big" style="font-size:34px">' + esc(cfg.evPlace || 'To be decided') + '</div></div><div class="card"><div class="lbl">Budget</div><div class="big">' + cedi(num(cfg.evBudget)) + '</div></div><div class="card"><div class="lbl">Going</div><div class="big">' + going.length + '</div></div></div>' +
    (mid && cfg.evDate >= today() ? '<button class="btn ' + (mine ? 'o' : '') + '" data-act="rsvp">' + (mine ? 'I am not going' : 'I am going') + '</button>' : '') + '<p class="muted" style="margin-top:10px">' + (names.length ? 'Going: ' + esc(names.join(', ')) : 'Nobody has said yes yet.') + '</p>' +
    '<div class="cols" style="margin-top:20px"><div class="card"><h2 class="h2">The plan</h2>' + (lines(cfg.evPlan).map(function (x) { return '<p>&bull; ' + esc(x) + '</p>'; }).join('') || '<p class="muted">Not set yet.</p>') + '</div><div class="card"><h2 class="h2">What to bring</h2>' + (lines(cfg.evBring).map(function (x) { return '<p>&bull; ' + esc(x) + '</p>'; }).join('') || '<p class="muted">Not set yet.</p>') + '</div></div>' : '<p class="muted" style="margin-top:20px">No event is planned right now.</p>';
  var past = S.past.slice().sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); }).map(function (p) { return '<div class="row"><span><b>' + esc(p.name) + '</b><br><span class="muted" style="font-size:14px">' + esc(niceDate(p.date)) + (p.place ? ' &middot; ' + esc(p.place) : '') + ' &middot; ' + (p.going || 0) + ' went &middot; budget ' + cedi(num(p.budget)) + ' &middot; spent ' + cedi(num(p.spent)) + '</span></span></div>'; }).join('');
  return '<section class="sec"><span class="tag">Together</span><h1 class="h1">' + esc(has ? cfg.evName : 'Events') + '</h1></section>' + main + ed + (past ? '<div class="card" style="margin-top:18px"><h2 class="h2">Past events</h2>' + past + '</div>' : '');
}
function galleryView() {
  var items = S.gallery.slice().sort(function (a, b) { return (b.at || 0) - (a.at || 0); }), admin = isAdmin();
  return '<section class="sec"><span class="tag">Moments together</span><h1 class="h1">Gallery</h1></section><label class="btn" style="margin:8px 0 20px;cursor:pointer">Upload photos<input type="file" accept="image/*" multiple data-act="gphoto" style="position:absolute;width:1px;height:1px;opacity:0"></label><p class="msg">' + esc(S.gmsg || '') + '</p>' +
    '<div class="grid gal">' + (items.map(function (g) { return '<div>' + (imgOk(g.data) ? '<img src="' + g.data + '" alt="Group photo">' : '') + (admin || g.by === myMid() ? '<button class="btn o s" style="margin-top:8px" data-act="delphoto" data-id="' + g.id + '">Remove</button>' : '') + '</div>'; }).join('') || '<p class="muted">No photos yet.</p>') + '</div>';
}
function financeView(c) {
  var admin = isAdmin(), inAcct = c.saved + c.otherIn - c.spent;
  var list = S.fin.slice().sort(function (a, b) { return (b.at || 0) - (a.at || 0); }).map(function (f) { return '<div class="row"><span><b>' + esc(f.cat || (f.type === 'in' ? 'Income' : 'Spending')) + '</b> <span class="muted">' + esc(niceDate(f.ts)) + '</span><br><span class="muted" style="font-size:14px">' + esc(f.note || '') + '</span></span><span style="display:flex;align-items:center;gap:8px"><b style="color:' + (f.type === 'in' ? 'var(--accent)' : 'var(--warn)') + '">' + (f.type === 'in' ? '+ ' : '- ') + cedi(f.amt) + '</b>' + (admin ? '<button class="btn o s" data-act="delfin" data-id="' + f.id + '">Delete</button>' : '') + '</span></div>'; }).join('') || '<p class="muted">Nothing recorded yet.</p>';
  var form = admin ? '<div class="card"><h2 class="h2">Add income or spending</h2><label class="f">Type<select data-d="fType"><option value="out"' + (D('fType') !== 'in' ? ' selected' : '') + '>Spending</option><option value="in"' + (D('fType') === 'in' ? ' selected' : '') + '>Other income</option></select></label><label class="f">Category (for an event, use its name)<input data-d="fCat" value="' + esc(D('fCat')) + '"></label><label class="f">Amount (\u20b5)<input type="number" min="0" data-d="fAmt" value="' + esc(D('fAmt')) + '"></label><label class="f">Note<input data-d="fNote" value="' + esc(D('fNote')) + '"></label><button class="btn" data-act="addfin">Add</button><p class="msg">' + esc(S.fmsg || '') + '</p></div>' : '';
  var mon = S.finMonth || today().slice(0, 7);
  return '<section class="sec"><span class="tag">Money matters</span><h1 class="h1">Finance</h1><p class="lead">What came in, what was spent and what is left. Member contributions are counted automatically.</p></section>' +
    '<div class="grid stats"><div class="card"><div class="lbl">From members</div><div class="big">' + cedi(c.saved) + '</div></div><div class="card"><div class="lbl">Other income</div><div class="big">' + cedi(c.otherIn) + '</div></div><div class="card"><div class="lbl">Spent</div><div class="big">' + cedi(c.spent) + '</div></div><div class="card"><div class="lbl">In the account</div><div class="big" style="color:var(--accent)">' + cedi(inAcct) + '</div></div></div>' +
    '<div class="cols">' + form + '<div class="card"><h2 class="h2">Records</h2><div class="scroll" style="max-height:420px">' + list + '</div></div></div>' +
    '<div class="card" style="margin-top:18px"><h2 class="h2">Monthly statement</h2><div style="display:flex;flex-wrap:wrap;gap:12px;align-items:end"><label class="f" style="margin:0"><span>Month</span><input type="month" data-act="finmonth" value="' + esc(mon) + '"></label><button class="btn" data-act="statement">Download statement (opens in Excel)</button></div></div>';
}
function alertsView(c) {
  var admin = isAdmin(), list = S.notes.slice().sort(function (a, b) { return (b.at || 0) - (a.at || 0); });
  var items = list.map(function (n) {
    var m = S.members.filter(function (q) { return q.id === n.mid; })[0];
    return '<div class="note ' + (!n.read && !admin ? 'un' : '') + '"><div class="muted" style="font-size:13px">' + (admin && m ? 'To ' + esc(m.name) + ' &middot; ' : '') + esc(n.kind === 'receipt' ? 'Payment received' : 'Reminder') + ' &middot; ' + esc(new Date(n.at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })) + '</div><p class="pre">' + esc(n.text) + '</p></div>';
  }).join('') || '<p class="muted">No alerts yet. You will see payment receipts and reminders here.</p>';
  return '<section class="sec"><span class="tag">For you</span><h1 class="h1">Alerts</h1></section><div style="max-width:720px">' + items + '</div>';
}

// ---------- actions ----------
function resize(file, max, q) {
  return new Promise(function (res, rej) {
    var fr = new FileReader();
    fr.onerror = rej;
    fr.onload = function () {
      var im = new Image(); im.onerror = rej;
      im.onload = function () {
        var k = Math.min(1, max / Math.max(im.width, im.height)), cv = document.createElement('canvas');
        cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k);
        cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
        var out = cv.toDataURL('image/jpeg', q); if (out.length > 380000) out = cv.toDataURL('image/jpeg', .5);
        res(out);
      };
      im.src = fr.result;
    };
    fr.readAsDataURL(file);
  });
}
function copy(text, key) {
  var done = function (ok) { S[key] = ok ? 'Copied. Paste it in WhatsApp or SMS.' : 'Could not copy. Select the text and copy it yourself.'; render(); };
  try { navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(false); }); } catch (e) { done(false); }
}
async function setLogin(mid, email, phone) {
  var old = S.contacts.filter(function (x) { return x.id === mid; })[0] || {}, ne = emailKey(email);
  if (old.email && old.email !== ne) await DB.del('allow/' + old.email);
  if (ne) await DB.set('allow/' + ne, { mid: mid });
  await DB.set('contacts/' + mid, { email: ne, phone: String(phone || '').trim() });
}
function monthCsv(c, ym) {
  var rows = [['Date', 'Type', 'Who or category', 'Transaction ID', 'Amount (GHS)', 'Note']];
  var inM = function (t) { return String(t || '').slice(0, 7) === ym; }, q = function (v) { v = String(v == null ? '' : v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
  var tIn = 0, tOut = 0, tMem = 0;
  S.payments.filter(function (p) { return inM(p.ts); }).sort(function (a, b) { return String(a.ts).localeCompare(String(b.ts)); }).forEach(function (p) { var m = S.members.filter(function (x) { return x.id === p.mid; })[0]; tMem += num(p.amt); rows.push([p.ts, 'Member payment', m ? m.name : '', p.tid || '', num(p.amt), '']); });
  S.fin.filter(function (f) { return inM(f.ts); }).sort(function (a, b) { return String(a.ts).localeCompare(String(b.ts)); }).forEach(function (f) { if (f.type === 'in') tIn += num(f.amt); else tOut += num(f.amt); rows.push([f.ts, f.type === 'in' ? 'Other income' : 'Spending', f.cat || '', '', num(f.amt), f.note || '']); });
  rows.push([], ['', 'Member payments', '', '', tMem], ['', 'Other income', '', '', tIn], ['', 'Spendings', '', '', tOut], ['', 'Net for the month', '', '', tMem + tIn - tOut]);
  return '\ufeff' + rows.map(function (r) { return r.map(q).join(','); }).join('\r\n');
}

var A = {
  theme: function (el) { setPref('dl2-theme', el.dataset.v); render(); },
  mode: function (el) { setPref('dl2-mode', el.dataset.v); render(); },
  signout: function () { DB.signOut(); },
  authmode: function (el, ev) { ev.preventDefault(); S.authMode = el.dataset.v; S.authMsg = ''; render(); },
  auth: async function () {
    var em = emailKey(D('lgEmail')), pw = D('lgPass'); S.authMsg = '';
    if (!em) { S.authMsg = 'Type your email.'; return render(); }
    try {
      if (S.authMode === 'reset') { await DB.reset(em); S.authMsg = 'If that email has an account, a reset link is on its way.'; }
      else if (!pw || pw.length < 6) { S.authMsg = 'Password must be at least 6 characters.'; }
      else if (S.authMode === 'up') await DB.signUp(em, pw);
      else await DB.signIn(em, pw);
    } catch (e) {
      var code = String(e && e.code || '');
      S.authMsg = /email-already/.test(code) ? 'That email already has an account. Use Sign in.' : /weak/.test(code) ? 'Choose a stronger password.' : /user-not-found|wrong-password|invalid-credential/.test(code) ? 'Email or password is not right.' : 'Could not sign in. Check your internet.';
    }
    render();
  },
  addmember: async function () {
    var name = String(D('nmName')).trim().replace(/\s+/g, ' '), em = emailKey(D('nmEmail'));
    if (!name) { S.mmsg = 'Type the name first.'; return render(); }
    if (S.members.some(function (m) { return m.name.toLowerCase() === name.toLowerCase(); })) { S.mmsg = name + ' is already in the group.'; return render(); }
    try {
      var id = await DB.add('members', { name: name, order: S.members.length + 1, joined: today(), talent: '', role: '', bio: '', does: '', contact: '' });
      await setLogin(id, em, D('nmPhone'));
      S.draft.nmName = S.draft.nmEmail = S.draft.nmPhone = ''; S.mmsg = name + ' was added.' + (em ? '' : ' Add an email so they can sign in.');
    } catch (e) { fail(e); }
    render();
  },
  seedmembers: async function () {
    try { var names = ['Priscy', 'Erica', 'Mercy', 'Mavis', 'Joe', 'Esther', 'Sami', 'Naa Shika', 'Franka', 'Enoch']; for (var i = 0; i < names.length; i++) await DB.add('members', { name: names[i], order: i + 1, joined: '2026-12-14', talent: '', role: '', bio: '', does: '', contact: '' }); S.mmsg = 'Added. Now press Email / phone on each person to set their email.'; } catch (e) { fail(e); }
    render();
  },
  editlogin: async function (el) {
    var id = el.dataset.id, k = S.contacts.filter(function (x) { return x.id === id; })[0] || {};
    var em = window.prompt('Email this person will sign in with:', k.email || ''); if (em === null) return;
    var ph = window.prompt('Phone number (only you can see it). Leave empty for none:', k.phone || ''); if (ph === null) return;
    try { await setLogin(id, em, ph); toast('Saved.'); } catch (e) { fail(e); }
  },
  rmmember: async function (el) {
    var id = el.dataset.id, m = S.members.filter(function (x) { return x.id === id; })[0]; if (!m || !window.confirm('Remove ' + m.name + '? Their payments stay in the records.')) return;
    try { var k = S.contacts.filter(function (x) { return x.id === id; })[0]; if (k && k.email) await DB.del('allow/' + k.email); await DB.del('contacts/' + id); await DB.del('members/' + id); } catch (e) { fail(e); }
  },
  editprofile: function (el) { var m = S.members.filter(function (x) { return x.id === el.dataset.id; })[0]; S.profEdit = el.dataset.id; S.mmsg = ''; S.draft.pTalent = m.talent || ''; S.draft.pRole = m.role || ''; S.draft.pBio = m.bio || ''; S.draft.pDoes = m.does || ''; S.draft.pContact = m.contact || ''; render(); },
  cancelprofile: function () { S.profEdit = null; render(); },
  saveprofile: async function (el) {
    try { await DB.set('members/' + el.dataset.id, { talent: D('pTalent').trim(), role: D('pRole').trim(), bio: D('pBio').trim(), does: D('pDoes'), contact: D('pContact'), done: true }, true); S.profEdit = null; toast('Profile saved.'); } catch (e) { fail(e); }
    render();
  },
  photo: async function (el) {
    var f = el.files && el.files[0]; if (!f) return; S.mmsg = 'Saving photo...';
    try { var d = await resize(f, 600, .8); await DB.set('members/' + el.dataset.id, { photo: d }, true); S.mmsg = 'Photo saved.'; } catch (e) { S.mmsg = 'Could not save that photo.'; }
    el.value = ''; S.dirty = false; render();
  },
  addpay: async function () {
    var mid = D('pMid'), amt = num(D('pAmt')), tid = D('pTid').trim(), c = calc();
    if (!mid || !rowOf(c, mid)) { S.payMsg = 'Choose who paid first.'; return render(); }
    if (!(amt > 0)) { S.payMsg = 'Type the amount first.'; return render(); }
    if (tid && S.payments.some(function (p) { return p.tid && p.tid.toLowerCase() === tid.toLowerCase(); })) { S.payMsg = 'That transaction ID was already added.'; return render(); }
    try {
      await DB.add('payments', { mid: mid, amt: amt, tid: tid, ts: today(), at: Date.now() });
      var c2 = c, r = rowOf(c, mid), paidNow = r.paid + amt;
      var left = Math.max(0, r.share - paidNow), nm = r.m.name;
      var text = 'Hello ' + nm + ', your payment to Dazzling & Lame was received.\nAmount: ' + cedi(amt) + '\nTransaction ID: ' + (tid || 'not recorded') + '\nPaid so far: ' + cedi(paidNow) + ' of your ' + cedi(r.share) + ' target\n' + (left > 0 ? 'Left to reach your target: ' + cedi(left) + ' (about ' + cedi(Math.ceil(left / c2.weeks)) + ' a week until ' + c2.targetText + ')' : 'You have completed your target. Thank you!') + '\nThank you!';
      await sendNote(mid, 'receipt', text);
      S.lastReceipt = { mid: mid, text: text }; S.copyMsg = ''; S.payMsg = 'Added ' + cedi(amt) + ' for ' + nm + '.';
      S.draft.pMid = S.draft.pAmt = S.draft.pTid = '';
    } catch (e) { fail(e); }
    render();
  },
  copyrc: function () { if (S.lastReceipt) copy(S.lastReceipt.text, 'copyMsg'); },
  receipt: function (el) { var p = S.payments.filter(function (x) { return x.id === el.dataset.id; })[0]; if (!p) return; S.lastReceipt = { mid: p.mid, text: receiptText(calc(), p.mid, num(p.amt), p.tid) }; S.copyMsg = ''; render(); window.scrollTo(0, 0); },
  editpay: function (el) { var p = S.payments.filter(function (x) { return x.id === el.dataset.id; })[0]; S.editPay = p.id; S.draft.eMid = p.mid; S.draft.eAmt = String(p.amt); S.draft.eTid = p.tid || ''; render(); },
  cancelpay: function () { S.editPay = null; render(); },
  savepay: async function (el) {
    var amt = num(D('eAmt')); if (!(amt > 0)) return;
    try { await DB.set('payments/' + el.dataset.id, { mid: D('eMid'), amt: amt, tid: D('eTid').trim() }, true); S.editPay = null; } catch (e) { fail(e); }
    render();
  },
  delpay: async function (el) { if (!window.confirm('Delete this payment?')) return; try { await DB.del('payments/' + el.dataset.id); } catch (e) { fail(e); } },
  remindnow: async function () { try { var n = await runReminders(calc(), true); S.remMsg = n ? 'Sent ' + n + ' reminder' + (n > 1 ? 's' : '') + '.' : 'Nobody is behind.'; } catch (e) { fail(e); } render(); },
  savecfg: async function () { try { await DB.set('config/group', { goal: num(D('cGoal')) || 10000, target: D('cTarget') || '2027-12-31' }, true); S.cfgMsg = 'Saved.'; S.draft.cGoal = S.draft.cTarget = ''; } catch (e) { fail(e); } render(); },
  toggleshares: function () { S.editShares = !S.editShares; if (!S.editShares) Object.keys(S.draft).forEach(function (k) { if (k.indexOf('sh_') === 0) delete S.draft[k]; }); render(); },
  saveshares: async function () {
    var ov = {}; calc().rows.forEach(function (r) { var v = S.draft['sh_' + r.m.id]; ov[r.m.id] = v != null && v !== '' ? num(v) : r.share; });
    try { await DB.set('config/group', { overrides: ov }, true); S.cfgMsg = 'Shares saved.'; S.editShares = false; } catch (e) { fail(e); } render();
  },
  resetshares: async function () { try { await DB.set('config/group', { overrides: {} }, true); S.cfgMsg = 'Everyone has an equal share again.'; S.editShares = false; } catch (e) { fail(e); } render(); },
  rsvp: async function () { var mid = myMid(); if (!mid) return; var going = S.rsvps.some(function (g) { return g.id === mid && g.going; }); try { await DB.set('rsvps/' + mid, { going: !going }); } catch (e) { fail(e); } },
  saveevent: async function () {
    var g = function (k, f) { return D(k) !== '' ? D(k) : (S.cfg[f] || ''); };
    try { await DB.set('config/group', { evName: g('eName', 'evName').trim(), evDate: g('eDate', 'evDate'), evPlace: g('ePlace', 'evPlace').trim(), evBudget: g('eBudget', 'evBudget'), evPlan: g('ePlan', 'evPlan'), evBring: g('eBring', 'evBring') }, true); ['eName', 'eDate', 'ePlace', 'eBudget', 'ePlan', 'eBring'].forEach(function (k) { delete S.draft[k]; }); S.evMsg = 'Event saved.'; } catch (e) { fail(e); }
    render();
  },
  finishevent: async function () {
    if (!window.confirm('Finish this event? It moves to Past events and the event is cleared.')) return;
    var cfg = S.cfg, name = cfg.evName, going = S.rsvps.filter(function (g) { return g.going; });
    var spent = S.fin.filter(function (f) { return f.type !== 'in' && String(f.cat || '').toLowerCase() === String(name).toLowerCase(); }).reduce(function (a, f) { return a + num(f.amt); }, 0);
    try {
      await DB.add('events', { name: name, date: cfg.evDate, place: cfg.evPlace || '', budget: num(cfg.evBudget), spent: spent, going: going.length });
      for (var i = 0; i < S.rsvps.length; i++) await DB.del('rsvps/' + S.rsvps[i].id);
      await DB.set('config/group', { evName: '', evDate: '', evPlace: '', evBudget: '', evPlan: '', evBring: '' }, true); S.evMsg = 'Event finished and saved in Past events.';
    } catch (e) { fail(e); }
    render();
  },
  gphoto: async function (el) {
    var files = Array.prototype.slice.call(el.files || []); if (!files.length) return; S.gmsg = 'Saving...'; render();
    var n = 0;
    for (var i = 0; i < files.length; i++) { try { var d = await resize(files[i], 1200, .72); await DB.add('gallery', { data: d, by: myMid() || 'admin', at: Date.now() }); n++; } catch (e) { fail(e); } }
    S.gmsg = n + ' photo' + (n === 1 ? '' : 's') + ' added.'; el.value = ''; render();
  },
  delphoto: async function (el) { if (!window.confirm('Remove this photo?')) return; try { await DB.del('gallery/' + el.dataset.id); } catch (e) { fail(e); } },
  addfin: async function () {
    var amt = num(D('fAmt')); if (!(amt > 0)) { S.fmsg = 'Type the amount first.'; return render(); }
    try { await DB.add('fin', { type: D('fType') === 'in' ? 'in' : 'out', cat: D('fCat').trim(), amt: amt, note: D('fNote').trim(), ts: today(), at: Date.now() }); S.draft.fAmt = S.draft.fCat = S.draft.fNote = ''; S.fmsg = 'Added.'; } catch (e) { fail(e); }
    render();
  },
  delfin: async function (el) { if (!window.confirm('Delete this record?')) return; try { await DB.del('fin/' + el.dataset.id); } catch (e) { fail(e); } },
  statement: function () {
    var ym = S.finMonth || today().slice(0, 7), blob = new Blob([monthCsv(calc(), ym)], { type: 'text/csv;charset=utf-8' }), a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'Dazzling and Lame statement ' + ym + '.csv'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
  }
};

document.addEventListener('click', function (e) {
  var el = e.target.closest && e.target.closest('[data-act]'); if (!el || el.tagName === 'INPUT') return;
  var f = A[el.dataset.act]; if (f) f(el, e);
});
document.addEventListener('change', function (e) {
  var el = e.target; if (!el || !el.dataset) return;
  if (el.dataset.act === 'photo' || el.dataset.act === 'gphoto') { A[el.dataset.act](el, e); return; }
  if (el.dataset.act === 'finmonth') { S.finMonth = el.value; return; }
});
document.addEventListener('input', function (e) { var el = e.target; if (el && el.dataset && el.dataset.d) S.draft[el.dataset.d] = el.value; });
document.addEventListener('change', function (e) { var el = e.target; if (el && el.dataset && el.dataset.d) S.draft[el.dataset.d] = el.value; });
document.addEventListener('focusout', function () { setTimeout(function () { if (S.dirty) render(); }, 80); });
window.addEventListener('hashchange', function () { S.dirty = false; var a = document.activeElement; if (a && a.blur) a.blur(); S.editPay = null; render(); window.scrollTo(0, 0); });
S.payMsg = ''; S.cfgMsg = ''; S.remMsg = ''; S.fmsg = ''; S.gmsg = '';
boot();
