// ===== Factions, political capital and reactive chains =====
// Six political forces watch everything City Hall does. Two parties dominate; unenrolled voters are the majority; smaller
// groups have more organization than votes. Each faction has support (0-100), and when support stays low it radicalizes:
// it organizes, protests, runs candidates. Councillors carry a faction, so a faction's mood moves council votes.
// Political capital is the currency of getting hard things done: it builds with approval and trust, and you spend it to
// adopt controversial measures and to win over holdouts. Shares of voters are Chelsea's real registration (Oct. 2024).

const FACTIONS=[
  {k:'dem',name:'Democrats',kind:'party',voters:0.347,clout:0.9,wants:'good schools, steady services, affordable housing, a fair deal for city workers'},
  {k:'rep',name:'Republicans',kind:'party',voters:0.05,clout:0.35,wants:'low taxes, public safety, reserves, no override'},
  {k:'ind',name:'Independents',kind:'unenrolled voters',voters:0.593,clout:0.5,wants:'competence: services that work, honest numbers, promises kept'},
  {k:'lib',name:'Libertarians',kind:'party',voters:0.005,clout:0.15,wants:'lower taxes, fewer rules, no new programs'},
  {k:'dsa',name:'Democratic socialists',kind:'organized left',voters:0,clout:0.45,wants:'housing as a right, fewer evictions, public programs, business paying more'},
  {k:'biz',name:'Free-market business',kind:'Chamber, developers, landlords',voters:0,clout:0.6,wants:'low commercial taxes, room to build, fewer fees and mandates'}];
const MARKET_TOOLS=['privatize','zbb','landsale','byright','parkmin','tif','bid','freeze'],LEFT_TOOLS=['social','clt','wage25','pb','freebus'];
// what each faction is reacting to this month (each signal is roughly -1..1)
function facSignals(M,H){const months=Math.max(6,M.t-H.t0),tot=DEPTS.reduce((s,d)=>s+H.spend[d.k],H.spend.fixed),u=H.effUsed||[],f=H.flags||{};
  const levyG=Math.pow((H.rev.levy-(H.ngCum||0))/H.rev0.levy,12/months)-1,q=k=>(H.q[k]-H.q0[k])/20,qa=DEPTS.reduce((s,d)=>s+q(d.k),0)/DEPTS.length;
  const e=H.evHist||[],ev=e.length>=13?(e[e.length-1]-e[e.length-13]):0,n=M.hh.filter(h=>h.zone===H.z).length,org=id=>{const o=(H.orgs||[]).find(x=>x.id===id);return o?(o.rel-0.5)*2:0;};
  const pr=(H.promises||[]).filter(p=>p.checked),prom=pr.length?(pr.filter(p=>p.kept).length*2-pr.length)/pr.length:0;
  return{levy:clampv((levyG-0.025)/0.02,-1,1.5),svc:clampv(qa,-1,1),sch:clampv(q('schools'),-1,1),saf:clampv(q('safety'),-1,1),res:clampv((H.reserves/tot-0.05)/0.05,-1,1),
    aff:clampv(H.builtAff/Math.max(1,60*(H.gscale||1))-0.5,-1,1),ev:clampv(ev/Math.max(1,n*0.01)-1,-1,1.5),shift:H.cls?clampv((H.cls.shift-1.5)/0.25,-1,1):0,
    growth:clampv(((H.pulse&&H.pulse.added)||0)/3-0.3,-1,1),union:org('unions'),chamber:org('chamber'),appr:clampv((H.approval-0.5)*3,-1,1),prom,
    backlog:clampv((H.backlog||0)/5,0,1),gap:H.s311&&H.s311.gap?clampv((H.s311.gap.ratio-1.3)/1.2,0,1):0,override:H.overridePassed?1:0,mkt:u.filter(x=>MARKET_TOOLS.includes(x)).length/2,left:u.filter(x=>LEFT_TOOLS.includes(x)).length/2,
    wage:u.includes('wage25')?1:0,rentcap:(H.req||[]).some(r=>r.id==='rentcap')?1:0,dereg:(u.includes('byright')||u.includes('parkmin')||f.growth==='fast')?1:0};}
