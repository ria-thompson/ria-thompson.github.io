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
    if(open!==row)pending=schedule(()=>{pending=null;open=row;repaint()},55);
  }
  function leave(){
    stop();intent=null;repaint();
    pending=schedule(()=>{pending=null;open=null;repaint()},80);
  }
  function clear(){
    stop();intent=null;open=null;repaint();
  }
  return {enter,leave,clear};
}

// The rail has one top alignment, independent of which project is active.
// Clamp only when the viewport would clip the preview.
function getPreviewTop(firstRowTop,railHeight,viewportHeight,gutter=24,rowPadding=8){
  return Math.max(gutter,Math.min(firstRowTop+rowPadding,viewportHeight-railHeight-gutter));
}

if(typeof module==='object'&&module.exports){
  module.exports={createProjectPreviewController,getPreviewTop};
}else{
  (() => {
    const section=document.querySelector('.projects'),list=section?.querySelector('ul');
    if(!list)return;
    const rows=[...list.children],desktop=matchMedia('(min-width:840px) and (hover:hover) and (pointer:fine)');
    const previews=rows.map(row=>row.querySelector('.project-preview'));
    const rail=document.createElement('div');rail.className='project-preview-rail';rail.hidden=true;
    document.body.append(rail);
    let activeRow=null,frame=0;
    function position(){
      if(!desktop.matches||!activeRow)return;
      const bounds=list.getBoundingClientRect(),row=activeRow.getBoundingClientRect();
      const gutter=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--page-margin'))||40;
      const width=Math.min(320,document.documentElement.clientWidth-bounds.right-2*gutter);
      const visible=row.bottom>0&&row.top<innerHeight&&width>=160;
      rail.hidden=!visible;if(!visible)return;
      rail.style.left=(bounds.right+gutter)+'px';
      rail.style.width=width+'px';
      const padding=parseFloat(getComputedStyle(rows[0]).paddingTop)||0;
      rail.style.top=getPreviewTop(bounds.top,rail.offsetHeight,innerHeight,24,padding)+'px';
    }
    function schedulePosition(){
      if(!frame)frame=requestAnimationFrame(()=>{frame=0;position()});
    }
    const controller=createProjectPreviewController(({intent,open})=>{
      rows.forEach(row=>{
        row.classList.toggle('is-preview-intent',row===intent);
        row.classList.toggle('is-preview-open',row===open);
      });
      activeRow=open;
      if(open)position();
      previews.forEach((preview,i)=>preview.classList.toggle('is-preview-visible',rows[i]===open));
    });
    let x,y,pointerRow=null;
    function onPointer(event){
      if(!desktop.matches||event.pointerType==='touch')return;
      // Ignore repeat pointer events without actual movement.
      if(event.clientX===x&&event.clientY===y)return;
      x=event.clientX;y=event.clientY;
      const row=event.target.closest('li');
      if(row&&rows.includes(row)&&row!==pointerRow){
        pointerRow=row;controller.enter(row);
      }
    }
    list.addEventListener('pointermove',onPointer,{passive:true});
    list.addEventListener('pointerover',onPointer,{passive:true});
    list.addEventListener('pointerenter',onPointer,{passive:true});
    list.addEventListener('pointerleave',event=>{
      if(event.pointerType==='touch')return;
      x=y=undefined;pointerRow=null;controller.leave();
    });
    list.addEventListener('focusin',event=>{
      if(desktop.matches&&event.target.matches(':focus-visible')){
        const row=event.target.closest('li');
        if(rows.includes(row))controller.enter(row,true);
      }
    });
    list.addEventListener('focusout',event=>{
      if(!list.contains(event.relatedTarget)&&!list.matches(':hover'))controller.leave();
    });
    list.addEventListener('keydown',event=>{
      if(event.key==='Escape'){pointerRow=null;controller.clear()}
    });
    function mount(){
      pointerRow=null;x=y=undefined;controller.clear();rail.hidden=true;
      if(desktop.matches){
        previews.forEach(preview=>rail.append(preview));
        section.classList.add('preview-ready');
      }else{
        previews.forEach((preview,i)=>rows[i].append(preview));
        section.classList.remove('preview-ready');
      }
    }
    desktop.addEventListener('change',mount);
    window.addEventListener('resize',schedulePosition);
    window.addEventListener('scroll',schedulePosition,{passive:true});
    window.addEventListener('pageshow',mount);
    document.fonts?.ready.then(schedulePosition);
    mount();
  })();
}
