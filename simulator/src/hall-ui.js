// ===== City Hall card: the budget, the council, requests to others, who owns what =====
let HDRAFT=null;// the budget you are writing (not part of the economy until you submit it)
const GOVERNABLE=id=>typeof MA_GOV!=='undefined'&&!!MA_GOV[id];
function hallCanRun(M,zi){return!!(M.zones&&M.zones[zi]&&GOVERNABLE(M.zones[zi].id)&&!M.hall);}
function hallRun(zi,opts){const M=A.M;if(!hallCanRun(M,zi))return;opts=Object.assign({diff:($('hall-diff')||{}).value||'easy'},opts||{});const H=opts.era&&typeof eraStart==='function'?eraStart(M,zi,opts.era,opts):hallStart(M,zi,opts);if(H&&H.pending&&playing)$('b-play').click();if(!H)return;HDRAFT=null;
  logEv(M,'You took office as '+H.role.title+' of '+H.name,'good');dirty=true;renderHall();renderZoneCard();$('hall-card').scrollIntoView({behavior:'smooth',block:'start'});}
// the shortcut: Chelsea, in the corridor economy (Chelsea and its Boston neighbours, with every bus and train)
// 2.5 times the households, so Chelsea has about 600 simulated households to govern
function hallRunChelsea(opts){opts=Object.assign({diff:($('hall-diff')||{}).value||'easy'},opts||{});if(CHAL){CHAL=null;renderChal();}if(CITY&&CITY.on)setCity(false);place='corridor';$('s-place').value=place;sizeMult=2.5;$('s-size').value='2.5';
  say('Building Chelsea and its neighbours with 5,000 households: this takes a few seconds…');setTimeout(()=>{reset();syncControls();const zi=A.M.zones.findIndex(z=>z.id==='chelsea');hallRun(zi,Object.assign({era:'present'},opts));},40);}
function hallLeave(){const M=A.M;if(!M.hall)return;const z=M.zones[M.hall.z];z.governed=false;z.upzone=false;z.lanes=false;logEv(M,'You left office in '+M.hall.name,'info');M.hall=null;HDRAFT=null;dirty=true;renderHall();renderZoneCard();}
// called after every month: budget season stops the clock
function hallTick(){const H=A.M.hall;if(!H)return;if(H.pending&&playing){$('b-play').click();HDRAFT=null;renderHall();const k=H.pending.kind;say(k==='budget'?'Budget season in '+H.name+': hear the public, write next year’s budget, then submit it.':k==='event'?'Something came up in '+H.name+'. Your call.':k==='scene'?'Someone is waiting in your office.':k==='intro'?'':'Your term in '+H.name+' is up. See how you did.');const el=$('hall-card');if(el)el.scrollIntoView({behavior:'smooth',block:'start'});}}

const hpct=v=>(v>=0?'+':'')+(+v).toFixed(1)+'%';
const qWord=v=>v>=75?'strong':v>=60?'good':v>=45?'fair':v>=30?'strained':'failing';
function hallOwners(M,H){const z=M.zones[H.z],N=netOf(M);if(H.era&&typeof ERA_OWN!=='undefined'&&ERA_OWN[H.era])return ERA_OWN[H.era];const own=(OWNERS[z.id]||[]).slice();
  if(!own.length){const nb=new Set();for(const[a,b]of N.road||[]){if(a===z.id)nb.add(b);if(b===z.id)nb.add(a);}const names=[...nb].map(id=>{const x=M.zones.find(q=>q.id===id);return x?x.name:id;}).slice(0,6);
    if(names.length)own.push(['MassDOT','the numbered routes and highways linking it to '+names.join(', ')]);
    const tl=M.transit?zoneLines(M,H.z):'';if(tl)own.push(['MBTA',tl]);
    own.push([(MA_GOV[z.id]&&MA_GOV[z.id].city?'City of ':'Town of ')+z.name,'its local streets, sidewalks, signals, parking and zoning']);}
  return own;}
