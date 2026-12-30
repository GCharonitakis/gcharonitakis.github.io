/* Client feedback as a dialogue box, and the turning terrain map on the mission briefing.
   Without JavaScript every quote is simply listed. */
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const whileVisible = (el, frame) => {           // calls frame(seconds) only while el is on screen
  let raf = 0, last = 0;
  const loop = now => { frame(Math.min(0.05, (now - last) / 1000)); last = now; raf = requestAnimationFrame(loop); };
  new IntersectionObserver(([e]) => { cancelAnimationFrame(raf); if (e.isIntersecting) { last = performance.now(); raf = requestAnimationFrame(loop); } }).observe(el);
};

/* ---------- client feedback ---------- */
(() => {
  const list = document.querySelector('.quotes');
  const quotes = [...list.children].map(q => ({ text: q.querySelector('p').textContent, who: q.querySelector('cite').textContent.replace(/^—\s*/, '') }));
  const speakers = [...new Set(quotes.map(q => q.who))];
  const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  const button = (cls, text, act) => { const b = make('button', cls, text); b.type = 'button'; b.addEventListener('click', act); return b; };

  const talk = make('div', 'talk'), face = make('div', 'talk-face'), box = make('div', 'talk-box');
  const name = make('h3'), text = make('p', 'talk-text'), said = make('span'), rest = make('span', 'unsaid'), bar = make('div', 'talk-bar'), picks = make('div', 'talk-picks');
  text.append(said, rest); text.setAttribute('aria-hidden', 'true');
  const spoken = make('p', 'talk-spoken'); spoken.setAttribute('aria-live', 'polite');   // screen readers get the whole quote once, not letter by letter
  const portrait = make('canvas'); portrait.width = portrait.height = 392; portrait.setAttribute('aria-hidden', 'true');
  if (window.paintModel) face.append(portrait); else face.hidden = true;

  let at = 0, shown = 0, time = 0;
  const write = () => { const t = quotes[at].text, n = Math.floor(shown); said.textContent = t.slice(0, n); rest.textContent = t.slice(n); talk.classList.toggle('done', n >= t.length); };
  const draw = () => window.paintModel && window.paintModel('client' + speakers.indexOf(quotes[at].who) % 6, portrait, Math.sin(time * 0.8) * 0.35 + 0.25);
  function show(i) {
    at = (i + quotes.length) % quotes.length; shown = calm ? 1e4 : 0;
    spoken.textContent = quotes[at].text; name.textContent = quotes[at].who; [...picks.children].forEach((b, k) => b.setAttribute('aria-current', k === at));
    write(); draw();
  }
  // like in the games: the first press finishes the line, the next one moves on
  const next = button('key talk-next', 'Next ▶', () => { if (shown < quotes[at].text.length) { shown = 1e4; write(); } else show(at + 1); });
  quotes.forEach((q, i) => { const b = button('', i + 1, () => show(i)); b.setAttribute('aria-label', `Quote ${i + 1} of ${quotes.length}: ${q.who}`); picks.append(b); });
  const all = button('key', `Show all ${quotes.length}`, () => {
    const open = talk.hidden = !talk.hidden;
    list.hidden = !open; all.textContent = open ? 'Show one at a time' : `Show all ${quotes.length}`;
    if (open) list.querySelectorAll('.reveal').forEach(q => q.classList.add('in'));
  });
  bar.append(picks, next); box.append(name, text, spoken); talk.append(face, box, bar);
  list.before(talk); list.after(all); all.classList.add('talk-all'); list.hidden = true;
  talk.addEventListener('keydown', e => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!step) return;
    e.preventDefault(); show(at + step); if (picks.contains(document.activeElement)) picks.children[at].focus();
    if (window.sfx) window.sfx('move');
  });

  // keep the box as tall as the longest quote on wide screens, so the page never jumps
  const fit = () => {
    text.style.minHeight = '';
    if (!talk.offsetWidth || innerWidth <= 860) return;
    const keep = [said.textContent, rest.textContent]; let h = 0;
    rest.textContent = ''; quotes.forEach(q => { said.textContent = q.text; h = Math.max(h, text.offsetHeight); });
    [said.textContent, rest.textContent] = keep; text.style.minHeight = h + 'px';
  };
  show(0); fit();
  let width = 0; new ResizeObserver(() => { if (talk.offsetWidth !== width) { width = talk.offsetWidth; fit(); } }).observe(talk);
  document.fonts.ready.then(fit);
  if (!calm) whileVisible(talk, dt => { time += dt; if (shown < quotes[at].text.length) { shown += dt * 110; write(); } draw(); });
})();

/* ---------- mission briefing: a wireframe landscape on a turntable ---------- */
(() => {
  const canvas = document.getElementById('brief-map'), g = canvas.getContext('2d'), N = 16;
  const height = (x, y) => Math.max(0, Math.sin(x * 0.62 + 1) * Math.cos(y * 0.5) * 1.5 + Math.sin(x * 0.27 - y * 0.43) * 1.1 + 0.3);
  let turn = 0.6, scan = 0;
  function draw() {
    const W = canvas.width, H = canvas.height, c = Math.cos(turn), s = Math.sin(turn), S = Math.min(W / 23, H / 13);
    const dot = (i, j) => { const x = i - N / 2, y = j - N / 2; return [Math.round(W / 2 + (x * c - y * s) * S), Math.round(H * 0.6 + (x * s + y * c) * S * 0.5 - height(i, j) * S * 1.1)]; };
    g.fillStyle = '#0B1014'; g.fillRect(0, 0, W, H); g.lineWidth = 1;
    const p = []; for (let i = 0; i <= N; i++) p.push(Array.from({ length: N + 1 }, (_, j) => dot(i, j)));
    for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) {
      const near = Math.max(0, 1 - Math.abs(j - scan) / 2.5), up = height(i, j) / 2.6;
      g.strokeStyle = near > 0.05 ? `rgba(255,226,110,${0.45 + near * 0.55})` : `rgba(242,208,60,${0.2 + up * 0.4})`;
      g.beginPath();
      if (i < N) { g.moveTo(...p[i][j]); g.lineTo(...p[i + 1][j]); }
      if (j < N) { g.moveTo(...p[i][j]); g.lineTo(...p[i][j + 1]); }
      g.stroke();
    }
  }
  const size = () => { canvas.width = Math.max(1, canvas.clientWidth >> 1); canvas.height = Math.max(1, canvas.clientHeight >> 1); draw(); };
  new ResizeObserver(size).observe(canvas); size();
  if (!calm) whileVisible(canvas, dt => { turn += dt * 0.18; scan = (scan + dt * 5) % (N + 8); draw(); });
})();

/* ---------- the speakers next to the three quotes at the top of the feedback ---------- */
(() => {
  const faces = [...document.querySelectorAll('.npc')]; let time = 0;
  faces.forEach(f => { f.width = f.height = 168; });
  if (!window.paintModel) { faces.forEach(f => { f.hidden = true; }); return; }
  const draw = () => faces.forEach((f, i) => window.paintModel(f.dataset.npc, f, Math.sin(time * 0.8 + i * 1.3) * 0.35 + 0.25));
  draw(); if (!calm) whileVisible(document.querySelector('.trust'), dt => { time += dt; draw(); });
})();