const FAC_W={dem:{sch:0.25,svc:0.15,aff:0.15,union:0.15,appr:0.2,ev:-0.1,levy:-0.05},
  rep:{levy:-0.35,saf:0.2,res:0.2,override:-0.3,mkt:0.12,left:-0.15,svc:0.05},
  ind:{appr:0.3,svc:0.2,res:0.15,prom:0.15,backlog:-0.12,levy:-0.1},
  lib:{levy:-0.4,mkt:0.3,left:-0.3,override:-0.3,dereg:0.15,rentcap:-0.2},
  dsa:{aff:0.3,ev:-0.25,left:0.35,mkt:-0.3,shift:0.15,union:0.1,wage:0.15,rentcap:0.15,gap:-0.12},
  biz:{shift:-0.35,growth:0.25,chamber:0.2,mkt:0.2,wage:-0.2,levy:-0.15}};
function facInit(H){H.fac={};for(const F of FACTIONS)H.fac[F.k]={sup:F.k==='dem'?58:F.k==='ind'?52:F.k==='rep'?42:F.k==='lib'?38:F.k==='dsa'?46:50,rad:F.k==='lib'||F.k==='dsa'?15:5,low:0};H.pc=H.pc===undefined?45:H.pc;}
function facMonth(M,H,t){if(!H.fac)facInit(H);const S=facSignals(M,H);
  for(const F of FACTIONS){const w=FAC_W[F.k],st=H.fac[F.k];let target=50;for(const k in w)target+=100*w[k]*(S[k]||0)*0.5;if(H.ideo===F.k)target+=6;
    if(H.ideo===F.k)target+=facExpect(M,H);if(F.k==='biz'&&H.cls&&H.cls.shift>1.6&&(H.effUsed||[]).includes('wage25'))target-=10;
    target+=(st.bump||0);st.bump=(st.bump||0)*0.85;st.sup=clampv(st.sup+(clampv(target,0,100)-st.sup)*0.25,0,100);
    if(st.sup<30){st.low++;st.rad=clampv(st.rad+(30-st.sup)*0.15+(st.low>6?1:0),0,100);}else{st.low=0;if(st.sup>45)st.rad=clampv(st.rad-2,0,100);}}
  // political capital: earned by approval and council trust, spent on hard things
  const trust=H.board&&H.board.length?H.board.reduce((s,b)=>s+b.trust,0)/H.board.length:0.5;H.pc=clampv((H.pc||0)+0.8+(H.approval-0.5)*6+(trust-0.5)*4,0,100);
  // a base that feels abandoned: political capital drains, and its councillors drift away
  const own=H.ideo&&H.fac[H.ideo];if(own&&own.sup<40){H.pc=clampv(H.pc-(40-own.sup)*0.15-(own.rad>=40?1.5:0),0,100);for(const b of H.board)if(b.fac===H.ideo||(H.ideo==='biz'&&b.fac==='biz'))b.trust=clampv(b.trust-(40-own.sup)*0.0008,0,1);}
  // capital flight: a mobilized business community doesn't just complain
  if(H.fac.biz.rad>=65&&hallRnd(H)<1/6&&M.t-(H.flightT||-99)>=6){const f=bigFirm(M,H);if(f){H.flightT=M.t;H.flight=(H.flight||0)+1;const ws=f.workers.slice(0,Math.ceil(f.workers.length*0.5));for(const h of ws)fire(M,h,'Laid off when '+firmLabel(f)+' moved out of Chelsea');H.rev.local-=S$(H,0.5);H.growthBonus=(H.growthBonus||0)-S$(H,0.4);paper(H,M.t,firmLabel(f)+' moves out of Chelsea','The Chamber points to taxes and mandates');hallNote(H,M.t,firmLabel(f)+' left the city, taking jobs and some local revenue with it.','bad');}}}
// what your own faction expects of you: delivery on the platform, and the tools that signal it
function facExpect(M,H){const pc=typeof platformCard==='function'?platformCard(M,H):null;const met=pc?pc.ok:0;const tools=(H.effUsed||[]).filter(x=>{const e=typeof IDEO_EFFS!=='undefined'&&IDEO_EFFS.find(y=>y.id===x);return e&&e.ideo&&e.ideo.includes(H.ideo);}).length;
  const months=M.t-H.t0;return months<6?0:-20+4*met+3*Math.min(3,tools);}
