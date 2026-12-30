/* The Projects shelf: turns the five links into tabs that show one project's details at a time.
   Without JavaScript the links stay links and all five projects are listed. */
(() => {
  const section = document.getElementById('projects'), shelf = section.querySelector('.shelf'), details = section.querySelector('.details');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const ids = [], tabs = [], panels = [];

  shelf.setAttribute('role', 'tablist'); shelf.setAttribute('aria-label', 'Projects');
  shelf.querySelectorAll('.case').forEach(link => {
    const id = link.hash.slice(1), tab = document.createElement('button'), panel = document.getElementById(id);
    tab.type = 'button'; tab.className = 'case'; tab.id = 'tab-' + id;
    tab.setAttribute('role', 'tab'); tab.setAttribute('aria-controls', id);
    tab.append(...link.childNodes); link.replaceWith(tab);
    panel.setAttribute('role', 'tabpanel'); panel.setAttribute('aria-labelledby', tab.id); panel.tabIndex = 0;
    ids.push(id); tabs.push(tab); panels.push(panel);
  });
  details.classList.add('tabs');
  const plate = section.querySelector('.shelf-name'); plate.hidden = false;   // phones: names the chosen game under the boxes

  // a refresh starts again with the first project; only a link that is opened or shared leads to a certain one
  const arrival = performance.getEntriesByType('navigation')[0], clean = () => history.replaceState(null, '', location.pathname + location.search);
  let current = -1;
  const linked = () => ids.indexOf(location.hash.slice(1));   // the project named in the address, or -1

  if (arrival && arrival.type === 'reload' && linked() >= 0) { clean(); history.scrollRestoration = 'auto'; }

  function select(i) {
    if (i === current) return;
    const old = panels[current], refocus = old && old.contains(document.activeElement);
    if (old) old.querySelectorAll('.video-frame iframe, .video-frame video').forEach(f => f.replaceWith(f.facade));   // stops the trailer
    tabs.forEach((t, k) => { t.setAttribute('aria-selected', k === i); t.tabIndex = k === i ? 0 : -1; });
    panels.forEach((p, k) => { p.classList.toggle('on', k === i); });
    current = i;
    plate.textContent = tabs[i].querySelector('.case-name').textContent;
    plate.style.setProperty('--pop', getComputedStyle(panels[i]).getPropertyValue('--pop'));
    if (window.turnModels) window.turnModels(i);
    if (refocus) tabs[i].focus({ preventScroll: true });
  }
  const reveal = behavior => { shelf.classList.add('in'); section.scrollIntoView({ behavior }); };

  // Project entries in the history scroll to the shelf themselves; every other entry keeps the browser's own scroll position
  const ownScroll = () => { history.scrollRestoration = linked() < 0 ? 'auto' : 'manual'; };
  function address(i, replace) {
    if (linked() === i) return;
    if (!replace && linked() < 0) history.replaceState({ project: ids[current] }, '');   // so Back finds the same project here
    history[replace ? 'replaceState' : 'pushState'](null, '', '#' + ids[i]);
    ownScroll();
  }
  function open(i, behavior) {
    address(i); select(i); reveal(behavior); tabs[i].focus({ preventScroll: true });
  }
  window.showProject = i => { if (section.querySelector('.viewing')) address(i, true); select(i); };   // hero.js, when a 3D model is chosen
  window.projectClosed = () => { if (linked() >= 0) { clean(); ownScroll(); } };
  window.projectShown = () => current;

  tabs.forEach((tab, i) => tab.addEventListener('click', () => { address(i); select(i); }));
  shelf.addEventListener('keydown', e => {
    const to = { ArrowLeft: current - 1, ArrowRight: current + 1, Home: 0, End: tabs.length - 1 }[e.key];
    if (to === undefined || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
    e.preventDefault();
    const i = (to + tabs.length) % tabs.length;
    address(i, true); select(i); tabs[i].focus({ preventScroll: true });   // replaces the address, so Back is not filled with key presses
    if (window.sfx) window.sfx('move');
  });

  // screenshots open larger on top of the page; without this script they are plain links to the image
  const viewer = document.createElement('dialog'), shot = document.createElement('img'), close = document.createElement('button');
  viewer.className = 'viewer'; viewer.setAttribute('aria-label', 'Screenshot');
  close.type = 'button'; close.className = 'key'; close.textContent = 'Close';
  viewer.append(shot, close); document.body.append(viewer);
  viewer.addEventListener('click', () => viewer.close());
  details.addEventListener('click', e => {
    const a = e.target.closest('.still');
    if (!a || !viewer.showModal || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault(); shot.src = a.href; shot.alt = a.firstElementChild.alt; viewer.showModal();
  });

  // links to a project from elsewhere on the page, such as "Used in" in the skills inventory
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]'), i = a ? ids.indexOf(a.hash.slice(1)) : -1;
    if (i < 0 || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault(); open(i, 'auto');
  });

  // back, forward, or an address typed by hand
  addEventListener('hashchange', () => {
    const i = linked(); ownScroll();
    if (i >= 0) { select(i); reveal('instant'); return; }
    const kept = ids.indexOf((history.state || {}).project);
    if (kept >= 0) select(kept); else if (!location.hash) select(0);
  });

  // arriving on a project link: scroll now and again once everything has loaded, unless the visitor has already moved
  select(Math.max(0, linked()));
  if (linked() >= 0) {
    ownScroll();
    const MOVES = ['wheel', 'touchstart', 'pointerdown', 'keydown'], stop = () => { arrive = () => {}; };
    let arrive = () => reveal('instant');
    MOVES.forEach(n => addEventListener(n, stop, { once: true, passive: true }));
    document.addEventListener('DOMContentLoaded', () => arrive());
    addEventListener('load', () => { arrive(); setTimeout(() => { arrive(); stop(); }, 100); });
  }
})();
