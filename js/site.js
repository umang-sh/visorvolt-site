// Footage helpers. Clips are short, silent, illustrative loops laid over a poster frame. A clip is fetched only
// when it is about to play, and never with reduced motion or data saver on: then the poster frame stays.
const VV_STILL = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const VV_LITE = !!(navigator.connection && navigator.connection.saveData);
function vvPlay(v) {
  if (!v || VV_STILL || VV_LITE) return;
  if (!v.getAttribute('src')) v.src = v.dataset.src;
  const p = v.play();
  const on = () => v.classList.add('on');
  if (p && p.then) p.then(on).catch(() => {}); else on();
}
function vvPause(v) { if (v && !v.paused) v.pause(); }
// With data saver on, section clips stay as poster frames, so their pause buttons would do nothing: hide them (css/site.css).
if (VV_LITE) document.documentElement.classList.add('no-film');
function vvIdle(fn) {
  const go = () => (window.requestIdleCallback || (f => setTimeout(f, 300)))(fn);
  document.readyState === 'complete' ? go() : window.addEventListener('load', go, { once: true });
}

// Hero: three scenes play in turn. Each one plays its clip and shows its result card.
// The clips start after first paint; the pause button stops the footage and the rotation.
(function () {
  const run = document.getElementById('hero-run');
  if (!run) return;
  const slides = [...run.querySelectorAll('.hs')];
  const vids = slides.map(s => s.querySelector('video'));
  const dotWrap = document.getElementById('hero-dots');
  const capEl = document.getElementById('hero-cap-t');
  const cards = [...document.querySelectorAll('#hero-rc .rc')];
  const pp = document.getElementById('hero-pp');
  if (slides.length < 2 || !dotWrap) return;
  const MS = 7000;
  let cur = 0, timer = null, ready = false, seen = true;
  let stopped = VV_STILL;                      // the visitor's choice (or reduced motion): nothing moves
  let picked = false;                          // the visitor chose a scene with a dot: it stays, its clip keeps playing
  const dots = slides.map((_, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', `Show scene ${i + 1} of ${slides.length}`);
    b.addEventListener('click', () => { picked = true; go(i); hold(); });
    dotWrap.appendChild(b);
    return b;
  });
  function film() {
    vids.forEach((v, n) => { if (n !== cur) vvPause(v); });
    const v = vids[cur];
    if (!v) return;
    if (ready && seen && !stopped && !document.hidden) vvPlay(v); else vvPause(v);
  }
  function go(i) {
    slides[cur].classList.remove('active');
    dots[cur].setAttribute('aria-current', 'false');
    cur = i;
    if (vids[cur] && vids[cur].getAttribute('src')) vids[cur].currentTime = 0;   // a new scene starts from its first frame; a resume does not
    slides[cur].classList.add('active');
    dots[cur].setAttribute('aria-current', 'true');
    if (capEl) capEl.innerHTML = slides[cur].dataset.cap || '';
    cards.forEach((c, n) => c.classList.toggle('is-on', n === cur));
    film();
  }
  function hold() { clearInterval(timer); timer = null; }
  function turn() { hold(); if (!stopped && !picked && seen && !document.hidden) timer = setInterval(() => go((cur + 1) % slides.length), MS); }
  function sync() { turn(); film(); }
  dots[0].setAttribute('aria-current', 'true');
  if (pp) pp.addEventListener('click', () => {
    stopped = !stopped;
    if (!stopped) picked = false;              // pressing play lets the scenes turn again
    pp.setAttribute('aria-pressed', String(stopped));
    pp.setAttribute('aria-label', stopped ? 'Play the footage' : 'Pause the footage');
    sync();
  });
  run.addEventListener('mouseenter', hold);
  run.addEventListener('mouseleave', turn);
  document.addEventListener('visibilitychange', sync);
  if ('IntersectionObserver' in window) new IntersectionObserver(es => { seen = es[es.length - 1].isIntersecting; sync(); }, { threshold: .15 }).observe(run);
  turn();
  vvIdle(() => { ready = true; film(); });
})();

// Section clips: each plays only while it is on screen, and has its own pause button.
(function () {
  const clips = [...document.querySelectorAll('[data-clip]')];
  if (!clips.length || !('IntersectionObserver' in window)) return;
  let ready = false;
  const state = new Map();
  function sync(c) {
    const st = state.get(c);
    if (ready && st.seen && !st.stopped && !document.hidden) vvPlay(st.v); else vvPause(st.v);
  }
  const io = new IntersectionObserver(es => es.forEach(e => { state.get(e.target).seen = e.isIntersecting; sync(e.target); }), { threshold: .35 });
  clips.forEach(c => {
    const st = { v: c.querySelector('video'), seen: false, stopped: VV_STILL };
    state.set(c, st);
    const b = c.querySelector('.clip-pp');
    if (b) b.addEventListener('click', () => {
      st.stopped = !st.stopped;
      b.setAttribute('aria-pressed', String(st.stopped));
      b.setAttribute('aria-label', st.stopped ? 'Play the footage' : 'Pause the footage');
      sync(c);
    });
    io.observe(c);
  });
  document.addEventListener('visibilitychange', () => clips.forEach(sync));
  vvIdle(() => { ready = true; clips.forEach(sync); });
})();

// Hamburger nav
(function () {
  const ham = document.getElementById('nav-hamburger');
  const links = document.getElementById('nav-links');
  if (!ham || !links) return;
  const set = open => {
    links.classList.toggle('open', open);
    ham.classList.toggle('open', open);
    ham.setAttribute('aria-expanded', String(open));
  };
  ham.addEventListener('click', () => set(!links.classList.contains('open')));
  links.querySelectorAll('a').forEach(a => a.addEventListener('click', () => set(false)));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') set(false); });
})();

// In-page links scroll smoothly; nothing else does. A page-wide smooth-scroll rule also slowed scripted jumps and
// scroll restoration, so a fresh load could be caught part-way down the page. Evidence is never animated: every
// figure and chart fill is final from the first paint.
(function () {
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
    const id = decodeURIComponent(a.getAttribute('href').slice(1));
    const to = id && document.getElementById(id);
    if (!to) return;
    e.preventDefault();
    to.scrollIntoView({ behavior: VV_STILL ? 'auto' : 'smooth', block: 'start' });
    history.pushState(null, '', '#' + id);
    // keyboard focus follows the jump, as it does with a plain link (the skip link depends on it)
    if (!to.hasAttribute('tabindex')) to.setAttribute('tabindex', '-1');
    to.focus({ preventScroll: true });
  });
})();

// The story video loads only when asked for, and plays with captions on.
(function () {
  const dlg = document.getElementById('story'), v = document.getElementById('story-v');
  const btns = document.querySelectorAll('[data-story]');
  if (!dlg || !v || !dlg.showModal || !btns.length) return;
  btns.forEach(b => b.addEventListener('click', e => {
    e.preventDefault();
    if (!v.src) v.src = v.dataset.src;
    dlg.showModal();
    if (v.textTracks[0]) v.textTracks[0].mode = 'showing';
    const p = v.play(); if (p && p.catch) p.catch(() => {});
  }));
  dlg.addEventListener('close', () => v.pause());
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
})();
