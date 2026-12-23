// ===== The State House: one of 160 representatives or 40 senators =====
// You represent a real district (its towns and shares come from data/ma-districts.js). The simulated households living there are your voters.
// Power on Beacon Hill runs through leadership: the Speaker or Senate President hands out committee seats, decides which bills reach
// the floor and which budget amendments go into the "consolidated" bundles. Your job is to bring things home without losing their trust,
// or to buck them and pay for it. Real rules and institutions; invented people. A governor (computer-run) files budgets in the background.

const COMMITTEES=[
  {k:'wm',name:'Ways and Means',clout:3,note:'writes the budget: the most powerful seat a rank-and-file member can get'},
  {k:'housing',name:'Housing',clout:1,note:'zoning, rent, public housing'},
  {k:'transport',name:'Transportation',clout:1,note:'the MBTA, MassDOT, Chapter 90'},
  {k:'educ',name:'Education',clout:1,note:'Chapter 70, charter schools, MCAS'},
  {k:'health',name:'Health Care Financing',clout:2,note:'MassHealth, hospitals, insurers'},
  {k:'muni',name:'Municipalities and Regional Government',clout:1,note:'home-rule petitions from your towns go through here'},
  {k:'labor',name:'Labor and Workforce Development',clout:1,note:'wages, unions, job training'},
  {k:'tourism',name:'Tourism, Arts and Cultural Development',clout:0,note:'where leadership sends members it doesn’t need'}];
// leadership's stance on the agenda bills (House and Senate differ); the governor's bills come up for votes
const LEAD_POS={House:{housing:-0.3,rentcap:-0.9,freebus:-0.2,training:0.8,childcare:0.3,nurses:0.8,taxcut:-0.5,cordon:-0.9,seawall:0.5,remote:0.3,counsel:0.1,eitc:0.6,snap:0.4,vouchers:0.1},
  Senate:{housing:0.5,rentcap:-0.3,freebus:0.3,training:0.8,childcare:0.7,nurses:0.8,taxcut:-0.8,cordon:-0.2,seawall:0.7,remote:-0.2,counsel:0.6,eitc:0.7,snap:0.6,vouchers:0.5}};
const PRIMARY_NAMES=['Jordan Alves','Priya Raman','Mike DeLuca','Sofia Carvalho','Kevin Tran','Aisha Bello','Tom Gallagher','Rosa Delgado','Dan Whitcomb','Mei Lin'];

function repStart(M,opts){opts=opts||{};if(!M.zones||M.net!=='ma'||typeof MA_DISTRICTS==='undefined')return null;
  const d=MA_DISTRICTS.find(x=>x.n===opts.district&&x.c===(opts.chamber||'House'))||MA_DISTRICTS.find(x=>x.n==='11th Suffolk');
  const idx={};M.zones.forEach((z,i)=>idx[z.id]=i);
  // a town split among districts: normalize its shares within the chamber, then pick a stable slice of its households
  const tot={};for(const x of MA_DISTRICTS)if(x.c===d.c)for(const[t,s]of x.t)tot[t]=(tot[t]||0)+s;
  const all=d.t.filter(([t])=>idx[t]!==undefined).map(([t,s])=>({zi:idx[t],id:t,share:Math.min(1,s/Math.max(1,tot[t]))}));
  // slivers along a border don't count, but the district's largest town always stays: shares are by land area,
  // so a dense Boston district can hold under 5% of the city's area and would otherwise end up with no voters
  const main=all.reduce((a,p)=>!a||p.share>a.share?p:a,null);
  const parts=all.filter(p=>p.share>=0.05||p===main);
  const R={chamber:d.c,dist:d.n,parts,seed:(M.seed^0x4e9)>>>0,t0:M.t,year0:opts.year||2027,trust:0.55,clout:0,committee:null,approval:0.6,inbox:[],paper:[],cases:[],cid:1,bills:[],amend:[],votes:[],flags:{},seen:[],pending:null,over:null,
    term:24,delivered:0,helped:0,loyal:0,rebel:0,boosts:[],lean:districtLean(M,parts)};
  // a computer-run governor files the budgets
  if(!M.gov2){const G=govStart(M,{});if(G){G.ai=true;G.pending=null;}}
  M.rep=R;repMood(M,R);R.approval0=R.approval;
  repNote(R,M.t,'You were sworn in as the '+(d.c==='House'?'representative':'senator')+' for the '+d.n+' district: '+parts.map(p=>M.zones[p.zi].name+(p.share<0.95?' (part)':'')).join(', ')+'. The first vote of the session is for '+(d.c==='House'?'Speaker':'Senate President')+'.','good');
  rpaper(R,M.t,'New session opens on Beacon Hill',R.dist+' sworn in');R.pending={kind:'intro',t:M.t};return R;}
function districtLean(M,parts){let inc=0,n=0,urban=0;for(const p of parts){const z=M.zones[p.zi];inc+=(z.factor||1)*p.share*z.n0;n+=p.share*z.n0;if(z.cat==='rapid'||z.cat==='adjacent')urban+=p.share*z.n0;}
  const u=n?urban/n:0;return clampv(0.55+0.25*u-0.08*Math.log(Math.max(0.3,n?inc/n:1)),0.35,0.9);}// share likely to vote for the majority party (an estimate)
