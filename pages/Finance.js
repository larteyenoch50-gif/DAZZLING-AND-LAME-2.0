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

  stmtData(ym) {
    var s = this.dlGet(), MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    var iso = function (x) {
      if (x.ts) return String(x.ts);
      var m = String(x.t || '').match(/^(\d+)\s+(\w{3})/), mi = m ? MON.indexOf(m[2]) : -1;
      return mi < 0 ? '' : '2026-' + ('0' + (mi + 1)).slice(-2) + '-' + ('0' + m[1]).slice(-2);
    };
    var num = function (v) { var n = parseFloat(v); return isFinite(n) && n > 0 ? n : 0; };
    var out = { pay: [], inc: [], sp: [] };
    (s.log || []).forEach(function (x) { var d = iso(x); if (d.slice(0, 7) === ym) out.pay.push({ d: d, a: num(x.a), who: x.n, note: '' }); });
    (s.finEntries || []).forEach(function (x) { var d = iso(x); if (d.slice(0, 7) !== ym) return; var r = { d: d, a: num(x.amt), who: x.cat, note: x.note || '' }; if (x.type === 'income') out.inc.push(r); else out.sp.push(r); });
    ['pay', 'inc', 'sp'].forEach(function (k) { out[k] = out[k].map(function (r, i) { return { r: r, i: i }; }).sort(function (p, q) { return p.r.d < q.r.d ? -1 : p.r.d > q.r.d ? 1 : p.i - q.i; }).map(function (p) { return p.r; }); });
    var sum = function (a) { return a.reduce(function (t, r) { return t + r.a; }, 0); };
    out.tPay = sum(out.pay); out.tInc = sum(out.inc); out.tSp = sum(out.sp); out.net = out.tPay + out.tInc - out.tSp;
    return out;
  }
  stmtXlsx(ym) {
    var MONF = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    var data = this.stmtData(ym), label = MONF[parseInt(ym.slice(5, 7), 10) - 1] + ' ' + ym.slice(0, 4);
    var esc = function (t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
    var serial = function (d) { var p = String(d).split('-'); if (p.length !== 3) return ''; return Math.round((Date.UTC(+p[0], +p[1] - 1, +p[2]) - Date.UTC(1899, 11, 30)) / 86400000); };
    var col = function (i) { return 'ABCDEFG'.charAt(i); };
    var cell = function (r, c, v, st, f) {
      var ref = col(c) + r, s = st ? ' s="' + st + '"' : '';
      if (f) return '<c r="' + ref + '"' + s + '><f>' + esc(f) + '</f><v>' + v + '</v></c>';
      if (typeof v === 'number') return '<c r="' + ref + '"' + s + '><v>' + v + '</v></c>';
      return '<c r="' + ref + '"' + s + ' t="inlineStr"><is><t xml:space="preserve">' + esc(v) + '</t></is></c>';
    };
    var sheet = function (rows, widths) {
      return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><cols>' +
        widths.map(function (w, i) { return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '" customWidth="1"/>'; }).join('') + '</cols><sheetData>' +
        rows.map(function (r, i) { return '<row r="' + (i + 1) + '">' + r.join('') + '</row>'; }).join('') + '</sheetData></worksheet>';
    };
    var listSheet = function (rows, head, hasNote, total) {
      var out = [head.map(function (h, c) { return cell(1, c, h, 1); })], n = rows.length, last = hasNote ? 3 : 2;
      rows.forEach(function (r, i) {
        var line = [cell(i + 2, 0, serial(r.d), 6), cell(i + 2, 1, r.who, 0)];
        if (hasNote) line.push(cell(i + 2, 2, r.note, 0));
        line.push(cell(i + 2, last, r.a, 2)); out.push(line);
      });
      var tr = n + 2, t = [cell(tr, 0, 'Total', 5)]; for (var c = 1; c < last; c++) t.push(cell(tr, c, '', 5));
      t.push(cell(tr, last, total, 3, n ? 'SUM(' + col(last) + '2:' + col(last) + (n + 1) + ')' : '0')); out.push(t);
      return sheet(out, hasNote ? [14, 24, 40, 14] : [14, 30, 14]);
    };
    var sum = sheet([
      [cell(1, 0, 'Dazzling & Lame - Monthly statement', 4)],
      [cell(2, 0, label, 5)],
      [],
      [cell(4, 0, 'Member payments', 0), cell(4, 1, data.tPay, 2, "Payments!C" + (data.pay.length + 2))],
      [cell(5, 0, 'Other income', 0), cell(5, 1, data.tInc, 2, "'Other income'!D" + (data.inc.length + 2))],
      [cell(6, 0, 'Spendings', 0), cell(6, 1, data.tSp, 2, "Spendings!D" + (data.sp.length + 2))],
      [cell(7, 0, 'Net for the month', 5), cell(7, 1, data.net, 3, 'B4+B5-B6')]
    ], [28, 18]);
    var files = {
      '[Content_Types].xml': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' + [1, 2, 3, 4].map(function (i) { return '<Override PartName="/xl/worksheets/sheet' + i + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'; }).join('') + '</Types>',
      '_rels/.rels': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
      'xl/workbook.xml': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Summary" sheetId="1" r:id="rId1"/><sheet name="Payments" sheetId="2" r:id="rId2"/><sheet name="Other income" sheetId="3" r:id="rId3"/><sheet name="Spendings" sheetId="4" r:id="rId4"/></sheets><calcPr fullCalcOnLoad="1"/></workbook>',
      'xl/_rels/workbook.xml.rels': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + [1, 2, 3, 4].map(function (i) { return '<Relationship Id="rId' + i + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + i + '.xml"/>'; }).join('') + '<Relationship Id="rId5" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>',
      'xl/styles.xml': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="2"><numFmt numFmtId="164" formatCode="&quot;\u20b5&quot;#,##0.00"/><numFmt numFmtId="165" formatCode="d mmm yyyy"/></numFmts><fonts count="3"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="16"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF4F0E8"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="7"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="164" fontId="1" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1"/><xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs></styleSheet>',
      'xl/worksheets/sheet1.xml': sum,
      'xl/worksheets/sheet2.xml': listSheet(data.pay, ['Date', 'Member', 'Amount'], false, data.tPay),
      'xl/worksheets/sheet3.xml': listSheet(data.inc, ['Date', 'Source', 'Note', 'Amount'], true, data.tInc),
      'xl/worksheets/sheet4.xml': listSheet(data.sp, ['Date', 'Category', 'Note', 'Amount'], true, data.tSp)
    };
    var crcT = []; for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; crcT[n] = c >>> 0; }
    var crc = function (u) { var c = 0xFFFFFFFF; for (var i = 0; i < u.length; i++) c = crcT[(c ^ u[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
    var enc = new TextEncoder(), parts = [], cen = [], off = 0;
    var le = function (v, b) { var a = []; for (var i = 0; i < b; i++) a.push((v >>> (8 * i)) & 255); return a; };
    Object.keys(files).forEach(function (name) {
      var nb = enc.encode(name), body = enc.encode(files[name]), cr = crc(body);
      var lh = [].concat(le(0x04034b50, 4), le(20, 2), le(0x0800, 2), le(0, 2), le(0, 2), le(0x21, 2), le(cr, 4), le(body.length, 4), le(body.length, 4), le(nb.length, 2), le(0, 2));
      parts.push(new Uint8Array(lh), nb, body);
      cen.push(new Uint8Array([].concat(le(0x02014b50, 4), le(20, 2), le(20, 2), le(0x0800, 2), le(0, 2), le(0, 2), le(0x21, 2), le(cr, 4), le(body.length, 4), le(body.length, 4), le(nb.length, 2), le(0, 2), le(0, 2), le(0, 2), le(0, 2), le(0, 4), le(off, 4))), nb);
      off += lh.length + nb.length + body.length;
    });
    var cl = 0; cen.forEach(function (u) { cl += u.length; });
    var end = new Uint8Array([].concat(le(0x06054b50, 4), le(0, 2), le(0, 2), le(Object.keys(files).length, 2), le(Object.keys(files).length, 2), le(cl, 4), le(off, 4), le(0, 2)));
    var all = parts.concat(cen, [end]), tot = 0; all.forEach(function (u) { tot += u.length; });
    var res = new Uint8Array(tot), at = 0; all.forEach(function (u) { res.set(u, at); at += u.length; });
    return res;
  }
  async stmtPdf(ym, accentInk) {
    var MONF = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    var y0 = parseInt(ym.slice(0, 4), 10), m0 = parseInt(ym.slice(5, 7), 10) - 1;
    var data = this.stmtData(ym), fmt = function (n) { return '\u20b5' + (Math.round(n * 100) / 100).toLocaleString('en-US'); };
    var dshow = function (d) { var p = d.split('-'); return p.length === 3 ? parseInt(p[2], 10) + ' ' + MONF[parseInt(p[1], 10) - 1].slice(0, 3) : ''; };
    try { await Promise.all([document.fonts.load('600 30px Barlow'), document.fonts.load('800 30px "Barlow Condensed"')]); } catch (e) {}
    var W = 1240, H = 1754, M = 90, pages = [], cv, ctx, y;
    var SANS = 'Barlow, "Helvetica Neue", Arial, sans-serif', COND = '"Barlow Condensed", "Arial Narrow", Arial, sans-serif';
    var newPage = function () { cv = document.createElement('canvas'); cv.width = W; cv.height = H; ctx = cv.getContext('2d'); ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H); ctx.textBaseline = 'alphabetic'; pages.push(cv); y = M; };
    var text = function (t, x, yy, font, color, align) { ctx.font = font; ctx.fillStyle = color; ctx.textAlign = align || 'left'; ctx.fillText(t, x, yy); };
    var fit = function (t, maxW, font) { ctx.font = font; t = String(t); if (ctx.measureText(t).width <= maxW) return t; while (t.length > 1 && ctx.measureText(t + '\u2026').width > maxW) t = t.slice(0, -1); return t + '\u2026'; };
    var rule = function (yy, c) { ctx.strokeStyle = c || '#d9d2c3'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(M, yy); ctx.lineTo(W - M, yy); ctx.stroke(); };
    newPage();
    text('DAZZLING & LAME', M, y + 40, '800 54px ' + COND, '#111');
    text('Monthly statement', M, y + 92, '600 34px ' + SANS, '#555');
    text(MONF[m0] + ' ' + y0, W - M, y + 40, '800 54px ' + COND, accentInk || '#0a6670', 'right');
    var now = new Date();
    text('Prepared ' + now.getDate() + ' ' + MONF[now.getMonth()] + ' ' + now.getFullYear(), W - M, y + 92, '500 26px ' + SANS, '#777', 'right');
    y += 130; rule(y, '#111'); y += 40;
    var boxes = [['Member payments', data.tPay], ['Other income', data.tInc], ['Spendings', data.tSp], ['Net for the month', data.net]], bw = (W - 2 * M - 3 * 20) / 4;
    boxes.forEach(function (b, i) {
      var x = M + i * (bw + 20);
      ctx.fillStyle = '#f4f0e8'; ctx.fillRect(x, y, bw, 130);
      text(b[0], x + 18, y + 42, '500 24px ' + SANS, '#555');
      text((b[1] < 0 ? '-' : '') + fmt(Math.abs(b[1])), x + 18, y + 98, '800 46px ' + COND, i === 3 && b[1] < 0 ? '#b3361c' : '#111');
    });
    y += 130 + 60;
    var section = function (title, rows, c2head, tot) {
      if (y > H - M - 260) newPage();
      text(title, M, y, '800 40px ' + COND, '#111'); y += 20;
      rule(y); y += 38;
      text('Date', M, y, '600 22px ' + SANS, '#777'); text(c2head, M + 150, y, '600 22px ' + SANS, '#777'); if (c2head !== 'Member') text('Note', M + 470, y, '600 22px ' + SANS, '#777'); text('Amount', W - M, y, '600 22px ' + SANS, '#777', 'right'); y += 18; rule(y); y += 40;
      if (!rows.length) { text('Nothing recorded this month.', M, y, '500 26px ' + SANS, '#777'); y += 56; }
      rows.forEach(function (r) {
        if (y > H - M - 90) { newPage(); }
        text(dshow(r.d), M, y, '500 26px ' + SANS, '#333');
        text(fit(r.who, c2head === 'Member' ? 700 : 300, '600 26px ' + SANS), M + 150, y, '600 26px ' + SANS, '#111');
        if (c2head !== 'Member') text(fit(r.note, 420, '500 26px ' + SANS), M + 470, y, '500 26px ' + SANS, '#555');
        text(fmt(r.a), W - M, y, '600 26px ' + SANS, '#111', 'right');
        y += 20; rule(y, '#ece6d8'); y += 38;
      });
      if (y > H - M - 90) newPage();
      text('Total ' + title.toLowerCase(), M, y, '800 28px ' + COND, '#111'); text(fmt(tot), W - M, y, '800 30px ' + COND, '#111', 'right'); y += 70;
    };
    section('Payments from members', data.pay, 'Member', data.tPay);
    section('Other income', data.inc, 'Source', data.tInc);
    section('Spendings', data.sp, 'Category', data.tSp);
    pages.forEach(function (p, i) {
      var c = p.getContext('2d'); c.textBaseline = 'alphabetic';
      c.strokeStyle = '#d9d2c3'; c.lineWidth = 2; c.beginPath(); c.moveTo(M, H - M + 10); c.lineTo(W - M, H - M + 10); c.stroke();
      c.font = '500 22px ' + SANS; c.fillStyle = '#888'; c.textAlign = 'left'; c.fillText('Dazzling & Lame \u00b7 ' + MONF[m0] + ' ' + y0 + ' statement', M, H - M + 46);
      c.textAlign = 'right'; c.fillText('Page ' + (i + 1) + ' of ' + pages.length, W - M, H - M + 46);
    });
    var enc = new TextEncoder(), chunks = [], offs = [], pos = 0;
    var push = function (x) { var u = typeof x === 'string' ? enc.encode(x) : x; chunks.push(u); pos += u.length; };
    var jpg = pages.map(function (p) { var b = atob(p.toDataURL('image/jpeg', 0.92).split(',')[1]), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; });
    var n = pages.length, total = 2 + 3 * n;
    push('%PDF-1.4\n');
    offs[1] = pos; push('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
    var kids = []; for (var i = 0; i < n; i++) kids.push((3 + 3 * i) + ' 0 R');
    offs[2] = pos; push('2 0 obj\n<< /Type /Pages /Kids [' + kids.join(' ') + '] /Count ' + n + ' >>\nendobj\n');
    for (var k = 0; k < n; k++) {
      var po = 3 + 3 * k, co = po + 1, io = po + 2, content = 'q 595.28 0 0 841.89 0 0 cm /Im0 Do Q';
      offs[po] = pos; push(po + ' 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im0 ' + io + ' 0 R >> >> /Contents ' + co + ' 0 R >>\nendobj\n');
      offs[co] = pos; push(co + ' 0 obj\n<< /Length ' + content.length + ' >>\nstream\n' + content + '\nendstream\nendobj\n');
      offs[io] = pos; push(io + ' 0 obj\n<< /Type /XObject /Subtype /Image /Width ' + W + ' /Height ' + H + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + jpg[k].length + ' >>\nstream\n'); push(jpg[k]); push('\nendstream\nendobj\n');
    }
    var xr = pos; push('xref\n0 ' + (total + 1) + '\n0000000000 65535 f \n');
    for (var j = 1; j <= total; j++) push(('0000000000' + offs[j]).slice(-10) + ' 00000 n \n');
    push('trailer\n<< /Size ' + (total + 1) + ' /Root 1 0 R >>\nstartxref\n' + xr + '\n%%EOF\n');
    var all = new Uint8Array(pos), at = 0; chunks.forEach(function (c) { all.set(c, at); at += c.length; });
    return all;
  }

  renderVals() {
    var self = this;
    this.dlSync();
    var vals = Object.assign({}, this.dlTheme()), c = this.dlCalc(), s = this.dlGet();
    var num = c.num;
    var fmt2 = function (n) { return (Math.round(n * 100) / 100).toLocaleString('en-US', { maximumFractionDigits: 2 }); };
    var MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    var entries = s.finEntries || [], budgets = s.finBudgets || [], assets = s.finAssets || [];
    var evB = num(s.evBudget) > 0 ? num(s.evBudget) : 0;
    var EVC = s.evName || '';
    var spent = 0, income = 0, byCat = {};
    entries.forEach(function (e) {
      var a = num(e.amt);
      if (e.type === 'income') income += a;
      else { spent += a; var k = String(e.cat || '').toLowerCase(); byCat[k] = (byCat[k] || 0) + a; }
    });
    var balance = c.saved + income - spent, account = c.saved + income;
    var assetsTotal = 0, assetsCost = 0; assets.forEach(function (a) { assetsCost += Math.floor(num(a.qty !== undefined ? a.qty : a.val)) * num(a.cost); assetsTotal += Math.floor(num(a.qty !== undefined ? a.qty : a.val)); });
    var all = (EVC ? [{ cat: EVC, amt: evB, auto: true }] : []).concat(budgets.map(function (b, i) { return { cat: b.cat, amt: num(b.amt), i: i }; }));
    var totalB = 0, spentB = 0;
    vals.budgetRows = all.map(function (b) {
      var sp = byCat[b.cat.toLowerCase()] || 0, left = b.amt - sp, over = left < 0;
      totalB += b.amt; spentB += sp;
      var key = b.auto ? 'ev' : String(b.i), st0 = self.dlGet(), mode = st0.bMode === key ? 'edit' : (st0.bDel === key ? 'del' : 'view');
      var clear = function () { self.dlPatch({ bMode: null, bDel: null }); };
      return { cat: b.cat, amtText: fmt2(b.amt), spentText: fmt2(sp),
        leftLabel: over ? 'Over by ₵' + fmt2(-left) : '₵' + fmt2(left) + ' left',
        color: over ? '#ff6b6b' : vals.accent,
        pct: (b.amt > 0 ? Math.min(100, sp / b.amt * 100) : (sp > 0 ? 100 : 0)).toFixed(1),
        viewD: mode === 'view' ? 'flex' : 'none', editD: mode === 'edit' ? 'flex' : 'none', delD: mode === 'del' ? 'flex' : 'none',
        delBtn: b.auto ? 'none' : 'inline-block', nameShow: b.auto ? 'none' : 'block',
        eName: st0.bEName !== undefined && st0.bEName !== null ? st0.bEName : b.cat, eAmt: st0.bEAmt !== undefined && st0.bEAmt !== null ? st0.bEAmt : String(b.amt),
        edit: function () { self.dlPatch({ bMode: key, bDel: null, bEName: b.cat, bEAmt: String(b.amt) }); },
        askDel: function () { self.dlPatch({ bDel: key, bMode: null }); },
        cancel: function () { self.dlPatch({ bMode: null, bDel: null, bEName: null, bEAmt: null }); },
        setName: function (e) { self.dlPatch({ bEName: e.target.value }); },
        setAmt: function (e) { self.dlPatch({ bEAmt: e.target.value }); },
        save: function () {
          var s2 = self.dlGet(), a2 = num(s2.bEAmt), nm = String(s2.bEName || '').trim() || b.cat;
          if (a2 <= 0) return;
          if (b.auto) self.dlPatch({ evBudget: String(a2), bMode: null, bEName: null, bEAmt: null });
          else {
            var arr = (s2.finBudgets || []).slice(), old = arr[b.i]; if (!old) return;
            arr[b.i] = { cat: nm, amt: String(a2) };
            var en = (s2.finEntries || []).map(function (x) { return String(x.cat).toLowerCase() === String(old.cat).toLowerCase() && x.type !== 'income' ? Object.assign({}, x, { cat: nm }) : x; });
            self.dlPatch({ finBudgets: arr, finEntries: en, bMode: null, bEName: null, bEAmt: null });
          }
        },
        confirmDel: function () { var arr = (self.dlGet().finBudgets || []).slice(); arr.splice(b.i, 1); self.dlPatch({ finBudgets: arr, bMode: null, bDel: null }); } };
    });
    var accent = vals.accent;
    vals.budgetRows.forEach(function (r) { if (r.color === undefined || r.color === 'undefined') r.color = accent; });
    vals.collectedText = fmt2(c.saved); vals.incomeText = fmt2(income); vals.spentText = fmt2(spent);
    vals.accountText = fmt2(account);
    vals.balanceText = fmt2(balance); vals.balanceColor = balance < 0 ? '#ff6b6b' : '#F5EEE6';
    vals.assetsText = String(assetsTotal); vals.assetsCostText = fmt2(assetsCost);
    var type = s.fType === 'income' ? 'income' : 'spend';
    vals.isSpend = type === 'spend'; vals.isIncome = type === 'income';
    var cats = (EVC ? [EVC] : []).concat(budgets.map(function (b) { return b.cat; })).concat(['General']);
    var fc = s.fCat && cats.indexOf(s.fCat) >= 0 ? s.fCat : (EVC || 'General');
    vals.catOptions = cats.map(function (v) { return { v: v, sel: v === fc }; });
    vals.bCat = s.bCat || ''; vals.bAmt = s.bAmt || ''; vals.fAmt = s.fAmt || ''; vals.fNote = s.fNote || '';
    vals.aCost = s.aCost || ''; vals.aName = s.aName || ''; vals.aVal = s.aVal || ''; vals.aPicLabel = s.aPic ? 'Picture added ✓' : 'Add picture';
    var val = function (e) { return e && e.target ? e.target.value : ''; };
    vals.setBCat = function (e) { self.dlPatch({ bCat: val(e) }); };
    vals.setBAmt = function (e) { self.dlPatch({ bAmt: val(e) }); };
    vals.setFType = function (e) { self.dlPatch({ fType: val(e) }); };
    vals.setFCat = function (e) { self.dlPatch({ fCat: val(e) }); };
    vals.setFAmt = function (e) { self.dlPatch({ fAmt: val(e) }); };
    vals.setFNote = function (e) { self.dlPatch({ fNote: val(e) }); };
    vals.setAName = function (e) { self.dlPatch({ aName: val(e) }); };
    vals.setAVal = function (e) { self.dlPatch({ aVal: val(e) }); };
    vals.addBudget = function () {
      var st = self.dlGet(), name = String(st.bCat || '').trim(), a = num(st.bAmt);
      if (!name || a <= 0) return;
      var arr = (st.finBudgets || []).slice(); arr.push({ cat: name, amt: String(a) });
      self.dlPatch({ finBudgets: arr, bCat: '', bAmt: '' });
    };
    vals.addEntry = function () {
      var st = self.dlGet(), a = num(st.fAmt);
      if (a <= 0) return;
      var d = new Date(), cat = st.fCat || EVC || 'General', t = st.fType === 'income' ? 'income' : 'spend';
      var arr = (st.finEntries || []).slice();
      arr.unshift({ type: t, cat: t === 'income' ? 'Income' : cat, amt: String(a), note: String(st.fNote || '').trim() || (t === 'income' ? 'Income' : cat), t: d.getDate() + ' ' + MON[d.getMonth()], ts: d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2) });
      self.dlPatch({ finEntries: arr, fAmt: '', fNote: '' });
    };
    vals.setAPic = function (e) {
      var file = e && e.target && e.target.files ? e.target.files[0] : null;
      if (!file) return;
      var fr = new FileReader();
      fr.onload = function () {
        var im = new Image();
        im.onload = function () {
          var k = Math.min(1, 900 / Math.max(im.width, im.height)), cv = document.createElement('canvas');
          cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k);
          cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
          self.dlPatch({ aPic: cv.toDataURL('image/jpeg', 0.75) });
        };
        im.src = fr.result;
      };
      fr.readAsDataURL(file);
      try { e.target.value = ''; } catch (x) {}
    };
    vals.setACost = function (e) { self.dlPatch({ aCost: e.target.value }); };
    vals.addAsset = function () {
      var st = self.dlGet(), name = String(st.aName || '').trim(), v = Math.floor(num(st.aVal));
      if (!name || v <= 0) return;
      var arr = (st.finAssets || []).slice(); arr.push({ name: name, qty: String(v), cost: String(num(st.aCost)), photo: st.aPic || '' });
      self.dlPatch({ finAssets: arr, aName: '', aVal: '', aCost: '', aPic: '' });
    };
    vals.entries = entries.map(function (e, i) {
      var inc = e.type === 'income';
      return { note: e.note, cat: e.cat, t: e.t, amtText: fmt2(num(e.amt)), sign: inc ? '+' : '−', color: inc ? accent : '#F5EEE6',
        remove: function () { var a = (self.dlGet().finEntries || []).slice(); a.splice(i, 1); self.dlPatch({ finEntries: a }); } };
    });
    vals.entryNote = entries.length ? entries.length + ' entr' + (entries.length > 1 ? 'ies' : 'y') + ', newest first.' : 'Nothing recorded yet. Add the first spending or income above.';
    vals.assets = assets.map(function (a, i) {
      var q0 = Math.floor(num(a.qty !== undefined ? a.qty : a.val)), c0 = num(a.cost);
      return { costText: c0 > 0 ? '₵' + fmt2(c0) + ' each · ₵' + fmt2(c0 * q0) + ' total' : 'Cost not added', name: a.name, qtyText: (a.qty !== undefined ? a.qty : Math.floor(num(a.val))) + ' item' + (Number(a.qty !== undefined ? a.qty : a.val) === 1 ? '' : 's'), photo: a.photo || '', photoShow: a.photo ? 'block' : 'none',
        remove: function () { var x = (self.dlGet().finAssets || []).slice(); x.splice(i, 1); self.dlPatch({ finAssets: x }); } };
    });
    var nowD = new Date(), ymNow = nowD.getFullYear() + '-' + ('0' + (nowD.getMonth() + 1)).slice(-2);
    var ym = /^\d{4}-\d{2}$/.test(s.statMonth || '') ? s.statMonth : ymNow;
    var MONF2 = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    var sd = this.stmtData(ym), f2 = function (n) { return '\u20b5' + (Math.round(Math.abs(n) * 100) / 100).toLocaleString('en-US'); };
    vals.statMonth = ym; vals.statLabel = MONF2[parseInt(ym.slice(5, 7), 10) - 1] + ' ' + ym.slice(0, 4);
    vals.statPay = f2(sd.tPay); vals.statInc = f2(sd.tInc); vals.statSp = f2(sd.tSp); vals.statNet = (sd.net < 0 ? '-' : '') + f2(sd.net);
    vals.statNetColor = sd.net < 0 ? '#FF8A6B' : vals.accent;
    vals.statCounts = sd.pay.length + ' payment' + (sd.pay.length === 1 ? '' : 's') + ', ' + sd.inc.length + ' other income, ' + sd.sp.length + ' spending' + (sd.sp.length === 1 ? '' : 's') + '.';
    vals.statMsg = s.statMsg || '';
    vals.setStatMonth = function (e) { var v = e && e.target ? e.target.value : ''; if (/^\d{4}-\d{2}$/.test(v)) self.dlPatch({ statMonth: v, statMsg: '' }); };
    var saveStmt = async function (kind) {
      var cur = self.dlGet(), m = /^\d{4}-\d{2}$/.test(cur.statMonth || '') ? cur.statMonth : ymNow;
      self.dlPatch({ statMsg: 'Making your statement...' });
      try {
        var bytes = kind === 'xlsx' ? self.stmtXlsx(m) : await self.stmtPdf(m, vals.accentInk);
        var dl = window.claude && window.claude.use ? await window.claude.use('downloads') : null;
        if (!dl) { self.dlPatch({ statMsg: 'Downloads are not available in this view. Open the page in its own tab and try again.' }); return; }
        var type = kind === 'xlsx' ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' : 'application/pdf';
        await dl.save({ filename: 'Dazzling and Lame statement ' + MONF2[parseInt(m.slice(5, 7), 10) - 1] + ' ' + m.slice(0, 4) + '.' + kind, data: new Blob([bytes], { type: type }) });
        self.dlPatch({ statMsg: 'Your statement is ready.' });
      } catch (err) { self.dlPatch({ statMsg: 'Could not save the statement: ' + String(err && (err.message || err.code) || err).slice(0, 120) }); }
    };
    vals.makeStatement = function () { return saveStmt('pdf'); };
    vals.makeExcel = function () { return saveStmt('xlsx'); };
    return vals;
  }
}