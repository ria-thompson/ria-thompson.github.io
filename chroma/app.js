const $=id=>document.getElementById(id);
const { MAX_COLORS, MIN_SHARE, LIMIT_MESSAGE, displayHex } = ChromaPalette;
const rings=[
{n:'01',name:'Black',colors:[['Black','#141414']]},
{n:'02',name:'Neutrals',colors:[['Midnight','#182333'],['Charcoal','#414344'],['Cool gray','#b0b3b0'],['Chalk','#efeee8'],['Oat','#ded6c6'],['Taupe','#a29498'],['Chocolate','#593a2c'],['Olive brown','#67522f']]},
{n:'03',name:'No-color colors',colors:[['Olive','#828967'],['Sage','#61745f'],['Deep teal','#416e64'],['Muted teal','#507b78'],['Dusty blue','#87a4b4'],['Slate blue','#6b7d9c'],['Dusty violet','#85748d'],['Gray plum','#665a65'],['Aubergine','#58434e'],['Burgundy','#743b4a'],['Oxblood','#702c24'],['Brick','#8e4034'],['Rust','#a45b43'],['Burnt orange','#b85d32'],['Muted orange','#d28b3e'],['Apricot','#df9e69'],['Ochre','#bd9649']]},
{n:'04',name:'Bold colors',colors:[['Fuchsia','#cf3690'],['Pink','#e89fbd'],['Coral','#f4a1a5'],['Red','#df302b'],['Scarlet','#ed222c'],['Peach','#f8ad76'],['Orange','#ed8b35'],['Lemon','#e4da58'],['Pale yellow','#eeed9f'],['Mint','#d0e8d3'],['Leaf green','#78c17c'],['Bright green','#08ad50'],['Emerald','#119c63'],['Cyan','#09a3cf'],['Sky blue','#6cc7e0'],['Cobalt','#3863bd'],['Periwinkle','#b9c4e1'],['Lilac','#c6b4e3'],['Purple','#8553a1']]}
];
const colors=rings.flatMap(r=>r.colors.map(([name,hex])=>({name,hex,ring:r.n})));
let palette=[{...colors.find(c=>c.name==='Olive'),weight:70},{...colors.find(c=>c.name==='Pink'),weight:30}];
let selected=null,drag=null,resize=null,toastTimer,suppressClickUntil=0,autoFrame=0;
const board=$('board'),labels=$('labels'),controls=$('paletteControls'),shade=$('shadeRange');
function toast(message){$('toast').textContent=message;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),2300)}
// Palette commands update state first, then render the interface.
function add(color, index = palette.length) {
  if (palette.some(item => item.hex === color.hex)) return;
  if (palette.length >= MAX_COLORS) {
    toast(LIMIT_MESSAGE);
    return;
  }
  if (ChromaPalette.add(palette, color, index)) render();
}

function remove(hex) {
  palette = palette.filter(color => color.hex !== hex);
  if (selected === hex) selected = null;
  ChromaPalette.normalize(palette);
  render();
}

function move(from, to) {
  if (ChromaPalette.move(palette, from, to)) render();
}

function toggle(c){if(palette.some(p=>p.hex===c.hex))remove(c.hex);else add(c)}
let shadeRevealFrame=0;
const SHADE_SCROLL_MS=120;
/* Palette selection and inline shade controls */
function choose(hex){
 selected=selected===hex?null:hex;
 cancelAnimationFrame(shadeRevealFrame);
 shadeRevealFrame=0;
 if(selected)document.dispatchEvent(new Event('chroma:shadelearned'));
 syncSelection();renderControls();
 if(selected)revealShadeControls(selected);
}