function inDistrict(R,h){const p=R.parts.find(x=>x.zi===h.zone);return!!p&&(((h.uid*2654435761+R.dist.length*7919)>>>0)%1000)<p.share*1000;}
function repHH(M,R){return M.hh.filter(h=>inDistrict(R,h));}
function repNote(R,t,txt,kind){R.inbox.unshift({t,txt,kind:kind||'info'});if(R.inbox.length>40)R.inbox.length=40;}
function rpaper(R,t,head,sub){if(R.paper.some(p=>p.t===t))return;R.paper.unshift({t,head,sub:sub||''});if(R.paper.length>24)R.paper.length=24;}
function repDate(R,t){const mo=(t-1)%12,y=R.year0+Math.floor((t-1)/12)-Math.floor((R.t0-1)/12);return GMON[mo]+' '+y;}
const rRnd=R=>hallRnd(R);
// a lasting reputation in the district (scenes move it; the monthly mood includes it)
// a scene with a fixed window (sc.at) can start in months at..at+9 of the term; in its last REP_URGENT months it is urgent:
// it comes before optional scenes, roll calls and the reporter, so other business can't crowd it out (priority-2 story beats still go first)
const REP_URGENT=4;
function repWindowOpen(M,R,sc,m){return sc.at!==undefined&&m>=sc.at&&m<=sc.at+9&&(!sc.when||sc.when(M,R));}
function repUrgent(M,R,sc,m){return repWindowOpen(M,R,sc,m)&&m>sc.at+9-REP_URGENT;}
// a scheduled or campaign scene that is due comes before a random roll call: 2 = a fixed-window scene is running out, 1 = due, 0 = none
function repDueScene(M,R,t){const m=t-R.t0;if(!R.seen)return 0;const open=RSCENES.filter(sc=>!R.seen.includes(sc.id));
  if(open.some(sc=>repUrgent(M,R,sc,m)))return 2;return open.some(sc=>repWindowOpen(M,R,sc,m)||(sc.pri&&sc.when&&sc.when(M,R)))?1:0;}
function rApp(R,d){R.repu=clampv((R.repu||0)+d,-0.35,0.35);}

// how the district feels about you: the economy they live in, what you brought home, who you helped, how you voted
function repMood(M,R){const hh=repHH(M,R);let w=0,yes=0;const W=hallWage(M);const part=R.party&&typeof polPartisan==='function'?polPartisan(R):0;
  for(const h of hh){let s=(h.emp===null&&!h.ret?-0.3:0)+((M.stateAid||1)-1)*0.6+(R.boost||0)+(R.boostZ&&R.boostZ[h.zone]||0)+(R.helpedSet&&R.helpedSet.includes(h.uid)?0.4:0)+(R.alignBuzz||0)+part;
    const z=M.zones[h.zone];s+=((z.svc||1)-1)*0.2;const m=lean(h)+0.12+squash(s+(R.repu||0));w++;yes+=approve(m);}
  R.approval=w?yes/w:0.5;R.nhh=hh.length;}

// ---- constituent cases: the part of the job voters see ----
function repCases(M,R,t){const hh=repHH(M,R);const n=1+(rRnd(R)<0.5?1:0);
  for(let i=0;i<n&&hh.length;i++){const h=hh[Math.floor(rRnd(R)*hh.length)];const z=M.zones[h.zone];let c=null;const nm=FIRST[(h.uid*13)%FIRST.length];
    if(h.renter&&(h.arr||0)>=1)c={k:'rent',txt:nm+' in '+z.name+' is '+h.arr+' month'+(h.arr>1?'s':'')+' behind on rent and has a court date.',act:'Connect them with RAFT emergency rental help',uid:h.uid};
    else if(h.emp===null&&!h.ret)c={k:'job',txt:nm+' in '+z.name+' lost a job and the unemployment claim is stuck.',act:'Call the Department of Unemployment Assistance',uid:h.uid};
    else if(rRnd(R)<0.3)c={k:'health',txt:nm+' in '+z.name+' was dropped from MassHealth over paperwork.',act:'Call MassHealth’s legislative liaison',uid:h.uid};
    else if(rRnd(R)<0.5)c={k:'town',txt:'The '+(MA_GOV[z.id]&&MA_GOV[z.id].city?'city':'town')+' of '+z.name+' needs a home-rule petition passed for a liquor license and a new fire station.',act:'File the petition and walk it through committee',zi:h.zone};
    else c={k:'heat',txt:nm+' in '+z.name+' has had no heat for a week and the landlord won’t answer.',act:'Call the local board of health',uid:h.uid};
    if(R.cases.some(x=>!x.done&&x.k===c.k&&(x.zi===c.zi&&c.zi!==undefined||x.uid===c.uid&&c.uid!==undefined)))continue;c.id=R.cid++;c.t=t;R.cases.unshift(c);}
  R.cases=R.cases.filter(c=>t-c.t<4).slice(0,8);}