function renderHall(){const el=$('hall-card');if(!el)return;const M=A.M,H=M.hall;
  el.hidden=false;
  if(!H){const sel=M.zones&&MAPM.sel>=0&&hallCanRun(M,MAPM.sel)?MAPM.sel:-1;
    const html='<div class="rhead"><h2>City Hall</h2></div><p class="note">Run a city or town: write its budget under Proposition 2½, get it through the council, select board or town meeting, and live with what residents think. Much of what people want belongs to someone else, like the state’s roads, the MBTA’s buses and the Legislature’s laws, so you can only ask.</p>'+
      '<h3>Chelsea, through its turning points</h3><p class="note">Each story puts you in the job that existed then and opens with what really happened. Played at today’s scale: today’s households, prices and budget; that year’s crisis. The people who come to your office are invented.</p><div class="hall-eras">'+
      ERAS.map(e=>'<div class="he"><div class="he-y">'+e.year+'</div><div><b>'+esc(e.title)+'</b> <span class="chal-meta">'+esc(e.diff)+'</span><br><span class="note">'+esc(e.blurb)+'</span></div><button '+(e.id==='present'?'class="primary" ':'')+'data-hall-era="'+e.id+'">Play</button></div>').join('')+'</div>'+
      '<div class="row"><label class="hall-diff">For today’s Chelsea: <select id="hall-diff"><option value="easy">Easy: today’s reserves</option><option value="normal">Normal: half the reserves</option></select></label>'+(sel>=0&&M.zones[sel].id!=='chelsea'?'<button data-hall-run="'+sel+'">Run '+esc(M.zones[sel].name)+'</button>':'')+'</div>'+
      '<p class="note">'+(!M.zones?'This starts a new economy for the Chelsea and Boston corridor, with Chelsea as your city.':M.net==='gb'||M.net==='ma'?'Or click any town on the map and choose <b>Run this town</b>; its form of government decides your job.':'Chelsea is the one city in the corridor; for any other town, switch the place to Greater Boston or Massachusetts.')+'</p>';
    if(el.dataset.h!==html){el.dataset.h=html;el.innerHTML=html;}return;}
  const z=M.zones[H.z],G=govDescribe(H.id),R=H.role,yr=Math.floor((M.t-1)/12)+1;
  const EG=H.era&&typeof ERA_GOV!=='undefined'?ERA_GOV[H.era]:null;
  const board=EG?EG.board:H.F.board==='council'?(H.F.city?'City Council':'Town Council'):'Select Board';
  let h='<div class="rhead"><h2>'+esc(H.name)+(H.F.city?' City Hall':' Town Hall')+'</h2><div class="row"><button data-hall-leave>'+(H.over?'Close':'Leave office')+'</button></div></div>'+
    '<p class="note">You are the <b style="color:var(--ink)">'+esc(R.title)+'</b>'+(H.era&&H.era!=='present'?' in '+eraOf(H).year:'')+'. '+(EG?esc(EG.desc):esc(hcap(G.exec))+'; '+esc(G.board)+(G.leg?'; '+esc(G.leg):'')+'. '+esc(G.county)+' <span class="hall-src">Form of government: Massachusetts Municipal Association directory, 2020–21.</span>')+'</p>';
  if(H.overseer&&!H.over)h+='<div class="hall-over"><b>Under state oversight.</b> A state-appointed fiscal overseer must approve your budgets: no reserve draws and no levy past the limit. Two balanced years with reserves rebuilt and the oversight ends.</div>';
  if(H.over)h+='<div class="hall-over"><b>Your time in office is over.</b> '+esc(H.over.why)+' You served '+Math.max(1,Math.round((H.over.t-H.t0)/12))+' year'+(Math.round((H.over.t-H.t0)/12)>1?'s':'')+'.</div>';
  const tab=HTAB||(H.pending?'now':'now');
  h+='<div class="hall-tabs">'+[['now',H.pending?(H.pending.kind==='budget'?'Budget':H.pending.kind==='event'||H.pending.kind==='scene'?'Decision':H.pending.kind==='intro'?'The story':'Term review'):'Overview'],['council',hcap(board.toLowerCase())],['groups','Groups'],['c311','311'],['asks','Requests'],['about','About']].map(([k,n])=>'<button data-hall-tab="'+k+'" class="'+(tab===k?'on':'')+'">'+esc(n)+'</button>').join('')+'</div><div class="hall-sec" data-tab="now">';
  const ap=Math.round(H.approval*100),cf=Math.round(H.conf*100),taxCh=(H.rev.levy/H.rev0.levy-1)*100,res=H.reserves,tot=DEPTS.reduce((s,d)=>s+H.spend[d.k],H.spend.fixed);
  h+='<div class="kpis hall-kpis">'+kpiT('Residents who approve',ap+'%',ap<40?'bad':'',H.approval0!==undefined?'started at '+Math.round(H.approval0*100)+'%':'')+
    kpiT(R.boss==='voters'?'Council support':(hcap(R.boss))+' confidence',cf+'%',cf<45?'bad':'',R.boss==='voters'?'you answer to voters':'below 33% at review, you’re out')+
    kpiT('Budget this year',fmtM(tot),'',H.scen==='1991'?'FY2027’s budget plus 1991’s hole, scaled':H.era&&H.era!=='present'&&H.era!=='2020'?'today’s budget: the story is played at today’s scale':H.real?'Chelsea’s FY2027 total is real; the split is estimated':'modelled from the town’s size and income')+
    kpiT('Reserves',fmtM(res),res<0.03*tot?'bad':'',Math.round(res/tot*100)+'% of the budget')+
    kpiT('Property tax levy',fmtM(H.rev.levy),'',hpct(taxCh)+' since you started'+(H.noLimit?' · no Prop 2½ limit yet':' · limit '+fmtM(H.limit)))+'</div>';
  h+='<div class="hall-q">'+DEPTS.map(d=>{const v=H.q[d.k],d0=v-H.q0[d.k];return'<div class="hq"><span>'+esc(d.name)+'</span><i><b style="width:'+Math.round(v)+'%"></b></i><em>'+Math.round(v)+' · '+qWord(v)+(Math.abs(d0)>=1?' ('+(d0>0?'+':'')+Math.round(d0)+')':'')+'</em></div>';}).join('')+'</div>';
  if(H.pending&&!H.over)h+=H.pending.kind==='event'?eventCard(M,H):H.pending.kind==='term'?termCard(M,H):H.pending.kind==='intro'?introCard(M,H):H.pending.kind==='scene'?sceneCard(M,H):budgetPanel(M,H,yr);
  if(H.paper&&H.paper.length)h+=paperStrip(M,H);
  else if(H.lastVote)h+='<div class="hall-vote"><b>Last budget</b> ('+hwhen(H,H.lastVote.t)+'): '+esc(H.lastVote.log.join(' '))+'</div>';
  if(!H.pending&&!H.over)h+='<p class="note">The next budget is due in April. '+(H.F.board==='council'&&H.F.city?'City elections are every other November.':H.F.board==='select'?'The annual town election is in May.':'')+'</p>';
  h+='</div><div class="hall-sec" data-tab="council">';
  // the board
  h+='<h3>'+esc(board)+'</h3><div class="hall-board">'+H.board.map(b=>{const m=(b.mem||[])[0];return'<div class="hb"><b>'+esc(b.name)+'</b><span>'+esc(b.seat)+' · '+esc(b.focus)+(b.fis>0.4?' · fiscal hawk':b.fis<-0.4?' · wants to invest':'')+'</span>'+(b.bg?'<span>'+esc(hcap(b.bg))+'</span>':'')+'<span class="hb-m '+(b.mood>0.05?'ok':b.mood<-0.05?'no':'')+'">district '+(b.mood>0.05?'pleased':b.mood<-0.05?'unhappy':'mixed')+' · trusts you '+Math.round(b.trust*100)+'%</span>'+(m?'<span class="hb-mem '+m.kind+'">Remembers: '+esc(m.txt.replace(/^You /,'you '))+' ('+hwhen(H,m.t)+')</span>':'')+'</div>';}).join('')+'</div>';
  if(H.sc)h+='<p class="note"><b style="color:var(--ink)">School Committee</b> (elected separately; it spends the schools line you set): chair '+esc(H.sc.name)+', '+(H.sc.mood>0.1?'pleased with the schools budget':H.sc.mood<-0.1?'unhappy with the schools budget':'watching the schools budget')+'.'+(H.nssFloor?' The state’s required net school spending is a floor under you both.':'')+'</p>';
  if(H.rival)h+='<p class="note"><b class="neg">Running against you:</b> '+esc(H.rival.name)+' ('+esc(H.rival.seat)+'), on '+esc(H.rival.focus)+'.</p>';
  h+='</div><div class="hall-sec" data-tab="groups">';if(H.orgs)h+=orgsSection(M,H);h+='</div><div class="hall-sec" data-tab="c311">';if(H.orgs)h+=c311Section(M,H);h+='</div><div class="hall-sec" data-tab="asks">';
  // asks
  h+='<h3>Ask someone else</h3><p class="note">These aren’t yours to decide. You can ask; the answer takes months and is often no.</p><div class="hall-asks">'+ASKS.filter(a=>typeof askAllowed!=='function'||askAllowed(H,a.id)).map(a=>{const r=H.req.filter(x=>x.id===a.id).slice(-1)[0];const st=r?(r.status==='waiting'?'waiting · answer due '+hwhen(H,r.due):r.status==='yes'?'approved '+hwhen(H,r.due):'turned down '+hwhen(H,r.due)):'';
    const can=!H.over&&!(r&&r.status==='waiting')&&!(a.id==='rentcap'&&H.rentcap)&&!(r&&r.status==='yes'&&a.id!=='ch90'&&a.id!=='ch70');
    return'<div class="ha"><div><b>'+esc(a.txt)+'</b> <span class="chal-meta">'+esc(typeof ownerName==='function'?ownerName(H,a.owner):a.owner)+'</span><br><span class="note">'+esc(typeof askWhy==='function'?askWhy(H,a):a.why)+'</span>'+(st?'<br><span class="ha-st">'+esc(st)+'</span>':'')+'</div>'+(can?'<button data-hall-ask="'+a.id+'">Ask</button>':'')+'</div>';}).join('')+'</div>';
  h+='</div><div class="hall-sec" data-tab="about">';
  // who owns what
  h+='<h3>Who owns what in '+esc(H.name)+'</h3><ul class="hall-own">'+hallOwners(M,H).map(([o,w])=>'<li><b>'+esc(o)+'</b>'+(OWN_WHO[o]?' <span class="chal-meta">'+esc(OWN_WHO[o])+'</span>':'')+': '+esc(w)+'</li>').join('')+'</ul>';
  if(H.id==='chelsea')h+='<details class="hall-real"><summary>Chelsea’s history</summary><ol class="timeline hall-hist">'+CHELSEA_HISTORY.map(([y,t])=>'<li><time>'+y+'</time><span>'+esc(t)+'</span></li>').join('')+'</ol></details>';
  if(H.real&&(!H.era||H.era==='present'||H.era==='2020'))h+='<details class="hall-real"><summary>Chelsea’s real budget</summary><ul>'+HALL_REAL.chelsea.notes.map(n=>'<li>'+esc(n)+'</li>').join('')+'</ul><p class="note">Source: City of Chelsea, City Manager’s proposed FY2027 budget, April 2026. The split between departments and the revenue mix in this game are estimates.</p></details>';
  // news
  h+='</div><div class="hall-sec" data-tab="now"><h3>Inbox</h3><ol class="timeline hall-inbox">'+H.inbox.slice(0,8).map(n=>'<li class="'+n.kind+'"><time>'+hwhen(H,n.t)+'</time><span>'+esc(n.txt)+'</span></li>').join('')+'</ol></div>';
  if(el.dataset.h!==h){const f=document.activeElement&&el.contains(document.activeElement)?document.activeElement.id:null;el.dataset.h=h;el.innerHTML=h;if(f&&$(f))$(f).focus();}
  el.dataset.tab=tab;}
