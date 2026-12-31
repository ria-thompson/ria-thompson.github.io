/* Load both wordmark weights before animating a return to the homepage. */
const wordmarkFaces=['400 32px "Archivo"','900 32px "Archivo"'];
let wordmarkReady=!document.fonts||wordmarkFaces.every(face=>document.fonts.check(face,'ria thompson'));
let skippedWordmarkTransition=false;

// Only share a wordmark whose entire bounds and settled ink are visible.
function canShareWordmark(rect,viewport,opacity){
  return opacity>=.99&&rect.width>0&&rect.height>0&&
    rect.top>=viewport.top&&rect.left>=viewport.left&&
    rect.bottom<=viewport.bottom&&rect.right<=viewport.right;
}
// Switch as soon as the full wordmark starts to clip; never restore a fragment.
function shouldShowCompactWordmark(rect,viewportTop,scrollY){
  return scrollY>0&&rect.top<viewportTop;
}
// Express the large name in the compact name's coordinate system.
function largeWordmarkPose(hero,base,heroSize,compactSize,viewportTop){
  return {x:hero.left-base.left,y:Math.max(viewportTop,hero.top)-base.top,scale:heroSize/compactSize};
}
function interpolateWordmarkPose(from,to,progress){
  const t=1-Math.pow(1-Math.max(0,Math.min(1,progress)),3);
  return {x:from.x+(to.x-from.x)*t,y:from.y+(to.y-from.y)*t,scale:from.scale+(to.scale-from.scale)*t};
}
const wordmarkFonts= document.fonts
  ? Promise.all(wordmarkFaces.map(face=>document.fonts.load(face,'ria thompson'))).then(()=>{wordmarkReady=true},()=>{})
  : Promise.resolve();