function facBump(H,k,d){if(H.fac&&H.fac[k])H.fac[k].bump=(H.fac[k].bump||0)+d;}
function facStatus(st){return st.rad>=65?['mobilized','bad']:st.rad>=40?['organizing','warn']:st.sup>=60?['with you','good']:st.sup>=45?['watching','ok']:st.sup>=30?['unhappy','warn']:['angry','bad'];}
// councillors carry a faction (Chelsea's council is nonpartisan on the ballot; these are the members' own leanings)
// a councillor's leaning follows the district: homeowner blocks lean fiscally conservative, rental blocks lean left
function facAssign(H,M){const ds=H.board.filter(b=>/^District/.test(b.seat)),own=M&&typeof distOwners==='function'?ds.map(b=>[b,distOwners(M,H,b.i)]).sort((a,b)=>b[1]-a[1]):ds.map((b,i)=>[b,1-i/ds.length]);
  const byRank=['rep','ind','biz','dem','dem','dem','dem','dsa'];own.forEach(([b,s],r)=>{b.owners=s;if(!b.fac)b.fac=r===own.length-1?'dsa':byRank[Math.min(r,byRank.length-2)];});
  const at=['ind','dem','dem'];let k=0;for(const b of H.board)if(!b.fac)b.fac=at[k++%at.length];}
// who wins an open seat: the district's mix of owners and renters, and how each faction feels about City Hall right now
function facWinner(M,H,b,slates){const o=b.owners!==undefined?b.owners:0.25;const base={dem:0.45*(1-o)+0.2,dsa:0.3*(1-o)*(1-o),ind:0.35,rep:0.05+o*o*1.2,biz:0.06+o*0.25,lib:0.01+o*0.04};
  const w=FACTIONS.map(F=>{let x=base[F.k]*Math.pow(H.fac[F.k].sup/50,2)*(1+H.fac[F.k].rad/100);if(slates&&slates.includes(F.k))x*=2;return[F.k,x];});
  let tot=w.reduce((s,[,x])=>s+x,0),r=hallRnd(H)*tot;for(const[k,x]of w){r-=x;if(r<=0)return k;}return w[0][0];}
// a councillor's vote moves with their faction's mood
function facVote(H,b){if(!H.fac||!b.fac||!H.fac[b.fac])return 0;const st=H.fac[b.fac];return(st.sup-50)/250-(st.rad>=65?0.08:0);}
// tools that cost political capital to adopt
const PC_COST={transfer:6,busfree:4,pilot:5,overtime:6,inclusion:6,privatize:15,wage25:15,social:10,landsale:10,byright:10,gic:10,zbb:5,freebus:8,clt:8,pb:5,tif:10,police:8,freeze:6,prek:8,parkmin:6,bid:5,housingtrust:6,resbond:6,commission:4,opendata:2,seniorrelief:6};
function pcCost(e){return PC_COST[e.id]||0;}
const PC_PER_VOTE=8;

