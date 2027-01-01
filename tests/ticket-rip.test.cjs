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
const els={},doc={querySelector(k){return els[k]??=new El(k)},createElement(k){return new El(k)},body:new El('body')};const ctx=vm.createContext({document:doc,Image:class extends El{},window:{addEventListener(){}},matchMedia:()=>({matches:true}),innerWidth:1100,innerHeight:760,setTimeout,clearTimeout,performance,console,Math});
const source=fs.readFileSync(require('node:path').join(__dirname,'../please-take-one/index.html'),'utf8').match(/<script>([\s\S]*?)<\/script>/)[1];
vm.runInContext(source,ctx);const run=q=>vm.runInContext(q,ctx),sleep=()=>new Promise(r=>setTimeout(r,12));



(async()=>{
 const paper=els['#paper'];
 const events=[];
 ctx.ripEvents=events;
 run('foley=(name,delay=0)=>{if(name==="rip")ripEvents.push({delay,visible:paper.style.visibility})}');
 const evt=y=>({pointerId:1,button:0,clientX:400,clientY:y,preventDefault(){}});
 paper.listeners.pointerdown(evt(100));paper.listeners.pointermove(evt(110));paper.listeners.pointerup(evt(110));
 assert.equal(events.length,0,"Incomplete pull must not rip");
 const distance=run('threshold-base');
 paper.listeners.pointerdown(evt(100));paper.listeners.pointermove(evt(100+distance+10));
 assert.equal(events.length,0,"The paper is still held in the dispenser");
 paper.listeners.pointerup(evt(100+distance+10));
 assert.equal(events.length,1);
 assert.equal(events[0].delay,0);assert.equal(events[0].visible,'hidden');
 assert.equal(els['#collection'].children.length,1);
 await sleep();assert.equal(events.length,1);
 const wav=Buffer.from(run('foleyWav.rip'),'base64');
 const rate=wav.readUInt32LE(24),data=Array.from({length:(wav.length-44)/2},(_,i)=>wav.readInt16LE(44+i*2));
 const peak=Math.max(...data.map(Math.abs)),first=data.findIndex(x=>Math.abs(x)>peak*.2);
 assert.ok(first/rate<.006,"The audible rip must start within 6ms of playback");
 console.log('PASS: single rip on completed release only, stock hidden in the same event, strong onset within 6ms.');
})().catch(e=>{console.error(e);process.exitCode=1});
