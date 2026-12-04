/* Боз Үй Код — үн эффекттери.
 * Үн файлдары жок: баары Web Audio API менен ошол замат синтезделет,
 * ошондуктан интернетсиз да иштейт.
 *   win     – комуздун үч кылын чертүү (туура жооп)
 *   section – кыска комуз обону (бөлүм бүттү)
 *   move    – кийиздин жумшак дүңкүлдөшү (боз үй жылды)
 *   click   – жыгачтын тыкылдашы (код коюлду)
 *   level   – жумшак бир кыл (деңгээл алмашты)
 *   open    – жеңил шуудур (меню ачылды)
 */
(function () {
  'use strict';

  const KEY = 'boz-uy-kod-sound';
  let enabled = localStorage.getItem(KEY) !== 'off';
  let ctx = null, master = null;
  const cache = {};

  function audio() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.55;
      // a touch of warmth: gentle low-pass on everything
      const tone = ctx.createBiquadFilter();
      tone.type = 'lowpass';
      tone.frequency.value = 6500;
      master.connect(tone).connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  /* Karplus–Strong: a plucked string, close to a komuz */
  function stringBuffer(freq, dur, bright) {
    const key = freq.toFixed(1) + ':' + dur + ':' + bright;
    if (cache[key]) return cache[key];
    const sr = ctx.sampleRate;
    const len = Math.floor(sr * dur);
    const buf = ctx.createBuffer(1, len, sr);
    const out = buf.getChannelData(0);
    const N = Math.max(2, Math.round(sr / freq));
    const line = new Float32Array(N);
    for (let i = 0; i < N; i++) line[i] = Math.random() * 2 - 1;
    const decay = 0.996, mix = bright;
    let idx = 0, prev = 0;
    for (let i = 0; i < len; i++) {
      const cur = line[idx];
      const next = line[(idx + 1) % N];
      // averaging filter; "bright" keeps more of the raw string
      const v = decay * (mix * cur + (1 - mix) * 0.5 * (cur + next));
      out[i] = cur;
      line[idx] = v;
      prev = cur;
      idx = (idx + 1) % N;
    }
    // soft fade at the end so nothing clicks
    const fade = Math.min(len, Math.floor(sr * 0.05));
    for (let i = 0; i < fade; i++) out[len - 1 - i] *= i / fade;
    cache[key] = buf;
    return buf;
  }

  function pluck(freq, when, vol, dur) {
    const src = ctx.createBufferSource();
    src.buffer = stringBuffer(freq, dur || 1.4, 0.15);
    const g = ctx.createGain();
    g.gain.value = vol;
    // a small wooden body resonance
    const body = ctx.createBiquadFilter();
    body.type = 'peaking';
    body.frequency.value = 280;
    body.Q.value = 1.2;
    body.gain.value = 5;
    src.connect(body).connect(g).connect(master);
    src.start(when);
  }

  function noiseBurst(when, dur, filterType, freq, vol, q) {
    const sr = ctx.sampleRate;
    const len = Math.floor(sr * dur);
    const buf = ctx.createBuffer(1, len, sr);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = filterType;
    f.frequency.value = freq;
    f.Q.value = q || 1;
    const g = ctx.createGain();
    g.gain.value = vol;
    src.connect(f).connect(g).connect(master);
    src.start(when);
  }

  function thump(when, vol) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(150, when);
    o.frequency.exponentialRampToValueAtTime(55, when + 0.18);
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(vol, when + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, when + 0.25);
    o.connect(g).connect(master);
    o.start(when);
    o.stop(when + 0.3);
  }

  // komuz strings are often tuned in fourths/fifths: A3 – D4 – A4
  const A3 = 220, D4 = 293.66, E4 = 329.63, Fs4 = 369.99, A4 = 440, D5 = 587.33;

  const SOUNDS = {
    win(t) {
      // a quick strum over three strings, then the top note again
      pluck(D4, t, 0.55);
      pluck(A4, t + 0.05, 0.5);
      pluck(D5, t + 0.10, 0.45);
      pluck(A4, t + 0.26, 0.35, 1.0);
    },
    section(t) {
      // a short melody: D E F# A, then a full strum
      const notes = [D4, E4, Fs4, A4, Fs4, A4];
      notes.forEach((f, i) => pluck(f, t + i * 0.13, 0.5, 1.0));
      const s = t + notes.length * 0.13 + 0.05;
      pluck(D4, s, 0.5, 2);
      pluck(A4, s + 0.04, 0.45, 2);
      pluck(D5, s + 0.08, 0.45, 2);
    },
    move(t) {
      thump(t, 0.35);
      noiseBurst(t, 0.12, 'lowpass', 700, 0.12);
    },
    click(t) {
      noiseBurst(t, 0.035, 'bandpass', 2600, 0.5, 3);
    },
    level(t) {
      pluck(A3, t, 0.3, 1.0);
    },
    open(t) {
      noiseBurst(t, 0.18, 'bandpass', 1800, 0.12, 0.8);
    },
  };

  let lastMove = 0;
  function play(name) {
    if (!enabled) return;
    try {
      if (!audio()) return;
      const t = ctx.currentTime + 0.01;
      if (name === 'move') {           // don't machine-gun while typing fast
        if (t - lastMove < 0.12) return;
        lastMove = t;
      }
      SOUNDS[name] && SOUNDS[name](t);
    } catch (e) { /* sound is optional */ }
  }

  window.Sound = {
    play,
    get enabled() { return enabled; },
    toggle() {
      enabled = !enabled;
      localStorage.setItem(KEY, enabled ? 'on' : 'off');
      if (enabled) play('click');
      return enabled;
    },
  };
})();
