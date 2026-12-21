// Tiny template engine for the prototype pages: {{value}}, <sc-for list="{{x}}" as="m">, onClick/onInput/onChange="{{fn}}"
var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
export var handlers = [];
var MAIN = { Main: '#/', Members: '#/members', Contributions: '#/pay', Events: '#/events', Gallery: '#/gallery', Finance: '#/finance', Profile: '#/profile' };
function get(scope, path) {
  var parts = path.trim().split('.'), v = scope[parts[0]];
  for (var i = 1; i < parts.length; i++) { if (v == null) return undefined; v = v[parts[i]]; }
  return v;
}
function subst(str, scope) {
  str = str.replace(/\s(selected|checked|disabled|readonly|hidden|required)="\{\{([^}]+)\}\}"/g, function (m, a, p) { return get(scope, p) ? ' ' + a : ''; });
  str = str.replace(/\son(Click|Input|Change)="\{\{([^}]+)\}\}"/g, function (m, ev, p) {
    var fn = get(scope, p); if (typeof fn !== 'function') return '';
    handlers.push(fn); return ' data-h-' + ev.toLowerCase() + '="' + (handlers.length - 1) + '"';
  });
  str = str.replace(/\{\{([^}]+)\}\}/g, function (m, p) { var v = get(scope, p); return v == null || typeof v === 'function' ? '' : esc(v); });
  str = str.replace(/href="([^"#][^"]*)\.dc\.html"/g, function (m, name) {
    return 'href="' + (MAIN[name] || '#/profile/' + encodeURIComponent(name.replace(/-/g, ' '))) + '"';
  });
  return str;
}
export function render(str, scope) {
  var out = '', i;
  while ((i = str.indexOf('<sc-for')) >= 0) {
    out += subst(str.slice(0, i), scope);
    var tagEnd = str.indexOf('>', i), tag = str.slice(i, tagEnd + 1);
    var list = /list="\{\{([^}]+)\}\}"/.exec(tag)[1], as = /as="([^"]+)"/.exec(tag)[1];
    var depth = 1, pos = tagEnd + 1, re = /<sc-for|<\/sc-for>/g, m;
    re.lastIndex = pos;
    while ((m = re.exec(str))) { if (m[0] === '</sc-for>') { depth--; if (!depth) break; } else depth++; }
    var inner = str.slice(pos, m.index), items = get(scope, list) || [];
    for (var k = 0; k < items.length; k++) { var sc = Object.assign({}, scope); sc[as] = items[k]; out += render(inner, sc); }
    str = str.slice(m.index + '</sc-for>'.length);
  }
  return out + subst(str, scope);
}
export function reset() { handlers.length = 0; }
