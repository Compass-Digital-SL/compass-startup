/* Oriel. Everything on the page reads and works without this file;
   it adds the clock, the menu, the product demos and the motion. */
(() => {
  'use strict';

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canAnimate = !calm && window.gsap && window.ScrollTrigger;
  const pad = n => String(n).padStart(2, '0');
  const lerp = (a, b, t) => a + (b - a) * t;

  /* ---------- Smooth scrolling ---------- */
  let lenis = null;
  if (canAnimate && window.Lenis) {
    lenis = new Lenis({ lerp: 0.11 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  const goTo = target => {
    const margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
    const y = Math.max(0, target.getBoundingClientRect().top + scrollY - margin);
    if (lenis) lenis.scrollTo(y, { duration: 1.3 });
    else scrollTo(0, y);
    if (!target.matches('a, button, input')) target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
  };

  document.addEventListener('click', e => {
    const link = e.target.closest('a[href^="#"]');
    if (!link) return;
    const target = document.getElementById(link.hash.slice(1));
    if (!target) return;
    e.preventDefault();
    closeMenu(false);
    if (link.dataset.sim) sim.goTo(+link.dataset.sim);
    history.pushState(null, '', link.hash);
    goTo(target);
  });

  /* ---------- Menu ---------- */
  const menu = $('.menu');
  const menuButton = $('.menu-button');
  const outside = [$('main'), $('.footer'), $('.bar')];

  function openMenu() {
    menu.hidden = false;
    menuButton.setAttribute('aria-expanded', 'true');
    outside.forEach(el => { el.inert = true; });
    document.documentElement.style.overflow = 'hidden';
    if (lenis) lenis.stop();
    $('.menu-close').focus();
  }
  function closeMenu(returnFocus = true) {
    if (menu.hidden) return;
    menu.hidden = true;
    menuButton.setAttribute('aria-expanded', 'false');
    outside.forEach(el => { el.inert = false; });
    document.documentElement.style.overflow = '';
    if (lenis) lenis.start();
    if (returnFocus) menuButton.focus();
  }
  menuButton.addEventListener('click', openMenu);
  $('.menu-close').addEventListener('click', () => closeMenu());
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });
  matchMedia('(min-width: 1101px)').addEventListener('change', e => { if (e.matches) closeMenu(false); });

  /* ---------- The page clock ---------- */
  const bar = $('.bar');
  const clockTime = $('.clock-time');
  const clockWord = $('.clock-word');
  const parts = $$('[data-hour]');
  const navLinks = $$('.links a');
  const words = [[5, 'Night'], [8, 'Dawn'], [12, 'Morning'], [17, 'Afternoon'], [19, 'Low sun'], [20.5, 'Dusk'], [24, 'Night']];
  let queued = false;

  function tick() {
    queued = false;
    const line = 40;
    const tops = parts.map(p => p.getBoundingClientRect().top);
    let i = 0;
    tops.forEach((top, n) => { if (top <= line) i = n; });

    const from = +parts[i].dataset.hour;
    const to = parts[i + 1] ? +parts[i + 1].dataset.hour : from;
    const span = parts[i + 1] ? tops[i + 1] - tops[i] : 1;
    const p = Math.min(1, Math.max(0, (line - tops[i]) / span));
    const hour = lerp(from, to, p) % 24;
    const mins = Math.floor(hour * 6) * 10;
    clockTime.textContent = `${pad(Math.floor(mins / 60) % 24)}:${pad(mins % 60)}`;
    clockWord.textContent = words.find(w => hour < w[0])[1];

    let tone = parts[i].dataset.tone;
    if (tone === 'photo' && scrollY > innerHeight * 0.75) tone = 'night';
    if (tone === 'gold' && canAnimate && p > 0.4 && p < 0.97) tone = 'photo';
    if (bar.dataset.bar !== tone) bar.dataset.bar = tone;
    navLinks.forEach(a => {
      if (a.hash === '#' + parts[i].id) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
  }
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(tick); } };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  tick();

  /* ---------- One building, one day ----------
     Each floor has a daily rhythm: [hour, share of rooms in use]. */
  const sim = (() => {
    const studio = [[0, 0], [7, 0], [8.5, .35], [10, .8], [12.2, .74], [13, .22], [14.2, .78], [17, .6], [18.5, .2], [20, .05], [21, 0], [24, 0]];
    const meeting = [[0, 0], [8.5, 0], [10, .7], [12, .45], [13, .1], [14.5, .65], [17, .25], [18.5, 0], [24, 0]];
    const library = [[0, 0], [8, 0], [9.5, .4], [13, .3], [16, .55], [19, .3], [20.5, 0], [24, 0]];
    const cafe = [[0, 0], [6.4, 0], [8, .6], [9.5, .3], [11.5, .4], [12.7, 1], [14, .35], [17, .25], [19.4, .3], [21, 0], [24, 0]];
    const floors = [['Boardroom', meeting], ['Studio', studio], ['Studio', studio], ['Meeting', meeting], ['Studio', studio], ['Library', library], ['Café', cafe]];
    const story = [
      [5.9, 'The building is asleep. So is everyone else.'], [7.4, 'A few early arrivals. The café opens first.'],
      [9.4, 'People arrive, floor by floor.'], [12, 'The studios are busy. Meetings come and go.'],
      [13.6, 'Lunch. The studios empty and the café fills.'], [17, 'The afternoon settles in.'],
      [18.8, 'People head home at different times.'], [20.6, 'A handful of people are still working.'],
      [23.4, 'Cleaners move down the building, one floor at a time.'], [24, 'The last floor goes dark.']
    ];
    const skies = [[0, 13, 16, 36], [5, 30, 34, 76], [6.5, 141, 143, 184], [8, 188, 203, 226], [13, 207, 220, 234], [17, 220, 208, 196], [18.6, 214, 146, 92], [19.8, 78, 64, 110], [21.2, 23, 26, 56], [24, 13, 16, 36]];

    const root = $('.sim');
    const building = $('.sim-building');
    const range = $('#sim-range');
    const time = $('.sim-time');
    const sky = $('.sim-sky');
    const storyEl = $('.sim-story');
    const play = $('.sim-play');
    const reads = Object.fromEntries($$('[data-read]').map(el => [el.dataset.read, el]));
    const narrow = matchMedia('(max-width: 899px)');
    let mode = 'oriel';
    let rooms = [];
    let frame = 0;

    const at = (keys, h) => {
      const i = Math.max(1, keys.findIndex(k => k[0] >= h));
      const a = keys[i - 1], b = keys[i];
      const t = (h - a[0]) / (b[0] - a[0]);
      return a.slice(1).map((v, n) => lerp(v, b[n + 1], t));
    };
    const noise = (a, b) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };

    function build() {
      const columns = narrow.matches ? 9 : 18;
      building.textContent = '';
      rooms = [];
      floors.forEach(([name, rhythm], f) => {
        const floor = document.createElement('div');
        floor.className = 'floor';
        floor.innerHTML = `<span class="floor-name">${name}</span><div class="floor-rooms"></div>`;
        for (let c = 0; c < columns; c++) {
          const el = document.createElement('i');
          el.className = 'room';
          el.style.setProperty('--p', `${28 + noise(c, f + 9) * 44}%`);
          floor.lastChild.append(el);
          // Even spread of thresholds, shuffled, so counts track the rhythm
          rooms.push({ el, f, c, rhythm, threshold: noise(f + 1, c + 1), x: c / columns });
        }
        building.append(floor);
      });
    }

    function draw() {
      const mins = +range.value;
      const h = mins / 60;
      let used = 0, lit = 0, waste = 0;
      const cleaning = (h - 20.6) / 2.8 * floors.length;
      for (const r of rooms) {
        const cleaner = cleaning >= 0 && Math.floor(cleaning) === r.f && Math.abs(cleaning % 1 - r.x) < .12;
        const isUsed = cleaner || at(r.rhythm, h)[0] > r.threshold;
        const isLit = mode === 'timer' ? h >= 6 && h < 21 : isUsed;
        used += isUsed; lit += isLit; waste += isLit && !isUsed;
        r.el.classList.toggle('used', isUsed);
        r.el.classList.toggle('lit', isLit);
      }
      const rgb = at(skies, h).map(Math.round);
      sky.style.setProperty('--sky', `rgb(${rgb})`);
      sky.style.setProperty('--glass', `rgb(${rgb.map((v, i) => Math.round(v * .42 + [14, 18, 34][i]))})`);
      const label = `${pad(Math.floor(h))}:${pad(mins % 60)}`;
      const line = story.find(s => h < s[0])[1];
      time.textContent = label;
      storyEl.textContent = line;
      reads.used.textContent = `${used} of ${rooms.length}`;
      reads.lit.textContent = `${lit} of ${rooms.length}`;
      reads.waste.textContent = waste;
      range.setAttribute('aria-valuetext', `${label}. ${line} ${lit} rooms lit, ${waste} for nobody.`);
    }

    function stop() {
      cancelAnimationFrame(frame);
      frame = 0;
      play.classList.remove('playing');
      play.setAttribute('aria-label', 'Play the day');
    }
    function start() {
      if (+range.value >= 1430) range.value = 300;
      let minute = +range.value, last = performance.now();
      play.classList.add('playing');
      play.setAttribute('aria-label', 'Pause the day');
      const step = now => {
        minute += Math.min(100, now - last) * .075;
        last = now;
        const next = Math.min(1430, Math.floor(minute / 10) * 10);
        if (next !== +range.value) { range.value = next; draw(); }
        if (next >= 1430) return stop();
        frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    }

    play.addEventListener('click', () => frame ? stop() : start());
    range.addEventListener('input', () => { stop(); draw(); });
    $$('.modes button').forEach(b => b.addEventListener('click', () => {
      mode = b.dataset.mode;
      $$('.modes button').forEach(o => o.setAttribute('aria-pressed', String(o === b)));
      draw();
    }));
    narrow.addEventListener('change', () => { build(); draw(); });
    new IntersectionObserver(([e]) => { if (!e.isIntersecting && frame) stop(); }).observe(root);
    build();
    draw();

    return { goTo(m) { stop(); range.value = m; draw(); } };
  })();

  /* ---------- Sense: floor plan ---------- */
  const planRooms = $$('.plan button');
  planRooms.forEach(b => b.addEventListener('click', () => {
    planRooms.forEach(o => o.setAttribute('aria-pressed', String(o === b)));
    const [state, text] = b.dataset.info.split('|');
    $('.plan-read strong').textContent = b.textContent;
    $('.plan-state').textContent = state;
    $('.plan-text').textContent = text;
  }));

  /* ---------- Ask: request, plan, approval ---------- */
  const asks = [
    { said: '“We have guests on level 4 until nine tonight. Keep it comfortable.”', plan: [['17:30', 'Hold level 4 at its daytime temperature'], ['18:00', 'Let the other floors wind down as usual'], ['21:15', 'Dim level 4 once the last guests leave']] },
    { said: '“Hardly anyone comes in on Fridays. Can we close the top two floors?”', plan: [['Thu', 'Show a note that levels 5 and 6 are resting'], ['Fri', 'Keep both floors dark, with safe background air'], ['Mon', 'Warm them again before the first arrivals']] },
    { said: '“The boardroom gets stuffy halfway through every long meeting.”', plan: [['Before', 'Start fresh air shortly ahead of each booking'], ['During', 'Raise it as the room fills, quietly'], ['After', 'Bring it back down when the room empties']] }
  ];
  const approve = $('.ask-approve');
  const status = $('.ask-status');
  const setApproved = yes => {
    approve.textContent = yes ? 'Undo approval' : 'Approve plan';
    status.textContent = yes ? 'Approved. Added to Record with your reason.' : 'Nothing changes until you approve.';
    approve.dataset.approved = yes ? 'yes' : '';
  };
  approve.addEventListener('click', () => setApproved(!approve.dataset.approved));
  $$('[data-ask]').forEach(b => b.addEventListener('click', () => {
    $$('[data-ask]').forEach(o => o.setAttribute('aria-pressed', String(o === b)));
    const ask = asks[b.dataset.ask];
    $('.ask-said').textContent = ask.said;
    $('.ask-plan').innerHTML = ask.plan.map(([t, x]) => `<li><span>${t}</span> ${x}</li>`).join('');
    setApproved(false);
    if (canAnimate) gsap.from('.ask-said, .ask-plan li', { y: 18, opacity: 0, duration: .5, stagger: .05, ease: 'power3.out', overwrite: true, clearProps: 'all' });
  }));

  /* ---------- How: the drawing follows the steps ---------- */
  const figure = $('.how-figure');
  const steps = $$('.steps li');
  const stepWatcher = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) figure.dataset.step = e.target.dataset.step; });
  }, { rootMargin: '-62% 0px -36% 0px' });
  steps.forEach(s => stepWatcher.observe(s));

  /* ---------- Motion ---------- */
  if (!canAnimate) return;
  document.documentElement.classList.add('motion');
  gsap.registerPlugin(ScrollTrigger);

  // Headline words rise out of a sill
  $$('[data-words]').forEach(h => {
    h.innerHTML = h.textContent.trim().split(/\s+/).map(w => `<span class="word"><span>${w}</span></span>`).join(' ');
    gsap.from($$('.word > span', h), {
      yPercent: 115, duration: 1.1, stagger: .055, ease: 'expo.out',
      scrollTrigger: { trigger: h, start: 'top 86%', once: true }
    });
  });

  // Photographs open like a bay window, then settle
  $$('[data-clip]').forEach(f => {
    const image = $('img', f);
    gsap.fromTo(f, { clipPath: 'polygon(22% 0%, 78% 0%, 62% 100%, 38% 100%)' }, {
      clipPath: 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)', ease: 'none',
      scrollTrigger: { trigger: f, start: 'top 98%', end: 'top 45%', scrub: .6 }
    });
    gsap.fromTo(image, { scale: 1.18 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: f, start: 'top bottom', end: 'bottom top', scrub: true } });
  });

  $$('[data-drift] img').forEach(image => {
    gsap.fromTo(image, { yPercent: 0 }, { yPercent: -10, scale: 1.08, ease: 'none', scrollTrigger: { trigger: image.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
  });

  gsap.to('.hero-photo picture', { yPercent: 9, scale: 1.06, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  gsap.to('.hero-copy', { y: -70, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

  // The three systems draw in together
  gsap.fromTo('.curve', { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 2, stagger: .2, ease: 'power2.inOut', scrollTrigger: { trigger: '.curves', start: 'top 82%', once: true } });

  gsap.from('.plan button', { opacity: 0, duration: .6, stagger: .09, ease: 'power2.out', scrollTrigger: { trigger: '.plan', start: 'top 78%', once: true }, clearProps: 'opacity' });

  // Golden hour: a bay window widens into the whole view
  gsap.timeline({ scrollTrigger: { trigger: '.future', start: 'top 60%', end: 'bottom bottom', scrub: .5 } })
    .fromTo('.future-photo', { clipPath: 'polygon(28% 22%, 72% 22%, 60% 78%, 40% 78%)' }, { clipPath: 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)', ease: 'power1.inOut', duration: 5 })
    .fromTo('.future-photo img', { scale: 1.35 }, { scale: 1, ease: 'none', duration: 9 }, 0)
    .fromTo('.future-copy', { autoAlpha: 0, y: 60 }, { autoAlpha: 1, y: 0, ease: 'power2.out', duration: 1.6 }, 4.4)
    .to({}, { duration: 2.4 });

  addEventListener('load', () => ScrollTrigger.refresh());
  if (document.fonts) document.fonts.ready.then(() => ScrollTrigger.refresh());
})();
