const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname,'../chroma/app.js'),'utf8');
const css = fs.readFileSync(path.join(__dirname,'../chroma/style.css'),'utf8');
const section = source.slice(source.indexOf('let shadeRevealFrame=0;'),source.indexOf('function syncSelection()'));

function setup({bottom=900,height=130,visibleHeight=height,reduced=false}={}){
 const calls=[],callbacks=new Map();let next=0;
 const window={scrollY:100,visualViewport:{offsetTop:0,height:750},scrollTo(opts){calls.push(opts);this.scrollY=opts.top}};
 const context=vm.createContext({
  window,innerHeight:750,document:{documentElement:{scrollHeight:1500},addEventListener(){},dispatchEvent(){}},
  controls:{getBoundingClientRect:()=>({top:bottom-height}),offsetHeight:visibleHeight,querySelector:()=>({offsetHeight:height})},
  selected:'olive',drag:null,resize:null,
  performance:{now:()=>0},matchMedia:()=>({matches:reduced}),
  requestAnimationFrame(fn){callbacks.set(++next,fn);return next},
  cancelAnimationFrame(id){callbacks.delete(id)},Event:class {},
  syncSelection(){},renderControls(){}
 });
 vm.runInContext(section,context);
 const tick=now=>{const frame=callbacks.entries().next().value;if(frame){callbacks.delete(frame[0]);frame[1](now)}};
 return {context,calls,callbacks,tick};
}
test('selection insets rings and canvas but leaves legend colors at full size',()=>{
 assert.match(css,/\.swatch:not\(\.moving\)\[aria-pressed=true\] i\s*\{\s*box-shadow: inset 0 0 0 var\(--ring-selected-inset\)/);
 assert.match(css,/\.board:not\(\.dropping\) \.block\[aria-pressed=true\]::before\s*\{\s*box-shadow: inset 0 0 0 var\(--palette-inset\) #fff/);
 assert.match(css,/\.label-pick i\s*\{\s*border: 0;\s*box-shadow: none;\s*outline: none;/);
 assert.doesNotMatch(css,/\.label-pick\[aria-pressed=(?:true|false)\]/);
 assert.match(css,/\.label-pick:focus-visible/);
 assert.doesNotMatch(css,/,\s*@media/);
});
test('palette blocks share an equal inset based on the board height without changing ring tiles',()=>{
 assert.match(css,/--palette-inset: 5px/);
 assert.match(css,/@supports \(container-type: size\) and \(width: 1cqh\)\s*\{\s*\.board\s*\{\s*container-type: size;\s*--palette-inset: 2\.5cqh;/);
 assert.match(css,/--color-inset: 3px/);
 assert.match(css,/--ring-selected-inset: 4px/);
 assert.match(css,/\.board:not\(\.dropping\) \.block::before\s*\{[\s\S]*?box-shadow: none;\s*transition: box-shadow var\(--color-motion\)/);
 assert.match(css,/\.board:not\(\.dropping\) \.block\[aria-pressed=false\]:hover::before\s*\{\s*box-shadow: inset 0 0 0 var\(--palette-inset\) #fff/);
 assert.doesNotMatch(css,/--palette-inset: 6\.25%/);
 assert.match(css,/\.board\.dropping \.block::before,\.board\.dropping \.block::after\s*\{\s*display: none/);
});
test('ring swatches expand on press and settle on release, not after click',()=>{
 const hover=css.lastIndexOf('.swatch:not(.moving)[aria-pressed=false]:hover i');
 const press=css.indexOf('.swatch:not(.moving)[aria-pressed]:active i');
 assert.ok(hover>=0&&press>hover,'active rule overrides hover');
 assert.match(css,/@media\(prefers-reduced-motion:no-preference\)\s*\{\s*\.swatch:not\(\.moving\)\[aria-pressed\]:active i\s*\{\s*box-shadow: inset 0 0 0 1px #fff;\s*transition: box-shadow 45ms/);
 assert.match(css,/--color-inset: 3px;/);
 assert.match(css,/--color-motion: 90ms/);
 assert.doesNotMatch(css,/swatch-lock|\.locking/);
 assert.doesNotMatch(source,/locking|toggleRingSwatch/);
 assert.match(source,/b\.addEventListener\('click',\(\)=>\{if\(Date\.now\(\)>suppressClickUntil\)toggle\(c\)\}\)/);
});
test('reveal starts next frame and completes at 120ms without a delayed timer',()=>{
 const {context,calls,callbacks,tick}=setup();
 vm.runInContext('revealShadeControls("olive")',context);
 assert.equal(callbacks.size,1);
 tick(16);
 assert.ok(calls[0].top>100);
 tick(120);
 assert.equal(calls.at(-1).top,269);
 assert.equal(callbacks.size,0);
});
test('no scroll when shade is visible; reduced motion scrolls instantly',()=>{
 const visible=setup({bottom:700});
 vm.runInContext('revealShadeControls("olive")',visible.context);
 assert.equal(visible.callbacks.size,0);
 assert.equal(visible.calls.length,0);
 const reduced=setup({reduced:true});
 vm.runInContext('revealShadeControls("olive")',reduced.context);
 assert.equal(reduced.callbacks.size,0);
 assert.equal(reduced.calls[0].top,269);
});
test('new touch or wheel cancels the pending reveal',()=>{
 const {context,callbacks}=setup();
 vm.runInContext('revealShadeControls("olive"); cancelShadeReveal()',context);
 assert.equal(callbacks.size,0);
});

test('opening scroll uses full shade height while the panel is still collapsed',()=>{
 const {context,calls,tick}=setup({visibleHeight:0});
 vm.runInContext('revealShadeControls("olive")',context);
 tick(120);
 assert.equal(calls.at(-1).top,269);
});
test('shade panel expands and collapses with the same timing',()=>{
 assert.match(css,/grid-template-rows 120ms[\s\S]*?opacity 120ms[\s\S]*?transform 120ms/);
 assert.match(css,/\.label \.remove:hover\s*\{\s*color: #C83B35/);
});
