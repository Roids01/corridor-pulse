// ---- your administration: department heads who report to you, and the boards you appoint (everyone invented; the offices are real) ----
const STAFF_SETS={
  boston:[['finance','Chief financial officer','admin'],['police','Police commissioner','safety'],['fire','Fire commissioner','safety'],['dpw','Chief of streets','works'],['planning','Chief of planning','housing'],['isd','Commissioner of inspectional services','admin'],['health','Executive director of public health','housing'],['parking','Commissioner of transportation','works']],
  city:[['finance','Finance director','admin'],['police','Police chief','safety'],['fire','Fire chief','safety'],['dpw','Director of public works','works'],['planning','Director of planning and development','housing'],['isd','Director of inspectional services','admin'],['health','Director of health and human services','housing'],['clerk','City clerk','admin'],['parking','Parking clerk','works']]};
const CHARTER_NOTE={chelsea:'Under Chelsea’s charter (Sec. 4-2) you appoint department heads and city employees on merit and fitness alone; school department staff are not yours to hire. You also name every board and commission member, but each appointment waits 30 days with the council: it takes effect unless a majority of the full council rejects it, or sooner if they confirm it. You serve on a contract of at least two years, and it takes seven councillors to remove you (Sec. 4-1). The police chief chairs the Traffic and Parking Commission, and the parking clerk serves as its clerk.',
  boston:'Under Boston’s charter the mayor appoints department heads and board members without the council’s approval, and they must be qualified for the work. The council, not the mayor, elects the city clerk.'};
const BOARDS_ALL=[{k:'zba',name:'Zoning Board of Appeals',bos:'Zoning Board of Appeal',n:5,lean:['pro-housing','cautious'],about:'Decides variances and special permits for individual projects; a pro-housing majority approves more homes each year.'},
  {k:'hist',name:'Historical Commission',bos:'Landmarks Commission',n:5,lean:['preservation-minded','flexible'],about:'Can delay the demolition of older buildings.'},
  {k:'lic',name:'Licensing Commission',n:4,lean:['strict','permissive'],about:'Liquor, entertainment and late-night licenses.',noBos:1},
  {k:'tp',name:'Traffic and Parking Commission',n:3,lean:['resident-first','business-first'],about:'Parking rules, resident permits and signs.',noBos:1}];
const stR=H=>typeof hallRnd==='function'?hallRnd(H):Math.random();
const stName=uid=>FIRST[(uid*13)%FIRST.length]+' '+LAST[(uid*17+5)%LAST.length];
function staffOn(H){return H&&H.orgs&&(!H.era||H.era==='present'||H.era==='boston');}
function staffInit(M,H){if(H.staff||!staffOn(H))return;const set=H.id==='boston'?STAFF_SETS.boston:STAFF_SETS.city;
  const usedN=new Set();const fresh=i=>{for(let n=0;n<40;n++){const uid=700000+Math.floor(stR(H)*90000)+i*7;const [f,l]=stName(uid).split(' ');if(!usedN.has(f)&&!usedN.has(l)){usedN.add(f);usedN.add(l);return uid;}}return 700000+i*7;};
  H.staff=set.map(([k,title,dept],i)=>{const uid=fresh(i);return{k,title,dept,uid,name:stName(uid),skill:+(0.4+stR(H)*0.35).toFixed(2),loy:+(0.55+stR(H)*0.25).toFixed(2),t:M.t-Math.floor(stR(H)*90),age:38+Math.floor(stR(H)*24)};});
  H.boards=BOARDS_ALL.filter(b=>!(H.id==='boston'&&b.noBos)).map(b=>({k:b.k,a:Math.round(b.n*(0.35+stR(H)*0.3)),open:0}));H.staffT=M.t;}
