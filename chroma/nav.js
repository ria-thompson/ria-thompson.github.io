const info=document.getElementById('aboutBtn'),aboutInline=document.getElementById('aboutInline');
info.addEventListener('click',()=>{
 const opening=info.getAttribute('aria-expanded')!=='true';
 info.setAttribute('aria-expanded',String(opening));
 aboutInline.classList.toggle('is-open',opening);
 aboutInline.inert=!opening;
 aboutInline.setAttribute('aria-hidden',String(!opening));
});
(() => {
 const root=document.documentElement,wordmark=document.getElementById('backPortfolio'),ink=document.getElementById('contrastInk');
 const supportsInk=CSS.supports('mix-blend-mode','difference')&&CSS.supports('mix-blend-mode','darken');
 let frame=0;
 function luminance(color){
  const rgb=color.match(/[\d.]+/g)?.slice(0,3).map(Number);if(!rgb||rgb.length!==3)return 1;
  const lin=rgb.map(v=>{const n=v/255;return n<=.04045?n/12.92:Math.pow((n+.055)/1.055,2.4)});
  return .2126*lin[0]+.7152*lin[1]+.0722*lin[2];
 }
 function sync(){
  frame=0;const r=wordmark.getBoundingClientRect();let overPalette=false,clips=[];
  if(window.scrollY>0){
   document.querySelectorAll('.swatch i,.board .block').forEach(el=>{
    const b=el.getBoundingClientRect(),x=Math.max(b.left,r.left),y=Math.max(b.top,r.top),right=Math.min(b.right,r.right),bottom=Math.min(b.bottom,r.bottom);
    if(right<=x||bottom<=y)return;overPalette=true;
    if(luminance(getComputedStyle(el).backgroundColor)<.20)clips.push({x,y,width:right-x,height:bottom-y});
   });
  }
  ink.replaceChildren(...clips.map(box=>{
   const clip=document.createElement('div');clip.className='contrast-clip';Object.assign(clip.style,{left:box.x+'px',top:box.y+'px',width:box.width+'px',height:box.height+'px'});
   const copy=document.createElement('span');copy.className='portfolio-title';copy.innerHTML='<strong>ria</strong> thompson';copy.style.left=(r.left-box.x)+'px';copy.style.top=(r.top-box.y)+'px';clip.append(copy);return clip;
  }));
  root.classList.toggle('ink-over-palette',overPalette);
  root.classList.toggle('ink-active',supportsInk&&window.scrollY>0&&!overPalette);
 }
 function schedule(){if(!frame)frame=requestAnimationFrame(sync)}
 sync();
 window.addEventListener('scroll',schedule,{passive:true});
 window.addEventListener('resize',schedule);
 window.addEventListener('pageshow',sync);
 window.addEventListener('pageswap',()=>{root.classList.remove('ink-active','ink-over-palette');ink.replaceChildren()});
 document.addEventListener('chroma:palettechange',schedule);
 document.fonts?.ready.then(schedule);
 info.addEventListener('click',()=>{schedule();setTimeout(schedule,410)});
})();