(() => {
  const root=document.documentElement,hero=document.getElementById('homeWordmark');
  const masthead=document.getElementById('compactMasthead'),logo=document.getElementById('compactWordmark');
  const ink=logo.querySelector('.compact-ink'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let frame=0,visible=false,goalCompact=false,motion=null,returnFocus=false;
  const compactPose={x:0,y:0,scale:1};
  let pose=compactPose;
  function baseBounds(){
    const r=masthead.getBoundingClientRect();
    return {left:r.left+logo.offsetLeft,top:r.top+logo.offsetTop};
  }
  function setVisible(show){
    if(visible===show)return;
    visible=show;root.classList.toggle('compact-visible',show);
    masthead.inert=!show;masthead.setAttribute('aria-hidden',String(!show));
  }
  function draw(p){
    pose=p;
    logo.style.transform=(p.x===0&&p.y===0&&p.scale===1)?'none':
      'translate('+p.x+'px,'+p.y+'px) scale('+p.scale+')';
  }
  function overlap(a,b){
    const left=Math.max(a.left,b.left),top=Math.max(a.top,b.top),right=Math.min(a.right,b.right),bottom=Math.min(a.bottom,b.bottom);
    return right>left&&bottom>top?{left,top,right,bottom}:null;
  }
  function contrast(){
    const r=logo.getBoundingClientRect(),boxes=[];
    if(visible){
      document.querySelectorAll('.intro p,.experience h2,.experience li').forEach(el=>{
        const bounds=overlap(r,el.getBoundingClientRect());
        if(!bounds)return;
        const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
        for(let node=walker.nextNode();node;node=walker.nextNode()){
          if(!node.textContent.trim()||node.parentElement?.closest('.sr-only,[hidden],[aria-hidden="true"]'))continue;
          // Separate real text runs so the empty spaces between words stay black.
          const range=document.createRange();
          for(const match of node.textContent.matchAll(/\S+/gu)){
            range.setStart(node,match.index);range.setEnd(node,match.index+match[0].length);
            for(const line of range.getClientRects()){const box=overlap(bounds,line);if(box)boxes.push(box)}
          }
        }
      });
    }
    if(!boxes.length){ink.style.visibility='hidden';return}
    const n=v=>Math.round(v/pose.scale*100)/100;
    const path=boxes.map(b=>'M '+n(b.left-r.left)+' '+n(b.top-r.top)+' H '+n(b.right-r.left)+' V '+n(b.bottom-r.top)+' H '+n(b.left-r.left)+' Z').join(' ');
    let clip='path("'+path+'")';
    if(!CSS.supports('clip-path',clip)&&!CSS.supports('-webkit-clip-path',clip)){
      // Retrace the connector between each rectangle for a multi-region polygon fallback.
      const points=['0px 0px'];
      for(const b of boxes){
        const x=n(b.left-r.left),y=n(b.top-r.top),right=n(b.right-r.left),bottom=n(b.bottom-r.top);
        points.push(x+'px '+y+'px',right+'px '+y+'px',right+'px '+bottom+'px',x+'px '+bottom+'px',x+'px '+y+'px','0px 0px');
      }
      clip='polygon('+points.join(',')+')';
    }
    if(!CSS.supports('clip-path',clip)&&!CSS.supports('-webkit-clip-path',clip)){ink.style.visibility='hidden';return}
    if(ink.style.clipPath!==clip){ink.style.clipPath=clip;ink.style.webkitClipPath=clip}
    ink.style.visibility='visible';
  }
  function sync(time=performance.now(),animate=true){
    const viewportTop=window.visualViewport?.offsetTop||0;
    const heroRect=hero.getBoundingClientRect();
    const next=shouldShowCompactWordmark(heroRect,viewportTop,window.scrollY);
    const large=largeWordmarkPose(heroRect,baseBounds(),
      parseFloat(getComputedStyle(hero).fontSize),parseFloat(getComputedStyle(logo).fontSize),viewportTop);
    if(next!==goalCompact){
      // The overlay occupies exactly the hero's position before the hero is hidden.
      // Reversing mid-flight starts from the current pose, never a new endpoint.
      const from=visible?{...pose}:large;
      goalCompact=next;
      motion=animate&&!reduced.matches?{start:time,from}:null;
      if(motion){
        draw(from);
        setVisible(true);
      }
    }
    if(!animate||reduced.matches)motion=null;
    if(motion){
      const progress=Math.min(1,(time-motion.start)/360);
      draw(interpolateWordmarkPose(motion.from,goalCompact?compactPose:large,progress));
      if(progress===1)motion=null;
    }
    root.classList.toggle('wordmark-morphing',Boolean(motion));
    if(!motion){
      if(goalCompact){draw(compactPose);setVisible(true);}
      else{
        // Restore the hero only after the animated overlay has reached its exact bounds.
        setVisible(false);draw(compactPose);
        if(returnFocus){returnFocus=false;hero.focus({preventScroll:true});}
      }
    }else schedule();
    contrast();
  }
  function schedule(){
    if(!frame)frame=requestAnimationFrame(time=>{frame=0;sync(time);});
  }
  function fitShortPage(){
    root.style.setProperty('--home-tail-trim','0px');
    const first=document.querySelector('.intro'),naturalMax=Math.max(0,root.scrollHeight-root.clientHeight);
    const heroEnd=hero.getBoundingClientRect().bottom+window.scrollY;
    if(first&&naturalMax>heroEnd){
      const style=getComputedStyle(root),tail=parseFloat(style.getPropertyValue('--home-tail'));
      const compactBottom=baseBounds().top+logo.offsetHeight;
      const gap=first.getBoundingClientRect().top+window.scrollY-naturalMax-compactBottom;
      if(gap>=-8&&gap<24){
        const trim=Math.min(24-gap,Math.max(0,tail-16),Math.max(0,naturalMax-heroEnd));
        root.style.setProperty('--home-tail-trim',trim+'px');
      }
    }
    sync(performance.now(),false);
  }
  logo.addEventListener('click',()=>{
    returnFocus=true;
    window.scrollTo({top:0,behavior:reduced.matches?'auto':'smooth'});
  });
  window.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('resize',fitShortPage);
  window.visualViewport?.addEventListener('scroll',schedule,{passive:true});
  window.visualViewport?.addEventListener('resize',schedule,{passive:true});
  window.addEventListener('pageshow',()=>{
    root.classList.remove('logo-no-source');
    fitShortPage();
  });
  window.addEventListener('pageswap',event=>{
    if(!event.viewTransition)return;
    sync();
    const source=visible?logo:hero,opacity=Number(getComputedStyle(visible?masthead:hero).opacity);
    const v=window.visualViewport;
    const viewport={top:v?.offsetTop||0,left:v?.offsetLeft||0,
      bottom:(v?.offsetTop||0)+(v?.height||innerHeight),
      right:(v?.offsetLeft||0)+(v?.width||innerWidth)};
    root.classList.toggle('logo-no-source',!wordmarkReady||Boolean(motion)||
      !canShareWordmark(source.getBoundingClientRect(),viewport,opacity));
  });
  window.addEventListener('pagereveal',event=>{
    root.classList.remove('logo-no-source');
    sync(performance.now(),false);
    // Don't capture the fallback typeface in a native shared-element snapshot.
    if(event.viewTransition&&!wordmarkReady){event.viewTransition.skipTransition();skippedWordmarkTransition=true}
    root.classList.toggle('logo-transition-entry',Boolean(event.viewTransition&&!skippedWordmarkTransition));
  });
  document.fonts?.ready.then(fitShortPage);
  fitShortPage();
})();

(() => {
  const button=document.getElementById('copyEmail'),status=document.getElementById('copyStatus');
  let timer;
  if(!button)return;
  button.addEventListener('click',async()=>{
    const address=button.dataset.email;
    let copied=false;
    try { if(navigator.clipboard){await navigator.clipboard.writeText(address);copied=true} } catch {}
    if(!copied){
      const input=document.createElement('textarea');input.value=address;
      input.style.cssText='position:fixed;left:-9999px;top:0';
      document.body.appendChild(input);input.select();
      try{copied=document.execCommand('copy')}catch{}
      input.remove();button.focus({preventScroll:true});
    }
    if(!copied){status.textContent='Unable to copy automatically';window.prompt('Copy email address:',address);return}
    clearTimeout(timer);button.dataset.copied='true';status.textContent='Email address copied';
    timer=setTimeout(()=>{delete button.dataset.copied;status.textContent=''},1600);
  });
})();

/* Browsers without native cross-document transitions still get a soft return. */
(() => {
  if(matchMedia('(prefers-reduced-motion: reduce)').matches || !document.referrer)return;
  const from=new URL(document.referrer);
  if(from.origin!==location.origin || !/^\/chroma\/?(?:index\.html)?$/.test(from.pathname))return;
  const logo=document.getElementById('homeWordmark');
  if(!logo?.animate)return;
  function expand(){
    const style=getComputedStyle(logo),root=getComputedStyle(document.documentElement);
    const initial=parseFloat(getComputedStyle(document.getElementById('compactWordmark')).fontSize);
    const full=parseFloat(style.fontSize);
    const top=(parseFloat(root.getPropertyValue('--home-header-height'))-initial)/2;
    const dy=top-logo.getBoundingClientRect().top;
    if(full>initial&&!document.documentElement.classList.contains('compact-visible'))logo.animate([{transformOrigin:'left top',transform:'translateY('+dy+'px) scale('+(initial/full)+')'},{transformOrigin:'left top',transform:'none'}],{duration:360,easing:'cubic-bezier(.22,.72,.23,1)'});
  }
  // Avoid a late shrink-and-grow if the font arrives after the page is visible.
  function enter(){
    const start=performance.now();
    wordmarkFonts.then(()=>{if(performance.now()-start<160)expand()});
  }
  if('onpagereveal' in window)window.addEventListener('pagereveal',e=>{if(!e.viewTransition||skippedWordmarkTransition)enter()},{once:true});
  else if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',enter,{once:true});
  else enter();
})();

(() => {
  const root=document.documentElement;
  window.addEventListener('pageshow',event=>{
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const navigation=performance.getEntriesByType('navigation')[0];
    if(!event.persisted&&navigation?.type!=='back_forward')return;
    root.classList.add('replay-entrance');
    void document.body.offsetWidth;
    root.classList.remove('replay-entrance');
  });
})();
