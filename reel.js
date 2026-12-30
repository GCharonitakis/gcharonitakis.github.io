/* First-screen reel: five short, silent gameplay clips in turn.
   The visitor can pick one or pause. Each clip loads only when it is about to play. */
(() => {
  const reel = document.querySelector('.reel'), pause = reel.querySelector('.reel-pause');
  const clips = [...reel.querySelectorAll('video')], picks = [...reel.querySelectorAll('.reel-bar button:not(.key)')];
  let at = 0, timer = 0, on = !matchMedia('(prefers-reduced-motion: reduce)').matches, seen = true;

  const next = () => { if (on && seen) show(at + 1); };
  function run() {
    const v = clips[at]; clearTimeout(timer);
    pause.textContent = on ? 'Pause' : 'Play';
    if (!on || !seen) { v.pause(); return; }
    // if a clip cannot play, its still image stays up for four seconds
    v.play().then(() => { clips[(at + 1) % clips.length].preload = 'auto'; }, e => { if (e.name !== 'AbortError' && v === clips[at]) timer = setTimeout(next, 4000); });
  }
  function show(i) {
    clips[at].pause(); at = i % clips.length;
    if (clips[at].currentTime) clips[at].currentTime = 0;
    clips.forEach((v, k) => v.classList.toggle('on', k === at));
    picks.forEach((p, k) => p.setAttribute('aria-current', k === at));
    run();
  }
  clips.forEach(v => v.addEventListener('ended', next));
  picks.forEach((p, k) => p.addEventListener('click', () => { on = true; show(k); }));
  pause.addEventListener('click', () => { on = !on; run(); });
  new IntersectionObserver(([e]) => { if (seen !== e.isIntersecting) { seen = e.isIntersecting; run(); } }).observe(reel);
  run();
})();
