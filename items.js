/* The skills section as an inventory screen: every skill is a small 3D item that can be examined.
   Without JavaScript the plain skills table in index.html stays as it is. */
(() => {
  const LP = window.lowpoly, table = document.querySelector('#skills .spectable');
  const EB = 'expansion-beyond', MI = 'mercs-inc', DD = 'destinys-divide', DZ = 'dispozone', SV = 'savage';

  /* ---------- modelling helpers ---------- */
  const FRONT = Math.PI / 2;                                  // turns a disc to face the viewer
  const PAINT = { '#C9CCC8': 'metal', '#8E949B': 'metal', '#4A4F58': 'metal', '#2E3138': 'metal', '#D9B23C': 'metal', '#B8902A': 'metal', '#6B4324': 'wood', '#A8743C': 'wood', '#5E9A42': 'rock', '#7A5B3C': 'rock' };
  const kit = () => {
    const paint = { ...PAINT }, m = LP.mesh(paint, true);
    m.paint = more => Object.assign(paint, more);
    m.disc = (r, h, seg, color, at) => m.lathe([[0, -h / 2], [r, -h / 2], [r, h / 2], [0, h / 2]], seg, color, at);
    m.hoop = (r, w, h, seg, color, at) => m.lathe([[r - w, -h / 2], [r, -h / 2], [r, h / 2], [r - w, h / 2], [r - w, -h / 2]], seg, color, at);
    m.ball = (r, color, t) => m.lathe([[0, -r], [r * 0.7, -r * 0.7], [r, 0], [r * 0.7, r * 0.7], [0, r]], 8, color, { t });
    m.path = (points, w, color, depth) => { for (let i = 1; i < points.length; i++) m.limb(points[i - 1], points[i], w, w, color, depth); return m; };
    return m;
  };
  const STEEL = '#C9CCC8', GREY = '#8E949B', GUN = '#4A4F58', DARK = '#2E3138', GOLD = '#D9B23C', BRASS = '#B8902A', WOOD = '#6B4324', PINE = '#A8743C';

  // name: [model, projects whose listed work shows the skill, starting angle, how far the view looks down]
  const ITEMS = {
    'Unity': [m => { m.box(0.85, 0.85, 0.85, GUN); for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) m.box(0.44, 0.44, 0.44, STEEL, { t: [x * 0.42, y * 0.42, z * 0.42] }); }, [EB, SV], 0.75, 0.6],
    'Unreal Engine': [m => m.disc(0.92, 0.2, 14, DARK, { rx: FRONT }).hoop(1, 0.14, 0.3, 14, STEEL, { rx: FRONT }).path([[-0.32, 0.5, 0.16], [-0.32, -0.2, 0.16], [0, -0.46, 0.16], [0.32, -0.2, 0.16], [0.32, 0.5, 0.16]], 0.2, '#F1F1EC', 0.8), [MI, DD, DZ], 0.4, 0.15],
    'PC': [m => m.box(1.4, 1.1, 0.35, '#CFC8B4', { t: [0, 0.3, 0.2] }).limb([0, 0.3, 0.05], [0, 0.3, -0.6], 1.05, 0.6, '#B3AC98').box(1.1, 0.78, 0.04, '#1E8F5E!', { t: [0, 0.36, 0.38] }).box(0.7, 0.05, 0.02, '#A8FFC8!', { t: [-0.12, 0.56, 0.41] }).box(0.45, 0.05, 0.02, '#A8FFC8!', { t: [-0.24, 0.44, 0.41] })
      .box(0.5, 0.2, 0.5, '#B3AC98', { t: [0, -0.34, 0] }).box(1.2, 0.1, 0.9, '#CFC8B4', { t: [0, -0.48, 0.1] }).box(1.4, 0.1, 0.42, '#DDD7C6', { rx: 0.15, t: [0, -0.5, 0.88] }), [MI, DD, DZ], 0.5, 0.3],
    'iOS': [m => m.box(0.9, 1.7, 0.14, '#E4E6E8').box(0.76, 1.2, 0.04, '#2E6FC8!', { t: [0, 0.06, 0.07] }).disc(0.09, 0.04, 8, GREY, { rx: FRONT, t: [0, -0.68, 0.08] }).box(0.24, 0.03, 0.03, DARK, { t: [0, 0.75, 0.07] }), [EB], 0.5, 0.2],
    'Android': [m => { m.disc(0.5, 0.8, 10, '#8BC34A', { t: [0, -0.1, 0] }).lathe([[0.5, 0.36], [0.44, 0.62], [0.26, 0.8], [0, 0.86]], 10, '#8BC34A'); for (const s of [-1, 1]) m.limb([s * 0.2, 0.75, 0], [s * 0.36, 1.05, 0], 0.06, 0.05, '#8BC34A').box(0.09, 0.09, 0.06, '#FFFFFF!', { t: [s * 0.19, 0.58, 0.42] }).disc(0.13, 0.6, 7, '#79AE3C', { t: [s * 0.68, -0.02, 0] }).disc(0.14, 0.4, 7, '#79AE3C', { t: [s * 0.22, -0.66, 0] }); }, [], 0.45, 0.2],
    'C#': [m => { for (const s of [-1, 1]) m.limb([s * 0.3 - 0.12, -0.9, 0], [s * 0.3 + 0.12, 0.9, 0], 0.2, 0.2, '#9A68D8', 1.4).limb([-0.85, s * 0.32, 0], [0.85, s * 0.32, 0], 0.2, 0.2, '#B58BEA', 1.2); }, [EB, SV], 0.45, 0.15],
    'Blueprints (Unreal)': [m => { m.box(1.7, 0.05, 1.2, '#2C62B8').disc(0.13, 1.24, 8, '#3F79D2', { rx: FRONT, t: [0.88, 0.09, 0] }); for (const [x, z, w, d] of [[-0.52, -0.3, 0.42, 0.26], [0.3, 0.05, 0.46, 0.3], [-0.52, 0.32, 0.36, 0.2]]) m.box(w, 0.04, d, '#E8F1FF!', { t: [x, 0.03, z] }).box(w - 0.08, 0.05, d - 0.08, '#2C62B8', { t: [x, 0.03, z] }); m.path([[-0.31, 0.045, -0.3], [-0.12, 0.045, -0.3], [-0.12, 0.045, 0], [0.07, 0.045, 0]], 0.04, '#E8F1FF!').path([[-0.34, 0.045, 0.32], [-0.05, 0.045, 0.32], [-0.05, 0.045, 0.1], [0.07, 0.045, 0.1]], 0.04, '#E8F1FF!'); }, [MI, DD, DZ], 0.35, 0.85],
    'Combat & AI logic': [m => m.box(1.6, 0.32, 0.26, GUN, { t: [0.1, 0.36, 0] }).box(1.35, 0.16, 0.22, DARK, { t: [0.05, 0.14, 0] }).disc(0.07, 0.1, 7, '#0E0F12', { rz: FRONT, t: [0.92, 0.38, 0] }).limb([-0.42, 0.14, 0], [-0.64, -0.68, 0], 0.42, 0.4, WOOD, 0.6).box(0.42, 0.07, 0.27, DARK, { rz: -0.26, t: [-0.65, -0.7, 0] })
      .path([[-0.2, 0.06, 0], [-0.16, -0.24, 0], [0.18, -0.24, 0], [0.24, 0.06, 0]], 0.06, DARK).limb([0, 0.06, 0], [-0.05, -0.14, 0], 0.07, 0.04, GREY).box(0.08, 0.08, 0.06, DARK, { t: [0.82, 0.55, 0] }).box(0.12, 0.09, 0.18, DARK, { t: [-0.62, 0.56, 0] }).box(0.3, 0.12, 0.02, GREY, { t: [0.1, 0.4, 0.135] }), [EB, MI, DD, DZ, SV], 0.35, 0.2],
    'Progression & economy': [m => { [[-0.62, 0.2, 2], [0.02, -0.2, 4], [0.64, 0.2, 7]].forEach(([x, z, n]) => { for (let i = 0; i < n; i++) m.disc(0.36, 0.15, 10, i % 2 ? GOLD : BRASS, { ry: i, t: [x, -0.6 + i * 0.17, z] }); }); }, [EB, MI, DD, DZ], 0.3, 0.45],
    'UI frameworks': [m => m.box(1.8, 1.3, 0.12, '#C4C8CC').box(1.68, 0.2, 0.06, '#2E5FB8', { t: [0, 0.49, 0.06] }).box(0.12, 0.12, 0.06, '#E8483A!', { t: [0.73, 0.49, 0.08] }).box(0.62, 0.8, 0.05, '#5D646E', { t: [-0.5, -0.1, 0.06] }).box(0.9, 0.36, 0.05, '#F2D03C', { t: [0.36, 0.12, 0.06] }).box(0.4, 0.2, 0.08, '#4FB56A', { t: [0.11, -0.36, 0.06] }).box(0.4, 0.2, 0.08, '#D06A4C', { t: [0.6, -0.36, 0.06] }), [DD], 0.45, 0.2],
    'Gameplay tools': [m => m.limb([-0.5, -0.6, 0], [0.34, 0.36, 0], 0.24, 0.28, STEEL, 0.5).path([[0.34, 0.36, 0], [0.18, 0.72, 0], [0.42, 1, 0]], 0.24, STEEL, 0.7).path([[0.34, 0.36, 0], [0.74, 0.26, 0], [0.96, 0.54, 0]], 0.24, STEEL, 0.7).hoop(0.32, 0.15, 0.17, 8, STEEL, { rx: FRONT, t: [-0.64, -0.76, 0] }), [EB, MI, DD], 0.4, 0.15],
    'Optimization & profiling': [m => { m.disc(0.8, 0.26, 14, GREY, { rx: FRONT, t: [0, -0.12, 0] }).disc(0.66, 0.28, 14, '#F1EFE4', { rx: FRONT, t: [0, -0.12, 0] }).disc(0.12, 0.26, 7, STEEL, { t: [0, 0.78, 0] }).disc(0.19, 0.14, 8, GOLD, { t: [0, 0.94, 0] }).limb([0.52, 0.42, 0], [0.7, 0.6, 0], 0.14, 0.16, STEEL).limb([0, -0.12, 0.16], [0.3, 0.26, 0.16], 0.08, 0.04, '#E8483A!').disc(0.08, 0.06, 6, DARK, { rx: FRONT, t: [0, -0.12, 0.16] });
      for (let i = 0; i < 12; i++) m.box(0.05, 0.12, 0.03, DARK, { rz: i * Math.PI / 6, t: [-Math.sin(i * Math.PI / 6) * 0.54, Math.cos(i * Math.PI / 6) * 0.54 - 0.12, 0.145] }); }, [MI], 0.4, 0.15],
    'Player & vehicle controls': [m => { m.box(1.3, 0.24, 0.62, '#A9AEB4'); for (const s of [-1, 1]) m.limb([s * 0.6, 0, -0.1], [s * 0.86, -0.06, 0.78], 0.52, 0.26, '#A9AEB4', 0.55).disc(0.15, 0.12, 8, DARK, { t: [s * 0.28, 0.18, 0.28] }).disc(0.19, 0.06, 8, GUN, { t: [s * 0.28, 0.26, 0.28] }).box(0.4, 0.14, 0.14, GUN, { t: [s * 0.55, 0.02, -0.36] });
      m.box(0.38, 0.08, 0.13, DARK, { t: [-0.64, 0.17, -0.04] }).box(0.13, 0.08, 0.38, DARK, { t: [-0.64, 0.17, -0.04] }); [['#F2D03C', 0, -1], ['#E8483A', 1, 0], ['#5AA0F0', -1, 0], ['#58C878', 0, 1]].forEach(([c, x, z]) => m.disc(0.08, 0.1, 6, c, { t: [0.64 + x * 0.16, 0.16, -0.04 + z * 0.16] })); }, [EB, DZ], 0.3, 0.8],
    'Placement & building systems': [m => { m.box(1.8, 0.1, 0.9, GREY, { t: [0, -0.75, 0] }); [[0, -0.54, 3], [1, -0.22, 2], [0, 0.1, 1]].forEach(([, y, n], r) => { for (let i = 0; i < n; i++) m.box(0.54, 0.28, 0.5, (i + r) % 2 ? '#B4553A' : '#9C4630', { t: [(i - (n - 1) / 2) * 0.58 + (r === 2 ? -0.29 : 0), y, 0] }); }); m.box(0.54, 0.28, 0.5, '#4FE08A!', { rz: 0.12, t: [0.32, 0.5, 0] }); }, [EB], 0.5, 0.35],
    'Unit commands': [m => { m.box(0.72, 1.2, 0.36, '#56653F', { t: [0, -0.25, 0] }).limb([-0.22, 0.35, 0], [-0.22, 1.1, 0], 0.11, 0.07, DARK).disc(0.1, 0.14, 7, GUN, { t: [0.2, 0.42, 0] }).box(0.5, 0.26, 0.04, '#9BE84A!', { t: [0, 0.1, 0.18] }).box(0.07, 0.4, 0.22, '#E0912F', { t: [-0.38, 0.0, 0] }); for (let i = 0; i < 4; i++) m.box(0.48, 0.05, 0.04, DARK, { t: [0, -0.22 - i * 0.12, 0.18] }); m.box(0.12, 0.1, 0.05, '#E8483A!', { t: [0, -0.74, 0.18] }); }, [DZ], 0.5, 0.2],
    'UI, SFX & VFX integration': [m => m.box(1.05, 1.7, 0.75, WOOD).box(0.95, 1.6, 0.04, DARK, { t: [0, 0, 0.375] }).hoop(0.4, 0.08, 0.1, 12, GREY, { rx: FRONT, t: [0, -0.3, 0.42] }).disc(0.31, 0.06, 12, '#14161A', { rx: FRONT, t: [0, -0.3, 0.41] }).disc(0.13, 0.12, 8, GOLD, { rx: FRONT, t: [0, -0.3, 0.44] }).hoop(0.23, 0.06, 0.1, 10, GREY, { rx: FRONT, t: [0, 0.42, 0.42] }).disc(0.09, 0.1, 7, GOLD, { rx: FRONT, t: [0, 0.42, 0.42] }).box(0.09, 0.07, 0.04, '#FF7A4A!', { t: [0.36, 0.68, 0.4] }), [EB, MI, DZ], 0.55, 0.25],
    'Technical design': [m => m.path([[-0.75, -0.7, 0], [0.75, -0.7, 0], [-0.75, 0.8, 0], [-0.75, -0.78, 0]], 0.2, '#F0C23A', 0.4).limb([0.05, -0.35, 0.18], [0.78, 0.62, 0.18], 0.15, 0.15, '#D8543C').limb([0.78, 0.62, 0.18], [0.88, 0.75, 0.18], 0.15, 0.15, '#E6A6A0').limb([0.05, -0.35, 0.18], [-0.1, -0.55, 0.18], 0.15, 0.02, '#E8CFA0'), [], 0.35, 0.15],
    'Level design': [m => m.box(1.8, 0.24, 1.4, '#7A5B3C', { t: [0, -0.6, 0] }).box(1.8, 0.1, 1.4, '#5E9A42', { t: [0, -0.44, 0] }).box(0.7, 0.03, 0.6, '#4AA8E0!', { t: [0.52, -0.39, 0.38] }).lathe([[0.62, -0.42], [0.42, 0.02], [0.12, 0.34], [0, 0.36]], 6, '#7A5B3C', { t: [-0.26, 0, -0.16] }).lathe([[0.3, -0.42], [0, 0]], 5, '#5E9A42', { t: [0.58, 0, -0.38] }).limb([-0.26, 0.3, -0.16], [-0.26, 0.95, -0.16], 0.05, 0.05, STEEL).box(0.4, 0.24, 0.04, '#E8483A!', { t: [-0.05, 0.82, -0.16] }), [EB, DZ], 0.4, 0.5],
    'Balance tuning': [m => { m.disc(0.42, 0.12, 10, BRASS, { t: [0, -0.86, 0] }).limb([0, -0.86, 0], [0, 0.7, 0], 0.15, 0.1, GOLD).limb([-0.8, 0.44, 0], [0.8, 0.66, 0], 0.09, 0.09, GOLD).ball(0.12, GOLD, [0, 0.76, 0]); [[-0.8, 0.44], [0.8, 0.66]].forEach(([x, y]) => { for (const s of [-1, 1]) m.limb([x, y, 0], [x + s * 0.27, y - 0.72, 0], 0.03, 0.03, STEEL); m.lathe([[0.34, y - 0.7], [0.24, y - 0.84], [0, y - 0.88]], 9, BRASS, { t: [x, 0, 0] }); }); }, [DZ], 0.35, 0.25],
    'Git': [m => m.path([[-0.35, -0.85, 0], [-0.35, 0.85, 0]], 0.13, STEEL).path([[-0.35, -0.3, 0], [0.45, 0.2, 0], [0.45, 0.5, 0]], 0.13, STEEL).ball(0.24, '#F05A38', [-0.35, -0.8, 0]).ball(0.24, '#F05A38', [-0.35, 0.8, 0]).ball(0.24, '#F2A03C', [0.45, 0.55, 0]).ball(0.17, '#F05A38', [-0.35, -0.28, 0]), [], 0.4, 0.15],
    'Perforce': [m => { for (let i = 0; i < 3; i++) m.disc(0.72, 0.4, 12, '#4A84C8', { t: [0, (i - 1) * 0.52, 0] }).disc(0.62, 0.14, 12, DARK, { t: [0, (i - 1) * 0.52 + 0.26, 0] }).box(0.12, 0.08, 0.05, '#7CFF9A!', { t: [0.25, (i - 1) * 0.52, 0.68] }).box(0.26, 0.06, 0.05, DARK, { t: [-0.12, (i - 1) * 0.52, 0.7] }); }, [], 0.3, 0.4],
    'DOTween': [m => { const at = i => [Math.sin(i * 0.785) * 0.46, -0.68 + i * 0.0345, Math.cos(i * 0.785) * 0.46]; for (let i = 0; i < 40; i++) m.limb(at(i), at(i + 1), 0.12, 0.12, i % 2 ? STEEL : GREY); m.disc(0.62, 0.13, 10, '#4FB56A', { t: [0, -0.8, 0] }).disc(0.62, 0.13, 10, '#4FB56A', { t: [0, 0.8, 0] }); }, [], 0.3, 0.25],
    'TexturePacker': [m => { m.box(1.5, 0.12, 1.5, WOOD, { t: [0, -0.55, 0] }); for (const s of [-1, 1]) m.box(0.12, 0.6, 1.5, PINE, { t: [s * 0.72, -0.3, 0] }).box(1.5, 0.6, 0.12, PINE, { t: [0, -0.3, s * 0.72] }); [['#E8483A', -0.33, -0.33, 0.62, 0.62, 0.1], ['#4AA8E0', 0.34, -0.4, 0.6, 0.48, 0.02], ['#F2D03C', 0.34, 0.24, 0.6, 0.72, 0.16], ['#58C878', -0.48, 0.34, 0.32, 0.6, 0], ['#C07AE8', -0.14, 0.34, 0.3, 0.6, 0.12]].forEach(([c, x, z, w, d, y]) => m.box(w, 0.5, d, c, { t: [x, y - 0.1, z] })); }, [], 0.5, 0.75],
    'ECS / DOTS': [m => { for (let i = 0; i < 27; i++) m.box(0.42, 0.42, 0.42, i % 2 ? '#2FB8AC' : '#D8DEE2', { t: [(i % 3 - 1) * 0.6, ((i / 3 | 0) % 3 - 1) * 0.6, ((i / 9 | 0) - 1) * 0.6] }); }, [], 0.6, 0.5],
    'MVP architecture': [m => m.path([[-0.62, -0.5, 0], [0, 0.55, 0], [0.62, -0.5, 0], [-0.62, -0.5, 0]], 0.1, STEEL).box(0.6, 0.5, 0.5, '#4A84C8', { t: [-0.65, -0.5, 0] }).box(0.6, 0.5, 0.5, '#E8A13A', { t: [0.65, -0.5, 0] }).box(0.6, 0.5, 0.5, '#D8543C', { t: [0, 0.55, 0] }), [], 0.5, 0.3],
    'Unity Profiler': [m => { m.box(1.7, 1.15, 0.6, '#59636E').box(1.1, 0.85, 0.05, '#0C1A14', { t: [-0.2, 0.03, 0.3] }); [0.2, 0.34, 0.28, 0.6, 0.42, 0.7].forEach((h, i) => m.box(0.12, h, 0.03, i === 5 ? '#FF7A4A!' : '#4FE08A!', { t: [-0.65 + i * 0.18, -0.34 + h / 2, 0.33] })); for (const y of [0.32, 0, -0.32]) m.disc(0.11, 0.1, 8, STEEL, { rx: FRONT, t: [0.6, y, 0.33] }); for (const s of [-1, 1]) m.box(0.16, 0.14, 0.4, DARK, { t: [s * 0.6, -0.62, 0] }); m.path([[-0.5, 0.57, 0], [-0.4, 0.8, 0], [0.4, 0.8, 0], [0.5, 0.57, 0]], 0.09, DARK); }, [], 0.45, 0.3]
  };

  // faceless client portraits for the feedback section, one jacket colour per client
  [['#8A4A3C', '#4A3428'], ['#3E6A8E', '#23252B'], ['#4F7A4A', '#8A6238'], ['#6B5590', '#3A2A22'], ['#A07A38', '#5A5E66'], ['#40747A', '#6E3E28']].forEach(([coat, hair], i) => {
    ITEMS['client' + i] = [m => {
      m.paint({ [coat]: 'cloth', [hair]: 'cloth', '#C99878': 'skin', '#E6E3DA': 'cloth' });
      m.limb([0, -1, 0], [0, -0.28, 0], 1.25, 1.35, coat, 0.5).limb([0, -0.28, 0], [0, -0.04, 0], 1.35, 0.5, coat, 0.5).limb([0, -0.5, 0.2], [0, -0.08, 0.14], 0.12, 0.4, '#E6E3DA', 0.5)
        .limb([0, -0.2, 0], [0, 0.2, 0], 0.3, 0.28, '#C99878').lathe([[0, 0.06], [0.2, 0.12], [0.33, 0.4], [0.34, 0.68], [0.2, 0.9], [0, 0.94]], 10, '#C99878', { s: [1, 1, 1.08] })
        .limb([0, 0.52, 0.34], [0, 0.38, 0.42], 0.06, 0.12, '#C99878').lathe([[0.36, 0.5], [0.4, 0.72], [0.27, 0.96], [0, 1.03]], 10, hair, { t: [0, 0, -0.07] });
      if (i % 2) m.lathe([[0.2, 0.05], [0.37, 0.3], [0.38, 0.62]], 10, hair, { t: [0, 0, -0.12] });
    }, [], 0.3, 0.05];
  });

  /* ---------- one hidden canvas renders every item ---------- */
  const SIZE = 448, THUMB = 144;
  const source = document.createElement('canvas'); source.width = source.height = SIZE;
  const gl = source.getContext('webgl', { antialias: true, alpha: true });
  let paint = null;
  if (gl) {
    LP.fineTexture(gl); gl.enable(gl.DEPTH_TEST);
    const { p, u } = LP.program(gl, `precision highp float;
      attribute vec3 aPos, aNormal, aColor; attribute vec2 aUv;
      uniform vec4 uFit; uniform vec2 uTurn, uPitch;
      varying vec3 vColor, vNormal; varying vec2 vUv;
      vec3 turn(vec3 p){
        p = vec3(p.x * uTurn.x + p.z * uTurn.y, p.y, p.z * uTurn.x - p.x * uTurn.y);
        return vec3(p.x, p.y * uPitch.x - p.z * uPitch.y, p.y * uPitch.y + p.z * uPitch.x);
      }
      void main(){
        vec3 p = turn((aPos - uFit.xyz) * uFit.w);
        gl_Position = vec4(p.xy, -p.z * .5, 1.);
        vColor = aColor; vNormal = turn(aNormal); vUv = aUv;
      }`, `precision highp float;` + LP.LIT + `
      uniform sampler2D uTex; varying vec3 vColor, vNormal; varying vec2 vUv;
      void main(){ gl_FragColor = vec4(clamp(lit(vColor, texture2D(uTex, vUv).r, vUv, normalize(vNormal), vec3(0., 0., 1.), vec3(.75, .85, 1.)), 0., 1.), 1.); }`);
    gl.useProgram(p);
    const cache = {};
    const model = name => cache[name] || (cache[name] = (() => {
      const m = kit(); ITEMS[name][0](m);
      const d = LP.finish(m.data, true), lo = [9, 9, 9], hi = [-9, -9, -9];
      for (let i = 0; i < d.length; i += 11) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], d[i + k]); hi[k] = Math.max(hi[k], d[i + k]); }
      const mid = lo.map((v, k) => (v + hi[k]) / 2);
      let r = 0; for (let i = 0; i < d.length; i += 11) r = Math.max(r, Math.hypot(d[i] - mid[0], d[i + 1] - mid[1], d[i + 2] - mid[2]));
      return { buffer: LP.upload(gl, d), fit: [...mid, 0.96 / r] };
    })());
    paint = (name, canvas, angle) => {
      const size = canvas.width, m = model(name), pitch = ITEMS[name][3], g = canvas.getContext('2d');
      gl.viewport(0, 0, size, size); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform4fv(u.uFit, m.fit); gl.uniform2f(u.uTurn, Math.cos(angle), Math.sin(angle)); gl.uniform2f(u.uPitch, Math.cos(pitch), Math.sin(pitch));
      LP.render(gl, m.buffer);
      g.clearRect(0, 0, size, size); g.drawImage(source, 0, SIZE - size, size, size, 0, 0, size, size);
    };
    window.paintModel = paint;
  }

  /* ---------- the screen ---------- */
  const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  const view = size => { const c = make('canvas'); c.width = c.height = size; c.setAttribute('aria-hidden', 'true'); return c; };
  const inv = make('div', 'inv reveal in'), side = make('div', 'inv-side'), vital = make('div', 'inv-pane inv-vital'), look = make('div', 'inv-pane inv-look');
  const main = make('div', 'inv-main'), tabs = make('div', 'inv-tabs'), grid = make('div', 'inv-grid'), panel = make('div', 'inv-pane inv-text'), big = view(SIZE);
  vital.innerHTML = '<p>Experience <b>10+ years</b></p><svg class="ecg" viewBox="0 0 220 56" preserveAspectRatio="none" aria-hidden="true"><path pathLength="100" d="M0 32H36l6-8 6 8h10l5 6 8-34 9 46 6-18h22l7-9 7 9h20l5 6 8-34 9 46 6-18h50"/></svg>';
  look.append(big); side.append(vital, look); main.append(tabs, grid); inv.append(side, main, panel);
  panel.setAttribute('aria-live', 'polite'); tabs.setAttribute('role', 'group'); tabs.setAttribute('aria-label', 'Filter skills');

  const slots = [], groups = [];
  table.querySelectorAll('.spec-row').forEach(row => {
    const group = row.querySelector('.spec-key').textContent; groups.push(group);
    row.querySelectorAll('.chip').forEach(chip => {
      const name = chip.textContent, used = (ITEMS[name] || [0, []])[1], b = make('button', 'inv-pane slot'), c = view(THUMB);
      b.type = 'button'; b.info = { name, group, used };
      if (paint && ITEMS[name]) { paint(name, c, ITEMS[name][2]); b.append(c); }
      b.append(make('span', '', name));
      if (used.length) { const n = make('i', '', used.length); n.setAttribute('aria-hidden', 'true'); b.append(n); }
      b.addEventListener('click', () => choose(b));
      slots.push(b); grid.append(b);
    });
  });
  // empty slots fill the case: all of it on wide screens so it keeps its size, just the last row on phones
  const blanks = [], narrow = matchMedia('(max-width:860px)');
  function pack() {
    const n = slots.filter(s => !s.hidden).length, want = inv.classList.contains('mini') ? 0 : narrow.matches ? (3 - n % 3) % 3 : Math.ceil(slots.length / 6) * 6 - n;
    while (blanks.length < want) { const b = make('div', 'inv-pane slot'); blanks.push(b); grid.append(b); }
    blanks.forEach((b, i) => { b.hidden = i >= want; });
  }
  narrow.addEventListener('change', pack); pack();

  let chosen = null, angle = 0;
  function choose(b) {
    chosen = b; slots.forEach(s => s.setAttribute('aria-pressed', s === b));
    const { name, group, used } = b.info, line = make('p');
    angle = ITEMS[name] ? ITEMS[name][2] : 0; if (paint && ITEMS[name]) paint(name, big, angle);
    panel.replaceChildren(make('h3', '', name), make('span', '', group));
    if (!used.length) return;
    line.append(`Used in ${used.length} ${used.length === 1 ? 'project' : 'projects'}: `);
    used.forEach(id => { const a = make('a', '', document.querySelector(`#${id} .sheet-title`).firstChild.textContent.trim()); a.href = '#' + id; line.append(a); });
    panel.append(line);
  }
  ['All', ...groups].forEach((group, i) => {
    const t = make('button', '', group); t.type = 'button'; t.setAttribute('aria-pressed', !i);
    t.addEventListener('click', () => {
      [...tabs.children].forEach(o => o.setAttribute('aria-pressed', o === t));
      slots.forEach(s => { s.hidden = i > 0 && s.info.group !== group; });
      pack(); if (chosen.hidden) choose(slots.find(s => s.info.group === group));
    });
    tabs.append(t);
  });
  grid.addEventListener('keydown', e => {
    const open = slots.filter(s => !s.hidden), i = open.indexOf(e.target), cols = getComputedStyle(grid).gridTemplateColumns.split(' ').length;
    const to = open[i + ({ ArrowLeft: -1, ArrowRight: 1, ArrowUp: -cols, ArrowDown: cols }[e.key] || NaN)];
    if (i < 0 || !e.key.startsWith('Arrow')) return;
    e.preventDefault(); if (to) { to.focus(); choose(to); if (window.sfx) window.sfx('move'); }
  });
  // folded at first: only the main skills; the button opens and closes the full case
  const MAIN = ['Unity', 'Unreal Engine', 'Combat & AI logic', 'Progression & economy', 'UI frameworks', 'Gameplay tools'], more = make('button', 'key inv-more');
  more.type = 'button';
  function fold(on) {
    inv.classList.toggle('mini', on); more.setAttribute('aria-expanded', !on); more.textContent = on ? `Show all ${slots.length} skills` : 'Show fewer';
    if (!on) { tabs.firstChild.click(); return; }
    slots.forEach(s => { s.hidden = !MAIN.includes(s.info.name); });
    pack(); if (chosen && chosen.hidden) choose(slots.find(s => !s.hidden));
  }
  more.addEventListener('click', () => { const on = !inv.classList.contains('mini'); fold(on); if (on) document.querySelector('#skills').scrollIntoView({ block: 'start' }); });
  table.replaceWith(inv, more); fold(true);
  choose(slots.find(s => s.info.name === 'Combat & AI logic') || slots[0]);

  // the examined item turns while it is on screen
  if (!paint || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let raf = 0, last = 0;
  const spin = now => { angle += Math.min(0.05, (now - last) / 1000) * 0.9; last = now; if (ITEMS[chosen.info.name]) paint(chosen.info.name, big, angle); raf = requestAnimationFrame(spin); };
  new IntersectionObserver(([e]) => { cancelAnimationFrame(raf); if (e.isIntersecting) { last = performance.now(); raf = requestAnimationFrame(spin); } }).observe(look);
})();
