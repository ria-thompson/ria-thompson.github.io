const info=document.getElementById('aboutBtn'),aboutInline=document.getElementById('aboutInline');
info.addEventListener('click',()=>{
 const opening=info.getAttribute('aria-expanded')!=='true';
 info.setAttribute('aria-expanded',String(opening));
 aboutInline.classList.toggle('is-open',opening);
 aboutInline.inert=!opening;
 aboutInline.setAttribute('aria-hidden',String(!opening));
});
(() => {
 const wordmark=document.getElementById('backPortfolio');
 const accent=wordmark.querySelector('.logo-ink-accent'),light=wordmark.querySelector('.logo-ink-light');
 const page=document.getElementById('chromaPage');
 const suffixes=[document.querySelector('.masthead-slash'),document.getElementById('chromaTitle')];
 let frame=0;
 function luminance(color){
  const rgb=color.match(/[\d.]+/g)?.slice(0,3).map(Number);if(!rgb||rgb.length!==3)return 1;
  const lin=rgb.map(v=>{const n=v/255;return n<=.04045?n/12.92:Math.pow((n+.055)/1.055,2.4)});
  return .2126*lin[0]+.7152*lin[1]+.0722*lin[2];
 }
 function intersect(a,b){
  const left=Math.max(a.left,b.left),top=Math.max(a.top,b.top),right=Math.min(a.right,b.right),bottom=Math.min(a.bottom,b.bottom);
  return right>left&&bottom>top?{left,top,right,bottom}:null;
 }
 function draw(layer,boxes,r){
  if(!boxes.length){layer.style.visibility='hidden';return}
  const n=value=>Math.round(value*100)/100;
  const path=boxes.map(b=>{const x=n(b.left-r.left),y=n(b.top-r.top),right=n(b.right-r.left),bottom=n(b.bottom-r.top);return 'M '+x+' '+y+' H '+right+' V '+bottom+' H '+x+' Z'}).join(' ');
  const clip='path("'+path+'")';
  if(!CSS.supports('clip-path',clip)&&!CSS.supports('-webkit-clip-path',clip)){layer.style.visibility='hidden';return}
  if(layer.style.clipPath!==clip){layer.style.clipPath=clip;layer.style.webkitClipPath=clip}
  layer.style.visibility='visible';
 }
 function sync(){
  frame=0;
  const r=wordmark.getBoundingClientRect(),red=[],white=[];
  const surfaces=window.scrollY>0?[...page.querySelectorAll('.swatch i,.board .block')].map(el=>({rect:el.getBoundingClientRect(),dark:luminance(getComputedStyle(el).backgroundColor)<.20})):[];
  if(window.scrollY>0&&r.width&&r.height){
   surfaces.forEach(s=>{const b=intersect(r,s.rect);if(b&&s.dark)white.push(b)});
   page.querySelectorAll('.about-copy p,.ring-label,.board-heading,.labels,.palette-controls').forEach(el=>{
    const bounds=intersect(r,el.getBoundingClientRect());
    if(!bounds||el.closest('[aria-hidden="true"],[hidden]'))return;
    const clipped=el.closest('.about-clip,.labels');
    const visible=clipped?intersect(bounds,clipped.getBoundingClientRect()):bounds;
    if(!visible)return;
    const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
    for(let node=walker.nextNode();node;node=walker.nextNode()){
     if(!node.textContent.trim())continue;
     const range=document.createRange();range.selectNodeContents(node);
     for(const line of range.getClientRects()){const b=intersect(visible,line);if(b)red.push(b)}
    }
   });
  }
  // Keep the small icon as one legible shape rather than splitting its fill.
  const icon=info.querySelector('span').getBoundingClientRect();
  const iconArea=icon.width*icon.height;
  let darkArea=0,lightArea=0;
  surfaces.forEach(s=>{const b=intersect(icon,s.rect);if(b){const area=(b.right-b.left)*(b.bottom-b.top);if(s.dark)darkArea+=area;else lightArea+=area}});
  info.classList.toggle('over-dark-swatch',iconArea>0&&darkArea>iconArea/2);
  info.classList.toggle('over-light-swatch',iconArea>0&&lightArea>iconArea/2);
  draw(accent,red,r);draw(light,white,r);
  suffixes.forEach(el=>{
   const rect=el.getBoundingClientRect(),white=[],black=[];
   surfaces.forEach(s=>{const b=intersect(rect,s.rect);if(b)(s.dark?white:black).push(b)});
   draw(el.querySelector('.logo-ink-light'),white,rect);draw(el.querySelector('.logo-ink-dark'),black,rect);
  });
 }
 function schedule(){if(!frame)frame=requestAnimationFrame(sync)}
 sync();
 window.addEventListener('scroll',schedule,{passive:true});
 window.addEventListener('resize',schedule);
 window.addEventListener('pageshow',sync);
 window.addEventListener('pageswap',()=>{document.querySelectorAll('.masthead-lockup .logo-ink').forEach(el=>el.style.visibility='hidden')});
 document.addEventListener('chroma:palettechange',schedule);
 document.fonts?.ready.then(schedule);
 if('ResizeObserver' in window){const observer=new ResizeObserver(schedule);observer.observe(page);observer.observe(wordmark)}
 info.addEventListener('click',schedule);
})();
