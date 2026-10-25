// ===== City Hall card: the budget, the council, requests to others, who owns what =====
let HDRAFT=null;// the budget you are writing (not part of the economy until you submit it)
const GOVERNABLE=id=>typeof MA_GOV!=='undefined'&&!!MA_GOV[id];
function hallCanRun(M,zi){return!!(M.zones&&M.zones[zi]&&GOVERNABLE(M.zones[zi].id)&&!M.hall);}
function hallRun(zi){const M=A.M;if(!hallCanRun(M,zi))return;const H=hallStart(M,zi);if(!H)return;HDRAFT=null;
  logEv(M,'You took office as '+H.role.title+' of '+H.name,'good');dirty=true;renderHall();renderZoneCard();$('hall-card').scrollIntoView({behavior:'smooth',block:'start'});}
// the shortcut: Chelsea, in the corridor economy (Chelsea and its Boston neighbours, with every bus and train)
function hallRunChelsea(){if(CHAL){CHAL=null;renderChal();}if(CITY&&CITY.on)setCity(false);place='corridor';$('s-place').value=place;sizeMult=1;$('s-size').value='1';reset();syncControls();
  const zi=A.M.zones.findIndex(z=>z.id==='chelsea');hallRun(zi);if(!playing)$('b-play').click();}
function hallLeave(){const M=A.M;if(!M.hall)return;const z=M.zones[M.hall.z];z.governed=false;z.upzone=false;z.lanes=false;logEv(M,'You left office in '+M.hall.name,'info');M.hall=null;HDRAFT=null;dirty=true;renderHall();renderZoneCard();}
// called after every month: budget season stops the clock
function hallTick(){const H=A.M.hall;if(!H)return;if(H.pending&&playing){$('b-play').click();HDRAFT=null;renderHall();say('Budget season in '+H.name+': write next year’s budget, then submit it.');const el=$('hall-card');if(el)el.scrollIntoView({behavior:'smooth',block:'start'});}}

const hpct=v=>(v>=0?'+':'')+(+v).toFixed(1)+'%';
const qWord=v=>v>=75?'strong':v>=60?'good':v>=45?'fair':v>=30?'strained':'failing';
function hallOwners(M,H){const z=M.zones[H.z],N=netOf(M),own=(OWNERS[z.id]||[]).slice();
  if(!own.length){const nb=new Set();for(const[a,b]of N.road||[]){if(a===z.id)nb.add(b);if(b===z.id)nb.add(a);}const names=[...nb].map(id=>{const x=M.zones.find(q=>q.id===id);return x?x.name:id;}).slice(0,6);
    if(names.length)own.push(['MassDOT','the numbered routes and highways linking it to '+names.join(', ')]);
    const tl=M.transit?zoneLines(M,H.z):'';if(tl)own.push(['MBTA',tl]);
    own.push([(MA_GOV[z.id]&&MA_GOV[z.id].city?'City of ':'Town of ')+z.name,'its local streets, sidewalks, signals, parking and zoning']);}
  return own;}
