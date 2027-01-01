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


async function takeDiscard(){
 const n=run('next');assert.ok(n);
 run('dispense()');await sleep();const ticket=els['#collection'].children.at(-1);assert.ok(ticket);
 await run('discard')(ticket);await sleep();assert.equal(ticket.isConnected,false);
 return n.src;
}
(async()=>{
 assert.equal(run('deckOrder.length'),12);
 assert.equal(run('references.some(r=>r.src==="reference-5.webp"||r.src==="reference-7.jpeg")'),false);
 assert.notEqual(run('JSON.stringify(shuffleDeck([0,1,2,3],()=>0))'),run('JSON.stringify(shuffleDeck([0,1,2,3],()=>.999))'));
 const expected=JSON.parse(run('JSON.stringify(deckOrder.map(i=>references[i].src))'));
 expected.splice(5,0,'enough-ticket.png');
 const all=new Set();
 for(let i=0;i<13;i++){
  const src=await takeDiscard();
  assert.ok(!all.has(src),"Discarded ticket returned: "+src);
  assert.equal(src==="enough-ticket.png",i===5,"Joke must be the sixth ticket only");
  assert.equal(src,expected[i],"Follow the new shuffled order");
  all.add(src);
 }
 assert.equal(all.size,13);assert.equal(run('seen.size'),13);
 assert.equal(run('next'),null);
 assert.equal(els['#paper'].style.visibility,'hidden');
 run('dispense()');await sleep();assert.equal(run('count'),13);
 assert.equal(els['#bin'].children.filter(e=>e.className==='ball').length,13);
 console.log('PASS: twelve unique memes, joke exactly sixth, discarded tickets never return.');
})().catch(e=>{console.error(e);process.exitCode=1});
