const $=id=>document.getElementById(id);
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
function normalize(){if(!palette.length)return;const total=palette.reduce((s,c)=>s+c.weight,0);palette.forEach(c=>c.weight=c.weight/total*100)}
function add(color,index=palette.length){
 if(palette.some(p=>p.hex===color.hex))return;
 if(palette.length===4){toast('Remove a color to add another');return}
 const portion=100/(palette.length+1);
 palette.forEach(p=>p.weight*=1-portion/100);
 palette.splice(Math.min(palette.length,Math.max(0,index)),0,{...color,weight:portion});
 const deficit=palette.reduce((s,p)=>s+Math.max(0,8-p.weight),0),surplus=palette.reduce((s,p)=>s+Math.max(0,p.weight-8),0);
 if(deficit&&surplus)palette.forEach(p=>p.weight=p.weight<8?8:p.weight-deficit*(p.weight-8)/surplus);
 normalize();render();
}
function remove(hex){palette=palette.filter(c=>c.hex!==hex);if(selected===hex)selected=null;normalize();render()}
function move(from,to){if(from<0||from>=palette.length)return;const [item]=palette.splice(from,1);if(to>from)to--;palette.splice(Math.max(0,Math.min(palette.length,to)),0,item);render()}
function toggle(c){if(palette.some(p=>p.hex===c.hex))remove(c.hex);else add(c)}
function choose(hex){selected=selected===hex?null:hex;if(selected)document.dispatchEvent(new Event('chroma:shadelearned'));syncSelection();renderControls()}
function syncSelection(){board.querySelectorAll('.block').forEach((b,i)=>{const on=palette[i]?.hex===selected;b.classList.toggle('selected',on);b.setAttribute('aria-pressed',String(on))});labels.querySelectorAll('.label-pick').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.color===selected)))}
function renderRings(){
 $('ringList').innerHTML=rings.map(r=>'<div class="ring-row" aria-label="Ring '+Number(r.n)+' '+r.name+'"><div class="ring-label"><span>Ring '+Number(r.n)+'</span> — '+r.name+'</div><div class="ring-colors" style="--count:'+r.colors.length+'">'+r.colors.map(([name,hex])=>'<button class="swatch" data-color="'+hex+'" aria-label="'+name+', ring '+Number(r.n)+'" aria-pressed="false" title="'+name+'"><i style="background:'+hex+'"></i></button>').join('')+'</div><div class="ring-scroll-track" aria-hidden="true"><span></span></div></div>').join('');
 $('ringList').querySelectorAll('.swatch').forEach(b=>{const c=colors.find(x=>x.hex===b.dataset.color);b.addEventListener('pointerdown',e=>{if(e.pointerType!=='touch')startDrag(e,'source',c,b)});b.addEventListener('click',()=>{if(Date.now()>suppressClickUntil)toggle(c)})});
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
function syncRings(){$('ringList').querySelectorAll('.swatch').forEach(b=>b.setAttribute('aria-pressed',String(palette.some(p=>p.hex===b.dataset.color))))}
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
   const h=document.createElement('div');h.className='divider-handle';h.style.left=pos+'%';h.dataset.boundary=i;h.setAttribute('role','slider');h.tabIndex=0;h.setAttribute('aria-label','Adjust proportions between '+c.name+' and '+palette[i+1].name);h.setAttribute('aria-valuemin','8');h.setAttribute('aria-valuemax',Math.round(c.weight+palette[i+1].weight-8));h.setAttribute('aria-valuenow',Math.round(c.weight));
   h.addEventListener('pointerdown',e=>startResize(e,i,h));h.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();changeBoundary(i,palette[i].weight+(e.key==='ArrowRight'?5:-5));updateSizes(true);}});
   board.appendChild(h);
  }
 });
}
function percentages(){
 let values=palette.map(p=>Math.floor(p.weight)),remainder=100-values.reduce((a,b)=>a+b,0);
 palette.map((p,i)=>({i,f:p.weight-Math.floor(p.weight)})).sort((a,b)=>b.f-a.f).slice(0,Math.max(0,remainder)).forEach(x=>values[x.i]++);return values;
}
function renderLabels(){
 const values=percentages();
 labels.innerHTML=palette.map((c,i)=>'<div class="label"><button class="label-pick" data-color="'+c.hex+'" aria-label="Adjust '+c.name+'" aria-pressed="'+(selected===c.hex)+'"><i style="background:'+displayHex(c)+'"></i><span class="label-text"><strong>'+c.name+'</strong><span class="meta">Ring '+Number(c.ring)+'<span class="percentage is-hidden">'+values[i]+'%</span></span></span></button><button class="remove" data-color="'+c.hex+'" aria-label="Remove '+c.name+'" title="Remove '+c.name+'"><svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15"/></svg></button></div>').join('');
 labels.querySelectorAll('.remove').forEach(b=>b.onclick=()=>remove(b.dataset.color));
 labels.querySelectorAll('.label-pick').forEach(b=>b.onclick=()=>choose(b.dataset.color));
}
function updateLabels(show=false){const values=percentages();labels.querySelectorAll('.percentage').forEach((p,i)=>{p.textContent=values[i]+'%';p.classList.toggle('is-hidden',!show)})}
function selectedIndex(){return palette.findIndex(c=>c.hex===selected)}
// Small, editorial lightness limits: preserve each base swatch's HSL hue and
// saturation. The rings are qualitative styling categories, not numeric classifications.
const toneLimits={'01':.02,'02':.04,'03':.045,'04':.05};
function displayHex(c,tone=c.tone||0){
 if(!tone)return c.hex;
 const n=parseInt(c.hex.slice(1),16),rgb=[n>>16,(n>>8)&255,n&255].map(v=>v/255);
 const lo=Math.min(...rgb),hi=Math.max(...rgb),l=(lo+hi)/2,chroma=hi-lo;
 const limit=toneLimits[c.ring]??.04;
 const next=Math.max(.025,Math.min(.97,l-Math.max(-100,Math.min(100,tone))/100*limit));
 const sat=chroma?chroma/(1-Math.abs(2*l-1)):0;
 const newChroma=sat*(1-Math.abs(2*next-1)),scale=chroma?newChroma/chroma:0;
 return '#'+rgb.map(v=>Math.max(0,Math.min(255,Math.round((next+(v-l)*scale)*255))).toString(16).padStart(2,'0')).join('');
}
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
function updateSizes(show=!!resize){let pos=0;board.querySelectorAll('.block').forEach((el,i)=>{const c=palette[i];el.style.width=c.weight+'%';el.style.setProperty('--weight',c.weight);el.setAttribute('aria-label',c.name+', '+Math.round(c.weight)+' percent. Select to adjust shade or drag to reorder.')});board.querySelectorAll('.divider-handle').forEach((el,i)=>{pos+=palette[i].weight;el.style.left=pos+'%';el.setAttribute('aria-valuenow',Math.round(palette[i].weight));el.setAttribute('aria-valuemax',Math.round(palette[i].weight+palette[i+1].weight-8))});updateLabels(show);document.dispatchEvent(new Event('chroma:palettechange'))}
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
 if(!existing&&palette.length>=4){toast('Remove a color to add another');suppressClickUntil=Date.now()+400;finishDrag(true);return}
 drag.moved=true;
 if(drag.type==='source')document.dispatchEvent(new Event('chroma:grablearned'));
 const bounds=drag.el.getBoundingClientRect(),ghost=document.createElement('div');
 ghost.className='drag-ghost'+(drag.touch?' touch-anchored':'');ghost.style.background=drag.type==='source'?drag.color.hex:displayHex(drag.color);
 const liftScale=drag.touch ? .85 : .7;
 ghost.style.width=(bounds.width*liftScale)+'px';ghost.style.height=(bounds.height*liftScale)+'px';
 if(drag.touch){ghost.style.transformOrigin=(drag.anchorX*100)+'% '+(drag.anchorY*100)+'%';drag.ghostWidth=bounds.width*liftScale;drag.ghostHeight=bounds.height*liftScale}
 document.body.appendChild(ghost);drag.ghost=ghost;
 drag.el.classList.add('moving');openGaps();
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
function changeBoundary(i,next){const total=palette[i].weight+palette[i+1].weight;next=Math.max(8,Math.min(total-8,next));palette[i].weight=next;palette[i+1].weight=total-next}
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