function repHelp(M,R,id){const c=R.cases.find(x=>x.id===id);if(!c||c.done)return'';const used=R.cases.filter(x=>x.done&&x.doneT===M.t).length;const cap=3+(typeof repStaffBonus==='function'?repStaffBonus(R,'cap'):0);if(used>=cap)return'Your office has '+cap+' cases going this month already.';
  c.done=true;c.doneT=M.t;const ok=rRnd(R)<(c.k==='town'?0.5+R.trust*0.4:0.75)+(typeof repStaffBonus==='function'?repStaffBonus(R,'cases'):0);c.ok=ok;
  const h=c.uid!==undefined?M.hh.find(x=>x.uid===c.uid):null;
  if(ok){if(h){if(c.k==='rent'){h.arr=0;h.savings+=Math.max(0,-h.savings);}if(c.k==='job'){h.savings+=2*(h.lastWage||0.5);}if(c.k==='job'&&!h.trained)h.trained=6;}
    if(c.k==='town'){const z=M.zones[c.zi];z.boost=(z.boost||0)+0.03;}R.helped++;R.helpedSet=(R.helpedSet||[]).concat(h?[h.uid]:[]).slice(-60);}
  return ok?'Done: '+c.act.toLowerCase()+' worked.':'You tried; '+(c.k==='town'?'the committee chair sat on the petition.':'the agency didn’t budge this time.');}

// ---- the session calendar ----
// January of an odd year: the vote for Speaker/Senate President and committee assignments; spring: bills and the budget; July 31 of even years: formal sessions end
function repMonth(M,P,t){const R=M.rep;if(!R||R.over)return;if(typeof repNeighborsMonth==='function')repNeighborsMonth(M,R,t);if(typeof ledgerMonth==='function')ledgerMonth(M,R,'rep',t);const mo=(t-1)%12,yr=Math.floor((t-R.t0)/12);
  R.alignBuzz=(R.alignBuzz||0)*0.95;R.boost=(R.boost||0)*0.97;if(R.boostZ)for(const k in R.boostZ)R.boostZ[k]*=0.97;for(const z of M.zones)if(z.boost)z.boost*=0.97;
  repCases(M,R,t);repMood(M,R);if(typeof polRepMonth==='function')polRepMonth(M,R);
  for(const b of R.bills)if(b.status==='committee'&&t>=b.due)repBillFate(M,R,b);
  if(R.pending&&R.pending.kind==='intro'&&t-R.pending.t>=1)R.pending=null;
  if(!R.pending){let due=0;
    if(!R.flags['spk'+yr]&&mo<=1&&yr%2===0){R.flags['spk'+yr]=1;R.pending={kind:'speaker',t};}
    else if(!R.flags['cmte'+yr]&&mo>=0&&mo<=2&&R.flags['spk'+yr]&&yr%2===0){R.flags['cmte'+yr]=1;R.pending={kind:'committee',t};}
    else if(!R.flags['bud'+yr]&&mo===(R.chamber==='House'?3:4)){R.flags['bud'+yr]=1;R.pending={kind:'budget',t};}
    else if(!R.flags['veto'+yr]&&mo===7&&R.amend.some(a=>a.yr===yr&&a.in)){R.flags['veto'+yr]=1;repVetoes(M,R,t);}
    else if(mo>=3&&mo<=10&&!(mo===6&&yr%2===1)&&t-(R.lastVote||R.t0)>=3&&(!(due=repDueScene(M,R,t))||(due<2&&t-(R.lastVote||R.t0)>=5))&&rRnd(R)<0.6){const v=repPickVote(M,R);if(v){R.pending={kind:'vote',id:v,t};R.lastVote=t;}}
    if(!R.pending&&t-R.t0<R.term&&typeof ldSchedule==='function'&&repDueScene(M,R,t)<2)ldSchedule(M,R,'rep',t);
    if(!R.pending&&t-R.t0<R.term){R.seen=R.seen||[];const m=t-R.t0;const paced=t-(R.lastSceneT||-9)>=2;const ok=RSCENES.filter(sc=>!R.seen.includes(sc.id)&&(repWindowOpen(M,R,sc,m)||((paced||sc.pri)&&sc.when&&sc.at===undefined&&sc.when(M,R))));
      // a fixed-window scene about to close goes ahead of optional scenes; the one closing soonest first
      const urgent=ok.filter(x=>!x.pri&&repUrgent(M,R,x,m)).sort((a,b)=>a.at-b.at)[0];const np=ok.filter(x=>!x.pri),na=np.filter(x=>x.alt),regular=np.filter(x=>x.at!==undefined).sort((a,b)=>a.at-b.at)[0]||(na.length&&!R.lastAlt?na[0]:null)||np.find(x=>!x.alt)||np[0];// priority scenes and the session's own storylines take turns
      const top=ok.filter(x=>x.pri).sort((a,b)=>(b.pri||0)-(a.pri||0))[0];const sc=top&&top.pri>=2?top:urgent?urgent:(R.lastPri&&regular)?regular:top||regular;if(sc){R.pending={kind:'scene',id:sc.id,t};R.seen.push(sc.id);R.lastSceneT=t;R.lastPri=!!sc.pri;if(!sc.pri)R.lastAlt=!!sc.alt;}}}
  else if(t-R.pending.t>=2&&R.pending.kind!=='term')repAuto(M,R);
  if(mo===6&&yr%2===1){const dead=R.bills.filter(b=>b.status==='committee');for(const b of dead){b.status='died';b.due=t;}if(dead.length)repNote(R,t,'Formal sessions ended July 31. '+dead.length+' of your bills died in committee, like most of the thousands filed each session.','warn');}
  // elections: primary in September, general in November, every even year
  if((mo===5||mo===8)&&yr%2===1&&R.fac&&typeof polRepPoll==='function')polRepPoll(M,R,t);
  if(mo===8&&yr%2===1)repPrimary(M,R,t);
  if(mo===10&&yr%2===1&&!R.over)repGeneral(M,R,t);
  if(t-R.t0>=R.term&&!R.over&&!R.pending&&!R.reported){R.report=repReport(M,R);R.reported=true;R.pending={kind:'term',t};}
  if(!R.paper.some(p=>p.t===t)&&(t-1)%3===0)rpaper(R,t,'In the '+R.dist+': '+Math.round(R.approval*100)+'% approve of their '+(R.chamber==='House'?'representative':'senator'),R.helped+' constituent cases solved · '+fmtM(R.delivered)+' brought home');}