let HTAB=null;
const hcap=s=>s?s[0].toUpperCase()+s.slice(1):s;
function kpiT(t,v,cls,d){return'<div class="kpi '+(cls||'')+'"><div class="kt">'+esc(t)+'</div><div class="kv">'+esc(v)+'</div>'+(d?'<div class="kd">'+esc(d)+'</div>':'')+'</div>';}
function budgetPanel(M,H,yr){if(!HDRAFT)HDRAFT=hallBase(H);const p=HDRAFT,pr=hallProject(M,H,p),town=H.F.leg==='otm'||H.F.leg==='rtm';
  const body=town?(H.F.leg==='otm'?'town meeting':'representative town meeting'):H.F.board==='council'?(H.F.city?'city council':'town council'):'select board';
  let vote='';if(town){const sh=hallMeeting(M,H,pr,p);vote='Town meeting is leaning <b>'+Math.round(sh*100)+'% yes</b>.';}
  let W=null;if(!town){W=hallWhip(M,H,p);}
  if(!town){const w=W;vote='Count: <b>'+w.yes+' of '+w.n+'</b> '+(H.F.board==='council'?'councillors':'members')+' would vote yes'+(w.yes>w.n/2?'.':' — it would fail, and they would cut it.');}
  const rows=DEPTS.map(d=>{const nx=pr.spend[d.k],need=pr.need[d.k],r=nx/need;return'<tr><td><b>'+esc(d.name)+'</b><br><span class="chal-meta">'+esc(d.note)+'</span></td><td class="num">'+fmtM(H.spend[d.k])+'</td>'+
    '<td><input type="range" min="-10" max="12" step="0.5" value="'+p.d[d.k]+'" data-hd="'+d.k+'" id="hd-'+d.k+'" aria-label="'+esc(d.name)+' change"></td><td class="num">'+hpct(p.d[d.k])+'<br><span class="chal-meta">'+fmtM(nx)+'</span></td>'+
    '<td class="num '+(r<0.99?'neg':r>1.01?'pos':'')+'">'+(d.k==='schools'&&pr.belowFloor?'<span class="neg">below the state floor</span>':r<0.99?'slips':r>1.01?'improves':'holds')+'<br><span class="chal-meta">holds at '+fmtM(need)+'</span></td></tr>';}).join('');
  const gapTxt=pr.gap>0.0005?'<span class="neg">Short by '+fmtM(pr.gap)+'</span>: cut, raise the levy, or draw on reserves.':'<span class="pos">Balanced</span>'+(pr.gap<-0.05?' with '+fmtM(-pr.gap)+' to spare (it goes to reserves).':'.');
  const coach=H.year===0&&!H.coached?'<div class="hall-coach"><b>Your first budget.</b> Read the hearing (who came, what hurts), then the groups’ asks below. Costs rise faster than the levy may, so level services won’t balance: cut something, use reserves, or ask voters for an override. Watch the vote count; a councillor who would vote no may name a price. When it balances and the count is a majority, send it.</div>':'';
  const cls=H.cls?'<div class="hall-cls"><b>Tax classification</b> <span class="chal-meta">the council sets it every fall</span><label>Shift onto commercial property <input type="range" min="1" max="1.75" step="0.05" value="'+(p.shift===undefined?H.cls.shift:p.shift)+'" data-hl="shift" id="hl-shift"> <b>'+Math.round((p.shift===undefined?H.cls.shift:p.shift)*100)+'%</b></label><span class="note">Massachusetts lets cities make commercial property pay up to 175% of its share of value; homes pay the rest (now '+Math.round(resShareOf({shift:p.shift===undefined?H.cls.shift:p.shift,res0:H.cls.res0})*100)+'% of the levy). Homeowners like a high shift; businesses don’t.</span></div>':'';
  const opt=H.opt?'<div class="hall-opts"><b>Local options</b> <span class="chal-meta">real tools Massachusetts gives cities and towns</span>'+
    (H.opt.meals==='na'?'':H.opt.meals?'<span class="note">✓ Local meals tax (0.75%) adopted.</span>':'<label class="chk"><input type="checkbox" data-hl="meals" id="hl-meals"'+(p.meals?' checked':'')+'> Adopt the local meals tax (0.75% on restaurant bills; council vote; about '+fmtM(0.003*H.rev.levy*10)+' a year)</label>')+
    (H.opt.cpa==='na'?'':H.opt.cpa?'<span class="note">✓ Community Preservation Act surcharge (1.5%) in place'+(H.id==='chelsea'?' (Chelsea adopted it in 2016)':'')+'; the fund pays for housing, open space and historic sites.</span>':'<label class="chk"><input type="checkbox" data-hl="cpa" id="hl-cpa"'+(p.cpa?' checked':'')+'> Put the Community Preservation Act on the ballot (1.5% surcharge, partly matched by the state, for housing and open space)</label>')+
    '<label class="chk"><input type="checkbox" data-hl="resex" id="hl-resex"'+((p.resex===undefined?H.opt.resex:p.resex)?' checked':'')+'> Residential exemption (owner-occupied homes pay less; landlords and second homes more; renters may feel it in rents)</label></div>':'';
  return'<div class="hall-budget"><h3>Budget for the year starting July (Year '+(yr+((M.t-1)%12>=6?1:0))+')</h3>'+coach+(H.orgs?hearingPanel(H):'')+
    '<p class="note">Costs rise faster than Proposition 2½ lets the levy grow: fixed costs (health insurance, pensions, debt, charter and regional school assessments) go up about '+Math.round(FIXED_G*100)+'% a year and take '+fmtM(pr.fixed)+'. State aid is pencilled in at '+(pr.aidG*100).toFixed(1)+'% (the governor’s January figure; the final state budget in July may differ). Schools must get at least '+fmtM(pr.floor)+', the state’s required net school spending.'+(H.newGrowth?' New growth from last year’s building adds '+fmtM(H.newGrowth)+' to the levy limit.':'')+'</p>'+
    '<table class="hall-t"><thead><tr><th>Department</th><th class="num">This year</th><th>Change</th><th class="num">Next year</th><th class="num">Service</th></tr></thead><tbody>'+rows+
    '<tr><td><b>Fixed costs</b><br><span class="chal-meta">not up to you</span></td><td class="num">'+fmtM(H.spend.fixed)+'</td><td></td><td class="num">'+hpct(FIXED_G*100)+'<br><span class="chal-meta">'+fmtM(pr.fixed)+'</span></td><td></td></tr></tbody></table>'+
    '<div class="hall-rev"><label>Property tax levy <input type="range" min="0" max="10" step="0.25" value="'+p.levy+'" data-hl="levy" id="hl-levy"> <b>'+hpct(p.levy)+'</b></label>'+
      '<span class="note">'+(H.noLimit?'No Proposition 2½ yet (it passed in 1980): the council can raise the tax rate as far as taxpayers will tolerate.':pr.over>0.0005?'<span class="neg">Over the Proposition 2½ limit by '+fmtM(pr.over)+': voters must approve an override.</span> Statewide, 23 of 52 override questions passed in FY2025; 74 went to voters in FY2026, the most in decades. Towns that lose and come back within a year with a smaller ask usually win.':'Within the limit ('+fmtM(pr.lim)+'). Proposition 2½ (1980) lets the levy grow 2.5% a year plus new growth; most towns, like this one, sit within half a percent of their limit.')+' About '+(pr.perHH>=0?'+':'−')+'$'+Math.abs(Math.round(pr.perHH)).toLocaleString('en-US')+' a year per household.</span>'+
    '<label>Draw on reserves <input type="range" min="0" max="'+Math.max(0.1,+(H.reserves*0.6).toFixed(1))+'" step="0.1" value="'+Math.min(p.draw,H.reserves*0.6)+'" data-hl="draw" id="hl-draw"> <b>'+fmtM(p.draw||0)+'</b></label>'+
    '<label class="chk"><input type="checkbox" data-hl="upzone" id="hl-up"'+(p.upzone?' checked':'')+'> Rezone for more housing near transit <span class="chal-meta">yours to decide · homeowners often object</span></label>'+
    '<label class="chk"><input type="checkbox" data-hl="lanes" id="hl-lanes"'+(p.lanes?' checked':'')+'> Bus lanes on '+(H.F.city?'city':'town')+' streets <span class="chal-meta">yours · not on state roads</span></label></div>'+
    cls+opt+(H.orgs?grantsPanel(M,H,p)+asksPanel(H,p):'')+
    '<p class="hall-sum">Revenue '+fmtM(pr.rev)+' · spending '+fmtM(pr.tot)+(p.draw?' · reserves '+fmtM(p.draw):'')+' · '+gapTxt+'</p><p class="note">'+vote+'</p>'+(H.orgs&&W?dealsPanel(M,H,p,W):'')+
    '<div class="row"><button data-hall-level>Level services</button><button data-hall-auto>Balance it for me</button><button class="primary" data-hall-submit'+(pr.gap>0.0005?' disabled':'')+'>Send to the '+esc(body)+'</button></div><p class="note" id="hall-msg"></p></div>';}

