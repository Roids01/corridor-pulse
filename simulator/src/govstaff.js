// ---- the governor's cabinet and a legislator's office: invented people in real offices ----
const CABINET=[['anf','Secretary of Administration and Finance',['pensions','other']],['hhs','Secretary of Health and Human Services',['masshealth','humansvc']],['hlc','Secretary of Housing and Livable Communities',['housing']],
  ['dot','Secretary of Transportation',['transport']],['edu','Secretary of Education',['ch70','highered']],['pss','Secretary of Public Safety and Security',['safety']],['eea','Secretary of Energy and Environmental Affairs',[]],
  ['lwd','Secretary of Labor and Workforce Development',[]],['eco','Secretary of Economic Development',[]]];
const CAB_NOTE='Massachusetts governors appoint their cabinet secretaries without the Legislature’s confirmation (the Governor’s Council confirms judges, not secretaries). A strong secretary keeps their department’s costs in check; cuts and vetoes cost their loyalty, and a disloyal secretary’s memos end up in the paper.';
const REP_OFFICE={House:[['cos','Chief of staff'],['ld','Legislative aide'],['cs','Constituent services aide']],Senate:[['cos','Chief of staff'],['ld','Legislative director'],['cs','Constituent services director'],['comms','Communications director'],['district','District office aide']]};
const REP_NOTE={House:'House members run small offices: a chief of staff and a couple of aides. Your legislative aide shapes how far your bills get; your constituent services aide decides how many cases you can solve.',Senate:'Senators cover three to four times as many people as a representative and keep a larger office, with a district aide back home.'};
const xR=X=>typeof hallRnd==='function'?hallRnd(X):Math.random();
const xName=uid=>FIRST[(uid*13)%FIRST.length]+' '+LAST[(uid*17+5)%LAST.length];
function xPeople(X,list,reuse){const used=new Set();return list.map(([k,title,lines],i)=>{let uid=0;for(let n=0;n<40;n++){uid=800000+Math.floor(xR(X)*90000)+i*11;const [f,l]=xName(uid).split(' ');if(!used.has(f)&&!used.has(l)){used.add(f);used.add(l);break;}}
  const name=reuse&&reuse[k]||xName(uid);return{k,title,lines:lines||[],uid,name,skill:+(0.42+xR(X)*0.33).toFixed(2),loy:+(0.55+xR(X)*0.25).toFixed(2),t:-Math.floor(xR(X)*30),age:34+Math.floor(xR(X)*26)};});}
const xOf=(X,k)=>(X.staff||[]).find(s=>s.k===k&&!s.vacant);
const xLabel=s=>s.title+' '+s.name;
function xSkill(X,k){const s=xOf(X,k);return s?s.skill:0.45;}
// governor: the cabinet
function cabInit(M,G){if(G.staff)return;const reuse={};if(typeof GCAST!=='undefined'){const a=/Secretary ([^,]+), Administration/.exec(GCAST.anf||'');if(a)reuse.anf=a[1];const e=/Secretary ([^,]+)/.exec(GCAST.edu||'');if(e)reuse.edu=e[1];}
  G.staff=xPeople(G,CABINET,reuse);for(const s of G.staff)s.t=M.t+s.t;}
function cabMonth(M,G,t){if(!G||G.over||G.ai)return;cabInit(M,G);
  for(const s of G.staff){if(s.vacant)continue;s.loy=clampv(s.loy+(0.6-s.loy)*0.02,0,1);
    if(s.loy<0.35&&xR(G)<0.06){G.buzz=(G.buzz||0)-0.01;govNote(G,t,'A memo from the '+s.title.toLowerCase()+'’s office leaked to the press, questioning your priorities.','warn');s.leaked=(s.leaked||0)+1;}
    if((s.loy<0.25&&xR(G)<0.08)||(s.leaked>=2&&xR(G)<0.2)){s.vacant=1;s.leftT=t;govNote(G,t,xLabel(s)+' resigned.'+(typeof exitLine==='function'?exitLine(s):''),'warn');}}
  xDesk(M,G,t,GSTAFF_SCENES,(X,tt,txt,k)=>govNote(X,tt,txt,k));}