// ---- the reactive chains: what your choices set off ----
const lastBudgetCut=H=>{const a=H.adoptedLast;return!!(a&&a.pr&&a.pr.need&&DEPTS.some(d=>a.pr.spend[d.k]/a.pr.need[d.k]<0.96));};
const FAC_SCENES=[
  // the cut that echoes: a deep cut or a privatization brings the unions and the left out, then a secondary crisis
  {id:'fx-cut1',pri:1,era:'present',when:(M,H)=>!!H.fac&&(lastBudgetCut(H)||(H.effUsed||[]).includes('privatize')||(H.effUsed||[]).includes('freeze'))&&M.t-(H.adoptedLast?H.adoptedLast.t:0)<=3,who:()=>'A crowd outside City Hall',txt:(M,H)=>'Two hundred people on the steps: city workers, parents, a few Democratic councillors, and the tenants’ union with a bullhorn. Their signs say “Cuts have names.” A reporter asks whether you’ll come out.',
    ch:[{l:'Go out and listen; promise a hearing on the cuts',n:'Costs political capital; Democrats and the left soften',fx:(M,H)=>{fl(M,H,'fxcut','listen');H.pc=Math.max(0,H.pc-5);facBump(H,'dem',8);facBump(H,'dsa',5);facBump(H,'rep',-3);}},
      {l:'Stay inside: “The budget balances. That’s the job.”',n:'Republicans and Libertarians approve; the crowd comes back',fx:(M,H)=>{fl(M,H,'fxcut','firm');facBump(H,'rep',8);facBump(H,'lib',6);facBump(H,'dem',-8);facBump(H,'dsa',-10);}}]},
  {id:'fx-cut2',pri:1,era:'present',when:(M,H)=>H.flags.fxcut==='firm'&&since(M,H,'fxcut')>=3,who:H=>who(H,'chief'),txt:(M,H)=>'“With the overtime cut, we closed Engine 4 on two nights last week. A kitchen fire on one of them: the second engine came from Everett. Nobody was hurt this time. The council wants to know who decided.”',
    ch:[{l:'Restore the overtime from reserves',n:'The crisis passes; your cuts look shakier',fx:(M,H)=>{fl(M,H,'fxcut2','restore');fxRes(H,S$(H,0.6));H.q.safety+=3;facBump(H,'dem',5);facBump(H,'rep',-4);}},
      {l:'Own it: “It was a hard choice, and I made it.”',n:'Independents respect it; Democrats file a motion',fx:(M,H)=>{fl(M,H,'fxcut2','own');facBump(H,'ind',5);facBump(H,'dem',-6);}}]},
  {id:'fx-cut3',pri:1,era:'present',when:(M,H)=>H.flags.fxcut2==='own'&&since(M,H,'fxcut2')>=2,who:H=>'Council President '+presOf(H).name,txt:()=>'“Six councillors have signed a motion to restore the fire overtime by cutting your City Hall budget instead. Under the charter we can cut, not add, so they’re cutting you. Will you deal, or do we vote?”',
    ch:[{l:'Deal: restore half, from City Hall',n:'A compromise; political capital spent',fx:(M,H)=>{fl(M,H,'fxcut3','deal');H.pc=Math.max(0,H.pc-8);H.need.admin*=0.99;H.q.safety+=2;H.q.admin-=2;for(const b of H.board)b.trust=clampv(b.trust+0.03,0,1);}},
      {l:'Let them vote',n:'They win; your staff takes the hit',fx:(M,H)=>{fl(M,H,'fxcut3','vote');H.q.admin-=4;H.q.safety+=2;for(const b of H.board)if(b.fac==='dem'||b.fac==='dsa')b.trust=clampv(b.trust-0.05,0,1);}}]},
  // tax backlash: the right organizes when taxes keep rising
  {id:'fx-tax1',pri:1,era:'present',when:(M,H)=>!!H.fac&&(H.fac.rep.rad>=40||H.fac.lib.rad>=40||H.overridePassed),who:()=>'The organizer of a taxpayers’ petition',txt:(M,H)=>'“Three thousand signatures. Taxes up '+Math.round((H.rev.levy/H.rev0.levy-1)*100)+'% since you came in. We can’t vote you out; you’re appointed. So we’re running a slate for council. Every seat.”',
    ch:[{l:'Hold the levy flat next year',n:'A concession; the services squeeze tightens',fx:(M,H)=>{fl(M,H,'fxtax','flat');promise(M,H,'flatLevy');facBump(H,'rep',10);facBump(H,'lib',8);facBump(H,'dsa',-4);}},
      {l:'Debate them in public on what the taxes buy',n:'Costs political capital; Independents decide',fx:(M,H)=>{fl(M,H,'fxtax','debate');H.pc=Math.max(0,H.pc-6);facBump(H,'ind',H.q.schools>=H.q0.schools?8:-4);}},
      {l:'Ignore it',n:'The slate runs either way',fx:(M,H)=>{fl(M,H,'fxtax','ignore');H.slate='right';}}]},
  // the left flank: evictions and a sit-in
  {id:'fx-left1',where:'The City Hall lobby',pri:1,era:'present',when:(M,H)=>!!H.fac&&H.fac.dsa.rad>=40,who:()=>'Your chief of staff',txt:()=>'“Forty people from the tenants’ union are sitting in the lobby. They say they won’t leave until the city funds a right to counsel and stops evictions from city-owned lots. The police chief is asking what you want done.”',
    ch:[{l:'Negotiate: fund a tenant-lawyer pilot',n:'The sit-in ends; Republicans call it a reward for disruption',fx:(M,H)=>{fl(M,H,'fxleft','deal');fxRes(H,S$(H,0.5));M.zones[H.z].evictHelp=Math.max(0.5,(M.zones[H.z].evictHelp||1)*0.8);facBump(H,'dsa',15);H.fac.dsa.rad=Math.max(0,H.fac.dsa.rad-20);facBump(H,'rep',-6);}},
      {l:'Let them stay, and meet them tomorrow',n:'Calm; it drags on',fx:(M,H)=>{fl(M,H,'fxleft','meet');facBump(H,'dsa',4);H.pc=Math.max(0,H.pc-3);}},
      {l:'Have the police clear the lobby',n:'Over in an hour; the video goes everywhere',fx:(M,H)=>{fl(M,H,'fxleft','clear');H.fac.dsa.rad=clampv(H.fac.dsa.rad+20,0,100);facBump(H,'rep',6);facBump(H,'dem',-8);fxBuzz(H,-0.04);paper(H,M.t,'Police clear tenant sit-in at City Hall','Video of arrests spreads online');}}]},
  {id:'fx-left2',pri:1,era:'present',when:(M,H)=>H.flags.fxleft==='clear'&&since(M,H,'fxleft')>=3,who:H=>who(H,'rep'),txt:()=>'“The sit-in video has two million views. A national outlet called Chelsea ‘ground zero for the housing fight.’ The tenants’ union says it will run its own candidates. Any regrets?”',
    ch:[{l:'“Yes. We should have talked first.” And fund the pilot now',n:'Repairs some of it',fx:(M,H)=>{fl(M,H,'fxleft2','sorry');fxRes(H,S$(H,0.5));facBump(H,'dsa',10);facBump(H,'dem',6);}},
      {l:'“No. A lobby isn’t a place to negotiate.”',n:'The left runs a slate',fx:(M,H)=>{fl(M,H,'fxleft2','none');H.slate='left';}}]},
  // capital flight: business pushes back when taxes and mandates rise
  {id:'fx-biz1',pri:1,era:'present',when:(M,H)=>!!H.fac&&H.fac.biz.rad>=40,who:()=>'The president of the Chamber of Commerce',txt:(M,H)=>{const f=bigFirm(M,H);return'“'+(f?firmLabel(f):'One of our biggest employers')+' is looking at a site in Revere. Commercial taxes, the wage floor, permit delays: they told me it adds up. If they go, so do '+(f?f.workers.length*4:'a hundred')+' jobs.”';},
    ch:[{l:'Offer a ten-year tax break to stay',n:'Jobs stay; Democratic socialists call it a giveaway',fx:(M,H)=>{fl(M,H,'fxbiz','tif');H.rev.local-=S$(H,0.3);facBump(H,'biz',12);H.fac.biz.rad=Math.max(0,H.fac.biz.rad-20);facBump(H,'dsa',-8);}},
      {l:'Lower the commercial tax shift a notch',n:'Homeowners pay a bit more',fx:(M,H)=>{fl(M,H,'fxbiz','shift');if(H.cls)H.cls.shift=Math.max(1,H.cls.shift-0.1);facBump(H,'biz',8);facBump(H,'rep',3);facBump(H,'dsa',-6);}},
      {l:'Call the bluff',n:'Maybe they stay; maybe they don’t',fx:(M,H)=>{fl(M,H,'fxbiz','bluff');if(hallRnd(H)<0.5){const f=bigFirm(M,H);if(f){H.flight=(H.flight||0)+1;const ws=f.workers.slice(0,Math.ceil(f.workers.length*0.6));for(const h of ws)fire(M,h,'Laid off when '+firmLabel(f)+' moved to Revere');}paper(H,M.t,'Employer leaves Chelsea for Revere','Chamber blames taxes; City Hall blames the market');}else{facBump(H,'dsa',6);paper(H,M.t,'Employer stays put after all','The Chamber’s warning fades');}}}]},
  // the independents' verdict: competence
  {id:'fx-ind1',pri:1,era:'present',when:(M,H)=>!!H.fac&&H.fac.ind.sup<38&&M.t-H.t0>=10,who:()=>'The author of an invented good-government report card',txt:(M,H)=>'“We grade every city manager in the region on services, honesty with numbers and follow-through. You got a C-minus. Most voters here aren’t Democrats or Republicans. They just want things to work. What do you say to them?”',
    ch:[{l:'Publish an open budget and performance dashboard',n:'A small cost; independents notice',fx:(M,H)=>{fl(M,H,'fxind','open');grow(H,'admin',S$(H,0.1));facBump(H,'ind',10);}},
      {l:'“Look at what we inherited.”',n:'True; it sounds like an excuse',fx:(M,H)=>{fl(M,H,'fxind','excuse');facBump(H,'ind',-4);}}]},
  // your own side turns on you
  {id:'fx-base1',pri:1,era:'present',when:(M,H)=>!!H.fac&&!!H.ideo&&H.fac[H.ideo]&&H.fac[H.ideo].sup<35&&M.t-H.t0>=8,who:H=>'A leader of the '+FACTIONS.find(f=>f.k===H.ideo).name,txt:(M,H)=>'“We backed you. Our people knocked doors for the councillors who hired you. Right now they can’t name one thing you did for them. Give us something, or we stop defending you.”',
    ch:[{l:'Deliver one thing for them this year',n:'Spends political capital',fx:(M,H)=>{fl(M,H,'fxbase','deliver');H.pc=Math.max(0,H.pc-10);facBump(H,H.ideo,15);}},
      {l:'“I govern for the whole city, not one faction.”',n:'Independents like it; your base doesn’t',fx:(M,H)=>{fl(M,H,'fxbase','whole');facBump(H,'ind',6);facBump(H,H.ideo,-6);}}]},
  // an unusual coalition: left and right agree on zoning
  {id:'fx-coal1',pri:1,era:'present',when:(M,H)=>!!H.fac&&H.fac.lib.sup>=45&&H.fac.dsa.sup>=45&&M.t-H.t0>=12,who:()=>'A libertarian activist and a tenant organizer, together',txt:()=>'“We disagree on almost everything. But we both think the city’s parking minimums and permit delays are why nobody can afford to live here. Back a zoning reform and we’ll both show up for it.”',
    ch:[{l:'Build the coalition: end parking minimums near transit',n:'Political capital gained; homeowners object',fx:(M,H)=>{fl(M,H,'fxcoal','yes');H.pc=Math.min(100,H.pc+10);H.growthBonus=(H.growthBonus||0)+S$(H,0.5);facBump(H,'lib',8);facBump(H,'dsa',8);facBump(H,'dem',-2);}},
      {l:'“Not this year.”',n:'The moment passes',fx:(M,H)=>{fl(M,H,'fxcoal','no');}}]}];
