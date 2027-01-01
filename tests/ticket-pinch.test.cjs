const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
class El{
 constructor(name){this.name=name;this.children=[];this.style={setProperty(k,v){this[k]=v}};this.dataset={};this.attrs={};this.classList={add(){},remove(){},toggle(){}};this.listeners={};this.hidden=false;this.isConnected=true;this.offsetWidth=200;this.offsetHeight=180;this.clientWidth=55;this.scrollHeight=90;}
 append(...els){for(const e of els){e.parent=this;this.children.push(e);}}
 replaceChildren(){this.children=[]}
 remove(){this.isConnected=false;if(this.parent)this.parent.children=this.parent.children.filter(x=>x!==this)}
 querySelector(){return this.children[0]??new El('button')}
 setAttribute(k,v){this.attrs[k]=v}removeAttribute(k){delete this.attrs[k]}
 addEventListener(k,v){this.listeners[k]=v}
 setPointerCapture(){}focus(){}getAnimations(){return []}
 animate(){return {finished:Promise.resolve(),cancel(){}}}
 getBoundingClientRect(){const left=parseFloat(this.style.left)||0,top=parseFloat(this.style.top)||0;const scale=Number(this.dataset.poseScale)||1,a=(Number(this.dataset.angle)||0)*Math.PI/180,c=Math.abs(Math.cos(a)),s=Math.abs(Math.sin(a)),w=(this.offsetWidth*c+this.offsetHeight*s)*scale,h=(this.offsetWidth*s+this.offsetHeight*c)*scale,x=left+(this.offsetWidth-w)/2,y=top+(this.offsetHeight-h)/2;return this.name==='#bin'?{left:900,right:1050,top:500,bottom:660,width:150,height:160}:{left:x,top:y,right:x+w,bottom:y+h,width:w,height:h}}
 showModal(){} close(){}
}
const windowListeners={},els={},doc={querySelector(k){return els[k]??=new El(k)},createElement(k){return new El(k)},body:new El('body')};const ctx=vm.createContext({document:doc,Image:class extends El{},window:{addEventListener(k,v){windowListeners[k]=v}},matchMedia:()=>({matches:true}),innerWidth:1100,innerHeight:760,setTimeout,clearTimeout,performance,console,Math});
const source=fs.readFileSync(require('node:path').join(__dirname,'../please-take-one/index.html'),'utf8').match(/<script>([\s\S]*?)<\/script>/)[1];
vm.runInContext(source,ctx);const run=q=>vm.runInContext(q,ctx),sleep=()=>new Promise(r=>setTimeout(r,10));


