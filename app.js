// Dazzling & Lame: runs the prototype's pages exactly as designed, with logins and saving on top.
import { connect, ADMIN_EMAIL } from './data.js?v=10';
import { render as tpl, handlers, reset } from './engine.js?v=10';
import { createStore } from './store.js?v=10';

var root = document.getElementById('app'), toastEl = document.getElementById('toast');
var DB = null, store = null;
var alDate = '', editPay = false, mailCfg = null, user = null, allow, ready = false, cfgRaw = {}, notes = [], contacts = [];
var authMode = 'in', authMsg = '', form = { email: '', pass: '' }, adminMsg = '';
var pendingRender = false, lastVals = {}, subs = [], pages = {}, insts = {}, rafId = 0, autoDone = false;
var ORIGINALS = ['Priscy', 'Erica', 'Mercy', 'Mavis', 'Joe', 'Esther', 'Sami', 'Naa Shika', 'Franka', 'Enoch'];
var ENOCH = { talent: 'INFORMATION studies and PSYCHOLOGY major [UG]', role: 'PRESIDENT', bio: 'Enoch is a calm, dedicated and insightful member of the group. He enjoys playing footbal and listening to music as well as watching movies. Enoch is an Information studies and Psychology Major at the University of Ghana, Legon. He adds a unique touch to the group through his wisdom, humility and willingness to engage.', does: 'Student [University of Ghana}\nOffice Assistant {P.C.Y.D.C.}', contact: '', done: true };
var ROUTES = { '': 'Main', members: 'Members', pay: 'Contributions', events: 'Events', gallery: 'Gallery', finance: 'Finance', profile: 'Profile', alerts: 'Alerts' };

var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
var emailKey = function (e) { return String(e || '').trim().toLowerCase(); };
var today = function () { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); };
var isAdmin = function () { return !!user && user.email === ADMIN_EMAIL; };
var myId = function () { return allow && allow.mid || null; };
var myName = function () { return myId() ? store.nameById(myId()) || '' : ''; };
function toast(t) { toastEl.textContent = t; toastEl.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(function () { toastEl.hidden = true; }, 3500); }
var fail = function (e) { console.error(e); toast(/permission|insufficient/i.test(String(e && e.message)) ? 'You are not allowed to do that.' : 'Could not save. Check your internet and try again.'); };
function schedule() { if (!rafId) rafId = requestAnimationFrame(render); }

// ---------- the prototype's tiny component base ----------
function DCLogic() { this.props = {}; this.state = {}; }
DCLogic.prototype.setState = function () { schedule(); };

async function loadPages() {
  var names = ['Main', 'Members', 'Contributions', 'Events', 'Gallery', 'Finance', 'Profile'];
  await Promise.all(names.map(async function (n) {
    var r = await Promise.all([fetch('pages/' + n + '.html', { cache: 'no-cache' }), fetch('pages/' + n + '.js', { cache: 'no-cache' })]);
    if (!r[0].ok || !r[1].ok) throw new Error('Missing page ' + n);
    var html = await r[0].text(), code = await r[1].text();
    var Cls = new Function('DCLogic', code + '\nreturn Component;')(DCLogic);
    var inst = new Cls();
    inst.dlGet = function () { return store.get(); };
    inst.dlPatch = function (p) { store.patch(p); };
    inst.dlSync = function () {};
    pages[n] = html; insts[n] = inst;
  }));
}

window.claude = { use: async function (n) {
  if (n !== 'downloads') return null;
  return { save: async function (o) {
    var a = document.createElement('a'), url = URL.createObjectURL(o.data instanceof Blob ? o.data : new Blob([o.data]));
    a.href = url; a.download = o.filename; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 1500);
  } };
} };