// ---- people who come to your office: choices that come back later ----
const rSince=(M,R,k)=>R.ft&&R.ft[k]!==undefined?M.t-R.ft[k]:-1;
const rTown=(M,R)=>{const p=R.parts.slice().sort((a,b)=>b.share*M.zones[b.zi].n0-a.share*M.zones[a.zi].n0)[0];return M.zones[p.zi];};
const RSCENES=[
  {id:'r-office',when:(M,R)=>M.t-R.t0>=27&&!R.flags.office,who:()=>'Your district office manager',txt:(M,R)=>'“'+((R.helped||0)>=4?'Word got around that this office fixes things. People call us now before they call the agency':'The phones never stopped this term: unemployment claims, MassHealth paperwork, a landlord who won’t fix the heat')+'. We have more open cases than at any time since you took office, and three of us to answer them. What’s the rule going forward?”',
    ch:[{l:'Every call returned within a day',n:'Your staff is stretched; people notice',fx:(M,R)=>{rFl(M,R,'office','fast');rApp(R,0.02);}},
      {l:'The hardest cases first: housing, health, benefits',n:'Fewer callbacks; the ones that matter get fixed',fx:(M,R)=>{rFl(M,R,'office','triage');rApp(R,0.01);}},
      {l:'Refer them to the agencies; we focus on bills',n:'More time at the State House, less at home',fx:(M,R)=>{rFl(M,R,'office','bills');R.trust=clampv(R.trust+0.02,0,1);rApp(R,-0.01);}}]},
  {id:'rules',at:2,who:()=>'An aide to the leadership',txt:(M,R)=>'“The rules package comes up Thursday. It keeps committee votes private and lets bills sit until the end of session. Leadership is counting. Members who vote yes tend to find their amendments in the bundle.”',
    ch:[{l:'Vote for the rules',n:'Leadership notices; reformers notice too',fx:(M,R)=>{R.flags.rules='yes';R.trust=clampv(R.trust+0.06,0,1);R.loyal++;}},
      {l:'Vote for a reform amendment to make committee votes public',n:'It fails; leadership notices that too',fx:(M,R)=>{R.flags.rules='reform';R.trust=clampv(R.trust-0.08,0,1);R.rebel++;R.alignBuzz+=0.03;}}]},
  {id:'rules2',pri:1,when:(M,R)=>R.flags.rules==='yes'&&rSince(M,R,'rules')>=9,who:()=>'A constituent at your office hours',txt:()=>'“I read that you voted to keep committee votes secret. I’ve voted for you twice. Why would you do that?”',
    ch:[{l:'“It’s how things get done in that building. I deliver for this district.”',n:'Candid; not everyone likes the answer',fx:(M,R)=>{R.flags.rules2='defend';rApp(R,-0.01);}},
      {l:'“You’re right. I’ll co-sponsor the transparency bill.”',n:'The district approves; leadership doesn’t',fx:(M,R)=>{R.flags.rules2='flip';rApp(R,+0.03);R.trust=clampv(R.trust-0.05,0,1);}}]},
  {id:'rules3',pri:1,when:(M,R)=>R.flags.rules==='reform'&&rSince(M,R,'rules')>=8,who:()=>'An organizer from a good-government coalition',txt:()=>'“You were one of the few who voted to open committee votes. We’re putting it on the ballot instead. Will you be the face of the campaign?”',
    ch:[{l:'“Yes.”',n:'Popular at home; leadership is done with you',fx:(M,R)=>{R.flags.rules3='face';rApp(R,+0.05);R.trust=clampv(R.trust-0.1,0,1);}},
      {l:'“I’ll vote for it. I won’t lead it.”',n:'A middle path',fx:(M,R)=>{R.flags.rules3='quiet';rApp(R,+0.01);}}]},
  {id:'homerule',at:6,who:(M,R)=>'The '+(rTown(M,R).id==='chelsea'?'city manager of Chelsea':'leader of '+rTown(M,R).name),txt:(M,R)=>'“The '+(rTown(M,R).id==='chelsea'?'council':'town')+' voted a home-rule petition: tenants get the first right to buy when their building is sold. It needs a bill at the State House, and you’re our member. Bills like it have stalled for years.”',
    ch:[{l:'File it and push for a hearing',n:'The district sees you fight; leadership sighs',fx:(M,R)=>{R.flags.home='push';R.trust=clampv(R.trust-0.03,0,1);rApp(R,+0.02);}},
      {l:'File it and let it sit',n:'Quiet; someone may notice',fx:(M,R)=>{R.flags.home='sit';}},
      {l:'“It won’t pass. I won’t pretend.”',n:'Honest; the council is angry',fx:(M,R)=>{R.flags.home='no';rApp(R,-0.03);}}]},
  {id:'homerule2',when:(M,R)=>R.flags.home==='sit'&&rSince(M,R,'home')>=10,who:()=>'A reporter from the local paper',txt:()=>'“The tenants’ petition you filed never got a hearing. Housing Committee staff say nobody asked for one. Did you?”',
    ch:[{l:'“No. I should have. I’ll ask now.”',n:'Owning it',fx:(M,R)=>{R.flags.home='push';rApp(R,-0.01);}},
      {l:'“The committee sets its own calendar.”',n:'True; it reads as a dodge',fx:(M,R)=>{R.flags.home='dodge';rApp(R,-0.04);}}]},
  {id:'homerule3',when:(M,R)=>R.flags.home==='push'&&rSince(M,R,'home')>=12,who:()=>'The House chair of the Housing Committee',txt:()=>'“I’ll give your tenants’ petition a hearing. I won’t report it out unless leadership wants it. If you want it to move, help us on the zoning bill first.”',
    ch:[{l:'Trade: your vote on zoning for a favorable report',n:'It might pass; you owe one',fx:(M,R)=>{R.flags.home=rRnd(R)<0.45?'law':'reported';R.trust=clampv(R.trust+0.04,0,1);repNote(R,M.t,R.flags.home==='law'?'The tenants’ home-rule petition passed and was signed. It’s a rare one.':'The petition was reported favorably, then died at the end of session.',R.flags.home==='law'?'good':'warn');}},
      {l:'“It should stand on its merits.”',n:'It probably dies',fx:(M,R)=>{R.flags.home='merits';}}]},
  {id:'challenger',pri:1,when:(M,R)=>M.t-R.t0>=12&&M.t-R.t0<=18,who:()=>'A community organizer from your district',txt:()=>'“People are asking me to run against you in the primary. I don’t want to. I want you to fight for the things we care about: rents, the bus, the schools. Convince me I don’t need to.”',
    ch:[{l:'“Help me write my next bill. You’ll have a seat at the table.”',n:'She stays out; you owe her',fx:(M,R)=>{R.flags.chal='ally';R.primaryAdj=-0.15;}},
      {l:'“Run if you want. I’ll run on my record.”',n:'A real primary',fx:(M,R)=>{R.flags.chal='run';R.primaryAdj=0.2;}}]}];
