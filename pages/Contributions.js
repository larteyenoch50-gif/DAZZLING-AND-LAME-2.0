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
    var th = this.dlTheme();
    var c = this.dlCalc();
    var vals = Object.assign({}, th);
    var val = function (e) { return ((e && (e.target || e.currentTarget)) || {}).value; };
    var s0 = this.dlGet();
    var still = Math.max(0, c.goal - c.saved);
    var pace = c.weeks > 0 ? still / c.weeks : 0;
    var diff = c.goal - c.totalShares;
    vals.savedText = c.fmt(c.saved); vals.goalText = c.fmt(c.goal); vals.equalText = c.fmt(c.equal);
    vals.targetText = c.targetText; vals.stillText = c.fmt(still);
    vals.pctBar = c.pctBar; vals.pctText = c.pctText;
    vals.goal = s0.draftGoal !== undefined ? s0.draftGoal : (s0.goal !== undefined ? s0.goal : '0');
    vals.target = s0.draftTarget !== undefined ? s0.draftTarget : c.target;
    var dirty = s0.draftGoal !== undefined || s0.draftTarget !== undefined || s0.draftStart !== undefined;
    vals.targetStatus = dirty ? 'You have changes that are not saved yet.' : (s0.targetSavedAt ? 'Saved.' : '');
    vals.weeksLeft = String(c.weeks); vals.paceText = c.fmt(Math.ceil(pace)); vals.sharesText = c.fmt(c.totalShares);
    vals.shareVerdict = c.goal <= 0 ? 'Set a yearly target to see how the shares add up.' : Math.abs(diff) < 0.5 ? 'The shares add up to the full yearly target of ₵' + c.fmt(c.goal) + '.' : diff > 0 ? 'The shares are ₵' + c.fmt(diff) + ' short of the target.' : 'The shares are ₵' + c.fmt(-diff) + ' over the target.';
    vals.setGoal = function (e) { self.dlPatch({ draftGoal: val(e) }); };
    var z2 = function (v) { return (v < 10 ? '0' : '') + v; }, ymd = function (d) { return d.getFullYear() + '-' + z2(d.getMonth() + 1) + '-' + z2(d.getDate()); };
    vals.startVal = s0.draftStart !== undefined ? s0.draftStart : ymd(this.dlStart());
    vals.setStart = function (e) { if (!val(e)) return; self.dlPatch({ draftStart: val(e) }); };
    vals.setTarget = function (e) { if (!val(e)) return; self.dlPatch({ draftTarget: val(e) }); };
    vals.saveTarget = function () {
      var cur = self.dlGet(), p = { targetSavedAt: Date.now(), draftGoal: undefined, draftTarget: undefined, draftStart: undefined };
      p.targetStart = cur.draftStart !== undefined ? cur.draftStart : (cur.targetStart || ymd(new Date()));
      if (cur.draftGoal !== undefined) p.goal = cur.draftGoal;
      if (cur.draftTarget !== undefined) p.target = cur.draftTarget;
      self.dlPatch(p);
    };
    vals.resetTarget = function () { self.dlPatch({ goal: undefined, target: undefined, draftGoal: undefined, draftTarget: undefined, draftStart: undefined, targetStart: undefined, targetSavedAt: undefined }); };
    vals.resetShares = function () { self.dlPatch({ overrides: {} }); };
    var DAY = 86400000, startD = this.dlStart(), endD = new Date(c.target + 'T00:00:00');
    var totalDays = isNaN(endD) ? 0 : Math.max(1, (endD - startD) / DAY);
    var elapsed = totalDays ? Math.min(1, Math.max(0, (Date.now() - startD) / DAY / totalDays)) : 0;
    var paceOf = function (r) {
      var left = Math.max(0, r.share - r.paid);
      var perWeek = c.weeks > 0 ? Math.ceil(left / c.weeks) : left;
      var expected = r.share * elapsed, gap = expected - r.paid, status, color;
      if (r.share <= 0) { status = 'No share set'; color = '#b9b2a6'; }
      else if (left <= 0) { status = 'Share complete'; color = th.accent; }
      else if (gap > r.share / Math.max(1, totalDays / 7)) { status = 'Behind by \u20b5' + c.fmt(gap); color = '#FF8A6B'; }
      else if (r.paid > expected + 1) { status = 'Ahead of pace'; color = th.accent; }
      else { status = 'On pace'; color = th.accent; }
      return { gap: gap, behind: status.indexOf('Behind') === 0, left: left, perWeek: perWeek, status: status, color: color,
               line: left <= 0 ? 'Nothing more needed' : 'Needs \u20b5' + c.fmt(perWeek) + ' a week for ' + c.weeks + ' weeks' };
    };
    var remText = function (r, pc) { return 'Hello ' + r.name + ', a friendly reminder from Dazzling & Lame. You are ' + pc.status.toLowerCase() + '. Paid so far: \u20b5' + c.fmt(r.paid) + ' of \u20b5' + c.fmt(r.share) + '. ' + (c.targetText ? 'To finish by ' + c.targetText + ' you need about \u20b5' + c.fmt(pc.perWeek) + ' a week.' : 'Please try to pay what you can this week.') + ' Thank you!'; };
    var copyText = function (txt, key) {
      var done = function (ok) { self.dlPatch({ remMsg: ok ? 'Copied. Now paste it in WhatsApp or SMS.' : 'Could not copy. Select the text and copy it yourself.', remKey: ok ? key : undefined }); };
      try { navigator.clipboard.writeText(txt).then(function () { done(true); }, function () { done(false); }); } catch (e) { done(false); }
    };
    var behindRows = c.rows.map(function (r) { return { r: r, pc: paceOf(r) }; }).filter(function (x) { return x.pc.behind; });
    vals.remD = behindRows.length ? 'block' : 'none'; vals.remCount = String(behindRows.length); vals.remMsg = s0.remMsg || '';
    vals.reminders = behindRows.map(function (x) {
      return { name: x.r.name, line: x.pc.status + ' \u00b7 paid \u20b5' + c.fmt(x.r.paid) + ' of \u20b5' + c.fmt(x.r.share), btn: s0.remKey === x.r.name ? 'Copied' : 'Copy reminder',
        copy: function () { copyText(remText(x.r, x.pc), x.r.name); } };
    });
    vals.copyAllRem = function () {
      copyText('Hello everyone, a friendly reminder from Dazzling & Lame. Some of us are behind on our contributions. Please check the Contributions page for your amount and try to catch up this week. Thank you!', '');
    };
    vals.shares = c.rows.map(function (r) {
      var n = r.name, pc = paceOf(r);
      return { status: pc.status, paceColor: pc.color, paceLine: pc.line, perWeek: c.fmt(pc.perWeek), name: n, initial: n.charAt(0), page: n.replace(' ', '-') + '.dc.html', share: r.rawShare, paid: r.rawPaid,
               pct: r.pct.toFixed(1), deg: String(Math.round(r.pct * 3.6)), pctShort: String(Math.round(r.pct)), paidText: c.fmt(r.paid), shareText: c.fmt(r.share), pctText: r.pct < 10 ? r.pct.toFixed(1) : String(Math.round(r.pct)), left: c.fmt(Math.max(0, r.share - r.paid)),
               setShare: function (e) { var o = Object.assign({}, c.ov); o[n] = val(e); self.dlPatch({ overrides: o }); },
               setPaid: function (e) { var o = Object.assign({}, c.paidMap); o[n] = val(e); self.dlPatch({ paid: o }); },
               remD: pc.behind ? 'inline-flex' : 'none', remBtn: s0.remKey === n ? 'Copied' : 'Copy reminder', remCopy: function () { copyText(remText(r, pc), n); } };
    });
    vals.shares = vals.shares.map(function (m, i) { return { m: m, i: i }; }).sort(function (x, y) {
      return (parseFloat(y.m.pct) - parseFloat(x.m.pct)) || (c.num(y.m.paid) - c.num(x.m.paid)) || (x.i - y.i);
    }).map(function (o, k) { o.m.rank = '#' + (k + 1); return o.m; });
    var payers = c.rows.filter(function (r) { return r.paid > 0; });
    vals.payers = payers.map(function (r) { return { name: r.name, paidText: c.fmt(r.paid), shareText: c.fmt(r.share) }; });
    vals.payersNote = payers.length ? '' : 'No payments entered yet.';
    vals.memberOptions = [{ name: '', label: 'Choose who paid', sel: !s0.draftName }].concat(c.NAMES.map(function (n) { return { name: n, label: n, sel: n === s0.draftName }; }));
    vals.payName = s0.draftName || ''; vals.payMsg = s0.payMsg || ''; vals.payAmount = s0.draftAmt !== undefined ? s0.draftAmt : '';
    vals.setPayName = function (e) { self.dlPatch({ draftName: val(e), payMsg: '' }); };
    vals.setPayAmount = function (e) { self.dlPatch({ draftAmt: val(e), payMsg: '' }); };
    vals.payTid = s0.draftTid || ''; vals.scanMsg = s0.scanMsg || '';
    vals.setPayTid = function (e) { self.dlPatch({ draftTid: val(e), payMsg: '' }); };
    vals.scanShot = function (e) {
      var file = e && e.target && e.target.files ? e.target.files[0] : null;
      try { e.target.value = ''; } catch (x) {}
      if (!file) return;
      self.dlPatch({ scanMsg: 'Reading the screenshot...' });
      var fail = function (m) { self.dlPatch({ scanMsg: m }); };
      var fr = new FileReader();
      fr.onerror = function () { fail('Could not open that picture.'); };
      fr.onload = function () {
        var im = new Image();
        im.onerror = function () { fail('Could not open that picture.'); };
        im.onload = function () {
          var k = Math.min(1, 1600 / Math.max(im.width, im.height)), cv = document.createElement('canvas');
          cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k);
          cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
          cv.toBlob(function (blob) {
            if (!blob) { fail('Could not open that picture.'); return; }
            var names = self.dlCalc().NAMES;
            Promise.resolve().then(function () { return window.claude && window.claude.use ? window.claude.use('sample') : null; }).then(function (sample) {
              if (!sample) { fail('Reading screenshots is not available here. Please type the ID.'); return; }
              var prompt = 'This is a screenshot of a mobile money or bank payment message. Find the transaction ID (also called Transaction ID, Trans ID, Reference, Ref or Financial Transaction ID), the amount paid in numbers only, and the sender name if shown. Reply with ONLY JSON like {"id":"...","amount":"...","sender":"..."}. Use an empty string for anything you cannot see. Copy the ID exactly, character for character.';
              return sample(prompt, { images: [blob], cache: false }).then(function (r) {
                var t = String(r && r.text || ''), m = t.match(/\{[\s\S]*\}/), j = {};
                try { j = JSON.parse(m ? m[0] : '{}'); } catch (x) {}
                var id = String(j.id || '').replace(/[^A-Za-z0-9._\-\/]/g, '').slice(0, 40), amt = String(j.amount || '').replace(/,/g, '').match(/[0-9]+(\.[0-9]+)?/);
                if (!id && !amt) { fail('I could not find a transaction ID in that picture. Please type it.'); return; }
                var cur = self.dlGet(), patch = { scanMsg: id ? 'Found ID ' + id + '. Check it, then press Add payment.' : 'No ID found, but the amount was read. Please type the ID.', payMsg: '' };
                if (id) patch.draftTid = id;
                if (amt && !(c.num(cur.draftAmt) > 0)) patch.draftAmt = amt[0];
                var sd = String(j.sender || '').toLowerCase();
                if (!cur.draftName && sd) { var hit = names.filter(function (n) { return sd.indexOf(n.toLowerCase().split(' ')[0]) >= 0; }); if (hit.length === 1) patch.draftName = hit[0]; }
                self.dlPatch(patch);
              });
            }).catch(function () { fail('Could not read that screenshot. Please type the ID.'); });
          }, 'image/jpeg', 0.85);
        };
        im.src = fr.result;
      };
      fr.readAsDataURL(file);
    };
    var receiptText = function (name, amt, tid, paidNow) {
      var r = c.rows.filter(function (q) { return q.name === name; })[0] || { share: 0, paid: paidNow };
      var left = Math.max(0, r.share - paidNow), pw = c.weeks > 0 ? Math.ceil(left / c.weeks) : left;
      return 'Hello ' + name + ', your payment to Dazzling & Lame was received.\nAmount: \u20b5' + c.fmt(amt) + '\nTransaction ID: ' + (tid || 'not recorded') + '\nPaid so far: \u20b5' + c.fmt(paidNow) + ' of your \u20b5' + c.fmt(r.share) + ' target\n' + (left > 0 ? 'Left to reach your target: \u20b5' + c.fmt(left) + ' (about \u20b5' + c.fmt(pw) + ' a week until ' + c.targetText + ')' : 'You have completed your target. Thank you!') + '\nThank you!';
    };
    var copyRc = function (txt) {
      var done = function (ok) { self.dlPatch({ rcMsg: ok ? 'Copied. Paste it in WhatsApp or SMS.' : 'Could not copy. Select the text and copy it yourself.' }); };
      try { navigator.clipboard.writeText(txt).then(function () { done(true); }, function () { done(false); }); } catch (e) { done(false); }
    };
    vals.rcD = s0.lastReceipt ? 'flex' : 'none'; vals.rcText = s0.lastReceipt || ''; vals.rcMsg = s0.rcMsg || '';
    vals.copyReceipt = function () { copyRc(self.dlGet().lastReceipt || ''); };
    vals.addPayment = function () {
      var cur0 = self.dlGet(), n = cur0.draftName, a = c.num(cur0.draftAmt);
      if (!n || c.NAMES.indexOf(n) < 0) { self.dlPatch({ payMsg: 'Choose who paid first.' }); return; }
      if (!(a > 0)) { self.dlPatch({ payMsg: 'Type the amount first.' }); return; }
      var tid = String(cur0.draftTid || '').trim();
      if (tid && (s0.log || []).some(function (x) { return x.tid && x.tid.toLowerCase() === tid.toLowerCase(); })) { self.dlPatch({ payMsg: 'That transaction ID was already added.' }); return; }
      var paid = Object.assign({}, c.paidMap); paid[n] = String(c.num(paid[n]) + a);
      var nd = new Date(), log = (s0.log || []).slice(0, 1000); log.unshift({ tid: tid, n: n, a: a, t: nd.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }), ts: nd.getFullYear() + '-' + ('0' + (nd.getMonth() + 1)).slice(-2) + '-' + ('0' + nd.getDate()).slice(-2) });
      self.dlPatch({ paid: paid, log: log, draftAmt: '', draftName: '', draftTid: '', scanMsg: '', lastReceipt: receiptText(n, a, tid, c.num(paid[n])), rcMsg: '', payMsg: 'Added \u20b5' + c.fmt(a) + ' for ' + n + '.', editI: undefined, delI: undefined });
    };
    var adj = function (paid, n, d) { paid[n] = String(Math.max(0, c.num(paid[n]) + d)); };
    var clear = { editI: undefined, delI: undefined };
    vals.log = (s0.log || []).slice(0, 30).map(function (x, i) {
      var r = c.rows.filter(function (q) { return q.name === x.n; })[0], pc = r ? paceOf(r) : null;
      var editing = s0.editI === i, deleting = s0.delI === i, en = s0.editName || x.n;
      return { receipt: function () { var rr = c.rows.filter(function (q) { return q.name === x.n; })[0]; self.dlPatch({ lastReceipt: receiptText(x.n, x.a, x.tid, rr ? rr.paid : 0), rcMsg: '' }); }, tid: x.tid || '', tidD: x.tid ? 'block' : 'none', name: x.n, amt: c.fmt(x.a), when: x.t,
        pace: pc ? pc.status + ' \u00b7 ' + (pc.left > 0 ? '\u20b5' + c.fmt(pc.left) + ' to go, \u20b5' + c.fmt(pc.perWeek) + ' a week' : 'nothing more to pay') : '',
        viewD: editing || deleting ? 'none' : 'flex', editD: editing ? 'flex' : 'none', delD: deleting ? 'flex' : 'none',
        editAmt: s0.editAmt !== undefined ? s0.editAmt : String(x.a),
        options: c.NAMES.map(function (n) { return { name: n, sel: n === en }; }),
        edit: function () { self.dlPatch({ editI: i, delI: undefined, editName: x.n, editAmt: String(x.a) }); },
        askDel: function () { self.dlPatch({ delI: i, editI: undefined }); },
        cancel: function () { self.dlPatch({ editI: undefined, delI: undefined, editName: undefined, editAmt: undefined }); },
        setName: function (e) { self.dlPatch({ editName: val(e) }); },
        setAmt: function (e) { self.dlPatch({ editAmt: val(e) }); },
        save: function () {
          var cur = self.dlGet(), a = c.num(cur.editAmt), n2 = cur.editName || x.n;
          if (!(a > 0)) return;
          var paid = Object.assign({}, cur.paid || c.paidMap), log = (cur.log || []).slice();
          adj(paid, x.n, -c.num(x.a)); adj(paid, n2, a);
          log[i] = { tid: x.tid || '', n: n2, a: a, t: x.t, ts: x.ts };
          self.dlPatch({ paid: paid, log: log, editI: undefined, delI: undefined, editName: undefined, editAmt: undefined });
        },
        confirmDel: function () {
          var cur = self.dlGet(), paid = Object.assign({}, cur.paid || c.paidMap), log = (cur.log || []).slice();
          adj(paid, x.n, -c.num(x.a)); log.splice(i, 1);
          self.dlPatch({ paid: paid, log: log, editI: undefined, delI: undefined, editName: undefined, editAmt: undefined });
        } };
    });
    vals.logNote = (s0.log || []).length ? '' : 'Payments you add here will show up in this list.';
    vals.savedText = c.fmt(c.saved);
    return vals;
  }
}