// ---------- notes, contacts, logins ----------
function contactOf(mid) { return contacts.filter(function (c) { return c.id === mid; })[0] || {}; }
async function sendNote(mid, kind, text) {
  await DB.add('notes', { mid: mid, kind: kind, text: text, at: Date.now(), read: false });
  if (cfgRaw.smsOn) { var ph = contactOf(mid).phone; if (ph) await DB.add('outbox', { mid: mid, to: ph, text: text, status: 'pending', at: Date.now() }); }
}
async function mailReceipt(mid, text) {
  var c = mailCfg;
  if (!c || !c.svc || !c.key || !c.tplPay) return;
  var to = contactOf(mid).email; if (!to) { toast('No login email for ' + (store.nameById(mid) || 'that member') + ', so no email receipt was sent.'); return; }
  var g1 = function (re) { var m = String(text).match(re); return m ? m[1] : ''; };
  try {
    var r = await fetch('https://api.emailjs.com/api/v1.0/email/send', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ service_id: c.svc, template_id: c.tplPay, user_id: c.key, template_params: { to_email: to, to_name: store.nameById(mid) || '', message: text, amount: g1(/Amount: (\S+)/), paid: g1(/Paid so far: (\S+)/), target: g1(/of your (\S+) target/), left: g1(/Left to reach your target: (\S+)/) || '\u20b50', tid: g1(/Transaction ID: ([^\n]+)/), site_link: location.origin + location.pathname } }) });
    toast(r.ok ? 'Receipt emailed to ' + (store.nameById(mid) || to) + '.' : 'Receipt saved, but the email could not be sent.');
  } catch (e) { toast('Receipt saved, but the email could not be sent.'); }
}
async function setLogin(mid, email, phone) {
  email = emailKey(email);
  var old = contactOf(mid);
  if (old.email && old.email !== email) await DB.del('allow/' + old.email);
  if (email) await DB.set('allow/' + email, { mid: mid });
  await DB.set('contacts/' + mid, { email: email, phone: String(phone || '').trim() }, true);
}
async function addMember(name, email, phone) {
  var mx = store.memberDocs().reduce(function (a, m) { return Math.max(a, m.order || 0); }, 0);
  var id = await DB.add('members', { name: name, order: mx + 1, joined: today(), talent: '', role: '', bio: '', does: '', contact: '' });
  if (email || phone) await setLogin(id, email, phone);
  return id;
}
async function seedOriginals() {
  var have = store.memberDocs().map(function (m) { return m.name; });
  var mx = store.memberDocs().reduce(function (a, m) { return Math.max(a, m.order || 0); }, 0);
  for (var i = 0; i < ORIGINALS.length; i++) {
    var n = ORIGINALS[i]; if (have.indexOf(n) >= 0) continue;
    var d = { name: n, order: ++mx, joined: today(), talent: '', role: '', bio: '', does: '', contact: '' };
    if (n === 'Enoch') Object.assign(d, ENOCH);
    await DB.add('members', d);
  }
}
function behindList() {
  try { return insts.Contributions.renderVals().reminders || []; } catch (e) { return []; }
}
function remindText(r) {
  var p = String(r.line).split(' \u00b7 ');
  return 'Hello ' + r.name + ', a friendly reminder from Dazzling & Lame. You are ' + String(p[0]).toLowerCase() + '. ' + (p[1] ? p[1].charAt(0).toUpperCase() + p[1].slice(1) + '. ' : '') + 'Please try to catch up this week. Thank you!';
}
async function autoRemind() {
  if (autoDone || !isAdmin() || !store.memberDocs().length || !ready) return;
  autoDone = true;
  var last = cfgRaw.lastRemind || '';
  if (last && (Date.now() - new Date(last + 'T00:00:00')) < 7 * 86400000) return;
  var list = behindList(), n = 0;
  for (var i = 0; i < list.length; i++) { var mid = store.idByName(list[i].name); if (mid) { await sendNote(mid, 'behind', remindText(list[i])); n++; } }
  await DB.set('config/group', { lastRemind: today() }, true);
  if (n) toast('Sent ' + n + ' reminder' + (n > 1 ? 's' : '') + ' to members who are behind.');
}

