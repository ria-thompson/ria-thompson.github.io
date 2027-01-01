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
 getBoundingClientRect(){const left=parseFloat(this.style.left)||0,top=parseFloat(this.style.top)||0;return this.name==='#bin'?{left:900,right:1050,top:500,bottom:660,width:150,height:160}:{left,top,right:left+this.offsetWidth,bottom:top+this.offsetHeight,width:this.offsetWidth,height:this.offsetHeight}}
 showModal(){} close(){}
}
let clock=0,frameId=0;const frames=new Map();const els={},doc={querySelector(k){return els[k]??=new El(k)},createElement(k){return new El(k)},body:new El('body')};const ctx=vm.createContext({document:doc,Image:class extends El{},window:{addEventListener(){}},matchMedia:()=>({matches:false}),innerWidth:1100,innerHeight:760,setTimeout,clearTimeout,performance:{now:()=>clock},requestAnimationFrame:fn=>{const id=++frameId;frames.set(id,fn);return id},cancelAnimationFrame:id=>frames.delete(id),console,Math});
const source=fs.readFileSync(require('node:path').join(__dirname,'../please-take-one/index.html'),'utf8').match(/<script>([\s\S]*?)<\/script>/)[1];
vm.runInContext(source,ctx);const run=q=>vm.runInContext(q,ctx),sleep=()=>new Promise(r=>setTimeout(r,12));




(async()=>{
 run('dispense()');
 const ticket=els['#collection'].children[0],x=parseFloat(ticket.style.left)+70,y=parseFloat(ticket.style.top)+50;
 const ptr=(a,b)=>({clientX:a,clientY:b,pointerId:1,button:0,preventDefault(){}});
 ticket.listeners.pointerdown(ptr(x,y));clock+=16;ticket.listeners.pointermove(ptr(x+70,y+32));
 const step=()=>{clock+=16;const f=[...frames.values()];frames.clear();for(const fn of f)fn(clock)};
 for(let i=0;i<3;i++)step();
 assert.ok(Math.abs(parseFloat(ticket.style['--flex-y']))>2);
 assert.equal(parseFloat(ticket.style.left),x-70+70);
 const x2=ticket.style.left,y2=ticket.style.top;
 for(let i=0;i<100;i++)step();
 assert.equal(ticket.style['--flex-x'],'0deg');assert.equal(ticket.style['--flex-y'],'0deg');assert.equal(ticket.style.left,x2);assert.equal(ticket.style.top,y2);
 ticket.listeners.pointerup(ptr(x+70,y+32));assert.equal(ticket.style['--paper-curl-scale'],'1');
 console.log('PASS: velocity-driven flex, exact drag, settles to flat while held, clears on release.');
})().catch(e=>{console.error(e);process.exitCode=1});