if(typeof SCENES!=='undefined')for(const s of FAC_SCENES)SCENES.push(s);
if(typeof STORY_ARCS!=='undefined')STORY_ARCS.present.push(['What your choices set off',[['fx-cut1','The crowd outside'],['fx-cut2','The empty engine'],['fx-cut3','The council’s motion'],['fx-tax1','The taxpayers’ slate'],['fx-left1','The sit-in'],['fx-left2','Two million views'],['fx-biz1','A move to Revere'],['fx-ind1','The report card'],['fx-base1','Your own side'],['fx-coal1','An unusual coalition']]]);
// slates: a radicalized faction runs candidates at the next council election
function facElection(H,t){if(!H.fac)return[];const out=[];for(const F of FACTIONS){const st=H.fac[F.k];if(st.rad>=55||H.slate==='right'&&(F.k==='rep'||F.k==='lib')||H.slate==='left'&&F.k==='dsa')out.push(F.k);}H.slate=null;return out;}
function facEpilogue(M,H){if(!H.fac)return[];const L=[],top=FACTIONS.slice().sort((a,b)=>H.fac[b.k].sup-H.fac[a.k].sup),rad=FACTIONS.filter(F=>H.fac[F.k].rad>=40);
  L.push('Your strongest support was among '+top[0].name+' ('+Math.round(H.fac[top[0].k].sup)+'); your weakest among '+top[top.length-1].name+' ('+Math.round(H.fac[top[top.length-1].k].sup)+').');if(rad.length)L.push(rad.map(F=>F.name).join(' and ')+' ended your term organizing against you.');return L;}