// ---------- data ----------
function stopSubs() { subs.forEach(function (u) { try { u(); } catch (e) {} }); subs = []; }
function startSubs() {
  stopSubs();
  var bad = function (e) { console.error(e); };
  ['members', 'payments', 'fin', 'gallery', 'rsvps', 'events'].forEach(function (k) {
    var key = k === 'fin' ? 'fin' : k;
    subs.push(DB.sub(k, function (rows) { store.setRaw(key, rows); }, bad));
  });
  subs.push(DB.subDoc('config/group', function (d) { cfgRaw = d || {}; store.setCfg(cfgRaw); setTimeout(autoRemind, 800); }, bad));
  if (isAdmin()) {
    subs.push(DB.sub('notes', function (r) { notes = r; schedule(); }, bad));
    subs.push(DB.sub('contacts', function (r) { contacts = r; schedule(); }, bad));
    subs.push(DB.subDoc('roles/mail', function (d) { mailCfg = d; schedule(); }, function () {}));
  } else if (myId()) subs.push(DB.subWhere('notes', 'mid', myId(), function (r) { notes = r; schedule(); }, bad));
}

async function boot() {
  root.innerHTML = '<p style="padding:40px;color:#b9b2a6">Loading...</p>';
  try { DB = await connect(); } catch (e) { root.innerHTML = '<div class="dl-login"><h2>Could not start</h2><p>Check your internet and refresh.</p></div>'; return; }
  store = createStore(DB, {
    changed: schedule, toast: toast, isAdmin: isAdmin, myName: myName, myId: myId,
    receipt: function (mid, text) { if (mid) { sendNote(mid, 'receipt', text).catch(fail); mailReceipt(mid, text); } },
    memberRemoved: function (id) { var c = contactOf(id); if (c.email) DB.del('allow/' + c.email).catch(function () {}); DB.del('contacts/' + id).catch(function () {}); }
  });
  try { await loadPages(); } catch (e) { console.error(e); root.innerHTML = '<div class="dl-login"><h2>Could not load the pages</h2><p>Refresh and try again.</p></div>'; return; }
  window.addEventListener('beforeunload', function () { store.flush(); });
  DB.onAuth(async function (u) {
    stopSubs(); user = u; allow = undefined; ready = false; autoDone = false; notes = []; contacts = [];
    if (!u) { render(); return; }
    try {
      allow = await DB.get('allow/' + emailKey(u.email));
      if (!allow && DB.demo && !isAdmin()) allow = { mid: new URLSearchParams(location.search).get('mid') || null };
    } catch (e) { allow = null; }
    ready = true; startSubs(); render();
  });
}

// ---------- screens before sign-in ----------
function loginView() {
  var up = authMode === 'up', rs = authMode === 'reset';
  return '<div class="dl-login"><a href="#/" style="display:flex;align-items:center;gap:12px"><span role="img" aria-label="Dazzling and Lame logo" style="display:block;flex:none;width:124px;height:88px;background:currentColor;-webkit-mask:url(logo-mask.svg) center/contain no-repeat;mask:url(logo-mask.svg) center/contain no-repeat"></span></a>' +
    '<h1 style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;font-size:48px;line-height:1">' + (up ? 'Create my account' : rs ? 'Reset password' : 'Sign in') + '</h1>' +
    '<p style="color:#b9b2a6">' + (up ? 'Use the same email the admin added for you.' : rs ? 'We will email you a link to choose a new password.' : 'Members only. Sign in with your email and password.') + '</p>' +
    '<label>Email<input id="lgEmail" type="email" autocomplete="email" value="' + esc(form.email) + '" data-form="email"></label>' +
    (rs ? '' : '<label>Password<input id="lgPass" type="password" autocomplete="' + (up ? 'new-password' : 'current-password') + '" value="' + esc(form.pass) + '" data-form="pass"></label>') +
    '<button class="dl-btn" data-act="auth">' + (up ? 'Create account' : rs ? 'Send reset link' : 'Sign in') + '</button>' +
    '<p style="color:#2FE3F0;font-weight:600;min-height:1.5em">' + esc(authMsg) + '</p>' +
    '<p style="color:#b9b2a6;font-size:15px">' + (up ? '<button class="dl-link" data-act="mode" data-v="in">I already have an account</button>' : '<button class="dl-link" data-act="mode" data-v="up">First time? Create my account</button> &nbsp; <button class="dl-link" data-act="mode" data-v="reset">Forgot password</button>') + '</p></div>';
}
function blockedView() {
  return '<div class="dl-login"><h1 style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;font-size:44px;line-height:1">Not added yet</h1><p>Your email (' + esc(user.email) + ') has not been added to the group yet. Ask the admin to add it, then press Check again.</p><div style="display:flex;gap:10px;flex-wrap:wrap"><button class="dl-btn" data-act="recheck">Check again</button><button class="dl-btn ghost" data-act="signout">Sign out</button></div></div>';
}
async function doAuth() {
  var email = emailKey(form.email), pass = form.pass;
  if (!email) { authMsg = 'Type your email.'; render(); return; }
  try {
    if (authMode === 'reset') { await DB.reset(email); authMsg = 'Done. Check your email for the reset link.'; }
    else if (!pass || pass.length < 6) { authMsg = 'Type a password of at least 6 characters.'; }
    else if (authMode === 'up') { authMsg = ''; await DB.signUp(email, pass); }
    else { authMsg = ''; await DB.signIn(email, pass); }
  } catch (e) {
    var c = String(e && e.code || '');
    authMsg = /wrong-password|invalid-credential|user-not-found/.test(c) ? 'Wrong email or password. If this is your first time, press Create my account.' : /email-already/.test(c) ? 'That email already has an account. Press Sign in.' : /weak/.test(c) ? 'Choose a stronger password.' : /invalid-email/.test(c) ? 'That email does not look right.' : 'Something went wrong. Try again.';
  }
  render();
}

