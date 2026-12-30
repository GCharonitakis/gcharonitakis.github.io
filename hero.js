/* PS2-style project browser. Plain WebGL, no library.
   The era's look comes from: rounded, bevelled shapes, smooth lighting with highlights and rim light,
   filtered textures, simple fake reflections on metal, and coloured mist. */
(() => {
  const hero = document.querySelector('.hero'), canvas = document.getElementById('scene');
  const stage = document.getElementById('stage'), hud = document.getElementById('hud');
  const toggle = document.getElementById('scene-toggle');
  const IDS = ['expansion-beyond', 'mercs-inc', 'destinys-divide', 'dispozone', 'savage'];
  const COUNT = IDS.length, STEP = Math.PI * 2 / COUNT;

  const sfx = name => window.sfx && window.sfx(name);
  // the mist takes on the colour of the chosen game
  const MOODS = [[0.98, 0.7, 0.95], [1.1, 0.84, 0.62], [1.06, 0.66, 0.62], [0.66, 0.98, 0.66], [0.56, 0.95, 0.98]];
  let mood = MOODS[0].slice();
  let target = 0, cur = 0, kick = 0;
  const mod = n => ((n % COUNT) + COUNT) % COUNT;
  function turn(i) {                          // go the short way round
    let d = mod(i - target); if (d > COUNT / 2) d -= COUNT;
    if (d) { target += d; kick = 1; }
    if (!playing) { cur = target; kick = 0; mood = MOODS[mod(target)].slice(); draw(); }
  }
  // the models, the boxes and the details always show the same project
  function select(i) { if (i !== mod(target)) sfx('move'); turn(i); window.showProject(i); }
  window.turnModels = turn;                   // called by shelf.js when a box is chosen
  document.getElementById('prev').addEventListener('click', () => select(mod(target - 1)));
  document.getElementById('next').addEventListener('click', () => select(mod(target + 1)));
  document.querySelector('.browser').addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') select(mod(target - 1));
    else if (e.key === 'ArrowRight') select(mod(target + 1));
    else return;
    e.preventDefault();
  });

  let playing = !matchMedia('(prefers-reduced-motion: reduce)').matches, visible = true, raf = 0, last = 0, time = 0;
  let draw = () => {};

  const gl = canvas.getContext('webgl', { antialias: true, alpha: false, powerPreference: 'low-power' });
  if (!gl) { stage.hidden = true; return; }   // the boxes still work without the 3D

  const LP = window.lowpoly, mesh = paint => LP.mesh(paint, true);

  // Expansion Beyond: the Explorer, with his floating companion orb
  const explorer = mesh({ '#5E6588': 'cloth', '#3B4060': 'cloth', '#262A3E': 'cloth', '#8A93B4': 'metal', '#F0AC9A': 'skin', '#D58B7B': 'skin', '#4A4C66': 'rock', '#3C3E56': 'rock', '#3A3B52': 'rock', '#2C2D42': 'rock' }), SUIT = '#5E6588', SHADE = '#3B4060', FACE = '#F0AC9A', LINE = '#6B3F3C';
  [-1, 1].forEach(s => explorer
    .box(0.16, 0.1, 0.34, SHADE, { t: [s * 0.15, -0.89, 0.06] })
    .limb([s * 0.15, -0.86, 0], [s * 0.14, -0.48, 0.03], 0.12, 0.17, SUIT).limb([s * 0.14, -0.48, 0.03], [s * 0.1, -0.06, 0], 0.17, 0.21, SUIT)
    .limb([s * 0.28, 0.45, 0], [s * 0.43, 0.13, -0.04], 0.16, 0.12, SUIT).limb([s * 0.43, 0.13, -0.04], [s * 0.41, -0.16, 0.1], 0.13, 0.1, SHADE)
    .box(0.13, 0.15, 0.14, SHADE, { t: [s * 0.41, -0.21, 0.12] })
    .box(0.1, 0.025, 0.03, LINE, { rz: s * 0.12, t: [s * 0.075, 0.93, 0.232] }));
  [-1, 1].forEach(s => explorer.limb([s * 0.147, -0.84, 0.01], [s * 0.142, -0.58, 0.025], 0.165, 0.185, '#262A3E').limb([s * 0.425, 0.0, 0.02], [s * 0.41, -0.15, 0.095], 0.135, 0.118, '#262A3E')
    .box(0.1, 0.11, 0.05, '#8A93B4', { rx: 0.05, t: [s * 0.142, -0.45, 0.115] }));
  explorer.limb([0, -0.115, 0], [0, -0.075, 0], 0.4, 0.4, '#262A3E', 0.64).box(0.1, 0.06, 0.04, '#8A93B4', { t: [0, -0.095, 0.145] }).box(0.13, 0.1, 0.05, '#8A93B4', { t: [0, 0.36, 0.145] }).box(0.05, 0.04, 0.03, '#2FD6C8!', { t: [0, 0.36, 0.172] });
  explorer.limb([0, -0.14, 0], [0, 0.12, 0], 0.36, 0.33, SHADE, 0.6).limb([0, 0.12, 0], [0, 0.44, 0], 0.33, 0.6, SUIT, 0.48).limb([0, 0.44, 0], [0, 0.56, 0], 0.6, 0.18, SUIT, 0.48)
    .limb([0, 0.5, 0], [0, 0.66, 0], 0.17, 0.17, SHADE)
    .lathe([[0.1, 0.61], [0.19, 0.7], [0.235, 0.88], [0.2, 1.06], [0.11, 1.15], [0, 1.17]], 10, SUIT)
    .lathe([[0, -0.21], [0.12, -0.15], [0.165, 0.03], [0.13, 0.17], [0, 0.22]], 8, FACE, { s: [1, 1, 0.42], t: [0, 0.88, 0.17] })
    .limb([0.015, 0.93, 0.235], [0.03, 0.83, 0.26], 0.03, 0.05, '#D58B7B').box(0.07, 0.02, 0.03, LINE, { t: [0.01, 0.765, 0.222] })
    .lathe([[0, -0.1], [0.075, -0.06], [0.1, 0], [0.075, 0.06], [0, 0.1]], 8, (k, i) => (i + k) % 2 ? '#2FD6C8!' : '#8FFFF2!', { t: [0.62, 0.98, 0.1] })
    .lathe([[0.15, -0.015], [0.18, 0], [0.15, 0.015]], 10, '#CFEDEB', { rx: 0.4, t: [0.62, 0.98, 0.1] })
    .lathe([[0, -1.04], [0.98, -1.04], [0.86, -0.95], [0, -0.92]], 9, (k, i) => (i + k) % 2 ? '#4A4C66' : '#3C3E56')
    .lathe([[0.3, -0.95], [0.17, -0.45], [0, 0.05]], 5, (k, i) => i % 2 ? '#3A3B52' : '#2C2D42', { t: [-0.62, 0, -0.42] })
    .lathe([[0.22, -0.95], [0.1, -0.65], [0, -0.35]], 5, (k, i) => i % 2 ? '#3A3B52' : '#2C2D42', { t: [0.66, 0, -0.35] });

  // MERCS INC: the capped merc from the key art, holding up an alien egg
  const merc = mesh({ '#DAD5CA': 'cloth', '#5B6B39': 'cloth', '#3C58A6': 'cloth', '#D19A6C': 'skin', '#BF8456': 'skin', '#4C8C3A': 'cloth', '#417A32': 'cloth', '#35682A': 'cloth', '#A8743C': 'wood', '#54361F': 'wood', '#3A3D44': 'metal', '#24262B': 'metal' }), SKIN = '#D19A6C', SHIRT = '#3C58A6';
  [-1, 1].forEach(s => merc
    .box(0.25, 0.17, 0.42, '#DAD5CA', { t: [s * 0.21, -0.93, 0.06] })
    .limb([s * 0.21, -0.86, 0], [s * 0.15, -0.26, 0], 0.25, 0.3, '#5B6B39')
    .box(0.07, 0.06, 0.04, '#1B1B1E', { t: [s * 0.085, 0.58, 0.2] }));
  merc.box(0.6, 0.12, 0.4, '#54361F', { t: [0, -0.24, 0] }).box(0.12, 0.1, 0.05, '#D9B23C', { t: [0, -0.24, 0.21] })
    .limb([0, -0.2, 0], [0, 0.33, 0], 0.54, 0.78, SHIRT, 0.58)
    .box(0.82, 0.13, 0.5, '#A8743C', { rz: 0.72, t: [0, 0.07, 0] })
    .lathe([[0.12, 0.3], [0.2, 0.42], [0.22, 0.6], [0.2, 0.74]], 8, SKIN).box(0.09, 0.1, 0.1, '#BF8456', { t: [0, 0.51, 0.22] }).box(0.17, 0.04, 0.03, '#6E3B2A', { t: [0, 0.43, 0.185] })
    .lathe([[0.245, 0.65], [0.25, 0.78], [0.14, 0.9], [0, 0.91]], 8, (k, i) => i % 2 ? '#4C8C3A' : '#417A32').box(0.34, 0.05, 0.28, '#35682A', { rx: 0.15, t: [0, 0.68, 0.3] })
    .limb([-0.36, 0.24, 0], [-0.62, 0.46, 0.05], 0.22, 0.2, SHIRT).limb([-0.62, 0.46, 0.05], [-0.54, 0.9, 0.1], 0.18, 0.14, SKIN).box(0.18, 0.13, 0.18, SKIN, { t: [-0.54, 0.94, 0.1] })
    .lathe([[0, -0.2], [0.17, -0.1], [0.19, 0.03], [0.11, 0.2], [0, 0.26]], 7, (k, i) => (i + k) % 3 ? '#4FDB34!' : '#A6FF6A!', { t: [-0.54, 1.18, 0.1] })
    .limb([0.36, 0.24, 0], [0.6, -0.04, 0.08], 0.22, 0.2, SHIRT).limb([0.6, -0.04, 0.08], [0.46, -0.1, 0.46], 0.17, 0.14, SKIN)
    .box(0.12, 0.17, 0.78, '#3A3D44', { t: [0.45, -0.02, 0.62] }).box(0.07, 0.07, 0.3, '#24262B', { t: [0.45, 0, 1.12] }).box(0.1, 0.24, 0.12, '#24262B', { t: [0.45, -0.18, 0.62] }).box(0.14, 0.05, 0.2, '#D7312B!', { t: [0.45, 0.08, 0.5] });

  // Destiny's Divide: its card back with the mirrored-D emblem, on the round board with blue and red energy
  const cards = mesh({ '#B98A3E': 'metal', '#8D867B': 'rock', '#17161D': 'plain', '#9A9EA8': 'metal', '#D8AF52': 'metal', '#2C8C96': 'cloth', '#B3322C': 'cloth' }), INK = '#E4E7EF!';
  cards.lathe([[0, -1.06], [1.0, -1.06], [1.04, -0.95], [0.9, -0.88], [0, -0.88]], 14, k => k === 1 || k === 2 ? '#B98A3E' : '#8D867B');
  for (let i = 0; i < 12; i++) {
    const a = (i - 5.5) * 0.24;
    cards.lathe([[0, -0.08], [0.075, 0], [0, 0.09]], 4, a < 0 ? '#2F7BFF!' : '#FF3A2E!', { t: [Math.sin(a) * 0.96, -0.84, Math.cos(a) * 0.96] });
  }
  [['#2C8C96', '#9FE8E4', 0.34], ['#B3322C', '#FFB07A', -0.34]].forEach(([art, figure, rz]) => {
    const t = [-rz * 1.75, 0, -0.16];
    cards.box(0.86, 1.3, 0.06, '#D8AF52', { rz, t }).box(0.74, 0.8, 0.09, art, { rz, t: [t[0] - Math.sin(rz) * 0.18, 0.18, t[2]] })
      .lathe([[0.26, -0.3], [0.16, 0.05], [0.13, 0.14], [0, 0.32]], 4, figure, { s: [1, 1, 0.3], rz, t: [t[0] - Math.sin(rz) * 0.12, 0.12, t[2] + 0.05] });
  });
  cards.box(1.02, 1.56, 0.07, '#9A9EA8', { t: [0, 0.06, 0.06] }).box(0.92, 1.46, 0.11, '#17161D', { t: [0, 0.06, 0.06] });
  const line = (x1, y1, x2, y2, w, c, z = 0.13) => cards.limb([x1, y1 + 0.06, z], [x2, y2 + 0.06, z], w, w, c, 0.5);
  [-1, 1].forEach(s => {
    [[0.66, 0.4], [0.5, 0.3]].forEach(([h, w], i) => { line(0, h, s * w, 0, 0.035, i ? '#4B4857' : '#77738A'); line(0, -h, s * w, 0, 0.035, i ? '#4B4857' : '#77738A'); });
    [[0.05, -0.23, 0.05, 0.23], [0.03, 0.23, 0.17, 0.18], [0.17, 0.18, 0.25, 0], [0.25, 0, 0.17, -0.18], [0.17, -0.18, 0.03, -0.23]].forEach(([a, b, c, d]) => line(s * a, b, s * c, d, 0.06, INK, 0.15));
    [-1, 1].forEach(v => cards.limb([s * 0.34, v * 0.66 + 0.06, 0.12], [s * 0.44, v * 0.76 + 0.06, 0.12], 0.14, 0.02, '#FF6A1E!', 0.4));
  });

  // DispoZone: the player's disposal tank, modelled on close-ups from the trailer and driving down the red planet's voxel ground
  const tank = mesh({ '#C9341F': 'rock', '#A92817': 'rock' }), hull = mesh({ '#34323E': 'metal', '#17181D': 'metal' }), GLOW = '#2FEF34!', DECK = '#666275', STEEL = '#34323E', BLACK = '#17181D';
  ['023320', '123321', '122221', '122221', '111111', '011110'].forEach((row, j) => [...row].forEach((h, i) => {
    for (let k = 0; k < +h; k++) tank.box(0.34, 0.24, 0.34, (i * 7 + j * 5 + k) % 4 ? '#C9341F' : '#A92817', { t: [(i - 2.5) * 0.34, -0.92 + k * 0.24, (j - 2.5) * 0.34] });
  }));
  hull.limb([0, 0, -0.78], [0, 0, 0.5], 0.72, 0.72, DECK, 0.36).limb([0, 0, 0.5], [0, -0.05, 0.84], 0.72, 0.48, '#8F8CA0', 0.36).limb([0, 0, -0.78], [0, -0.03, -0.92], 0.72, 0.56, STEEL, 0.36)
    .lathe([[1, 0], [0.82, 0.07], [0, 0.07]], 3, STEEL, { s: [0.31, 1, 0.27], ry: Math.PI, t: [0, 0.13, 0.12] })   // the arrow on the deck
    .box(0.15, 0.1, 0.42, BLACK, { t: [0, 0.17, -0.1] }).box(0.08, 0.06, 0.36, GLOW, { t: [0, 0.22, -0.08] })
    .box(0.06, 0.03, 0.1, GLOW, { t: [0, 0.14, 0.45] }).box(0.6, 0.04, 0.03, GLOW, { t: [0, 0.12, -0.8] }).box(0.5, 0.05, 0.03, GLOW, { t: [0, -0.02, -0.93] })
    .limb([0, 0, 0.7], [0, -0.01, 1.08], 0.1, 0.09, BLACK).box(0.14, 0.13, 0.1, STEEL, { t: [0, -0.01, 1.08] });
  for (let i = 0; i < 7; i++) hull.box(0.045, 0.04, 0.42, BLACK, { t: [(i - 3) * 0.088, 0.14, -0.54] });
  [-1, 1].forEach(s => hull
    .limb([s * 0.45, -0.05, -0.74], [s * 0.45, -0.05, 0.42], 0.2, 0.2, BLACK, 1.5).limb([s * 0.45, -0.05, 0.42], [s * 0.33, -0.09, 0.86], 0.2, 0.14, BLACK, 1.5).limb([s * 0.45, -0.05, -0.74], [s * 0.38, -0.06, -0.92], 0.2, 0.16, BLACK, 1.5)
    .box(0.05, 0.03, 1.16, GLOW, { t: [s * 0.515, 0.11, -0.16] }).limb([s * 0.515, 0.11, 0.42], [s * 0.385, 0.03, 0.84], 0.05, 0.05, GLOW, 0.6)
    .box(0.03, 0.03, 1.16, GLOW, { t: [s * 0.405, 0.115, -0.16] }).box(0.02, 0.05, 1.16, GLOW, { t: [s * 0.555, -0.04, -0.16] })
    .box(0.06, 0.03, 0.09, GLOW, { t: [s * 0.21, 0.14, 0.27] }).limb([s * 0.17, -0.02, 0.76], [s * 0.15, -0.03, 0.95], 0.08, 0.04, BLACK));
  const TILT = 0.32, lean = ([y, z]) => [y * Math.cos(TILT) - z * Math.sin(TILT), y * Math.sin(TILT) + z * Math.cos(TILT)];
  for (let i = 0; i < hull.data.length; i += 11) {
    const d = hull.data.slice(i, i + 11);
    [d[1], d[2]] = lean([d[1], d[2]]); [d[4], d[5]] = lean([d[4], d[5]]); d[1] -= 0.25; tank.data.push(...d);
  }

  // Savage: the crocodile warrior and his oversized curved blade
  const croc = mesh({ '#6A9A34': 'scales', '#44701F': 'scales', '#DDD48F': 'skin', '#3E74AE': 'cloth', '#2B3246': 'cloth', '#6B4324': 'wood', '#3A2418': 'wood', '#E8B93A': 'metal', '#2A2E38': 'metal', '#EEF3FA': 'metal' }), SCALE = '#6A9A34', DARK = '#44701F', BELLY = '#DDD48F', TUNIC = '#3E74AE';
  [-1, 1].forEach(s => {
    croc.box(0.27, 0.13, 0.46, SCALE, { t: [s * 0.28, -0.94, 0.1] })
      .limb([s * 0.28, -0.9, -0.02], [s * 0.31, -0.54, 0.08], 0.18, 0.23, '#2B3246').limb([s * 0.31, -0.56, 0.08], [s * 0.16, -0.16, 0], 0.24, 0.32, SCALE)
      .box(0.11, 0.13, 0.14, '#F6E24E', { t: [s * 0.15, 0.86, 0.2] }).box(0.04, 0.1, 0.05, '#17170F', { t: [s * 0.16, 0.86, 0.27] })
      .box(0.05, 0.04, 0.05, DARK, { t: [s * 0.07, 0.75, 0.88] });
    for (let i = 0; i < 4; i++) croc.limb([s * 0.12, 0.62, 0.46 + i * 0.12], [s * 0.12, 0.53, 0.46 + i * 0.12], 0.06, 0.01, '#FFFBEA');
  });
  croc.limb([0, -0.48, 0], [0, -0.1, 0], 0.7, 0.48, TUNIC, 0.75).box(0.54, 0.1, 0.42, '#6B4324', { t: [0, -0.1, 0] })
    .limb([0, -0.08, 0], [0, 0.36, 0.04], 0.48, 0.76, SCALE, 0.6).limb([0, -0.05, 0.1], [0, 0.34, 0.16], 0.3, 0.42, BELLY, 0.55)
    .limb([0, 0.3, 0.02], [0, 0.6, 0.1], 0.38, 0.32, SCALE)
    .box(0.4, 0.28, 0.4, SCALE, { t: [0, 0.7, 0.14] }).limb([0, 0.7, 0.3], [0, 0.67, 0.95], 0.34, 0.2, SCALE, 0.5)
    .limb([0, 0.55, 0.25], [0, 0.36, 0.84], 0.3, 0.16, BELLY, 0.4).limb([0, 0.61, 0.3], [0, 0.48, 0.74], 0.22, 0.1, '#B23A3A', 0.3);
  const TAIL = [[0, -0.2, -0.12], [0.12, -0.55, -0.5], [0.4, -0.74, -0.72], [0.76, -0.6, -0.76], [1.0, -0.22, -0.64]], THICK = [0.4, 0.32, 0.24, 0.15, 0.02];
  for (let i = 0; i < 4; i++) croc.limb(TAIL[i], TAIL[i + 1], THICK[i], THICK[i + 1], i % 2 ? DARK : SCALE);
  [[0.86, -0.02], [0.66, -0.12], [0.42, -0.2], [0.16, -0.2]].forEach(([y, z]) => croc.limb([0, y, z + 0.04], [0, y + 0.1, z - 0.16], 0.16, 0.01, DARK));
  croc.limb([-0.36, 0.26, 0.02], [-0.62, 0.02, 0.02], 0.24, 0.2, SCALE).limb([-0.62, 0.02, 0.02], [-0.74, -0.1, 0.3], 0.2, 0.17, '#2B3246').box(0.19, 0.18, 0.19, SCALE, { t: [-0.75, -0.1, 0.34] })
    .limb([0.36, 0.26, 0.02], [0.64, 0.02, 0.06], 0.24, 0.2, SCALE).limb([0.64, 0.02, 0.06], [0.58, -0.06, 0.4], 0.2, 0.17, '#2B3246').box(0.2, 0.14, 0.2, SCALE, { t: [0.57, -0.06, 0.46] })
    .limb([-0.75, -0.32, 0.34], [-0.75, 0.1, 0.34], 0.09, 0.09, '#3A2418').box(0.46, 0.12, 0.2, '#E8B93A', { t: [-0.76, 0.1, 0.34] });
  const SPINE = [[-0.6, 0.15], [-0.62, 0.5], [-0.76, 0.86], [-1.02, 1.16], [-1.3, 1.32]], EDGE = [[-0.92, 0.15], [-1.02, 0.5], [-1.16, 0.84], [-1.28, 1.08], [-1.3, 1.32]];
  const CORE = SPINE.map((p, i) => [p[0] * 0.45 + EDGE[i][0] * 0.55, p[1] * 0.45 + EDGE[i][1] * 0.55]);
  croc.strip(SPINE, CORE, 0.34, 0.09, '#2A2E38').strip(CORE, EDGE, 0.34, 0.05, '#EEF3FA');

  const pedestal = mesh().box(1.15, 0.16, 1.15, '#C9CCC8', { t: [0, -0.08, 0] });
  for (let i = 0; i < 6; i++) pedestal.box(0.95, 0.9, 0.95, i % 2 ? '#7F868B' : '#868D92', { t: [0, -0.61 - i * 0.9, 0] });
  for (let i = 0; i < 9; i++) { const v = Math.round(92 + 109 * (i / 8) ** 1.4).toString(16); pedestal.lathe([[i * 0.06, 0.016 - i * 0.001], [(i + 1) * 0.06, 0.015 - i * 0.001]], 8, '#' + v + v + v); }   // soft shadow under the model
  const pillars = LP.mesh();
  let seed = 9; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let z = -4.6; z > -15; z -= 1.5) for (let x = -15; x <= 15; x += 1.5) {
    const top = -3.6 + rnd() * rnd() * 5.2, w = 0.7 + rnd() * 0.35;
    const tone = rnd() > 0.8 ? '#9AA2A6' : '#80888E', off = x + rnd() * 0.4;
    for (let i = 0; i < 6; i++) pillars.box(w, 1.3, w, tone, { t: [off, top - 0.65 - i * 1.3, z] });
  }

  /* ---------- shaders ---------- */
  const COMMON = `precision highp float;
    uniform vec2 uCentre; uniform float uRadius, uTime; uniform vec3 uMood;
    float b2(vec2 a){ a = floor(a); return fract(a.x / 2. + a.y * a.y * .75); }
    float bayer(vec2 a){ return b2(.5 * a) * .25 + b2(a); }
    vec3 mist(vec2 p){
      vec2 q = (p - uCentre) / uRadius;
      float n = sin(q.x * 3.1 + uTime * .21 + sin(q.y * 4. - uTime * .13)) * sin(q.y * 5.3 - uTime * .17 + q.x * 1.7);
      float d = length(q * vec2(.85, 1.)) + n * .07;
      vec3 c = mix(vec3(.72, .74, .71), vec3(.36, .39, .42), smoothstep(0., .75, d));
      return mix(c * uMood, vec3(.075, .08, .095), smoothstep(.55, 1.45, d));
    }
    vec4 show(vec3 c){ return vec4(clamp(c, 0., 1.) + (bayer(gl_FragCoord.xy) - .5) / 160., 1.); }`;
  const program = (v, f) => LP.program(gl, v, f);
  const back = program('attribute vec3 aPos; void main(){ gl_Position = vec4(aPos.xy, .9999, 1.); }', COMMON + 'void main(){ gl_FragColor = show(mist(gl_FragCoord.xy)); }');
  const solid = program(`precision highp float;
    attribute vec3 aPos, aNormal, aColor; attribute vec2 aUv;
    uniform vec3 uPos, uCam; uniform vec2 uTurn, uPitch, uRes; uniform float uScale, uGlow; uniform vec4 uFit;
    varying vec3 vColor, vNormal, vPos; varying vec2 vUv; varying float vDepth;
    vec3 turn(vec3 p){ return vec3(p.x * uTurn.x + p.z * uTurn.y, p.y, p.z * uTurn.x - p.x * uTurn.y); }
    void main(){
      vec3 p = turn(aPos * uScale) + uPos - uCam;
      vPos = p; vNormal = turn(aNormal); vColor = aColor * (1. + uGlow * .12); vUv = aUv;
      p.yz = vec2(p.y * uPitch.x - p.z * uPitch.y, p.y * uPitch.y + p.z * uPitch.x);
      float w = -p.z;
      vec2 s = p.xy * uFit.xy / w + uFit.zw;
      gl_Position = vec4(s * w, (1.0513 * w - 2.0513), w);      // near 1, far 40
      vDepth = w;
    }`, COMMON + LP.LIT + `
    uniform sampler2D uTex; uniform float uFog;
    varying vec3 vColor, vNormal, vPos; varying vec2 vUv; varying float vDepth;
    void main(){
      vec3 c = lit(vColor, texture2D(uTex, vUv).r, vUv, normalize(vNormal), normalize(-vPos), uMood);
      gl_FragColor = show(mix(c, mist(gl_FragCoord.xy), smoothstep(5.5, 17., vDepth) * uFog));
    }`);

  // additive halos around anything that glows
  const halo = program(`attribute vec3 aPos; uniform vec4 uAt; uniform vec2 uSize; varying vec2 vP; void main(){ vP = aPos.xy; gl_Position = vec4(uAt.xy + aPos.xy * uSize, uAt.z, 1.); }`,
    `precision mediump float; varying vec2 vP; uniform vec3 uTint; void main(){ float d = max(0., 1. - length(vP)); gl_FragColor = vec4(uTint * (d * d * .75 + pow(d, 6.) * .5), 1.); }`);
  const HALOS = [[[0.62, 0.98, 0.1, 0.62, [0.12, 0.5, 0.5]]], [[-0.54, 1.18, 0.1, 0.72, [0.2, 0.5, 0.1]]], [[-0.8, -0.84, 0.5, 0.55, [0.06, 0.16, 0.42]], [0.8, -0.84, 0.5, 0.55, [0.42, 0.1, 0.06]]],
    [[-0.5, -0.2, 0, 0.6, [0.04, 0.26, 0.05]], [0.5, -0.2, 0, 0.6, [0.04, 0.26, 0.05]], [0, -0.1, 0, 0.6, [0.04, 0.24, 0.05]]], []];
  const upload = data => LP.upload(gl, data), render = m => LP.render(gl, m);
  const RAW = [explorer, merc, cards, tank, croc].map(m => ({ data: LP.finish(m.data, true) })), normal = RAW.map(m => upload(m.data));
  // big-head mode: the same models with everything in the 'head' region scaled up from the neck
  const HEADS = [
    [(x, y, z) => y > 0.6 && Math.abs(x) < 0.3 && z > -0.3, [0, 0.6, 0]], [(x, y) => y > 0.33 && Math.abs(x) < 0.3, [0, 0.33, 0]], null,
    [(x, y, z) => z > 0.62 && y > -0.74 && Math.abs(x) < 0.13, [0, -0.5, 0.62]], [(x, y, z) => y > 0.54 && Math.abs(x) < 0.3 && z > -0.1, [0, 0.54, 0.05]]];
  const big = RAW.map((m, i) => {
    if (!HEADS[i]) return normal[i];
    const [inside, c] = HEADS[i], d = m.data.slice();
    for (let v = 0; v < d.length; v += 11) if (inside(d[v], d[v + 1], d[v + 2])) for (let k = 0; k < 3; k++) d[v + k] = c[k] + (d[v + k] - c[k]) * 1.75;
    return upload(d);
  });
  let models = normal;
  const stand = upload(pedestal.data), field = upload(pillars.data);
  const screen = upload([[-1, -1], [3, -1], [-1, 3]].flatMap(([x, y]) => [x, y, 0, 0, 0, 0, 0, 0, 0, 0, 0]));

  LP.fineTexture(gl);
  gl.enable(gl.DEPTH_TEST);

  /* ---------- layout and drawing ---------- */
  const SIZES = [0.95, 0.88, 0.98, 0.9, 0.9];   // evens out how big each model looks
  const FACING = [0.1, 0.15, 0, 0.6, 0.55];          // each model's best angle
  const RING = 2.55, FOCAL = 2.5, PITCH = 0.33;
  let W = 0, H = 0, scale = 3, box = { x: 0, y: 0, h: 1 };
  function resize() {
    const a = hero.getBoundingClientRect(), s = stage.getBoundingClientRect();
    scale = 1 / Math.min(2, Math.max(1, devicePixelRatio || 1)); W = Math.ceil(a.width / scale); H = Math.ceil(a.height / scale);
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; canvas.style.width = W * scale + 'px'; canvas.style.height = H * scale + 'px'; }
    box = { x: (s.left - a.left + s.width / 2) / scale, y: (s.top - a.top + s.height / 2) / scale, h: Math.min(s.height, s.width * 0.86) / scale };
    draw();
  }
  const clamp01 = v => Math.max(0, Math.min(1, v)), ease = t => 1 - (1 - t) ** 3;
  const root = document.documentElement;
  let boot = playing && root.classList.contains('booting') ? 0 : 1;
  let camX = 0, look = 0, pointer = 0, spots = [];
  draw = () => {
    if (!W) return;
    gl.viewport(0, 0, W, H); gl.clear(gl.DEPTH_BUFFER_BIT);
    const centre = [box.x, H - box.y], radius = box.h * 1.25;
    gl.useProgram(back.p);
    gl.uniform2fv(back.u.uCentre, centre); gl.uniform1f(back.u.uRadius, radius); gl.uniform1f(back.u.uTime, time); gl.uniform3fv(back.u.uMood, mood);
    gl.depthMask(false); render(screen); gl.depthMask(true);

    const u = solid.u, focal = FOCAL, sunk = 1 - ease(boot), cam = [camX, 2.25, 7.3 + sunk * 3], fx = focal * box.h / W, fy = focal * box.h / H, ox = centre[0] / W * 2 - 1, oy = centre[1] / H * 2 - 1;
    gl.useProgram(solid.p);
    gl.uniform2fv(u.uCentre, centre); gl.uniform1f(u.uRadius, radius); gl.uniform1f(u.uTime, time); gl.uniform3fv(u.uMood, mood);
    gl.uniform3fv(u.uCam, cam); gl.uniform2f(u.uPitch, Math.cos(PITCH), Math.sin(PITCH)); gl.uniform2f(u.uRes, W, H); gl.uniform4f(u.uFit, fx, fy, ox, oy);
    const put = (m, pos, angle, size, glow, fog) => {
      gl.uniform3fv(u.uPos, pos); gl.uniform2f(u.uTurn, Math.cos(angle), Math.sin(angle)); gl.uniform1f(u.uScale, size); gl.uniform1f(u.uGlow, glow); gl.uniform1f(u.uFog, fog); render(m);
    };
    put(field, [0, -sunk * 7, 0], 0, 1, 0, 1);
    const lights = [];
    spots = models.map((m, i) => {
      const a = (i - cur) * STEP, front = Math.max(0, 1 - Math.abs(((i - cur) % COUNT + COUNT * 1.5) % COUNT - COUNT / 2)), x = Math.sin(a) * RING, z = Math.cos(a) * RING;
      const late = (1 - ease(clamp01(boot * 1.6 - 0.35 - i * 0.05))) * 6;   // stands rise one after another
      put(stand, [x, -1.12 - late, z], a, 1, front, 0.9);
      const y = 0.1 * front + Math.sin(time * 1.1 + i * 1.7) * 0.05, size = (0.66 + front * 0.36) * SIZES[i];
      // waiting models spin; the chosen one turns to face you and sways
      const spin = (time * 0.55 + i * 0.9) % (Math.PI * 2) - Math.PI;
      const angle = spin * (1 - front) + (FACING[i] + Math.sin(time * 0.7) * 0.6 + kick * kick * 6.3) * front;
      put(m, [x, y - (1 - front) * 0.3 - late, z], angle, size, front, 0.9); lights.push([i, [x, y - (1 - front) * 0.3 - late, z], angle, size, 0.45 + front * 0.55]);
      const dy = y - cam[1], dz = z - cam[2], c = Math.cos(PITCH), s = Math.sin(PITCH), w = -(dy * s + dz * c);
      return { i, w, x: ((x - camX) * fx / w + ox + 1) / 2 * W, y: (1 - ((dy * c - dz * s) * fy / w + oy)) / 2 * H, r: size * FOCAL * box.h / w / 2 };
    });
    gl.useProgram(halo.p); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false);
    lights.forEach(([i, pos, angle, size, strength]) => HALOS[i].forEach(([hx, hy, hz, r, tint]) => {
      const ca = Math.cos(angle), sa = Math.sin(angle), dx = (hx * ca + hz * sa) * size + pos[0] - cam[0], dy = hy * size + pos[1] - cam[1], dz = (hz * ca - hx * sa) * size + pos[2] - cam[2];
      const c = Math.cos(PITCH), s = Math.sin(PITCH), w = -(dy * s + dz * c), near = w - 0.3;
      gl.uniform4f(halo.u.uAt, dx * fx / w + ox, (dy * c - dz * s) * fy / w + oy, 1.0513 - 2.0513 / near, 1);
      gl.uniform2f(halo.u.uSize, r * size * fx / w, r * size * fy / w); gl.uniform3fv(halo.u.uTint, tint.map(v => v * strength)); render(screen);
    }));
    gl.disable(gl.BLEND); gl.depthMask(true);
  };

  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now; time += dt;
    cur += (target - cur) * Math.min(1, dt * 6); if (Math.abs(target - cur) < 0.002) cur = target;
    MOODS[mod(target)].forEach((v, i) => { mood[i] += (v - mood[i]) * Math.min(1, dt * 3); });
    kick = Math.max(0, kick - dt * 1.1); look += (pointer - look) * Math.min(1, dt * 3);
    boot = Math.min(1, boot + dt / 2.1);
    camX = Math.sin(time * 0.23) * 0.25 + look * 0.45;
    if (!hero.inert) draw();                    // a project is open in front of the scene
    raf = requestAnimationFrame(frame);
  }
  function sync() {
    cancelAnimationFrame(raf);
    if (playing && visible) { last = performance.now(); raf = requestAnimationFrame(frame); }
    toggle.textContent = playing ? 'Pause' : 'Play';
    toggle.setAttribute('aria-label', playing ? 'Pause background animation' : 'Play background animation');
  }
  toggle.hidden = false;
  toggle.addEventListener('click', () => { playing = !playing; sync(); });
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; sync(); }).observe(hero);
  new ResizeObserver(resize).observe(hero);
  new ResizeObserver(resize).observe(stage);
  canvas.addEventListener('webglcontextlost', () => { playing = false; sync(); stage.hidden = true; });

  const hit = e => {
    const b = canvas.getBoundingClientRect(), x = (e.clientX - b.left) / scale, y = (e.clientY - b.top) / scale;
    return spots.filter(s => Math.hypot(s.x - x, s.y - y) < s.r * 1.1).sort((p, q) => p.w - q.w)[0];
  };
  stage.addEventListener('pointermove', e => { stage.style.cursor = hit(e) ? 'pointer' : ''; });
  stage.addEventListener('click', e => {
    const s = hit(e); if (!s) return;
    select(s.i);
  });
  hero.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') pointer = e.clientX / innerWidth * 2 - 1; });
  hero.addEventListener('pointerleave', () => { pointer = 0; });
  /* ---------- intro: any input skips it ---------- */
  const skip = () => { boot = 1; root.classList.remove('booting'); ['keydown', 'pointerdown', 'wheel'].forEach(n => removeEventListener(n, skip)); };
  if (root.classList.contains('booting')) {
    ['keydown', 'pointerdown', 'wheel'].forEach(n => addEventListener(n, skip, { passive: true }));
    setTimeout(skip, 2700);
  }

  /* ---------- cheat code: the classic on a keyboard, or the arrow buttons: left left right right left right ---------- */
  const CODES = ['ArrowUp ArrowUp ArrowDown ArrowDown ArrowLeft ArrowRight ArrowLeft ArrowRight b a', '< < > > < >'];
  const typed = [], toast = document.getElementById('toast');
  const press = k => {
    typed.push(k); if (typed.length > 10) typed.shift();
    if (!CODES.some(c => typed.join(' ').endsWith(c))) return;
    typed.length = 0; models = models === normal ? big : normal; kick = 1; sfx('cheat');
    toast.textContent = models === big ? 'Cheat unlocked: big head mode' : 'Big head mode off';
    toast.className = 'on'; setTimeout(() => { toast.className = ''; }, 2600);
    if (!playing) { kick = 0; draw(); }
  };
  addEventListener('keydown', e => press(e.key.length === 1 ? e.key.toLowerCase() : e.key));
  document.getElementById('prev').addEventListener('click', () => press('<'));
  document.getElementById('next').addEventListener('click', () => press('>'));
  turn(window.projectShown()); cur = target; kick = 0;
})();