function repSceneChoose(M,R,i){const P=R.pending;if(!P||P.kind!=='scene')return;const sc=RSCENES.find(x=>x.id===P.id),c=sc&&sc.ch[i];if(!c)return;const before=Object.assign({},R.flags);c.fx(M,R);R.ft=R.ft||{};for(const k in R.flags)if(before[k]!==R.flags[k])R.ft[k]=M.t;
  const w=typeof sc.who==='function'?sc.who(M,R):sc.who;repNote(R,M.t,recapLine(w,c.l),'info');R.pending=null;}
function repEpilogue(M,R){const f=R.flags||{},L=[];
  if(f.rules==='yes')L.push('You voted for leadership’s rules'+(f.rules2==='flip'?', then came around to opening committee votes':'')+'.');if(f.rules==='reform')L.push('You voted to open committee votes'+(f.rules3==='face'?' and became the face of the ballot campaign':'')+'.');
  if(f.home==='law')L.push('Your district’s tenant petition became law, a rare thing on Beacon Hill.');else if(f.home==='reported'||f.home==='merits'||f.home==='push')L.push('You pushed your district’s tenant petition; it died with the session, like most.');else if(f.home==='dodge'||f.home==='sit')L.push('Your district’s tenant petition sat in committee without a hearing.');else if(f.home==='no')L.push('You told your district its tenant petition wouldn’t pass, and didn’t file it.');
  if(typeof legisEpilogue==='function')L.push(...legisEpilogue(M,R));
  if(typeof polRepEpilogue==='function')L.push(...polRepEpilogue(M,R));
  if(typeof stories2Epilogue==='function')L.push(...stories2Epilogue('rep',R));
  if(typeof term2Epilogue==='function')L.push(...term2Epilogue('rep',R));
  if(f.chal==='ally')L.push('The organizer who might have challenged you helped write your bills instead.');if(f.chal==='run')L.push('You faced a real primary.');
  if(f.office==='fast')L.push('Your district office returned every call within a day.');if(f.office==='triage')L.push('Your district office took the hardest cases first.');if(f.office==='bills')L.push('You sent casework to the agencies and spent your time on bills.');
  return L;}
// the vote for leader: everyone votes for the leader; the few who don't are remembered
function repSpeaker(M,R,choice){const lead=R.chamber==='House'?CHAMBERS.house.leader:CHAMBERS.senate.leader;
  const cc=R.party&&typeof repParty==='function'?repParty(R).caucus:'dem';
  if(cc!=='dem'){if(choice===0){R.trust=clampv(R.trust+0.08,0,1);polBump(R,repParty(R).core,-5);repNote(R,M.t,'You crossed over and voted for '+lead+'. Leadership noticed; so did your base.','info');}else{polBump(R,repParty(R).core,4);repNote(R,M.t,cc==='rep'?'You voted for the Republican leader, as the minority always does.':'You voted present. No one expected otherwise.','info');}R.pending=null;return;}
  if(choice===0){R.trust=clampv(R.trust+0.05,0,1);R.loyal++;repNote(R,M.t,'You voted for '+lead+', with nearly everyone else.','info');}
  else if(choice===1){R.trust=clampv(R.trust-0.3,0,1);R.rebel++;R.alignBuzz+=0.03;repNote(R,M.t,'You voted present instead of for '+lead+'. A handful did; leadership wrote down every name.','warn');rpaper(R,M.t,'A few members withhold votes for the leader','The '+R.dist+' among them');}
  R.pending=null;}