// sliders: the number beside them follows as you drag; the whole budget recounts when you let go
document.addEventListener('input',e=>{const t=e.target;if(!t.closest||!t.closest('#hall-card')||!HDRAFT||t.type!=='range')return;
  if(t.dataset.hd){HDRAFT.d[t.dataset.hd]=+t.value;const c=t.closest('tr').children[3];if(c)c.firstChild.textContent=hpct(+t.value);}
  else if(t.dataset.hl==='levy'){HDRAFT.levy=+t.value;t.nextElementSibling.textContent=hpct(+t.value);}else if(t.dataset.hl==='draw'){HDRAFT.draw=+t.value;t.nextElementSibling.textContent=fmtM(+t.value);}else if(t.dataset.hl==='shift'){HDRAFT.shift=+t.value;t.nextElementSibling.textContent=Math.round(+t.value*100)+'%';}});
document.addEventListener('change',e=>{const t=e.target;if(!t.closest||!t.closest('#hall-card')||!HDRAFT)return;
  if(t.dataset.hd)HDRAFT.d[t.dataset.hd]=+t.value;else if(t.dataset.hl==='levy')HDRAFT.levy=+t.value;else if(t.dataset.hl==='draw')HDRAFT.draw=+t.value;else if(t.dataset.hl==='shift')HDRAFT.shift=+t.value;
  else if(t.dataset.hl==='upzone')HDRAFT.upzone=t.checked;else if(t.dataset.hl==='lanes')HDRAFT.lanes=t.checked;else if(['meals','cpa','resex'].includes(t.dataset.hl))HDRAFT[t.dataset.hl]=t.checked;renderHall();});
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-hall-chelsea],[data-hall-replay],[data-hall-era],[data-hall-run],[data-hall-leave],[data-hall-ask],[data-hall-level],[data-hall-auto],[data-hall-submit]');if(!t)return;const M=A.M,H=M.hall;
  if(t.dataset.hallChelsea!==undefined)return hallRunChelsea();
  if(t.dataset.hallReplay!==undefined)return hallRunChelsea({era:'1991'});
  if(t.dataset.hallEra)return hallRunChelsea({era:t.dataset.hallEra});
  if(t.dataset.hallRun!==undefined)return hallRun(+t.dataset.hallRun);
  if(t.dataset.hallLeave!==undefined)return hallLeave();
  if(!H)return;
  if(t.dataset.hallAsk){hallAsk(M,H,t.dataset.hallAsk);renderHall();return;}
  if(t.dataset.hallLevel!==undefined){const keep=HDRAFT||{};HDRAFT=hallBase(H);for(const k of ['shift','resex','meals','cpa','upzone','lanes','grants'])if(keep[k]!==undefined)HDRAFT[k]=keep[k];renderHall();return;}
  if(t.dataset.hallAuto!==undefined){const keep=HDRAFT||{};HDRAFT=hallAuto(M,H);for(const k of ['shift','resex','meals','cpa','upzone','lanes','grants'])if(keep[k]!==undefined)HDRAFT[k]=keep[k];cutToFit(M,H,HDRAFT,null);renderHall();return;}
  if(t.dataset.hallSubmit!==undefined){const r=hallSubmit(M,H,HDRAFT);if(!r.ok){$('hall-msg').textContent=r.msg;return;}H.coached=true;HDRAFT=null;renderHall();logEv(M,H.name+' budget: '+r.log.join(' '),r.amended?'bad':'good');say(r.log.join(' '));if(!playing)$('b-play').click();}});