const staffOf=(H,k)=>(H.staff||[]).find(s=>s.k===k&&!s.vacant);
const boardOf=(H,k)=>(H.boards||[]).find(b=>b.k===k),boardDef=k=>BOARDS_ALL.find(b=>b.k===k);
const staffLabel=(H,s)=>s.title+' '+s.name;
// a strong department head gets more out of the same money; a vacancy costs a little
function staffBonus(H,k){if(!H||!H.staff)return 0;const hs=H.staff.filter(s=>s.dept===k);if(!hs.length)return 0;let v=0;for(const s of hs)v+=s.vacant?-3:(s.skill-0.62)*7+(s.loy<0.35?-1.5:0);return v/hs.length;}
if(typeof qTarget==='function'){const q0=qTarget;qTarget=function(H,k,r){return q0(H,k,r)+staffBonus(H,k);};}
function staffMonth(M,H,t){if(!staffOn(H))return;staffInit(M,H);if(!H.staff)return;
  for(const s of H.staff){if(s.vacant)continue;s.loy=clampv(s.loy+(0.6-s.loy)*0.02,0,1);
    const quit=s.loy<0.3?0.06:0,retire=t-s.t>36&&s.age>58?0.006:0;if(stR(H)<quit+retire){s.vacant=1;s.leftT=t;hallNote(H,t,staffLabel(H,s)+(quit?' resigned, saying the job had become impossible.':' announced their retirement.')+(typeof exitLine==='function'?exitLine(s):''),quit?'warn':'info');}}
  // a skilled head may be recruited away
  if(!H.poach&&t-(H.staffT||0)>8&&stR(H)<0.03){const s=H.staff.filter(x=>!x.vacant&&x.skill>0.65).sort((a,b)=>b.skill-a.skill)[0];if(s)H.poach=s.k;}
  // a board seat opens about twice a year
  if(H.boards&&!H.boards.some(b=>b.open)&&stR(H)<0.08){const b=H.boards[Math.floor(stR(H)*H.boards.length)];b.open=1;}
  // the staff desk: one matter at a time, shown in the Staff tab
  if(!H.stDesk&&t-(H.stDeskT||-9)>=2){const m=t-H.t0,seen=H.stSeen||[];const ok=STAFF_SCENES.filter(sc=>!seen.includes(sc.id)&&(sc.at===undefined?sc.when(M,H):m>=sc.at&&(!sc.when||sc.when(M,H))));
    const pick=ok.find(sc=>sc.pri>=2)||ok.find(sc=>sc.pri)||ok[0];if(pick&&(pick.pri||stR(H)<0.5)){H.stDesk={id:pick.id,t};(H.stSeen=H.stSeen||[]).push(pick.id);}}
  // a matter left on the desk for three months decides itself, and the person who raised it notices
  if(H.stDesk&&t-H.stDesk.t>=3){staffChoose(M,H,STAFF_SCENES.find(x=>x.id===H.stDesk.id).ch.length-1,true);}
  // a pro-housing zoning board approves more homes each year
  if((t-1)%12===0){const z=boardOf(H,'zba');if(z&&z.a>=3)H.builtAff=(H.builtAff||0)+Math.round(3*(H.gscale||1));}}
if(typeof hallMonth==='function'){const hm=hallMonth;hallMonth=function(M,P,t){hm(M,P,t);try{if(M.hall)staffMonth(M,M.hall,t);}catch(e){}};}
// the budget lands on your staff: cuts to their department, overtime caps, health-plan changes
if(typeof hallSubmit==='function'){const hs=hallSubmit;hallSubmit=function(M,H,p){const used0=(H.effUsed||[]).slice();const r=hs.apply(this,arguments);try{if(H.staff&&p&&p.d){
  for(const d of DEPTS){const f=(p.d[d.k]||0)-d.g*100;for(const s of H.staff.filter(x=>x.dept===d.k&&!x.vacant))s.loy=clampv(s.loy+(f<-1?-0.08:f>1?0.04:0),0,1);}
  const nw=(H.effUsed||[]).filter(x=>!used0.includes(x));for(const s of H.staff){if(s.vacant)continue;if(nw.includes('overtime')&&(s.k==='police'||s.k==='fire'))s.loy-=0.12;if(nw.includes('gic'))s.loy-=0.04;if(nw.includes('retire')&&s.dept==='admin')s.loy-=0.05;if(nw.includes('zbb'))s.loy-=0.05;s.loy=clampv(s.loy,0,1);}}}catch(e){}return r;};}
