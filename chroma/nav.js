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
 
 const page=document.getElementById('chromaPage');
 const suffixes=[document.querySelector('.masthead-slash'),document.getElementById('chromaTitle')];
 let frame=0;
 function luminance(color){
  const hex=color.match(/^#([0-9a-f]{6})$/i);
  let rgb;
  if(hex){const n=parseInt(hex[1],16);rgb=[n>>16,(n>>8)&255,n&255]}
  else if(/^color\(srgb\s/.test(color)){rgb=color.slice(11).match(/-?[\d.]+/g)?.slice(0,3).map(v=>Number(v)*255)}
  else if(/^rgba?\(/.test(color)){rgb=color.match(/-?[\d.]+%?/g)?.slice(0,3).map(v=>v.endsWith('%')?parseFloat(v)*2.55:Number(v))}
  if(!rgb||rgb.length!==3||rgb.some(v=>!Number.isFinite(v)))return 1;
  const lin=rgb.map(v=>{const n=Math.max(0,Math.min(255,v))/255;return n<=.04045?n/12.92:Math.pow((n+.055)/1.055,2.4)});
  return .2126*lin[0]+.7152*lin[1]+.0722*lin[2];
 }
 function intersect(a,b){
  const left=Math.max(a.left,b.left),top=Math.max(a.top,b.top),right=Math.min(a.right,b.right),bottom=Math.min(a.bottom,b.bottom);
  return right>left&&bottom>top?{left,top,right,bottom}:null;
 }
 // Use plain rectangular inset masks rather than SVG path clip strings.
 // Safari can fail to paint path() on the positioned text overlays.
 const layers=new WeakMap();
 function draw(layer,boxes,r){
  if(!layer)return;
  let pool=layers.get(layer);
  if(!pool){pool=[layer];layers.set(layer,pool)}
  while(pool.length<boxes.length){
   const copy=layer.cloneNode(true);
   copy.setAttribute('aria-hidden','true');layer.after(copy);pool.push(copy);
  }
  const px=value=>Math.max(0,Math.round(value*100)/100)+'px';
  pool.forEach((ink,i)=>{
   if(i>=boxes.length){ink.style.visibility='hidden';return}
   const b=boxes[i],clip='inset('+[px(b.top-r.top),px(r.right-b.right),px(r.bottom-b.bottom),px(b.left-r.left)].join(' ')+')';
   ink.style.clipPath=clip;ink.style.webkitClipPath=clip;ink.style.visibility='visible';
  });
 }
 function fullyCovered(rect,boxes){
  // A completely dark surface needs no mask: make the actual name white.
  return boxes.some(b=>b.left<=rect.left+.25&&b.right>=rect.right-.25&&b.top<=rect.top+.25&&b.bottom>=rect.bottom-.25);
 }
 const masthead=document.querySelector('.site-masthead');
 const nameUnderlay=document.querySelector('.name-contrast-underlay');
 const headerText=[wordmark,...suffixes];
 function sync(){
  frame=0;
  const headerBounds=masthead.getBoundingClientRect(),red=[],textRed=[],white=[];
  const masks=(rect,boxes)=>boxes.map(b=>intersect(rect,b)).filter(Boolean);
  function visibleRect(el){
   const bounds=el.getBoundingClientRect(),clip=el.closest('.ring-colors,.labels');
   return clip?intersect(bounds,clip.getBoundingClientRect()):bounds;
  }
  // First resolve the actual black swatch using its explicit color, not the
  // browser's computed-color serialization or the text-range calculation.
  const black=page.querySelector('.swatch[data-color="#141414"]:not(.moving)');
  if(black){
   const rect=visibleRect(black);
   if(rect&&intersect(headerBounds,rect))white.push(rect);
  }
  // All other visible color surfaces use the same contrast treatment.
  page.querySelectorAll('.swatch:not(.moving) i,.board .block:not(.drag-removed),.label-pick i').forEach(el=>{
   const parent=el.closest('.swatch');
   if(black&&parent===black)return;
   const rect=visibleRect(el);
   if(!rect||!rect.width||!rect.height||!intersect(headerBounds,rect))return;
   const color=parent?.dataset.color||el.style.backgroundColor||getComputedStyle(el).backgroundColor;
   if(!color||color==='rgba(0, 0, 0, 0)'||color==='transparent')return;
   (luminance(color)<.20?white:red).push(rect);
  });
  // Apply white ink immediately. It must not depend on optional text
  // measurements, which can differ between Safari and other browsers.
  const darkStates=headerText.map(el=>{
   const rect=el.getBoundingClientRect(),dark=masks(rect,white),full=fullyCovered(rect,dark);
   if(full)el.style.setProperty('color','#fff','important');else el.style.removeProperty('color');
   draw(el.querySelector('.logo-ink-light'),full?[]:dark,rect);
   return {el,rect,full};
  });
  const icon=info.querySelector('.info-base').getBoundingClientRect(),iconDark=masks(icon,white),iconFull=fullyCovered(icon,iconDark);
  info.classList.toggle('over-dark-swatch',iconFull);
  draw(info.querySelector('.info-ink-light'),iconFull?[]:iconDark,icon);
  // Measure red text overlaps separately; Safari's DOMRectList is not
  // consistently iterable, so use Array.from. A failed range measurement
  // must never prevent white ink from being applied to dark surfaces.
  try{
   page.querySelectorAll('.about-copy p,.ring-label,.board-heading,.labels,.shade-controls').forEach(el=>{
    if(el.closest('[aria-hidden="true"],[hidden]'))return;
    const clipped=el.querySelector('.shade-clip')||el.closest('.about-clip,.labels,.shade-clip');
    const bounds=clipped?intersect(el.getBoundingClientRect(),clipped.getBoundingClientRect()):el.getBoundingClientRect();
    if(!bounds||!intersect(bounds,headerBounds))return;
    const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
    for(let node=walker.nextNode();node;node=walker.nextNode()){
     if(!node.textContent.trim()||node.parentElement?.closest('[aria-hidden="true"],[hidden]'))continue;
     const range=document.createRange();
     for(const match of node.textContent.matchAll(/\S+/g)){
      range.setStart(node,match.index);range.setEnd(node,match.index+match[0].length);
      for(const line of Array.from(range.getClientRects())){const rect=intersect(bounds,line);if(rect){red.push(rect);textRed.push(rect)}}
     }
    }
   });
  }catch{}
  darkStates.forEach(({el,rect,full})=>draw(el.querySelector('.logo-ink-accent'),full?[]:masks(rect,red),rect));
  draw(info.querySelector('.info-ink-accent'),iconFull?[]:masks(icon,textRed),icon);
 }
 function schedule(){if(!frame)frame=requestAnimationFrame(sync)}
 window.addEventListener('scroll',schedule,{passive:true});
 document.addEventListener('scroll',schedule,{passive:true,capture:true});
 window.addEventListener('touchend',schedule,{passive:true});
 window.addEventListener('resize',schedule);
 window.visualViewport?.addEventListener('scroll',schedule,{passive:true});
 window.visualViewport?.addEventListener('resize',schedule,{passive:true});
 window.addEventListener('pageshow',()=>{masthead.classList.remove('is-logo-handoff');nameUnderlay?.classList.remove('is-logo-handoff');sync()});
 window.addEventListener('pageswap',()=>{masthead.classList.add('is-logo-handoff');nameUnderlay?.classList.add('is-logo-handoff');document.querySelectorAll('.site-masthead .logo-ink,.site-masthead .info-ink').forEach(el=>el.style.visibility='hidden')});
 window.addEventListener('pagereveal',e=>{
  if(!e.viewTransition)return;
  masthead.classList.add('is-logo-handoff');nameUnderlay?.classList.add('is-logo-handoff');
  e.viewTransition.finished.then(()=>{masthead.classList.remove('is-logo-handoff');nameUnderlay?.classList.remove('is-logo-handoff');sync()},()=>{masthead.classList.remove('is-logo-handoff');nameUnderlay?.classList.remove('is-logo-handoff');sync()});
 });
 document.addEventListener('chroma:palettechange',schedule);
 document.addEventListener('chroma:cuechange',schedule);
 document.fonts?.ready.then(schedule);
 if('ResizeObserver' in window){const observer=new ResizeObserver(schedule);observer.observe(page);observer.observe(wordmark)}
 info.addEventListener('click',schedule);
 sync();
})();