function revealShadeControls(target){
 // Measure the full inner panel, not the currently animating grid row.
 // Scrolling starts alongside the 120ms reveal, without waiting for layout.
 const rect=controls.getBoundingClientRect();
 const viewport=window.visualViewport;
 const viewportBottom=viewport?viewport.offsetTop+viewport.height:innerHeight;
 const fullHeight=Math.max(controls.offsetHeight,controls.querySelector('.shade-inner').offsetHeight);
 const bottom=rect.top+fullHeight+3;
 const distance=bottom+16-viewportBottom;
 if(distance<=1)return;
 const start=window.scrollY;
 const pendingHeight=Math.max(0,fullHeight-controls.offsetHeight);
 const destination=Math.min(start+distance,Math.max(0,document.documentElement.scrollHeight+pendingHeight-innerHeight));
 if(destination<=start)return;
 if(matchMedia('(prefers-reduced-motion: reduce)').matches){
  window.scrollTo({top:destination,behavior:'instant'});
  return;
 }
 const began=performance.now();
 function advance(now){
  if(selected!==target||drag||resize){shadeRevealFrame=0;return}
  const progress=Math.min(1,Math.max(0,(now-began)/SHADE_SCROLL_MS));
  const ease=1-(1-progress)**3;
  window.scrollTo({top:start+(destination-start)*ease,behavior:'instant'});
  if(progress<1){shadeRevealFrame=requestAnimationFrame(advance);return}
  // The browser may clamp the final scroll while the last grid frame settles.
  shadeRevealFrame=window.scrollY<destination-1?requestAnimationFrame(()=>{
   shadeRevealFrame=0;
   if(selected===target&&!drag&&!resize)window.scrollTo({top:destination,behavior:'instant'});
  }):0;
 }
 shadeRevealFrame=requestAnimationFrame(advance);
}
function cancelShadeReveal(){
 if(shadeRevealFrame)cancelAnimationFrame(shadeRevealFrame);
 shadeRevealFrame=0;
}
document.addEventListener('touchstart',cancelShadeReveal,{passive:true});
document.addEventListener('wheel',cancelShadeReveal,{passive:true});
function syncSelection(){board.querySelectorAll('.block').forEach((b,i)=>{const on=palette[i]?.hex===selected;b.setAttribute('aria-pressed',String(on))});labels.querySelectorAll('.label-pick').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.color===selected)))}
/* Render the color rings and their scroll affordances */
function toggleRingSwatch(color,button){
 if(Date.now()<=suppressClickUntil)return;
 const wasPressed=button.getAttribute('aria-pressed')==='true';
 button.classList.remove('locking');
 toggle(color);
 // Rejected adds, removals, initial state and drags do not pulse.
 if(!wasPressed&&button.getAttribute('aria-pressed')==='true'&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
  button.classList.add('locking');
 }
}
function renderRings(){
 $('ringList').innerHTML=rings.map(r=>'<div class="ring-row" aria-label="Ring '+Number(r.n)+' '+r.name+'"><div class="ring-label"><span>Ring '+Number(r.n)+'</span> — '+r.name+'</div><div class="ring-colors" style="--count:'+r.colors.length+'">'+r.colors.map(([name,hex])=>'<button class="swatch" data-color="'+hex+'" aria-label="'+name+', ring '+Number(r.n)+'" aria-pressed="false" title="'+name+'"><i style="background:'+hex+'"></i></button>').join('')+'</div><div class="ring-scroll-track" aria-hidden="true"><span></span></div></div>').join('');
 $('ringList').querySelectorAll('.swatch').forEach(b=>{const c=colors.find(x=>x.hex===b.dataset.color);b.addEventListener('pointerdown',e=>{if(e.pointerType!=='touch')startDrag(e,'source',c,b)});b.addEventListener('click',()=>toggleRingSwatch(c,b));const clearLock=e=>{if(e.animationName==='swatch-lock')b.classList.remove('locking')};b.addEventListener('animationend',clearLock);b.addEventListener('animationcancel',clearLock)});
 // Native horizontal browsing for touch and trackpads; a slim draggable track
 // also makes the overflow discoverable to mouse users.
 $('ringList').querySelectorAll('.ring-row').forEach(row=>{
  const strip=row.querySelector('.ring-colors'),track=row.querySelector('.ring-scroll-track'),thumb=track.firstElementChild;
  function updateTrack(){
   const width=strip.clientWidth,total=strip.scrollWidth;
   const overflowing=total>width+1;
   track.classList.toggle('has-overflow',overflowing);
   thumb.style.width=(total?Math.min(100,width/total*100):100)+'%';
   thumb.style.left=(total?strip.scrollLeft/total*100:0)+'%';
  }
  strip.addEventListener('scroll',()=>{updateTrack();document.dispatchEvent(new Event('chroma:palettechange'))},{passive:true});
  strip.addEventListener('wheel',e=>{if(e.shiftKey&&Math.abs(e.deltaY)>Math.abs(e.deltaX)&&strip.scrollWidth>strip.clientWidth){e.preventDefault();strip.scrollLeft+=e.deltaY}},{passive:false});
  if('ResizeObserver' in window)new ResizeObserver(updateTrack).observe(strip);
  else window.addEventListener('resize',updateTrack);
  let tracking=null;
  function seek(e){const bounds=track.getBoundingClientRect(),fraction=Math.max(0,Math.min(1,(e.clientX-bounds.left)/bounds.width));strip.scrollLeft=fraction*strip.scrollWidth-strip.clientWidth/2}
  track.addEventListener('pointerdown',e=>{if(e.button!==0||!track.classList.contains('has-overflow'))return;e.preventDefault();tracking=e.pointerId;track.setPointerCapture(e.pointerId);seek(e)});
  track.addEventListener('pointermove',e=>{if(tracking===e.pointerId)seek(e)});
  ['pointerup','pointercancel','lostpointercapture'].forEach(type=>track.addEventListener(type,e=>{if(tracking===e.pointerId)tracking=null}));
  updateTrack();
 });
}
function syncRings(){$('ringList').querySelectorAll('.swatch').forEach(b=>{const on=palette.some(p=>p.hex===b.dataset.color);b.setAttribute('aria-pressed',String(on));if(!on)b.classList.remove('locking')})}
/* Render the composition canvas and legend */
function renderBoard(){
 board.classList.toggle('empty',!palette.length);board.innerHTML='';
 if(!palette.length){board.innerHTML='<span class="empty-message">Select a color</span>';return}
 let pos=0;palette.forEach((c,i)=>{
  const el=document.createElement('button');el.className='block';el.style.background=displayHex(c);el.style.width=c.weight+'%';el.style.setProperty('--weight',c.weight);el.dataset.index=i;el.setAttribute('aria-label',c.name+', '+Math.round(c.weight)+' percent. Select to adjust shade or drag to reorder.');
  el.addEventListener('pointerdown',e=>{if(e.pointerType!=='touch')startDrag(e,'board',c,el,i)});
  el.addEventListener('click',()=>{if(Date.now()>suppressClickUntil)choose(c.hex)});
  el.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'&&i>0){e.preventDefault();move(i,i-1);board.querySelectorAll('.block')[i-1]?.focus()}else if(e.key==='ArrowRight'&&i<palette.length-1){e.preventDefault();move(i,i+2);board.querySelectorAll('.block')[i+1]?.focus()}else if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();remove(c.hex)}});
  board.appendChild(el);pos+=c.weight;
  if(i<palette.length-1){
   const h=document.createElement('div');h.className='divider-handle';h.style.left=pos+'%';h.dataset.boundary=i;h.setAttribute('role','slider');h.tabIndex=0;h.setAttribute('aria-label','Adjust proportions between '+c.name+' and '+palette[i+1].name);h.setAttribute('aria-valuemin',String(MIN_SHARE));h.setAttribute('aria-valuemax',Math.round(c.weight+palette[i+1].weight-MIN_SHARE));h.setAttribute('aria-valuenow',Math.round(c.weight));
   h.addEventListener('pointerdown',e=>startResize(e,i,h));h.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();changeBoundary(i,palette[i].weight+(e.key==='ArrowRight'?5:-5));updateSizes(true);}});
   board.appendChild(h);
  }
 });
}
function percentages() { return ChromaPalette.percentages(palette); }
function renderLabels(){
 const values=percentages();
 labels.innerHTML=palette.map((c,i)=>'<div class="label"><button class="label-pick" data-color="'+c.hex+'" aria-label="Adjust '+c.name+'" aria-pressed="'+(selected===c.hex)+'"><i style="background:'+displayHex(c)+'"></i><span class="label-text"><strong>'+c.name+'</strong><span class="meta">Ring '+Number(c.ring)+'<span class="percentage is-hidden">'+values[i]+'%</span></span></span></button><button class="remove" data-color="'+c.hex+'" aria-label="Remove '+c.name+'" title="Remove '+c.name+'"><svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15"/></svg></button></div>').join('');
 labels.querySelectorAll('.remove').forEach(b=>b.onclick=()=>remove(b.dataset.color));
 labels.querySelectorAll('.label-pick').forEach(b=>b.onclick=()=>choose(b.dataset.color));
}
function updateLabels(show=false){const values=percentages();labels.querySelectorAll('.percentage').forEach((p,i)=>{p.textContent=values[i]+'%';p.classList.toggle('is-hidden',!show)})}
function selectedIndex(){return palette.findIndex(c=>c.hex===selected)}
function haptic(duration=9){try{navigator.vibrate?.(duration)}catch{}}
function renderControls(){
 const c=palette[selectedIndex()];controls.classList.toggle('is-open',!!c);controls.inert=!c;controls.setAttribute('aria-hidden',String(!c));
 if(!c)return;
 $('shadeName').textContent=c.name;shade.value=c.tone||0;
 shade.setAttribute('aria-label','Adjust '+c.name+' tone');
 shade.style.setProperty('--light',displayHex(c,Number(shade.min)));shade.style.setProperty('--base',c.hex);shade.style.setProperty('--deep',displayHex(c,Number(shade.max)));shade.style.setProperty('--thumb',displayHex(c));
 shade.setAttribute('aria-valuetext',toneText(+shade.value));$('shadeReset').disabled=+shade.value===0;
}
function toneText(v){return v===0?'Original color':(v<0?'Lighter':'Deeper')+', '+Math.abs(v)+' percent of available adjustment'}
function setTone(v){
 const c=palette[selectedIndex()];if(!c)return;const previous=c.tone||0;v=Math.max(-100,Math.min(100,v));c.tone=v;
 if(Math.round(previous/20)!==Math.round(v/20)||v===0&&previous!==0)haptic();
 const i=selectedIndex();shade.style.setProperty('--thumb',displayHex(c));board.querySelectorAll('.block')[i].style.background=displayHex(c);labels.querySelectorAll('.label i')[i].style.background=displayHex(c);
 shade.setAttribute('aria-valuetext',toneText(v));$('shadeReset').disabled=v===0;document.dispatchEvent(new Event('chroma:palettechange'));
}
shade.addEventListener('input',()=>setTone(+shade.value));$('shadeReset').onclick=()=>{shade.value=0;setTone(0)};
function render(){syncRings();renderBoard();renderLabels();syncSelection();renderControls();$('reset').disabled=!palette.length;document.dispatchEvent(new Event('chroma:palettechange'))}
function updateSizes(show=!!resize){let pos=0;board.querySelectorAll('.block').forEach((el,i)=>{const c=palette[i];el.style.width=c.weight+'%';el.style.setProperty('--weight',c.weight);el.setAttribute('aria-label',c.name+', '+Math.round(c.weight)+' percent. Select to adjust shade or drag to reorder.')});board.querySelectorAll('.divider-handle').forEach((el,i)=>{pos+=palette[i].weight;el.style.left=pos+'%';el.setAttribute('aria-valuenow',Math.round(palette[i].weight));el.setAttribute('aria-valuemax',Math.round(palette[i].weight+palette[i+1].weight-MIN_SHARE))});updateLabels(show);document.dispatchEvent(new Event('chroma:palettechange'))}
/* Drag-and-drop: one moving recess in a continuous composition */
function openGaps(){
 const d=drag;board.classList.add('dropping');d.from=palette.findIndex(c=>c.hex===d.color.hex);
 const blocks=[...board.querySelectorAll('.block')];
 board.style.setProperty('--drop-gap',(d.from>=0?palette[d.from].weight:100/(palette.length+1))+'%');
 blocks.forEach((b,i)=>{b.style.order=2*i+1;b.classList.toggle('drag-removed',i===d.from)});
 for(let i=0;i<=blocks.length;i++){
  if(d.from>=0&&i===d.from+1)continue;
  const slot=document.createElement('div');slot.className='drop-slot';slot.dataset.slot=i;slot.style.order=2*i;slot.setAttribute('aria-hidden','true');board.appendChild(slot);
 }
 d.shown=null;d.target=null;if(d.from>=0)setGap(d.from,false);
}
function setGap(target,animate=true){
 if(!drag||target===drag.shown)return;
 const blocks=[...board.querySelectorAll('.block:not(.drag-removed)')],old=blocks.map(b=>b.getBoundingClientRect().left);
 blocks.forEach(b=>b.getAnimations().forEach(a=>a.cancel()));
 board.querySelectorAll('.drop-slot').forEach(s=>s.classList.toggle('active',Number(s.dataset.slot)===target));drag.shown=target;
 if(animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches)blocks.forEach((b,i)=>{const dx=old[i]-b.getBoundingClientRect().left;if(Math.abs(dx)>1)b.animate([{transform:'translateX('+dx+'px)'},{transform:'translateX(0)'}],{duration:190,easing:'cubic-bezier(.22,.75,.25,1)'})});
 document.dispatchEvent(new Event('chroma:palettechange'));
}
function startDrag(e,type,color,el,index){
 if(e.button!==0||drag||resize)return;drag={id:e.pointerId,type,color,el,index,x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,moved:false,touch:false,target:null};
 try{el.setPointerCapture(e.pointerId)}catch{}
}
function activateDrag(){
 if(!drag||drag.moved)return;
 const existing=palette.find(c=>c.hex===drag.color.hex);
 if(!existing&&palette.length>=MAX_COLORS){toast(LIMIT_MESSAGE);suppressClickUntil=Date.now()+400;finishDrag(true);return}
 drag.moved=true;
 const bounds=drag.el.getBoundingClientRect(),ghost=document.createElement('div');
 ghost.className='drag-ghost'+(drag.touch?' touch-anchored':'');ghost.style.background=drag.type==='source'?drag.color.hex:displayHex(drag.color);
 const liftScale=drag.touch ? .85 : .7;
 ghost.style.width=(bounds.width*liftScale)+'px';ghost.style.height=(bounds.height*liftScale)+'px';
 if(drag.touch){ghost.style.transformOrigin=(drag.anchorX*100)+'% '+(drag.anchorY*100)+'%';drag.ghostWidth=bounds.width*liftScale;drag.ghostHeight=bounds.height*liftScale}
 document.body.appendChild(ghost);drag.ghost=ghost;
 drag.el.classList.remove('locking');drag.el.classList.add('moving');openGaps();
 if(drag.touch)haptic(12);
 refreshDrop();autoFrame=requestAnimationFrame(autoScroll);
}
function refreshDrop(){
 if(!drag?.moved)return;const {lastX:x,lastY:y}=drag;
 if(drag.touch){drag.ghost.style.left=(x-drag.anchorX*drag.ghostWidth)+'px';drag.ghost.style.top=(y-drag.anchorY*drag.ghostHeight)+'px'}
 else{drag.ghost.style.left=x+'px';drag.ghost.style.top=(y-12)+'px'}
 const r=board.getBoundingClientRect(),slots=[...board.querySelectorAll('.drop-slot')];
 let target=null;
 if(x>=r.left-12&&x<=r.right+12&&y>=r.top-20&&y<=r.bottom+20){
  const active=slots.find(s=>s.classList.contains('active')),rect=active?.getBoundingClientRect();
  if(rect&&x>=rect.left-5&&x<=rect.right+5)target=Number(active.dataset.slot);
  else{let nearest=Infinity;slots.forEach(s=>{const p=s.getBoundingClientRect(),distance=Math.abs(x-(p.left+p.right)/2);if(distance<nearest){nearest=distance;target=Number(s.dataset.slot)}})}
 }
 if(target!==drag.target){
  if(drag.touch&&target!==null)haptic(7);
  drag.target=target;if(target!==null)setGap(target);else if(drag.from<0)setGap(null);
 }
 board.classList.toggle('accepting',target!==null);drag.ghost.classList.toggle('over-target',target!==null);
}
function autoScroll(){
 autoFrame=0;if(!drag?.moved)return;const y=drag.lastY,edge=70,speed=y<edge?-Math.ceil((edge-y)/8):y>innerHeight-edge?Math.ceil((y-innerHeight+edge)/8):0;
 if(speed){window.scrollBy(0,speed);refreshDrop()}
 autoFrame=requestAnimationFrame(autoScroll);
}
function dragMove(e){
 if(!drag||drag.touch||drag.id!==e.pointerId)return;drag.lastX=e.clientX;drag.lastY=e.clientY;
 if(!drag.moved){if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<7)return;activateDrag()}
 if(!drag)return;if(e.cancelable)e.preventDefault();refreshDrop();
}
function finishDrag(cancel=false){
 if(!drag)return;const d=drag;drag=null;clearTimeout(d.timer);cancelAnimationFrame(autoFrame);autoFrame=0;
 d.ghost?.remove();d.el.classList.remove('moving');
 board.classList.remove('dropping','accepting');board.querySelectorAll('.drop-slot').forEach(s=>s.remove());
 board.querySelectorAll('.block').forEach(b=>{b.classList.remove('drag-removed');b.style.removeProperty('order');b.getAnimations().forEach(a=>a.cancel())});board.style.removeProperty('--drop-gap');
 if(!d.moved)return;suppressClickUntil=Date.now()+400;
 if(cancel||d.target===null){document.dispatchEvent(new Event('chroma:palettechange'));return}
 const index=palette.findIndex(c=>c.hex===d.color.hex);
 if(index>=0)move(index,d.target);else add(d.color,d.target);

 if(d.touch)haptic(14);
}
document.addEventListener('pointermove',dragMove,{passive:false});
document.addEventListener('pointerup',e=>{if(drag&&!drag.touch&&drag.id===e.pointerId)finishDrag()});
document.addEventListener('pointercancel',e=>{if(drag&&!drag.touch&&drag.id===e.pointerId)finishDrag(true)});
function touchStart(e){
 if(drag||resize||e.touches.length!==1)return;
 const el=e.target.closest('.swatch,.block');if(!el)return;
 const source=el.classList.contains('swatch'),index=source?undefined:Number(el.dataset.index),color=source?colors.find(c=>c.hex===el.dataset.color):palette[index],t=e.changedTouches[0];if(!color)return;
 const bounds=el.getBoundingClientRect(),fraction=(v,start,size)=>Math.max(0,Math.min(1,(v-start)/Math.max(1,size)));
 drag={id:t.identifier,type:source?'source':'board',color,el,index,x:t.clientX,y:t.clientY,lastX:t.clientX,lastY:t.clientY,moved:false,touch:true,target:null,anchorX:fraction(t.clientX,bounds.left,bounds.width),anchorY:fraction(t.clientY,bounds.top,bounds.height)};
 drag.timer=setTimeout(activateDrag,300);
}
[board,$('ringList')].forEach(el=>el.addEventListener('touchstart',touchStart,{passive:true}));
function matchingTouch(e){return [...e.changedTouches].find(t=>t.identifier===drag?.id)}
document.addEventListener('touchmove',e=>{
 if(!drag?.touch)return;const t=matchingTouch(e);if(!t)return;drag.lastX=t.clientX;drag.lastY=t.clientY;
 if(!drag.moved){if(Math.hypot(t.clientX-drag.x,t.clientY-drag.y)>10){finishDrag(true)}return}
 if(e.cancelable)e.preventDefault();refreshDrop();
},{passive:false});
document.addEventListener('touchend',e=>{if(!drag?.touch||!matchingTouch(e))return;if(drag.moved&&e.cancelable)e.preventDefault();finishDrag()},{passive:false});
document.addEventListener('touchcancel',e=>{if(drag?.touch&&matchingTouch(e))finishDrag(true)});
/* Resize adjacent palette colors */
function changeBoundary(i, next) { ChromaPalette.changeBoundary(palette, i, next); }
function startResize(e,i,el){if(e.button!==0||drag||resize)return;e.stopPropagation();resize={id:e.pointerId,i,start:e.clientX,startY:e.clientY,weight:palette[i].weight,width:board.clientWidth,el,touch:e.pointerType==='touch',moved:false};el.setPointerCapture(e.pointerId)}
document.addEventListener('pointermove',e=>{
 if(!resize||resize.id!==e.pointerId)return;
 const dx=e.clientX-resize.start,dy=e.clientY-resize.startY;
 if(!resize.moved){if(Math.abs(dx)<3||resize.touch&&Math.abs(dy)>Math.abs(dx))return;resize.moved=true;resize.el.classList.add('resizing');updateLabels(true)}
 if(e.cancelable)e.preventDefault();changeBoundary(resize.i,resize.weight+dx/resize.width*100);updateSizes(true);
},{passive:false});
function finishResize(e,cancel=false){if(resize?.id!==e.pointerId)return;const r=resize;resize=null;r.el.classList.remove('resizing');updateLabels(false);}
document.addEventListener('pointerup',e=>finishResize(e));document.addEventListener('pointercancel',e=>finishResize(e,true));
$('reset').onclick=()=>{selected=null;palette=[];render()};
[board,$('ringList')].forEach(el=>el.addEventListener('contextmenu',e=>{if(matchMedia('(pointer:coarse)').matches)e.preventDefault()}));
renderRings();render();

