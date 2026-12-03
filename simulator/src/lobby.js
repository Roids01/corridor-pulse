// the page is English; screen readers need to know which voice to use
if(typeof document!=='undefined'&&!document.documentElement.lang)document.documentElement.lang='en';
// ===== The lobby and the office bar: pick a role, then keep your bearings =====
let MODE=null,LOBBY=true;// MODE: 'city' | 'gov' | 'rep' | 'explore'; LOBBY: the picker is open
const ROLES=[
  {k:'city',go:'boston',title:'Run Boston',who:'Mayor',art:'boston',txt:'A $4.9 billion budget, a council that can rewrite it, and the voters in four years.',time:'About 25 minutes',lv:'local',diff:'Normal'},
  {k:'city',go:'school',title:'Chair the School Committee',who:'Chelsea schools',art:'school',txt:'Split the schools’ budget, settle the teachers’ contract, and find five votes.',time:'About 15 minutes',lv:'local',diff:'Easier'},
  {k:'gov',title:'Govern Massachusetts',who:'Governor',art:'gov',txt:'File a $61 billion budget and watch the House and Senate rewrite it.',time:'About 30 minutes',lv:'state',diff:'Depends on your party'},
  {k:'rep',title:'Serve in the Legislature',who:'Representative or senator',art:'rep',txt:'One vote in 160, a real district, and leaders who decide your bills’ fate.',time:'About 15 minutes',lv:'state',diff:'Depends on your party'},
  {k:'explore',title:'Explore the economy',who:'Economist',art:'econ',txt:'No job: take on challenges, pull the policy levers, and see what happens.',time:'As long as you like',lv:'none',diff:'Sandbox'}];
const tag=(t,cls)=>'<span class="lt-tag'+(cls?' '+cls:'')+'">'+esc(t)+'</span>';
let LOBBY_ABOUT=false;
if(typeof document!=='undefined')document.addEventListener('toggle',e=>{if(e.target&&e.target.classList&&e.target.classList.contains('lobby-about'))LOBBY_ABOUT=e.target.open;},true);
function renderLobby(){const el=$('lobby');if(!el)return;el.hidden=!LOBBY;if(!LOBBY)return;
  const am=typeof AUTO!=='undefined'&&AUTO.meta&&!(A&&A.M&&officeRole(A.M))?AUTO.meta:null;
  // a returning player's game comes first
  const resume=am?'<div class="lobby-resume"><div><span class="lt-who">Continue where you left off</span><b>'+esc(am.label)+'</b><span class="note">'+esc(am.date)+' · saved '+agoText(am.at)+'</span></div><div class="row"><button class="primary" data-auto-resume>Continue</button><button data-auto-discard>Start over</button></div></div>':'';
  const shelf=typeof awardsShelf==='function'?awardsShelf():'';
  const art=k=>typeof sceneArt==='function'?sceneArt(k):'';
  const hero='<div class="lobby-hero"><div class="lh-text"><div class="lh-kicker">A game about who decides</div><h2>Run Chelsea. Thousands of households live with what you decide.</h2>'+
    '<p class="lh-sub">Real budgets, real places, invented people. Write the budget, keep the council with you, and watch rents, jobs and buses respond, month by month.</p>'+
    '<div class="row"><button class="linkish lh-how" data-ht-open>How to play (one minute)</button></div></div>'+
    '<button class="lobby-feature" data-mode="city" data-start="present"><span class="lf-badge">Start here</span>'+art('present')+'<span class="lt-who">City manager · Chelsea today</span><b>Run Chelsea</b>'+
    '<span class="lt-txt">Write a $272 million budget under Proposition 2½, keep an eleven-member council behind you, and help the city grow without pushing anyone out.</span>'+
    '<span class="lt-tags">'+tag('About 20 minutes')+tag('Normal','ok')+'</span><span class="lf-go">Start the term →</span></button></div>'+
    '<p class="lobby-replay">Or replay Chelsea’s turning points: <button class="linkish" data-mode="city">the 1908 fire, the 1973 fire, the 1991 receivership, 1995 and 2020</button></p>';
  // the other jobs, grouped by level of government: local, state, or no office at all
  const LV=[['local','Run a city or town','City halls and school committees: budgets under Proposition 2½, councils, and the street outside.'],['state','Run the Commonwealth','The governor and the Legislature: the formulas, the laws and the money every city and town in Massachusetts depends on.'],['none','No office','The economy on its own, with every lever.']];
  const tileF=r=>'<button class="lobby-tile" data-mode="'+r.k+'"'+(r.go?' data-go="'+r.go+'"':'')+'>'+(r.art?art(r.art):'')+'<span class="lt-who">'+esc(r.who)+'</span><b>'+esc(r.title)+'</b><span class="lt-txt">'+esc(r.txt)+'</span><span class="lt-tags">'+tag(r.time)+tag(r.diff,r.diff==='Easier'||r.diff==='Normal'?'ok':r.diff==='Sandbox'?'':'warn')+'</span></button>';
  const grid='<h3 class="lobby-more">Or choose another job</h3>'+LV.map(([lv,h,d])=>{const rs=ROLES.filter(r=>r.lv===lv);return rs.length?'<section class="lobby-lv lv-'+lv+'" aria-label="'+esc(h)+'"><div class="lv-head"><span class="lv-k">'+esc(h)+'</span><span class="lv-d">'+esc(d)+'</span></div><div class="lobby-grid">'+rs.map(tileF).join('')+'</div></section>':'';}).join('');
  const foot='<footer class="lobby-foot"><div class="row lobby-fb"><button data-fb-open>Send feedback</button><span class="chal-meta">Trying it out? Two minutes of feedback helps decide what to fix next.</span></div>'+
    '<p>The numbers come from public sources current as of 2026: city, school and state budgets, the Census, the Bureau of Labor Statistics, the MBTA and Boston’s 311 records. The people you meet are invented. Real organizations appear by name to reflect the city, not to speak for it. This game is not affiliated with the City of Chelsea, the City of Boston, the Commonwealth of Massachusetts or any organization it names.</p></footer>';
  const opts=typeof thLobbyHTML==='function'?'<div class="lobby-opts">'+thLobbyHTML()+'</div>':'';
  // settings, feedback and the fine print fold away under the job tiles
  const about='<details class="lobby-about"'+(LOBBY_ABOUT?' open':'')+'><summary>About and settings</summary>'+opts+'<div id="fb-inbox" hidden></div>'+foot+'</details>';
  const live=typeof window!=='undefined'&&window.__liveLobby?window.__liveLobby():'';// what is really happening in Chelsea, ready to play (Corridor Pulse and athousandhouseholds.com only)
  const html=resume+hero+live+grid+shelf+about;
  if(el.dataset.h!==html){el.dataset.h=html;el.innerHTML=html;if(typeof fbInbox==='function')fbInbox();}}
