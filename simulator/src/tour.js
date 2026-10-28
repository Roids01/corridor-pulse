// ===== Guided tour =====
const TOUR=[
 {sel:'aside.panel',t:'The policy levers',x:'Taxes, the minimum wage, benefits, housing, transit and more. Change one and the economy responds from the next month. Whatever you’ve changed is listed at the top of this panel, with an Undo for each.'},
 {sel:'#b-play',t:'Run time',x:'Play runs the economy month by month; Step a month moves one month at a time. Nothing happens until you press one of them.'},
 {sel:'#kpis',t:'The headline numbers',x:'Unemployment, prices, rents, people and homes, updated every month, with the change over the past year.'},
 {sel:'#etabs',t:'One view at a time',x:'The map, the trends, a check against real life, who’s better off, where the money goes, people and businesses, places, and history. Each view says what it’s for.',pre:()=>etabGo('map')},
 {sel:'#win-card',t:'What did my policy do?',x:'Who’s better off counts from your last policy change (or the last shock). Compare renters and owners, income groups or neighborhoods, in money left over after rent and taxes.',pre:()=>etabGo('win')},
 {sel:'#real-card',t:'Is this realistic?',x:'The model next to real figures for Chelsea, Boston and Massachusetts, with sources. Where they differ, it says which way and why.',pre:()=>etabGo('real')},
 {sel:'.shocks',t:'Throw a shock at it',x:'A recession, an energy crisis, a plant closing, a tech downturn. On the map pages you can also shut a subway line or send a coastal storm.'},
 {sel:'#b-compare',t:'Compare a policy',x:'Split the economy in two. Change a policy in economy B and watch the two futures part ways, on the charts and on the map.'},
 {sel:'#saved-card',t:'Save and share',x:'Save an economy to come back to, or share it as a code that rebuilds exactly the same economy for someone else.',pre:()=>etabGo('log')}];
// the first time you open the Economist, the tour starts by itself (once)
function tourFirst(){if(navigator.webdriver)return;let seen=false;try{seen=!!localStorage.getItem('ath-tour-econ');localStorage.setItem('ath-tour-econ','1');}catch(e){seen=true;}if(!seen)setTimeout(()=>tourShow(0),900);}
let tourI=-1;
function tourShow(i){tourEnd(true);tourI=i;if(i<0||i>=TOUR.length){tourI=-1;tourDone();return;}const s=TOUR[i];if(s.pre)s.pre();document.body.classList.add('touring');
  // on a phone the policy levers live in a sheet: open it for the steps that point inside it
  {const phone=document.body.classList.contains('mode-explore')&&window.matchMedia&&matchMedia('(max-width:760px)').matches;const t0=document.querySelector(s.sel),inP=t0&&t0.closest&&t0.closest('aside.panel');if(phone){document.body.classList.toggle('policy-open',!!inP);document.body.classList.toggle('tour-sheet',true);}}
  const el=document.querySelector(s.sel);if(!el||el.hidden){tourShow(i+1);return;}
  const fo=el.closest&&el.closest('.folded');if(fo){fo.classList.remove('folded');const fb=fo.querySelector('.fold');if(fb)fb.setAttribute('aria-expanded','true');}el.classList.add('tour-hl');el.scrollIntoView({behavior:'smooth',block:'center'});
  const box=document.createElement('div');box.className='tour';box.id='tour';box.setAttribute('role','dialog');box.setAttribute('aria-label','Guided tour');
  box.innerHTML='<small>'+(i+1)+' of '+TOUR.length+'</small><h3>'+esc(s.t)+'</h3><div>'+esc(s.x)+'</div><div class="row"><button data-tour="end">Close</button>'+(i?'<button data-tour="back">Back</button>':'')+'<button class="primary" data-tour="next">'+(i===TOUR.length-1?'Done':'Next')+'</button></div>';
  document.body.appendChild(box);const place_=()=>{const r=el.getBoundingClientRect(),bw=Math.min(340,window.innerWidth-24),bh=box.offsetHeight;let top=r.bottom+10;if(top+bh>window.innerHeight-8)top=Math.max(8,r.top-bh-10);if(top<8||top+bh>window.innerHeight-8)top=Math.max(8,window.innerHeight-bh-8);
    box.style.width=bw+'px';box.style.left=Math.max(12,Math.min(window.innerWidth-bw-12,r.left))+'px';box.style.top=top+'px';};place_();setTimeout(place_,450);box.querySelector('[data-tour="next"]').focus();}
function tourDone(){document.body.classList.remove('touring');if(document.body.classList.contains('tour-sheet')){document.body.classList.remove('tour-sheet','policy-open');}}
function tourEnd(keep){if(!keep)tourDone();document.querySelectorAll('.tour-hl').forEach(e=>e.classList.remove('tour-hl'));const b=$('tour');if(b)b.remove();if(!keep)tourI=-1;}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-tour]');if(b){const a=b.dataset.tour;if(a==='next')tourShow(tourI+1);else if(a==='back')tourShow(tourI-1);else tourEnd();return;}if(e.target.closest&&e.target.closest('#b-tour'))tourShow(0);});
document.addEventListener('keydown',e=>{if(tourI>=0&&e.key==='Escape')tourEnd();});
window.addEventListener('resize',()=>{if(tourI>=0)tourShow(tourI);});
