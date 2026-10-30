// ===== The Chelsea School Committee: you chair a nine-member committee; the city runs itself around you =====
// Real anchors (DESE, FY2026): 7,029 students; foundation budget $155.8 million; Chapter 70 aid $130.8 million; required local
// contribution $25.1 million. Nine members: eight district seats and one at-large. How the money splits across lines is
// approximate (a typical urban Massachusetts district), and the indicators are simulated, not Chelsea's published scores.
// Special education is set from Chelsea's own budgets: "Special Education & Pupil Personnel Services" was $17,763,295 in FY2023
// and $18,795,162 in FY2024; FY2026 (total $150,891,360) added $2.8 million for special-education tuition.
const SC_LINES=[
  {k:'teachers',name:'Classroom teachers',share:0.445,g:0.035,note:'class sizes, electives, coverage'},
  {k:'sped',name:'Special education',share:0.145,g:0.07,note:'services, aides, out-of-district placements'},
  {k:'ell',name:'English learners',share:0.08,g:0.04,note:'ESL teachers, newcomer classes, interpreters'},
  {k:'support',name:'Counselors, nurses and social workers',share:0.09,g:0.035,note:'attendance, health, crisis response'},
  {k:'build',name:'Buildings and maintenance',share:0.08,g:0.04,note:'heat, roofs, repairs, custodians'},
  {k:'bus',name:'Transportation',share:0.05,g:0.06,note:'bus contracts, special-education vans, passes'},
  {k:'admin',name:'Central office',share:0.05,g:0.03,note:'finance, HR, data, the superintendent’s team'},
  {k:'mat',name:'Books, technology and materials',share:0.06,g:0.03,note:'curriculum, laptops, supplies'}];
