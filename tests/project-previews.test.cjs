const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createProjectPreviewController}=require('../project-previews.js');

function setup(){
  const timers=new Map();let next=0,state;
  const controller=createProjectPreviewController(value=>state=value,{
    schedule(fn,delay){timers.set(++next,{fn,delay});return next},
    cancel(id){timers.delete(id)}
  });
  const tick=()=>{
    const entry=timers.entries().next().value;
    if(entry){timers.delete(entry[0]);entry[1].fn()}
  };
  return {controller,timers,tick,get state(){return state}};
}
test('project title responds immediately, preview waits only 55ms',()=>{
  const s=setup();
  s.controller.enter('chroma');
  assert.deepEqual(s.state,{intent:'chroma',open:null});
  assert.equal([...s.timers.values()][0].delay,55);
  s.tick();
  assert.deepEqual(s.state,{intent:'chroma',open:'chroma'});
});
test('passing over a row briefly does not open it',()=>{
  const s=setup();
  s.controller.enter('books');s.controller.enter('chroma');s.tick();
  assert.deepEqual(s.state,{intent:'chroma',open:'chroma'});
  assert.equal(s.timers.size,0);
});
test('moving between open previews switches immediately',()=>{
  const s=setup();
  s.controller.enter('books');s.tick();s.controller.enter('slow');
  assert.deepEqual(s.state,{intent:'slow',open:'slow'});
  assert.equal(s.timers.size,0);
});
test('leaving has a short grace period and re-entry cancels collapse',()=>{
  const s=setup();
  s.controller.enter('books');s.tick();s.controller.leave();
  assert.equal([...s.timers.values()][0].delay,80);
  assert.equal(s.state.open,'books');
  s.controller.enter('books');
  assert.equal(s.timers.size,0);
  assert.deepEqual(s.state,{intent:'books',open:'books'});
  s.controller.leave();s.tick();
  assert.deepEqual(s.state,{intent:null,open:null});
});
test('keyboard focus opens immediately and dismiss cancels pending work',()=>{
  const s=setup();
  s.controller.enter('books');s.controller.enter('chroma',true);
  assert.deepEqual(s.state,{intent:'chroma',open:'chroma'});
  assert.equal(s.timers.size,0);
  s.controller.enter('slow');s.controller.clear();
  s.tick();
  assert.deepEqual(s.state,{intent:null,open:null});
});

test('fixed preview aligns to the first project and clamps against viewport edges',()=>{
  const {getPreviewTop}=require('../project-previews.js');
  assert.equal(getPreviewTop(240,190,800),248);
  assert.equal(getPreviewTop(700,190,800),586);
  assert.equal(getPreviewTop(0,190,800),24);
  assert.equal(getPreviewTop(240,190,800,24,0),240);
});