function renderHall(){const el=$('hall-card');if(!el)return;const M=A.M,H=M.hall;
  el.hidden=false;
  if(!H){const sel=M.zones&&MAPM.sel>=0&&hallCanRun(M,MAPM.sel)?MAPM.sel:-1;
    const html='<div class="rhead"><h2>City Hall</h2></div><p class="note">Run a city or town: write its budget under Proposition 2½, get it through the council, select board or town meeting, and live with what residents think. Much of what people want belongs to someone else, like the state’s roads, the MBTA’s buses and the Legislature’s laws, so you can only ask.</p>'+
      '<div class="row"><button class="primary" data-hall-chelsea>Run Chelsea as city manager</button>'+(sel>=0?'<button data-hall-run="'+sel+'">Run '+esc(M.zones[sel].name)+'</button>':'')+'</div>'+
      '<p class="note">'+(!M.zones?'This starts a new economy for the Chelsea and Boston corridor, with Chelsea as your city.':M.net==='gb'||M.net==='ma'?'Or click any town on the map and choose <b>Run this town</b>; its form of government decides your job.':'Chelsea is the one city in the corridor; for any other town, switch the place to Greater Boston or Massachusetts.')+'</p>';
    if(el.dataset.h!==html){el.dataset.h=html;el.innerHTML=html;}return;}
  const z=M.zones[H.z],G=govDescribe(H.id),R=H.role,yr=Math.floor((M.t-1)/12)+1;
  const board=H.F.board==='council'?(H.F.city?'City Council':'Town Council'):'Select Board';
  let h='<div class="rhead"><h2>'+esc(H.name)+(H.F.city?' City Hall':' Town Hall')+'</h2><div class="row"><button data-hall-leave>'+(H.over?'Close':'Leave office')+'</button></div></div>'+
    '<p class="note">You are the <b style="color:var(--ink)">'+esc(R.title)+'</b>. '+esc(hcap(G.exec))+'; '+esc(G.board)+(G.leg?'; '+esc(G.leg):'')+'. '+esc(G.county)+' <span class="hall-src">Form of government: Massachusetts Municipal Association directory, 2020–21.</span></p>';
  if(H.over)h+='<div class="hall-over"><b>Your time in office is over.</b> '+esc(H.over.why)+' You served '+Math.max(1,Math.round((H.over.t-H.t0)/12))+' year'+(Math.round((H.over.t-H.t0)/12)>1?'s':'')+'.</div>';
  const ap=Math.round(H.approval*100),cf=Math.round(H.conf*100),taxCh=(H.rev.levy/H.rev0.levy-1)*100,res=H.reserves,tot=DEPTS.reduce((s,d)=>s+H.spend[d.k],H.spend.fixed);
  h+='<div class="kpis hall-kpis">'+kpiT('Residents who approve',ap+'%',ap<40?'bad':'',H.approval0!==undefined?'started at '+Math.round(H.approval0*100)+'%':'')+
    kpiT(R.boss==='voters'?'Council support':(hcap(R.boss))+' confidence',cf+'%',cf<45?'bad':'',R.boss==='voters'?'you answer to voters':'below 33% at review, you’re out')+
    kpiT('Budget this year',fmtM(tot),'',H.real?'Chelsea’s FY2027 total is real; the split is estimated':'modelled from the town’s size and income')+
    kpiT('Reserves',fmtM(res),res<0.03*tot?'bad':'',Math.round(res/tot*100)+'% of the budget')+
    kpiT('Property tax levy',fmtM(H.rev.levy),'',hpct(taxCh)+' since you started · limit '+fmtM(H.limit))+'</div>';
  h+='<div class="hall-q">'+DEPTS.map(d=>{const v=H.q[d.k],d0=v-H.q0[d.k];return'<div class="hq"><span>'+esc(d.name)+'</span><i><b style="width:'+Math.round(v)+'%"></b></i><em>'+Math.round(v)+' · '+qWord(v)+(Math.abs(d0)>=1?' ('+(d0>0?'+':'')+Math.round(d0)+')':'')+'</em></div>';}).join('')+'</div>';
  if(H.pending&&!H.over)h+=budgetPanel(M,H,yr);
  else if(H.lastVote)h+='<div class="hall-vote"><b>Last budget</b> ('+when(H.lastVote.t)+'): '+esc(H.lastVote.log.join(' '))+'</div>';
  if(!H.pending&&!H.over)h+='<p class="note">The next budget is due in April. '+(H.F.board==='council'&&H.F.city?'City elections are every other November.':H.F.board==='select'?'The annual town election is in May.':'')+'</p>';
  // the board
  h+='<h3>'+esc(board)+'</h3><div class="hall-board">'+H.board.map(b=>'<div class="hb"><b>'+esc(b.name)+'</b><span>'+esc(b.seat)+' · '+esc(b.focus)+(b.fis>0.4?' · fiscal hawk':b.fis<-0.4?' · wants to invest':'')+'</span><span class="hb-m '+(b.mood>0.05?'ok':b.mood<-0.05?'no':'')+'">district '+(b.mood>0.05?'pleased':b.mood<-0.05?'unhappy':'mixed')+' · trusts you '+Math.round(b.trust*100)+'%</span></div>').join('')+'</div>';
  // asks
  h+='<h3>Ask someone else</h3><p class="note">These aren’t yours to decide. You can ask; the answer takes months and is often no.</p><div class="hall-asks">'+ASKS.map(a=>{const r=H.req.filter(x=>x.id===a.id).slice(-1)[0];const st=r?(r.status==='waiting'?'waiting · answer due '+when(r.due):r.status==='yes'?'approved '+when(r.due):'turned down '+when(r.due)):'';
    const can=!H.over&&!(r&&r.status==='waiting')&&!(a.id==='rentcap'&&H.rentcap)&&!(r&&r.status==='yes'&&a.id!=='ch90'&&a.id!=='ch70');
    return'<div class="ha"><div><b>'+esc(a.txt)+'</b> <span class="chal-meta">'+esc(a.owner)+'</span><br><span class="note">'+esc(a.why)+'</span>'+(st?'<br><span class="ha-st">'+esc(st)+'</span>':'')+'</div>'+(can?'<button data-hall-ask="'+a.id+'">Ask</button>':'')+'</div>';}).join('')+'</div>';
  // who owns what
  h+='<h3>Who owns what in '+esc(H.name)+'</h3><ul class="hall-own">'+hallOwners(M,H).map(([o,w])=>'<li><b>'+esc(o)+'</b>'+(OWN_WHO[o]?' <span class="chal-meta">'+esc(OWN_WHO[o])+'</span>':'')+': '+esc(w)+'</li>').join('')+'</ul>';
  if(H.real)h+='<details class="hall-real"><summary>Chelsea’s real budget</summary><ul>'+HALL_REAL.chelsea.notes.map(n=>'<li>'+esc(n)+'</li>').join('')+'</ul><p class="note">Source: City of Chelsea, City Manager’s proposed FY2027 budget, April 2026. The split between departments and the revenue mix in this game are estimates.</p></details>';
  // news
  h+='<h3>Inbox</h3><ol class="timeline hall-inbox">'+H.inbox.slice(0,8).map(n=>'<li class="'+n.kind+'"><time>'+when(n.t)+'</time><span>'+esc(n.txt)+'</span></li>').join('')+'</ol>';
  if(el.dataset.h!==h){const f=document.activeElement&&el.contains(document.activeElement)?document.activeElement.id:null;el.dataset.h=h;el.innerHTML=h;if(f&&$(f))$(f).focus();}}
