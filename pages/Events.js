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
    var vals = Object.assign({}, this.dlTheme());
    var c = this.dlCalc(), s0 = this.dlGet(), rsvp = s0.rsvp || {};
    var yes = 0, maybe = 0;
    vals.people = c.NAMES.map(function (n) {
      var v = rsvp[n] || '';
      if (v === 'yes') yes++; if (v === 'maybe') maybe++;
      var set = function (x) { return function () { var o = Object.assign({}, self.dlGet().rsvp || {}); o[n] = o[n] === x ? '' : x; self.dlPatch({ rsvp: o }); }; };
      return { name: n, goYes: set('yes'), goMaybe: set('maybe'), goNo: set('no'),
               isYes: v === 'yes', isMaybe: v === 'maybe', isNo: v === 'no',
               yesBg: v === 'yes' ? vals.accent : 'transparent', yesInk: v === 'yes' ? '#111' : '#F5EEE6',
               maybeBg: v === 'maybe' ? vals.line2 : 'transparent', maybeInk: '#F5EEE6',
               noBg: v === 'no' ? vals.line2 : 'transparent', noInk: v === 'no' ? '#F5EEE6' : '#b9b2a6' };
    });
    var fl = s0.flyers || [];
    vals.flyers = fl.map(function (src, i) { return { src: src, remove: function () { var a = (self.dlGet().flyers || []).slice(); a.splice(i, 1); self.dlPatch({ flyers: a }); } }; });
    vals.flyerNote = fl.length ? '' : 'No flyers yet. Pick a picture to show it here.';
    vals.addFlyer = function (e) {
      var files = e && e.target && e.target.files ? Array.prototype.slice.call(e.target.files) : [];
      files.forEach(function (file) {
        var fr = new FileReader();
        fr.onload = function () {
          var im = new Image();
          im.onload = function () {
            var k = Math.min(1, 1000 / Math.max(im.width, im.height)), cv = document.createElement('canvas');
            cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k);
            cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
            var a = (self.dlGet().flyers || []).slice(); a.push(cv.toDataURL('image/jpeg', 0.85)); self.dlPatch({ flyers: a });
          };
          im.src = fr.result;
        };
        fr.readAsDataURL(file);
      });
      try { e.target.value = ''; } catch (x) {}
    };
    var planT = s0.evPlan !== undefined ? s0.evPlan : '[Meeting time and point]\n[Activities and games]\n[Food and drinks]';
    var bringT = s0.evBring !== undefined ? s0.evBring : '[Item]\n[Item]\n[Item]';
    var lines = function (t) { return String(t).split('\n').map(function (x) { return x.trim(); }).filter(Boolean).map(function (x) { return { t: x }; }); };
    vals.planText = planT; vals.bringText = bringT; vals.planItems = lines(planT); vals.bringItems = lines(bringT);
    vals.setPlan = function (e) { self.dlPatch({ evPlan: e.target.value }); };
    vals.setBring = function (e) { self.dlPatch({ evBring: e.target.value }); };
    ['plan', 'bring'].forEach(function (k) { var ed = !!s0['ed_' + k]; vals[k + 'ViewD'] = ed ? 'none' : 'flex'; vals[k + 'EditD'] = ed ? 'flex' : 'none'; var f = {}; vals[k + 'Edit'] = function () { f['ed_' + k] = true; self.dlPatch(f); }; vals[k + 'Save'] = function () { var g = {}; g['ed_' + k] = false; self.dlPatch(g); }; });
    vals.memberTotal = String(c.NAMES.length); vals.goingCount = String(yes); vals.maybeCount = String(maybe);
    var val = function (e) { return e && e.target ? e.target.value : ''; };
    var bud = s0.evBudget !== undefined && c.num(s0.evBudget) > 0 ? c.num(s0.evBudget) : 0;
    var dateStr = s0.evDate !== undefined ? s0.evDate : '';
    var d = new Date(dateStr + 'T00:00:00');
    vals.evName = s0.evName || 'No events yet'; vals.evPlace = s0.evPlace || 'Place not set';
    vals.evNameIn = s0.evName || ''; vals.evPlaceIn = s0.evPlace || ''; vals.evDate = dateStr;
    vals.evBudgetIn = s0.evBudget !== undefined ? s0.evBudget : '';
    vals.evDateText = isNaN(d) ? '' : d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    vals.budgetText = c.fmt(bud);
    vals.setName = function (e) { self.dlPatch({ evName: val(e) }); };
    vals.setPlace = function (e) { self.dlPatch({ evPlace: val(e) }); };
    vals.setDate = function (e) { if (!val(e)) return; self.dlPatch({ evDate: val(e) }); };
    vals.setBudget = function (e) { self.dlPatch({ evBudget: val(e) }); };
    vals.resetEvent = function () { self.dlPatch({ evName: undefined, evPlace: undefined, evDate: undefined, evBudget: undefined }); };
    var past0 = Math.ceil((d - new Date(new Date().toDateString())) / 86400000), isPast = !isNaN(past0) && past0 < 0;
    vals.badgeText = isPast ? 'This event has passed' : 'Coming up';
    vals.evDateText = isNaN(d) ? 'Date not set' : vals.evDateText;
    vals.finAskD = s0.finAsk ? 'none' : 'flex'; vals.finSureD = s0.finAsk ? 'flex' : 'none';
    vals.askFinish = function () { self.dlPatch({ finAsk: true }); };
    vals.cancelFinish = function () { self.dlPatch({ finAsk: false }); };
    vals.doFinish = function () {
      var st = self.dlGet(), cc = self.dlCalc(), rv = st.rsvp || {};
      var goers = cc.NAMES.filter(function (n) { return rv[n] === 'yes'; });
      var nm = st.evName || 'Event', spent = 0;
      (st.finEntries || []).forEach(function (x) { if (x.type !== 'income' && String(x.cat).toLowerCase() === nm.toLowerCase()) spent += cc.num(x.amt); });
      var rec = { name: nm, date: st.evDate !== undefined ? st.evDate : '', place: st.evPlace || '',
        budget: st.evBudget !== undefined && cc.num(st.evBudget) > 0 ? cc.num(st.evBudget) : 0, spent: spent, going: goers.length, who: goers };
      var arr = (st.pastEvents || []).slice(); arr.unshift(rec);
      self.dlPatch({ pastEvents: arr, finAsk: false, evName: 'Next event', evPlace: 'Place to be decided', evDate: '', evBudget: undefined, evPlan: undefined, evBring: undefined, rsvp: {}, flyers: [] });
    };
    var months2 = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    var pl = s0.pastEvents || [];
    vals.pastEvents = pl.map(function (p, i) {
      var pd = new Date(p.date + 'T00:00:00');
      return { name: p.name, place: p.place, dateText: isNaN(pd) ? '' : pd.getDate() + ' ' + months2[pd.getMonth()] + ' ' + pd.getFullYear(),
        going: String(p.going), budget: c.fmt(p.budget), spent: c.fmt(p.spent), who: p.who && p.who.length ? p.who.join(', ') : 'No one marked as going',
        remove: function () { var a = (self.dlGet().pastEvents || []).slice(); a.splice(i, 1); self.dlPatch({ pastEvents: a }); } };
    });
    vals.pastNote = pl.length ? '' : 'No past events yet. When an event is done, press Finish this event and it is saved here.';
    vals.perPerson = String(Math.ceil(bud / Math.max(1, yes || 10)));
    var days = Math.ceil((d - new Date(new Date().toDateString())) / 86400000);
    vals.countdown = isNaN(days) ? '' : days > 1 ? days + ' days to go' : days === 1 ? 'Tomorrow' : days === 0 ? 'Today' : 'Done';
    var mtgAg = s0.mtgAgenda !== undefined ? s0.mtgAgenda : '1. Our initiative proposal\n2. Plans for the coming year\n3. Any other business';
    var mtgDay = s0.mtgDay !== undefined ? s0.mtgDay : '2026-12-21', mtgClock = s0.mtgClock !== undefined ? s0.mtgClock : '21:30';
    var mtgWhen = mtgDay ? new Date(mtgDay + 'T' + (mtgClock || '00:00') + ':00') : null, mtgValid = !!mtgWhen && !isNaN(mtgWhen);
    var mtgLive = mtgValid && Date.now() < mtgWhen.getTime() + (mtgClock ? 2 * 3600000 : 24 * 3600000);
    var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], MONS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    vals.mtgDate = mtgValid ? DAYS[mtgWhen.getDay()] + ', ' + mtgWhen.getDate() + ' ' + MONS[mtgWhen.getMonth()] + ' ' + mtgWhen.getFullYear() : '';
    vals.mtgTime = mtgValid && mtgClock ? ((mtgWhen.getHours() % 12) || 12) + ':' + ('0' + mtgWhen.getMinutes()).slice(-2) + ' ' + (mtgWhen.getHours() < 12 ? 'AM' : 'PM') : 'To be announced';
    vals.mtgVenue = s0.mtgVenue !== undefined ? s0.mtgVenue : 'WhatsApp group call';
    vals.mtgAgenda = mtgAg;
    vals.mtgItems = String(mtgAg).split('\n').map(function (l) { return l.replace(/^\s*\d+[.)]\s*/, '').trim(); }).filter(Boolean).map(function (t, i) { return { n: i + 1, t: t }; });
    vals.mtgD = mtgLive ? 'block' : 'none';
    vals.mtgStatus = !mtgValid ? 'No meeting is set. Pick a date and time to show a notice on the home page.' : mtgLive ? 'The notice is showing on the home page. It comes down by itself 2 hours after the start time.' : 'That meeting has passed, so the notice is hidden. Pick a new date and time to show it again.';
    vals.mtgDayVal = mtgDay; vals.mtgClockVal = mtgClock;
    vals.setMtgDay = function (e) { if (!e.target.value) return; self.dlPatch({ mtgDay: e.target.value }); };
    vals.setMtgClock = function (e) { if (!e.target.value) return; self.dlPatch({ mtgClock: e.target.value }); };
    vals.setMtgVenue = function (e) { self.dlPatch({ mtgVenue: e.target.value }); };
    vals.setMtgAgenda = function (e) { self.dlPatch({ mtgAgenda: e.target.value }); };
    vals.clearMtg = function () { self.dlPatch({ mtgDay: '', mtgClock: '' }); };
    return vals;
  }
}