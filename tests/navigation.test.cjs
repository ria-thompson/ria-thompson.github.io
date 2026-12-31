const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const js=fs.readFileSync(path.join(__dirname,'../home.js'),'utf8');
const homeCss=fs.readFileSync(path.join(__dirname,'../style.css'),'utf8');
const chromaCss=fs.readFileSync(path.join(__dirname,'../chroma/style.css'),'utf8');
const context=vm.createContext({});
vm.runInContext(js.slice(js.indexOf('function canShareWordmark'),js.indexOf('const wordmarkFonts')),context);
const viewport={top:0,left:0,right:1440,bottom:900};
const full={top:48,left:40,right:740,bottom:130,width:700,height:82};

test('only fully visible and settled wordmarks are shared',()=>{
  assert.equal(context.canShareWordmark(full,viewport,1),true);
  assert.equal(context.canShareWordmark({...full,top:-1},viewport,1),false);
  assert.equal(context.canShareWordmark({...full,bottom:910},viewport,1),false);
  assert.equal(context.canShareWordmark(full,viewport,.8),false);
  assert.equal(context.canShareWordmark({...full,width:0},viewport,1),false);
  assert.equal(context.canShareWordmark({...full,right:1450},viewport,1),false);
});
test('unavailable source disables both potential home shared elements',()=>{
  assert.match(homeCss,/html\.logo-no-source #homeWordmark,html\.logo-no-source #compactWordmark\{view-transition-name:none\}/);
  assert.match(chromaCss,/::view-transition-new\(ria-logo\):only-child\s*\{\s*animation: 180ms ease-out both chroma-fade-in/);
});
test('page entrances stagger sections, with both Chroma columns revealed together',()=>{
  assert.match(homeCss,/\.intro \{ animation-delay: 60ms; \}/);
  assert.match(homeCss,/\.experience \{ animation-delay: 120ms; \}/);
  assert.match(homeCss,/\.projects \{ animation-delay: 180ms; \}/);
  assert.doesNotMatch(homeCss,/\.experience li:nth-child\([^)]*\) \{ animation-delay/);
  assert.match(chromaCss,/\.chroma-surface \.palette, \.chroma-surface \.work \{\s*animation: section-enter 200ms [^;]+ 120ms backwards/);
});


test('handoff never shows the large wordmark while its top is clipped',()=>{
  const {shouldShowCompactWordmark:compact}=context;
  assert.equal(compact(full,0,0),false);
  assert.equal(compact({...full,top:0},0,48),false);
  assert.equal(compact({...full,top:-.5},0,48.5),true);
  assert.equal(compact({...full,top:-80,bottom:2},0,128),true);
  // Collapsing a preview can clamp scroll position back into the hero.
  // Keep the compact name until the full one is visible again.
  assert.equal(compact({...full,top:-20,bottom:62},0,68),true);
  assert.equal(compact({...full,top:10,bottom:92},0,38),false);
  assert.equal(compact({...full,top:4},8,10),true);
  assert.equal(compact({...full,top:-1},0,0),false);
});


test('wordmark begins at full size in the compact coordinate space',()=>{
  const pose=context.largeWordmarkPose({...full,top:-3},{left:40,top:25},100,25,0);
  assert.equal(pose.x,0);
  assert.equal(pose.y,-25);
  assert.equal(pose.scale,4);
});
test('wordmark morph interpolates smoothly and reverses from its current pose',()=>{
  const start={x:0,y:-25,scale:4},end={x:0,y:0,scale:1};
  const lerp=context.interpolateWordmarkPose;
  assert.equal(lerp(start,end,0).scale,4);
  assert.equal(lerp(start,end,1).scale,1);
  const mid=lerp(start,end,.5);
  assert.ok(mid.scale>1&&mid.scale<4);
  assert.equal(lerp(mid,start,0).scale,mid.scale);
  assert.equal(lerp(mid,start,1).scale,4);
  assert.equal(lerp(mid,start,1).y,-25);
});
