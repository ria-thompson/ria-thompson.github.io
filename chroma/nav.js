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
  const scrolled=window.scrollY>0;
  const red=[],textRed=[],white=[];
  if(scrolled){
   page.querySelectorAll('.swatch:not(.moving) i,.board .block:not(.drag-removed),.label-pick i').forEach(el=>{
    const color=getComputedStyle(el).backgroundColor,clip=el.closest('.ring-colors,.labels'),bounds=el.getBoundingClientRect(),rect=clip?intersect(bounds,clip.getBoundingClientRect()):bounds;
    if(!rect||!rect.width||!rect.height||color==='rgba(0, 0, 0, 0)')return;
    (luminance(color)<.20?white:red).push(rect);
   });
   // Use the actual rendered text ranges, not the whole section or header.
   page.querySelectorAll('.about-copy p,.ring-label,.board-heading,.labels,.shade-hint,.shade-controls').forEach(el=>{
    if(el.closest('[aria-hidden="true"],[hidden]'))return;
    const clipped=el.querySelector('.shade-clip')||el.closest('.about-clip,.labels,.shade-clip');
    const bounds=clipped?intersect(el.getBoundingClientRect(),clipped.getBoundingClientRect()):el.getBoundingClientRect();
    if(!bounds)return;
    // Limit measurement to visible text near the masthead, not the full page.
    if(!intersect(bounds,document.querySelector('.site-masthead').getBoundingClientRect()))return;
    const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
    for(let node=walker.nextNode();node;node=walker.nextNode()){
     if(!node.textContent.trim()||node.parentElement?.closest('[aria-hidden="true"],[hidden]'))continue;
     const range=document.createRange();
     // Word ranges omit inter-word whitespace and empty trailing line regions.
     for(const match of node.textContent.matchAll(/\S+/g)){
      range.setStart(node,match.index);range.setEnd(node,match.index+match[0].length);
      for(const line of range.getClientRects()){const rect=intersect(bounds,line);if(rect){red.push(rect);textRed.push(rect)}}
     }
    }
   });
  }
  const masks=(rect,boxes)=>boxes.map(b=>intersect(rect,b)).filter(Boolean);
  [wordmark,...suffixes].forEach(el=>{
   const rect=el.getBoundingClientRect();
   draw(el.querySelector('.logo-ink-accent'),masks(rect,red),rect);
   draw(el.querySelector('.logo-ink-light'),masks(rect,white),rect);
  });
  const icon=info.querySelector('.info-base').getBoundingClientRect();
  function drawIcon(layer,boxes){
   const clipped=masks(icon,boxes);
   if(clipped.length!==1){draw(layer,clipped,icon);return}
   const b=clipped[0],n=v=>Math.max(0,Math.round(v*100)/100)+'px';
   const clip='inset('+[n(b.top-icon.top),n(icon.right-b.right),n(icon.bottom-b.bottom),n(b.left-icon.left)].join(' ')+')';
   layer.style.clipPath=clip;layer.style.webkitClipPath=clip;layer.style.visibility='visible';
  }
  drawIcon(info.querySelector('.info-ink-accent'),textRed);
  drawIcon(info.querySelector('.info-ink-light'),white);
 }
 function schedule(){if(!frame)frame=requestAnimationFrame(sync)}
 sync();
 window.addEventListener('scroll',schedule,{passive:true});
 window.addEventListener('resize',schedule);
 window.addEventListener('pageshow',sync);
 window.addEventListener('pageswap',()=>{document.querySelectorAll('.site-masthead .logo-ink,.site-masthead .info-ink').forEach(el=>el.style.visibility='hidden')});
 document.addEventListener('chroma:palettechange',schedule);
 document.addEventListener('chroma:cuechange',schedule);
 document.fonts?.ready.then(schedule);
 if('ResizeObserver' in window){const observer=new ResizeObserver(schedule);observer.observe(page);observer.observe(wordmark)}
 info.addEventListener('click',schedule);
})();