const event=(id,x,y)=>({pointerId:id,pointerType:'touch',button:0,clientX:x,clientY:y,preventDefault(){},stopPropagation(){}});
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,a+' != '+b);
(async()=>{
run('dispense()');await sleep();const t=els['#collection'].children[0];
t.style.left='300px';t.style.top='200px';t.dataset.angle=0;t.dataset.poseScale=1;
const emit=(type,id,x,y)=>t.listeners[type](event(id,x,y));
emit('pointerdown',1,350,290);emit('pointerdown',2,450,290);
emit('pointermove',1,300,290);emit('pointermove',2,500,290);
near(Number(t.dataset.poseScale),2);near(parseFloat(t.style.left),300);
emit('pointermove',1,330,310);emit('pointermove',2,530,310);
near(Number(t.dataset.poseScale),2);near(parseFloat(t.style.left),330);near(parseFloat(t.style.top),220);
emit('pointerup',1,330,310);emit('pointerup',2,530,310);
near(Number(t.dataset.poseScale),2);assert.equal(run('active.size'),1);
emit('pointerdown',3,430,310);emit('pointermove',3,460,340);emit('pointerup',3,460,340);
near(Number(t.dataset.poseScale),2);near(parseFloat(t.style.left),360);near(parseFloat(t.style.top),250);
console.log('PASS: two-finger resize, midpoint anchoring, persistent scale and exact drag after resizing.');
// Second finger can land outside the ticket; window capture routes it to the held paper.
emit('pointerdown',4,410,340);windowListeners.pointerdown(event(5,510,340));
emit('pointermove',4,435,340);emit('pointermove',5,485,340);
near(Number(t.dataset.poseScale),1);
emit('pointerup',4,435,340);emit('pointerup',5,485,340);
near(Number(t.dataset.poseScale),1);
console.log('PASS: second finger outside paper shrinks ticket without disposal.');
// Pinch across the bin but do not discard until a separate one-finger drag/release.
emit('pointerdown',6,410,340);emit('pointerdown',7,510,340);
emit('pointermove',6,940,575);emit('pointermove',7,1010,575);
emit('pointerup',6,940,575);emit('pointerup',7,1010,575);assert.equal(run('active.size'),1);
assert.ok(t.isConnected);
console.log('PASS: resizing over the bin never causes disposal.');
const p=run('ticketPose')(t),g=(scale)=>({clientX:p.cx,clientY:p.cy,scale,preventDefault(){}});
t.listeners.gesturestart(g(1));t.listeners.gesturechange(g(1.5));t.listeners.gestureend(g(1.5));near(Number(t.dataset.poseScale),.7*1.5);
t.listeners.wheel({clientX:p.cx,clientY:p.cy,ctrlKey:true,deltaY:Math.log(2)/.008,preventDefault(){}});near(Number(t.dataset.poseScale),.7*1.5/2);
console.log('PASS: Safari gesture fallback and trackpad scaling.');
emit('pointerdown',8,975,575);emit('pointermove',8,980,580);emit('pointerup',8,980,580);
await sleep();await sleep();
assert.equal(run('active.size'),0);assert.equal(t.isConnected,false);
assert.equal(els['#bin'].children.filter(e=>e.className==='ball').length,1);
assert.ok(!source.includes('showModal'));
console.log('PASS: resized ticket can still be discarded; no modal viewer.');
run('dispense()');await sleep();const turned=els['#collection'].children.at(-1);
Object.assign(turned.style,{left:'300px',top:'200px',transform:'rotate(0deg) scale(1)'});turned.dataset.angle=0;turned.dataset.poseScale=1;
const turn=(type,id,x,y)=>turned.listeners[type](event(id,x,y));
// Two fingers start off-center, then turn 90°, spread by 50% and translate together.
turn('pointerdown',9,300,250);turn('pointerdown',10,400,250);
turn('pointermove',9,370,185);turn('pointermove',10,370,335);
near(Number(turned.dataset.angle),90);near(Number(turned.dataset.poseScale),1.5);
near(parseFloat(turned.style.left),210);near(parseFloat(turned.style.top),245);
near(parseFloat(turned.style['--shadow-angle']),90);
turn('pointerup',9,370,185);turn('pointerup',10,370,335);
near(Number(turned.dataset.angle),90);near(Number(turned.dataset.poseScale),1.5);
turn('pointerdown',11,310,335);turn('pointermove',11,330,365);turn('pointerup',11,330,365);
near(Number(turned.dataset.angle),90);near(parseFloat(turned.style.left),230);near(parseFloat(turned.style.top),275);
const center=run('ticketPose')(turned),nativeGesture=(scale,rotation)=>({clientX:center.cx,clientY:center.cy,scale,rotation,preventDefault(){}});
turned.listeners.gesturestart(nativeGesture(1,0));turned.listeners.gesturechange(nativeGesture(.8,-45));turned.listeners.gestureend(nativeGesture(.8,-45));
near(Number(turned.dataset.angle),45);near(Number(turned.dataset.poseScale),1.2);
near(parseFloat(turned.style.left),230);near(parseFloat(turned.style.top),275);
// Cross the +/-180° boundary without jumping or resetting the accumulated angle.
const point=(a)=>({x:center.cx+60*Math.cos(a*Math.PI/180),y:center.cy+60*Math.sin(a*Math.PI/180)});
let q=point(170);turn('pointerdown',12,center.cx,center.cy);turn('pointerdown',13,q.x,q.y);
q=point(190);turn('pointermove',13,q.x,q.y);near(Number(turned.dataset.angle),65);
turn('pointerup',12,center.cx,center.cy);turn('pointerup',13,q.x,q.y);
near(Number(turned.dataset.angle),65);assert.equal(run('active.size'),1);
console.log('PASS: off-center turn, scale, translation, angle persistence, fixed lighting, Safari rotation, and wraparound.');
})().catch(e=>{console.error(e);process.exitCode=1});
