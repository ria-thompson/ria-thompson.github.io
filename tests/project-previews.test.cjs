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
test('project title responds immediately, preview waits only 45ms',()=>{
  const s=setup();
  s.controller.enter('chroma');
  assert.deepEqual(s.state,{intent:'chroma',open:null});
  assert.equal([...s.timers.values()][0].delay,45);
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
test('leaving has a generous grace period and re-entry cancels collapse',()=>{
  const s=setup();
  s.controller.enter('books');s.tick();s.controller.leave();
  assert.equal([...s.timers.values()][0].delay,200);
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

test('re-entering the expanded row keeps the same preview open',()=>{
  const s=setup();
  s.controller.enter('books');s.tick();s.controller.enter('books');
  assert.deepEqual(s.state,{intent:'books',open:'books'});
  assert.equal(s.timers.size,0);
});

test('each personal project is a single native link enclosing title, date and preview',()=>{
  const {readFileSync}=require('node:fs');
  const html=readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8');
  const section=html.match(/<section class="experience projects"[\s\S]*?<\/section>/)[0];
  const rows=[...section.matchAll(/<li>([\s\S]*?)<\/li>/g)];
  assert.equal(rows.length,4);
  const destinations=['please-take-one/','https://52slow.xyz/','https://girlzread.com/','chroma/'];
  assert.ok(rows[0][1].includes('<span class="date">2027</span>'));
  assert.ok(rows[1][1].includes('<span class="date">2027</span>'));
  rows.forEach(([,row],i)=>{
    assert.match(row,/^\s*<a class="cue-link project-link"[^>]*>[\s\S]*<\/a>\s*$/);
    assert.equal([...row.matchAll(/<a\s/g)].length,1);
    assert.ok(row.includes('href="'+destinations[i]+'"'));
    assert.ok(row.includes('class="project-title"'));
    assert.ok(row.includes('class="date"'));
    assert.ok(row.includes('class="project-preview"'));
    assert.ok(row.includes('aria-describedby="project-description-'+i+'"'));
    assert.ok(row.includes('id="project-description-'+i+'"'));
  });
});

test('Please Take One has a canonical route and a working legacy redirect',()=>{
  const {readFileSync,existsSync}=require('node:fs');
  const path=require('node:path');
  const html=readFileSync(path.join(__dirname,'../please-take-one/index.html'),'utf8');
  assert.ok(html.includes('<title>Please Take One — Ria Thompson</title>'));
  assert.ok(html.includes('rel="canonical" href="https://riathompson.com/please-take-one/"'));
  for(const asset of ['dispenser.webp','steel-wastebasket-front.webp','paper-grain.webp','crumpled.webp','reference-1.webp','reference-2.webp','reference-3.webp','reference-4.jpeg','reference-6.jpeg','reference-8.webp','reference-9.webp','reference-10.png','reference-11.webp','reference-12.webp','reference-13.jpeg','reference-14.jpeg','enough-ticket.png']){
    assert.ok(existsSync(path.join(__dirname,'../please-take-one',asset)),asset);
  }
  const legacy=readFileSync(path.join(__dirname,'../insp-o-matic/index.html'),'utf8');
  assert.ok(legacy.includes('url=/please-take-one/'));
  assert.ok(legacy.includes("location.replace('/please-take-one/'+location.search+location.hash)"));
});