// a strong secretary holds costs down when the new fiscal year begins; a weak one lets them run
if(typeof govNewYear==='function'){const f=govNewYear;govNewYear=function(M,G,t){const r=f.apply(this,arguments);try{if(G.staff)for(const s of G.staff)for(const k of s.lines)if(G.spend[k]!==undefined)G.spend[k]*=1-(s.vacant?-0.003:(s.skill-0.6)*0.012);}catch(e){}return r;};}
if(typeof govSign==='function'){const f=govSign;govSign=function(M,G,bill,vetoes){const r=f.apply(this,arguments);try{if(G.staff&&bill&&bill.p){for(const s of G.staff){if(s.vacant)continue;let d=0;for(const k of s.lines){const sp=ST_SPEND.find(x=>x.k===k);if(!sp)continue;const f2=(bill.p.d[k]||0)-sp.g*100;d+=f2<-1?-0.07:f2>1?0.03:0;if((vetoes||[]).includes(k))d-=0.08;}
  const acts=bill.p.acts||[];if(acts.includes('freeze'))d-=0.04;if(acts.includes('shelter')&&s.k==='hhs')d-=0.08;s.loy=clampv(s.loy+d,0,1);}}}catch(e){}return r;};}
if(typeof govMonth==='function'){const f=govMonth;govMonth=function(M,P,t){const r=f.apply(this,arguments);try{if(M.gov2)cabMonth(M,M.gov2,t);}catch(e){}return r;};}
// legislator: the office
function repStaffInit(M,R){if(R.staff)return;R.staff=xPeople(R,REP_OFFICE[R.chamber]||REP_OFFICE.House);for(const s of R.staff)s.t=M.t+s.t;}
function repStaffBonus(R,what){if(!R||!R.staff)return 0;if(what==='bill')return(xSkill(R,'ld')-0.6)*0.15;if(what==='cases')return(xSkill(R,'cs')-0.6)*0.25;if(what==='cap')return xSkill(R,'cs')>=0.7?1:0;return 0;}
function repStaffMonth(M,R,t){if(!R||R.over)return;repStaffInit(M,R);
  for(const s of R.staff){if(s.vacant)continue;s.loy=clampv(s.loy+(0.6-s.loy)*0.02,0,1);if((s.loy<0.25&&xR(R)<0.08)||(t-s.t>30&&xR(R)<0.008)){s.vacant=1;s.leftT=t;repNote(R,t,xLabel(s)+' left your office.'+(typeof exitLine==='function'?exitLine(s):''),'warn');}}
  const c=xOf(R,'comms');if(c&&typeof rApp==='function')rApp(R,(c.skill-0.6)*0.002);
  xDesk(M,R,t,RSTAFF_SCENES,(X,tt,txt,k)=>repNote(X,tt,txt,k));}
if(typeof repMonth==='function'){const f=repMonth;repMonth=function(M,P,t){const r=f.apply(this,arguments);try{if(M.rep)repStaffMonth(M,M.rep,t);}catch(e){}return r;};}
// ---- the staff desk (both offices): one matter at a time, in the staff tab; three months unanswered and it decides itself ----
function xDesk(M,X,t,L,note){X._note=note;if(!X.stDesk&&t-(X.stDeskT||-9)>=2){const m=t-(X.t0||0),seen=X.stSeen||[];const ok=L.filter(sc=>!seen.includes(sc.id)&&(sc.at===undefined||m>=sc.at)&&sc.when(M,X));
    const pick=ok.find(sc=>sc.pri>=2)||ok.find(sc=>sc.pri)||ok[0];if(pick&&(pick.pri||xR(X)<0.5)){X.stDesk={id:pick.id,t};(X.stSeen=X.stSeen||[]).push(pick.id);}}
  if(X.stDesk&&t-X.stDesk.t>=3){const sc=L.find(x=>x.id===X.stDesk.id);xChoose(M,X,L,sc?sc.ch.length-1:0,true);}}
function xChoose(M,X,L,i,auto){const D=X.stDesk;if(!D)return;const sc=L.find(x=>x.id===D.id);X.stDesk=null;X.stDeskT=M.t;if(!sc||!sc.ch[i])return;const who=typeof sc.who==='function'?sc.who(M,X):sc.who;sc.ch[i].fx(M,X);if(sc.again)xAgain(X,sc.id);
  if(X._note)X._note(X,M.t,(auto?who+': you never answered, so it went ahead as “':who+' asked. You chose: “')+sc.ch[i].l.replace(/^“|”$/g,'')+'.”',auto?'warn':'info');if(auto)for(const s of X.staff||[])if(!s.vacant)s.loy=clampv(s.loy-0.02,0,1);}