function setMode(k){MODE=k;LOBBY=false;const M=A.M;
  if(k!=='explore'){if(M.hall&&k!=='city')hallLeave();if(M.gov2&&!M.gov2.ai&&k!=='gov')govLeave();if(M.rep&&k!=='rep')repLeave();}
  if(k==='city'){if(!M.hall){$('hall-card').hidden=false;$('hall-card').scrollIntoView({behavior:'smooth',block:'start'});}}
  if(k==='gov'&&!M.gov2)govRun();
  if(k==='rep'&&!M.rep){$('rep-card').hidden=false;$('rep-card').scrollIntoView({behavior:'smooth',block:'start'});}
  if(k==='explore'){const go=()=>{$('chal-card').scrollIntoView({behavior:'smooth',block:'start'});if(typeof tourFirst==='function')tourFirst();};
    if(place==='simple'&&typeof resetAsync==='function'){place='corridor';$('s-place').value='corridor';say('Building the corridor economy…');resetAsync(()=>{syncControls();renderAll();go();});}else go();}
  applyMode();}
// which cards show: the active role first; the others fold away until you change role
function applyMode(){const M=A.M;const role=M.hall?'city':M.gov2&&!M.gov2.ai?'gov':M.rep?'rep':null;if(role&&!MODE){MODE=role;LOBBY=false;}
  const show={hall:!MODE||MODE==='city'||!!M.hall,gov:!MODE||MODE==='gov'||!!(M.gov2&&!M.gov2.ai),rep:!MODE||MODE==='rep'||!!M.rep};
  if(MODE==='explore'){show.hall=!!M.hall;show.gov=!!(M.gov2&&!M.gov2.ai);show.rep=!!M.rep;}
  for(const[id,on]of[['hall-card',show.hall],['gov-card',show.gov],['rep-card',show.rep]]){const el=$(id);if(el)el.classList.toggle('folded',!on);}
  const chal=$('chal-card');if(chal)chal.classList.toggle('folded',!!(MODE&&MODE!=='explore'));if(typeof uiCatchUp==='function')setTimeout(uiCatchUp,0);
  // the office comes first on the page; the economy's own cards follow it
  const main=document.querySelector('main');if(main){const first=MODE==='gov'?'gov-card':MODE==='rep'?'rep-card':MODE==='city'?'hall-card':null;if(first){const el=$(first),anchor=$('kpis');if(el&&anchor&&el.nextElementSibling!==anchor)anchor.insertAdjacentElement('beforebegin',el);}}
  const office=MODE&&MODE!=='explore';document.body.classList.toggle('mode-lobby',!MODE);document.body.classList.toggle('mode-office',!!office);for(const k of ['city','gov','rep','explore'])document.body.classList.toggle('mode-'+k,MODE===k);
  let tg=$('econ-toggle');if(!tg){tg=document.createElement('button');tg.id='econ-toggle';tg.textContent='Show the economy underneath';const sec=$('kpis');if(sec)sec.insertAdjacentElement('beforebegin',tg);tg.addEventListener('click',()=>{const on=document.body.classList.toggle('show-econ');tg.textContent=on?'Hide the economy underneath':'Show the economy underneath';});}
  tg.hidden=!office;
  renderLobby();renderOfficeBar();}