/* The shade invitation fades inside the palette tile while colors stay still. */
(function initShadeCue(){
 const coarse=matchMedia('(hover:none),(pointer:coarse)').matches;
 function visible(el,threshold){
  if(el.hidden)return false;
  const r=el.getBoundingClientRect(),header=document.querySelector('.site-masthead').getBoundingClientRect();
  return r.height>0&&Math.max(0,Math.min(r.bottom,innerHeight)-Math.max(r.top,header.bottom))>=r.height*threshold;
 }
 // Show the shade invitation on the widest visible palette tile. Replay
 // only after leaving and returning to the palette, never in a loop.
 const shadeCue=(function(){
  const key='chroma:shade-tile-learned-v1';
  let learned=false,inView=false,pending=0,expiry=0,tile=null,copy=null;
  try{learned=sessionStorage.getItem(key)==='1'}catch{}
  function clear(){
   clearTimeout(pending);clearTimeout(expiry);pending=expiry=0;
   copy?.remove();tile=copy=null;
  }
  function stop(){
   learned=true;try{sessionStorage.setItem(key,'1')}catch{}clear();
  }
  function accessibleInk(color){
   const rgb=color.match(/[\d.]+/g)?.slice(0,3).map(Number)||[255,255,255];
   const lin=rgb.map(v=>{const x=v/255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4});
   const luminance=.2126*lin[0]+.7152*lin[1]+.0722*lin[2];
   if(luminance<=1.05/4.5-.05)return '#fff';
   const maxInk=(luminance+.05)/4.5-.05;
   const channel=Math.min(102,Math.floor(255*(maxInk<=.0031308?12.92*maxInk:1.055*maxInk**(1/2.4)-.055)));
   return 'rgb('+channel+', '+channel+', '+channel+')';
  }
  function eligible(){return !learned&&!selected&&palette.length>0&&visible(board,.7)&&document.visibilityState==='visible'}
  function show(){
   pending=0;if(!eligible())return;
   if(drag||resize){pending=setTimeout(show,350);return}
   const candidates=[...board.querySelectorAll('.block[aria-pressed=false]')].sort((a,b)=>b.clientWidth-a.clientWidth);
   tile=candidates[0];if(!tile)return;
   copy=document.createElement('span');copy.className='shade-tile-cue';copy.setAttribute('aria-hidden','true');
   copy.textContent=coarse?'tap to adjust shade':'click to adjust shade';
   copy.style.color=accessibleInk(getComputedStyle(tile).backgroundColor);
   tile.append(copy);
   expiry=setTimeout(clear,6000);
  }
  function check(){
   if(tile&&!tile.isConnected)clear();
   if(!eligible()){inView=false;clear();return}
   if(inView)return;inView=true;pending=setTimeout(show,1100);
  }
  document.addEventListener('chroma:shadelearned',stop);
  return {check};
 })();
 function check(){shadeCue.check()}
 if('IntersectionObserver' in window){
  const observer=new IntersectionObserver(check,{threshold:[0,.55,.6,.7,.9,1]});observer.observe(board);
 }
 window.addEventListener('scroll',check,{passive:true});window.addEventListener('resize',check);
 document.addEventListener('visibilitychange',check);document.addEventListener('chroma:palettechange',check);
 check();
})();
