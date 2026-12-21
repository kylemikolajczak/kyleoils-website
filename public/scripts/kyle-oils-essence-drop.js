(() => {
  const guide = document.querySelector('[data-scroll-guide]');
  const word = guide?.querySelector('[data-scroll-guide-word]');
  if (!guide || !word || guide.dataset.initialized) return;
  let words, selectors;
  try {
    words = JSON.parse(guide.dataset.words || '[]');
    selectors = JSON.parse(guide.dataset.anchors || '[]');
  } catch { return; }
  if (words.length !== selectors.length) return;
  const stages = selectors.map((s, i) => ({ element: document.querySelector(s), label: words[i] }))
    .filter(stage => stage.element);
  if (stages.length < 2) return;

  guide.dataset.initialized = 'true';
  const desktop = matchMedia('(min-width: 1251px) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
  const footer = document.querySelector('.site-footer');
  let frame = 0, activeLabel = '', lastContrast = -Infinity, fade;
  const luminance = color => {
    const parts = color.match(/rgba?\(([^)]+)\)/i)?.[1].split(/[ ,/]+/).filter(Boolean).map(Number);
    if (!parts || parts.length < 3 || parts.some(Number.isNaN) || (parts[3] ?? 1) < .08) return null;
    const alpha = parts[3] ?? 1;
    const rgb = parts.slice(0,3).map(v => ((v * alpha) + 250 * (1 - alpha)) / 255);
    const linear = rgb.map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
    return .2126 * linear[0] + .7152 * linear[1] + .0722 * linear[2];
  };
  const themeAtMarker = () => {
    const y = window.innerHeight / 2;
    const hero = document.querySelector('[data-botanical-hero]');
    const next = hero && document.querySelector('.botanical-followup');
    if (hero && next && hero.getBoundingClientRect().top <= y && next.getBoundingClientRect().top > y) return 'dark';
    const x = window.innerWidth - 35;
    for (const element of document.elementsFromPoint(x, y)) {
      if (guide.contains(element) || element.closest('.site-header')) continue;
      if (element.closest('.section--forest')) return 'dark';
      const style = getComputedStyle(element);
      const value = luminance(style.backgroundColor);
      if (value !== null) return value < .43 ? 'dark' : 'light';
      if (element.matches('img, picture, video, canvas') || style.backgroundImage !== 'none') return 'dark';
    }
    return 'light';
  };
  const update = () => {
    frame = 0;
    if (!desktop.matches) { guide.removeAttribute('data-active'); return; }
    const marker = window.innerHeight * .5;
    const nearFooter = footer && footer.getBoundingClientRect().top < window.innerHeight * .8;
    const active = window.scrollY > 70 && !nearFooter;
    guide.toggleAttribute('data-active', active);
    if (!active) return;

    let stage = stages[0];
    for (const candidate of stages) {
      if (candidate.element.getBoundingClientRect().top <= marker) stage = candidate;
    }
    const changed = stage.label !== activeLabel;
    if (changed) {
      const first = !activeLabel;
      activeLabel = stage.label;
      fade?.cancel();
      word.textContent = activeLabel;
      if (!first && typeof word.animate === 'function') fade = word.animate([{ opacity: .2 }, { opacity: 1 }], { duration: 220, easing: 'ease-out' });
    }
    const now = performance.now();
    if (changed || now - lastContrast > 200) {
      lastContrast = now;
      const theme = themeAtMarker();
      if (guide.dataset.theme !== theme) guide.dataset.theme = theme;
    }
  };
  const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule, { passive: true });
  window.addEventListener('pageshow', schedule);
  desktop.addEventListener('change', schedule);
  if (document.fonts?.ready) document.fonts.ready.then(schedule);
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(schedule);
    const shell = document.querySelector('.page-shell');
    if (shell) observer.observe(shell);
    if (footer) observer.observe(footer);
  }
  schedule();
})();
