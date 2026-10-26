// ===== Guided tour =====
const TOUR=[
 {sel:'#s-place',t:'Pick a place',x:'Start with a textbook economy, or real places: the United States, Boston, Chelsea, the Chelsea and Boston corridor, or all of Greater Boston. The places with maps start from census figures for every neighbourhood or town.'},
 {sel:'#mapcard',t:'The map',x:'Each dot is a household and each square a firm. Colour the map by unemployment, rent, commute, flood risk and more. Hover a place for its numbers; click it to follow it.',pre:()=>{if(!A.M.zones){place='gb';$('s-place').value='gb';reset();syncControls();}}},
 {sel:'#charts',t:'The economy at a glance',x:'Output, inflation, unemployment, interest rates, inequality and debt, month by month. Nobody programs the booms and recessions; they come out of millions of small decisions.'},
 {sel:'.shocks',t:'Throw a shock at it',x:'An energy crisis, a pandemic, a tech downturn, a travel slump. On the map pages you can also shut a subway line, call a commuter rail strike, or send a coastal storm.'},
 {sel:'#reportbar',t:'Ask what it did',x:'After a shock, the simulation quietly runs the same economy without it. Press “What did it do?” for a plain-English report on jobs, industries and places, and why.',pre:()=>{renderReportBar();$('reportbar').hidden=false;if(!ghost){$('rb-text').textContent='Try a shock, then come back here.';$('rb-go').disabled=true;}}},
 {sel:'#b-compare',t:'Compare a policy',x:'Split the economy in two. Change a policy in economy B, such as job training, the MBTA Communities law or a seawall, and watch the futures part ways.'},
 {sel:'#ind-card',t:'Industries',x:'Nine industries, from health care to Logan and tourism, each selling to households, the government and the rest of the world.'},
 {sel:'#fam-card',t:'Follow a family',x:'One household’s story: jobs, rent, moves and commutes, with its income and rent over the years.'},
 {sel:'#saved-card',t:'Save and share',x:'Save an economy to come back to, or share it as a code that rebuilds exactly the same economy for someone else.'}];
let tourI=-1;
function tourShow(i){tourEnd(true);tourI=i;if(i<0||i>=TOUR.length){tourI=-1;return;}const s=TOUR[i];if(s.pre)s.pre();const el=document.querySelector(s.sel);if(!el||el.hidden){tourShow(i+1);return;}
  const fo=el.closest&&el.closest('.folded');if(fo){fo.classList.remove('folded');const fb=fo.querySelector('.fold');if(fb)fb.setAttribute('aria-expanded','true');}el.classList.add('tour-hl');el.scrollIntoView({behavior:'smooth',block:'center'});
  const box=document.createElement('div');box.className='tour';box.id='tour';box.setAttribute('role','dialog');box.setAttribute('aria-label','Guided tour');
  box.innerHTML='<small>'+(i+1)+' of '+TOUR.length+'</small><h3>'+esc(s.t)+'</h3><div>'+esc(s.x)+'</div><div class="row"><button data-tour="end">Close</button>'+(i?'<button data-tour="back">Back</button>':'')+'<button class="primary" data-tour="next">'+(i===TOUR.length-1?'Done':'Next')+'</button></div>';
  document.body.appendChild(box);const place_=()=>{const r=el.getBoundingClientRect(),bw=Math.min(340,window.innerWidth-24),bh=box.offsetHeight;let top=r.bottom+10;if(top+bh>window.innerHeight-8)top=Math.max(8,r.top-bh-10);if(top<8)top=8;
    box.style.width=bw+'px';box.style.left=Math.max(12,Math.min(window.innerWidth-bw-12,r.left))+'px';box.style.top=top+'px';};place_();setTimeout(place_,450);box.querySelector('[data-tour="next"]').focus();}
function tourEnd(keep){document.querySelectorAll('.tour-hl').forEach(e=>e.classList.remove('tour-hl'));const b=$('tour');if(b)b.remove();if(!keep)tourI=-1;}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-tour]');if(b){const a=b.dataset.tour;if(a==='next')tourShow(tourI+1);else if(a==='back')tourShow(tourI-1);else tourEnd();return;}if(e.target.closest&&e.target.closest('#b-tour'))tourShow(0);});
document.addEventListener('keydown',e=>{if(tourI>=0&&e.key==='Escape')tourEnd();});
window.addEventListener('resize',()=>{if(tourI>=0)tourShow(tourI);});
