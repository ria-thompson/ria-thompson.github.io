(() => {
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const supportsInk=CSS.supports('mix-blend-mode','difference')&&CSS.supports('mix-blend-mode','darken');
  let departing=false;
  let frame = 0;
  function sync() {
    frame = 0;
    if(departing)return;
    root.classList.toggle('ink-active',supportsInk&&window.scrollY>0);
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
  window.addEventListener('pageshow', () => {departing=false;root.classList.remove('chroma-departure');sync()});
  window.addEventListener('pageswap',()=>root.classList.remove('ink-active'));
  reduced.addEventListener('change', sync);
  const project=document.querySelector('.projects a[href="chroma/"]');
  project?.addEventListener('click',e=>{
    if(e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||reduced.matches||window.scrollY>=160||departing)return;
    e.preventDefault();
    departing=true;
    root.classList.remove('ink-active');
    root.classList.add('chroma-departure');
    root.style.setProperty('--home-progress','1');
    setTimeout(()=>location.assign(project.href),240);
  });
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

/* Browsers without native cross-document transitions still get a soft return. */
(() => {
  if(matchMedia('(prefers-reduced-motion: reduce)').matches || !document.referrer)return;
  const from=new URL(document.referrer);
  if(from.origin!==location.origin || !/^\/chroma\/?(?:index\.html)?$/.test(from.pathname))return;
  const logo=document.getElementById('homeWordmark');
  if(!logo?.animate)return;
  function expand(){
    const style=getComputedStyle(logo),root=getComputedStyle(document.documentElement);
    const initial=parseFloat(root.getPropertyValue('--home-logo-size'));
    const full=parseFloat(style.fontSize);
    const top=(parseFloat(root.getPropertyValue('--home-header-height'))-initial)/2;
    const dy=top-logo.getBoundingClientRect().top;
    if(full>initial)logo.animate([{transformOrigin:'left top',transform:'translateY('+dy+'px) scale('+(initial/full)+')'},{transformOrigin:'left top',transform:'none'}],{duration:340,easing:'cubic-bezier(.22,.72,.23,1)'});
  }
  if('onpagereveal' in window)window.addEventListener('pagereveal',e=>{if(!e.viewTransition)expand()},{once:true});
  else if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',expand,{once:true});
  else expand();
})();