// ---- civic life: organizations, 311, events, the term ----
function orgsSection(M,H){return'<h3>Community groups, businesses and unions</h3><p class="note">Real organizations appear with their public missions; what they ask for and do here is invented. Nonprofits can’t endorse candidates, but their staff and members run, vote and knock doors, so councillors with ties to a group listen when it’s pleased or angry.</p><div class="hall-orgs">'+
  H.orgs.map(o=>{const d=orgDef(H,o.id),ties=H.board.filter(b=>b.tie===o.id).length;return'<div class="ho"><div class="ho-h"><b>'+esc(d.name)+'</b> <span class="chal-meta">'+esc(d.kind)+(ties?' · '+ties+' on the '+(H.F.board==='council'?'council':'board'):'')+'</span></div><span class="note">'+esc(d.what)+'</span>'+
    '<div class="ho-rel"><i><b style="width:'+Math.round(o.rel*100)+'%"></b></i><em>'+(o.rel>=0.65?'allies':o.rel>=0.45?'on speaking terms':o.rel>=0.3?'frustrated':'opposed')+'</em></div>'+(o.ask?'<span class="ho-ask">Wants: '+esc(o.ask)+'</span>':'')+'</div>';}).join('')+'</div>';}
function c311Section(M,H){if((H.yearOf||2026)<2005)return'<h3>Complaints</h3><p class="note">No 311 line yet: in '+H.yearOf+' residents call their '+(H.era==='1908'?'Board member':'alderman')+' or come to City Hall in person.</p>';const open=H.c311.filter(c=>c.status!=='fixed');const fixed=H.c311.filter(c=>c.status==='fixed').length;
  return'<h3>311 complaints</h3><p class="note">Residents call the city about everything. Fix what’s the city’s; forward what belongs to MassDOT, DCR or the MBTA. Either way, people blame City Hall for anything left open for months. '+(H.backlog?'<b class="neg">'+H.backlog+' have waited three months or more.</b>':'')+'</p>'+
    (open.length?'<ul class="hall-311">'+open.slice(0,8).map(c=>'<li><span><b>'+esc(c.txt)+'</b> <span class="chal-meta">'+hwhen(H,c.t)+' · '+(c.status==='crew'?'crew sent':c.status==='forwarded'?'forwarded to '+esc(c.owner):'open')+'</span></span>'+(c.status==='open'&&!H.over?'<span class="row"><button data-c311="'+c.id+'" data-act="fix">Fix it</button><button data-c311="'+c.id+'" data-act="fwd">Forward</button></span>':'')+'</li>').join('')+'</ul>':'<p class="note">No open complaints.</p>')+
    (fixed?'<p class="note">'+fixed+' fixed recently.</p>':'')+'<p class="note" id="c311-msg"></p>';}