const xAgain=(X,id)=>{X.stSeen=(X.stSeen||[]).filter(x=>x!==id);};
const xVac=X=>(X.staff||[]).find(s=>s.vacant);
const XCAND=[['Promote the deputy','Knows the work; loyal to you',0.55,0.85,0],['Recruit a national expert','Sharper; less loyal',0.78,0.5,0],['The person legislative leaders suggested','Smooths things with the Legislature; an average manager',0.45,0.65,0.04]];
const xHire=(cands,trustFx)=>cands.map(([l,n,sk,lo,tr])=>({l,n,fx:(M,X)=>{const s=xVac(X);if(!s)return;const uid=800000+Math.floor(xR(X)*90000);Object.assign(s,{vacant:0,uid,name:xName(uid),skill:sk,loy:lo,t:M.t,age:36+Math.floor(xR(X)*20),leaked:0,grudge:null,bond:null});if(tr)trustFx(X,tr);}}));
const GSTAFF_SCENES=[
  {id:'gs-hire',pri:2,again:1,when:(M,G)=>!!xVac(G),who:()=>'Your chief of staff',txt:(M,G)=>'“We need a new '+xVac(G).title.toLowerCase()+'. Three names made the short list. Whoever you pick runs a department bigger than most companies in the state.”',
    ch:xHire(XCAND,(G,tr)=>{for(const c of ['house','senate'])if(G.leg&&G.leg[c])G.leg[c].trust=clampv(G.leg[c].trust+tr,0,1);})},
  {id:'gs-redet',at:5,when:(M,G)=>!!xOf(G,'hhs'),who:(M,G)=>xLabel(xOf(G,'hhs')),txt:()=>'“MassHealth renewals are backed up. Thousands of people are losing coverage over paperwork, not because they stopped qualifying. I can hire contractors to clear it, or we let it work through.”',
    ch:[{l:'Hire contractors to clear the backlog',n:'Costs money; people keep their coverage',fx:(M,G)=>{if(G.spend.masshealth!==undefined)G.spend.masshealth*=1.002;G.uninsured=Math.max(0,(G.uninsured||0)-0.002);}},
      {l:'Let it work through',n:'Saves money; some people go uninsured for a while',fx:(M,G)=>{G.uninsured=(G.uninsured||0)+0.003;G.buzz=(G.buzz||0)-0.005;}}]},
  {id:'gs-turf',at:9,when:(M,G)=>!!xOf(G,'hhs')&&!!xOf(G,'hlc'),who:()=>'Your chief of staff',txt:(M,G)=>'“'+xLabel(xOf(G,'hhs'))+' and '+xLabel(xOf(G,'hlc'))+' both want the shelter money. Each says the other’s plan wastes it. They want you to decide in the room.”',
    ch:[{l:'Side with Health and Human Services: shelter beds first',n:'Families stay sheltered; the housing secretary sulks',fx:(M,G)=>{const a=xOf(G,'hlc');if(a)a.loy=clampv(a.loy-0.1,0,1);}},
      {l:'Side with Housing: move families into apartments',n:'Cheaper in time; the health secretary sulks',fx:(M,G)=>{const a=xOf(G,'hhs');if(a)a.loy=clampv(a.loy-0.1,0,1);if(G.spend.humansvc!==undefined)G.spend.humansvc*=0.997;}},
      {l:'Make them write one plan together',n:'Slower; both feel heard',fx:(M,G)=>{for(const k of ['hhs','hlc']){const a=xOf(G,k);if(a)a.loy=clampv(a.loy+0.03,0,1);}}}]},
  {id:'gs-testify',at:13,when:(M,G)=>!!xOf(G,'dot'),who:(M,G)=>xLabel(xOf(G,'dot')),txt:()=>'“Ways and Means has called me to testify on MBTA safety next week. They’ll ask about slow zones and the overtime. Do I defend the agency, or do I tell them what’s broken?”',
    ch:[{l:'Tell them what’s broken, and what it costs to fix',n:'Candor wins the committee; a rough news cycle',fx:(M,G)=>{if(G.leg&&G.leg.house)G.leg.house.trust=clampv(G.leg.house.trust+0.03,0,1);G.buzz=(G.buzz||0)-0.004;}},
      {l:'Defend the agency',n:'A calm hearing; the questions come back',fx:(M,G)=>{const a=xOf(G,'dot');if(a)a.loy=clampv(a.loy+0.05,0,1);}}]},
  {id:'gs-run',at:18,when:(M,G)=>!!(G.staff||[]).find(s=>!s.vacant&&s.skill>=0.65),who:(M,G)=>xLabel(G.staff.find(s=>!s.vacant&&s.skill>=0.65)),txt:()=>'“I’ve been asked to run for Congress next year. I’d stay through the budget. I wanted you to hear it from me before anyone else.”',
    ch:[{l:'Give your blessing',n:'A friend in Washington; a gap here',fx:(M,G)=>{const s=G.staff.find(x=>!x.vacant&&x.skill>=0.65);if(s){s.vacant=1;s.leftT=M.t;}G.approval=clampv(G.approval+0.003,0,1);}},
      {l:'Ask them to stay through your term',n:'They might; they won’t forget it',fx:(M,G)=>{const s=G.staff.find(x=>!x.vacant&&x.skill>=0.65);if(s)s.loy=clampv(s.loy-0.12,0,1);}}]},
  {id:'gs-leak',pri:1,when:(M,G)=>!!(G.staff||[]).find(s=>!s.vacant&&s.leaked>=1),who:()=>'Your chief of staff',txt:(M,G)=>{const s=G.staff.find(x=>!x.vacant&&x.leaked>=1);return'“The leaks are coming from '+xLabel(s)+'’s office. Everyone in the building knows it. What do you want to do?”';},
    ch:[{l:'Ask for their resignation',n:'A message to the rest of the cabinet',fx:(M,G)=>{const s=G.staff.find(x=>!x.vacant&&x.leaked>=1);if(s){s.vacant=1;s.leftT=M.t;}for(const x of G.staff)if(!x.vacant)x.loy=clampv(x.loy+0.03,0,1);}},
      {l:'Meet with them and clear the air',n:'It may work',fx:(M,G)=>{const s=G.staff.find(x=>!x.vacant&&x.leaked>=1);if(s){s.loy=clampv(s.loy+0.2,0,1);s.leaked=0;}xAgain(G,'gs-leak');}},
      {l:'Ignore it',n:'More leaks',fx:(M,G)=>{xAgain(G,'gs-leak');}}]}];