function repCommittee(M,R,pick){const c=COMMITTEES.find(x=>x.k===pick);const pen=R.party&&typeof repParty==='function'?(repParty(R).caucus==='dem'?0:repParty(R).caucus==='rep'?0.15:0.25):0;const odds=(c.k==='wm'?R.trust-0.45:c.clout>=2?R.trust-0.25:c.clout>=1?R.trust:1)-pen;
  if(rRnd(R)<odds){R.committee=c.k;repNote(R,M.t,'Leadership gave you a seat on '+c.name+'. '+hcapS(c.note)+'.','good');}
  else{const fall=R.trust<0.4?'tourism':COMMITTEES.filter(x=>x.clout===1)[Math.floor(rRnd(R)*5)].k;R.committee=fall;repNote(R,M.t,'You asked for '+c.name+'; leadership put you on '+COMMITTEES.find(x=>x.k===fall).name+'.','warn');}
  R.clout=COMMITTEES.find(x=>x.k===R.committee).clout;R.pending=null;}
// budget amendments: what your district asks for; most go into "consolidated" amendments leadership drafts behind closed doors
function repAmendOptions(M,R){const out=[];const big=R.parts.slice().sort((a,b)=>b.share*M.zones[b.zi].n0-a.share*M.zones[a.zi].n0);
  for(const p of big.slice(0,3)){const z=M.zones[p.zi];out.push({id:'school-'+z.id,zi:p.zi,txt:'$250,000 for school repairs in '+z.name,amt:0.25,boost:0.05});out.push({id:'road-'+z.id,zi:p.zi,txt:'$400,000 for '+z.name+'’s streets and sidewalks',amt:0.4,boost:0.04});}
  const z0=M.zones[big[0].zi];out.push({id:'np-'+z0.id,zi:big[0].zi,txt:z0.id==='chelsea'?'$150,000 for Casa Unida’s food pantry':'$150,000 for the '+z0.name+' food pantry',amt:0.15,boost:0.05});
  out.push({id:'park-'+z0.id,zi:big[0].zi,txt:'$300,000 for a park and playground in '+z0.name,amt:0.3,boost:0.03});
  if(R.flags.cityAsk)out.unshift({id:'enroll-'+z0.id,zi:big[0].zi,txt:'$500,000 in enrollment-loss aid for '+z0.name+'’s schools (the '+(z0.id==='chelsea'?'city manager':'town')+' asked)',amt:0.5,boost:0.06});
  return out.slice(0,8);}
function repBudget(M,R,picks,voteYes){const yr=Math.floor((M.t-R.t0)/12);const opts=repAmendOptions(M,R);let got=0,log=[];
  for(const id of (picks||[]).slice(0,3)){const o=opts.find(x=>x.id===id);if(!o)continue;const p=clampv(0.2+R.trust*0.6+(R.committee==='wm'?0.2:0)+R.clout*0.03,0.05,0.95);const inn=rRnd(R)<p;
    R.amend.push({yr,id,txt:o.txt,amt:o.amt,zi:o.zi,boost:o.boost,in:inn});if(inn){got++;log.push('✓ '+o.txt);}else log.push('✗ '+o.txt+' (left out of the consolidated amendment)');}
  R.budVotes=(R.budVotes||0)+1;if(voteYes){R.trust=clampv(R.trust+0.03,0,1);R.loyal++;}else{R.budNo=(R.budNo||0)+1;R.trust=clampv(R.trust-0.15*(R.party&&typeof polLeadScale==='function'?polLeadScale(R):1),0,1);R.rebel++;for(const a of R.amend.filter(a=>a.yr===yr&&a.in)){if(rRnd(R)<0.5){a.in=false;log.push('Leadership pulled '+a.txt+' after your no vote.');}}}
  const vote=R.chamber==='House'?(voteYes?'157':'156')+' to '+(voteYes?'3':'4'):(voteYes?'39':'38')+' to '+(voteYes?'1':'2');
  repNote(R,M.t,'The '+R.chamber+' passed the budget '+vote+'; you voted '+(voteYes?'yes':'no')+'. '+log.join(' '),got?'good':'warn');rpaper(R,M.t,R.chamber+' passes budget '+vote,got+' of your amendments made it in');R.pending=null;}
// July: the governor's line-item vetoes hit some earmarks; leadership decides which overrides happen
// an earmark's effect on a town's services: its share of the town's budget (a $250,000 roof in a $270 million city is 0.1%)
function townBudgetM(M,z){const L=typeof MA_LEVY!=='undefined'?MA_LEVY[z.id]:null,F=typeof MA_FIN!=='undefined'?MA_FIN[z.id]:null;
  if(L)return L.levy*1.19+(F?F.ch70:0.08*L.levy);return Math.max(5,(z.hhReal||z.n0*450)*13000/1e6);}
