(() => {
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0;
  function sync() {
    frame = 0;
    if (reduced.matches) {
      root.style.removeProperty('--home-progress');
      return;
    }
    const progress = Math.min(1, Math.max(0, window.scrollY / 160));
    root.style.setProperty('--home-progress', String(progress));
  }
  function schedule() { if (!frame) frame = requestAnimationFrame(sync); }
  sync();
  window.addEventListener('scroll', schedule, {passive:true});
  window.addEventListener('pageshow', sync);
  reduced.addEventListener('change', sync);
})();