function eventCard(M,H){const e=EVENTS.find(x=>x.id===H.pending.id);if(!e)return'';return'<div class="hall-budget hall-event"><h3>'+esc(e.title)+'</h3><p>'+esc(e.txt(M,H))+'</p><div class="hall-choices">'+
  e.ch.map((c,i)=>'<button data-hall-ev="'+i+'"><b>'+esc(c.l)+'</b><span>'+esc(c.n)+'</span></button>').join('')+'</div></div>';}
function termCard(M,H){const r=H.report;if(!r)return'';return'<div class="hall-budget"><h3>Your term in review '+stars(r.stars)+' <span class="hall-score">'+r.score+' points · '+esc(r.diff)+'</span></h3><p class="note">'+r.years+' years as '+esc(H.role.title)+' of '+esc(H.name)+'.</p><ul class="chal-goals">'+
  r.g.map(x=>'<li class="'+(x.ok?'ok':'no')+'"><span>'+(x.ok?'✓':'✗')+'</span> '+esc(x.txt)+' <b>'+esc(x.val)+'</b></li>').join('')+'</ul>'+(r.style&&r.style.length?'<h3>What kind of '+esc(H.role.title)+' you were</h3>'+r.style.map(([n,d])=>'<p class="hall-style"><b>'+esc(n)+'.</b> '+esc(d)+'</p>').join('')+'<p class="note">There’s no right answer; other players will make other choices and get other cities.</p>':'')+(r.end?'<p class="hall-end"><b>What really happened:</b> '+esc(r.end)+'</p>':'')+'<div class="row"><button class="primary" data-hall-more>Keep going: another four years</button><button data-hall-share>Download a card to share</button><button data-hall-copy>Copy a summary</button><button data-hall-leave>Leave office</button></div><p class="note" id="hall-share-msg"></p></div>';}
