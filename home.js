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

(() => {
  const button=document.getElementById('copyEmail'),status=document.getElementById('copyStatus');
  let timer;
  if(!button)return;
  button.addEventListener('click',async()=>{
    const address=button.dataset.email;
    let copied=false;
    try { if(navigator.clipboard){await navigator.clipboard.writeText(address);copied=true} } catch {}
    if(!copied){
      const input=document.createElement('textarea');input.value=address;
      input.style.cssText='position:fixed;left:-9999px;top:0';
      document.body.appendChild(input);input.select();
      try{copied=document.execCommand('copy')}catch{}
      input.remove();button.focus({preventScroll:true});
    }
    if(!copied){status.textContent='Unable to copy automatically';window.prompt('Copy email address:',address);return}
    clearTimeout(timer);button.dataset.copied='true';status.textContent='Email address copied';
    timer=setTimeout(()=>{delete button.dataset.copied;status.textContent=''},1600);
  });
})();