// ---- scenes with your staff ----
const stWho=k=>(M,H)=>{const s=staffOf(H,k);return s?staffLabel(H,s):'Your staff';};
const stFl=(M,H,id)=>{(H.stF=H.stF||{})[id]=M.t;};
const stAgo=(M,H,id)=>H.stF&&H.stF[id]!==undefined?M.t-H.stF[id]:999;
const stAgain=(H,id)=>{H.stSeen=(H.stSeen||[]).filter(x=>x!==id);};
const CAND=[['An insider: the deputy who has run the office for years','Knows every file; no surprises',0.55,0.85,0],['An outside reformer from a bigger city','Sharper, and less loyal to you',0.78,0.5,-0.02],['The person several councillors recommended','Good for your council votes; an average manager',0.45,0.65,0.04]];
const STAFF_SCENES=[
  {id:'st-hire',pri:2,when:(M,H)=>!!(H.staff&&H.staff.some(s=>s.vacant&&M.t-s.leftT>=1)),who:()=>'Your chief of staff',
    txt:(M,H)=>{const s=H.staff.find(x=>x.vacant);return'“We need a new '+s.title.toLowerCase()+'. The search turned up three people worth your time. Whoever you pick, the department will take its cue from them for years.”';},
    ch:CAND.map(([l,n,sk,lo,tr])=>({l,n,fx:(M,H)=>{const s=H.staff.find(x=>x.vacant);if(!s)return;const uid=700000+Math.floor(stR(H)*90000);Object.assign(s,{vacant:0,uid,name:stName(uid),skill:sk,loy:lo,t:M.t,age:36+Math.floor(stR(H)*20),grudge:null,bond:null});
      if(tr)for(const b of H.board||[])b.trust=clampv(b.trust+tr,0,1);hallNote(H,M.t,'You named '+s.name+' '+s.title.toLowerCase()+'.','good');stAgain(H,'st-hire');}}))},
  {id:'st-poach',pri:1,when:(M,H)=>!!(H.poach&&staffOf(H,H.poach)),who:(M,H)=>{const s=staffOf(H,H.poach);if(s)H.poachWho=staffLabel(H,s);return H.poachWho||'A member of your staff';},txt:(M,H)=>'“I wanted you to hear it from me: a bigger city has offered me their top job, for about thirty thousand dollars more. I like it here. I also have kids heading to college.”',
    ch:[{l:'Match part of the offer',n:'Costs money every year; they stay, and they know you value them',fx:(M,H)=>{const s=staffOf(H,H.poach);if(s){s.loy=clampv(s.loy+0.25,0,1);}H.need.admin*=1.002;H.poach=null;stAgain(H,'st-poach');}},
      {l:'Wish them well',n:'You lose your best person',fx:(M,H)=>{const s=staffOf(H,H.poach);if(s){s.vacant=1;s.leftT=M.t;}H.poach=null;stAgain(H,'st-poach');}},
      {l:'Promise them a bigger role here instead',n:'Cheaper, if you can deliver',fx:(M,H)=>{const s=staffOf(H,H.poach);if(s)s.loy=clampv(s.loy+0.1,0,1);H.poach=null;stAgain(H,'st-poach');}}]},
  {id:'st-isd',at:5,when:(M,H)=>!!staffOf(H,'isd')&&M.t-H.t0>=5,who:stWho('isd'),txt:()=>'“After the fire on the next street, we inspected a row of triple-deckers. Eleven basement apartments with no second way out. Families live in all of them. The law says I can order them vacated today.”',
    ch:[{l:'Order them vacated; find the families shelter',n:'Safe, and eleven families displaced',fx:(M,H)=>{fxBuzz(H,-0.008);H.reserves=Math.max(0,H.reserves-S$(H,0.2));fxOrg(H,'tenants',-0.04);}},
      {l:'Give landlords 60 days to fix them, with city loans',n:'Families stay; the city carries the risk for two months',fx:(M,H)=>{H.reserves=Math.max(0,H.reserves-S$(H,0.3));fxOrg(H,'tenants',0.04);}},
      {l:'Write the violations and follow up later',n:'Cheap, until the next fire',fx:(M,H)=>{stFl(M,H,'isdLater');}}]},
  {id:'st-isd2',pri:1,when:(M,H)=>stAgo(M,H,'isdLater')>=6&&stAgo(M,H,'isdLater')<99,who:stWho('isd'),txt:()=>'“One of those basement units flooded with smoke last night. Everyone got out through a window. The paper has our violation notice from last spring.”',
    ch:[{l:'Take responsibility and order the repairs now',n:'A bad week; it ends there',fx:(M,H)=>{fxBuzz(H,-0.01);H.stF.isdLater=999;}},
      {l:'Blame the landlord',n:'Partly true; the paper isn’t convinced',fx:(M,H)=>{fxBuzz(H,-0.015);H.stF.isdLater=999;}}]},
  {id:'st-clerk',at:9,when:(M,H)=>!!staffOf(H,'clerk')&&M.t-H.t0>=9,who:stWho('clerk'),txt:()=>'“A public records request came in for every email about the trash-hauling contract. Some of them are, let’s say, frank. The law gives us ten business days.”',
    ch:[{l:'Release them in full',n:'An awkward story; your word holds',fx:(M,H)=>{fxBuzz(H,-0.004);for(const b of H.board||[])b.trust=clampv(b.trust+0.01,0,1);}},
      {l:'Release them with the legal minimum redacted',n:'Normal practice; reporters grumble',fx:()=>{}},
      {l:'Take the full time and ask for an extension',n:'It looks like hiding',fx:(M,H)=>{fxBuzz(H,-0.01);}}]},
  {id:'st-hist',at:13,when:(M,H)=>!!boardOf(H,'hist')&&M.t-H.t0>=7,who:stWho('planning'),txt:(M,H)=>'“A builder wants to tear down an 1890s house'+(H.id==='chelsea'?' on Powderhorn Hill':'')+' and put up twenty apartments. The '+(H.id==='boston'?'Landmarks Commission':'Historical Commission')+' can delay the demolition for a year. Its members lean '+(boardOf(H,'hist').a>=3?'toward preservation':'toward letting it go')+'. Where are you?”',
    ch:[{l:'Back the delay; ask the builder to keep the house',n:'The old house stays; fewer new homes',fx:(M,H)=>{fxOrg(H,'devs',-0.05);fxBuzz(H,0.003);}},
      {l:'Let it come down for twenty homes',n:'More homes; preservationists organize',fx:(M,H)=>{H.builtAff=(H.builtAff||0)+Math.round(3*(H.gscale||1));fxOrg(H,'devs',0.04);fxBuzz(H,-0.004);}},
      {l:'Broker a deal: keep the front, build behind it',n:'Fewer units; both sides can live with it',fx:(M,H)=>{H.builtAff=(H.builtAff||0)+Math.round(1*(H.gscale||1));}}]},
  {id:'st-lic',at:17,when:(M,H)=>!!boardOf(H,'lic')&&M.t-H.t0>=11,who:()=>'The chair of the Licensing Commission',txt:(M,H)=>'“A restaurant on Broadway wants to stay open until 2 a.m. with a full liquor license. The neighbors upstairs have already called us twice. The commission leans '+(boardOf(H,'lic').a>=2?'strict':'permissive')+', but they’ll want to know what City Hall thinks.”',
    ch:[{l:'Support it with conditions: security, closing at 1 a.m.',n:'Jobs and nightlife; some noise',fx:(M,H)=>{fxOrg(H,'chamber',0.04);}},
      {l:'Oppose it',n:'The neighbors are grateful; the owner isn’t',fx:(M,H)=>{fxOrg(H,'chamber',-0.04);fxBuzz(H,0.003);}},
      {l:'Stay out of it',n:'The commission decides on its own',fx:()=>{}}]},
  {id:'st-parking',at:21,when:(M,H)=>!!staffOf(H,'parking')&&M.t-H.t0>=14,who:stWho('parking'),txt:()=>'“Residents near the commuter-rail stop want permit-only parking on their streets. Shop owners say their customers will have nowhere to park. The commission votes next month.”',
    ch:[{l:'Permits for residents on side streets only',n:'A compromise',fx:(M,H)=>{fxBuzz(H,0.003);}},
      {l:'Permit parking on every block near the station',n:'Residents cheer; shops worry',fx:(M,H)=>{fxBuzz(H,0.005);fxOrg(H,'chamber',-0.05);}},
      {l:'Leave the meters as they are',n:'The shops are happy; the residents call 311',fx:(M,H)=>{fxOrg(H,'chamber',0.03);fxBuzz(H,-0.004);}}]},
  {id:'st-snow',pri:1,when:(M,H)=>!!staffOf(H,'dpw')&&((M.t-1)%12===0||(M.t-1)%12===1)&&M.t-H.t0>=10,who:stWho('dpw'),txt:()=>'“Eighteen inches by morning. I can declare a snow emergency and hire private plows, which blows through the snow budget, or keep our own crews on twelve-hour shifts and get the side streets in two days.”',
    ch:[{l:'Declare the emergency; hire private plows',n:'Streets clear by noon; the snow budget is gone',fx:(M,H)=>{H.reserves=Math.max(0,H.reserves-S$(H,0.4));fxBuzz(H,0.006);}},
      {l:'Our own crews only',n:'Cheaper; side streets wait',fx:(M,H)=>{H.q.works=Math.max(0,H.q.works-2);fxBuzz(H,-0.006);const s=staffOf(H,'dpw');if(s)s.loy=clampv(s.loy-0.05,0,1);}}]},
  {id:'st-thanks',pri:1,when:(M,H)=>!!H.staff&&M.t-H.t0>=16&&H.staff.filter(s=>!s.vacant).reduce((a,s)=>a+s.loy,0)/Math.max(1,H.staff.filter(s=>!s.vacant).length)<0.55,who:()=>'Your chief of staff',txt:()=>'“Morale is low. People are covering for empty positions, and the department heads are tired of reading about cuts in the paper before they hear it from us. A little would go a long way.”',
    ch:[{l:'Meet each department head one on one',n:'Your time; they feel heard',fx:(M,H)=>{for(const s of H.staff)if(!s.vacant)s.loy=clampv(s.loy+0.08,0,1);}},
      {l:'A one-time bonus for city staff',n:'Costs reserves; people notice',fx:(M,H)=>{H.reserves=Math.max(0,H.reserves-S$(H,0.5));for(const s of H.staff)if(!s.vacant)s.loy=clampv(s.loy+0.14,0,1);fxOrg(H,'unions',0.05);}},
      {l:'Everyone is busy; it will pass',n:'It may not',fx:(M,H)=>{for(const s of H.staff)if(!s.vacant)s.loy=clampv(s.loy-0.04,0,1);}}]},
  {id:'st-board',pri:1,when:(M,H)=>!!(H.boards&&H.boards.some(b=>b.open)),who:()=>'Your chief of staff',
    txt:(M,H)=>{const b=H.boards.find(x=>x.open),d=boardDef(b.k);return'“A seat opened on the '+(H.id==='boston'&&d.bos?d.bos:d.name)+'. '+d.about+' Right now '+b.a+' of '+d.n+' members are '+d.lean[0]+'. Who do you want?”';},
    ch:[0,1].map(i=>({l:'Someone '+'#'+i,n:'',fx:(M,H)=>{}}))}
];
// the board scene's choices depend on which board: build them when it's shown
{const sc=STAFF_SCENES.find(s=>s.id==='st-board');if(sc){const pick=(M,H,i)=>{const b=H.boards.find(x=>x.open);if(!b)return;const d=boardDef(b.k);b.open=0;stAgain(H,'st-board');
    const avgT=(H.board||[]).reduce((a,x)=>a+x.trust,0)/Math.max(1,(H.board||[]).length);
    if(H.id!=='boston'&&avgT<0.5&&stR(H)<0.35){hallNote(H,M.t,'The council rejected your nominee for the '+d.name+'. The seat stays open for now.','warn');b.open=1;return;}
    if(i===0)b.a=Math.min(d.n,b.a+1);else b.a=Math.max(0,b.a-1);hallNote(H,M.t,'Your nominee joined the '+(H.id==='boston'&&d.bos?d.bos:d.name)+': '+d.lean[i]+'. Now '+b.a+' of '+d.n+' members are '+d.lean[0]+'.','info');};
  sc.ch=[{l:'Appoint someone in that camp',n:'Shifts the board their way',fx:(M,H)=>pick(M,H,0)},{l:'Appoint someone from the other side',n:'Shifts it the other way',fx:(M,H)=>pick(M,H,1)}];
  const t0=sc.txt;sc.txt=(M,H)=>{const b=H.boards.find(x=>x.open),d=boardDef(b.k);sc.ch[0].l='Appoint someone '+d.lean[0];sc.ch[1].l='Appoint someone '+d.lean[1];return t0(M,H);};}}
function staffChoose(M,H,i,auto){const D=H.stDesk;if(!D)return;const sc=STAFF_SCENES.find(x=>x.id===D.id);H.stDesk=null;H.stDeskT=M.t;if(!sc||!sc.ch[i])return;const who=typeof sc.who==='function'?sc.who(M,H):sc.who;sc.ch[i].fx(M,H);
  hallNote(H,M.t,(auto?who+': you never answered, so it went ahead as “':who+' asked. You chose: “')+sc.ch[i].l.replace(/^“|”$/g,'')+'.”',auto?'warn':'info');if(auto)for(const s of H.staff||[])if(!s.vacant)s.loy=clampv(s.loy-0.02,0,1);}
if(typeof module!=='undefined'&&module.exports)Object.assign(module.exports,{staffChoose,STAFF_SCENES,staffInit,staffBonus,staffMonth,STAFF_SETS,BOARDS_ALL,CHARTER_NOTE});