function earmarkLand(M,R,zi,amt){const z=M.zones[zi];z.boost=(z.boost||0)+amt/townBudgetM(M,z);R.boostZ=R.boostZ||{};R.boostZ[zi]=(R.boostZ[zi]||0)+0.03;R.boost=(R.boost||0)+0.01;}
function repVetoes(M,R,t){const yr=Math.floor((t-R.t0)/12);const mine=R.amend.filter(a=>a.yr===yr&&a.in);const log=[];
  for(const a of mine){if(rRnd(R)<0.3){const over=rRnd(R)<0.3+R.trust*0.6;if(over)log.push('The governor vetoed '+a.txt+'; the '+R.chamber+' overrode it.');else{a.in=false;log.push('The governor vetoed '+a.txt+' and leadership didn’t schedule an override.');}}}
  for(const a of mine.filter(a=>a.in)){R.delivered+=a.amt;earmarkLand(M,R,a.zi,a.amt);}
  repNote(R,t,(log.length?log.join(' ')+' ':'')+(mine.filter(a=>a.in).length?'Money is on its way: '+mine.filter(a=>a.in).map(a=>a.txt.replace(/^\$[\d,]+ for /,'')).join('; ')+'.':''),log.length?'warn':'good');}
// big votes: bills leadership brings to the floor (and the ones it keeps off it)
function repPickVote(M,R){const ids=Object.keys(LEAD_POS[R.chamber]).filter(id=>!R.votes.some(v=>v.id===id));if(!ids.length)return null;const id=ids[Math.floor(rRnd(R)*ids.length)];
  if(LEAD_POS[R.chamber][id]<-0.6&&rRnd(R)<0.8){repNote(R,M.t,BILLS.find(b=>b.id===id).txt+': leadership kept it off the floor this session; no recorded vote. That is how most controversial bills die on Beacon Hill.','info');R.votes.push({id,skipped:true,t:M.t});return null;}return id;}
function districtView(M,R,id){const hh=repHH(M,R);let yes=0;const ren=hh.filter(h=>h.renter).length/Math.max(1,hh.length),car=hh.filter(h=>h.car).length/Math.max(1,hh.length),rich=hh.filter(h=>h.skill>1.5).length/Math.max(1,hh.length);
  const base={housing:0.45+0.3*ren-0.2*(1-ren),rentcap:0.3+0.5*ren,freebus:0.35+0.4*(1-car),training:0.7,childcare:0.65,nurses:0.75,taxcut:0.45+0.2*rich,cordon:0.2+0.4*(1-car),seawall:0.6,remote:0.5,counsel:0.35+0.4*ren,eitc:0.65,snap:0.4+0.3*ren,vouchers:0.3+0.45*ren}[id]||0.5;
  return clampv(base,0.05,0.95);}
function repVote(M,R,yes){const id=R.pending.id,b=BILLS.find(x=>x.id===id),lp=LEAD_POS[R.chamber][id]||0,dv=districtView(M,R,id);const withLead=(lp>0)===yes,withDist=(dv>0.5)===yes;
  R.trust=clampv(R.trust+(withLead?0.03:-0.08*Math.abs(lp)*(typeof polLeadScale==='function'&&R.party?polLeadScale(R):1)),0,1);if(typeof polRepVote==='function')polRepVote(M,R,id,yes);if(withLead)R.loyal++;else R.rebel++;R.alignBuzz+=(withDist?0.03:-0.05)*Math.abs(dv-0.5)*4;
  const pass=lp>0;// roll calls on the floor pass when leadership wants them to
  R.votes.push({id,yes,lp,dv,t:M.t,pass});if(pass&&M.gov2&&!M.gov2.policy[id]&&id!=='taxcut'){M.gov2.policy[id]=true;b.fx(M,M.gov2,M.lawP||(M.lawP={}));}
  repNote(R,M.t,b.txt+': '+(pass?'passed':'failed')+' on the floor. You voted '+(yes?'yes':'no')+' — '+(withLead?'with':'against')+' leadership, '+(withDist?'with':'against')+' most of your district ('+Math.round(dv*100)+'% in favor).',withLead&&withDist?'good':'warn');
  rpaper(R,M.t,(pass?'Legislature passes ':'Legislature rejects ')+b.txt.split(':')[0].toLowerCase(),'The '+R.dist+' voted '+(yes?'yes':'no'));R.pending=null;}
// your own bills: almost all die in committee
function repFile(M,R,id){if(R.bills.some(b=>b.id===id&&b.status==='committee'))return;R.bills.push({id,status:'committee',t:M.t,due:M.t+6+Math.floor(rRnd(R)*8),cos:0});repNote(R,M.t,'You filed '+BILLS.find(b=>b.id===id).txt.toLowerCase()+'. It goes to committee.','info');}
function repCosponsor(M,R,id){const b=R.bills.find(x=>x.id===id&&x.status==='committee');if(!b||R.trust<0.2)return;b.cos+=12;R.trust=clampv(R.trust-0.02,0,1);}
function repBillFate(M,R,b){const lp=LEAD_POS[R.chamber][b.id]||0;const p=clampv(0.05+lp*0.25+R.trust*0.15+b.cos*0.004+(R.committee&&COMMITTEES.find(c=>c.k===R.committee).clout>=2?0.08:0),0.01,0.6)*(R.party&&typeof polBill==='function'?polBill(R):1);
  const yes=rRnd(R)<p;b.status=yes?'law':'died';b.due=M.t;if(yes&&M.gov2&&!M.gov2.policy[b.id]){M.gov2.policy[b.id]=true;BILLS.find(x=>x.id===b.id).fx(M,M.gov2,M.lawP||(M.lawP={}));R.alignBuzz+=0.06;}
  repNote(R,M.t,(yes?'Your bill became law: ':'Your bill died in committee: ')+BILLS.find(x=>x.id===b.id).txt.toLowerCase()+(yes?'. A rare thing for a rank-and-file member.':'.'),yes?'good':'info');if(yes)rpaper(R,M.t,'A backbencher’s bill becomes law',BILLS.find(x=>x.id===b.id).txt);}