function termText(M,H){const r=H.report;return'My '+r.years+'-year term as '+H.role.title+' of '+H.name+' ('+r.diff+'): '+stars(r.stars)+' '+r.score+' points. '+r.g.map(x=>(x.ok?'✓ ':'✗ ')+x.txt+' ('+x.val+')').join('; ')+'. A Thousand Households, City Hall.';}
// a 1200×630 image of the term, drawn on a canvas
function termImage(M,H){const r=H.report,c=document.createElement('canvas');c.width=1200;c.height=630;const x=c.getContext('2d');const dark=TOK.isDark;
  x.fillStyle=dark?'#171e1b':'#ffffff';x.fillRect(0,0,1200,630);x.fillStyle=dark?'#5cc4a2':'#1d6b55';x.fillRect(0,0,1200,14);
  const ink=dark?'#e5ebe7':'#17201c',mut=dark?'#93a39a':'#5b6a62';x.fillStyle=mut;x.font='600 22px "IBM Plex Sans", sans-serif';x.fillText('A THOUSAND HOUSEHOLDS · CITY HALL · '+(r.diff||'').toUpperCase(),48,60);
  x.fillStyle=ink;x.font='700 54px "IBM Plex Sans", sans-serif';x.fillText(r.years+' years as '+H.role.title+' of '+H.name,48,125);
  x.font='700 44px "IBM Plex Sans", sans-serif';x.fillStyle=dark?'#5cc4a2':'#1d6b55';x.fillText(stars(r.stars)+'  '+r.score+' points',48,190);
  x.font='500 26px "IBM Plex Sans", sans-serif';let y=250;for(const g of r.g){x.fillStyle=g.ok?(dark?'#5cc4a2':'#1d6b55'):(dark?'#ef7b6d':'#b3372d');x.fillText(g.ok?'✓':'✗',48,y);x.fillStyle=ink;x.fillText(g.txt,90,y);x.fillStyle=mut;x.textAlign='right';x.fillText(g.val,1150,y);x.textAlign='left';y+=46;}
  x.fillStyle=mut;x.font='500 20px "IBM Plex Sans", sans-serif';x.fillText('Chelsea’s real FY2027 budget, Proposition 2½, the MBTA and the state as they are. Could you do better?',48,600);return c;}
function hearingPanel(H){const h=H.hearing;if(!h||!h.sp.length)return'';return'<details class="hall-hear" open><summary>Public hearing: '+h.sp.length+' speakers</summary><ul>'+h.sp.map(x=>'<li><b>'+esc(x.who)+'</b> '+esc(x.txt)+'</li>').join('')+'</ul><p class="note">Councillors weigh what came up tonight more heavily in this vote.</p></details>';}
function grantsPanel(M,H,p){const ids=H.orgs.filter(o=>orgDef(H,o.id).grant).map(o=>o.id);if(!ids.length)return'';
  return'<div class="hall-grants"><b>Community grants</b> <span class="chal-meta">from the city budget</span>'+ids.map(id=>{const d=orgDef(H,id),lv=(p.grants||{})[id]||0;return'<div class="hg"><span>'+esc(d.name)+'</span><span class="seg">'+['None','Standard','Expanded'].map((n,i)=>'<button data-hall-grant="'+id+'" data-lv="'+i+'" class="'+(lv===i?'on':'')+'">'+n+(i?' '+fmtM(GRANT_LV[i]*H.gscale):'')+'</button>').join('')+'</span></div>';}).join('')+
    '<p class="note">'+(H.id==='chelsea'?'The Neighborhood Developers':'The housing nonprofit')+' turns each city dollar into about four with state tax credits; rental help lowers evictions; climate grants plant trees and cut flood damage.</p></div>';}
