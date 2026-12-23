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
  function mesh(paint = {}) {   // paint: colour -> texture name
    const data = [];
    const place = ({ s = [1, 1, 1], rx = 0, ry = 0, rz = 0, t = [0, 0, 0] } = {}) => p => {
      let [x, y, z] = [p[0] * s[0], p[1] * s[1], p[2] * s[2]];
      [y, z] = [y * Math.cos(rx) - z * Math.sin(rx), y * Math.sin(rx) + z * Math.cos(rx)];
      [x, z] = [x * Math.cos(ry) + z * Math.sin(ry), z * Math.cos(ry) - x * Math.sin(ry)];
      [x, y] = [x * Math.cos(rz) - y * Math.sin(rz), x * Math.sin(rz) + y * Math.cos(rz)];
      return [x + t[0], y + t[1], z + t[2]];
    };
    function quad(q, color, inside) {
      // Newell's method, so a quad pinched to a triangle still gets a normal
      const n = [0, 0, 0];
      q.forEach((a, i) => { const b = q[(i + 1) % 4]; n[0] += (a[1] - b[1]) * (a[2] + b[2]); n[1] += (a[2] - b[2]) * (a[0] + b[0]); n[2] += (a[0] - b[0]) * (a[1] + b[1]); });
      const mid = [0, 1, 2].map(i => (q[0][i] + q[1][i] + q[2][i] + q[3][i]) / 4), len = Math.hypot(...n) || 1;
      const sign = dot(n, sub(mid, inside)) < 0 ? -1 : 1, c = rgb(color), uv = [[0, 0], [1, 0], [1, 1], [0, 1]];
      const tile = TILES.indexOf(color[7] ? 'plain' : paint[color] || 'worn'), sheet = ([a, b]) => [(tile % 4 + (1 + a * 30) / 32) / 4, ((tile >> 2) + (1 + b * 30) / 32) / 2];
      [0, 1, 2, 0, 2, 3].forEach(i => data.push(...q[i], ...n.map(v => v * sign / len), ...c, ...sheet(uv[i])));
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
    return api;
  }

  const tileOf = (d, i) => Math.floor(d[i + 9] * 4) + 4 * Math.floor(d[i + 10] * 2);
  // average the normals of touching faces, then darken towards the feet like baked vertex lighting
  function finish(data) {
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
  return { mesh, finish, texture, program, upload, render };
})();