const RSTAFF_SCENES=[
  {id:'rs-hire',pri:2,again:1,when:(M,R)=>!!xVac(R),who:()=>'Your chief of staff',txt:(M,R)=>{const s=xVac(R);return s.k==='cos'?'“Before I go: you need a new chief of staff. I put three names on your desk.”':'“We need a new '+s.title.toLowerCase()+'. I found three people.”';},
    ch:xHire([['A campaign volunteer who knows the district','Loyal; still learning the building',0.5,0.85,0],['A State House veteran from another office','Knows the building; less loyal to you',0.75,0.55,0],['Someone leadership’s office recommended','Leadership appreciates it',0.5,0.6,0.04]],(R,tr)=>{R.trust=clampv(R.trust+tr,0,1);})},
  {id:'rs-poach',at:7,when:(M,R)=>!!xOf(R,'ld')&&xOf(R,'ld').skill>=0.55,who:(M,R)=>xLabel(xOf(R,'ld')),txt:()=>'“Leadership offered me a job on the Ways and Means staff. More money, and a seat in the room where the budget gets written. I’d still pick up the phone for you.”',
    ch:[{l:'Tell them to take it',n:'You lose your best aide; you gain a friend on Ways and Means',fx:(M,R)=>{const s=xOf(R,'ld');if(s){s.vacant=1;s.leftT=M.t;}R.trust=clampv(R.trust+0.05,0,1);}},
      {l:'Ask them to stay through the session',n:'They stay, a little resentful',fx:(M,R)=>{const s=xOf(R,'ld');if(s)s.loy=clampv(s.loy-0.12,0,1);}}]},
  {id:'rs-mistake',at:11,when:(M,R)=>!!xOf(R,'cs'),who:()=>'A reporter from your district’s weekly',txt:()=>'“A woman says your office told her she didn’t qualify for heating assistance. She did. She went without heat for three weeks in January. Comment?”',
    ch:[{l:'Apologize, and get her the help today',n:'An honest story',fx:(M,R)=>{if(typeof rApp==='function')rApp(R,-0.003);}},
      {l:'Blame the agency’s confusing rules',n:'Partly true; your aide feels thrown under the bus',fx:(M,R)=>{if(typeof rApp==='function')rApp(R,-0.006);const s=xOf(R,'cs');if(s)s.loy=clampv(s.loy-0.1,0,1);}}]},
  {id:'rs-run',at:15,when:(M,R)=>!!(R.staff||[]).find(s=>!s.vacant&&s.k!=='cos'),who:(M,R)=>xLabel(R.staff.find(s=>!s.vacant&&s.k!=='cos')),txt:()=>'“I’m thinking of running for city council next fall, in our district. I wouldn’t do it without asking you first. Would you endorse me?”',
    ch:[{l:'Endorse them',n:'A loyal ally at City Hall, if they win',fx:(M,R)=>{const s=R.staff.find(x=>!x.vacant&&x.k!=='cos');if(s)s.loy=clampv(s.loy+0.15,0,1);if(typeof rApp==='function')rApp(R,0.002);}},
      {l:'Stay neutral',n:'Safe; they notice',fx:(M,R)=>{const s=R.staff.find(x=>!x.vacant&&x.k!=='cos');if(s)s.loy=clampv(s.loy-0.08,0,1);}}]},
  {id:'rs-burn',at:4,when:(M,R)=>!!R.staff,who:()=>'Your chief of staff',txt:()=>'“Budget season has the office working nights. Two of us haven’t had a day off in a month. Can we get comp time, or does the work slow down?”',
    ch:[{l:'Comp time for everyone after the budget',n:'Slower in June; a grateful office',fx:(M,R)=>{for(const s of R.staff)if(!s.vacant)s.loy=clampv(s.loy+0.08,0,1);}},
      {l:'Push through; it ends in July',n:'More done; tired people',fx:(M,R)=>{for(const s of R.staff)if(!s.vacant)s.loy=clampv(s.loy-0.06,0,1);}}]},
  {id:'rs-lobby',at:20,when:(M,R)=>!!xOf(R,'cos'),who:(M,R)=>xLabel(xOf(R,'cos')),txt:()=>'“A lobbying firm offered me a job at three times my salary. I know how it looks. I’d wait the year the ethics law requires before lobbying the House.”',
    ch:[{l:'Wish them well',n:'You lose your chief of staff',fx:(M,R)=>{const s=xOf(R,'cos');if(s){s.vacant=1;s.leftT=M.t;}}},
      {l:'Ask them to stay through the election',n:'They stay; it costs you a favor later',fx:(M,R)=>{const s=xOf(R,'cos');if(s)s.loy=clampv(s.loy-0.08,0,1);}}]}];