const scRnd=SC=>{let a=SC.seed=(SC.seed+0x6D2B79F5)|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
function scNote(SC,t,txt,kind){SC.inbox.unshift({t,txt,kind:kind||'info'});if(SC.inbox.length>40)SC.inbox.length=40;}
function scPaper(SC,t,head,sub){if(SC.paper.some(p=>p.t===t))return;SC.paper.unshift({t,head,sub:sub||''});if(SC.paper.length>24)SC.paper.length=24;}
const scTot=SC=>SC_LINES.reduce((s,l)=>s+SC.lines[l.k],0);
const scMon=(M,SC)=>M.t-SC.t0;
function scFl(M,SC,k,v){SC.flags[k]=v;(SC.ft=SC.ft||{})[k]=M.t;}
const scSince=(M,SC,k)=>SC.ft&&SC.ft[k]!==undefined?M.t-SC.ft[k]:-1;

function committeeStart(M){const H=M.hall;if(!H)return null;H.ai=true;const fin=(typeof MA_FIN!=='undefined'&&MA_FIN.chelsea)||{enr:7029,ch70:130.8,req:25.1,found:155.8};
  const budget=H.spend.schools;const SC={t0:M.t,seed:(M.seed^0x5c00)>>>0,budget,lines:{},need:{},q:{},q0:{},enr:fin.enr,ch70:fin.ch70,req:fin.req,found:fin.found,
    ach:19,absent:31,enrIn:6100,turnover:17,onTime:86,approval:0.55,buzz:0,honey:8,flags:{},ft:{},seen:[],inbox:[],paper:[],pending:{kind:'intro',t:M.t},term:24,terms:1,asks:0,budgets:0,passed:0,midCuts:0,ideo:null,newcomers:0};
  for(const l of SC_LINES){SC.lines[l.k]=budget*l.share;SC.need[l.k]=SC.lines[l.k];SC.q[l.k]=48+Math.round((((M.seed+l.k.length*97)>>>0)%9));SC.q0[l.k]=SC.q[l.k];}
  SC.ach0=SC.ach;SC.absent0=SC.absent;SC.turnover0=SC.turnover;SC.onTime0=SC.onTime;SC.budget0=budget;
  // the other eight members hold the district seats; you hold the at-large seat and the chair
  const R=()=>scRnd(SC);SC.board=[];for(let i=0;i<8;i++){const name=FIRST[Math.floor(R()*FIRST.length)]+' '+LAST[Math.floor(R()*LAST.length)];
    const owners=typeof distOwners==='function'?distOwners(M,H,i):0.25;SC.board.push({i,name,seat:'District '+(i+1),owners,trust:0.5+(R()-0.5)*0.2,fac:null,pref:['teachers','fiscal','ell','sped','teachers','fiscal','support','teachers'][i]});}
  const rank=SC.board.slice().sort((a,b)=>b.owners-a.owners),fr=['rep','ind','biz','dem','dem','dem','dem','dsa'];rank.forEach((b,r)=>b.fac=fr[r]);
  polInit(SC,null,null);SC.pc=40;SC.approval0=SC.approval;M.school=SC;
  scNote(SC,M.t,'The committee elected you chair. Nine members: eight from the districts, you from the city at large. The superintendent reports to you; the money comes from the city and the state.','good');
  scPaper(SC,M.t,'School Committee elects a new chair','Budget season starts in the spring');return SC;}

// ---- what the money does ----
function scIndicators(SC){const d=k=>(SC.q[k]-SC.q0[k])/20;// change is measured against where the district started
  SC.ach=clampv(SC.ach+0.06*(d('teachers')+0.6*d('ell')+0.5*d('support')+0.35*d('mat'))+0.01-0.004*SC.newcomers,5,85);
  SC.absent=clampv(SC.absent+0.07*(-d('support')-0.5*d('bus')-0.35*d('build'))+(SC.flags.outreach==='staff'?-0.05:0),5,60);
  SC.turnover=clampv(17-(SC.q.teachers-50)*0.18-(SC.q.admin-50)*0.05+(SC.flags.strike?3:0),5,35);
  SC.onTime=clampv(64+SC.q.bus*0.45,40,99);}
function scSignals(M,SC){const r=k=>SC.lines[k]/SC.need[k]-1,g=Math.pow(scTot(SC)/SC.budget0,12/Math.max(12,scMon(M,SC)))-1;
  return{teach:clampv(r('teachers')*8,-1,1),sped:clampv(r('sped')*8,-1,1),ell:clampv(r('ell')*8,-1,1),ach:clampv((SC.ach-SC.ach0)/4,-1,1),att:clampv((SC.absent0-SC.absent)/4,-1,1),bus:clampv((SC.onTime-85)/8,-1,1),
    ask:clampv(SC.asks/2,0,1.5),grow:clampv((g-0.035)/0.02,-1,1.5),admin:clampv(-r('admin')*8,-1,1),charter:SC.flags.charter==='partner'?1:SC.flags.charter==='oppose'?-1:0,union:SC.flags.contract==='settle'?1:SC.flags.contract==='hold'?-0.6:0,
    newc:SC.flags.newcomer==='academy'?1:SC.flags.newcomer==='wait'?-0.6:0,career:SC.flags.career?1:0,appr:clampv((SC.approval-0.5)*3,-1,1)};}
const SC_W={dem:{teach:0.3,union:0.2,sped:0.1,ach:0.1,appr:0.15,charter:-0.15},rep:{ask:-0.3,grow:-0.25,ach:0.2,admin:0.15,charter:0.1},ind:{ach:0.3,att:0.2,bus:0.2,appr:0.2,grow:-0.1},
  lib:{admin:0.3,ask:-0.3,grow:-0.2,charter:0.35},dsa:{ell:0.3,sped:0.2,newc:0.3,union:0.1,charter:-0.2},biz:{ach:0.3,career:0.25,ask:-0.15,att:0.1}};
function scApproval(M,SC){const dq=k=>(SC.q[k]-SC.q0[k])/30;let s=0.45*dq('teachers')+0.25*dq('bus')+0.2*dq('build')+0.15*dq('ell')+0.15*dq('sped')+0.15*dq('support')+(SC.ach-SC.ach0)/12+(SC.absent0-SC.absent)/14-SC.asks*0.05+(SC.flags.strike?-0.15:0);
  SC.approval=clampv(0.5+0.8*Math.tanh(s/0.8)*0.5+(SC.honey>0?0.05:0)+SC.buzz,0.05,0.95);}
function scFactions(M,SC){if(!SC.fac)return;const S=scSignals(M,SC),tg={};const met=SC.ideo?scGoals(M,SC).filter(([,f])=>f()).length:0;
  for(const F of FACTIONS){let v=50;const w=SC_W[F.k];for(const k in w)v+=100*w[k]*(S[k]||0)*0.5;if(SC.ideo===F.k)v+=6+(scMon(M,SC)>=6?-16+5*met:0);tg[F.k]=v;}
  polTick(SC,tg);const trust=SC.board.reduce((s,b)=>s+b.trust,0)/SC.board.length;polPC(SC,0.8+(SC.approval-0.5)*5+(trust-0.5)*4);
  if(SC.ideo){const own=SC.fac[SC.ideo];if(own.sup<40)polPC(SC,-(40-own.sup)*0.15-(own.rad>=40?1.5:0));}}

// ---- the budget: the city's offer, your lines, the committee's vote ----
function scOffer(M,SC){const H=M.hall,fiscal=H?clampv((H.reserves/Math.max(1,H.spend.fixed*4)-0.05)*2,-0.01,0.01):0;return SC.budget*(1+0.03+fiscal+(SC.newcomers>0?0.004*SC.newcomers:0));}
function scAsk(M,SC){if(SC.askedThisYear)return null;SC.askedThisYear=true;SC.asks++;const H=M.hall;const p=clampv(0.35+(SC.approval-0.5)+(H?(H.reserves/Math.max(1,H.spend.fixed*4)-0.06)*3:0)-SC.asks*0.08,0.05,0.85);
  const ok=scRnd(SC)<p;if(ok){const add=SC.budget*0.015;SC.offer+=add;if(H){H.reserves=Math.max(0,H.reserves-add*0.5);}scNote(SC,M.t,'The city manager found '+fmtM(add)+' more for the schools.','good');}else scNote(SC,M.t,'The city manager said no: “The city is squeezed too.”','warn');return ok;}
function scProject(SC,p){const lines={};let tot=0;for(const l of SC_LINES){lines[l.k]=SC.lines[l.k]*(1+(p.d[l.k]||0)/100);tot+=lines[l.k];}return{lines,tot,gap:tot-SC.offer};}
function scBase(SC){const d={};for(const l of SC_LINES)d[l.k]=+(l.g*100).toFixed(1);return{d};}
function scWhip(M,SC,p){const pr=scProject(SC,p);let yes=1;for(const b of SC.board){const r=k=>pr.lines[k]/(SC.need[k]*(1+SC_LINES.find(l=>l.k===k).g))-1;
  let s=b.trust-0.5+(SC.fac?(SC.fac[b.fac].sup-50)/250:0)+(b.pref==='fiscal'?-SC.asks*0.05+(pr.gap<=0?0.05:-0.1):r(b.pref)*2);if(s>-0.02)yes++;}return{yes,n:9};}
function scSubmit(M,SC,p){const pr=scProject(SC,p);if(pr.gap>0.001)return{ok:false,msg:'The budget is '+fmtM(pr.gap)+' over what the city is giving you. Trim lines, or ask the city for more.'};
  const w=scWhip(M,SC,p);if(w.yes<5)return{ok:false,msg:'Only '+w.yes+' of 9 would vote yes. Change the lines, spend political capital, or build support first.'};
  for(const l of SC_LINES){SC.lines[l.k]=pr.lines[l.k];SC.need[l.k]*=1+l.g+(l.k==='ell'?0.01*SC.newcomers:0);}SC.budget=pr.tot;SC.budgets++;SC.passed++;SC.askedThisYear=false;
  for(const b of SC.board){const r=pr.lines[b.pref==='fiscal'?'admin':b.pref]/SC.need[b.pref==='fiscal'?'admin':b.pref];b.trust=clampv(b.trust+(r>=1?0.03:-0.03),0,1);}
  if(M.hall){M.hall.spend.schools=SC.budget;M.hall.need.schools=SC.budget;}
  scNote(SC,M.t,'The committee adopted a '+fmtM(SC.budget)+' budget, '+w.yes+' to '+(9-w.yes)+'.','good');scPaper(SC,M.t,'School Committee adopts '+fmtM(SC.budget)+' budget',w.yes+' to '+(9-w.yes));SC.pending=null;return{ok:true};}
function scPcVotes(M,SC,p,n){const cost=n*8;if(SC.pc<cost)return false;SC.pc-=cost;let k=0;for(const b of SC.board.slice().sort((a,b)=>a.trust-b.trust)){if(k>=n)break;b.trust=clampv(b.trust+0.25,0,1);k++;}return true;}

// ---- every month ----
function schoolMonth(M,P,t){const SC=M.school,H=M.hall;if(!SC)return;if(typeof scNeighborsMonth==='function'&&!SC.over)scNeighborsMonth(M,SC,t);if(typeof ledgerMonth==='function'&&!SC.over)ledgerMonth(M,SC,'school',t);
  // the city runs itself: its decisions are made for it
  if(H&&H.pending){const k=H.pending.kind;try{if(k==='budget'){const pa=hallAuto(M,H);hallSubmit(M,H,pa,true);}else if(k==='scene')sceneChoose(M,H,0);else if(k==='event')eventChoose(M,H,0);else if(k==='term')termContinue(H);else H.pending=null;}catch(e){H.pending=null;}}
  if(H){H.spend.schools=SC.budget;H.q.schools=clampv(SC_LINES.reduce((s,l)=>s+SC.q[l.k]*l.share,0),0,100);}
  if(SC.over)return;if(SC.honey>0)SC.honey--;SC.buzz*=0.93;
  for(const l of SC_LINES){const r=SC.lines[l.k]/SC.need[l.k];SC.q[l.k]=clampv(SC.q[l.k]+(r-1)*2.5-0.02,5,95);}
  // costs grow through the year whether or not the budget does
  if((t-1)%12===6)for(const l of SC_LINES)SC.need[l.k]*=1+l.g*0.15;
  // January: if the year's costs have outrun the budget, the superintendent freezes spending midyear
  if((t-1)%12===0&&scMon(M,SC)>=6){const nd=SC_LINES.reduce((s,l)=>s+SC.need[l.k],0);if(scTot(SC)<0.965*nd){SC.midCuts++;SC.q.mat-=4;SC.q.support-=3;SC.buzz-=0.03;scNote(SC,t,'Costs outran the budget: the superintendent froze hiring and supplies midyear.','bad');scPaper(SC,t,'Chelsea schools freeze spending midyear','Costs outran the budget');}}
  scIndicators(SC);scApproval(M,SC);scFactions(M,SC);
  if(SC.q.sped<40&&!SC.flags.spedFlag){SC.flags.spedFlag=1;scNote(SC,t,'The state’s special-education review found the district out of compliance. Expect a corrective plan and costlier out-of-district placements.','bad');SC.need.sped*=1.04;}
  const m=scMon(M,SC);
  if(SC.pending&&SC.pending.kind==='intro'&&t-SC.pending.t>=1)SC.pending=null;
  if(!SC.pending){
    if((t-1)%12===3&&!SC.flags['bud'+Math.floor(m/12)]){SC.flags['bud'+Math.floor(m/12)]=1;SC.offer=scOffer(M,SC);SC.pending={kind:'budget',t};scNote(SC,t,'Budget season. The city is offering '+fmtM(SC.offer)+' for next year, '+(((SC.offer/SC.budget)-1)*100).toFixed(1)+'% more than this year.','info');}
    else if(typeof ldSchedule==='function'&&ldSchedule(M,SC,'school',t)){}
    else{const left=SC_SCENES.filter(x=>!SC.seen.includes(x.id)&&x.id!=='sc-t2'&&!x.ld).length,monthsLeft=(SC.term||24)-m;// when more stories are waiting than a two-month pace allows, they come monthly
      const paced=t-(SC.lastSceneT||-9)>=(left*2>monthsLeft?1:2);const ok=SC_SCENES.filter(s=>!SC.seen.includes(s.id)&&(s.at!==undefined?m>=s.at&&m<=s.at+6:(paced||s.pri)&&s.when&&s.when(M,SC)));const sc=ok.filter(s=>s.at!==undefined).sort((a,b)=>a.at-b.at)[0]||ok.find(s=>s.pri)||ok[0];
      if(sc){SC.pending={kind:'scene',id:sc.id,t};SC.seen.push(sc.id);SC.lastSceneT=t;}}}
  else if(SC.pending.kind==='budget'&&t-SC.pending.t>=3){const p=scBase(SC);let pr=scProject(SC,p);let n=0;while(pr.gap>0.001&&n<200){for(const l of SC_LINES)p.d[l.k]-=0.1;pr=scProject(SC,p);n++;}const w=scWhip(M,SC,p);if(w.yes<5)scPcVotes(M,SC,p,5-w.yes);const r=scSubmit(M,SC,p);if(!r.ok){SC.pending=null;}scNote(SC,t,'You didn’t file a budget, so the superintendent’s level-funded budget went to a vote.','warn');}
  else if(SC.pending.kind==='scene'&&t-SC.pending.t>=2)schoolScene(M,SC,0);
  // elections: two-year terms, in November of the second year
  if(m===SC.term-2&&!SC.over)scElection(M,SC,t);
  if(m>=SC.term&&!SC.over&&!SC.pending&&!SC.reported){SC.report=scReport(M,SC);SC.reported=true;SC.pending={kind:'term',t};}
  if(!SC.paper.some(p=>p.t===t)&&(t-1)%3===0)scPaper(SC,t,'Schools: '+Math.round(SC.ach)+'% of students meeting expectations, '+Math.round(SC.absent)+'% chronically absent',Math.round(SC.approval*100)+'% approve of the School Committee');}
function scElection(M,SC,t){const core=SC.ideo?SC.fac[SC.ideo].sup:55;const v=clampv(0.17+SC.approval*0.6+(SC.fac.ind.sup-50)/400+(core-50)/500+(scRnd(SC)-0.5)*0.06,0,1);SC.vote=v;
  if(v<0.5){SC.over={t,why:'You lost your at-large seat with '+Math.round(v*100)+'% of the vote.'};scNote(SC,t,SC.over.why,'bad');scPaper(SC,t,'School Committee chair loses at-large seat','');}
  else{scNote(SC,t,'Re-elected at large with '+Math.round(v*100)+'% of the vote.','good');scPaper(SC,t,'Voters return the School Committee chair',Math.round(v*100)+'%');}
  // district seats turn over too
  for(const b of SC.board)if(scRnd(SC)<clampv(0.15-(b.trust-0.5)*0.4,0.05,0.4)){const o=b.name;b.name=FIRST[Math.floor(scRnd(SC)*FIRST.length)]+' '+LAST[Math.floor(scRnd(SC)*LAST.length)];b.trust=0.45+scRnd(SC)*0.1;if(typeof facWinner==='function')b.fac=facWinner(M,{fac:SC.fac,seed:SC.seed},b,[]);scNote(SC,t,b.seat+': '+o+' lost to '+b.name+'.','info');}}
function schoolScene(M,SC,i){const P=SC.pending;if(!P||P.kind!=='scene')return;const s=SC_SCENES.find(x=>x.id===P.id),c=s&&s.ch[i];if(!c)return;c.fx(M,SC);const w=typeof s.who==='function'?s.who(M,SC):s.who;scNote(SC,M.t,recapLine(w,c.l),'info');SC.pending=null;}
function schoolContinue(SC){SC.term+=24;SC.terms++;SC.pending=null;SC.reported=false;SC.report=null;}

// ---- your philosophy, on the School Committee ----
const SC_IDEOS={
  dem:{who:'a Democrat',blurb:'Teachers, class sizes and a fair contract; public schools first.',goals:SC=>[['The teachers’ contract settled without a strike',()=>SC.flags.contract==='settle'||SC.flags.contract==='trade'],['Class sizes held: teachers funded at their full cost',()=>SC.lines.teachers>=SC.need.teachers*0.99],['Students meeting expectations up at least 1 point',()=>SC.ach>=SC.ach0+1],['Approval of at least 50%',()=>SC.approval>=0.5]],weak:['No midyear cuts to balance the books',SC=>!SC.midCuts]},
  rep:{who:'a Republican',blurb:'Results for the money: test scores, safety, and no new asks of taxpayers.',goals:SC=>[['Never asked the city for more than it offered',()=>SC.asks===0],['Central office trimmed below its full cost',()=>SC.lines.admin<=SC.need.admin*0.95],['Students meeting expectations up at least 1 point',()=>SC.ach>=SC.ach0+1],['Every budget passed on time',()=>SC.passed>=SC.budgets&&SC.budgets>0]],weak:['Class sizes held: teachers at 97% of full cost or better',SC=>SC.lines.teachers>=SC.need.teachers*0.97]},
  ind:{who:'an unenrolled independent',blurb:'Competence: attendance, buses that come, honest numbers.',goals:SC=>[['Chronic absence down at least 1 point',()=>SC.absent<=SC.absent0-1],['Buses on time 90% or better',()=>SC.onTime>=90],['Students meeting expectations up at least 1 point',()=>SC.ach>=SC.ach0+1],['Approval of at least 50%',()=>SC.approval>=0.5]],weak:['No faction mobilized against you',SC=>FACTIONS.every(F=>SC.fac[F.k].rad<65)]},
  lib:{who:'a Libertarian',blurb:'Smaller central office, more choice for families, no new money.',goals:SC=>[['Central office at least 10% below its full cost',()=>SC.lines.admin<=SC.need.admin*0.9],['Worked with charter schools, not against them',()=>SC.flags.charter==='partner'],['Never asked the city for more',()=>SC.asks===0],['Students meeting expectations not down',()=>SC.ach>=SC.ach0]],weak:['Special education stays in compliance',SC=>!SC.flags.spedFlag]},
  dsa:{who:'a democratic socialist',blurb:'Every newcomer welcomed, special education fully funded, the union as a partner.',goals:SC=>[['English learners funded at their full cost',()=>SC.lines.ell>=SC.need.ell],['Special education funded at its full cost',()=>SC.lines.sped>=SC.need.sped],['A newcomer academy for students arriving midyear',()=>SC.flags.newcomer==='academy'],['The union treated as a partner: contract settled',()=>SC.flags.contract==='settle'||SC.flags.contract==='trade']],weak:['The money held: no midyear cuts',SC=>!SC.midCuts]},
  biz:{who:'a business-minded moderate',blurb:'Graduates ready for work: career pathways, test scores, partnerships.',goals:SC=>[['A career and technical pathway launched',()=>!!SC.flags.career],['Students meeting expectations up at least 1.5 points',()=>SC.ach>=SC.ach0+1.5],['Chronic absence down',()=>SC.absent<SC.absent0],['Spending grew no faster than the city offered',()=>SC.asks<=1]],weak:['Teacher turnover no worse than when you started',SC=>SC.turnover<=SC.turnover0]}};
const scGoals=(M,SC)=>SC.ideo&&SC_IDEOS[SC.ideo]?SC_IDEOS[SC.ideo].goals(SC):[];
function scPick(M,SC,k){SC.ideo=SC_IDEOS[k]?k:null;polInit(SC,SC.ideo,SC.ideo);SC.pc=40;scNote(SC,M.t,SC.ideo?'You took the chair as '+SC_IDEOS[k].who+'.':'You took the chair with no fixed platform.','good');}
function scReport(M,SC){const g=[];
  if(SC.ideo){const I=SC_IDEOS[SC.ideo],F=FACTIONS.find(f=>f.k===SC.ideo),own=SC.fac[SC.ideo];
    g.push({sec:'Keep your seat',txt:'Re-elected at large',val:SC.vote!==undefined?Math.round(SC.vote*100)+'%':'—',ok:!SC.over});
    for(const[txt,f]of I.goals(SC))g.push({sec:'Your platform',txt,val:'',ok:!!f()});
    g.push({sec:'Your base',txt:F.name+' still with you (support 50+, not organizing against you)',val:String(Math.round(own.sup)),ok:own.sup>=50&&own.rad<40});
    g.push({sec:'Your weak spot',txt:I.weak[0],val:'',ok:!!I.weak[1](SC)});
    const pm=g.filter(x=>x.sec==='Your platform'&&x.ok).length,alive=!SC.over,base=g.find(x=>x.sec==='Your base').ok,weak=g.find(x=>x.sec==='Your weak spot').ok;
    return{g,stars:!alive?0:pm===4&&base&&weak?3:pm>=3&&base?2:1,ideo:true,score:Math.round(g.filter(x=>x.ok).length*100+SC.approval*200),years:Math.round(scMon(M,SC)/12)};}
  g.push({txt:'Families and taxpayers approve',val:Math.round(SC.approval*100)+'%',ok:SC.approval>=0.5},{txt:'Re-elected',val:SC.vote!==undefined?Math.round(SC.vote*100)+'%':'—',ok:!SC.over},
    {txt:'Students meeting expectations up',val:SC.ach.toFixed(1)+'% vs '+SC.ach0.toFixed(1)+'%',ok:SC.ach>=SC.ach0+1},{txt:'Chronic absence down',val:Math.round(SC.absent)+'% vs '+Math.round(SC.absent0)+'%',ok:SC.absent<SC.absent0},
    {txt:'Teacher turnover no worse',val:Math.round(SC.turnover)+'%',ok:SC.turnover<=SC.turnover0},{txt:'Buses on time',val:Math.round(SC.onTime)+'%',ok:SC.onTime>=88},{txt:'Special education in compliance',val:SC.flags.spedFlag?'flagged':'yes',ok:!SC.flags.spedFlag});
  const n=g.filter(x=>x.ok).length;return{g,stars:n>=7?3:n>=5?2:n>=3?1:0,score:Math.round(n*100+SC.approval*200),years:Math.round(scMon(M,SC)/12)};}
function scEpilogue(M,SC){const f=SC.flags,L=[];
  if(f.supt==='inside')L.push('You promoted a superintendent from inside.');if(f.supt==='national')L.push('You ran a national superintendent search.');if(f.contract==='settle')L.push('You settled the teachers’ contract.');if(f.strike)L.push('Teachers struck on your watch'+(f.strike==='settled'?', until you settled':'')+'.');
  if(f.newcomer==='academy')L.push('You opened a newcomer academy.');if(f.charter==='oppose')L.push('You fought charter expansion.');if(f.charter==='partner')L.push('You partnered with a charter school.');if(f.career)L.push('You launched a career pathway with local employers.');
  if(f.phones==='pouches')L.push('Phones went into locked pouches every morning.');if(f.grad==='rigorous')L.push('You set a demanding local graduation standard after MCAS stopped being required.');if(f.sro==='counselors')L.push('You replaced school resource officers with counselors.');
  if(f.interp==='paid')L.push('Every meeting had paid interpreters, and more parents stayed to the end.');if(f.aides==='pay')L.push('You raised aide pay so special-education plans were staffed.');if(f.student==='council')L.push('Students got a council that met with the chair every month.');if(f.food==='kitchen')L.push('The middle school started cooking lunch from scratch.');
  return L;}

// ---- what happens on the committee ----
const scSup=(M,SC)=>SC.flags.supt?(SC.flags.supt==='interim'?'The interim superintendent':'The superintendent'):(M.hall&&typeof who==='function'?who(M.hall,'sup'):'The superintendent');
const SC_SCENES=[
  {id:'sc-welcome',at:0,who:(M,SC)=>scSup(M,SC),txt:(M,SC)=>'“Congratulations, Chair. Here’s the short version. We teach about '+(Math.round((SC.enrIn||6100)/100)*100).toLocaleString('en-US')+' students. Most of our money, about '+fmtM(SC.ch70)+', comes from the state’s Chapter 70 formula. Special education costs grow faster than anything else, and the state keeps placing families from its shelter system here. I’ll brief you every month. What do you want to hear about first?”',
    ch:[{l:'Student results: show me the data every month',n:'Independents and business notice',fx:(M,SC)=>{scFl(M,SC,'focus','data');polBump(SC,'ind',4);polBump(SC,'biz',3);}},
      {l:'The teachers: what they need in the classroom',n:'The union notices',fx:(M,SC)=>{scFl(M,SC,'focus','teachers');polBump(SC,'dem',5);}},
      {l:'The budget: where every dollar goes',n:'Fiscal hawks notice',fx:(M,SC)=>{scFl(M,SC,'focus','money');polBump(SC,'rep',4);polBump(SC,'lib',3);}}]},
  {id:'sc-interp',when:(M,SC)=>scMon(M,SC)>=1,who:()=>'A mother at public comment, through a volunteer interpreter',txt:()=>'“The interpreter didn’t come again tonight. Half the parents who came left in the first twenty minutes because they couldn’t follow. If you want us at these meetings, talk to us in our language.”',
    ch:[{l:'Paid interpreters at every meeting, in Spanish and Arabic',n:'A small cost; families notice',fx:(M,SC)=>{scFl(M,SC,'interp','paid');SC.lines.admin+=0.05;SC.buzz+=0.02;polBump(SC,'dem',3);polBump(SC,'dsa',4);}},
      {l:'Translated agendas and recorded meetings, posted the next day',n:'Cheaper; slower',fx:(M,SC)=>{scFl(M,SC,'interp','recorded');SC.lines.admin+=0.02;polBump(SC,'ind',2);}},
      {l:'“We’ll do what the budget allows.”',n:'Nothing changes; she won’t be back',fx:(M,SC)=>{scFl(M,SC,'interp','no');SC.buzz-=0.02;polBump(SC,'dsa',-3);}}]},
  {id:'sc-phones',when:(M,SC)=>scMon(M,SC)>=3,who:()=>'A high school principal',txt:()=>'“Phones are the fight in every hallway. Some districts lock them in pouches all day; the pouches cost about forty thousand dollars. Parents are split: half want a ban, half want to reach their kids.”',
    ch:[{l:'Locked pouches, all day',n:'A real cost; teachers cheer',fx:(M,SC)=>{scFl(M,SC,'phones','pouches');SC.lines.mat-=0.04;SC.q.teachers+=1;SC.ach+=0.4;polBump(SC,'dem',3);polBump(SC,'rep',3);}},
      {l:'Away during class, out at lunch',n:'A middle road',fx:(M,SC)=>{scFl(M,SC,'phones','class');SC.ach+=0.2;polBump(SC,'ind',3);}},
      {l:'Leave it to each school',n:'No fight; no change',fx:(M,SC)=>{scFl(M,SC,'phones','local');polBump(SC,'lib',3);}}]},
  {id:'sc-supt',when:(M,SC)=>scMon(M,SC)>=4,who:(M,SC)=>scSup(M,SC),txt:()=>'“Before you read it in the Ledger: I’ve accepted a job in another district, starting in June. I’m sorry to leave in the middle of the plan. You can run a search, name an interim, or promote my deputy, who knows every building.”',
    ch:[{l:'Promote the deputy from inside',n:'Continuity; less fresh thinking',fx:(M,SC)=>{scFl(M,SC,'supt','inside');SC.q.admin+=2;polBump(SC,'dem',3);}},
      {l:'Run a national search',n:'Costs money and months; a new direction',fx:(M,SC)=>{scFl(M,SC,'supt','national');SC.lines.admin+=0.12;SC.pc=Math.max(0,SC.pc-6);polBump(SC,'ind',4);polBump(SC,'biz',4);}},
      {l:'Name an interim and take a year to decide',n:'Safe; drift for a year',fx:(M,SC)=>{scFl(M,SC,'supt','interim');SC.q.admin-=2;}}]},
  {id:'sc-supt2',when:(M,SC)=>!!SC.flags.supt&&scSince(M,SC,'supt')>=6,who:(M,SC)=>SC.flags.supt==='national'?'The new superintendent':SC.flags.supt==='inside'?'The new superintendent, your old deputy':'The interim superintendent',txt:(M,SC)=>SC.flags.supt==='national'?'“I want to reorganize the central office and put an instructional coach in every school: a veteran teacher whose whole job is helping other teachers get better. It costs about what three central office jobs cost. Some people here have been in those jobs for twenty years.”':SC.flags.supt==='inside'?'“I know where the bodies are buried. Give me room to move two principals who aren’t working out, and I’ll fix the middle school.”':'“I’m holding things steady. But staff are asking whether anyone’s in charge, and two principals are interviewing elsewhere.”',
    ch:[{l:'“Do what you need to. I’ll back you.”',n:'Results later; some staff leave',fx:(M,SC)=>{scFl(M,SC,'supt2','back');SC.q.teachers+=2;SC.q.admin-=2;SC.turnover+=1;polBump(SC,'ind',3);}},
      {l:'“Go slower. Protect the people who are here.”',n:'Stability; less change',fx:(M,SC)=>{scFl(M,SC,'supt2','slow');polBump(SC,'dem',4);}}]},
  {id:'sc-newc',when:(M,SC)=>scMon(M,SC)>=5,who:()=>'The director of English learner services',txt:()=>'“Two hundred students enrolled since September, most of them placed here with families in the state’s shelter system. Some had years of interrupted schooling. We can open a newcomer academy, spread them across classrooms, or wait for state money.”',
    ch:[{l:'Open a newcomer academy',n:'Costs money now; students get a real start',fx:(M,SC)=>{scFl(M,SC,'newcomer','academy');SC.newcomers+=1;SC.lines.ell+=0.6;SC.q.ell+=4;polBump(SC,'dsa',10);polBump(SC,'dem',4);polBump(SC,'rep',-4);}},
      {l:'Spread them across classrooms with extra aides',n:'Cheaper; harder on every teacher',fx:(M,SC)=>{scFl(M,SC,'newcomer','spread');SC.newcomers+=1;SC.lines.ell+=0.25;SC.q.teachers-=2;polBump(SC,'ind',2);}},
      {l:'Wait for the state to pay first',n:'Money safe; students wait',fx:(M,SC)=>{scFl(M,SC,'newcomer','wait');SC.newcomers+=2;SC.q.ell-=4;polBump(SC,'rep',4);polBump(SC,'dsa',-8);polRad(SC,'dsa',6);}}]},
  {id:'sc-bus',when:(M,SC)=>scMon(M,SC)>=6&&(SC.q.bus<52||scMon(M,SC)>=9),who:()=>'The transportation director',txt:()=>'“Our bus contractor can’t hire drivers. They canceled eleven routes this week and they want 18% more to keep the contract. Special-education vans are the worst: kids waiting an hour.”',
    ch:[{l:'Pay the 18%',n:'Buses come; the money comes from somewhere',fx:(M,SC)=>{scFl(M,SC,'bus','pay');SC.lines.bus*=1.18;SC.q.bus+=8;SC.lines.mat-=0.2;}},
      {l:'Buy our own buses and hire drivers',n:'Costs up front; control later',fx:(M,SC)=>{scFl(M,SC,'bus','own');SC.lines.bus*=1.08;SC.q.bus+=4;SC.pc=Math.max(0,SC.pc-8);polBump(SC,'dem',4);polBump(SC,'lib',-4);}},
      {l:'Give high schoolers MBTA passes and keep buses for the young and for special education',n:'Cheaper; some families object',fx:(M,SC)=>{scFl(M,SC,'bus','passes');SC.lines.bus*=1.04;SC.q.bus+=3;polBump(SC,'ind',3);}}]},
  {id:'sc-iep',where:'Public comment',when:(M,SC)=>scMon(M,SC)>=11,who:()=>'A father whose son has a special-education plan',txt:(M,SC)=>'“His plan says a one-on-one aide. He’s had three aides this school year, and none for the last five weeks. He sits in the office most afternoons. The law says the district provides it. '+(SC.q.sped<50?'Other parents tell me it’s the same in every building. ':'')+'Do I need a lawyer?”',
    ch:[{l:'Raise aide pay so the jobs get filled',n:'Costs every year; aides stay',fx:(M,SC)=>{scFl(M,SC,'aides','pay');SC.lines.sped+=0.3;SC.need.sped*=1.005;SC.q.sped+=3;polBump(SC,'dem',4);polBump(SC,'dsa',3);}},
      {l:'Contract with an agency to fill the gaps',n:'Costs more per hour; faster',fx:(M,SC)=>{scFl(M,SC,'aides','agency');SC.lines.sped+=0.4;SC.q.sped+=2;polBump(SC,'ind',2);}},
      {l:'“I’ll ask the special-education director to look into it.”',n:'Cheap; his lawyer may call',fx:(M,SC)=>{scFl(M,SC,'aides','ask');SC.q.sped-=1;SC.buzz-=0.02;}}]},
  {id:'sc-grad',when:(M,SC)=>scMon(M,SC)>=7,who:()=>'The high school principal',txt:()=>'“Since voters ended the MCAS graduation requirement in 2024, each district sets its own standard. Some districts kept a high bar; some barely changed anything. Our seniors and their parents want to know where we stand.”',
    ch:[{l:'A demanding local standard: a portfolio and passing core courses',n:'Rigor; more students at risk of not graduating',fx:(M,SC)=>{scFl(M,SC,'grad','rigorous');SC.ach+=0.6;polBump(SC,'biz',5);polBump(SC,'rep',4);polBump(SC,'dsa',-3);}},
      {l:'A flexible standard with support for students who are behind',n:'More graduates; critics say it’s easier',fx:(M,SC)=>{scFl(M,SC,'grad','flexible');SC.lines.support+=0.15;polBump(SC,'dsa',4);polBump(SC,'dem',3);polBump(SC,'biz',-3);}}]},
  {id:'sc-contract',pri:1,when:(M,SC)=>scMon(M,SC)>=10,who:()=>'The president of the teachers’ union',txt:()=>'“Our contract expires in August. We want 4.5% a year, smaller classes, and paid planning time. Our members are talking about what teachers in Newton and Beverly did in 2024.”',
    ch:[{l:'Settle: 3.5%, class-size caps, planning time',n:'Labor peace; the teachers line grows',fx:(M,SC)=>{scFl(M,SC,'contract','settle');SC.need.teachers*=1.015;SC.q.teachers+=3;polBump(SC,'dem',8);polBump(SC,'rep',-5);}},
      {l:'Hold at 2.5%',n:'The money holds; a strike vote is possible',fx:(M,SC)=>{scFl(M,SC,'contract','hold');polBump(SC,'rep',5);polBump(SC,'lib',4);polBump(SC,'dem',-8);polRad(SC,'dem',8);}},
      {l:'Trade: 3% plus planning time, no class-size caps',n:'Costs political capital; each side gets something',fx:(M,SC)=>{scFl(M,SC,'contract','trade');SC.pc=Math.max(0,SC.pc-8);SC.need.teachers*=1.008;polBump(SC,'ind',5);}}]},
  {id:'sc-strike',pri:1,when:(M,SC)=>SC.flags.contract==='hold'&&scSince(M,SC,'contract')>=3,who:()=>'The superintendent, calling at 6 a.m.',txt:()=>'“The teachers voted to strike. It’s illegal for public employees in Massachusetts, and the state labor board will order them back, but schools are closed today. Parents are calling. What do we say?”',
    ch:[{l:'Go to court and wait them out',n:'The law is on your side; the days add up',fx:(M,SC)=>{scFl(M,SC,'strike','court');SC.ach-=1;SC.buzz-=0.05;polBump(SC,'rep',6);polBump(SC,'dem',-10);polRad(SC,'dem',10);scPaper(SC,M.t,'Chelsea teachers strike','Schools closed; the district goes to court');}},
      {l:'Settle by the weekend',n:'Schools reopen; the money comes from somewhere',fx:(M,SC)=>{scFl(M,SC,'strike','settled');SC.flags.contract='settle';SC.need.teachers*=1.02;SC.buzz-=0.02;polBump(SC,'dem',6);polBump(SC,'rep',-6);scPaper(SC,M.t,'Teachers’ strike ends with a deal','Schools reopen Monday');}}]},
  {id:'sc-charter',when:(M,SC)=>scMon(M,SC)>=8,who:()=>'The director of a charter school',txt:()=>'“We want to add a middle school grade. Every student who comes to us brings part of your state aid with them; the state reimburses some of it, for a while. We’d rather work with you than against you.”',
    ch:[{l:'Oppose the expansion publicly',n:'The union cheers; choice advocates don’t',fx:(M,SC)=>{scFl(M,SC,'charter','oppose');polBump(SC,'dem',5);polBump(SC,'dsa',3);polBump(SC,'lib',-8);polBump(SC,'biz',-3);}},
      {l:'Partner: share buildings and what works',n:'Choice advocates cheer; the union objects',fx:(M,SC)=>{scFl(M,SC,'charter','partner');polBump(SC,'lib',8);polBump(SC,'biz',5);polBump(SC,'dem',-6);}},
      {l:'Stay neutral; it’s the state’s decision',n:'True; nobody is satisfied',fx:(M,SC)=>{scFl(M,SC,'charter','neutral');}}]},
  {id:'sc-student',where:'The committee meeting',when:(M,SC)=>scMon(M,SC)>=15,who:()=>'The student representative on the committee',txt:(M,SC)=>'“You talk about us a lot. Can I say something? The third-floor bathrooms have been locked since October. The late bus doesn’t run, so kids who play sports walk home in the dark.'+(SC.flags.phones==='pouches'?' And nobody asked us about the phone pouches.':'')+' We have ideas. Nobody asks.”',
    ch:[{l:'Fix the bathrooms and run a late bus this month',n:'Small costs; students notice',fx:(M,SC)=>{scFl(M,SC,'student','fix');SC.lines.build+=0.08;SC.lines.bus+=0.08;SC.buzz+=0.02;SC.absent-=0.2;polBump(SC,'ind',3);}},
      {l:'A student advisory council that meets with you every month',n:'Takes your time; builds trust',fx:(M,SC)=>{scFl(M,SC,'student','council');SC.pc=Math.max(0,SC.pc-3);SC.buzz+=0.01;polBump(SC,'dsa',3);polBump(SC,'dem',2);}},
      {l:'“Thank you. We’ll take it under advisement.”',n:'Nothing changes',fx:(M,SC)=>{scFl(M,SC,'student','noted');}}]},
  {id:'sc-absent',when:(M,SC)=>scMon(M,SC)>=9&&SC.absent>=25,who:()=>'The attendance director',txt:(M,SC)=>'“Last year '+Math.round(SC.absent)+'% of our students missed at least one day in ten. Some are working to help their families, some are caring for siblings, some just stopped coming after the pandemic.”',
    ch:[{l:'Hire family outreach workers who knock on doors',n:'Costs money; it works slowly',fx:(M,SC)=>{scFl(M,SC,'outreach','staff');SC.lines.support+=0.35;polBump(SC,'dsa',3);polBump(SC,'ind',3);}},
      {l:'Enforce truancy rules',n:'Cheap; some families feel targeted',fx:(M,SC)=>{scFl(M,SC,'outreach','truancy');SC.absent-=1;polBump(SC,'rep',4);polBump(SC,'dsa',-5);}},
      {l:'Text-message nudges to every family',n:'Cheap; modest effect',fx:(M,SC)=>{scFl(M,SC,'outreach','texts');SC.absent-=0.5;polBump(SC,'ind',2);}}]},
  {id:'sc-career',when:(M,SC)=>scMon(M,SC)>=12,who:()=>'A hospital’s workforce director',txt:()=>'“We need medical assistants and pharmacy techs, and we’d hire your graduates. We’ll pay for half a career pathway at the high school if you pay for the other half: a lab, two instructors, internships.”',
    ch:[{l:'Do it',n:'A cost; a pipeline to real jobs',fx:(M,SC)=>{scFl(M,SC,'career',1);SC.lines.mat-=0.3;SC.ach+=0.3;polBump(SC,'biz',8);polBump(SC,'ind',3);}},
      {l:'Not this year',n:'Money holds',fx:(M,SC)=>{scFl(M,SC,'careerNo',1);polBump(SC,'biz',-3);}}]},
  {id:'sc-food',where:'The middle school kitchen',when:(M,SC)=>scMon(M,SC)>=17,who:()=>'The food services director',txt:()=>'“Since the state made school meals free for every student, more kids eat with us, and that’s good. But the middle school kitchen was built for half this many. We reheat trays shipped in from a vendor. With a new kitchen we could cook from scratch.”',
    ch:[{l:'Renovate the kitchen and cook from scratch',n:'A building cost; better lunches',fx:(M,SC)=>{scFl(M,SC,'food','kitchen');SC.lines.build+=0.25;SC.buzz+=0.02;polBump(SC,'dem',3);polBump(SC,'dsa',3);}},
      {l:'Keep the vendor; ask for better menus',n:'No cost; the trays stay',fx:(M,SC)=>{scFl(M,SC,'food','vendor');polBump(SC,'rep',2);}}]},
  {id:'sc-sro',when:(M,SC)=>scMon(M,SC)>=14,who:()=>'A parent at public comment',txt:()=>'“There was a fight outside the high school last month, and a student was hurt. Some of us want the school resource officers back full time. Others want counselors instead. You have to choose.”',
    ch:[{l:'School resource officers, full time',n:'Some parents feel safer; others don’t',fx:(M,SC)=>{scFl(M,SC,'sro','officers');polBump(SC,'rep',6);polBump(SC,'dsa',-6);}},
      {l:'Counselors and a safety team instead',n:'Costs money; the left approves',fx:(M,SC)=>{scFl(M,SC,'sro','counselors');SC.lines.support+=0.25;SC.q.support+=2;polBump(SC,'dsa',5);polBump(SC,'rep',-5);}},
      {l:'Both, part time',n:'A compromise; costs political capital',fx:(M,SC)=>{scFl(M,SC,'sro','both');SC.pc=Math.max(0,SC.pc-6);polBump(SC,'ind',4);}}]},
  {id:'sc-ledger',pri:1,when:(M,SC)=>!SC.terms||SC.terms<2?scMon(M,SC)>=20:false,who:(M,SC)=>M.hall&&typeof who==='function'?who(M.hall,'rep'):'A reporter from the local paper',txt:(M,SC)=>'“Your seat is on the ballot in the fall. '+(SC.approval>=0.5?'Most parents I talk to think the schools are headed the right way.':'A lot of parents I talk to are frustrated.')+' If you had to point to one thing you did, what would it be?”',
    ch:[{l:'Point to the numbers: attendance and test results',n:'Data persuades some',fx:(M,SC)=>{scFl(M,SC,'pitch','data');SC.buzz+=(SC.absent<SC.absent0||SC.ach>SC.ach0)?0.03:-0.02;polBump(SC,'ind',3);}},
      {l:'Point to the people: teachers kept, families heard',n:'Warmer; harder to check',fx:(M,SC)=>{scFl(M,SC,'pitch','people');SC.buzz+=0.01;polBump(SC,'dem',3);}},
      {l:'“There’s more to do. That’s why I’m running.”',n:'Modest; no one quotes it',fx:(M,SC)=>{scFl(M,SC,'pitch','more');}}]},
  // a second term
  {id:'sc-t2',when:(M,SC)=>SC.terms>=2&&scMon(M,SC)>=26,who:(M,SC)=>scSup(M,SC),txt:()=>'“The boiler at the high school failed twice this winter, and the roof leaks into the science wing. The building is failing. The state’s school building authority will pay about half of a new one if the city commits now. It needs the city council and a citywide vote. You chair the committee that has to ask.”',
    ch:[{l:'Lead the campaign for a new building',n:'Political capital on the line',fx:(M,SC)=>{const yes=scRnd(SC)<0.3+SC.approval*0.5;scFl(M,SC,'newhs',yes?'won':'lost');SC.pc=Math.max(0,SC.pc-12);if(yes){SC.q.build+=10;scPaper(SC,M.t,'Voters approve a new Chelsea High School','');polBump(SC,'dem',6);}else scPaper(SC,M.t,'Voters reject the new high school','');}},
      {l:'Patch it and wait',n:'Cheaper now; the problem stays',fx:(M,SC)=>{scFl(M,SC,'newhs','patch');SC.lines.build+=0.3;}}]}];

if(typeof module!=='undefined'&&module.exports)Object.assign(module.exports,{SC_LINES,SC_SCENES,SC_IDEOS,committeeStart,schoolMonth,scSubmit,scProject,scBase,scWhip,scAsk,scPick,scReport,schoolScene,schoolContinue,scPcVotes,scEpilogue});

// ---- more of the job: the search you ran, the interim you named, the state's review, a mid-year bill, a cold January ----
SC_SCENES.push(
  {id:'sc-search',pri:1,when:(M,SC)=>SC.flags.supt==='national'&&!SC.flags.search&&scSince(M,SC,'supt')>=3,who:()=>'The chair of the search committee',txt:()=>'“The search firm sent us three finalists. A turnaround superintendent from out of state who raised test scores fast and left a lot of unhappy teachers behind. A Massachusetts superintendent who has run two districts like ours, steadily. And your deputy, who applied anyway. The vote is yours to lead.”',
    ch:[{l:'The turnaround superintendent',n:'Fast change; teachers brace',fx:(M,SC)=>{scFl(M,SC,'search','turnaround');SC.q.teachers-=1;SC.turnover+=1;polBump(SC,'biz',4);polBump(SC,'ind',2);polBump(SC,'dsa',-3);}},
      {l:'The Massachusetts veteran',n:'Steady; fewer surprises',fx:(M,SC)=>{scFl(M,SC,'search','veteran');SC.q.admin+=1;polBump(SC,'dem',3);}},
      {l:'The deputy, after all',n:'The search money looks wasted; the staff relax',fx:(M,SC)=>{scFl(M,SC,'search','deputy');SC.buzz-=0.02;SC.q.admin+=2;polBump(SC,'ind',-2);}}]},
  {id:'sc-interim2',pri:1,when:(M,SC)=>SC.flags.supt==='interim'&&!SC.flags.interim2&&scSince(M,SC,'supt')>=10,who:()=>'The interim superintendent',txt:()=>'“My year is almost up. Staff want to know who’s in charge next fall, and two principals took jobs elsewhere this spring. I’ll stay if you ask me to. Or you can start a search now and live with another year of not knowing.”',
    ch:[{l:'Ask the interim to stay on for three years',n:'Stability at last',fx:(M,SC)=>{scFl(M,SC,'interim2','stay');SC.q.admin+=2;}},
      {l:'Start a search now',n:'Another year of drift; maybe a better hire',fx:(M,SC)=>{scFl(M,SC,'interim2','search');SC.q.admin-=1;SC.turnover+=1;SC.lines.admin+=0.08;}}]},
  {id:'sc-review',pri:1,when:(M,SC)=>scMon(M,SC)>=9&&!SC.flags.review&&SC.ach<45,who:()=>'A reviewer from the state education department',txt:(M,SC)=>'“Our review found one of your middle schools among the lowest-performing in the state: only '+Math.round(SC.ach)+'% of students meeting expectations, and chronic absenteeism near a third. We can work with you on a turnaround plan, or the state may step in further.”',
    ch:[{l:'Accept a turnaround plan with the state',n:'Longer days and new staff; the union objects',fx:(M,SC)=>{scFl(M,SC,'review','plan');SC.lines.teachers+=0.15;SC.q.teachers+=2;SC.turnover+=1;polBump(SC,'biz',3);polBump(SC,'dsa',-3);}},
      {l:'Replace the principal and keep it local',n:'A quick move; it may not be enough',fx:(M,SC)=>{scFl(M,SC,'review','principal');SC.q.admin+=1;SC.buzz-=0.01;}},
      {l:'Push back: the scores reflect poverty and newcomers, not the school',n:'Teachers cheer; the state isn’t persuaded',fx:(M,SC)=>{scFl(M,SC,'review','push');SC.buzz-=0.03;SC.pc=Math.max(0,SC.pc-5);polBump(SC,'dsa',3);polBump(SC,'biz',-3);}}]},
  {id:'sc-midyear',pri:1,when:(M,SC)=>scMon(M,SC)>=13&&!SC.flags.midyear,who:()=>'The district’s finance director',txt:()=>'“The charter tuition bill came in higher than budgeted: about $1.2 million more, because more students left than we planned for. We’re halfway through the year. Something has to give.”',
    ch:[{l:'Freeze hiring for the rest of the year',n:'Classes get bigger in the spring',fx:(M,SC)=>{scFl(M,SC,'midyear','freeze');SC.q.teachers-=3;SC.buzz-=0.02;polBump(SC,'lib',2);polBump(SC,'dsa',-3);}},
      {l:'Cut supplies, field trips and summer programs',n:'Families notice in June',fx:(M,SC)=>{scFl(M,SC,'midyear','cut');SC.q.mat=(SC.q.mat||50)-4;SC.q.support-=2;SC.buzz-=0.02;}},
      {l:'Ask the City Council for an emergency transfer',n:'The council will want something back',fx:(M,SC)=>{scFl(M,SC,'midyear','city');SC.pc=Math.max(0,SC.pc-8);polBump(SC,'dem',2);}}]},
  {id:'sc-heat',pri:1,when:(M,SC)=>scMon(M,SC)>=6&&!SC.flags.heat&&(M.t-1)%12<=2,who:()=>'A principal, calling at 6 a.m.',txt:()=>'“The boiler at our elementary school died overnight. It’s eleven degrees out. The building is fifty-eight degrees inside and dropping. Five hundred kids arrive in two hours.”',
    ch:[{l:'Close the school today and pay for an emergency repair',n:'Expensive; done right',fx:(M,SC)=>{scFl(M,SC,'heat','repair');SC.lines.build+=0.1;SC.q.build+=1;}},
      {l:'Send the students to two other buildings for a week',n:'Chaos, but school stays open',fx:(M,SC)=>{scFl(M,SC,'heat','move');SC.q.bus-=2;SC.buzz-=0.01;}},
      {l:'Space heaters and coats; patch it this weekend',n:'Cheap; the photos get around',fx:(M,SC)=>{scFl(M,SC,'heat','patch');SC.buzz-=0.04;SC.q.build-=2;polBump(SC,'dem',-2);}}]});
