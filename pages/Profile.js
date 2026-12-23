class Component extends DCLogic {
  dlGet() { try { var r = localStorage.getItem('dl-proto-state-v1'); if (r) return JSON.parse(r) || {}; } catch (e) {} return window.__dlMem || {}; }
  dlPatch(p) { var o = Object.assign({}, this.dlGet(), p); window.__dlMem = o; try { localStorage.setItem('dl-proto-state-v1', JSON.stringify(o)); } catch (e) {} this.setState({ _v: Date.now() }); }
  dlStart() {
    var s = this.dlGet(), d = s.targetStart ? new Date(s.targetStart + 'T00:00:00') : (s.targetSavedAt ? new Date(new Date(s.targetSavedAt).toDateString()) : new Date(new Date().toDateString()));
    return isNaN(d) ? new Date(new Date().toDateString()) : d;
  }
  dlSync() {
    if (this._dlSync) return; this._dlSync = true;
    var self = this, last = JSON.stringify(this.dlGet());
    var tick = function () { var now = JSON.stringify(self.dlGet()); if (now !== last) { last = now; self.setState({ _v: Date.now() }); } };
    try { window.addEventListener('storage', tick); } catch (e) {}
    setInterval(tick, 800);
  }
  dlTheme() {
    var THEMES = [
      { id: 'gold', label: 'Gold', color: '#F2C230', ink: '#7a5c00', paper: '#F5EEE6', bg: '#070707', deep: '#111111', card: '#15120a', line: '#2a2619', line2: '#3a3526', track: '#1b1810' },
      { id: 'emerald', label: 'Emerald', color: '#3FC79B', ink: '#0b6b4c', paper: '#E6F4EE', bg: '#04100c', deep: '#0a1a14', card: '#0d2119', line: '#1e3d31', line2: '#2c5546', track: '#12281f' },
      { id: 'cyan', label: 'Cyan', color: '#2FE3F0', ink: '#0a6670', paper: '#E5F3F6', bg: '#051218', deep: '#0a1b23', card: '#0c2029', line: '#1b3b48', line2: '#2a5668', track: '#11262f' },
      { id: 'magenta', label: 'Magenta', color: '#FF4FD8', ink: '#a3157f', paper: '#F7E8F4', bg: '#12050f', deep: '#1b0a17', card: '#240c20', line: '#46193e', line2: '#66285b', track: '#2e1029' },
      { id: 'coral', label: 'Coral', color: '#FF8A6B', ink: '#a8391c', paper: '#FAECE6', bg: '#130806', deep: '#1d0f0b', card: '#28140f', line: '#4a2519', line2: '#6b3a29', track: '#33190f' },
      { id: 'violet', label: 'Violet', color: '#A58BFF', ink: '#5b3fc4', paper: '#EEEAFA', bg: '#0a0814', deep: '#120e22', card: '#181330', line: '#2f2755', line2: '#453a7c', track: '#1f1a3c' },
      { id: 'cream', label: 'Cream', color: '#F5EEE6', ink: '#4a4032', paper: '#D9D0BF', bg: '#14110d', deep: '#1c1812', card: '#231e16', line: '#3d3527', line2: '#564b37', track: '#2c261b' }
    ];
    var self = this, s = this.dlGet();
    var cur = s.theme || (this.props && this.props.accent) || 'cyan';
    var active = THEMES.filter(function (t) { return t.id === cur; })[0] || THEMES[2];
    var night = s.mode === 'night', light = s.mode === 'light';
    var mix = function (h, f) { var n = parseInt(String(h).slice(1), 16), r = Math.round((n >> 16 & 255) * f), g = Math.round((n >> 8 & 255) * f), b = Math.round((n & 255) * f); return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1); };
    var blend = function (a, b, t) { var x = parseInt(String(a).slice(1), 16), y = parseInt(String(b).slice(1), 16), ch = function (sh) { return Math.round((x >> sh & 255) * (1 - t) + (y >> sh & 255) * t); }; return '#' + ((1 << 24) + (ch(16) << 16) + (ch(8) << 8) + ch(0)).toString(16).slice(1); };
    var pal = light ? { color: active.ink, paper: '#ffffff', bg: blend(active.paper, '#ffffff', 0.65), deep: blend(active.paper, '#ffffff', 0.3), card: '#ffffff', line: blend(active.paper, '#000000', 0.12), line2: blend(active.paper, '#000000', 0.25), track: blend(active.paper, '#000000', 0.07) }
      : night ? { color: mix(active.color, 0.82), paper: mix(active.paper, 0.7), bg: mix(active.bg, 0.3), deep: mix(active.deep, 0.45), card: mix(active.card, 0.55), line: mix(active.line, 0.7), line2: mix(active.line2, 0.75), track: mix(active.track, 0.55) }
      : { color: active.color, paper: active.paper, bg: active.bg, deep: active.deep, card: active.card, line: active.line, line2: active.line2, track: active.track };
    try { var rs = document.documentElement.style; rs.scrollbarWidth = 'thin'; rs.scrollbarColor = pal.color + ' ' + pal.bg; } catch (e) {}
    return {
      accent: pal.color, accentInk: active.ink, paper: pal.paper,
      bg: pal.bg, deep: pal.deep, card: pal.card, line: pal.line, line2: pal.line2, track: pal.track,
      modeDark: function () { self.dlPatch({ mode: 'dark' }); }, modeNight: function () { self.dlPatch({ mode: 'night' }); },
      fg: light ? '#1a1712' : '#F5EEE6', fg2: light ? '#3a352c' : '#e3dcd0', fg3: light ? '#6a6458' : '#b9b2a6', fg4: light ? '#4d463a' : '#cfc7b8', hi: light ? '#111111' : '#ffffff', onAccent: light ? '#ffffff' : '#111111', scheme: light ? 'light' : 'dark', accentB: active.color,
      modeLight: function () { self.dlPatch({ mode: 'light' }); }, lgOn: light, lgBg: light ? pal.color : 'transparent', lgFg: light ? '#fff' : '#F5EEE6',
      dmOn: !night && !light, nmOn: night, dmBg: (!night && !light) ? pal.color : 'transparent', dmFg: (!night && !light) ? '#111' : (light ? '#1a1712' : '#F5EEE6'), nmBg: night ? pal.color : 'transparent', nmFg: night ? '#111' : (light ? '#1a1712' : '#F5EEE6'),
      themes: THEMES.map(function (t) {
        var on = t.id === active.id;
        return { label: t.label, color: t.color, on: on, ring: on ? '0 0 0 2px ' + pal.bg + ', 0 0 0 4px ' + (light ? '#1a1712' : '#F5EEE6') : 'none',
                 pick: function () { self.dlPatch({ theme: t.id }); } };
      })
    };
  }
  dlCalc() {
    var s = this.dlGet();
    var NAMES = (s.members && s.members.length) ? s.members.slice() : ['Priscy', 'Erica', 'Mercy', 'Mavis', 'Joe', 'Esther', 'Sami', 'Naa Shika', 'Franka', 'Enoch'];
    var num = function (v) { var n = parseFloat(v); return isFinite(n) && n > 0 ? n : 0; };
    var fmt = function (n) { return Math.round(n).toLocaleString('en-US'); };
    var goal = num(s.goal) > 0 ? num(s.goal) : 0;
    var target = s.target || '';
    var paidMap = s.paid || { Priscy: '80' };
    var ov = s.overrides || {};
    var equal = goal / NAMES.length;
    var saved = 0, totalShares = 0;
    var rows = NAMES.map(function (n) {
      var rawShare = ov[n] !== undefined ? ov[n] : String(Math.round(equal * 100) / 100);
      var rawPaid = paidMap[n] !== undefined ? paidMap[n] : '0';
      var sh = num(rawShare), pd = num(rawPaid);
      saved += pd; totalShares += sh;
      return { name: n, rawShare: rawShare, rawPaid: rawPaid, share: sh, paid: pd, pct: sh > 0 ? Math.min(100, pd / sh * 100) : 0 };
    });
    var months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    var end = new Date(target + 'T00:00:00');
    var targetText = isNaN(end) ? '' : end.getDate() + ' ' + months[end.getMonth()] + ' ' + end.getFullYear();
    var start = this.dlStart();
    var weeks = isNaN(end) ? 0 : Math.max(0, Math.ceil((end - start) / 604800000));
    var pct = goal > 0 ? Math.min(100, saved / goal * 100) : 0;
    return { NAMES: NAMES, num: num, fmt: fmt, goal: goal, target: target, targetText: targetText, equal: equal, saved: saved,
             totalShares: totalShares, rows: rows, pct: pct, weeks: weeks, ov: ov, paidMap: paidMap,
             pctBar: Math.max(pct, saved > 0 ? 1 : 0).toFixed(1), pctText: pct < 10 ? pct.toFixed(1) : String(Math.round(pct)) };
  }

  renderVals() {
    var self = this;
    this.dlSync();
    var vals = Object.assign({}, this.dlTheme()), c = this.dlCalc(), s0 = this.dlGet(), th = vals;
    var name = s0.viewMember && c.NAMES.indexOf(s0.viewMember) >= 0 ? s0.viewMember : c.NAMES[0];
    var pf = (s0.profiles || {})[name] || {};
    var me = c.rows.filter(function (r) { return r.name === name; })[0] || { share: 0, paid: 0, pct: 0 };
    var save = function (k, v) { var all = Object.assign({}, self.dlGet().profiles || {}); var o = Object.assign({}, all[name] || {}); o[k] = v; all[name] = o; var p = { profiles: all }; if (k === 'talent') { var tl = Object.assign({}, self.dlGet().talents || {}); tl[name] = v; p.talents = tl; } self.dlPatch(p); };
    vals.name = name; vals.initial = name.charAt(0);
    vals.photo = pf.photo || ''; vals.photoShow = pf.photo ? 'block' : 'none';
    vals.editD = pf.done ? 'none' : 'block'; vals.viewD = pf.done ? 'block' : 'none';
    var lines = function (t) { return String(t || '').split(/\n/).map(function (x) { return x.trim(); }).filter(Boolean).map(function (x) { return { t: x }; }); };
    var bio0 = String(pf.bio || '').trim();
    vals.intro = bio0 ? (bio0.split(/(?<=[.!?])\s/)[0] || bio0) : name + ' is a member of Dazzling & Lame.';
    vals.bioShow = bio0 || 'Nothing here yet.'; vals.talentShow = pf.talent || 'Member'; vals.roleShow = pf.role || 'Member';
    var dl = lines(pf.does), cl = lines(pf.contact);
    vals.doesList = dl.length ? dl : [{ t: 'Nothing added yet' }]; vals.contactList = cl.length ? cl : [{ t: 'No contact added yet' }];
    vals.does = pf.does || '';
    vals.setDoes = function (e) { save('does', e.target.value); };
    vals.saveProfile = function () { save('done', true); try { window.scrollTo(0, 0); } catch (x) {} };
    vals.editProfile = function () { save('done', false); };
    vals.talent = pf.talent || ''; vals.role = pf.role || ''; vals.bio = pf.bio || ''; vals.contact = pf.contact || '';
    vals.setTalent = function (e) { save('talent', e.target.value); };
    vals.setRole = function (e) { save('role', e.target.value); };
    vals.setBio = function (e) { save('bio', e.target.value); };
    vals.setContact = function (e) { save('contact', e.target.value); };
    vals.savedNote = 'Changes save as you type.';
    vals.setPhoto = function (e) {
      var file = e && e.target && e.target.files ? e.target.files[0] : null;
      if (!file) return;
      var fr = new FileReader();
      fr.onload = function () {
        var im = new Image();
        im.onload = function () {
          var k = Math.min(1, 800 / Math.max(im.width, im.height)), cv = document.createElement('canvas');
          cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k);
          cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
          save('photo', cv.toDataURL('image/jpeg', 0.75));
        };
        im.src = fr.result;
      };
      fr.readAsDataURL(file);
      try { e.target.value = ''; } catch (x) {}
    };
    vals.shareText = c.fmt(me.share); vals.paidText = c.fmt(me.paid); vals.pctText = me.pct < 10 ? me.pct.toFixed(1) : String(Math.round(me.pct));
    var DAYMS = 86400000, startD = this.dlStart(), endD = new Date(c.target + 'T00:00:00');
    var totDays = isNaN(endD) ? 0 : Math.max(1, (endD - startD) / DAYMS);
    var el0 = totDays ? Math.min(1, Math.max(0, (Date.now() - startD) / DAYMS / totDays)) : 0;
    var dueAmt = Math.max(0, Math.ceil(me.share * el0 - me.paid)), left0 = Math.max(0, me.share - me.paid);
    var wkAmt = totDays > 0 ? Math.ceil(me.share / Math.max(1, totDays / 7)) : 0;
    vals.dueText = me.share <= 0 ? 'No share set' : (left0 <= 0 ? 'Complete' : (dueAmt > 0 ? '\u20b5' + c.fmt(dueAmt) : 'Up to date'));
    vals.dueColor = dueAmt > 0 && left0 > 0 ? '#FF8A6B' : th.accent;
    vals.dueNote = left0 > 0 && me.share > 0 ? 'About \u20b5' + c.fmt(wkAmt) + ' a week' + (c.targetText ? ' to finish by ' + c.targetText : '') : '';
    return vals;
  }
}