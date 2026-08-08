/* ================================================================
   BCT — homepage
   Hero: one container -> yard grid -> size comparison -> back
   Pure SVG + GSAP ScrollTrigger (the 3D lives in the configurator)
   ================================================================ */
(() => {
  gsap.registerPlugin(ScrollTrigger);
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- headline: split into chars ---------- */
  document.querySelectorAll('[data-line]').forEach((el) => {
    const txt = el.textContent;
    el.textContent = '';
    [...txt].forEach((ch) => {
      const s = document.createElement('span');
      s.className = 'char';
      s.textContent = ch === ' ' ? '\u00A0' : ch;
      el.appendChild(s);
    });
  });

  const intro = gsap.timeline({ defaults: { ease: 'power4.out' } });
  if (reduce) {
    intro.from('.hero-title .char, .hero-sub, .hero-actions, .marking', { opacity: 0, duration: .5 });
  } else {
    intro.from('.hero-title .char', { yPercent: 115, opacity: 0, stagger: .018, duration: .9 })
         .from('.hero-sub', { y: 14, opacity: 0, duration: .6 }, '-=.5')
         .from('.hero-actions > *', { y: 14, opacity: 0, stagger: .08, duration: .5 }, '-=.4')
         .from('.marking span', { opacity: 0, stagger: .06, duration: .4 }, '-=.3');
  }

  /* ================================================================
     HERO ANIMATION
     ================================================================ */
  const svgNS = 'http://www.w3.org/2000/svg';
  const panelsG = document.getElementById('panels');
  const labelsG = document.getElementById('size-labels');
  const phaseLabel = document.getElementById('phase-label');
  const N = 12;

  /* --- layout A: one 40ft container, 12 corrugated panels --- */
  const A_X = 60, A_Y = 250, A_W = 680, A_H = 170;
  const layoutA = Array.from({ length: N }, (_, i) => ({
    x: A_X + (A_W / N) * i, y: A_Y, w: A_W / N, h: A_H,
  }));

  /* --- layout B: yard grid, 4 x 3 --- */
  const B_COLS = 4, B_W = 150, B_H = 92, B_GX = 22, B_GY = 34;
  const bTotalW = B_COLS * B_W + (B_COLS - 1) * B_GX;
  const bTotalH = 3 * B_H + 2 * B_GY;
  const B_X0 = (800 - bTotalW) / 2;
  const B_Y0 = (600 - bTotalH) / 2;
  const layoutB = Array.from({ length: N }, (_, i) => ({
    x: B_X0 + (i % B_COLS) * (B_W + B_GX),
    y: B_Y0 + Math.floor(i / B_COLS) * (B_H + B_GY),
    w: B_W, h: B_H,
  }));

  /* --- layout C: size comparison, three real formats --- */
  const rows = [
    { count: 4, w: 300, h: 74,  y: 148, label: '20 ft  ·  6,06 × 2,59 m' },
    { count: 4, w: 600, h: 74,  y: 288, label: '40 ft  ·  12,19 × 2,59 m' },
    { count: 4, w: 600, h: 104, y: 418, label: '40 ft HC  ·  12,19 × 2,89 m' },
  ];
  const layoutC = [];
  rows.forEach((r) => {
    const x0 = (800 - r.w) / 2;
    const pw = r.w / r.count;
    for (let i = 0; i < r.count; i++) {
      layoutC.push({ x: x0 + pw * i, y: r.y, w: pw, h: r.h });
    }
  });

  /* --- build the panel rects --- */
  const rects = layoutA.map((p) => {
    const r = document.createElementNS(svgNS, 'rect');
    r.setAttribute('x', p.x); r.setAttribute('y', p.y);
    r.setAttribute('width', p.w); r.setAttribute('height', p.h);
    r.setAttribute('fill', 'url(#corr)');
    r.setAttribute('stroke', '#B9BEC4');
    r.setAttribute('stroke-width', '1');
    panelsG.appendChild(r);
    return r;
  });

  /* --- the two difference markers ---------------------------------
     Row 1 (20 ft) stays plain: it is the reference.
     Row 2 gets an accent over the EXTRA LENGTH vs a 20 ft.
     Row 3 gets an accent over the EXTRA HEIGHT (+30 cm High Cube).
     ------------------------------------------------------------------ */
  const r20 = rows[0], r40 = rows[1], rHC = rows[2];

  const diffLen = document.createElementNS(svgNS, 'rect');
  diffLen.setAttribute('x', (800 - r40.w) / 2 + r20.w);
  diffLen.setAttribute('y', r40.y);
  diffLen.setAttribute('width', r40.w - r20.w);
  diffLen.setAttribute('height', r40.h);
  diffLen.setAttribute('fill', 'url(#corrRust)');
  diffLen.setAttribute('stroke', '#A93F19');
  diffLen.style.opacity = 0;
  panelsG.appendChild(diffLen);

  const HC_BAND = rHC.h - r40.h;      // the +30 cm, to scale
  const diffHei = document.createElementNS(svgNS, 'rect');
  diffHei.setAttribute('x', (800 - rHC.w) / 2);
  diffHei.setAttribute('y', rHC.y);
  diffHei.setAttribute('width', rHC.w);
  diffHei.setAttribute('height', HC_BAND);
  diffHei.setAttribute('fill', 'url(#corrRust)');
  diffHei.setAttribute('stroke', '#A93F19');
  diffHei.style.opacity = 0;
  panelsG.appendChild(diffHei);

  function diffNote(x, y, text, anchor) {
    const t = document.createElementNS(svgNS, 'text');
    t.setAttribute('x', x); t.setAttribute('y', y);
    t.setAttribute('fill', '#B4441E');
    t.setAttribute('font-family', 'IBM Plex Mono, monospace');
    t.setAttribute('font-size', '12');
    t.setAttribute('letter-spacing', '1.2');
    if (anchor) t.setAttribute('text-anchor', anchor);
    t.textContent = text;
    t.style.opacity = 0;
    labelsG.appendChild(t);
    return t;
  }
  const noteLen = diffNote((800 - r40.w) / 2 + r20.w + (r40.w - r20.w) / 2,
                           r40.y + r40.h + 20, '+ 6,13 m lengte', 'middle');
  const noteHei = diffNote((800 + rHC.w) / 2 + 14, rHC.y + HC_BAND / 2 + 4, '+ 30 cm');

  /* --- size labels for phase C --- */
  const labelEls = rows.map((r) => {
    const t = document.createElementNS(svgNS, 'text');
    t.setAttribute('x', (800 - r.w) / 2);
    t.setAttribute('y', r.y - 12);
    t.setAttribute('fill', '#6B747E');
    t.setAttribute('font-family', 'IBM Plex Mono, monospace');
    t.setAttribute('font-size', '13');
    t.setAttribute('letter-spacing', '1.6');
    t.textContent = r.label;
    t.style.opacity = 0;
    labelsG.appendChild(t);
    return t;
  });

  function toLayout(tl, layout, position, opts = {}) {
    rects.forEach((r, i) => {
      tl.to(r, {
        attr: { x: layout[i].x, y: layout[i].y, width: layout[i].w, height: layout[i].h },
        duration: 1,
        ease: 'power2.inOut',
      }, position + (opts.stagger ? i * opts.stagger : 0));
    });
  }

  if (!reduce) {
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: '#hero',
        start: 'top top',
        end: '+=2600',
        scrub: 0.8,
        pin: true,
        anticipatePin: 1,
        onUpdate: (self) => {
          const p = self.progress;
          phaseLabel.textContent = p < 0.3 ? '01' : p < 0.6 ? '02' : p < 0.85 ? '03' : '04';
        },
      },
    });

    // 01 -> 02 : the container breaks apart into the yard
    toLayout(tl, layoutB, 0, { stagger: 0.03 });

    // 02 -> 03 : the yard reorders into three real formats
    toLayout(tl, layoutC, 1.6, { stagger: 0.02 });
    tl.to(labelEls, { opacity: 1, duration: .5, stagger: .1 }, 2.1);
    tl.to([diffLen, diffHei], { opacity: 1, duration: .5, stagger: .18 }, 2.35);
    tl.to([noteLen, noteHei], { opacity: 1, duration: .4, stagger: .18 }, 2.6);

    // 03 -> 04 : everything folds back into one container
    tl.to([labelEls, diffLen, diffHei, noteLen, noteHei].flat(), { opacity: 0, duration: .4 }, 3.2);
    toLayout(tl, layoutA, 3.4, { stagger: 0.02 });
  } else {
    phaseLabel.textContent = '01';
  }


  /* ================================================================
     SHOWCASE — six panels side by side. Scrolling opens them one at a
     time, left to right. The whole panel is a link that carries the
     right type straight into the configurator.
     ================================================================ */
  const scPanels = [...document.querySelectorAll('.sc-panel')];
  if (scPanels.length) {
    const counter = document.getElementById('sc-cur');
    /* flex-grow ratio open : dicht. Laag genoeg dat de dichte tegels
       blokjes blijven in plaats van smalle streepjes, hoog genoeg dat
       de open tegel zijn specs en knop kwijt kan. */
    const OPEN = 3.2, SHUT = 1;
    let active = -1;

    function open(i, animate = true) {
      if (i === active) return;
      active = i;
      scPanels.forEach((p, k) => {
        const on = k === i;
        p.classList.toggle('is-open', on);
        const grow = on ? OPEN : SHUT;
        if (animate) gsap.to(p, { flexGrow: grow, duration: .7, ease: 'power3.inOut' });
        else gsap.set(p, { flexGrow: grow });
      });
      counter.textContent = String(i + 1).padStart(2, '0');
    }

    /* hovering opens it too — clicking anywhere goes to the configurator */
    scPanels.forEach((p, i) => p.addEventListener('mouseenter', () => open(i)));

    const mq = window.matchMedia('(max-width: 940px)');

    function setupScroll() {
      ScrollTrigger.getById('showcase')?.kill();
      if (mq.matches || reduce) {
        gsap.set(scPanels, { clearProps: 'flexGrow' });
        scPanels.forEach((p) => p.classList.add('is-open'));
        return;
      }
      open(0, false);
      ScrollTrigger.create({
        id: 'showcase',
        trigger: '.showcase',
        start: 'top top',
        end: () => '+=' + window.innerHeight * scPanels.length * 0.85,
        scrub: false,
        pin: '.showcase-pin',
        anticipatePin: 1,
        onUpdate: (self) => {
          const i = Math.min(
            scPanels.length - 1,
            Math.floor(self.progress * scPanels.length * 0.999)
          );
          open(i);
        },
      });
    }

    setupScroll();
    mq.addEventListener('change', setupScroll);
  }

  /* ================================================================
     Photos.
     - assets/        eigen depotfoto's — uitsluitend voor de zes
                      containertypes in de showcase.
     - assets/stock/  stockfoto's (Unsplash) voor de omliggende
                      secties, zie assets/stock/CREDITS.md.
     Als een foto ooit niet laadt, valt de houder terug op een
     ontworpen golfplaat-placeholder in plaats van een kapot icoon.
     ================================================================ */
  const PHOTOS = {
    /* --- containertypes: eigen depotfoto's --- */
    'standaard':  { src: 'assets/6-ft-mini-container.jpg',                      alt: 'Blauwe zeecontainer met gesloten deuren op een depotterrein' },
    'highcube':   { src: 'assets/20-ft.-high-cube-en-standaard-container.jpg',  alt: 'High Cube naast een standaard container, hoogteverschil zichtbaar', pos: '50% 45%' },
    'reefer':     { src: 'assets/reefers_.jpg',                                 alt: 'Rij witte koelcontainers op een rij in het depot' },
    'opentop':    { src: 'assets/opentop.jpg',                                  alt: '40ft open top container met zeildoek als dak' },
    'isolatie':   { src: 'assets/10-ft.-insulated.jpg',                         alt: 'Geïsoleerde container met gladde witte wanden' },
    'maatwerk':   { src: 'assets/20-ft.-container-timmerwerk.jpg',              alt: 'Container met houten pui, raam en deur als maatwerk' },

    /* --- rest van de site: stockfoto's --- */
    'sfeer-depot':     { src: 'assets/stock/depot-terminal.jpg',   alt: 'Gestapelde zeecontainers achter het hek van een containerterminal' },
    'sfeer-transport': { src: 'assets/stock/transport-truck.jpg',  alt: 'Trekker met containerchassis naast een stapel 40ft containers' },
    'sfeer-handling':  { src: 'assets/stock/reachstacker.jpg',     alt: 'Gele reachstacker zet een zeecontainer op een stapel in het depot' },
    'configurator':    { src: 'assets/stock/configurator-container.jpg', alt: 'Tot paviljoen omgebouwde container met raam en deur op een grasveld' },
    'closing':         { src: 'assets/stock/closing-kranen.jpg',   alt: 'Silhouetten van containerkranen in de haven bij zonsondergang', pos: '50% 60%' },
    'contact':         { src: 'assets/stock/contact-depot.jpg',    alt: 'Containerheftruck tussen gestapelde containers op een depotterrein' },

    'loc-antwerpen':   { src: 'assets/stock/loc-antwerpen.jpg',    alt: 'Oude havenkraan aan de kade in Antwerpen' },
    'loc-maaseik':     { src: 'assets/stock/loc-maaseik.jpg',      alt: 'Vrachtschip vaart onder een brug over de Maas' },
    'loc-aken':        { src: 'assets/stock/loc-aken.jpg',         alt: 'Silhouet van de daken en torens van Aken bij zonsondergang' },
    'loc-rotterdam':   { src: 'assets/stock/loc-rotterdam.jpg',    alt: 'Havenvaargeul in Rotterdam met sleepboot en windmolens' },
    'loc-hamburg':     { src: 'assets/stock/loc-hamburg.jpg',      alt: 'Containerkranen en gestapelde containers in de haven van Hamburg' },
  };

  document.querySelectorAll('[data-ph]').forEach((holder) => {
    const cfg = PHOTOS[holder.dataset.ph];
    if (!cfg) { holder.classList.add('ph-fallback'); return; }
    const img = new Image();
    img.alt = cfg.alt;
    img.loading = 'lazy';
    if (cfg.pos) img.style.objectPosition = cfg.pos;
    img.onerror = () => { img.remove(); holder.classList.add('ph-fallback'); };
    img.src = cfg.src;
    holder.prepend(img);
  });
})();