// ---- a win, on your own terms ----
// keep your job; deliver your platform; keep your base; survive the weakness your philosophy is known for
const IDEO_WEAK={
  dem:['No structural deficit: reserves at least 5%',(M,H,tot)=>H.reserves>=0.05*tot],
  rep:['Schools held: no worse than when you started',(M,H)=>H.q.schools>=H.q0.schools-2],
  ind:['No faction mobilized against you',(M,H)=>FACTIONS.every(F=>H.fac[F.k].rad<65)],
  lib:['The city still works: no service allowed to collapse (every department at 30 or better)',(M,H)=>DEPTS.every(d=>H.q[d.k]>=30)],
  dsa:['The money held: reserves at least 3% and no major employer driven out',(M,H,tot)=>H.reserves>=0.03*tot&&!H.flight],
  biz:['Residents not pushed out: under 2 in 100 evicted last year',(M,H)=>{const e=H.evHist||[];if(e.length<13)return true;const n=M.hh.filter(h=>h.zone===H.z).length;return e[e.length-1]-e[e.length-13]<Math.max(3,Math.round(n*0.02));}]};
function ideoTermReport(M,H){const I=IDEOS[H.ideo];if(!I||!IDEO_WEAK[H.ideo])return null;const tot=DEPTS.reduce((s,d)=>s+H.spend[d.k],H.spend.fixed),own=H.fac[H.ideo],F=FACTIONS.find(f=>f.k===H.ideo);
  /* a recession isn't all your fault: the approval bar drops 1.5 points for each point unemployment rose on your watch, never below 25% */
  const UH=M.hist&&M.hist.unemp||[],avg=(a,b)=>{const x=UH.slice(Math.max(0,a),Math.max(0,b));return x.length?x.reduce((p,q)=>p+q,0)/x.length:0;},uRise=Math.max(0,avg(UH.length-6,UH.length)-avg(H.t0-6,H.t0)),apBar=Math.max(0.25,0.35-0.015*uRise);
  const surv=[{sec:'Keep your job',txt:'The council still backs you',val:Math.round(H.conf*100)+'%',ok:H.conf>=0.5},{sec:'Keep your job',txt:apBar>0.3449?'Approval of at least 35%: low enough and the council can’t defend you':'Approval of at least '+Math.round(apBar*100)+'%: voters forgive some of a bad economy (unemployment rose '+uRise.toFixed(1)+' points during your term), but not all of it',val:Math.round(H.approval*100)+'%',ok:H.approval>=apBar}];
  const plat=I.goals.map(([txt,f])=>({sec:'Your platform',txt,val:'',ok:!!f(M,H)}));
  const base={sec:'Your base',txt:F.name+' still with you (support 50+, not organizing against you)',val:String(Math.round(own.sup)),ok:own.sup>=50&&own.rad<40};
  const W=IDEO_WEAK[H.ideo],weak={sec:'Your weak spot',txt:W[0],val:'',ok:!!W[1](M,H,tot)};
  const g=[...surv,...plat,base,weak],alive=surv.every(x=>x.ok),pm=plat.filter(x=>x.ok).length;
  const stars=!alive?0:pm===plat.length&&base.ok&&weak.ok?3:pm>=plat.length-1&&base.ok?2:1;
  const score=Math.round((g.filter(x=>x.ok).length*100+H.approval*150+H.conf*100+own.sup*2)*(H.diff==='hard'?1.5:H.diff==='normal'?1.2:1));
  return{g,stars,ideo:true,style:typeof hallStyle==='function'?hallStyle(M,H):[],end:typeof ERA_END!=='undefined'?ERA_END[H.era||'present']:'',score,diff:H.diff,t:M.t,years:Math.round((M.t-H.t0)/12)};}
if(typeof module!=='undefined'&&module.exports)Object.assign(module.exports,{ideoTermReport,IDEO_WEAK,facExpect,FACTIONS,facInit,facMonth,facSignals,facStatus,facVote,pcCost,FAC_SCENES,facEpilogue,PC_PER_VOTE});