const hcap=s=>s?s[0].toUpperCase()+s.slice(1):s;
function kpiT(t,v,cls,d){return'<div class="kpi '+(cls||'')+'"><div class="kt">'+esc(t)+'</div><div class="kv">'+esc(v)+'</div>'+(d?'<div class="kd">'+esc(d)+'</div>':'')+'</div>';}
function budgetPanel(M,H,yr){if(!HDRAFT)HDRAFT=hallBase(H);const p=HDRAFT,pr=hallProject(M,H,p),town=H.F.leg==='otm'||H.F.leg==='rtm';
  const body=town?(H.F.leg==='otm'?'town meeting':'representative town meeting'):H.F.board==='council'?(H.F.city?'city council':'town council'):'select board';
  let vote='';if(town){const sh=hallMeeting(M,H,pr,p);vote='Town meeting is leaning <b>'+Math.round(sh*100)+'% yes</b>.';}
  else{const w=hallWhip(M,H,p);vote='Count: <b>'+w.yes+' of '+w.n+'</b> '+(H.F.board==='council'?'councillors':'members')+' would vote yes'+(w.yes>w.n/2?'.':' — it would fail, and they would cut it.');}
  const rows=DEPTS.map(d=>{const nx=pr.spend[d.k],need=pr.need[d.k],r=nx/need;return'<tr><td><b>'+esc(d.name)+'</b><br><span class="chal-meta">'+esc(d.note)+'</span></td><td class="num">'+fmtM(H.spend[d.k])+'</td>'+
    '<td><input type="range" min="-10" max="12" step="0.5" value="'+p.d[d.k]+'" data-hd="'+d.k+'" id="hd-'+d.k+'" aria-label="'+esc(d.name)+' change"></td><td class="num">'+hpct(p.d[d.k])+'<br><span class="chal-meta">'+fmtM(nx)+'</span></td>'+
    '<td class="num '+(r<0.99?'neg':r>1.01?'pos':'')+'">'+(r<0.99?'slips':r>1.01?'improves':'holds')+'<br><span class="chal-meta">holds at '+fmtM(need)+'</span></td></tr>';}).join('');
  const gapTxt=pr.gap>0.0005?'<span class="neg">Short by '+fmtM(pr.gap)+'</span>: cut, raise the levy, or draw on reserves.':'<span class="pos">Balanced</span>'+(pr.gap<-0.05?' with '+fmtM(-pr.gap)+' to spare (it goes to reserves).':'.');
  return'<div class="hall-budget"><h3>Budget for the year starting July (Year '+(yr+((M.t-1)%12>=6?1:0))+')</h3>'+
    '<p class="note">Costs rise faster than Proposition 2½ lets the levy grow: fixed costs (health insurance, pensions, debt, charter and regional school assessments) go up about '+Math.round(FIXED_G*100)+'% a year and take '+fmtM(pr.fixed)+'. State aid is expected to grow about '+Math.round((H.aidG===undefined?0.035:H.aidG)*100)+'%.</p>'+
    '<table class="hall-t"><thead><tr><th>Department</th><th class="num">This year</th><th>Change</th><th class="num">Next year</th><th class="num">Service</th></tr></thead><tbody>'+rows+
    '<tr><td><b>Fixed costs</b><br><span class="chal-meta">not up to you</span></td><td class="num">'+fmtM(H.spend.fixed)+'</td><td></td><td class="num">'+hpct(FIXED_G*100)+'<br><span class="chal-meta">'+fmtM(pr.fixed)+'</span></td><td></td></tr></tbody></table>'+
    '<div class="hall-rev"><label>Property tax levy <input type="range" min="0" max="10" step="0.25" value="'+p.levy+'" data-hl="levy" id="hl-levy"> <b>'+hpct(p.levy)+'</b></label>'+
      '<span class="note">'+(pr.over>0.0005?'<span class="neg">Over the Proposition 2½ limit by '+fmtM(pr.over)+': voters must approve an override.</span>':'Within the limit ('+fmtM(pr.lim)+').')+' About '+(pr.perHH>=0?'+':'−')+'$'+Math.abs(Math.round(pr.perHH)).toLocaleString('en-US')+' a year per household.</span>'+
    '<label>Draw on reserves <input type="range" min="0" max="'+Math.max(0.1,+(H.reserves*0.6).toFixed(1))+'" step="0.1" value="'+Math.min(p.draw,H.reserves*0.6)+'" data-hl="draw" id="hl-draw"> <b>'+fmtM(p.draw||0)+'</b></label>'+
    '<label class="chk"><input type="checkbox" data-hl="upzone" id="hl-up"'+(p.upzone?' checked':'')+'> Rezone for more housing near transit <span class="chal-meta">yours to decide · homeowners often object</span></label>'+
    '<label class="chk"><input type="checkbox" data-hl="lanes" id="hl-lanes"'+(p.lanes?' checked':'')+'> Bus lanes on '+(H.F.city?'city':'town')+' streets <span class="chal-meta">yours · not on state roads</span></label></div>'+
    '<p class="hall-sum">Revenue '+fmtM(pr.rev)+' · spending '+fmtM(pr.tot)+(p.draw?' · reserves '+fmtM(p.draw):'')+' · '+gapTxt+'</p><p class="note">'+vote+'</p>'+
    '<div class="row"><button data-hall-level>Level services</button><button data-hall-auto>Balance it for me</button><button class="primary" data-hall-submit'+(pr.gap>0.0005?' disabled':'')+'>Send to the '+esc(body)+'</button></div><p class="note" id="hall-msg"></p></div>';}

