// Turns the shared database into the "state object" the prototype pages expect, and turns their changes back into saves.
import { DEL } from './data.js?v=10';

var DEFAULT_PHOTO = { Priscy: 'img/8074675414654e3c3ea0d259602fd97e.jpg', Erica: 'img/c3d5f7313ce4a7a9aeca02be11585503.jpg', Mercy: 'img/3718c504ac46f65af8709d66a6a5a1c8.jpg', Joe: 'img/38d4324007e8b6cca1ce687fb65f77b6.jpg', Esther: 'img/6e37315686b3261f12f43ae922fac3af.jpg', Sami: 'img/8daaed51e8f07de58cc0afc6aa73fc95.jpg', 'Naa Shika': 'img/78e9b7449fb18ed4f5e5b58ac5f05956.jpg', Franka: 'img/0ef92f82f016d04cb2c2ce586181754c.jpg', Enoch: 'img/ee6b2a512d03416388bde16cc7f87807.jpg' };
export var CFG_KEYS = ['goal', 'target', 'overrides', 'evName', 'evDate', 'evPlace', 'evBudget', 'evPlan', 'evBring', 'finBudgets', 'targetSavedAt', 'targetStart', 'mtgDay', 'mtgClock', 'mtgVenue', 'mtgAgenda'];
var PROF_FIELDS = ['talent', 'role', 'bio', 'does', 'contact', 'photo', 'done'];
var PERSIST = ['theme', 'mode', 'viewMember'];
var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
var shortDate = function (ts) { var d = new Date(String(ts) + 'T00:00:00'); return isNaN(d) ? '' : d.getDate() + ' ' + MON[d.getMonth()]; };
var today = function () { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); };
var J = function (x) { return JSON.stringify(x); };

