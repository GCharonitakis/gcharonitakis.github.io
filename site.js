/* Music and menu sounds for the PS1/PS2 page. */

/* ---------- sound: an original menu track and menu sounds, all synthesised ---------- */
(() => {
  const Audio = window.AudioContext || window.webkitAudioContext;
  const buttons = [...document.querySelectorAll('.sound')];
  if (!Audio) return;

  /* music:start */
  const hz = midi => 440 * 2 ** ((midi - 69) / 12);
  const STEP = 60 / 156 / 4, BAR = STEP * 16;   // 156 bpm, sixteenth notes

  // Everything goes through one console: dry and reverb inputs, a little treble loss, and a limiter
  function console32(ac, out) {
    const dry = ac.createGain(), wet = ac.createGain(), room = ac.createConvolver(), tone = ac.createBiquadFilter(), limit = ac.createDynamicsCompressor();
    const n = ac.sampleRate * 1.9 | 0, ir = ac.createBuffer(2, n, ac.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c); let soft = 0;
      for (let i = 0; i < n; i++) { soft += ((Math.random() * 2 - 1) - soft) * 0.32; d[i] = soft * (1 - i / n) ** 3.2; }
    }
    room.buffer = ir; tone.type = 'lowpass'; tone.frequency.value = 9500; limit.threshold.value = -14; limit.ratio.value = 5; limit.release.value = 0.18;
    dry.connect(tone); wet.connect(room); room.connect(tone); tone.connect(limit); limit.connect(out);

    // drum hits as short, low-rate, 8-bit samples: that crunch is the sound of the era
    const sample = (seconds, fn, rate = 16000) => {
      const b = ac.createBuffer(1, seconds * rate | 0, rate), d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.round(Math.max(-1, Math.min(1, fn(i / rate))) * 127) / 127;
      return b;
    };
    const noise = () => Math.random() * 2 - 1, sin = v => Math.sin(v * Math.PI * 2);
    let last = 0; const hiss = () => { const v = noise(), h = v - last; last = v; return h * 0.6; };
    const kit = {
      kick: sample(0.26, t => sin(48 * t + 5.2 * (1 - Math.exp(-t * 32))) * Math.exp(-t * 13) + noise() * 0.35 * Math.exp(-t * 260)),
      snare: sample(0.24, t => sin(188 * t) * 0.5 * Math.exp(-t * 26) + noise() * 0.75 * Math.exp(-t * 19)),
      rim: sample(0.07, t => (sin(1720 * t) + sin(820 * t)) * 0.5 * Math.exp(-t * 85)),
      hat: sample(0.06, t => hiss() * Math.exp(-t * 75), 22050),
      open: sample(0.28, t => hiss() * Math.exp(-t * 13), 22050),
      crash: sample(1.6, t => hiss() * Math.exp(-t * 2.6), 22050),
      sweep: sample(1.1, t => noise() * Math.sin(Math.PI * Math.min(1, t / 1.1)) ** 2)
    };
    const at = (node, gain, send) => { node.connect(dry); if (send) { const s = ac.createGain(); s.gain.value = send; node.connect(s); s.connect(wet); } return gain; };
    const panner = (node, pan) => { if (!pan || !ac.createStereoPanner) return node; const p = ac.createStereoPanner(); p.pan.value = pan; node.connect(p); return p; };

    return {
      hit(name, t, gain = 1, { send = 0, rate = 1, pan = 0 } = {}) {
        const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = kit[name]; s.playbackRate.value = rate; g.gain.value = gain;
        s.connect(g); at(panner(g, pan), gain, send); s.start(t);
      },
      // two-operator FM: electric piano, glass bells and metallic clicks
      fm(f, t, length, gain, { ratio = 1, index = 1.2, fade = 0.35, attack = 0.004, send = 0.25, pan = 0, to = f } = {}) {
        const c = ac.createOscillator(), m = ac.createOscillator(), mg = ac.createGain(), g = ac.createGain();
        c.frequency.setValueAtTime(f, t); if (to !== f) c.frequency.exponentialRampToValueAtTime(to, t + length * 0.6);
        m.frequency.value = f * ratio; mg.gain.setValueAtTime(f * index, t); mg.gain.exponentialRampToValueAtTime(f * index * 0.02 + 0.01, t + length * fade);
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + attack); g.gain.setTargetAtTime(0, t + attack, length / 4.5);
        m.connect(mg); mg.connect(c.frequency); c.connect(g); at(panner(g, pan), gain, send);
        c.start(t); m.start(t); c.stop(t + length * 1.3); m.stop(t + length * 1.3);
      },
      pad(notes, t, length, gain, bright) {
        const f = ac.createBiquadFilter(), g = ac.createGain(); f.type = 'lowpass'; f.Q.value = 1.5;
        f.frequency.setValueAtTime(bright * 0.55, t); f.frequency.linearRampToValueAtTime(bright, t + length * 0.6); f.frequency.linearRampToValueAtTime(bright * 0.5, t + length + 0.5);
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.5); g.gain.setValueAtTime(gain, t + length - 0.1); g.gain.linearRampToValueAtTime(0, t + length + 0.6);
        notes.forEach((n, i) => [-6, 6].forEach(cents => { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(n); o.detune.value = cents + i; o.connect(f); o.start(t); o.stop(t + length + 0.7); }));
        f.connect(g); at(g, gain, 0.6);
      },
      bass(n, t, length, gain, from = n) {
        const o = ac.createOscillator(), o2 = ac.createOscillator(), g = ac.createGain(), g2 = ac.createGain(); o2.type = 'triangle'; g2.gain.value = 0.45;
        [[o, 1], [o2, 2]].forEach(([x, k]) => { x.frequency.setValueAtTime(hz(from) * k, t); x.frequency.exponentialRampToValueAtTime(hz(n) * k, t + 0.06); x.start(t); x.stop(t + length + 0.12); });
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.008); g.gain.setTargetAtTime(gain * 0.7, t + 0.05, 0.1); g.gain.setTargetAtTime(0, t + length, 0.03);
        o.connect(g); o2.connect(g2); g2.connect(g); g.connect(dry);
      }
    };
  }

  // [bass note, chord], two bars each
  const VERSE = [[38, [53, 57, 60, 64]], [34, [50, 57, 60, 62]], [41, [52, 55, 57, 60]], [36, [52, 55, 57, 62]]];
  const LIFT = [[43, [53, 57, 58, 62]], [45, [52, 55, 60, 64]], [34, [53, 57, 60, 62]], [33, [52, 55, 62, 64]]];
  // tunes over eight bars: sixteenth-note position, note
  const TUNE_A = [[0, 81], [6, 79], [12, 76], [20, 72], [26, 74], [32, 77], [38, 76], [44, 72], [52, 69], [64, 79], [70, 76], [76, 72], [84, 76], [90, 79], [96, 74], [102, 76], [108, 79], [116, 74]];
  const TUNE_B = [[0, 74], [4, 77], [10, 81], [20, 79], [32, 76], [38, 79], [42, 84], [52, 81], [64, 82], [70, 81], [76, 77], [84, 74], [96, 76], [104, 74], [112, 73], [120, 76]];
  const SONG = [   // eight bars each; after the last part the song returns to the second
    { chords: VERSE, drums: 0, bells: 0.5 },
    { chords: VERSE, drums: 1, bass: 1, keys: 1 },
    { chords: VERSE, drums: 2, bass: 1, keys: 1, tune: TUNE_A },
    { chords: LIFT, drums: 2, bass: 1, keys: 1, tune: TUNE_B, bright: 1 },
    { chords: LIFT, drums: 0, bells: 0.7, keys: 0.6, sub: 1 },
    { chords: VERSE, drums: 1, bass: 1, arp: 1, bells: 0.25 },
    { chords: VERSE, drums: 2, bass: 1, keys: 1, arp: 1, tune: TUNE_A, bright: 1 },
    { chords: LIFT, drums: 2, bass: 1, keys: 1, tune: TUNE_B, bright: 1 }
  ];
  const BREAKS = [   // kick, snare, quiet ghost snares
    [[0, 10], [4, 12], [7, 9]], [[0, 11], [4, 12], [7, 15]], [[0, 2, 10], [4, 12], [9, 15]], [[0, 10], [4, 13], [7, 11]]];
  function playBar(k, bar, t) {
    const part = SONG[bar < 8 ? 0 : 1 + (((bar >> 3) - 1) % (SONG.length - 1))], b = bar % 8, half = b % 2, [root, chord] = part.chords[b >> 1], s = i => t + i * STEP + (i % 2 ? STEP * 0.12 : 0);
    const notes = part.chords === LIFT && b === 7 ? [52, 55, 61, 64] : chord;   // the suspended chord resolves
    const chance = p => Math.random() < p;
    if (!half) k.pad(chord, t, BAR * 2, 0.036, part.bright ? 1700 : 1050);
    if (part.keys) (half ? [3, 10] : [0, 6, 11]).forEach((i, j) => notes.forEach((n, v) => k.fm(hz(n), s(i) + v * 0.006, j ? 0.55 : 1.1, (j ? 0.038 : 0.054) * part.keys, { ratio: v === 3 ? 14 : 1, index: v === 3 ? 0.35 : 1.1, fade: 0.25, send: 0.22, pan: v * 0.16 - 0.24 })));
    if (part.bass) (half ? [[0, 4, 0], [7, 3, 0], [12, 3, 12]] : [[0, 5, 0], [6, 2, 0], [10, 4, b === 4 ? 7 : 0]]).forEach(([i, len, up]) => k.bass(root + up, s(i), len * STEP, 0.17, i ? root + up - 2 : root));
    if (part.sub && !half) k.bass(root, t, BAR * 1.6, 0.13);
    if (part.tune) part.tune.filter(([i]) => i >> 4 === b).forEach(([i, n]) => { k.fm(hz(n), s(i % 16), 1.5, 0.062, { ratio: 3.5, index: 0.9, fade: 0.2, send: 0.55, pan: 0.12 }); k.fm(hz(n), s(i % 16) + STEP * 3, 0.9, 0.014, { ratio: 3.5, index: 0.6, send: 0.7, pan: -0.45 }); });
    if (part.arp) for (let i = 0; i < 16; i++) if (i % 4 !== 3 || chance(0.4)) k.fm(hz(notes[[0, 2, 1, 3][i % 4]] + (i % 8 > 5 ? 24 : 12)), s(i), 0.24, 0.016, { ratio: 2, index: 1.4, send: 0.4, pan: i % 2 ? 0.5 : -0.5 });
    if (part.bells) for (let i = 0; i < 16; i += 2) if (chance(part.bells * 0.6)) k.fm(hz(notes[Math.random() * 4 | 0] + 24), s(i), 1.8, 0.036, { ratio: 3.5, index: 0.8, fade: 0.15, send: 0.8, pan: Math.random() * 1.4 - 0.7 });

    if (b === 0 && bar && part.drums) k.hit('crash', t, 0.13, { send: 0.2 });
    if (part.drums) for (let i = 0; i < 16; i += part.drums > 1 && chance(0.25) ? 1 : 2) k.hit(i === 14 && half ? 'open' : 'hat', s(i), (i % 4 === 2 ? 0.16 : 0.09) * (0.8 + Math.random() * 0.4), { pan: 0.2 });
    if (part.drums === 1) { [0, 10].forEach(i => k.hit('kick', s(i), 0.42)); [4, 12].forEach(i => k.hit('rim', s(i), 0.2, { send: 0.35, pan: -0.15 })); }
    if (part.drums === 2) {
      const [kicks, snares, ghosts] = BREAKS[b === 7 ? 3 : b % 4 === 3 ? 2 : half];
      kicks.forEach(i => k.hit('kick', s(i), 0.5)); snares.forEach(i => k.hit('snare', s(i), 0.34, { send: 0.14 })); ghosts.forEach(i => k.hit('snare', s(i), 0.09, { rate: 1.15 }));
      if (b === 7) [14, 15].forEach(i => k.hit('snare', s(i), 0.2 + (i - 14) * 0.08, { rate: 1.2, send: 0.2 }));
    }
    if (b === 7 && !part.drums) k.hit('sweep', t + BAR - 1.1, 0.1, { send: 0.3 });
  }

  // menu sounds: short FM "samples" tuned to the music, D and A mostly
  const SOUNDS = {
    tick: (k, t) => { k.hit('rim', t, 0.16, { rate: 1.7 }); k.fm(hz(98), t, 0.05, 0.035, { ratio: 1.41, index: 1, send: 0.15 }); },
    move: (k, t) => { k.hit('rim', t, 0.5, { rate: 0.8, send: 0.15 }); k.fm(hz(74), t, 0.12, 0.24, { ratio: 1.41, index: 2.4, fade: 0.2, send: 0.3 }); k.fm(hz(81), t + 0.045, 0.3, 0.18, { ratio: 2, index: 1.2, fade: 0.2, send: 0.5 }); },
    confirm: (k, t) => { k.hit('kick', t, 0.35, { rate: 1.5 }); [74, 81, 86].forEach((n, i) => k.fm(hz(n), t + i * 0.04, 0.55, 0.13, { ratio: 3.5, index: 1.1, fade: 0.18, send: 0.6, pan: i * 0.25 - 0.25 })); },
    open: (k, t) => { k.hit('kick', t, 0.5, { rate: 0.6, send: 0.5 }); k.hit('sweep', t, 0.22, { send: 0.4 }); [50, 57, 62, 69, 76].forEach((n, i) => k.fm(hz(n), t + 0.6 + i * 0.05, 1.6, 0.05, { ratio: 2, index: 1.5, send: 0.7, pan: i * 0.3 - 0.6 })); },
    start: (k, t) => { k.hit('kick', t, 0.45, { rate: 0.5, send: 0.6 }); [62, 69, 76, 81, 88].forEach((n, i) => k.fm(hz(n), t + 0.05 + i * 0.09, 2.2, 0.045, { ratio: 3.5, index: 0.9, fade: 0.15, send: 0.9, pan: i * 0.35 - 0.7 })); },
    cheat: (k, t) => [74, 77, 81, 84, 86, 89, 93].forEach((n, i) => k.fm(hz(n), t + i * 0.06, 0.4, 0.07, { ratio: 2, index: 2, send: 0.5 }))
  };
  /* music:end */

  let ac, out, song, music, menu, bar = 4, next = 0, timer = 0;
  let saved = null; try { saved = localStorage.getItem('sound'); } catch (e) {}
  // off until the visitor asks for it; the choice is remembered
  let on = saved === 'on';

  function build() {
    ac = new Audio(); out = ac.createGain(); out.gain.value = 0; out.connect(ac.destination);
    song = ac.createGain(); song.gain.value = 0.62; song.connect(out);
    music = console32(ac, song); menu = console32(ac, out);
  }
  // keep about a second of music queued up
  function queue() {
    if (!ac || ac.state !== 'running') return;
    if (next < ac.currentTime) next = ac.currentTime + 0.12;
    while (next < ac.currentTime + BAR + 0.4) { playBar(music, bar++, next); next += BAR; }
  }
  function show() {
    buttons.forEach(b => { b.hidden = false; b.setAttribute('aria-pressed', on); if (b.id === 'sound') b.textContent = on ? 'Sound: on' : 'Sound: off'; else b.setAttribute('aria-label', on ? 'Turn sound off' : 'Turn sound on'); });
  }
  let playing = false;
  async function play() {
    if (!ac) build();
    await ac.resume();
    if (!on || playing || ac.state !== 'running') return;
    playing = true; next = 0; out.gain.setTargetAtTime(0.8, ac.currentTime, 0.05);
    SOUNDS.start(menu, ac.currentTime + 0.02); next = ac.currentTime + 0.9;
    queue(); clearInterval(timer); timer = setInterval(queue, 300);
  }
  function stop() {
    playing = false; clearInterval(timer); if (!ac) return;
    out.gain.setTargetAtTime(0, ac.currentTime, 0.06);
    setTimeout(() => { if (!playing) { ac.suspend(); } }, 400);
  }
  window.sfx = name => { if (on && playing) SOUNDS[name](menu, ac.currentTime + 0.005); };
  function set(value, remember) {
    on = value; show(); if (on) play(); else stop();
    if (remember) try { localStorage.setItem('sound', on ? 'on' : 'off'); } catch (e) {}
  }
  // if sound was left on but the music has not been able to start yet, pressing the button starts it instead of switching it off
  buttons.forEach(b => b.addEventListener('click', () => set(!on || !playing, true)));
  show();

  // Browsers hold sound back until the first click, tap or key press, so a returning visitor who left sound on gets it back there
  const FIRST = ['pointerup', 'keydown', 'click'];
  const first = e => {
    if (e.target.closest && e.target.closest('.sound')) return;
    if (on) play().then(() => { if (playing) FIRST.forEach(n => removeEventListener(n, first, true)); });
  };
  FIRST.forEach(n => addEventListener(n, first, true));

  document.addEventListener('visibilitychange', () => { if (!ac || !playing) return; if (document.hidden) ac.suspend(); else ac.resume().then(queue); });
  // a trailer brings its own sound, so the music makes way
  document.addEventListener('click', e => { if (on && e.target.closest('.yt-facade')) set(false, false); }, true);

  // the floating button takes over once the menu's own sound button is out of view
  const main = document.getElementById('sound'), float = document.getElementById('sound-float');
  new IntersectionObserver(([e]) => float.classList.toggle('on', !e.isIntersecting)).observe(main);

  const TARGETS = 'a, button';
  let hovered = null;
  document.addEventListener('pointerover', e => {
    const el = e.pointerType === 'mouse' ? e.target.closest(TARGETS) : null;
    if (el && el !== hovered) sfx('tick');
    hovered = el;
  });
  document.addEventListener('click', e => {
    const el = e.target.closest(TARGETS);
    if (el && !el.closest('.hud-top') && !el.matches('.hud-open, .sound, .yt-facade')) sfx('confirm');
  });
})();

// smooth scrolling only once the page has settled, so links such as /#skills land in the right place
addEventListener('load', () => setTimeout(() => document.documentElement.classList.add('loaded'), 600));