function officeState(){const M=A.M;const H=M.hall,G=M.gov2&&!M.gov2.ai?M.gov2:null,R=M.rep,SC=M.school;
  if(SC){const k=SC.pending&&SC.pending.kind;return{role:'School Committee chair, Chelsea',date:(M.hall&&typeof hwhen==='function'?hwhen(M.hall,M.t):whenLong(M.t)),stat:'approval '+Math.round(SC.approval*100)+'% · meeting expectations '+Math.round(SC.ach)+'%',cta:k==='budget'?'Budget season: get five votes':k==='scene'?'Someone is waiting to see the chair':k==='term'?'Your term in review':k==='intro'?'Read the opening':SC.over?'Off the committee':'In session',card:'hall-card',hot:!!k};}
  if(R){const k=R.pending&&R.pending.kind;return{role:(R.chamber==='House'?'Rep., ':'Sen., ')+R.dist,date:repDate(R,M.t),stat:'approval '+Math.round(R.approval*100)+'% · leadership '+Math.round(R.trust*100)+'%',cta:k==='budget'?'Budget debate: file your amendments':k==='vote'?'Roll call on the floor':k==='speaker'?'Vote for the leader':k==='committee'?'Ask for a committee':k==='term'?'Your term in review':k==='intro'?'Read the opening':R.over?'Out of office':'In session · cases waiting: '+R.cases.filter(c=>!c.done).length,card:'rep-card',hot:!!k};}
  if(G){const k=G.pending&&G.pending.kind;return{role:'Governor',date:govDate(G,M.t),stat:'approval '+Math.round(G.approval*100)+'% · rainy day '+fmtB(G.rainy),cta:k==='budget'?'January: file your budget':k==='event'?'A decision on your desk':k==='scene'?'Someone is in the corner office':k==='ninec'?'Revenue short: 9C cuts?':k==='term'?'Your term in review':k==='intro'?'Read the opening':G.over?'Out of office':'Governing · next budget in January',card:'gov-card',hot:!!k};}
  if(H){const k=H.pending&&H.pending.kind;return{role:hcap(H.role.title)+' of '+H.name,date:hwhen(H,M.t),stat:'approval '+Math.round(H.approval*100)+'% · reserves '+fmtM(H.reserves),cta:k==='budget'?'Budget season: write and send it':k==='event'?'A decision on your desk':k==='scene'?'Someone is in your office':k==='term'?'Your term in review':k==='intro'?'Read the opening':H.over?'Out of office':'Governing · budget due in April',card:'hall-card',hot:!!k};}
  return null;}
