const $=id=>document.getElementById(id);
const rings=[
{n:'01',name:'Black',colors:[['Black','#141414']]},
{n:'02',name:'Neutrals',colors:[['Midnight','#182333'],['Chocolate','#593a2c'],['Charcoal','#414344'],['Stone','#b9b3a4'],['Oat','#ded6c6'],['Chalk','#efeee8']]},
{n:'03',name:'No-color colors',colors:[['Olive','#828967'],['Muted teal','#507b78'],['Dusty blue','#87a4b4'],['Dusty violet','#85748d'],['Burgundy','#743b4a'],['Rust','#a45b43'],['Ochre','#bd9649']]},
{n:'04',name:'Bold colors',colors:[['Red','#df302b'],['Pink','#e89fbd'],['Mint','#d0e8d3'],['Cobalt','#3863bd'],['Lilac','#c6b4e3'],['Orange','#ed8b35'],['Lemon','#e4da58'],['Emerald','#119c63']]}
];
const colors=rings.flatMap(r=>r.colors.map(([name,hex])=>({name,hex,ring:r.n})));
let palette=[], drag=null, resize=null, toastTimer, suppressClickUntil=0;
const board=$('board'),zone=$('removeZone');
const initial=[{...colors.find(c=>c.name==='Olive'),weight:70},{...colors.find(c=>c.name==='Pink'),weight:30}];
palette=initial;
function toast(message){$('toast').textContent=message;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),2300)}
function normalize(){if(!palette.length)return;let total=palette.reduce((a,b)=>a+b.weight,0);palette=palette.map(c=>({...c,weight:c.weight/total*100}))}
function add(color,index=palette.length){if(palette.some(p=>p.hex===color.hex)){toast('This color is already in your palette');return}if(palette.length===4){toast('Remove a color to add another');return}const portion=palette.length?100/(palette.length+1):100;palette=palette.map(p=>({...p,weight:p.weight*(100-portion)/100}));palette.splice(Math.min(palette.length,Math.max(0,index)),0,{...color,weight:portion});let deficit=palette.reduce((a,p)=>a+Math.max(0,8-p.weight),0);let surplus=palette.reduce((a,p)=>a+Math.max(0,p.weight-8),0);if(deficit)palette=palette.map(p=>({...p,weight:p.weight<8?8:p.weight-deficit*(p.weight-8)/surplus}));normalize();render()}
function remove(hex){palette=palette.filter(c=>c.hex!==hex);normalize();render()}
function move(from,to){const [item]=palette.splice(from,1);if(to>from)to--;palette.splice(Math.max(0,Math.min(palette.length,to)),0,item);render()}
function toggle(c){if(palette.some(p=>p.hex===c.hex))remove(c.hex);else add(c)}
function renderRings(){ $('ringList').innerHTML=rings.map(r=>'<div class="ring-row" aria-label="Ring '+Number(r.n)+' '+r.name+'"><div class="ring-label"><span>Ring '+Number(r.n)+'</span> — '+r.name+'</div><div class="ring-colors" style="--count:'+r.colors.length+'">'+r.colors.map(([name,hex])=>'<button class="swatch" data-color="'+hex+'" aria-label="'+name+', ring '+Number(r.n)+'" aria-pressed="'+palette.some(p=>p.hex===hex)+'" title="'+name+'"><i style="background:'+hex+'"></i></button>').join('')+'</div></div>').join('');$('ringList').querySelectorAll('.swatch').forEach(b=>{const c=colors.find(x=>x.hex===b.dataset.color);b.addEventListener('pointerdown',e=>startDrag(e,'source',c,b));b.addEventListener('click',()=>{if(Date.now()>suppressClickUntil)toggle(c)})})}
function renderBoard(){board.classList.toggle('empty',!palette.length);board.innerHTML='';
 if(!palette.length){board.innerHTML='<span class="empty-message">Select a color</span>';return}
 let pos=0;palette.forEach((c,i)=>{
  let el=document.createElement('button');el.className='block';el.style.background=c.hex;el.style.width=c.weight+'%';el.dataset.index=i;el.setAttribute('aria-label',c.name+', '+Math.round(c.weight)+' percent. Drag to reorder, or use arrow keys.');el.addEventListener('pointerdown',e=>startDrag(e,'board',c,el,i));
  el.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'&&i>0){e.preventDefault();move(i,i-1);board.querySelectorAll('.block')[i-1]?.focus()}else if(e.key==='ArrowRight'&&i<palette.length-1){e.preventDefault();move(i,i+2);board.querySelectorAll('.block')[i+1]?.focus()}else if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();remove(c.hex)}});
  board.appendChild(el);pos+=c.weight;
  if(i<palette.length-1){let h=document.createElement('div');h.className='divider-handle';h.style.left=pos+'%';h.dataset.boundary=i;h.setAttribute('role','slider');h.setAttribute('tabindex','0');h.setAttribute('aria-label','Adjust proportions between '+c.name+' and '+palette[i+1].name);h.setAttribute('aria-valuemin','8');h.setAttribute('aria-valuemax',Math.round(c.weight+palette[i+1].weight-8));h.setAttribute('aria-valuenow',Math.round(c.weight));h.addEventListener('pointerdown',e=>startResize(e,i,h));h.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();changeBoundary(i,c.weight+(e.key==='ArrowRight'?5:-5));updateSizes();}});board.appendChild(h)}
 });
}
function renderLabels(){
 let percentages=palette.map(p=>Math.floor(p.weight));let remainder=100-percentages.reduce((a,b)=>a+b,0);
 palette.map((p,i)=>({i,f:p.weight-Math.floor(p.weight)})).sort((a,b)=>b.f-a.f).slice(0,remainder).forEach(x=>percentages[x.i]++);
 $('labels').innerHTML=palette.map((c,i)=>'<div class="label"><i style="background:'+c.hex+'"></i><div class="label-text"><strong>'+c.name+'</strong><span class="meta">Ring '+Number(c.ring)+'<span class="percentage'+(resize?'':' is-hidden')+'">'+percentages[i]+'%</span>'+'</span></div><button class="remove" data-color="'+c.hex+'" aria-label="Remove '+c.name+'" title="Remove '+c.name+'">×</button></div>').join('');
 $('labels').querySelectorAll('.remove').forEach(b=>b.onclick=()=>remove(b.dataset.color));
}
function render(){renderRings();renderBoard();renderLabels();$('reset').disabled=!palette.length}
function updateSizes(){let pos=0;board.querySelectorAll('.block').forEach((el,i)=>{const c=palette[i];el.style.width=c.weight+'%';el.setAttribute('aria-label',c.name+', '+Math.round(c.weight)+' percent. Drag to reorder, or use arrow keys.')});board.querySelectorAll('.divider-handle').forEach((el,i)=>{pos+=palette[i].weight;el.style.left=pos+'%';el.setAttribute('aria-valuenow',Math.round(palette[i].weight));});renderLabels()}
function inside(el,x,y){const r=el.getBoundingClientRect();return x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom}
function insertion(x){const blocks=[...board.querySelectorAll('.block')];let i=blocks.findIndex(b=>x<(b.getBoundingClientRect().left+b.getBoundingClientRect().right)/2);return i<0?blocks.length:i}
function marker(index){let pos=palette.slice(0,index).reduce((s,c)=>s+c.weight,0);let el=board.querySelector('.insert');if(!el){el=document.createElement('i');el.className='insert';board.appendChild(el)}el.style.left=pos+'%'}
function startDrag(e,type,color,el,index){if(e.button!==0||drag||resize)return;drag={id:e.pointerId,type,color,el,index,x:e.clientX,y:e.clientY,moved:false};el.setPointerCapture(e.pointerId)}
function dragMove(e){if(!drag||drag.id!==e.pointerId)return;const x=e.clientX,y=e.clientY;if(!drag.moved&&Math.hypot(x-drag.x,y-drag.y)<6)return;if(!drag.moved){drag.moved=true;let ghost=document.createElement('div');ghost.className='drag-ghost';ghost.style.background=drag.color.hex;document.body.appendChild(ghost);drag.ghost=ghost;if(drag.type==='board'){drag.el.classList.add('moving');zone.hidden=false}}e.preventDefault();drag.ghost.style.left=x+'px';drag.ghost.style.top=y+'px';const inBoard=inside(board,x,y);board.classList.toggle('target',inBoard);zone.classList.toggle('target',!zone.hidden&&inside(zone,x,y));if(inBoard&&palette.length)marker(insertion(x));else board.querySelector('.insert')?.remove()}
function endDrag(e,cancel=false){if(!drag||drag.id!==e.pointerId)return;let d=drag;drag=null;const moved=d.moved,inBoard=inside(board,e.clientX,e.clientY),inRemove=!zone.hidden&&inside(zone,e.clientX,e.clientY),target=insertion(e.clientX);d.ghost?.remove();d.el.classList.remove('moving');board.classList.remove('target');board.querySelector('.insert')?.remove();zone.classList.remove('target');zone.hidden=true;if(!moved||cancel)return;suppressClickUntil=Date.now()+350;if(d.type==='source'&&inBoard){const index=palette.findIndex(c=>c.hex===d.color.hex);if(index!==-1)move(index,target);else add(d.color,target)}else if(d.type==='board'&&inRemove)remove(d.color.hex);else if(d.type==='board'&&inBoard)move(d.index,target)}
document.addEventListener('pointermove',dragMove,{passive:false});document.addEventListener('pointerup',e=>endDrag(e));document.addEventListener('pointercancel',e=>endDrag(e,true));
function changeBoundary(i,next){let total=palette[i].weight+palette[i+1].weight;next=Math.max(8,Math.min(total-8,next));palette[i].weight=next;palette[i+1].weight=total-next}
function startResize(e,i,el){if(e.button!==0||drag||resize)return;e.stopPropagation();e.preventDefault();resize={id:e.pointerId,i,start:e.clientX,weight:palette[i].weight,width:board.clientWidth};el.setPointerCapture(e.pointerId);renderLabels()}
document.addEventListener('pointermove',e=>{if(!resize||resize.id!==e.pointerId)return;e.preventDefault();changeBoundary(resize.i,resize.weight+((e.clientX-resize.start)/resize.width)*100);updateSizes()},{passive:false});
document.addEventListener('pointerup',e=>{if(resize?.id===e.pointerId){resize=null;renderLabels()}});document.addEventListener('pointercancel',e=>{if(resize?.id===e.pointerId){resize=null;renderLabels()}});
$('reset').onclick=()=>{palette=[];render()};

render();