function asksPanel(H,p){return'<div class="hall-wants"><b>What groups want this year</b><ul>'+H.orgs.filter(o=>o.ask).map(o=>{const ok=askMet(H,o,p);return'<li class="'+(ok?'ok':'no')+'"><span>'+(ok?'✓':'✗')+'</span> <b>'+esc(orgDef(H,o.id).name)+':</b> '+esc(o.ask)+'</li>';}).join('')+'</ul></div>';}
function dealsPanel(M,H,p,w){const ds=hallDeals(M,H,p,w);const made=p.deals||[];if(!ds.length&&!made.length)return'';
  return'<div class="hall-deals"><b>Deals</b>'+(made.length?'<ul>'+made.map(d=>'<li>You promised '+esc(d.who)+' '+esc(d.what)+(d.amt?' ('+fmtM(d.amt)+')':'')+'. They’ll expect it again next year.</li>').join('')+'</ul>':'')+
    ds.map((d,i)=>'<div class="ha"><div>'+esc(d.who)+' ('+esc(d.seat)+') would vote yes for '+esc(d.what)+(d.amt?' — '+fmtM(d.amt):'')+'.</div><button data-hall-deal="'+i+'">Agree</button></div>').join('')+'</div>';}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-hall-grant],[data-hall-deal],[data-hall-ev],[data-hall-scene],[data-hall-begin],[data-hall-more],[data-hall-share],[data-hall-copy],[data-hall-tab],[data-c311]');if(!t)return;const M=A.M,H=M.hall;if(!H)return;
  if(t.dataset.hallGrant&&HDRAFT){HDRAFT.grants=HDRAFT.grants||{};HDRAFT.grants[t.dataset.hallGrant]=+t.dataset.lv;renderHall();return;}
  if(t.dataset.hallDeal!==undefined&&HDRAFT){const w=hallWhip(M,H,HDRAFT),d=hallDeals(M,H,HDRAFT,w)[+t.dataset.hallDeal];if(d)acceptDeal(H,HDRAFT,d);renderHall();return;}
  if(t.dataset.hallBegin!==undefined){H.pending=null;renderHall();if(!playing)$('b-play').click();return;}
  if(t.dataset.hallScene!==undefined){sceneChoose(M,H,+t.dataset.hallScene);dirty=true;renderHall();if(!playing)$('b-play').click();return;}
  if(t.dataset.hallEv!==undefined){eventChoose(M,H,+t.dataset.hallEv);HDRAFT=null;dirty=true;renderHall();if(!playing)$('b-play').click();return;}
  if(t.dataset.hallMore!==undefined){termContinue(H);renderHall();if(!playing)$('b-play').click();return;}
  if(t.dataset.hallTab){HTAB=t.dataset.hallTab;$('hall-card').dataset.tab=HTAB;document.querySelectorAll('#hall-card [data-hall-tab]').forEach(b=>b.classList.toggle('on',b.dataset.hallTab===HTAB));return;}
  if(t.dataset.hallShare!==undefined){const msg=x=>{const m=$('hall-share-msg');if(m)m.textContent=x;};let c;try{c=termImage(M,H);}catch(e){msg('Couldn’t draw the card here.');return;}
    c.toBlob(async bl=>{const name='my-term-'+H.id+'.png';
      // inside claude.ai the viewer approves each save; on the website, a plain download link
      const dl=window.claude&&typeof window.claude.use==='function'?await window.claude.use('downloads'):null;
      if(dl){try{await dl.save({filename:name,data:bl});msg('Saved a 1200×630 image you can post.');}catch(e){msg(e&&e.code==='declined'?'Not saved.':'Couldn’t save the card here; use “Copy a summary” instead.');}return;}
      const a=document.createElement('a');a.href=URL.createObjectURL(bl);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);msg('Saved a 1200×630 image you can post.');},'image/png');return;}
  if(t.dataset.hallCopy!==undefined){const txt=termText(M,H);if(navigator.clipboard)navigator.clipboard.writeText(txt).then(()=>{$('hall-share-msg').textContent='Copied.';},()=>{$('hall-share-msg').textContent=txt;});else $('hall-share-msg').textContent=txt;return;}
  if(t.dataset.c311){const msg=c311Act(M,H,+t.dataset.c311,t.dataset.act);renderHall();const m=$('c311-msg');if(m)m.textContent=msg;return;}});

// dates in the story's own years
function hwhen(H,t){return H&&H.era&&typeof hallDate==='function'?hallDate(H,t):when(t);}
function introCard(M,H){const E=eraOf(H);return'<div class="hall-budget hall-story"><div class="hs-kicker">'+E.year+' · '+esc(E.title)+'</div>'+E.open.map(p=>'<p>'+esc(p)+'</p>').join('')+'<div class="row"><button class="primary" data-hall-begin>Begin</button></div></div>';}
function sceneCard(M,H){const s=SCENES.find(x=>x.id===H.pending.id);if(!s)return'';const w=typeof s.who==='function'?s.who(H,M):s.who;
  return'<div class="hall-budget hall-story"><div class="hs-kicker">'+esc(hwhen(H,M.t))+' · In your office</div><p class="hs-who">'+esc(hcapS(w))+'</p><p class="hs-line">'+esc(s.txt(M,H))+'</p><div class="hall-choices">'+s.ch.map((c,i)=>'<button data-hall-scene="'+i+'"><b>'+esc(c.l)+'</b><span>'+esc(c.n)+'</span></button>').join('')+'</div></div>';}
function paperStrip(M,H){const name=H.yearOf&&H.yearOf<1950?'The Chelsea Gazette':'The '+H.name+' Ledger';
  return'<div class="hall-paper"><div class="hp-mast">'+esc(name)+' <span>a newspaper invented for the game</span></div>'+H.paper.slice(0,4).map((p,i)=>'<div class="hp-item'+(i===0?' lead':'')+'"><time>'+esc(hwhen(H,p.t))+'</time><b>'+esc(p.head)+'</b>'+(p.sub?'<span>'+esc(p.sub)+'</span>':'')+'</div>').join('')+'</div>';}