// on a phone the office bar slims to one line once you scroll into the page
if(typeof window!=='undefined'){let obs=false,openY=null;
  window.addEventListener('scroll',()=>{const y=window.scrollY;if(openY!==null){if(Math.abs(y-openY)<300)return;openY=null;}const on=obs?y>40:y>220;/* a wide gap: the bar's height change moves the page, so one threshold would flip back and forth */if(on!==obs){obs=on;document.body.classList.toggle('ob-slim',on);}},{passive:true});
  // the ⋯ button opens the full bar again until you scroll on a good way
  // on a phone the ⋯ opens a small menu with the less-used buttons; anywhere else (or picking one) closes it
  document.addEventListener('click',e=>{const more=e.target.closest&&e.target.closest('[data-ob-more]'),B=document.body;
    if(more){if(window.innerWidth<=760){const on=B.classList.toggle('ob-menu');more.setAttribute('aria-expanded',on?'true':'false');}else{obs=false;openY=window.scrollY;B.classList.remove('ob-slim');}return;}
    if(B.classList.contains('ob-menu')){B.classList.remove('ob-menu');const m=document.querySelector('[data-ob-more]');if(m)m.setAttribute('aria-expanded','false');}});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('ob-menu')){document.body.classList.remove('ob-menu');const m=document.querySelector('[data-ob-more]');if(m){m.setAttribute('aria-expanded','false');m.focus();}}});}
function renderOfficeBar(){if(typeof playRecordCheck==='function')try{playRecordCheck();}catch(e){}if(typeof renderRoleCharts==='function')try{renderRoleCharts();}catch(e){console.error(e);}const el=$('officebar');if(!el)return;const s=officeState();if(!s){el.hidden=true;document.body.classList.remove('has-office');return;}el.hidden=false;document.body.classList.add('has-office');
  const html='<div class="ob-role"><b>'+esc(s.role)+'</b><span>'+esc(s.date)+' · '+esc(s.stat)+'</span></div><button class="ob-cta'+(s.hot?' hot':'')+'" data-ob-go="'+s.card+'">'+esc(s.cta)+'</button><div class="ob-run"><button class="ob-play" data-ob-play>'+(playing?'Pause':'Play')+'</button><span class="ob-extra" id="ob-extra"><button data-ob-change>Change role</button>'+(typeof thBtnHTML==='function'?thBtnHTML():'')+'<button class="ob-fb" data-fb-open aria-label="Send feedback">Feedback</button>'+(A&&A.M&&A.M.hall&&!A.M.hall.over?'<button class="ob-about" data-hall-tab="about">About this game</button>':'')+'</span><button class="ob-more" data-ob-more aria-label="More: change role, dark mode, feedback" aria-expanded="'+(document.body.classList.contains('ob-menu')?'true':'false')+'" aria-controls="ob-extra">⋯</button></div>';
  if(el.dataset.h!==html){el.dataset.h=html;el.innerHTML=html;}}
function agoText(at){const m=Math.round((Date.now()-at)/60000);return m<1?'just now':m<60?m+' min ago':m<1440?Math.round(m/60)+' h ago':Math.round(m/1440)+' days ago';}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-auto-resume],[data-auto-discard]');if(!t)return;if(t.dataset.autoResume!==undefined)autoResume();else autoClear();});
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-mode],[data-ob-go],[data-ob-play],[data-ob-change]');if(!t)return;
  if(t.dataset.go){setMode(t.dataset.mode);if(t.dataset.go==='boston'&&typeof bostonRun==='function')bostonRun();else if(t.dataset.go==='school'&&typeof schoolRun==='function')schoolRun();return;}
  if(t.dataset.start){setMode(t.dataset.mode);setTimeout(()=>{const b=document.querySelector('[data-hall-era="'+t.dataset.start+'"]');if(b)b.click();},60);return;}
  if(t.dataset.mode)return setMode(t.dataset.mode);
  if(t.dataset.obGo){const el=$(t.dataset.obGo);if(el){el.classList.remove('folded');el.scrollIntoView({behavior:'smooth',block:'start'});}return;}
  if(t.dataset.obPlay!==undefined){$('b-play').click();renderOfficeBar();return;}
  if(t.dataset.obChange!==undefined){LOBBY=true;renderLobby();$('lobby').scrollIntoView({behavior:'smooth',block:'start'});return;}});