// what the staff tab shows: people, their ratings, and the desk
function xStaffHTML(M,X,role){const sk=v=>v>=0.7?'Strong':v>=0.5?'Solid':'Struggling',lo=v=>v>=0.7?'Loyal':v>=0.45?'Steady':'Restless',yrs=s=>{const y=Math.floor((M.t-s.t)/12);return y<1?'new this year':y+' year'+(y>1?'s':'')+' in the job';};
  const L=role==='gov'?GSTAFF_SCENES:RSTAFF_SCENES,D=X.stDesk&&L.find(x=>x.id===X.stDesk.id);let desk='';
  if(D){const w=typeof D.who==='function'?D.who(M,X):D.who;desk='<div class="hall-budget hall-story st-desk"><div class="hs-kicker">'+esc(D.kicker||'On your desk from staff')+'</div><p class="hs-who">'+(typeof whoPic==='function'?whoPic(w):'')+'<span>'+esc(w)+'</span></p><p class="hs-line">'+(typeof gloss==='function'?gloss(esc(D.txt(M,X))):esc(D.txt(M,X)))+'</p><div class="hall-choices">'+D.ch.map((c,i)=>'<button data-xst-choice="'+i+'" data-xst="'+role+'"><b>'+esc(c.l)+'</b><span>'+esc(c.n)+'</span></button>').join('')+'</div><p class="note">Unanswered for three months, it goes ahead on its own.</p></div>';}
  const top=role==='gov'?'Governor':(X.chamber==='Senate'?'Senator':'Representative');
  return desk+'<h3>'+(role==='gov'?'Your cabinet':'Your office')+'</h3><p class="note">'+esc(role==='gov'?CAB_NOTE:REP_NOTE[X.chamber]||REP_NOTE.House)+'</p><div class="org"><div class="org-top"><b>You</b><span>'+top+'</span></div><div class="org-grid">'+X.staff.map(s=>s.vacant?'<div class="org-c vac"><div class="org-pic"></div><div><b>'+esc(s.title)+'</b><span class="chal-meta">Vacant: hiring</span></div></div>':
    '<div class="org-c"><div class="org-pic">'+(typeof portraitSVG==='function'?portraitSVG({uid:s.uid,age:s.age}):'')+'</div><div><span class="org-t">'+esc(s.title)+'</span><b>'+esc(s.name)+'</b><span class="chal-meta">'+yrs(s)+'</span><span class="org-tags"><i class="'+(s.skill>=0.7?'g':s.skill>=0.5?'':'b')+'">'+sk(s.skill)+'</i><i class="'+(s.loy>=0.7?'g':s.loy>=0.45?'':'b')+'">'+lo(s.loy)+'</i></span></div></div>').join('')+'</div></div>';}
if(typeof module!=='undefined'&&module.exports)Object.assign(module.exports,{CABINET,REP_OFFICE,cabInit,repStaffInit});
