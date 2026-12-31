/* Preview controller: one open row, intentional hover delay, no nav interception. */
function createProjectPreviewController(render, {schedule=setTimeout,cancel=clearTimeout}={}) {
  let intent=null,open=null,pending=null;
  const repaint=()=>render({intent,open});
  function stop(){if(pending!==null){cancel(pending);pending=null}}
  function enter(row,immediate=false){
    if(intent===row&&(!immediate||open===row))return;
    stop();
    intent=row;
    // Once the interaction is underway, switch immediately to the next row.
    if(immediate||open!==null)open=row;
    repaint();
    if(open!==row)pending=schedule(()=>{pending=null;open=row;repaint()},45);
  }
  function leave(){
    stop();intent=null;repaint();
    pending=schedule(()=>{pending=null;open=null;repaint()},200);
  }
  function clear(){
    stop();intent=null;open=null;repaint();
  }
  return {enter,leave,clear};
}

if(typeof module==='object'&&module.exports){
  module.exports={createProjectPreviewController};
}else{
  (() => {
    const section=document.querySelector('.projects'),list=section?.querySelector('ul');
    if(!list)return;
    const rows=[...list.children],desktop=matchMedia('(min-width:840px) and (hover:hover) and (pointer:fine)');
    const controller=createProjectPreviewController(({intent,open})=>{
      rows.forEach(row=>{
        row.classList.toggle('is-preview-intent',row===intent);
        row.classList.toggle('is-preview-open',row===open);
      });
    });
    let x,y,pointerRow=null;
    function onPointer(event){
      if(!desktop.matches||event.pointerType==='touch')return;
      // A moving row can dispatch a pointer event even if the cursor is stationary.
      // Ignore those events so the expansion cannot chase its own layout change.
      if(event.clientX===x&&event.clientY===y)return;
      x=event.clientX;y=event.clientY;
      const row=event.target.closest('li');
      if(row&&rows.includes(row)&&row!==pointerRow){
        pointerRow=row;controller.enter(row);
      }
    }
    list.addEventListener('pointermove',onPointer,{passive:true});
    list.addEventListener('pointerover',onPointer,{passive:true});
    list.addEventListener('pointerleave',event=>{
      if(!desktop.matches||event.pointerType==='touch')return;
      x=y=undefined;pointerRow=null;
      const focused=document.activeElement;
      if(!list.contains(focused)||!focused.matches(':focus-visible'))controller.leave();
    });
    list.addEventListener('focusin',event=>{
      if(desktop.matches&&event.target.matches(':focus-visible')){
        const row=event.target.closest('li');
        if(rows.includes(row))controller.enter(row,true);
      }
    });
    list.addEventListener('focusout',event=>{
      if(desktop.matches&&!list.contains(event.relatedTarget)&&!list.matches(':hover'))controller.leave();
    });
    list.addEventListener('keydown',event=>{
      if(event.key==='Escape'){pointerRow=null;controller.clear()}
    });
    function mount(){
      pointerRow=null;x=y=undefined;controller.clear();
      section.classList.toggle('preview-ready',desktop.matches);
    }
    desktop.addEventListener('change',mount);
    window.addEventListener('pageshow',mount);
    mount();
  })();
}