// ---- briefings: what the real data says about your place, for the story ----
function finStats(){if(finStats.c)return finStats.c;const F=typeof MA_FIN!=='undefined'?MA_FIN:{},V=typeof MA_VOTES!=='undefined'?MA_VOTES:{};const rows=Object.entries(F).map(([id,f])=>({id,share:f.nss?f.ch70/f.nss:0,per:f.enr?f.ch70*1e6/f.enr:0,f}));
  const shares=rows.map(r=>r.share).sort((a,b)=>a-b),med=shares[Math.floor(shares.length/2)]||0;const pers=rows.map(r=>r.per).sort((a,b)=>a-b),medPer=pers[Math.floor(pers.length/2)]||0;
  const top=rows.slice().sort((a,b)=>b.share-a.share).slice(0,5),big=rows.slice().sort((a,b)=>b.f.ch70-a.f.ch70).slice(0,5);
  let vn=0,vy=0,recent=0,recentY=0;for(const id in V){vn+=V[id].n;vy+=V[id].yes;for(const e of V[id].ex||[]){recent++;if(e[2]>=0.5)recentY++;}}
  const tot=rows.reduce((s,r)=>s+r.f.ch70,0);const L=typeof MA_LEVY!=='undefined'?MA_LEVY:{};const grows=Object.values(L).filter(l=>l.levy10).map(l=>((l.levy/l.levy10)**0.1-1)*100).sort((a,b)=>a-b),medGrow=grows[Math.floor(grows.length/2)]||0;
  const near=Object.entries(L).filter(([id,l])=>l.pct>2.2).map(([id])=>id),levyTot=Object.values(L).reduce((s,l)=>s+l.levy,0),slack=Object.values(L).filter(l=>l.excess>=3).length;
  return finStats.c={rows,med,medPer,top,big,vn,vy,recent,recentY,tot,medGrow,near,levyTot,slack,nL:Object.keys(L).length};}
const nameOf=id=>{const z=A.M.zones&&A.M.zones.find(z=>z.id===id);if(z)return z.name;const t=(typeof MA_ZONES!=='undefined'?MA_ZONES:[]).find(z=>z.id===id);return t?t.name:id;};
function levyLine(id){const L=typeof MA_LEVY!=='undefined'?MA_LEVY[id]:null;if(!L)return'';const S=finStats();const grow=L.levy10?((L.levy/L.levy10)**(0.1)-1)*100:0;
  return'<li>The FY'+L.fy+' property-tax levy was <b>'+fmtM(L.levy)+'</b>, '+(L.excess<0.5?'right at its Proposition 2½ limit (excess capacity '+L.excess.toFixed(2)+'%)':L.excess<3?'close to its limit (excess capacity '+L.excess.toFixed(1)+'%)':'with <b>'+L.excess.toFixed(1)+'%</b> of unused levy capacity, so the board has room before any override')+'. It is <b>'+L.pct.toFixed(2)+'%</b> of $'+L.value.toFixed(1)+' billion of assessed value'+(L.pct>2.2?' — near the 2.5% ceiling that no override can pass':L.pct<1?' — far below the 2.5% ceiling; this is a place where values, not the levy, have run ahead':'')+(L.levy10?'; the levy has grown '+grow.toFixed(1)+'% a year for a decade (the statewide median: '+S.medGrow.toFixed(1)+'%)':'')+'.</li>';}
// the statewide cherry sheet since 2010: what the state sends cities and towns each year
function csLine(){const C=typeof MA_CS!=='undefined'?MA_CS:null;if(!C||!C.years)return'';const n=C.years.length-1,y0=C.years[0],y1=C.years[n];
  return'<li>Cherry-sheet aid to cities and towns grew from <b>'+fmtB(C.total[0])+'</b> in FY'+y0+' to <b>'+fmtB(C.total[n])+'</b> in FY'+y1+': Chapter 70 from '+fmtB(C.ch70[0])+' to '+fmtB(C.ch70[n])+', unrestricted aid from '+fmtB(C.ugga[0])+' to '+fmtB(C.ugga[n])+' (it was cut to '+fmtB(Math.min(...C.ugga))+' in FY'+C.years[C.ugga.indexOf(Math.min(...C.ugga))]+'), charter reimbursement from '+fmtB(C.charter[0])+' to '+fmtB(C.charter[n])+'. Governors before you grew aid about '+(((C.total[n]/C.total[0])**(1/n)-1)*100).toFixed(1)+'% a year.</li>';}
