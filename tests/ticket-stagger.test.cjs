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
 for(const width of [1100,390]){
  run('collection.children.length=0; active.clear(); seen.clear(); count=0; busy=false; prepare()');
  ctx.innerWidth=width;ctx.innerHeight=760;
  els['#bin'].getBoundingClientRect=()=>width===390?{left:260,right:390,top:580,bottom:740,width:130,height:160}:{left:900,right:1050,top:500,bottom:660,width:150,height:160};
  for(let i=0;i<2;i++){run('dispense()');await sleep()}
  const pos=t=>({x:parseFloat(t.style.left),y:parseFloat(t.style.top)});
  const first=els['#collection'].children[0],second=els['#collection'].children[1],a=pos(first),b=pos(second);
  run('dispense()');await sleep();
  const third=els['#collection'].children[2],c=pos(third);
  assert.deepEqual(pos(first),a);assert.deepEqual(pos(second),b);
  assert.ok(Math.abs(a.x-c.x)+Math.abs(a.y-c.y)>35,JSON.stringify({width,a,c}));
  assert.ok(c.x>=10&&c.x+third.offsetWidth<=width-9);
  assert.ok(c.y>=10&&c.y+third.offsetHeight<=ctx.innerHeight-9);
  run('dispense()');await sleep();
  const fourth=els['#collection'].children[3],d=pos(fourth);
  assert.ok(Math.abs(b.x-d.x)+Math.abs(b.y-d.y)>35,JSON.stringify({width,b,d}));
  console.log('PASS: third and fourth tickets stagger, existing tickets stay put, viewport '+width);
 }
})().catch(e=>{console.error(e);process.exitCode=1});
