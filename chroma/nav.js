const info=document.getElementById('aboutBtn'),aboutInline=document.getElementById('aboutInline');
info.addEventListener('click',()=>{
 const opening=info.getAttribute('aria-expanded')!=='true';
 info.setAttribute('aria-expanded',String(opening));
 aboutInline.classList.toggle('is-open',opening);
 aboutInline.inert=!opening;
 aboutInline.setAttribute('aria-hidden',String(!opening));
});

(() => {
 const root=document.documentElement,wordmark=document.getElementById('backPortfolio');
 const supportsInk=CSS.supports('mix-blend-mode','difference')&&CSS.supports('mix-blend-mode','darken');
 let frame=0;
 function sync(){
  frame=0;
  const r=wordmark.getBoundingClientRect();
  const overPalette=[...document.querySelectorAll('.ring-colors,.board:not(.empty)')].some(el=>{
   const b=el.getBoundingClientRect();return r.left<b.right&&r.right>b.left&&r.top<b.bottom&&r.bottom>b.top;
  });
  root.classList.toggle('ink-over-palette',window.scrollY>0&&overPalette);
  root.classList.toggle('ink-active',supportsInk&&window.scrollY>0&&!overPalette);
 }
 function schedule(){if(!frame)frame=requestAnimationFrame(sync)}
 sync();
 window.addEventListener('scroll',schedule,{passive:true});
 window.addEventListener('resize',schedule);
 window.addEventListener('pageshow',sync);
 window.addEventListener('pageswap',()=>root.classList.remove('ink-active','ink-over-palette'));
 info.addEventListener('click',()=>{schedule();setTimeout(schedule,410)});
})();
