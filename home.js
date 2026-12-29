(() => {
  const logo = document.getElementById('homeWordmark');
  const header = logo.parentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0, large, small, height;
  function measure() {
    large = parseFloat(getComputedStyle(logo).fontSize);
    small = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--home-logo-small'));
    height = header.offsetHeight;
  }
  function render() {
    frame = 0;
    const progress = Math.min(1, Math.max(0, window.scrollY / 112));
    const p = reduced.matches ? Number(progress >= 1) : progress;
    logo.style.setProperty('--home-logo-scale', String(1 + (Math.min(1, small / large) - 1) * p));
    logo.style.setProperty('--home-logo-offset', ((height - small) / 2 * p) + 'px');
  }
  function schedule() { if (!frame) frame = requestAnimationFrame(render); }
  function resize() { measure(); schedule(); }
  measure(); render();
  window.addEventListener('scroll', schedule, {passive:true});
  window.addEventListener('resize', resize);
  window.addEventListener('pageshow', resize);
  reduced.addEventListener('change', schedule);
})();
