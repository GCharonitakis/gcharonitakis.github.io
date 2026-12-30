/* Low-poly toolkit shared by the project menu (hero.js) and the skills inventory (items.js):
   simple meshes with baked colour, era-style smooth shading, and one small sheet of painted textures. */
window.lowpoly = (() => {
  // 4×2 sheet of 32×32 textures; soft ones are also smooth-shaded, the way characters were on PS1
  const TILES = ['worn', 'cloth', 'scales', 'skin', 'metal', 'rock', 'plain', 'wood'], SOFT = [1, 2, 3];
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255 * (h[7] ? 1.7 : 1));   // a trailing '!' glows
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
  const sub = (a, b) => a.map((v, i) => v - b[i]);
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  function mesh(paint = {}, fine) {   // paint: colour -> texture name; fine: rounded limbs, bevelled edges, many more polygons
    const data = [], colors = {};
    const place = ({ s = [1, 1, 1], rx = 0, ry = 0, rz = 0, t = [0, 0, 0] } = {}) => p => {
      let [x, y, z] = [p[0] * s[0], p[1] * s[1], p[2] * s[2]];
      [y, z] = [y * Math.cos(rx) - z * Math.sin(rx), y * Math.sin(rx) + z * Math.cos(rx)];
      [x, z] = [x * Math.cos(ry) + z * Math.sin(ry), z * Math.cos(ry) - x * Math.sin(ry)];
      [x, y] = [x * Math.cos(rz) - y * Math.sin(rz), x * Math.sin(rz) + y * Math.cos(rz)];
      return [x + t[0], y + t[1], z + t[2]];
    };
    function quad(q, color, inside, r = [0, 0, 1, 1]) {   // r: the part of the texture this face shows
      // Newell's method, so a quad pinched to a triangle still gets a normal
      let nx = 0, ny = 0, nz = 0, mx = 0, my = 0, mz = 0;
      for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) & 3]; nx += (a[1] - b[1]) * (a[2] + b[2]); ny += (a[2] - b[2]) * (a[0] + b[0]); nz += (a[0] - b[0]) * (a[1] + b[1]); mx += a[0] / 4; my += a[1] / 4; mz += a[2] / 4; }
      const len = Math.hypot(nx, ny, nz) || 1; if (fine && len < 1e-7) return;
      const sign = (nx * (mx - inside[0]) + ny * (my - inside[1]) + nz * (mz - inside[2]) < 0 ? -1 : 1) / len, c = colors[color] || (colors[color] = rgb(color));
      const tile = TILES.indexOf(color[7] ? 'plain' : paint[color] || 'worn'), tu = tile % 4, tv = tile >> 2;
      for (let k = 0; k < 6; k++) {
        const i = k < 3 ? k : k === 3 ? 0 : k - 2, p = q[i], u = i === 1 || i === 2 ? r[2] : r[0], v = i > 1 ? r[3] : r[1];
        data.push(p[0], p[1], p[2], nx * sign, ny * sign, nz * sign, c[0], c[1], c[2], (tu + (1 + u * 30) / 32) / 4, (tv + (1 + v * 30) / 32) / 2);
      }
    }
    const api = {
      data,
      box(w, h, d, color, at) {
        const f = place(at), c = f([0, 0, 0]), [x, y, z] = [w / 2, h / 2, d / 2];
        [[[-x, -y, z], [x, -y, z], [x, y, z], [-x, y, z]], [[-x, -y, -z], [x, -y, -z], [x, y, -z], [-x, y, -z]],
         [[-x, y, -z], [x, y, -z], [x, y, z], [-x, y, z]], [[-x, -y, -z], [x, -y, -z], [x, -y, z], [-x, -y, z]],
         [[x, -y, -z], [x, y, -z], [x, y, z], [x, -y, z]], [[-x, -y, -z], [-x, y, -z], [-x, y, z], [-x, -y, z]]]
          .forEach(q => quad(q.map(f), color, c));
        return api;
      },
      lathe(profile, seg, color, at) {        // colour may be a function of (ring, segment)
        const f = place(at), ys = profile.map(p => p[1]), c = f([0, (Math.min(...ys) + Math.max(...ys)) / 2, 0]);
        const pt = ([r, y], i) => { const a = (i + 0.5) / seg * Math.PI * 2; return f([Math.sin(a) * r, y, Math.cos(a) * r]); };
        for (let k = 0; k < profile.length - 1; k++) for (let i = 0; i < seg; i++)
          quad([pt(profile[k], i), pt(profile[k], i + 1), pt(profile[k + 1], i + 1), pt(profile[k + 1], i)], typeof color === 'function' ? color(k, i) : color, c);
        return api;
      }
    };
    // tapered block between two points; w0/w1 are the end widths, depth is relative to width
    api.limb = (a, b, w0, w1, color, depth = 1) => {
      const d = unit(sub(b, a)), side = unit(cross(d, Math.abs(d[2]) < 0.8 ? [0, 0, 1] : [0, 1, 0])), other = cross(side, d);
      const ring = (p, w) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => p.map((v, k) => v + side[k] * i * w / 2 + other[k] * j * w * depth / 2));
      const p = ring(a, w0), q = ring(b, w1), mid = a.map((v, k) => (v + b[k]) / 2);
      [0, 1, 2, 3].forEach(i => quad([p[i], p[(i + 1) % 4], q[(i + 1) % 4], q[i]], color, mid));
      quad(p, color, mid); quad(q, color, mid);
      return api;
    };
    // flat plate between two outlines, for the curved blade
    api.strip = (l, r, z, d, color) => {
      for (let i = 0; i < l.length - 1; i++) {
        const o = [l[i], r[i], r[i + 1], l[i + 1]], at = k => o.map(p => [...p, z + k * d / 2]), f = at(1), g = at(-1);
        const mid = [0, 1].map(k => (o[0][k] + o[1][k] + o[2][k] + o[3][k]) / 4).concat(z);
        quad(f, color, mid); quad(g, color, mid);
        quad([f[0], f[3], g[3], g[0]], color, mid); quad([f[1], f[2], g[2], g[1]], color, mid);
      }
      return api;
    };
    if (fine) refine(api, place, quad, color => TILES.indexOf(color[7] ? 'plain' : paint[color] || 'worn'));
    return api;
  }

  // PS2-era versions of the same shapes
  function refine(api, place, quad, tile) {
    const soft = c => SOFT.includes(tile(c)), smooth = c => soft(c) || !!c[7], lathe = api.lathe;
    const lerp = (a, b, t) => a + (b - a) * t;
    // rings of points joined into a skin; u runs twice round the texture, v once along it
    const skin = (rings, color, mid) => {
      const n = rings[0].length, half = n / 2;
      for (let k = 0; k < rings.length - 1; k++) for (let i = 0; i < n; i++) {
        const u = (i % half) / half, v = k / (rings.length - 1);
        quad([rings[k][i], rings[k][(i + 1) % n], rings[k + 1][(i + 1) % n], rings[k + 1][i]], color, mid, [u, v, u + 1 / half, v + 1 / (rings.length - 1)]);
      }
    };
    api.box = (w, h, d, color, at) => {
      const f = place(at), c = f([0, 0, 0]), half = [w / 2, h / 2, d / 2], b = Math.min(...half) * (soft(color) ? 0.92 : 0.26);
      const cuts = half.map(e => (soft(color) ? [0, 0.12, 0.4, 1] : [0, 1]).flatMap(t => [-e + b * t, e - b * t]).sort((p, q) => p - q));
      const round = p => { const inner = p.map((v, i) => Math.max(b - half[i], Math.min(half[i] - b, v))), o = unit(sub(p, inner)); return f(inner.map((v, i) => v + o[i] * b)); };
      for (let axis = 0; axis < 3; axis++) for (const side of [-1, 1]) {
        const [m, n] = [(axis + 1) % 3, (axis + 2) % 3], P = (i, j) => { const p = []; p[axis] = side * half[axis]; p[m] = cuts[m][i]; p[n] = cuts[n][j]; return round(p); };
        const U = (k, i) => (cuts[k][i] + half[k]) / (2 * half[k]);
        for (let i = 0; i < cuts[m].length - 1; i++) for (let j = 0; j < cuts[n].length - 1; j++)
          quad([P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)], color, c, [U(m, i), U(n, j), U(m, i + 1), U(n, j + 1)]);
      }
      return api;
    };
    api.limb = (a, b, w0, w1, color, depth = 1) => {
      const d = unit(sub(b, a)), side = unit(cross(d, Math.abs(d[2]) < 0.8 ? [0, 0, 1] : [0, 1, 0])), other = cross(side, d), mid = a.map((v, k) => (v + b[k]) / 2), len = Math.hypot(...sub(b, a));
      const ring = (along, w, shape) => shape.map(([x, y]) => a.map((v, k) => v + d[k] * along + side[k] * x * w / 2 + other[k] * y * w * depth / 2));
      if (soft(color)) {      // a rounded, slightly swelling limb with domed ends, so joints blend
        const shape = Array.from({ length: 16 }, (_, i) => { const t = i / 16 * Math.PI * 2, e = v => Math.sign(v) * Math.abs(v) ** 0.82 * 1.09; return [e(Math.cos(t)), e(Math.sin(t))]; }), rings = [];
        const cap = w => w * Math.min(1, depth) * 0.42;
        for (let j = 0; j < 4; j++) { const t = j / 4 * Math.PI / 2; rings.push(ring(-cap(w0) * Math.cos(t), Math.max(0.001, w0 * Math.sin(t)), shape)); }
        for (let j = 0; j <= 6; j++) rings.push(ring(len * j / 6, lerp(w0, w1, j / 6) * (1 + 0.07 * Math.sin(j / 6 * Math.PI)), shape));
        for (let j = 3; j >= 0; j--) { const t = j / 4 * Math.PI / 2; rings.push(ring(len + cap(w1) * Math.cos(t), Math.max(0.001, w1 * Math.sin(t)), shape)); }
        skin(rings, color, mid);
      } else {                // a bevelled bar
        const q = 0.72, shape = [[-1, -q], [-q, -1], [q, -1], [1, -q], [1, q], [q, 1], [-q, 1], [-1, q]], e = Math.min(len * 0.2, Math.min(w0, w1) * depth * 0.14);
        const rings = [ring(0, w0 * 0.8, shape), ring(e, lerp(w0, w1, e / len), shape), ring(len - e, lerp(w1, w0, e / len), shape), ring(len, w1 * 0.8, shape)];
        skin(rings, color, mid);
        [[rings[0], a], [rings[3], b]].forEach(([r, c]) => r.forEach((p, i) => quad([c, p, r[(i + 1) % 8], r[(i + 1) % 8]], color, mid, [0.3, 0.3, 0.7, 0.7])));
      }
      return api;
    };
    api.lathe = (profile, seg, color, at) => {
      if (seg < 7) return lathe(profile, seg, color, at);      // spikes, gems and arrows keep their few sides
      const f = place(at), ys = profile.map(p => p[1]), c = f([0, (Math.min(...ys) + Math.max(...ys)) / 2, 0]), at0 = typeof color === 'function' ? color(0, 0) : color, S = seg * 4, sub4 = smooth(at0) ? 4 : 1;
      const P = k => profile[Math.max(0, Math.min(profile.length - 1, k))], line = [];
      for (let k = 0; k < profile.length - 1; k++) for (let j = 0; j < sub4; j++) {      // a curve through the outline's points
        const t = j / sub4; line.push([0, 1].map(i => { const [a, b, g, h] = [P(k - 1)[i], P(k)[i], P(k + 1)[i], P(k + 2)[i]]; const v = sub4 === 1 ? b : 0.5 * (2 * b + (g - a) * t + (2 * a - 5 * b + 4 * g - h) * t * t + (3 * b - a - 3 * g + h) * t ** 3); return i ? v : Math.max(0, v); }));
      }
      line.push(P(profile.length - 1));
      const pt = ([r, y], i) => { const a = (i / 4 + 0.5) / seg * Math.PI * 2; return f([Math.sin(a) * r, y, Math.cos(a) * r]); };
      for (let k = 0; k < line.length - 1; k++) for (let i = 0; i < S; i++) {
        const u = i % 8 / 8, v = k / (line.length - 1);
        quad([pt(line[k], i), pt(line[k], i + 1), pt(line[k + 1], i + 1), pt(line[k + 1], i)], typeof color === 'function' ? color(Math.floor(k / sub4), smooth(at0) ? Math.floor(i / 4) : 0) : color, c, [u, v, u + 1 / 8, v + 1 / (line.length - 1)]);
      }
      return api;
    };
  }

  const tileOf = (d, i) => Math.floor(d[i + 9] * 4) + 4 * Math.floor(d[i + 10] * 2);
  // average the normals of touching faces, then darken towards the feet like baked vertex lighting
  // the same for the fine models: far more points, so it works on plain numbers
  function finishFine(data) {
    const count = data.length / 11, out = new Float32Array(data), next = new Int32Array(count), first = new Map(), area = new Float32Array(count), soft = new Uint8Array(count), tiles = new Uint8Array(count);
    let lo = Infinity, hi = -Infinity;
    for (let v = 0; v < count; v++) {
      const i = v * 11, key = (Math.round(data[i] * 500) + 4096) * 67108864 + (Math.round(data[i + 1] * 500) + 4096) * 8192 + Math.round(data[i + 2] * 500) + 4096, seen = first.get(key);
      next[v] = seen === undefined ? -1 : seen; first.set(key, v);
      if (data[i + 1] < lo) lo = data[i + 1]; if (data[i + 1] > hi) hi = data[i + 1];
      tiles[v] = tileOf(data, i); soft[v] = SOFT.includes(tiles[v]) ? 1 : 0;
      if (v % 3 === 0) {       // big faces count more, so flat sides stay flat and only the bevels curve
        const ax = data[i + 11] - data[i], ay = data[i + 12] - data[i + 1], az = data[i + 13] - data[i + 2], bx = data[i + 22] - data[i], by = data[i + 23] - data[i + 1], bz = data[i + 24] - data[i + 2];
        area[v] = area[v + 1] = area[v + 2] = Math.hypot(ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx) + 1e-9;
      }
    }
    const group = [];
    for (const head of first.values()) {
      group.length = 0; for (let v = head; v >= 0; v = next[v]) group.push(v);
      for (const v of group) {
        const i = v * 11, nx = data[i + 3], ny = data[i + 4], nz = data[i + 5], limit = soft[v] ? -0.2 : 0.55; let sx = 0, sy = 0, sz = 0;
        for (const w of group) { const j = w * 11, ox = data[j + 3], oy = data[j + 4], oz = data[j + 5]; if (soft[w] === soft[v] && nx * ox + ny * oy + nz * oz > limit) { const a = area[w]; sx += ox * a; sy += oy * a; sz += oz * a; } }
        const l = Math.hypot(sx, sy, sz) || 1; out[i + 3] = sx / l; out[i + 4] = sy / l; out[i + 5] = sz / l;
        if (tiles[v] !== 6) { const s = 0.74 + 0.3 * Math.min(1, (data[i + 1] - lo) / (hi - lo) / 0.6); out[i + 6] *= s; out[i + 7] *= s; out[i + 8] *= s; }
      }
    }
    return out;
  }
  function finish(data, fine) {
    if (fine) return finishFine(data);
    const at = new Map(), out = data.slice();
    let lo = Infinity, hi = -Infinity;
    for (let i = 0; i < data.length; i += 11) {
      const key = [0, 1, 2].map(k => Math.round(data[i + k] * 500)).join();
      if (!at.has(key)) at.set(key, []);
      at.get(key).push(i); lo = Math.min(lo, data[i + 1]); hi = Math.max(hi, data[i + 1]);
    }
    for (const group of at.values()) for (const i of group) {
      const n = data.slice(i + 3, i + 6), soft = SOFT.includes(tileOf(data, i)), sum = [0, 0, 0];
      for (const j of group) {
        const o = data.slice(j + 3, j + 6);
        if (SOFT.includes(tileOf(data, j)) === soft && dot(n, o) > (soft ? -0.2 : 0.7)) o.forEach((v, k) => { sum[k] += v; });
      }
      unit(sum).forEach((v, k) => { out[i + 3 + k] = v; });
      if (tileOf(data, i) !== 6) { const s = 0.74 + 0.3 * Math.min(1, (data[i + 1] - lo) / (hi - lo) / 0.6); for (let k = 6; k < 9; k++) out[i + k] *= s; }
    }
    return out;
  }

  function texture(gl) {
    let seed = 9; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const px = new Uint8Array(128 * 64), wave = (x, k) => Math.sin(x / 32 * Math.PI * 2 * k);
    const paint = [
      (x, y, e) => 140 + rnd() * 42 + (e === 0 ? -110 : e === 1 ? 55 : 0) + ((x * 3 + y) % 23 === 0 ? 40 : 0),
      (x, y) => 140 + rnd() * 34 + wave(x + 5 * wave(y, 1), 2) * 44 + ((x + y) % 4 === 0 ? -26 : 0),
      (x, y) => { const row = y >> 3, u = (x + (row & 1) * 4) % 8 - 3.5, v = y % 8, r = Math.hypot(u, v - 1); return r > 5.2 ? 40 : 215 - r * 20 + rnd() * 26; },
      (x, y) => 158 + rnd() * 26 + wave(x, 1) * wave(y, 1) * 26,
      (x, y, e) => 150 + (y * 37 % 11) * 6 + rnd() * 16 + (e === 0 ? -50 : 0) + (x > 7 && x < 13 ? 45 : 0),
      (x, y) => 110 + rnd() * 80 + wave(x + 3 * wave(y, 2), 1) * 34 + ((x * 5 + y * 9) % 29 === 0 ? -80 : 0),
      () => 158,
      (x, y) => 130 + wave(x + 2 * wave(y, 1), 4) * 48 + rnd() * 26
    ];
    for (let t = 0; t < 8; t++) for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++)
      px[((t >> 2) * 32 + y) * 128 + (t % 4) * 32 + x] = Math.max(0, Math.min(255, paint[t](x, y, Math.min(x, y, 31 - x, 31 - y))));
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, 128, 64, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, px);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  }

  // the same eight materials at four times the size, painted softly and filtered
  let sheet = null;
  function paintSheet(N) {
    const px = new Uint8Array(N * 4 * N * 2), TAU = Math.PI * 2;
    const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
    const maps = {}, at = (m, x, y) => m[((y * N) & (N - 1)) * N + ((x * N) & (N - 1))];
    for (const n of [4, 8, 16, 32, 64]) {        // smooth random fields, each worked out once and then only looked up
      const m = maps[n] = new Float32Array(N * N), g = new Float32Array(n * n); for (let k = 0; k < n * n; k++) g[k] = hash(k % n, (k / n) | 0);
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const X = x * n / N, Y = y * n / N, i = X | 0, j = Y | 0, a = X - i, b = Y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), i1 = (i + 1) % n, j1 = (j + 1) % n;
        m[y * N + x] = (g[j * n + i] * (1 - u) + g[j * n + i1] * u) * (1 - v) + (g[j1 * n + i] * (1 - u) + g[j1 * n + i1] * u) * v;
      }
    }
    const soft = maps[4].map((v, k) => v * 0.5 + maps[8][k] * 0.28 + maps[16][k] * 0.14 + maps[32][k] * 0.08);
    const noise = (x, y, n) => at(maps[n], x, y), cloud = (x, y) => at(soft, x, y);
    const paint = [
      (x, y, e) => 96 + cloud(x, y) * 108 + (noise(x, y, 64) - 0.5) * 34 - Math.max(0, 0.07 - e) * 700 - (noise(x, y, 8) > 0.74 ? 26 : 0),
      (x, y) => { const f = Math.sin((x * 1.5 + y * 0.8 + cloud(x, y) * 0.9) * TAU); return 118 + f * Math.abs(f) * 24 + cloud(y, x) * 62 + ((x * N + y * N) % 4 < 1 ? -12 : 0) + (noise(x, y, 64) - 0.5) * 16; },
      (x, y) => { const r = y * 8, row = Math.floor(r), u = (x * 8 + (row & 1) / 2) % 1 - 0.5, v = r - row, d = Math.hypot(u * 1.05, v - 0.18); return d > 0.72 ? 78 : 196 - d * 105 + noise(x, y, 32) * 16; },
      (x, y) => 132 + cloud(x, y) * 62 + (noise(x, y, 64) - 0.5) * 16,
      (x, y, e) => 112 + noise(x, y * 0.125, 64) * 34 + cloud(x, y) * 66 + (Math.abs(noise(x, y, 16) - 0.5) < 0.012 ? 40 : 0) - Math.max(0, 0.04 - e) * 900,
      (x, y) => { const c = cloud(x, y); return 88 + c * 120 - (Math.abs(noise(x, y, 8) - 0.5) < 0.025 ? 34 : 0); },
      () => 158,
      (x, y) => 108 + Math.sin((x + cloud(x, y) * 0.5) * TAU * 5) * 30 + noise(x, y, 64) * 34 + cloud(y, x) * 24
    ];
    for (let t = 0; t < 8; t++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++)
      px[((t >> 2) * N + y) * N * 4 + (t % 4) * N + x] = Math.max(0, Math.min(255, paint[t](x / N, y / N, Math.min(x, y, N - 1 - x, N - 1 - y) / N)));
    return px;
  }
  function fineTexture(gl) {
    const N = 128, px = sheet || (sheet = paintSheet(N));
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, N * 4, N * 2, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, px);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  // smooth lighting shared by every model: key, sky and fill light, highlights by material, a fake reflection on metal, a coloured rim
  const LIT = `
    vec3 lit(vec3 color, float paint, vec2 uv, vec3 n, vec3 v, vec3 mood){
      vec3 l = normalize(vec3(-.55, .75, .6)), base = color * (.34 + .98 * paint);
      base = mix(vec3(dot(base, vec3(.3, .59, .11))), base, .84);                      // slightly muted, like the era's palettes
      if (max(color.r, max(color.g, color.b)) > 1.05) return color * (.62 + .5 * max(dot(n, v), 0.));      // lamps, screens and energy
      vec2 cell = floor(uv * vec2(4., 2.)); float id = cell.x + cell.y * 4.;
      float gloss = id < .5 ? .10 : id < 1.5 ? .07 : id < 2.5 ? .42 : id < 3.5 ? .20 : id < 4.5 ? .85 : id < 5.5 ? .05 : id < 6.5 ? .45 : .14, metal = id > 3.5 && id < 4.5 ? 1. : 0.;
      float key = max((dot(n, l) + .18) / 1.18, 0.), fill = max(dot(n, normalize(vec3(.8, .1, .3))), 0.), edge = pow(1. - max(dot(n, v), 0.), 3.);
      vec3 c = base * (mix(vec3(.17, .17, .23), vec3(.40, .42, .49), n.y * .5 + .5) + vec3(.98, .92, .79) * key + vec3(.14, .17, .26) * fill);
      vec3 r = reflect(-v, n), sky = mix(vec3(.10, .11, .15), vec3(.95, .98, 1.05), smoothstep(-.1, .6, r.y + .25 * r.x));
      c = mix(c, base * sky * 1.5 + sky * .10, metal * .55);
      c += gloss * pow(max(dot(n, normalize(l + v)), 0.), mix(18., 60., gloss)) * vec3(1., .96, .88);
      return c + edge * (.4 + .6 * max(n.y, 0.)) * mood * .42;
    }`;
  const ATTRS = ['aPos', 'aNormal', 'aColor', 'aUv'];
  function program(gl, v, f) {
    const p = gl.createProgram();
    [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(([type, src]) => {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    });
    ATTRS.forEach((n, i) => gl.bindAttribLocation(p, i, n));
    gl.linkProgram(p);
    const u = {};
    for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i--;) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); }
    ATTRS.forEach((_, i) => gl.enableVertexAttribArray(i));
    return { p, u };
  }
  const upload = (gl, data) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW); return { b, n: data.length / 11 }; };
  function render(gl, m) {
    gl.bindBuffer(gl.ARRAY_BUFFER, m.b);
    [[3, 0], [3, 12], [3, 24], [2, 36]].forEach(([n, o], i) => gl.vertexAttribPointer(i, n, gl.FLOAT, false, 44, o));
    gl.drawArrays(gl.TRIANGLES, 0, m.n);
  }
  return { mesh, finish, texture, fineTexture, LIT, program, upload, render };
})();