// sliders: the number beside them follows as you drag; the whole budget recounts when you let go
document.addEventListener('input',e=>{const t=e.target;if(!t.closest||!t.closest('#hall-card')||!HDRAFT||t.type!=='range')return;
  if(t.dataset.hd){HDRAFT.d[t.dataset.hd]=+t.value;const c=t.closest('tr').children[3];if(c)c.firstChild.textContent=hpct(+t.value);}
  else if(t.dataset.hl==='levy'){HDRAFT.levy=+t.value;t.nextElementSibling.textContent=hpct(+t.value);}else if(t.dataset.hl==='draw'){HDRAFT.draw=+t.value;t.nextElementSibling.textContent=fmtM(+t.value);}});
document.addEventListener('change',e=>{const t=e.target;if(!t.closest||!t.closest('#hall-card')||!HDRAFT)return;
  if(t.dataset.hd)HDRAFT.d[t.dataset.hd]=+t.value;else if(t.dataset.hl==='levy')HDRAFT.levy=+t.value;else if(t.dataset.hl==='draw')HDRAFT.draw=+t.value;
  else if(t.dataset.hl==='upzone')HDRAFT.upzone=t.checked;else if(t.dataset.hl==='lanes')HDRAFT.lanes=t.checked;renderHall();});
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-hall-chelsea],[data-hall-run],[data-hall-leave],[data-hall-ask],[data-hall-level],[data-hall-auto],[data-hall-submit]');if(!t)return;const M=A.M,H=M.hall;
  if(t.dataset.hallChelsea!==undefined)return hallRunChelsea();
  if(t.dataset.hallRun!==undefined)return hallRun(+t.dataset.hallRun);
  if(t.dataset.hallLeave!==undefined)return hallLeave();
  if(!H)return;
  if(t.dataset.hallAsk){hallAsk(M,H,t.dataset.hallAsk);renderHall();return;}
  if(t.dataset.hallLevel!==undefined){HDRAFT=hallBase(H);renderHall();return;}
  if(t.dataset.hallAuto!==undefined){HDRAFT=hallAuto(M,H);renderHall();return;}
  if(t.dataset.hallSubmit!==undefined){const r=hallSubmit(M,H,HDRAFT);if(!r.ok){$('hall-msg').textContent=r.msg;return;}HDRAFT=null;renderHall();logEv(M,H.name+' budget: '+r.log.join(' '),r.amended?'bad':'good');say(r.log.join(' '));if(!playing)$('b-play').click();}});
