// Bodies in Motion — scroll interactions
(() => {
  const body = document.body;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (q, r = document) => r.querySelector(q);
  const $$ = (q, r = document) => [...r.querySelectorAll(q)];
  const clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b);

  const fill = $('.spine-fill'), timeline = $('.timeline'), bar = $('.progress span');
  const yearBox = $('.year-display'), yearNum = $('.year-num'), yearLabel = $('.year-label');
  const navLinks = $$('.topbar nav a'), lens = $('.lens');

  /* ---------- Hero title: words rise in ---------- */
  const h1 = $('.hero h1'); let i = 0;
  [...h1.childNodes].forEach(node => {
    if (node.nodeType === 3 && node.textContent.trim()) {
      const s = document.createElement('span'); s.className = 'w'; s.textContent = node.textContent.trim();
      s.style.animationDelay = (i++ * .18) + 's'; node.replaceWith(s);
    } else if (node.nodeType === 1 && node.tagName !== 'BR') {
      node.classList.add('w'); node.style.animationDelay = (i++ * .18) + 's';
    }
  });

  /* ---------- Image placeholders ---------- */
  $$('.frame img').forEach(img => {
    const f = img.closest('.frame'), mark = () => f.classList.add('missing');
    if (img.complete && img.naturalWidth === 0) mark();
    img.addEventListener('error', mark);
    img.addEventListener('load', () => f.classList.remove('missing'));
  });

  /* ---------- Theme chips built from data-themes ---------- */
  $$('.exhibit').forEach(ex => {
    const ul = document.createElement('ul'); ul.className = 'tags';
    ex.dataset.themes.split(' ').forEach(t => {
      const li = document.createElement('li'); li.textContent = t; li.dataset.lens = t;
      li.title = 'View the whole exhibition through ' + t;
      li.addEventListener('click', () => setLens(t)); ul.appendChild(li);
    });
    const connect = $('.connect', ex);
    connect ? connect.before(ul) : $('.ex-text', ex).appendChild(ul);
  });

  /* ---------- Theme lens ---------- */
  let lensOn = null;
  function setLens(t) {
    lensOn = lensOn === t ? null : t;
    body.classList.toggle('lensing', !!lensOn);
    let n = 0;
    $$('.exhibit').forEach(ex => {
      const has = lensOn && ex.dataset.themes.split(' ').includes(lensOn);
      ex.classList.toggle('dim', !!lensOn && !has); if (has) n++;
    });
    $$('[data-lens]').forEach(b => b.classList.toggle('on', b.dataset.lens === lensOn));
    $('.lens-count').textContent = lensOn ? `${n} of ${$$('.exhibit').length} objects` : '';
  }
  $$('.lens button').forEach(b => b.addEventListener('click', () => setLens(b.dataset.lens)));

  /* ---------- Argument: key phrases ---------- */
  const keys = ['control', 'autonomy,', 'citizenship,', 'protest.', 'resistance.', 'restraint', 'form,'];
  const words = $$('.argue-text span');
  words.forEach(w => { if (keys.includes(w.textContent.toLowerCase())) w.classList.add('key'); });

  /* ---------- Reveal on enter ---------- */
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { threshold: .2 });
  $$('.exhibit, .gallery-head').forEach(el => io.observe(el));

  /* ---------- Chains: each era tells the restraint's story ----------
     gap = space between links (0 = locked), drop = how far links fall/scatter */
  const chainPlans = {
    1: { gap: [0, 0],   drop: [0, 0],  tight: [0, 1] }, // Bound — pulls tighter
    2: { gap: [0, 34],  drop: [0, 1],  tight: [1, 0] }, // Broken, but not gone
    3: { gap: [34, 4],  drop: [1, .15], tight: [0, .6] }, // Re-forged by law
    4: { gap: [4, 90],  drop: [.15, 2.2], tight: [.6, 0] }  // Breaking
  };
  const eras = $$('.era').map(el => ({
    el, from: +el.dataset.from, to: +el.dataset.to,
    count: $('.era-count', el), links: $$('.link', $('.chain', el)), plan: chainPlans[el.dataset.era]
  }));
  const lerp = (a, b, t) => a + (b - a) * t;
  function drawEra(e, p) {
    e.count.textContent = Math.round(lerp(e.from, e.to, p));
    const gap = lerp(e.plan.gap[0], e.plan.gap[1], p), drop = lerp(e.plan.drop[0], e.plan.drop[1], p);
    const tight = lerp(e.plan.tight[0], e.plan.tight[1], p);
    e.links.forEach((l, k) => {
      const x = k * (46 - tight * 4) + k * gap;
      const seed = Math.sin(k * 12.9898) * 43758.5453 % 1;
      const y = drop * (14 + seed * 22) * (k % 2 ? 1 : -.6);
      const r = drop * (seed * 40 - 20);
      l.style.transform = `translate(${x}px, ${y}px) rotate(${r}deg)`;
      l.style.opacity = clamp(1 - Math.max(drop - 1.2, 0) * .7 * (k % 3 ? 1 : .4), .15, 1);
    });
    if (p > .05) e.el.classList.add('in');
  }

  /* ---------- Era tracking ---------- */
  const marks = $$('main [data-year]');
  let current;
  function setEra(el) {
    if (el === current) return; current = el;
    body.dataset.era = el ? el.dataset.era : '0';
    yearBox.classList.toggle('show', !!el);
    if (!el) return;
    yearLabel.textContent = el.dataset.label;
    const y = el.classList.contains('era') ? el.dataset.from : el.dataset.year;
    if (yearNum.textContent !== y) {
      yearNum.textContent = y;
      yearNum.classList.remove('tick'); void yearNum.offsetWidth; yearNum.classList.add('tick');
    }
  }

  const argue = $('.argue'), moves = $('.moves');
  function onScroll() {
    const vh = innerHeight, doc = document.documentElement;
    bar.style.width = (doc.scrollTop / (doc.scrollHeight - vh) * 100) + '%';

    // argument words ink in
    const ar = argue.getBoundingClientRect();
    const ap = reduce ? 1 : clamp((-ar.top) / (ar.height - vh * 1.2));
    const lit = Math.round(ap * words.length);
    words.forEach((w, k) => w.classList.toggle('lit', k < lit));
    if (ap > .9) moves.classList.add('in');

    // spine
    const r = timeline.getBoundingClientRect();
    fill.style.height = clamp((vh * .55 - r.top) / r.height) * 100 + '%';

    // era cards (pinned)
    eras.forEach(e => {
      const b = e.el.getBoundingClientRect();
      if (b.bottom < -vh || b.top > vh * 2) return;
      drawEra(e, reduce ? 1 : clamp(-b.top / (b.height - vh)));
    });

    // ghost years drift
    $$('.gallery').forEach(g => {
      const b = g.getBoundingClientRect();
      if (b.bottom > 0 && b.top < vh) $('.ghost', g).style.setProperty('--py', (b.top * -.25) + 'px');
    });

    // active era
    let active = null;
    for (const m of marks) { if (m.getBoundingClientRect().top < vh * .55) active = m; else break; }
    if (r.bottom < vh * .55) active = null;
    setEra(active);
    lens.classList.toggle('show', r.top < vh * .3 && r.bottom > vh * .7);

    // nav
    let id = null;
    $$('#argument, #statement, .gallery, #conclusion, #works-cited').forEach(s => { if (s.getBoundingClientRect().top < vh * .4) id = s.id; });
    navLinks.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + id));
  }

  let ticking = false;
  addEventListener('scroll', () => { if (!ticking) { requestAnimationFrame(() => { onScroll(); ticking = false; }); ticking = true; } }, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  /* ---------- Spotlight ---------- */
  const spot = $('.spot');
  if (!reduce) addEventListener('pointermove', e => {
    spot.style.setProperty('--mx', e.clientX + 'px'); spot.style.setProperty('--my', e.clientY + 'px');
  }, { passive: true });
})();