export function createStore(DB, env) {
  var raw = { members: [], payments: [], fin: [], events: [], gallery: [], rsvps: [], cfg: {} };
  var ov = { cfg: {}, prof: {} }, timers = {}, local = {}, meta = {};
  try { local = JSON.parse(localStorage.getItem('dl2-local') || '{}'); } catch (e) {}
  var saveLocal = function () { var o = {}; PERSIST.forEach(function (k) { if (local[k] !== undefined) o[k] = local[k]; }); try { localStorage.setItem('dl2-local', J(o)); } catch (e) {} };

  function derive() {
    var ms = raw.members.slice().sort(function (a, b) { return (a.order || 0) - (b.order || 0) || String(a.name).localeCompare(b.name); });
    var st = {}, names = ms.map(function (m) { return m.name; }), nameById = {}, idByName = {};
    ms.forEach(function (m) { nameById[m.id] = m.name; idByName[m.name] = m.id; });
    meta = { idByName: idByName, nameById: nameById, ms: ms };
    st.members = names;
    st.profiles = {}; st.talents = {};
    ms.forEach(function (m) {
      var o = ov.prof[m.name] || {}, p = {};
      PROF_FIELDS.forEach(function (f) { p[f] = o[f] !== undefined ? o[f] : m[f]; });
      if (!p.photo && DEFAULT_PHOTO[m.name]) p.photo = DEFAULT_PHOTO[m.name];
      p.done = !!p.done; st.profiles[m.name] = p; if (p.talent) st.talents[m.name] = p.talent;
    });
    var paid = {};
    var pays = raw.payments.slice().sort(function (a, b) { return (b.at || 0) - (a.at || 0); });
    meta.log = pays.filter(function (p) { return nameById[p.mid]; }).map(function (p) { pays; paid[nameById[p.mid]] = (paid[nameById[p.mid]] || 0) + (parseFloat(p.amt) || 0); return { id: p.id, at: p.at || 0, item: { tid: p.tid || '', n: nameById[p.mid], a: parseFloat(p.amt) || 0, t: shortDate(p.ts), ts: p.ts } }; });
    st.log = meta.log.map(function (m) { return Object.assign({}, m.item); });
    st.paid = {}; Object.keys(paid).forEach(function (n) { st.paid[n] = String(paid[n]); });
    var cfg = Object.assign({}, raw.cfg);
    Object.keys(ov.cfg).forEach(function (k) { cfg[k] = ov.cfg[k]; });
    CFG_KEYS.forEach(function (k) { if (cfg[k] !== undefined && cfg[k] !== null) st[k] = cfg[k]; });
    st.rsvp = {}; raw.rsvps.forEach(function (r) { var n = nameById[r.id]; if (n && r.state) st.rsvp[n] = r.state; });
    var ev = function (kind) { return raw.events.filter(function (e) { return e.kind === kind; }); };
    var strip = function (o) { var c = Object.assign({}, o); delete c.id; delete c.at; delete c.kind; return c; };
    meta.gal = raw.gallery.slice().sort(function (a, b) { return (a.at || 0) - (b.at || 0); }).map(function (g) { return { id: g.id, at: g.at || 0, item: g.data }; });
    st.gallery = meta.gal.map(function (g) { return g.item; });
    st.galleryDates = meta.gal.map(function (g) { if (!g.at) return ''; var d = new Date(g.at), z = function (v) { return (v < 10 ? '0' : '') + v; }; return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()); });
    meta.fly = ev('flyer').sort(function (a, b) { return (a.at || 0) - (b.at || 0); }).map(function (g) { return { id: g.id, at: g.at || 0, item: g.data }; });
    st.flyers = meta.fly.map(function (g) { return g.item; });
    meta.past = ev('past').sort(function (a, b) { return (b.at || 0) - (a.at || 0); }).map(function (g) { return { id: g.id, at: g.at || 0, item: strip(g) }; });
    st.pastEvents = meta.past.map(function (g) { return Object.assign({}, g.item); });
    meta.asset = ev('asset').sort(function (a, b) { return (a.at || 0) - (b.at || 0); }).map(function (g) { return { id: g.id, at: g.at || 0, item: strip(g) }; });
    st.finAssets = meta.asset.map(function (g) { return Object.assign({}, g.item); });
    meta.fin = raw.fin.slice().sort(function (a, b) { return (b.at || 0) - (a.at || 0); }).map(function (g) { return { id: g.id, at: g.at || 0, item: strip(g) }; });
    st.finEntries = meta.fin.map(function (g) { return Object.assign({}, g.item); });
    return Object.assign({}, local, st);
  }

  var cache = null;
  function get() { if (!cache) cache = derive(); var o = Object.assign({}, cache); Object.keys(o).forEach(function (k) { var v = o[k]; if (Array.isArray(v)) o[k] = v.slice(); else if (v && typeof v === 'object') o[k] = Object.assign({}, v); }); return o; }
  function touch() { cache = null; env.changed(); }

  function sync(items, newArr, keyFn, add, del) {
    var pool = {}; items.forEach(function (m) { var k = keyFn(m.item); (pool[k] = pool[k] || []).push(m); });
    var added = [];
    newArr.forEach(function (it) { var k = keyFn(it); if (pool[k] && pool[k].length) pool[k].shift(); else added.push(it); });
    var removed = []; Object.keys(pool).forEach(function (k) { removed = removed.concat(pool[k]); });
    added.forEach(function (it, i) { add(it, removed[i] ? removed[i].at : Date.now() + i); });
    removed.forEach(function (r) { del(r.id); });
    return { added: added, removed: removed };
  }
  var fail = function (e) { console.error(e); env.toast(/permission|insufficient/i.test(String(e && e.message)) ? 'You are not allowed to change that.' : 'Could not save. Check your internet and try again.'); };
  var run = function (p) { Promise.resolve(p).catch(fail); };

  function flushCfg() {
    var keys = Object.keys(ov.cfg); if (!keys.length) return;
    var data = {}, snap = {}; keys.forEach(function (k) { snap[k] = ov.cfg[k]; data[k] = ov.cfg[k] === undefined ? DEL : ov.cfg[k]; });
    DB.set('config/group', data, true).then(function () { keys.forEach(function (k) { if (ov.cfg[k] === snap[k]) delete ov.cfg[k]; }); touch(); }).catch(function (e) { fail(e); });
  }
  function flushProf() {
    Object.keys(ov.prof).forEach(function (name) {
      var id = meta.idByName[name]; if (!id) return;
      var fields = ov.prof[name], snap = Object.assign({}, fields);
      DB.set('members/' + id, fields, true).then(function () { Object.keys(snap).forEach(function (f) { if (ov.prof[name] && ov.prof[name][f] === snap[f]) delete ov.prof[name][f]; }); touch(); }).catch(function (e) { fail(e); });
    });
  }
  function later(key, fn) { clearTimeout(timers[key]); timers[key] = setTimeout(fn, 600); }
  function flush() { Object.keys(timers).forEach(function (k) { clearTimeout(timers[k]); }); timers = {}; flushCfg(); flushProf(); }

  function patch(p) {
    var st = get(), admin = env.isAdmin(), denied = false, my = env.myName(), localP = {};
    var needAdmin = function () { if (!admin) { denied = true; return false; } return true; };
    Object.keys(p).forEach(function (k) {
      var v = p[k];
      if (CFG_KEYS.indexOf(k) >= 0) { if (!needAdmin()) return; ov.cfg[k] = v; later('cfg', flushCfg); }
      else if (k === 'members') {
        if (!needAdmin()) return;
        var oldN = st.members.length && raw.members.length ? st.members : [];
        v.forEach(function (n) { if (oldN.indexOf(n) < 0) { var mx = raw.members.reduce(function (a, m) { return Math.max(a, m.order || 0); }, 0); run(DB.add('members', { name: n, order: mx + 1, joined: today(), talent: '', role: '', bio: '', does: '', contact: '' }).then(function (id) { env.memberAdded && env.memberAdded(id, n); })); } });
        oldN.forEach(function (n) { if (v.indexOf(n) < 0) { var id = meta.idByName[n]; if (id) { run(DB.del('members/' + id)); env.memberRemoved && env.memberRemoved(id); } } });
      }
      else if (k === 'profiles') {
        Object.keys(v || {}).forEach(function (name) {
          var o = v[name] || {}, cur = st.profiles[name] || {};
          PROF_FIELDS.forEach(function (f) {
            var nv = o[f]; if (f === 'done') nv = !!nv;
            if (nv === undefined || J(nv) === J(cur[f])) return;
            if (f === 'photo' && nv === DEFAULT_PHOTO[name]) return;
            if (!(admin || name === my)) { denied = true; return; }
            ov.prof[name] = ov.prof[name] || {}; ov.prof[name][f] = nv; later('prof', flushProf);
          });
        });
      }
      else if (k === 'rsvp') {
        var names = Object.keys(Object.assign({}, st.rsvp, v));
        names.forEach(function (n) {
          if (st.rsvp[n] === v[n]) return;
          if (!(admin || n === my)) { denied = true; return; }
          var id = meta.idByName[n]; if (!id) return;
          if (v[n]) run(DB.set('rsvps/' + id, { state: v[n], name: n })); else run(DB.del('rsvps/' + id));
        });
      }
      else if (k === 'log') {
        if (!needAdmin()) return;
        var r = sync(meta.log, v, function (x) { return [x.n, x.a, x.ts, x.tid || ''].join('|'); }, function (it, at) {
          var mid = meta.idByName[it.n]; if (mid) run(DB.add('payments', { mid: mid, amt: it.a, tid: it.tid || '', ts: it.ts || today(), at: at }));
        }, function (id) { run(DB.del('payments/' + id)); });
        if (p.lastReceipt && r.added.length && !r.removed.length) env.receipt && env.receipt(meta.idByName[r.added[0].n], p.lastReceipt);
      }
      else if (k === 'finEntries') { if (!needAdmin()) return; sync(meta.fin, v, J, function (it, at) { run(DB.add('fin', Object.assign({}, it, { at: at }))); }, function (id) { run(DB.del('fin/' + id)); }); }
      else if (k === 'gallery') { sync(meta.gal, v, String, function (it, at) { run(DB.add('gallery', { data: it, by: env.myId() || 'admin', at: at })); }, function (id) { run(DB.del('gallery/' + id)); }); }
      else if (k === 'flyers') { if (!needAdmin()) return; sync(meta.fly, v, String, function (it, at) { run(DB.add('events', { kind: 'flyer', data: it, at: at })); }, function (id) { run(DB.del('events/' + id)); }); }
      else if (k === 'pastEvents') { if (!needAdmin()) return; sync(meta.past, v, J, function (it, at) { run(DB.add('events', Object.assign({}, it, { kind: 'past', at: at }))); }, function (id) { run(DB.del('events/' + id)); }); }
      else if (k === 'finAssets') { if (!needAdmin()) return; sync(meta.asset, v, J, function (it, at) { run(DB.add('events', Object.assign({}, it, { kind: 'asset', at: at }))); }, function (id) { run(DB.del('events/' + id)); }); }
      else if (k === 'paid' || k === 'talents' || k === 'galleryDates') { /* worked out from the other data */ }
      else localP[k] = v;
    });
    Object.keys(localP).forEach(function (k) { if (localP[k] === undefined) delete local[k]; else local[k] = localP[k]; });
    saveLocal();
    if (denied) env.toast('Only the admin can change that.');
    touch();
  }

  return {
    get: get, patch: patch, flush: flush,
    setRaw: function (k, rows) { raw[k] = rows; touch(); },
    setCfg: function (d) { raw.cfg = d || {}; touch(); },
    setLocal: function (k, v) { local[k] = v; saveLocal(); },
    idByName: function (n) { return meta.idByName && meta.idByName[n]; },
    nameById: function (id) { return meta.nameById && meta.nameById[id]; },
    memberDocs: function () { return raw.members; }
  };
}
