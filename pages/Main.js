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

  dlSlide() {
    if (this._dlSl) return; this._dlSl = true;
    var self = this;
    setInterval(function () { var k = (self.dlGet().gallery || []).length, i = k ? Math.floor(Date.now() / 60000) % k : 0; if (i !== self._dlI) { self._dlI = i; self.setState({ _sl: i }); } }, 1000);
  }
  renderVals() {
    var self = this;
    this.dlSync();
    var th = this.dlTheme();
    var c = this.dlCalc();
    var vals = Object.assign({}, th);
    vals.membersText = String(c.NAMES.length);
    vals.equalText = c.fmt(c.equal); vals.goalText = c.fmt(c.goal); vals.savedText = c.fmt(c.saved);
    vals.targetText = c.targetText; vals.targetLine = c.goal > 0 ? 'Target of \u20b5' + c.fmt(c.goal) + (c.targetText ? ' by ' + c.targetText : '') + '. Every payment brings it closer.' : 'The yearly target has not been set yet.'; vals.pctBar = c.pctBar; vals.pctText = c.pctText;
    var s0 = this.dlGet(), val = function (e) { return e && e.target ? e.target.value : ''; };
    var bud = s0.evBudget !== undefined && c.num(s0.evBudget) > 0 ? c.num(s0.evBudget) : 0;
    var dateStr = s0.evDate !== undefined ? s0.evDate : '', d = new Date(dateStr + 'T00:00:00');
    vals.evName = s0.evName || 'No events yet'; vals.evPlace = s0.evPlace || 'Place not set';
    vals.evNameIn = s0.evName || ''; vals.evPlaceIn = s0.evPlace || ''; vals.evDate = dateStr;
    vals.evBudgetIn = s0.evBudget !== undefined ? s0.evBudget : '';
    vals.evDateText = isNaN(d) ? '' : d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    vals.evLongDate = isNaN(d) ? '' : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
    vals.evShortDate = isNaN(d) ? '' : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
    vals.budgetText = c.fmt(bud);
    this.dlSlide();
    var gal = this.dlGet().gallery || [], gi = gal.length ? Math.floor(Date.now() / 60000) % gal.length : 0;
    this._dlI = gi;
    vals.slides = gal.map(function (src, i) { return { src: src, op: i === gi ? '1' : '0' }; });
    vals.slideNote = gal.length ? '' : 'No gallery photos yet. Add some on the Gallery page.';
    vals.slideCount = gal.length ? (gi + 1) + ' / ' + gal.length : '';
    vals.flyerSrc = (s0.flyers && s0.flyers[0]) || 'img/0e5b9d6e4657454fdf04a6b84b1fcacf.webp';
    vals.setName = function (e) { self.dlPatch({ evName: val(e) }); };
    vals.setPlace = function (e) { self.dlPatch({ evPlace: val(e) }); };
    vals.setDate = function (e) { self.dlPatch({ evDate: val(e) }); };
    vals.setBudget = function (e) { self.dlPatch({ evBudget: val(e) }); };
    var rsvp = s0.rsvp || {}, going = c.NAMES.filter(function (n) { return rsvp[n] === 'yes'; }).length, who = s0.draftWho || c.NAMES[0];
    vals.whoOptions = c.NAMES.map(function (n) { return { name: n, sel: n === who }; });
    vals.setWho = function (e) { self.dlPatch({ draftWho: val(e) }); };
    vals.imGoing = function () { var o = Object.assign({}, self.dlGet().rsvp || {}); o[who] = 'yes'; self.dlPatch({ rsvp: o }); };
    var evOn = !!(s0.evName || s0.evDate) && s0.evDate !== ''; vals.evBarD = evOn ? 'flex' : 'none'; vals.evSecD = evOn ? 'block' : 'none'; vals.evHeroD = evOn ? 'inline-flex' : 'none';
    var dleft = Math.ceil((d - new Date(new Date().toDateString())) / 86400000), passed = !isNaN(dleft) && dleft < 0;
    vals.goD = passed ? 'none' : 'inline-flex'; vals.outingLabel = passed ? 'Last outing' : 'Next outing';
    vals.rsvpNote = passed ? 'This event has passed. Finish it on the Events page to start the next one.' : (going ? going + ' going so far.' : 'Be the first to RSVP.');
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
    vals.setMtgDay = function (e) { self.dlPatch({ mtgDay: e.target.value }); };
    vals.setMtgClock = function (e) { self.dlPatch({ mtgClock: e.target.value }); };
    vals.setMtgVenue = function (e) { self.dlPatch({ mtgVenue: e.target.value }); };
    vals.setMtgAgenda = function (e) { self.dlPatch({ mtgAgenda: e.target.value }); };
    vals.clearMtg = function () { self.dlPatch({ mtgDay: '', mtgClock: '' }); };
    vals.heroCount = String(this.dlCalc().NAMES.length);
    return vals;
  }
}