function briefing(kind,arg){const S=finStats();if(!S.rows.length)return'';
  if(kind==='city'){const id=arg,F=MA_FIN[id],V=MA_VOTES[id];if(!F&&!V)return'';const r=S.rows.find(x=>x.id===id);let h='<h3>Briefing: what the state’s own figures say</h3><ul class="hall-own">'+levyLine(id);
    if(F&&r){h+='<li>Chapter 70 pays <b>'+Math.round(r.share*100)+'%</b> of the school spending the state requires here (the median town: '+Math.round(S.med*100)+'%). That is '+(r.share>S.med+0.15?'a gateway-city pattern: the state carries the schools, so the city’s own budget is mostly police, fire, streets and fixed costs.':r.share<S.med-0.15?'a wealthy-town pattern: local taxes carry the schools, so an override fight is usually a school fight.':'close to typical.')+'</li>';
      h+='<li>About <b>$'+Math.round(r.per).toLocaleString('en-US')+'</b> of state aid per student (median town: $'+Math.round(S.medPer).toLocaleString('en-US')+'), for '+F.enr.toLocaleString('en-US')+' students in the foundation count.</li>';}
    if(V&&V.n)h+='<li>'+V.n+' debt-exclusion votes since 1988, <b>'+Math.round(V.yes/V.n*100)+'%</b> passed. Statewide, '+Math.round(S.vy/S.vn*100)+'% of such votes have passed, and '+Math.round(S.recentY/Math.max(1,S.recent)*100)+'% of recent ones.</li>';
    else h+='<li>No debt-exclusion votes on record since 1988. Cities with councils raise what they can within the limit and borrow inside it; the ballot box is a town-meeting habit.</li>';
    return h+'</ul>';}
  if(kind==='gov'){return'<h3>Briefing: where Chapter 70 goes</h3><ul class="hall-own"><li>The '+S.rows.length+' towns and cities with their own school districts get <b>'+fmtB(S.tot/1000)+'</b> of Chapter 70 (regional districts get the rest). The state pays a median <b>'+Math.round(S.med*100)+'%</b> of what it requires each town to spend on schools; in '+S.top.map(r=>nameOf(r.id)).join(', ')+' it pays over '+Math.round(S.top[4].share*100)+'%.</li><li>The biggest recipients: '+S.big.map(r=>nameOf(r.id)+' ('+fmtM(r.f.ch70)+')').join(', ')+'. Cut Chapter 70 and those are the cities that feel it first.</li><li>Cities and towns have held '+S.vn.toLocaleString('en-US')+' Proposition 2½ debt-exclusion votes since 1988 and passed '+Math.round(S.vy/S.vn*100)+'%. Every dollar of aid you hold back is one they must ask their own voters for.</li>'+(S.nL?'<li>Property taxes raise <b>'+fmtB(S.levyTot/1000)+'</b> a year across the '+S.nL+' cities and towns, growing a median '+S.medGrow.toFixed(1)+'% a year. '+S.slack+' of them have 3% or more of unused levy capacity; '+S.near.length+' ('+S.near.map(nameOf).join(', ')+') sit within sight of the 2.5% levy ceiling, where no override can help and only state aid can.</li>':'')+csLine()+'</ul>';}
  if(kind==='cs')return csLine();
  if(kind==='rep'){const parts=arg;let h='<h3>Briefing: your district in the state’s figures</h3><ul class="hall-own">';for(const p of parts){const F=MA_FIN[p.id],V=MA_VOTES[p.id];const r=S.rows.find(x=>x.id===p.id);
      const L=typeof MA_LEVY!=='undefined'?MA_LEVY[p.id]:null;
      h+='<li><b>'+esc(nameOf(p.id))+'</b>: '+(L?'levy '+fmtM(L.levy)+' ('+L.pct.toFixed(2)+'% of value, '+L.excess.toFixed(1)+'% unused capacity); ':'')+(F&&r?F.enr.toLocaleString('en-US')+' students; Chapter 70 $'+F.ch70.toFixed(1)+'M, '+Math.round(r.share*100)+'% of required school spending ($'+Math.round(r.per).toLocaleString('en-US')+' per student; median town $'+Math.round(S.medPer).toLocaleString('en-US')+'). ':'in a regional school district. ')+(V&&V.n?V.n+' debt-exclusion votes since 1988, '+Math.round(V.yes/V.n*100)+'% passed.':'no debt-exclusion votes on record.')+'</li>';}
    return h+'</ul>';}
  return'';}
