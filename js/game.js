/* Боз Үй Код — оюндун негизги логикасы */
(function () {
  'use strict';

  const LEVELS = window.LEVELS;
  const SECTIONS = window.SECTIONS;
  const KEY = 'boz-uy-kod-v1';
  const $ = (id) => document.getElementById(id);

  /* ---------------- progress ---------------- */
  let state;
  try { state = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { state = {}; }
  state.done = state.done || {};
  if (!state.ans || !state.ans.ky) state.ans = { ky: state.ans || {}, ru: {} };
  state.cur = Math.min(Math.max(state.cur | 0, 0), LEVELS.length - 1);
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} };

  /* ---------------- languages (кыргызча / русский) ---------------- */
  const LANG_KEY = 'boz-uy-kod-lang';
  let lang = (location.hash.slice(1) === 'ru' || location.hash.slice(1) === 'ky') ? location.hash.slice(1)
    : (localStorage.getItem(LANG_KEY) || 'ky');
  if (lang !== 'ru') lang = 'ky';

  const T = {
    ky: {
      docTitle: 'Боз Үй Код — HTML жана CSS үйрөнүүчү оюн',
      sub: 'HTML жана CSS үйрөнүүчү оюн', progress: 'Өтүлгөн деңгээлдер',
      level: 'Деңгээл', levelN: (n) => n + '-деңгээл', levels: 'Деңгээлдер',
      prevL: 'Мурунку деңгээл', nextL: 'Кийинки деңгээл', hint: 'Жоопту көрсөт', reset: 'Тазалоо', next: 'Кийинки деңгээл',
      insert: 'Басып, кодго кой', kbd: 'кийинки деңгээл',
      target: 'Максат', yours: 'Сенин натыйжаң', win: 'Азамат!', secDone: 'Бөлүм бүттү! Азамат!', soundOn: 'Үндү өчүрүү', soundOff: 'Үндү күйгүзүү',
      musicOn: 'Комуз обонун өчүрүү', musicOff: 'Комуз обонун коюу',
      editor: 'Кодуңду ушул жерге жаз',
      ok: 'Туура! Боз үйлөр ордунда.', last: 'Куттуктайбыз! Сен бардык 150 деңгээлди бүтүрдүң!',
      idle: 'Код жазып баштасаң, натыйжа ошол замат көрүнөт. Сары коддорду басса, алар редакторго коюлат.',
      locked: 'Адегенде кодду туура жаз',
      before: 'Бул деңгээлди мурда өткөнсүң', resetAll: 'Бардык прогрессти өчүрүү',
      askHint: 'Жоопту көрсөтөйүнбү? Өзүң аракет кылсаң жакшыраак үйрөнөсүң 🙂',
      askReset: 'Бардык прогресс жана жазган коддоруң өчүрүлөт. Макулсуңбу?',
    },
    ru: {
      docTitle: 'Боз Үй Код — игра для изучения HTML и CSS',
      sub: 'Игра для изучения HTML и CSS', progress: 'Пройдено уровней',
      level: 'Уровень', levelN: (n) => 'уровень ' + n, levels: 'Уровни',
      prevL: 'Предыдущий уровень', nextL: 'Следующий уровень', hint: 'Показать ответ', reset: 'Сбросить', next: 'Следующий уровень',
      insert: 'Нажми, чтобы вставить в код', kbd: 'следующий уровень',
      target: 'Цель', yours: 'Твой результат', win: 'Молодец!', secDone: 'Раздел пройден! Молодец!', soundOn: 'Выключить звук', soundOff: 'Включить звук',
      musicOn: 'Выключить мелодию комуза', musicOff: 'Включить мелодию комуза',
      editor: 'Пиши свой код здесь',
      ok: 'Верно! Всё на своих местах.', last: 'Поздравляем! Ты прошёл все 150 уровней!',
      idle: 'Результат появляется сразу, как только пишешь код. Жёлтый код можно нажать, и он вставится в редактор.',
      locked: 'Сначала напиши верный код',
      before: 'Этот уровень ты уже проходил', resetAll: 'Сбросить весь прогресс',
      askHint: 'Показать ответ? Если попробуешь сам, научишься лучше 🙂',
      askReset: 'Весь прогресс и написанный код будут удалены. Продолжить?',
    },
  };
  const t = (k) => T[lang][k];

  function getLevel(i) {
    const ru = lang === 'ru' && window.LEVELS_RU ? window.LEVELS_RU[i] : null;
    return ru ? Object.assign({}, LEVELS[i], ru) : LEVELS[i];
  }
  function secName(id) {
    if (lang === 'ru' && window.SECTIONS_RU) return window.SECTIONS_RU[id];
    return SECTIONS.find((s) => s.id === id).name;
  }

  /* ---------------- graphics ---------------- */
  const COLORS = {
    red:    { main: '#d62828', dark: '#8f1414' },
    blue:   { main: '#1d5fd8', dark: '#123d8f' },
    yellow: { main: '#f2b705', dark: '#a87a00' },
    green:  { main: '#1f8a4c', dark: '#11552d' },
  };
  const LETTER = { r: 'red', b: 'blue', y: 'yellow', g: 'green' };

  const svgUrl = (svg) => 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")';

  /* Реалдуу боз үй: кийиз менен жабылган кереге, күмбөз чатыр, түндүк,
     чий, оюу-кур жана оюлган жыгач эшик. Түс оюу-курда жана эшикте. */
  function yurtSvg(c) {
    const m = c.main;
    return "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 96'><defs>" +
      "<linearGradient id='w' x1='0' x2='1'><stop offset='0' stop-color='#a99f8e'/><stop offset='.3' stop-color='#ece5d6'/>" +
      "<stop offset='.6' stop-color='#f7f2e8'/><stop offset='1' stop-color='#9d9483'/></linearGradient>" +
      "<linearGradient id='r' x1='0' x2='1'><stop offset='0' stop-color='#b3aa98'/><stop offset='.35' stop-color='#f1ebdf'/>" +
      "<stop offset='.65' stop-color='#e9e2d3'/><stop offset='1' stop-color='#a39a88'/></linearGradient></defs>" +
      "<ellipse cx='60' cy='86' rx='55' ry='7' fill='rgba(0,0,0,.22)'/>" +
      "<path d='M12 50 Q60 62 108 50 L108 78 Q60 94 12 78 Z' fill='url(#w)' stroke='#5e5140' stroke-width='1'/>" +
      "<path d='M12 72 Q60 87 108 72 L108 78 Q60 94 12 78 Z' fill='#c8a46a'/>" +
      "<path d='M20 75v5M28 77v5M36 78.5v5M44 79.5v5M52 80v5M68 80v5M76 79.5v5M84 78.5v5M92 77v5M100 75v5' stroke='#9c7a44' stroke-width='.7'/>" +
      "<path d='M12 53 Q60 65 108 53 L108 59 Q60 71 12 59 Z' fill='" + m + "'/>" +
      "<path d='M12 56 Q60 68 108 56' stroke='#fff6dc' stroke-width='1.2' stroke-dasharray='2.5 2.5' fill='none'/>" +
      "<path d='M12 65.5 Q60 79 108 65.5' stroke='#7d6c55' stroke-width='.8' fill='none'/>" +
      "<path d='M9 51 C18 36 38 20 48 15 Q60 12 72 15 C82 20 102 36 111 51 Q60 63 9 51 Z' fill='url(#r)' stroke='#5e5140' stroke-width='1'/>" +
      "<path d='M50 15.5 Q36 34 26 54 M55 15 Q50 36 46 57.5 M65 15 Q70 36 74 57.5 M70 15.5 Q84 34 94 54' stroke='#7d6c55' stroke-width='.8' fill='none' opacity='.8'/>" +
      "<path d='M9 51 Q60 63 111 51 L109 46.5 Q60 58 11 46.5 Z' fill='" + m + "'/>" +
      "<path d='M11 48.8 Q60 60.5 109 48.8' stroke='#fff6dc' stroke-width='1' stroke-dasharray='1.5 3' fill='none'/>" +
      "<path d='M50 14 Q60 3 70 14 M54 14.5 Q60 6.5 66 14.5 M60 14 V6' stroke='#6b4a2b' stroke-width='1.6' fill='none'/>" +
      "<ellipse cx='60' cy='14.5' rx='12.5' ry='3.2' fill='#6b4a2b'/>" +
      "<ellipse cx='60' cy='14.3' rx='9.5' ry='2' fill='#2e2015'/>" +
      "<rect x='50.5' y='61.5' width='19' height='23.5' fill='#7a4b22' stroke='#3d2511' stroke-width='1'/>" +
      "<rect x='52.5' y='63.5' width='7' height='19.5' fill='" + m + "'/>" +
      "<rect x='60.5' y='63.5' width='7' height='19.5' fill='" + m + "'/>" +
      "<path d='M56 68 l2 3 -2 3 -2 -3Z M64 68 l2 3 -2 3 -2 -3Z M56 76 l2 3 -2 3 -2 -3Z M64 76 l2 3 -2 3 -2 -3Z' fill='#fff1c1'/>" +
      "</svg>";
  }
  // Максаттагы орун: боз үйдүн пунктир менен тартылган силуэти
  function ghostSvg(c) {
    return "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 96'>" +
      "<path d='M9 51 C18 36 38 20 48 15 Q60 12 72 15 C82 20 102 36 111 51 L108 52 L108 78 Q60 94 12 78 L12 52 Z' fill='" +
      c.main + "' fill-opacity='.22' stroke='" + c.dark + "' stroke-width='2.5' stroke-dasharray='6 4' stroke-linejoin='round'/>" +
      "<path d='M9 51 Q60 63 111 51' stroke='" + c.dark + "' stroke-width='1.5' stroke-dasharray='4 3' fill='none'/>" +
      "<ellipse cx='60' cy='14.5' rx='12.5' ry='3.2' fill='none' stroke='" + c.dark + "' stroke-width='2' stroke-dasharray='3 2'/>" +
      "<rect x='50.5' y='61.5' width='19' height='23.5' fill='none' stroke='" + c.dark + "' stroke-width='1.5' stroke-dasharray='3 2'/>" +
      "</svg>";
  }

  let yurtCss = '', ghostCss = '', gridYurtCss = '', gridGhostCss = '';
  for (const name in COLORS) {
    const c = COLORS[name];
    yurtCss += '.yurt.' + name + '{background-image:' + svgUrl(yurtSvg(c)) + '}';
    ghostCss += '.yurt.' + name + '{background-image:' + svgUrl(ghostSvg(c)) + '}';
    gridYurtCss += '.yurt.' + name + '{background-image:' + svgUrl(yurtSvg(c)) + ';background-color:' + c.main + '66;border-color:' + c.dark + '}';
    gridGhostCss += '.yurt.' + name + '{background-color:' + c.main + '2e;border-color:' + c.dark + '}';
  }

  const LAYOUT_BASE =
    'html,body{margin:0;height:100%;overflow:hidden;background:transparent}' +
    '#jailoo{position:relative;width:100%;height:100%;box-sizing:border-box}' +
    '.yurt{position:relative;box-sizing:border-box;background-repeat:no-repeat;background-position:center;background-size:contain}';
  const FLEX_BASE = '.yurt{width:18%;height:18%}';
  const GRID_BASE = '.yurt{min-width:48px;min-height:48px;border:3px solid;border-radius:10px;padding:3px;background-origin:content-box}';

  /* Анимациялар (боз үйлөр). Текшерүү offsetLeft/offsetTop менен жүрөт,
     ошондуктан transform/scale/translate анимациялары натыйжага таасир этпейт. */
  const REDUCED = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ANIM = REDUCED ? '' :
    '.yurt{transform-origin:50% 100%}' +
    // деңгээл ачылганда: боз үй жерден көтөрүлүп тигилет
    '@keyframes pitch{0%{scale:1 0;opacity:0}55%{scale:1 1.12;opacity:1}75%{scale:1 .95}100%{scale:1 1}}' +
    'body.pitch .yurt{animation:pitch .6s cubic-bezier(.3,.7,.4,1) both;animation-delay:calc(var(--i)*70ms)}' +
    // максаттагы орундар акырын пайда болот
    '@keyframes ghostIn{from{opacity:0}to{opacity:1}}' +
    'body.ghost .yurt{animation:ghostIn .5s ease both;animation-delay:calc(var(--i)*50ms + 150ms)}' +
    // жылып баратканда чайкалат
    '@keyframes wobble{25%{rotate:-5deg}60%{rotate:4deg}100%{rotate:0deg}}' +
    '.yurt.moving{animation:wobble .5s ease}' +
    // туура болгондо: секирүү жана түндүктөн түтүн
    '@keyframes hop{0%,100%{transform:none}30%{transform:translateY(-16%)}55%{transform:none}72%{transform:translateY(-5%)}}' +
    'body.win .yurt{animation:hop .75s ease both;animation-delay:calc(var(--i)*60ms)}' +
    '@keyframes smoke{0%{opacity:0;transform:translate(-50%,0) scale(.4)}20%{opacity:.9}100%{opacity:0;transform:translate(-50%,-160%) scale(1.7)}}' +
    '.yurt::before,.yurt::after{content:"";position:absolute;left:50%;top:-4%;width:14%;aspect-ratio:1;border-radius:50%;' +
    'background:rgba(255,255,255,.92);opacity:0;pointer-events:none}' +
    'body.win .yurt::before{animation:smoke 1.5s ease-out .25s}' +
    'body.win .yurt::after{left:57%;animation:smoke 1.5s ease-out .6s}';

  const DOC_BASE =
    'html{background:#FFFDF7}body{margin:0;padding:16px 20px;font-family:"Segoe UI",Roboto,Arial,sans-serif;' +
    'color:#1F2B4D;font-size:16px;line-height:1.45}' +
    'table{border-collapse:collapse}td,th{border:1px solid #b9a27f;padding:4px 10px}th{background:#f1e2c4}' +
    'caption{font-weight:bold;padding:4px}img{max-width:100%}' +
    'header,nav,main,section,article,aside,footer{display:block;border:2px dashed #d8c4a0;border-radius:8px;padding:4px 10px;margin:6px 0}' +
    '.kyzyl{color:#d62828;font-weight:bold}.kalpak{background:#fff;border:2px solid #333;padding:6px 10px;display:inline-block;border-radius:6px}';

  const CSS_BASE =
    'html{background:#FFFDF7}body{margin:0;padding:16px 20px;font-family:"Segoe UI",Roboto,Arial,sans-serif;' +
    'color:#1F2B4D;font-size:16px;line-height:1.45}';

  /* ---------------- DOM refs ---------------- */
  const els = {
    title: $('levelTitle'), desc: $('desc'), tag: $('sectionTag'),
    pre: $('preCode'), post: $('postCode'), answer: $('answer'), gutter: $('gutter'), editor: $('editor'),
    next: $('nextBtn'), prev: $('prevBtn'), hint: $('hintBtn'), reset: $('resetBtn'), status: $('status'),
    stage: $('stage'), target: $('targetFrame'), player: $('playerFrame'), badge: $('winBadge'),
    levelBtn: $('levelBtn'), menu: $('menu'), menuBody: $('menuBody'),
    ring: $('progressRing'), pText: $('progressText'), navNext: $('navNext'),
    secCount: $('secCount'), secBar: $('secBar'), levelNum: $('levelNum'),
  };

  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const fmt = (d) => d.replace(/\[\[([\s\S]+?)\]\]/g, (_, c) => '<code>' + esc(c) + '</code>');

  /* ---------------- building documents ---------------- */
  function itemsHtml(lv) {
    return '<div id="jailoo">' + lv.items.split('').map((ch, i) => '<div class="yurt ' + LETTER[ch] + '" style="--i:' + i + '"></div>').join('') + '</div>';
  }

  function buildDoc(lv, role) {
    const isTarget = role === 'target';
    const userCss = isTarget ? lv.pre + lv.sol + lv.post : '';
    if (lv.mode === 'flex' || lv.mode === 'grid') {
      let look;
      if (lv.mode === 'flex') look = FLEX_BASE + (isTarget ? ghostCss : yurtCss);
      else look = GRID_BASE + (isTarget ? gridGhostCss + '.yurt{border-style:dashed}' : gridYurtCss);
      return '<!DOCTYPE html><html><head><meta charset="utf-8"><style>' + LAYOUT_BASE + look + ANIM + (lv.hidden || '') +
        '</style><style id="user">' + userCss + '</style></head><body>' + itemsHtml(lv) + '</body></html>';
    }
    if (lv.mode === 'css') {
      return '<!DOCTYPE html><html><head><meta charset="utf-8"><style>' + CSS_BASE + (lv.hidden || '') +
        '</style><style id="user">' + userCss + '</style></head><body>' + lv.html + '</body></html>';
    }
    // html
    const body = isTarget ? lv.pre + lv.sol + lv.post : '';
    return '<!DOCTYPE html><html><head><meta charset="utf-8"><style>' + DOC_BASE + (lv.hidden || '') +
      '</style></head><body>' + body + '</body></html>';
  }

  function loadFrame(frame, html) {
    return new Promise((resolve) => {
      frame.onload = () => {
        const doc = frame.contentDocument;
        // links inside the preview must not navigate away
        doc.addEventListener('click', (e) => {
          if (e.target.closest && e.target.closest('a,button,form')) e.preventDefault();
        }, true);
        doc.addEventListener('submit', (e) => e.preventDefault(), true);
        resolve();
      };
      frame.srcdoc = html;
    });
  }

  /* ---------------- signatures for checking ---------------- */
  function layoutSig(doc) {
    // offset* values ignore transforms, so animations never disturb the check
    return Array.from(doc.querySelectorAll('.yurt')).map((el) =>
      [el.offsetLeft, el.offsetTop, el.offsetWidth, el.offsetHeight]);
  }

  const PROPS = ['color', 'background-color', 'background-image', 'font-size', 'font-weight', 'font-style', 'font-family',
    'text-align', 'text-decoration-line', 'text-transform', 'letter-spacing', 'line-height', 'text-shadow',
    'border-top-width', 'border-top-style', 'border-top-color', 'border-right-width', 'border-bottom-width', 'border-left-width',
    'border-top-left-radius', 'border-bottom-right-radius', 'padding-top', 'padding-right', 'padding-bottom', 'padding-left',
    'margin-top', 'margin-right', 'margin-bottom', 'margin-left', 'display', 'opacity', 'box-shadow', 'position',
    'overflow-x', 'overflow-y', 'transform', 'visibility', 'list-style-type'];

  function cssSig(doc) {
    const win = doc.defaultView;
    return Array.from(doc.body.querySelectorAll('*')).map((el) => {
      const cs = win.getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return [el.tagName, r.left, r.top, r.width, r.height].concat(PROPS.map((p) => cs.getPropertyValue(p)));
    });
  }

  const normText = (s) => s.replace(/\s+/g, ' ').trim().toLowerCase();
  function htmlSig(node) {
    const out = [];
    node.childNodes.forEach((ch) => {
      if (ch.nodeType === 3) {
        const t = normText(ch.nodeValue);
        if (t) out.push('#' + t);
      } else if (ch.nodeType === 8) {
        out.push('!' + normText(ch.nodeValue));
      } else if (ch.nodeType === 1) {
        const attrs = Array.from(ch.attributes).map((a) => a.name + '=' + a.value.trim()).sort();
        out.push({ t: ch.tagName, a: attrs, c: htmlSig(ch) });
      }
    });
    return out;
  }

  function same(a, b) {
    if (typeof a === 'number' && typeof b === 'number') return Math.abs(a - b) < 1.5;
    if (Array.isArray(a) || Array.isArray(b)) {
      if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
      for (let i = 0; i < a.length; i++) if (!same(a[i], b[i])) return false;
      return true;
    }
    if (a && b && typeof a === 'object' && typeof b === 'object') {
      return a.t === b.t && same(a.a, b.a) && same(a.c, b.c);
    }
    return a === b;
  }

  function signature(lv, doc) {
    if (lv.mode === 'html') return htmlSig(doc.body);
    if (lv.mode === 'css') return cssSig(doc);
    return layoutSig(doc);
  }

  /* ---------------- applying the player's code ---------------- */
  let level = null;
  let targetSig = null;
  let loadToken = 0;

  function applyCode(code, animate) {
    const doc = els.player.contentDocument;
    if (!doc || !doc.body) return false;
    const full = level.pre + code + level.post;
    let old = null;
    const yurts = () => Array.from(doc.querySelectorAll('.yurt'));
    if (animate && (level.mode === 'flex' || level.mode === 'grid')) {
      old = yurts().map((el) => el.getBoundingClientRect());
    }
    yurts().forEach((el) => { el.style.transition = 'none'; el.style.translate = ''; });
    if (level.mode === 'html') doc.body.innerHTML = full;
    else doc.getElementById('user').textContent = full;

    let ok = false;
    try { ok = same(signature(level, doc), targetSig); } catch (e) { ok = false; }

    // FLIP: slide every yurt from its old place to the new one, with a little wobble
    let moved = false;
    if (old) {
      yurts().forEach((el, i) => {
        const n = el.getBoundingClientRect();
        const o = old[i];
        if (!o) return;
        const dx = o.left - n.left, dy = o.top - n.top;
        if (Math.abs(dx) < 1 && Math.abs(dy) < 1 && Math.abs(o.width - n.width) < 1 && Math.abs(o.height - n.height) < 1) return;
        moved = true;
        if (REDUCED) return;
        el.style.translate = dx + 'px ' + dy + 'px';
        el.getBoundingClientRect();
        el.style.transition = 'translate .5s cubic-bezier(.3,1.3,.5,1)';
        el.style.translate = '0px 0px';
        el.classList.remove('moving');
        void el.offsetWidth;
        el.classList.add('moving');
        setTimeout(() => el.classList.remove('moving'), 520);
      });
    }
    if (moved && !ok) sfx('move');
    if (!ok) doc.body.classList.remove('win');
    return ok;
  }

  const sfx = (name) => { if (window.Sound) window.Sound.play(name); };

  // one celebration per success: hop + smoke from the tunduks
  let winTimer = null;
  function celebrateYurts() {
    const doc = els.player.contentDocument;
    if (!doc || !doc.body || REDUCED) return;
    doc.body.classList.remove('pitch', 'win');
    void doc.body.offsetWidth;
    doc.body.classList.add('win');
    clearTimeout(winTimer);
    winTimer = setTimeout(() => { if (doc.body) doc.body.classList.remove('win'); }, 2400);
  }

  // felt confetti in shyrdak colours, when a whole section is finished
  function confetti() {
    if (REDUCED) return;
    const colors = ['#B8312F', '#F2B33D', '#EFE6D2', '#8DBF5A', '#9FD3E8', '#1F2B4D'];
    const layer = document.createElement('div');
    layer.className = 'confetti';
    document.body.appendChild(layer);
    const W = innerWidth, H = innerHeight;
    for (let k = 0; k < 70; k++) {
      const p = document.createElement('i');
      const size = 8 + Math.random() * 9;
      p.style.cssText = 'left:' + (Math.random() * W) + 'px;width:' + size + 'px;height:' + size + 'px;background:' +
        colors[k % colors.length];
      layer.appendChild(p);
      const drift = (Math.random() - .5) * 240, spin = (Math.random() - .5) * 900;
      p.animate([
        { transform: 'translate(0,-30px) rotate(45deg)', opacity: 1 },
        { transform: 'translate(' + drift + 'px,' + (H + 40) + 'px) rotate(' + (45 + spin) + 'deg)', opacity: .9 },
      ], { duration: 1800 + Math.random() * 1600, delay: Math.random() * 500, easing: 'cubic-bezier(.25,.6,.5,1)', fill: 'both' });
    }
    setTimeout(() => layer.remove(), 4200);
  }

  function sectionDone(i) {
    const sec = LEVELS[i].sec;
    return LEVELS.every((lv, k) => lv.sec !== sec || state.done[k]);
  }

  function replay(el, cls) {
    if (REDUCED) return;
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
  }

  /* ---------------- UI ---------------- */
  const NARROW = window.matchMedia('(max-width: 960px)');
  function updateGutter() {
    const n = (level.pre ? level.pre.split('\n').length - 1 : 0) +
      els.answer.value.split('\n').length +
      (level.post ? level.post.split('\n').length : 0);
    // on a phone, empty numbered lines only push the buttons further down
    const total = Math.max(n, NARROW.matches ? 3 : 10);
    let s = '';
    for (let i = 1; i <= total; i++) s += i + '\n';
    els.gutter.textContent = s;
  }
  NARROW.addEventListener('change', () => { if (level) { updateGutter(); sizeAnswer(); } });

  function sizeAnswer() {
    const lines = els.answer.value.split('\n').length;
    const a = els.answer;
    a.rows = Math.max(lines, level.rows || 2);
    // a long line brings a horizontal scrollbar: give it its own row so it hides no code
    if (a.scrollWidth > a.clientWidth) a.rows += 1;
    paintAnswer();
  }

  /* syntax colours: the coloured copy sits under the transparent textarea, letter for letter */
  const answerHl = $('answerHl');
  function paint(code, depth) {
    if (!window.Highlight) return null;
    return level.mode === 'html' ? Highlight.html(code) : Highlight.css(code, depth);
  }
  function paintFixed() {
    if (!window.Highlight) return;
    const pre = level.pre.replace(/\n$/, '');
    const h1 = paint(pre, 0), h2 = paint(level.post, Highlight.depthAfter(level.pre + els.answer.value));
    if (h1 != null) els.pre.innerHTML = h1;
    if (h2 != null) els.post.innerHTML = h2;
  }
  function paintAnswer() {
    if (!window.Highlight) { els.answer.classList.add('plain'); return; }
    const v = els.answer.value;
    const h = paint(v, level.mode === 'html' ? 0 : Highlight.depthAfter(level.pre));
    // a trailing newline needs something after it, or the last empty line collapses
    answerHl.innerHTML = h == null ? '' : h + (v.endsWith('\n') || v === '' ? ' ' : '');
    answerHl.scrollLeft = els.answer.scrollLeft;
    if (level.post) paintFixed();
  }
  els.answer.addEventListener('scroll', () => { answerHl.scrollLeft = els.answer.scrollLeft; });

  function updateProgress() {
    const n = Object.keys(state.done).length;
    const C = 2 * Math.PI * 18;
    els.ring.style.strokeDasharray = C;
    els.ring.style.strokeDashoffset = C * (1 - n / LEVELS.length);
    els.pText.textContent = n + ' / ' + LEVELS.length;
    els.levelBtn.textContent = t('level') + ' ' + (state.cur + 1) + ' / ' + LEVELS.length;

    // progress inside the current section
    const sec = LEVELS[state.cur].sec;
    let total = 0, done = 0;
    LEVELS.forEach((lv, i) => { if (lv.sec === sec) { total++; if (state.done[i]) done++; } });
    els.secCount.textContent = done + ' / ' + total;
    els.secBar.style.width = (done / total * 100) + '%';
  }

  let badgeTimer = null;
  function setSolved(ok, fresh) {
    els.next.disabled = !ok || state.cur >= LEVELS.length - 1;
    els.next.title = ok ? '' : t('locked');
    els.next.classList.toggle('ready', ok && fresh && state.cur < LEVELS.length - 1);
    els.editor.classList.toggle('ok', ok);
    if (ok) {
      const last = state.cur === LEVELS.length - 1;
      els.status.textContent = last ? t('last') : t('ok');
      els.status.className = 'status ok';
      let sectionFinished = false;
      if (!state.done[state.cur]) {
        state.done[state.cur] = 1;
        save();
        updateProgress();
        replay($('progressBox'), 'pop');
        sectionFinished = sectionDone(state.cur);
      }
      if (fresh) {
        celebrateYurts();
        sfx(sectionFinished ? 'section' : 'win');
        els.badge.textContent = sectionFinished ? t('secDone') : t('win');
        if (sectionFinished) confetti();
        els.badge.classList.add('show');
        clearTimeout(badgeTimer);
        badgeTimer = setTimeout(() => els.badge.classList.remove('show'), sectionFinished ? 2600 : 1400);
      }
    } else {
      els.status.textContent = state.done[state.cur] ? t('before') : (state.cur < 3 ? t('idle') : '');
      els.status.className = 'status';
    }
  }

  let wasOk = false;
  function onInput(animate) {
    sizeAnswer();
    updateGutter();
    state.ans[lang][state.cur] = els.answer.value;
    save();
    const ok = applyCode(els.answer.value, animate);
    setSolved(ok, ok && !wasOk);
    wasOk = ok;
  }

  async function loadLevel(i) {
    const token = ++loadToken;
    state.cur = i;
    save();
    level = getLevel(i);

    els.tag.textContent = secName(level.sec);
    els.levelNum.textContent = i + 1;
    els.title.textContent = level.title;
    els.desc.innerHTML = fmt(level.d);
    els.pre.textContent = level.pre.replace(/\n$/, '');
    els.post.textContent = level.post;
    els.answer.value = state.ans[lang][i] != null ? state.ans[lang][i] : (level.start || '');
    paintFixed();
    els.prev.disabled = i === 0;
    els.navNext.disabled = i === LEVELS.length - 1;
    els.stage.className = 'stage ' + (level.mode === 'flex' || level.mode === 'grid' ? 'overlay' : 'split');
    els.badge.classList.remove('show');
    sizeAnswer();
    updateGutter();
    updateProgress();
    els.next.disabled = true;
    els.next.classList.remove('ready');
    replay(document.querySelector('.lesson-head'), 'enter');
    replay(els.desc, 'enter');

    await Promise.all([
      loadFrame(els.target, buildDoc(level, 'target')),
      loadFrame(els.player, buildDoc(level, 'player')),
    ]);
    if (token !== loadToken) return false;
    targetSig = signature(level, els.target.contentDocument);
    const ok = applyCode(els.answer.value, false);
    wasOk = ok;
    setSolved(ok, false);

    // the yurts are pitched one by one, the target places fade in
    if (!REDUCED && (level.mode === 'flex' || level.mode === 'grid')) {
      const pb = els.player.contentDocument.body, tb = els.target.contentDocument.body;
      pb.classList.add('pitch');
      tb.classList.add('ghost');
      const n = level.items.length;
      setTimeout(() => { pb.classList.remove('pitch'); tb.classList.remove('ghost'); }, 700 + n * 70);
    }
    return ok;
  }

  /* ---------------- events ---------------- */
  /* auto-close: typing the ">" of an opening tag adds its closing tag after the cursor */
  const count = (s, re) => (s.match(re) || []).length;
  const BRACKETS = { '{': '}', '(': ')', '[': ']' };
  const OPENER = { '}': '{', ')': '(', ']': '[' };
  const VOID_TAGS = /^(area|base|br|col|embed|hr|img|input|link|meta|source|track|wbr)$/i;
  function autoCloseTag() {
    const a = els.answer, pos = a.selectionStart;
    if (pos !== a.selectionEnd) return;
    const m = a.value.slice(0, pos).match(/<([a-zA-Z][a-zA-Z0-9-]*)(?:\s[^<>]*)?>$/);
    if (!m || m[0].endsWith('/>') || VOID_TAGS.test(m[1])) return;
    // every <name> already has its </name>: nothing to add
    const name = m[1].replace(/-/g, '\\-');
    const opens = count(a.value, new RegExp('<' + name + '(?=[\\s>])', 'gi'));
    const closes = count(a.value, new RegExp('</' + name + '>', 'gi'));
    if (closes >= opens) return;
    insertAt('</' + m[1] + '>', 0);
  }

  // insert text at the cursor and leave the cursor at `caret` chars into it
  function insertAt(text, caret) {
    const a = els.answer, pos = a.selectionStart;
    if (!document.execCommand || !document.execCommand('insertText', false, text)) {
      a.setRangeText(text, pos, a.selectionEnd, 'end');
    }
    a.setSelectionRange(pos + caret, pos + caret);
  }

  // delete `n` chars right after the cursor (undoable)
  function dropAfter(n) {
    const a = els.answer, pos = a.selectionStart;
    a.setSelectionRange(pos, pos + n);
    if (!document.execCommand || !document.execCommand('delete')) a.setRangeText('', pos, pos + n, 'end');
    a.setSelectionRange(pos, pos);
  }

  /* typing a closing tag or "}" that is already there after the cursor: step over it, don't double it */
  function skipDuplicateClose() {
    const a = els.answer, pos = a.selectionStart, v = a.value;
    const before = v.slice(0, pos), after = v.slice(pos);
    const c = before.slice(-1), o = OPENER[c];
    if (o && after.startsWith(c) && v.split(c).length > v.split(o).length) {
      dropAfter(1);
      return true;
    }
    const m = before.match(/<\/([a-zA-Z][a-zA-Z0-9-]*)>$/);
    if (m && after.toLowerCase().startsWith(m[0].toLowerCase())) {
      const name = m[1].replace(/-/g, '\\-');
      const opens = count(v, new RegExp('<' + name + '(?=[\\s>])', 'gi'));
      const closes = count(v, new RegExp('</' + name + '>', 'gi'));
      if (closes > opens) { dropAfter(m[0].length); return true; }
    }
    return false;
  }

  /* "{", "(" or "[" adds its closing bracket after the cursor when they would otherwise be unbalanced */
  function autoCloseBracket(o) {
    const a = els.answer, v = a.value;
    if (a.selectionStart !== a.selectionEnd) return;
    if (v.split(o).length > v.split(BRACKETS[o]).length) insertAt(BRACKETS[o], 0);
  }

  /* quotes: " or ' gets its pair; typing the closing one steps over the pair instead of doubling it.
     A quote right after a letter is an apostrophe (YouTube'дан), so it is left alone. */
  function autoCloseQuote(q) {
    const a = els.answer, pos = a.selectionStart, v = a.value;
    if (pos !== a.selectionEnd) return;
    const odd = count(v, new RegExp(q, 'g')) % 2 === 1;
    if (v[pos] === q && odd) { dropAfter(1); return; }
    const prev = v[pos - 2] || '', next = v[pos] || '';
    if (odd && !/[\p{L}\p{N}]/u.test(prev) && /^[\s>}\)\];,\/]?$/.test(next)) insertAt(q, 0);
  }

  // Backspace inside an empty pair ("", '', {}, (), []) removes both halves
  const PAIRS = { '"': '"', "'": "'", ...BRACKETS };

  let inputTimer = null, closing = false;
  els.answer.addEventListener('input', (e) => {
    if (!closing && /^insert(Text|CompositionText)$/.test(e.inputType) && e.data) {
      closing = true;
      const last = e.data.slice(-1);
      if (last === '"' || last === "'") autoCloseQuote(last);
      else if (last === '>') { if (!skipDuplicateClose()) autoCloseTag(); }
      else if (OPENER[last]) skipDuplicateClose();
      else if (BRACKETS[last]) autoCloseBracket(last);
      closing = false;
    }
    sizeAnswer();
    updateGutter();
    clearTimeout(inputTimer);
    inputTimer = setTimeout(() => onInput(true), 120);
  });
  els.answer.addEventListener('keydown', (e) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const a = els.answer, s = a.selectionStart;
      a.setRangeText('  ', s, a.selectionEnd, 'end');
      a.dispatchEvent(new Event('input'));
    } else if (e.key === 'Backspace' && !e.ctrlKey && !e.altKey && !e.metaKey) {
      const a = els.answer, pos = a.selectionStart, v = a.value;
      if (pos === a.selectionEnd && pos > 0 && PAIRS[v[pos - 1]] && PAIRS[v[pos - 1]] === v[pos]) {
        e.preventDefault();
        a.setSelectionRange(pos - 1, pos + 1);
        if (!document.execCommand || !document.execCommand('delete')) a.setRangeText('', pos - 1, pos + 1, 'end');
      }
    } else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      if (!els.next.disabled) els.next.click();
    } else if (e.key === 'Enter' && !e.shiftKey && !e.altKey) {
      // Enter between "{" and "}": open an indented empty line inside the block
      const a = els.answer, pos = a.selectionStart, v = a.value;
      if (pos !== a.selectionEnd || v[pos - 1] !== '{' || v[pos] !== '}') return;
      e.preventDefault();
      const indent = v.slice(v.lastIndexOf('\n', pos - 1) + 1).match(/^[ \t]*/)[0];
      const inner = '\n' + indent + '  ';
      insertAt(inner + '\n' + indent, inner.length);
    }
  });

  els.next.addEventListener('click', () => {
    if (state.cur < LEVELS.length - 1) { sfx('level'); loadLevel(state.cur + 1).then(() => els.answer.focus()); }
  });
  els.prev.addEventListener('click', () => { if (state.cur > 0) { sfx('level'); loadLevel(state.cur - 1); } });
  els.navNext.addEventListener('click', () => { if (state.cur < LEVELS.length - 1) { sfx('level'); loadLevel(state.cur + 1); } });

  // sound on / off
  const soundBtn = $('soundBtn');
  function paintSound() {
    const on = !window.Sound || window.Sound.enabled;
    soundBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    soundBtn.title = on ? t('soundOn') : t('soundOff');
    soundBtn.setAttribute('aria-label', soundBtn.title);
  }
  soundBtn.addEventListener('click', () => { if (window.Sound) window.Sound.toggle(); paintSound(); });

  /* ---------------- komuz music ----------------
   * Local tracks play one after another and start over; a single track simply loops.
   * No internet needed. Pausing keeps the place in the track.
   * To add a track, put the file in sound/ and add its path here.
   */
  const PLAYLIST = ['sound/music.m4a'];
  const musicBtn = $('musicBtn');
  const music = new Audio();
  music.preload = 'none';
  music.volume = 0.4;
  music.loop = PLAYLIST.length === 1;
  let musicOn = false, track = 0;

  function paintMusic() {
    musicBtn.setAttribute('aria-pressed', musicOn ? 'true' : 'false');
    musicBtn.title = (musicOn ? t('musicOn') : t('musicOff')) +
      (PLAYLIST.length > 1 ? ' (' + (track + 1) + ' / ' + PLAYLIST.length + ')' : '');
    musicBtn.setAttribute('aria-label', musicBtn.title);
  }

  function loadTrack(i) {
    track = (i + PLAYLIST.length) % PLAYLIST.length;
    music.src = PLAYLIST[track];
    paintMusic();
  }

  let failed = 0;
  music.addEventListener('playing', () => { failed = 0; });
  music.addEventListener('ended', () => {
    loadTrack(track + 1);
    if (musicOn) music.play().catch(() => {});
  });
  // a broken or missing file: try the next one; stop if none of them work
  music.addEventListener('error', () => {
    if (!musicOn) return;
    if (++failed >= PLAYLIST.length) { failed = 0; stopMusic(); return; }
    loadTrack(track + 1);
    music.play().catch(() => {});
  });

  function startMusic() {
    musicOn = true;
    if (!music.src) loadTrack(0);
    paintMusic();
    music.play().catch(() => { musicOn = false; paintMusic(); });
  }

  function stopMusic() {
    musicOn = false;
    music.pause();
    paintMusic();
  }

  musicBtn.addEventListener('click', () => (musicOn ? stopMusic() : startMusic()));
  $('brandLink').addEventListener('click', (e) => e.preventDefault());
  els.reset.addEventListener('click', () => {
    els.answer.value = level.start || '';
    onInput(true);
    els.answer.focus();
  });
  /* ---------------- clickable code chips in the description ----------------
   * Басылган код редакторго коюлат.
   * Маанилердин тизмесиндеги маани (мис. flex-end) басылса, ага тиешелүү касиет
   * табылып, толук сап коюлат: "justify-content: flex-end;". Эгер ал касиет
   * редактордо мурунтан бар болсо, ошол сап алмаштырылат.
   */
  function findProperty(codeEl) {
    const list = codeEl.closest('ul.vals');
    if (!list || level.mode === 'html' || !window.CSS || !CSS.supports) return null;
    const value = codeEl.textContent.trim();
    const codes = Array.from(els.desc.querySelectorAll('code'));
    const idx = codes.indexOf(list.querySelector('code'));
    for (let k = idx - 1; k >= 0; k--) {
      const p = codes[k].textContent.trim();
      if (/^[a-z-]+$/.test(p) && CSS.supports(p, value)) return p;
    }
    return null;
  }

  function insertSnippet(codeEl) {
    const a = els.answer;
    const text = codeEl.textContent;
    const prop = findProperty(codeEl);
    if (!prop) {
      a.focus();
      a.setRangeText(text, a.selectionStart, a.selectionEnd, 'end');
    } else {
      const decl = prop + ': ' + text.trim() + ';';
      const lines = a.value.split('\n');
      const re = new RegExp('^(\\s*)' + prop.replace(/-/g, '\\-') + '\\s*:');
      let at = lines.findIndex((l) => re.test(l));
      const baseIndent = (level.start || '').match(/^\s*/)[0];
      if (at >= 0) {
        lines[at] = lines[at].match(/^\s*/)[0] + decl;
      } else {
        // the line where the cursor is
        at = a.value.slice(0, a.selectionStart).split('\n').length - 1;
        if (lines[at].trim() === '') lines[at] = (lines[at] || baseIndent) + decl;
        else lines.splice(++at, 0, lines[at - 1].match(/^\s*/)[0] + decl);
      }
      a.value = lines.join('\n');
      const end = lines.slice(0, at + 1).join('\n').length;
      a.focus();
      a.setSelectionRange(end, end);
    }
    replay(a, 'flash');
    sfx('click');
    a.dispatchEvent(new Event('input'));
  }

  els.desc.addEventListener('click', (e) => {
    const c = e.target.closest('code');
    if (c && els.desc.contains(c)) insertSnippet(c);
  });
  els.desc.addEventListener('mouseover', (e) => {
    const c = e.target.closest('code');
    if (c && !c.title) c.title = t('insert');
  });

  els.hint.addEventListener('click', () => {
    if (!confirm(t('askHint'))) return;
    els.answer.value = level.sol;
    onInput(true);
  });

  /* ---------------- level menu ---------------- */
  function renderMenu() {
    els.menuBody.innerHTML = '';
    SECTIONS.forEach((sec) => {
      const wrap = document.createElement('div');
      wrap.className = 'menu-sec';
      const head = document.createElement('div');
      head.className = 'menu-sec-head';
      const h = document.createElement('h3');
      h.textContent = secName(sec.id);
      const cnt = document.createElement('span');
      head.append(h, cnt);
      const grid = document.createElement('div');
      grid.className = 'menu-grid';
      let total = 0, done = 0;
      LEVELS.forEach((lv, i) => {
        if (lv.sec !== sec.id) return;
        total++;
        if (state.done[i]) done++;
        const b = document.createElement('button');
        b.textContent = i + 1;
        b.title = getLevel(i).title;
        if (state.done[i]) b.classList.add('done');
        if (i === state.cur) b.classList.add('cur');
        b.addEventListener('click', () => { els.menu.hidden = true; sfx('level'); loadLevel(i); });
        grid.appendChild(b);
      });
      cnt.textContent = done + ' / ' + total;
      wrap.append(head, grid);
      els.menuBody.appendChild(wrap);
    });
  }
  els.levelBtn.addEventListener('click', () => {
    renderMenu();
    els.menu.hidden = false;
    sfx('open');
    const cur = els.menuBody.querySelector('.cur');
    if (cur) cur.focus();
  });
  $('menuClose').addEventListener('click', () => { els.menu.hidden = true; });
  els.menu.addEventListener('click', (e) => { if (e.target === els.menu) els.menu.hidden = true; });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') els.menu.hidden = true; });
  $('resetAll').addEventListener('click', () => {
    if (!confirm(t('askReset'))) return;
    state = { done: {}, ans: { ky: {}, ru: {} }, cur: 0 };
    save();
    els.menu.hidden = true;
    loadLevel(0);
  });

  /* ---------------- language switch ---------------- */
  function applyLang() {
    document.documentElement.lang = lang;
    document.title = t('docTitle');
    document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
    els.answer.setAttribute('aria-label', t('editor'));
    $('progressBox').title = t('progress');
    paintSound();
    paintMusic();
    els.prev.setAttribute('aria-label', t('prevL'));
    els.prev.title = t('prevL');
    els.navNext.setAttribute('aria-label', t('nextL'));
    els.navNext.title = t('nextL');
    document.querySelectorAll('.lang-switch button').forEach((b) => b.classList.toggle('on', b.dataset.lang === lang));
  }
  function setLang(l) {
    if (l === lang) return;
    lang = l;
    localStorage.setItem(LANG_KEY, lang);
    history.replaceState(null, '', '#' + lang);
    applyLang();
    loadLevel(state.cur);
  }
  document.querySelectorAll('.lang-switch button').forEach((b) => b.addEventListener('click', () => setLang(b.dataset.lang)));
  window.addEventListener('hashchange', () => {
    const h = location.hash.slice(1);
    if (h === 'ru' || h === 'ky') setLang(h);
  });

  /* test hook: window.__bozuy.check(i, code) → true/false; __bozuy.setLang('ru') */
  window.__bozuy = {
    count: LEVELS.length,
    setLang,
    level: getLevel,
    async check(i, code) {
      await loadLevel(i);
      return applyCode(code, false);
    },
  };

  applyLang();
  loadLevel(state.cur);
})();