// ---------- alerts page ----------
function alertsHtml(vals) {
  var h = pages.Members, head = h.slice(0, h.indexOf('</header>') + 9);
  var dayOf = function (t) { var d = new Date(t || 0), z = function (v) { return (v < 10 ? '0' : '') + v; }; return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()); };
  var all = notes.slice().sort(function (a, b) { return (b.at || 0) - (a.at || 0); });
  var list = alDate ? all.filter(function (n) { return dayOf(n.at) === alDate; }) : all;
  var card = function (n) {
    var who = isAdmin() ? '<b style="color:' + vals.accent + '">' + esc(store.nameById(n.mid) || 'Member') + '</b> &middot; ' : '';
    var d = new Date(n.at || 0);
    var acts = isAdmin() ? '<span style="margin-left:auto;display:flex;gap:12px;font-size:13px">' + (n.kind === 'receipt' ? '<button type="button" class="dl-link" data-act="sendnote" data-id="' + esc(n.id) + '" style="color:inherit;font-size:13px">Email</button>' : '') + '<button type="button" class="dl-link" data-act="delnote" data-id="' + esc(n.id) + '" style="color:inherit;font-size:13px">Delete</button></span>' : '';
    return '<div style="background:' + vals.card + ';border:1px solid ' + vals.line + ';border-radius:12px;padding:10px 14px;display:flex;flex-direction:column;gap:4px">' +
      '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;color:' + vals.fg3 + ';font-size:12px;letter-spacing:.04em">' + who + (n.kind === 'receipt' ? 'Payment received' : n.kind === 'behind' ? 'Reminder' : 'Message') + ' &middot; ' + esc(d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) + ' ' + d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })) + (n.read || isAdmin() ? '' : ' &middot; NEW') + acts + '</div>' +
      '<div style="white-space:pre-wrap;font-size:14px;line-height:1.35">' + esc(n.text) + '</div></div>';
  };
  var body = '<section style="padding:56px max(24px,5vw) 72px"><div style="max-width:900px;margin:0 auto;display:flex;flex-direction:column;gap:8px"><h1 style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;font-size:clamp(48px,7vw,88px);line-height:.95">Alerts</h1>' +
    '<p style="color:' + vals.fg2 + '">' + (isAdmin() ? 'Everything the site has sent to members: payment receipts and reminders.' : 'Payment receipts and reminders from the group.') + '</p>' +
    (isAdmin() ? mailBox(vals) : '') +
    '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;font-size:14px;background:' + vals.card + ';border:1px solid ' + vals.line + ';border-radius:999px;padding:6px 8px 6px 16px"><label for="alDate" style="opacity:.8">Show alerts from</label><input id="alDate" data-keep type="date" value="' + esc(alDate) + '" style="font:inherit;font-size:14px;color:inherit;background:' + vals.bg + ';border:1px solid ' + vals.line2 + ';border-radius:999px;min-height:32px;padding:0 12px;color-scheme:' + (isDarkBg(vals.bg) ? 'dark' : 'light') + ';accent-color:' + vals.accent + '">' + (alDate ? '<button type="button" class="dl-btn" data-act="cleardate" style="min-height:32px;padding:0 14px;font-size:13px;background:' + vals.accent + ';color:' + vals.onAccent + '">Show all</button>' : '') + '<span style="opacity:.6;margin-left:auto;padding-right:8px">' + list.length + ' of ' + all.length + '</span></div>' +
    (list.length ? list.map(function (n, i) { var dd = dayOf(n.at), head = (!i || dayOf(list[i - 1].at) !== dd) ? '<div style="margin-top:10px;font-weight:700;font-size:14px;opacity:.85">' + esc(new Date(dd + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })) + '</div>' : ''; return head + card(n); }).join('') : '<p style="color:' + vals.fg3 + '">' + (alDate ? 'No alerts on that day.' : 'No alerts yet.') + '</p>') + '</div></section></div>';
  return head + body;
}
function isDarkBg(h) { var m = /^#?([0-9a-f]{6})$/i.exec(String(h || '')); if (!m) return true; var n = parseInt(m[1], 16); return ((n >> 16) * .3 + ((n >> 8) & 255) * .59 + (n & 255) * .11) < 140; }
function mailBox(vals) {
  var c = mailCfg || {}, base = c.svc && c.key;
  var box = function (inner) { return '<div style="background:' + vals.card + ';border:1px solid ' + vals.line + ';border-radius:12px;padding:8px 14px;display:flex;align-items:center;gap:10px;flex-wrap:wrap;font-size:14px">' + inner + '</div>'; };
  if (!base) return box('<span style="opacity:.8">Payment emails: first save the email settings on the Treasury site (Roles page).</span>');
  if (c.tplPay && !editPay) return box('<b>Payment emails are ON</b><button type="button" class="dl-link" data-act="editpay" style="color:inherit;font-size:13px;margin-left:auto">Change</button>');
  return box('<b>Payment emails</b><input id="mTplPay" data-keep placeholder="Payment Template ID" aria-label="Payment Template ID" value="' + esc(c.tplPay || '') + '" style="flex:1;min-width:150px;min-height:34px"><button type="button" class="dl-btn" data-act="savepay" style="min-height:34px;padding:0 18px;background:' + vals.accent + ';color:' + vals.onAccent + '">Save</button>');
}
function markRead() {
  if (isAdmin()) return;
  notes.filter(function (n) { return !n.read; }).forEach(function (n) { DB.set('notes/' + n.id, { read: true }, true).catch(function () {}); });
}

// ---------- rendering ----------
function parseRoute() {
  var h = location.hash.replace(/^#\/?/, ''), parts = h.split('/'), r = parts[0] || '';
  if (!(r in ROUTES)) r = '';
  return { r: r, page: ROUTES[r], arg: parts[1] ? decodeURIComponent(parts[1]) : '' };
}
function captureFocus() {
  var a = document.activeElement; if (!a || !root.contains(a)) return null;
  var all = Array.prototype.slice.call(root.querySelectorAll('input,textarea,select')), i = all.indexOf(a);
  if (i < 0 || a.type === 'file') return null;
  var f = { i: i, s: null, e: null }; try { f.s = a.selectionStart; f.e = a.selectionEnd; } catch (x) {}
  return f;
}
function restoreFocus(f) {
  if (!f) return; var all = root.querySelectorAll('input,textarea,select'), el = all[f.i]; if (!el) return;
  try { el.focus({ preventScroll: true }); if (f.s != null) el.setSelectionRange(f.s, f.e); } catch (x) {}
}
function hide(el) { if (el) el.style.display = 'none'; }
function byText(sel, texts) {
  return Array.prototype.filter.call(root.querySelectorAll(sel), function (e) { return texts.indexOf(e.textContent.trim()) >= 0; });
}
function gate(route) {
  var admin = isAdmin(), me = myName();
  // sign-in link on the home page is not needed once signed in
  byText('a', ['Admin sign in']).forEach(hide);
  if (admin) return;
  byText('h2', ['Set the target', 'Add a member', 'Set the event', 'Set the meeting']).forEach(function (h) { hide(h.closest('section')); });
  byText('h3', ['Add a payment']).forEach(function (h) { hide(h.parentElement); });
  var btns = ['Remove member', 'Receipt', 'Edit', 'Delete', 'Add budget', 'Add asset', 'Add', 'Reset event details', 'Finish this event', 'Reset target and date', 'Save target', 'Add payment', 'Add member', 'Save', 'Copy one reminder for everyone', 'Copy reminder'];
  if (route !== 'gallery') btns.push('Remove');
  byText('button', btns).forEach(hide);
  ['Note, e.g. Transport to Wonda', 'Number of items', 'Cost of each (\u20b5)', 'Asset name, e.g. Speaker', 'Budget name, e.g. Food', 'Amount (\u20b5)'].forEach(function (p) {
    Array.prototype.forEach.call(root.querySelectorAll('input[placeholder="' + p.replace(/"/g, '\\"') + '"]'), function (inp) {
      var d = inp.parentElement; while (d && d !== root && !d.querySelector('button')) d = d.parentElement;
      if (d && d !== root) hide(d);
    });
  });
  Array.prototype.forEach.call(root.querySelectorAll('[aria-label="RSVP"]'), function (g) {
    var nm = g.parentElement.querySelector('span'); nm = nm ? nm.textContent.trim() : '';
    if (nm !== me) { g.style.opacity = '.45'; g.style.pointerEvents = 'none'; }
  });
  if (route === 'profile') {
    var v = store.get().viewMember;
    if (v !== me) byText('button', ['Edit profile', 'Save profile']).forEach(hide);
  }
}
function extras(route) {
  var nav = root.querySelector('nav[aria-label="Main"]'), un = isAdmin() ? 0 : notes.filter(function (n) { return !n.read; }).length;
  if (nav) {
    var a = document.createElement('a'); a.href = '#/alerts'; a.innerHTML = 'Alerts' + (un ? ' <span style="background:#FF8A6B;color:#111;border-radius:999px;padding:0 8px;font-size:12px;font-weight:700">' + un + '</span>' : '');
    if (route === 'alerts') a.style.color = 'var(--dl-accent,#2FE3F0)';
    nav.appendChild(a);
    var tr = document.createElement('a'); tr.href = 'https://larteyenoch50-gif.github.io/DAZZLING-AND-LAME-TREASURY/'; tr.textContent = 'Treasury'; nav.appendChild(tr);
  }
  var grp = root.querySelector('[aria-label="Colour theme"]');
  if (grp) {
    var b = document.createElement('button'); b.type = 'button'; b.setAttribute('data-act', 'signout'); b.textContent = 'Sign out';
    b.style.cssText = 'font:inherit;font-size:13px;font-weight:600;padding:0 12px;min-height:30px;border-radius:999px;cursor:pointer;border:1px solid currentColor;background:transparent;color:inherit;margin-left:8px';
    grp.appendChild(b);
  }
}
function adminMembers() {
  var sec = byText('h2', ['Add a member'])[0]; if (!sec) return; sec = sec.closest('section'); if (!sec) return;
  var box = document.createElement('section'); box.style.cssText = 'padding:0 max(24px,5vw) 40px';
  box.innerHTML = '<div class="dl-admin"><h2 style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;font-size:32px;line-height:1">Add a member</h2>' +
    '<div class="dl-row"><input id="amName" data-keep placeholder="Member name" aria-label="Member name"><input id="amEmail" data-keep type="email" placeholder="Login email" aria-label="Login email"><input id="amPhone" data-keep placeholder="Phone (private)" aria-label="Phone"><button type="button" class="dl-btn" data-act="addmember" style="min-height:46px;padding:0 26px;background:' + lastVals.accent + ';color:' + lastVals.onAccent + '">Add member</button></div>' +
    '<div class="dl-row">' + (store.memberDocs().length < ORIGINALS.length ? '<button type="button" class="dl-btn ghost" data-act="seed" style="color:inherit;border-color:currentColor">Add the original 10 names</button>' : '') + '</div>' +
    '<p style="opacity:.75;font-size:15px">' + esc(adminMsg || 'The email lets that person create their account and sign in. Phone numbers are only visible to you.') + '</p></div>';
  sec.parentNode.replaceChild(box, sec);
  Array.prototype.forEach.call(root.querySelectorAll('a[href^="#/profile/"]'), function (a) {
    var nm = decodeURIComponent(a.getAttribute('href').slice('#/profile/'.length)), id = store.idByName(nm); if (!id) return;
    var c = contactOf(id), d = document.createElement('div');
    d.style.cssText = 'font-size:14px;opacity:.8;display:flex;flex-wrap:wrap;gap:6px 12px;align-items:center';
    d.innerHTML = '<span>' + (c.email ? esc(c.email) : 'No login email yet') + (c.phone ? ' &middot; ' + esc(c.phone) : '') + '</span><button type="button" class="dl-link" data-act="login" data-id="' + esc(id) + '" style="color:inherit">Email / phone</button>';
    a.parentNode.insertBefore(d, a.nextSibling);
  });
}
function render() {
  rafId = 0;
  if (!store) return;
  var ae = document.activeElement;
  if (user && ae && root.contains(ae) && ae.tagName === 'INPUT' && (ae.type === 'date' || ae.type === 'time')) { pendingRender = true; return; }
  if (!user) { root.innerHTML = loginView(); return; }
  if (!ready) { root.innerHTML = '<p style="padding:40px;color:#b9b2a6">Loading...</p>'; return; }
  if (!isAdmin() && !allow) { root.innerHTML = blockedView(); return; }
  var route = parseRoute(), foc = captureFocus(), sy = window.scrollY, keep = {};
  Array.prototype.forEach.call(root.querySelectorAll('[data-keep]'), function (e) { keep[e.id] = e.value; });
  if (route.r === 'profile') {
    var names = store.get().members, want = route.arg && names.indexOf(route.arg) >= 0 ? route.arg : (names.indexOf(myName()) >= 0 ? myName() : (store.get().viewMember || names[0]));
    if (want && store.get().viewMember !== want) store.setLocal('viewMember', want);
  }
  if (route.r === '' && !isAdmin() && myName()) store.setLocal('draftWho', myName());
  var vals;
  try {
    var inst = insts[route.page === 'Alerts' ? 'Members' : route.page];
    vals = inst.renderVals();
    if (route.page === 'Main') {
      var st = store.get(), pf = st.profiles || {};
      vals.groupList = st.members.map(function (n) { var p = pf[n] || {}; return { name: n, page: n + '.dc.html', initial: n.charAt(0), photo: p.photo || '', photoShow: p.photo ? 'block' : 'none' }; });
    }
    reset();
    root.innerHTML = route.page === 'Alerts' ? tpl(alertsHtml(vals), vals) : tpl(pages[route.page], vals);
  } catch (e) { console.error(e); root.innerHTML = '<div class="dl-login"><h2>Something went wrong</h2><p>' + esc(e.message) + '</p><a href="#/" class="dl-link">Go to the home page</a></div>'; return; }
  lastVals = vals; document.body.style.background = vals.bg || '';
  Array.prototype.forEach.call(root.querySelectorAll('select[value]'), function (s) { s.value = s.getAttribute('value'); });
  extras(route.r);
  if (route.r === 'members' && isAdmin()) adminMembers();
  gate(route.r);
  Object.keys(keep).forEach(function (id) { var e = document.getElementById(id); if (e) e.value = keep[id]; });
  restoreFocus(foc);
  window.scrollTo(0, sy);
  if (route.r === 'alerts') markRead();
}

// ---------- events ----------
async function act(name, el) {
  var v = el.dataset.v;
  if (name === 'auth') return doAuth();
  if (name === 'mode') { authMode = v; authMsg = ''; return render(); }
  if (name === 'signout') { store && store.flush(); await DB.signOut(); return; }
  if (name === 'recheck') { try { allow = await DB.get('allow/' + emailKey(user.email)); } catch (e) { allow = null; } if (allow) startSubs(); return render(); }
  if (name === 'cleardate') { alDate = ''; return render(); }
  if (name === 'editpay') { editPay = true; return render(); }
  if (name === 'savepay') { var tp = String(document.getElementById('mTplPay').value || '').trim(); try { await DB.set('roles/mail', { tplPay: tp }, true); editPay = false; toast(tp ? 'Payment emails are ON.' : 'Payment emails turned off.'); render(); } catch (e) { fail(e); } return; }
  if (name === 'sendnote') { var nt = notes.filter(function (x) { return x.id === el.dataset.id; })[0]; if (nt && nt.kind === 'receipt') { if (!mailCfg || !mailCfg.tplPay) toast('Turn on payment emails first (box above).'); else mailReceipt(nt.mid, nt.text); } return; }
  if (name === 'delnote') { if (window.confirm('Delete this alert?')) { try { await DB.del('notes/' + el.dataset.id); toast('Alert deleted.'); } catch (e) { fail(e); } } return; }
  if (name === 'seed') { try { await seedOriginals(); adminMsg = 'Added the original names. Now add each person\'s login email.'; } catch (e) { fail(e); } return render(); }
  if (name === 'addmember') {
    var nm = String(document.getElementById('amName').value || '').trim().replace(/\s+/g, ' ');
    if (!nm) { adminMsg = 'Type the member\'s name first.'; return render(); }
    if (store.memberDocs().some(function (m) { return m.name.toLowerCase() === nm.toLowerCase(); })) { adminMsg = nm + ' is already in the group.'; return render(); }
    var em = emailKey(document.getElementById('amEmail').value), ph = document.getElementById('amPhone').value;
    try { await addMember(nm, em, ph); adminMsg = nm + ' was added.'; ['amName', 'amEmail', 'amPhone'].forEach(function (i) { document.getElementById(i).value = ''; }); } catch (e) { fail(e); }
    return render();
  }
  if (name === 'login') {
    var id = el.dataset.id, c = contactOf(id), who = store.nameById(id);
    var em2 = window.prompt('Login email for ' + who + ':', c.email || ''); if (em2 === null) return;
    var ph2 = window.prompt('Phone for ' + who + ' (only you can see it):', c.phone || ''); if (ph2 === null) return;
    try { await setLogin(id, em2, ph2); adminMsg = 'Saved login details for ' + who + '.'; } catch (e) { fail(e); }
    return render();
  }
}
document.addEventListener('click', function (e) {
  var t = e.target.closest ? e.target.closest('[data-h-click]') : null;
  if (t && handlers[+t.getAttribute('data-h-click')]) handlers[+t.getAttribute('data-h-click')](e);
  var a = e.target.closest ? e.target.closest('[data-act]') : null;
  if (a) { e.preventDefault(); act(a.getAttribute('data-act'), a); return; }
  var l = e.target.closest ? e.target.closest('a[href^="#"]') : null;
  if (l) {
    var h = l.getAttribute('href');
    if (h === '#') { e.preventDefault(); return; }
    if (h.charAt(1) !== '/') { e.preventDefault(); var el = document.getElementById(h.slice(1)); if (el) el.scrollIntoView({ behavior: 'smooth' }); else window.scrollTo({ top: 0, behavior: 'smooth' }); }
  }
});
document.addEventListener('input', function (e) {
  var f = e.target.getAttribute && e.target.getAttribute('data-form');
  if (f) { form[f] = e.target.value; return; }
  var t = e.target.closest ? e.target.closest('[data-h-input]') : null;
  if (t && handlers[+t.getAttribute('data-h-input')]) handlers[+t.getAttribute('data-h-input')](e);
});
document.addEventListener('change', function (e) {
  if (e.target && e.target.id === 'alDate') { alDate = e.target.value || ''; e.target.blur(); render(); return; }
  var t = e.target.closest ? e.target.closest('[data-h-change]') : null;
  if (t && handlers[+t.getAttribute('data-h-change')]) handlers[+t.getAttribute('data-h-change')](e);
});
document.addEventListener('focusout', function (e) { if (pendingRender && e.target && (e.target.type === 'date' || e.target.type === 'time')) { pendingRender = false; setTimeout(function () { var a = document.activeElement; if (!(a && a.tagName === 'INPUT' && (a.type === 'date' || a.type === 'time'))) schedule(); }, 600); } });
document.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.getAttribute && e.target.getAttribute('data-form')) doAuth(); });
window.addEventListener('hashchange', function () { window.scrollTo(0, 0); render(); });
boot();