/* Contextual hints teach two distinct gestures. The shade invitation is
   inside the tile and fades with its inset; the grab hint stays until learned. */
(function initGestureCues(){
 const coarse=matchMedia('(hover:none),(pointer:coarse)').matches;
 const ringRow=$('ringList').querySelectorAll('.ring-row')[1];
 const ringStrip=ringRow.querySelector('.ring-colors');
 const ringHint=document.createElement('span');
 ringHint.className='ring-cue';ringHint.textContent=coarse?'hold to grab':'drag a color';ringHint.setAttribute('aria-hidden','true');
 ringRow.querySelector('.ring-label').append(ringHint);
 function visible(el,threshold){
  if(el.hidden)return false;
  const r=el.getBoundingClientRect(),header=document.querySelector('.site-masthead').getBoundingClientRect();
  return r.height>0&&Math.max(0,Math.min(r.bottom,innerHeight)-Math.max(r.top,header.bottom))>=r.height*threshold;
 }
 function getVisibleSwatch(){
  const bounds=ringStrip.getBoundingClientRect();
  return [...ringStrip.querySelectorAll('.swatch[aria-pressed=false]')].find(el=>{
   const r=el.getBoundingClientRect();
   return Math.min(r.right,bounds.right)-Math.max(r.left,bounds.left)>=r.width*.9;
  });
 }
 function makeCue({key,hint,eligible,target,animation,event}){
  let learned=false,shown=false,pending=0,pulsing=null;
  try{learned=sessionStorage.getItem(key)==='1'}catch{}
  function notify(){document.dispatchEvent(new Event('chroma:cuechange'))}
  function stop(){
   if(learned)return;learned=true;
   try{sessionStorage.setItem(key,'1')}catch{}
   clearTimeout(pending);pending=0;
   hint.classList.remove('is-cue-visible');hint.setAttribute('aria-hidden','true');
   pulsing?.classList.remove(animation);pulsing=null;notify();
  }
  function check(){
   if(learned||shown)return;
   if(!eligible()||document.visibilityState!=='visible'){clearTimeout(pending);pending=0;return}
   if(pending)return;
   pending=setTimeout(()=>{
    pending=0;if(learned||shown||!eligible()||document.visibilityState!=='visible')return;
    if(drag||resize){check();return}
    shown=true;hint.classList.add('is-cue-visible');hint.setAttribute('aria-hidden','false');
    pulsing=target();
    if(pulsing){const el=pulsing;el.classList.add(animation);el.addEventListener('animationend',()=>{el.classList.remove(animation);if(pulsing===el)pulsing=null},{once:true})}
    notify();
   },1100);
  }
  document.addEventListener(event,stop);
  return {check};
 }
 const ringCue=makeCue({key:'chroma:grab-learned-v1',hint:ringHint,eligible:()=>visible(ringRow,.9),target:getVisibleSwatch,animation:'ring-cue-pulse',event:'chroma:grablearned'});
 // Show the shade invitation on the widest visible palette tile. Replay
 // only after leaving and returning to the palette, never in a loop.
 const shadeCue=(function(){
  const key='chroma:shade-tile-learned-v1';
  let learned=false,inView=false,pending=0,expiry=0,tile=null,copy=null;
  try{learned=sessionStorage.getItem(key)==='1'}catch{}
  function clear(){
   clearTimeout(pending);clearTimeout(expiry);pending=expiry=0;
   tile?.classList.remove('shade-cue-pulse');copy?.remove();tile=copy=null;
  }
  function stop(){
   learned=true;try{sessionStorage.setItem(key,'1')}catch{}clear();
  }
  function accessibleInk(color){
   const rgb=color.match(/[\d.]+/g)?.slice(0,3).map(Number)||[255,255,255];
   const lin=rgb.map(v=>{const x=v/255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4});
   return .2126*lin[0]+.7152*lin[1]+.0722*lin[2]>.179?'#111':'#fff';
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
   tile.append(copy);tile.classList.add('shade-cue-pulse');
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
 function check(){ringCue.check();shadeCue.check()}
 if('IntersectionObserver' in window){
  const observer=new IntersectionObserver(check,{threshold:[0,.55,.6,.7,.9,1]});[ringRow,board].forEach(el=>observer.observe(el));
 }
 window.addEventListener('scroll',check,{passive:true});window.addEventListener('resize',check);
 document.addEventListener('visibilitychange',check);document.addEventListener('chroma:palettechange',check);
 check();
})();
