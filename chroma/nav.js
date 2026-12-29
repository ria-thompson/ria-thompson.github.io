const info=document.getElementById('aboutBtn'),aboutInline=document.getElementById('aboutInline'),home=document.getElementById('backPortfolio');
info.addEventListener('click',()=>{
 const opening=info.getAttribute('aria-expanded')!=='true';
 info.setAttribute('aria-expanded',String(opening));
 aboutInline.classList.toggle('is-open',opening);
 aboutInline.inert=!opening;
 aboutInline.setAttribute('aria-hidden',String(!opening));
});
home.addEventListener('click',e=>{
 if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.button!==0)return;
 if(document.referrer&&history.length>1){
  const ref=new URL(document.referrer);
  if(ref.origin===location.origin&&(ref.pathname==='/'||ref.pathname==='/index.html')){
   e.preventDefault();history.back();
  }
 }
});
