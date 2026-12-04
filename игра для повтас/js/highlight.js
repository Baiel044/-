/* Боз Үй Код — редактордун синтаксис түстөрү.
 * Кичинекей HTML жана CSS токенизатору: кодду <span class="t-…"> менен оройт.
 * Текст өзгөрбөйт (ар бир белги так ошол бойдон калат), ошондуктан түстүү
 * катмар textarea'нын астында тамгама-тамга дал келет.
 *
 *   Highlight.html(code)          – HTML (ичиндеги <style> жана style="" CSS катары)
 *   Highlight.css(code, depth)    – CSS; depth – код канча { } блоктун ичинде башталат
 *   Highlight.depthAfter(code)    – код бүткөндөн кийин канча блок ачык калат
 */
(function () {
  'use strict';

  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const span = (cls, s) => (s ? '<span class="t-' + cls + '">' + esc(s) + '</span>' : '');

  /* every tag name has its own colour (k0 … k7), the same in HTML and in CSS selectors,
     so <li> … </li> are easy to pair up and to tell from the <ul> around them.
     Tags that usually sit next to each other get different colours. */
  const TAG_COLORS = {
    h1: 0, h2: 1, h3: 2, h4: 3, h5: 4, h6: 5,
    p: 7, a: 6, img: 5, br: 3, hr: 3, span: 4, div: 3,
    strong: 1, b: 1, em: 2, i: 2, mark: 1, small: 4, code: 5,
    ul: 4, ol: 3, li: 5, dl: 4, dt: 0, dd: 5,
    table: 4, caption: 2, thead: 3, tbody: 3, tfoot: 3, tr: 6, th: 1, td: 5,
    form: 4, label: 1, input: 0, button: 6, select: 2, option: 5, textarea: 7,
    figure: 4, figcaption: 2,
    header: 0, nav: 1, main: 3, section: 6, article: 2, aside: 5, footer: 7,
    html: 0, head: 1, body: 7, title: 4, style: 3, script: 3, link: 4, meta: 5,
  };
  function tagColor(name) {
    const n = name.toLowerCase();
    if (TAG_COLORS[n] == null) {
      let h = 0;
      for (const ch of n) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
      TAG_COLORS[n] = h % 8;
    }
    return 'k' + TAG_COLORS[n];
  }
  const kspan = (cls, k, s) => (s ? '<span class="t-' + cls + ' ' + k + '">' + esc(s) + '</span>' : '');

  /* ---------------- CSS ---------------- */

  const NOT_COLORS = /^(inherit|initial|unset|revert|currentcolor|transparent|none|auto)$/i;
  const colorCache = new Map();
  function isColor(word) {
    if (NOT_COLORS.test(word)) return false;
    if (!colorCache.has(word)) {
      let ok = false;
      try { ok = !!(window.CSS && CSS.supports && CSS.supports('color', word)); } catch (e) { /* old browser */ }
      colorCache.set(word, ok);
    }
    return colorCache.get(word);
  }
  // a thin underline in the colour itself, so students see what "gold" or "#d62828" looks like
  const swatch = (cls, s, color) =>
    '<span class="t-' + cls + ' t-swatch" style="--sw:' + color.replace(/["<>;]/g, '') + '">' + esc(s) + '</span>';

  // the value part of a declaration: after ":" up to ";" or "}"
  function cssValue(v) {
    let out = '';
    const re = /(\/\*[\s\S]*?(?:\*\/|$))|("(?:[^"\\\n]|\\.)*"?|'(?:[^'\\\n]|\\.)*'?)|(#[0-9a-fA-F]{3,8}\b)|(!\s*important\b)|(-?(?:\d+\.?\d*|\.\d+)(?:[a-zA-Z%]+)?)|(--[\w-]+|[a-zA-Z_-][\w-]*)(\()?|([(),/])|(\s+)|([^])/g;
    let m;
    while ((m = re.exec(v))) {
      if (m[1]) out += span('cmt', m[1]);
      else if (m[2]) out += span('str', m[2]);
      else if (m[3]) out += isColor(m[3]) ? swatch('num', m[3], m[3]) : span('num', m[3]);
      else if (m[4]) out += span('imp', m[4]);
      else if (m[5]) out += span('num', m[5]);
      else if (m[6]) {
        if (m[7]) out += span('fn', m[6]) + span('punc', '(');
        else if (m[6].startsWith('--')) out += span('var', m[6]);
        else out += isColor(m[6]) ? swatch('val', m[6], m[6]) : span('val', m[6]);
      }
      else if (m[8]) out += span('punc', m[8]);
      else out += esc(m[9] || m[10]);
    }
    return out;
  }

  // a selector: h1, .uy, #jailoo, li:hover, ul > li, *
  function cssSelector(s) {
    let out = '';
    const re = /(\/\*[\s\S]*?(?:\*\/|$))|(@[\w-]+)|([.#][\w-]+)|(::?[\w-]+)(\()?|(\[[^\]]*\]?)|([a-zA-Z][\w-]*|\*)|([>+~,()])|(\s+)|([^])/g;
    let m;
    while ((m = re.exec(s))) {
      if (m[1]) out += span('cmt', m[1]);
      else if (m[2]) out += span('at', m[2]);
      else if (m[3]) out += span(m[3][0] === '.' ? 'cls' : 'id', m[3]);
      else if (m[4]) out += span('pseudo', m[4]) + (m[5] ? span('punc', '(') : '');
      else if (m[6]) out += span('attr', m[6]);
      else if (m[7]) out += m[7] === '*' ? span('sel', m[7]) : kspan('sel', tagColor(m[7]), m[7]);
      else if (m[8]) out += span('punc', m[8]);
      else out += esc(m[9] || m[10]);
    }
    return out;
  }

  function css(code, depth) {
    depth = depth || 0;
    let out = '', i = 0;
    const n = code.length;
    while (i < n) {
      const c = code[i];
      // comments and whitespace look the same everywhere
      if (c === '/' && code[i + 1] === '*') {
        let e = code.indexOf('*/', i + 2);
        e = e < 0 ? n : e + 2;
        out += span('cmt', code.slice(i, e));
        i = e;
        continue;
      }
      if (/\s/.test(c)) {
        const e = code.slice(i).search(/\S/);
        const end = e < 0 ? n : i + e;
        out += code.slice(i, end);
        i = end;
        continue;
      }
      if (c === '}') { out += span('punc', c); depth = Math.max(0, depth - 1); i++; continue; }
      if (c === '{') { out += span('punc', c); depth++; i++; continue; }
      if (c === ';') { out += span('punc', c); i++; continue; }

      // what comes first from here: "{" (a selector), or ":" (a property), or ";"/"}" (stray text)?
      const rest = code.slice(i);
      const brace = rest.search(/[{;}]/);
      const stop = brace < 0 ? n : i + brace;
      if (depth === 0 || (brace >= 0 && rest[brace] === '{')) {
        out += cssSelector(code.slice(i, stop));
        i = stop;
        continue;
      }
      // a declaration: property ":" value
      const colon = code.slice(i, stop).indexOf(':');
      if (colon < 0) { out += span('prop', code.slice(i, stop)); i = stop; continue; }
      const prop = code.slice(i, i + colon);
      const name = prop.replace(/\s+$/, '');
      out += span(name.startsWith('--') ? 'var' : 'prop', name) + prop.slice(name.length) + span('punc', ':');
      out += cssValue(code.slice(i + colon + 1, stop));
      i = stop;
    }
    return out;
  }

  function depthAfter(code) {
    let d = 0;
    code.replace(/\/\*[\s\S]*?(\*\/|$)|"[^"\n]*"?|'[^'\n]*'?|[{}]/g, (t) => {
      if (t === '{') d++;
      else if (t === '}') d = Math.max(0, d - 1);
      return t;
    });
    return d;
  }

  /* ---------------- HTML ---------------- */

  function htmlTag(tag) {
    // tag = "<name attr=value ...>" (the ">" may still be missing while typing)
    const m = tag.match(/^(<\/?)([a-zA-Z][\w-]*)([\s\S]*?)(\/?>)?$/);
    if (!m) return esc(tag);
    const k = tagColor(m[2]);
    let out = kspan('tp', k, m[1]) + kspan('tag', k, m[2]);
    const re = /([^\s=\/>"']+)(\s*=\s*)?("[^"]*"?|'[^']*'?|[^\s>"']+)?|(\s+)|([^])/g;
    let a;
    while ((a = re.exec(m[3]))) {
      if (a[1]) {
        out += span('attr', a[1]);
        if (a[2]) {
          const k = a[2].indexOf('=');
          out += a[2].slice(0, k) + span('punc', '=') + a[2].slice(k + 1);
          if (a[3]) {
            const q = /^["']/.test(a[3]) ? a[3][0] : '';
            if (a[1].toLowerCase() === 'style' && q) {
              const inner = a[3].slice(1, a[3].endsWith(q) && a[3].length > 1 ? -1 : undefined);
              out += span('str', q) + css(inner, 1) + (a[3].length > 1 && a[3].endsWith(q) ? span('str', q) : '');
            } else {
              out += span('str', a[3]);
            }
          }
        }
      }
      else out += esc(a[4] || a[5]);
    }
    return out + kspan('tp', k, m[4] || '');
  }

  function html(code) {
    let out = '', i = 0;
    const n = code.length;
    while (i < n) {
      if (code.startsWith('<!--', i)) {
        let e = code.indexOf('-->', i + 4);
        e = e < 0 ? n : e + 3;
        out += span('cmt', code.slice(i, e));
        i = e;
        continue;
      }
      if (code[i] === '<' && /[!a-zA-Z\/]/.test(code[i + 1] || '')) {
        const e0 = code.indexOf('>', i);
        const nextLt = code.indexOf('<', i + 1);
        // an unfinished tag ends where the next one starts
        const e = e0 < 0 || (nextLt >= 0 && nextLt < e0) ? (nextLt < 0 ? n : nextLt) : e0 + 1;
        const tag = code.slice(i, e);
        if (tag[1] === '!') out += span('cmt', tag);
        else out += htmlTag(tag);
        i = e;
        // <style> … </style>: the inside is CSS
        const st = tag.match(/^<style\b[^>]*>$/i);
        if (st) {
          let close = code.toLowerCase().indexOf('</style', i);
          if (close < 0) close = n;
          out += css(code.slice(i, close), 0);
          i = close;
        }
        continue;
      }
      if (code[i] === '&') {
        const m = code.slice(i).match(/^&(#?\w+);?/);
        if (m) { out += span('ent', m[0]); i += m[0].length; continue; }
      }
      const next = code.slice(i + 1).search(/[<&]/);
      const e = next < 0 ? n : i + 1 + next;
      out += span('text', code.slice(i, e));
      i = e;
    }
    return out;
  }

  window.Highlight = { html, css, depthAfter };
})();