// elections
function repPrimary(M,R,t){if(R.fac&&typeof polRepPrimary==='function'){polRepPrimary(M,R,t);return;}const lp=R.lean,progGap=R.votes.filter(v=>!v.skipped&&v.dv>0.6&&!v.yes).length;const threat=clampv(0.55-R.approval+progGap*0.05+(R.rebel>3?-0.05:0)+(R.primaryAdj||0)-Math.min(0.1,(R.chest||0)*0.02),0,1);
  if(rRnd(R)>threat*1.6){repNote(R,t,'No one ran against you in the primary, as for most incumbents on Beacon Hill.','good');return;}
  const rival=PRIMARY_NAMES[Math.floor(rRnd(R)*PRIMARY_NAMES.length)];const v=clampv(R.approval+0.08+(rRnd(R)-0.5)*0.1,0,1);
  if(v<0.5){R.over={t,why:'You lost the primary to '+rival+', '+Math.round((1-v)*100)+'% to '+Math.round(v*100)+'%.'};repNote(R,t,R.over.why,'bad');rpaper(R,t,'Incumbent ousted in the '+R.dist,rival+' wins the primary');}
  else{R.primaryWon=(R.primaryWon||0)+1;repNote(R,t,'You beat '+rival+' in the primary, '+Math.round(v*100)+'% to '+Math.round((1-v)*100)+'%.','good');rpaper(R,t,'Incumbent survives a primary in the '+R.dist,'');}}
function repGeneral(M,R,t){if(R.fac&&typeof polRepGeneral==='function'){polRepGeneral(M,R,t);return;}if(R.lean>0.7){repNote(R,t,'You won the general election without a major-party opponent.','good');return;}const v=clampv(R.lean*0.7+R.approval*0.35+(rRnd(R)-0.5)*0.06,0,1);
  if(v<0.5){R.over={t,why:'You lost the general election, '+Math.round(v*100)+'% to '+Math.round((1-v)*100)+'%.'};repNote(R,t,R.over.why,'bad');}else repNote(R,t,'Re-elected with '+Math.round(v*100)+'% of the vote.','good');}
// when no one is at the screen, the cautious choice happens
function repAuto(M,R){const k=R.pending.kind;if(k==='speaker')repSpeaker(M,R,0);else if(k==='committee')repCommittee(M,R,'housing');else if(k==='budget')repBudget(M,R,repAmendOptions(M,R).slice(0,2).map(o=>o.id),true);else if(k==='vote')repVote(M,R,(LEAD_POS[R.chamber][R.pending.id]||0)>0);else if(k==='scene')repSceneChoose(M,R,0);else R.pending=null;}
function repReport(M,R){if(R.fac&&!R._raw&&typeof polRepReport==='function')return polRepReport(M,R);const n=R.loyal+R.rebel||1;const loy=R.loyal/n;const yrs=Math.round((M.t-R.t0)/12);
  const g=[{txt:'Your district approves of you',val:Math.round(R.approval*100)+'%',ok:R.approval>=0.55},{txt:'Still in office',val:R.over?'no':'yes',ok:!R.over},
    {txt:'Money brought home through the budget',val:fmtM(R.delivered),ok:R.delivered>=0.8},{txt:'Constituent cases solved',val:String(R.helped),ok:R.helped>=8},
    {txt:'Leadership trusts you',val:Math.round(R.trust*100)+'%',ok:R.trust>=0.55},{txt:'Votes with leadership',val:Math.round(loy*100)+'%',ok:true},
    {txt:'Your bills that became law',val:String(R.bills.filter(b=>b.status==='law').length)+' of '+R.bills.length,ok:R.bills.some(b=>b.status==='law')}];
  const tags=[];if(loy>=0.9&&R.trust>0.6)tags.push(['The loyal lieutenant','You voted with leadership and were rewarded: a good committee, amendments in the bundle. Your district got what leadership allowed.']);
  if(R.rebel>=3)tags.push(['The rebel','You bucked leadership and paid: thin committee seats, amendments pulled. Your district knows you fought.']);
  if(R.helped>=10)tags.push(['The fixer','Your office solved problems one family at a time. That is most of what voters remember.']);
  if(R.delivered>=1)tags.push(['The provider','You brought money home to your towns.']);
  if(!tags.length)tags.push(['The backbencher','You kept your head down. Most of the 200 members of the Legislature do.']);
  const ok=g.filter(x=>x.ok).length;return{g,stars:ok>=7?3:ok>=5?2:ok>=3?1:0,style:tags.slice(0,3),years:yrs,score:Math.round(ok*100+R.approval*200+R.trust*100)};}
if(typeof module!=='undefined'&&module.exports)Object.assign(module.exports,{repEpilogue,RSCENES,repSceneChoose,repStart,repMonth,repSpeaker,repCommittee,repBudget,repAmendOptions,repVote,repFile,repHelp,repReport,districtView,COMMITTEES});
