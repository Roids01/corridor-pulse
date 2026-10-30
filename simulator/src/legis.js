// ===== The State House, longer: a ladder to a chair, a signature bill carried across a session, an offer from a lobbyist,
// a primary you campaign for, calls from your city and the governor, people you helped, and a run for the Senate =====
// Real rules and institutions (committee stipends, study orders, the $1,000 contribution limit); invented people and groups.

const rFl=(M,R,k,v)=>{R.flags[k]=v;(R.ft=R.ft||{})[k]=M.t;};
const rMon=(M,R)=>M.t-R.t0;
const rYr=(M,R)=>Math.floor((M.t-R.t0)/12),rMo=M=>(M.t-1)%12;
const rLead=R=>R.chamber==='House'?CHAMBERS.house.leader:CHAMBERS.senate.leader;
const rCm=R=>R.committee?COMMITTEES.find(c=>c.k===R.committee):null;
const SIG={air:{name:'air filters and sound walls for schools near highways',bill:null,lead:{House:0.2,Senate:0.5}},
  counsel:{name:'a right to a lawyer in eviction cases',bill:'counsel',lead:{House:-0.1,Senate:0.4}},
  bus:{name:'fare-free buses on the routes through your district',bill:'freebus',lead:{House:-0.2,Senate:0.2}},
  nurses:{name:'more nursing faculty and clinical placements',bill:'nurses',lead:{House:0.6,Senate:0.6}}};
const sigOdds=(R)=>{const s=R.sig;if(!s)return 0;return clampv(0.08+s.support*0.07+R.trust*0.2+(R.chair?0.15:0)+(SIG[s.k].lead[R.chamber]||0)*0.2+(s.weak?0.12:0)+(s.push?0.12:0)+(R.flags&&R.flags.giveaway===1?0.1:0)+(typeof repStaffBonus==='function'?repStaffBonus(R,'bill'):0),0.03,0.85)*(R.party&&typeof polBill==='function'?Math.min(1,polBill(R)+0.15):1);};

const LEGIS_SCENES=[
  // ---- the signature bill: one idea, a whole session ----
  {id:'sig1',at:3,who:()=>'Your chief of staff',txt:(M,R)=>'“Every member files a few hundred bills nobody reads. Pick one you’ll carry all session, the one people in '+rTown(M,R).name+' will remember you for. Whatever it is, we start drafting tomorrow.”',
    ch:[{l:'Air filters and sound walls for schools near highways',n:'Health and air; leadership is lukewarm',fx:(M,R)=>{R.sig={k:'air',support:0,t:M.t};rFl(M,R,'sig','draft');}},
      {l:'A right to a lawyer in eviction cases',n:'Tenants cheer; landlords organize',fx:(M,R)=>{R.sig={k:'counsel',support:0,t:M.t};rFl(M,R,'sig','draft');}},
      {l:'Fare-free buses on the routes through your district',n:'Riders love it; Ways and Means hates the price',fx:(M,R)=>{R.sig={k:'bus',support:0,t:M.t};rFl(M,R,'sig','draft');}},
      {l:'More nursing faculty and clinical placements',n:'Hospitals and colleges agree; few voters notice',fx:(M,R)=>{R.sig={k:'nurses',support:0,t:M.t};rFl(M,R,'sig','draft');}}]},
  {id:'sig2',pri:2,when:(M,R)=>R.flags.sig==='draft'&&rSince(M,R,'sig')>=2,who:()=>'Your chief of staff',txt:(M,R)=>'“The bill on '+SIG[R.sig.k].name+' is drafted. A bill with a Senate sponsor moves; a bill without one sits. Who do we ask?”',
    ch:[{l:'The Senate chair of the committee',n:'Powerful if they say yes; they owe you nothing',fx:(M,R)=>{const ok=rRnd(R)<0.25+R.trust*0.5;R.sig.support+=ok?2:0;rFl(M,R,'sig','sponsor');repNote(R,M.t,ok?'The Senate chair signed on as sponsor.':'The Senate chair passed. You filed without a Senate sponsor.',ok?'good':'warn');}},
      {l:'A first-term senator who needs a win',n:'A sure yes, with less pull',fx:(M,R)=>{R.sig.support+=1;rFl(M,R,'sig','sponsor');}},
      {l:'File it alone',n:'Faster; lonelier',fx:(M,R)=>{rFl(M,R,'sig','sponsor');}}]},
  {id:'sig3',pri:2,when:(M,R)=>R.flags.sig==='sponsor'&&rSince(M,R,'sig')>=2,who:()=>'The committee clerk',txt:(M,R)=>'“Your bill is on the hearing schedule: Tuesday, 1 p.m., Room B-1. Hearings run long; members drift in and out. How do you want to use your slot?”',
    ch:[{l:'Bring a bus of constituents to testify',n:'Moving; the committee remembers faces',fx:(M,R)=>{R.sig.support+=1;rApp(R,0.03);rFl(M,R,'sig','heard');}},
      {l:'Bring experts and a fiscal note',n:'Persuasive in the back room',fx:(M,R)=>{R.sig.support+=1;R.trust=clampv(R.trust+0.02,0,1);rFl(M,R,'sig','heard');}},
      {l:'Submit written testimony and skip it',n:'You had a conflict; the bill feels it',fx:(M,R)=>{rFl(M,R,'sig','heard');}}]},
  {id:'sig4',pri:2,when:(M,R)=>R.flags.sig==='heard'&&rSince(M,R,'sig')>=2,who:(M,R)=>R.chair&&R.committee?'You chair this committee':'The House chair of the committee',txt:(M,R)=>R.chair?'“You chair the committee that has your own bill. You can report it out as written. Leadership would like it smaller.”':'“I like your bill. I can’t report it out as written; leadership won’t take the cost. Accept my changes and I’ll move it. Otherwise it goes to a study order.”',
    ch:[{l:'Accept a smaller bill',n:'Better odds; less impact',fx:(M,R)=>{R.sig.support+=2;R.sig.weak=true;rFl(M,R,'sig','reported');}},
      {l:'Hold firm on the whole bill',n:'Principled; long odds',fx:(M,R)=>{R.sig.support+=R.chair?1:-1;rFl(M,R,'sig','reported');}},
      {l:'Go to the press to build pressure',n:'Public support up; leadership annoyed',fx:(M,R)=>{R.sig.support+=1;rApp(R,0.02);R.trust=clampv(R.trust-0.05,0,1);rFl(M,R,'sig','reported');rpaper(R,M.t,R.dist+' lawmaker presses for '+SIG[R.sig.k].name,'');}}]},
  {id:'sig5',pri:2,when:(M,R)=>R.flags.sig==='reported'&&rSince(M,R,'sig')>=2&&((rYr(M,R)%2===1&&rMo(M)>=5)||rSince(M,R,'sig')>=6),who:()=>'Your chief of staff',txt:(M,R)=>'“It’s the end of formal sessions. Your bill is on the list leadership is deciding about tonight. I’d put our odds at about '+Math.round(sigOdds(R)*100)+'%. Do we call in favors?”',
    ch:[{l:'Call in every favor you have',n:'Better odds; spends leadership’s goodwill',fx:(M,R)=>{R.sig.push=true;R.trust=clampv(R.trust-0.08,0,1);sigResolve(M,R);}},
      {l:'Let it ride',n:'Keep your favors',fx:(M,R)=>{sigResolve(M,R);}}]},
  // ---- the ladder: vice-chair, chair, and what it costs ----
  {id:'lad1',when:(M,R)=>rMon(M,R)>=8&&R.trust>=0.58&&R.committee&&!R.flags.lad1,who:(M,R)=>'An aide to '+rLead(R),txt:(M,R)=>'“The '+(R.chamber==='House'?'Speaker':'President')+' wants you as vice-chair of '+rCm(R).name+'. It comes with a stipend and a seat at the table. And next month, when the leadership bill comes up, you help count votes.”',
    ch:[{l:'Accept, and whip the votes',n:'Clout and trust; some colleagues resent it',fx:(M,R)=>{rFl(M,R,'lad1','yes');R.title='Vice-chair';R.clout+=1;R.trust=clampv(R.trust+0.08,0,1);}},
      {l:'Decline politely',n:'You stay independent; the door stays open, a little',fx:(M,R)=>{rFl(M,R,'lad1','no');}}]},
  {id:'lad2',when:(M,R)=>R.flags.lad1==='yes'&&rSince(M,R,'lad1')>=10&&R.trust>=0.55,who:(M,R)=>'An aide to '+rLead(R),txt:(M,R)=>'“The chair of '+rCm(R).name+' is leaving. The seat is yours, if you vote for leadership’s version of the housing bill. Your district wanted the stronger one.”',
    ch:[{l:'Take the gavel',n:'Real power over bills; your district notices the vote',fx:(M,R)=>{rFl(M,R,'lad2','chair');R.chair=true;R.title='Chair';R.clout+=2;R.trust=clampv(R.trust+0.1,0,1);rApp(R,-0.03);rpaper(R,M.t,R.dist+' lawmaker named chair of '+rCm(R).name,'');}},
      {l:'Vote your district and stay vice-chair',n:'The gavel goes to someone else',fx:(M,R)=>{rFl(M,R,'lad2','declined');R.trust=clampv(R.trust-0.05,0,1);rApp(R,0.03);}}]},
  {id:'lad3',when:(M,R)=>R.chair&&rSince(M,R,'lad2')>=6,who:()=>'A tenant organizer from a coalition of housing groups',txt:(M,R)=>'“You chair the committee now. Our bill has 60 co-sponsors and leadership wants it buried. You decide whether it gets a vote in committee. Which side are you on?”',
    ch:[{l:'Give it a committee vote',n:'It may pass committee; leadership is unhappy',fx:(M,R)=>{rFl(M,R,'lad3','vote');R.trust=clampv(R.trust-0.1,0,1);rApp(R,0.05);}},
      {l:'Send it to a study order',n:'The quiet way bills die on Beacon Hill',fx:(M,R)=>{rFl(M,R,'lad3','study');R.trust=clampv(R.trust+0.04,0,1);rApp(R,-0.03);}}]},
  {id:'reb1',when:(M,R)=>R.rebel>=2&&!R.flags.reb1,who:()=>'A member from another district',txt:()=>'“A dozen of us are pushing a rules change: committee votes made public, and bills reported out on a deadline. Leadership will punish anyone who signs. Are you in?”',
    ch:[{l:'Sign on',n:'Your name on the reform letter',fx:(M,R)=>{rFl(M,R,'reb1','in');R.trust=clampv(R.trust-0.1,0,1);rApp(R,0.04);}},
      {l:'Agree in private, stay off the letter',n:'Safe',fx:(M,R)=>{rFl(M,R,'reb1','private');}}]},
  {id:'reb2',when:(M,R)=>R.flags.reb1==='in'&&rSince(M,R,'reb1')>=6&&R.trust<0.4,who:(M,R)=>'An aide to '+rLead(R),txt:(M,R)=>'“The new committee assignments are out. You’re on Tourism, Arts and Cultural Development. Nothing personal.”',
    ch:[{l:'Take it quietly',n:'Wait for the next session',fx:(M,R)=>{rFl(M,R,'reb2','quiet');R.committee='tourism';R.clout=Math.max(0,R.clout-1);}},
      {l:'Tell the press why you were moved',n:'Your district rallies; leadership digs in',fx:(M,R)=>{rFl(M,R,'reb2','public');R.committee='tourism';R.clout=Math.max(0,R.clout-1);rApp(R,0.05);R.trust=clampv(R.trust-0.05,0,1);rpaper(R,M.t,'Reformer demoted after rules fight','The '+R.dist+' member moved to Tourism');}}]},
  // ---- the offer: legal, and it looks bad ----
  {id:'lob1',at:5,who:()=>'A lobbyist for the state’s towing companies',txt:()=>'“Nothing complicated. A fundraiser for you next month, at a steakhouse near the State House. Thirty of our members, a thousand dollars each, the legal limit. We just like to know the people we support.”',
    ch:[{l:'Accept',n:'$30,000 for your campaign; they’ll call',fx:(M,R)=>{rFl(M,R,'lob','yes');R.chest=(R.chest||0)+3;}},
      {l:'Decline',n:'No money; no strings',fx:(M,R)=>{rFl(M,R,'lob','no');}}]},
  {id:'lob2',when:(M,R)=>R.flags.lob==='yes'&&rSince(M,R,'lob')>=6,who:()=>'The towing lobbyist',txt:()=>'“There’s a budget amendment raising the cap on towing fees. It helps small operators survive. We’d love your name on it.”',
    ch:[{l:'File the amendment',n:'They’re grateful; drivers in your district won’t be',fx:(M,R)=>{rFl(M,R,'lob','filed');R.chest=(R.chest||0)+1;if(rRnd(R)<0.4){rApp(R,-0.06);rpaper(R,M.t,'Lawmaker who took towing money files towing-fee amendment','The '+R.dist+' member says the timing is coincidence');}}},
      {l:'“I took your contributions. I don’t take orders.”',n:'They stop calling',fx:(M,R)=>{rFl(M,R,'lob','refused');}}]},
  // ---- your city and your governor ----
  {id:'x-city',at:4,who:(M,R)=>{const z=rTown(M,R);return z.id==='chelsea'?'Chelsea’s city manager':'The '+(MA_GOV[z.id]&&MA_GOV[z.id].ex==='mayor'?'mayor':'manager')+' of '+z.name;},txt:(M,R)=>'“Our schools lost hundreds of students, and Chapter 70 follows students. We’re drawing reserves to keep teachers. Will you carry a budget amendment for enrollment-loss aid? You’re the only vote we have up there.”',
    ch:[{l:'“I’ll file it and fight for it.”',n:'It joins your amendment list',fx:(M,R)=>{rFl(M,R,'cityAsk',1);rApp(R,0.02);}},
      {l:'“Leadership won’t take it this year. I’ll try next year.”',n:'Honest; the city remembers',fx:(M,R)=>{rFl(M,R,'cityAsk',0);rApp(R,-0.01);}}]},
  {id:'x-gov',when:(M,R)=>rMon(M,R)>=14&&!!M.gov2&&!R.flags.xgov,who:()=>'The governor’s legislative director',txt:(M,R)=>'“The governor needs you on the MBTA funding vote tomorrow. Leadership is whipping against it. The governor remembers who stood with her.”',
    ch:[{l:'Vote with the governor',n:'A friend in the corner office; leadership notes it',fx:(M,R)=>{rFl(M,R,'xgov','gov');R.trust=clampv(R.trust-0.06,0,1);R.rebel++;}},
      {l:'Vote with leadership',n:'The governor’s staff stop returning calls for a while',fx:(M,R)=>{rFl(M,R,'xgov','lead');R.trust=clampv(R.trust+0.04,0,1);R.loyal++;}}]},
  {id:'x-gov2',when:(M,R)=>R.flags.xgov==='gov'&&rSince(M,R,'xgov')>=6,who:()=>'The governor’s scheduler',txt:(M,R)=>'“The governor would like to visit '+rTown(M,R).name+' next week, a school or a bus garage, with you at her side.”',
    ch:[{l:'A school, with parents and teachers',n:'Good photos at home',fx:(M,R)=>{rFl(M,R,'govVisit','school');rApp(R,0.04);}},
      {l:'The bus garage, with the drivers’ union',n:'Labor remembers',fx:(M,R)=>{rFl(M,R,'govVisit','garage');rApp(R,0.03);R.chest=(R.chest||0)+0.5;}}]},
  // ---- people you helped come back ----
  {id:'reg1',when:(M,R)=>R.helped>=4&&rMon(M,R)>=10,who:(M,R)=>{const uid=(R.helpedSet||[])[0];return(uid!==undefined?FIRST[(uid*13)%FIRST.length]+', a constituent':'A constituent')+' your office helped last year';},txt:()=>'“You got my unemployment claim unstuck when nobody else would answer the phone. I want to give something back. Can I volunteer on your campaign?”',
    ch:[{l:'“We’d be lucky to have you.”',n:'A volunteer who knows the neighborhood',fx:(M,R)=>{rFl(M,R,'reg','vol');R.primaryAdj=(R.primaryAdj||0)-0.04;}},
      {l:'“Thank you. Just tell your neighbors to call us.”',n:'Word spreads',fx:(M,R)=>{rFl(M,R,'reg','word');rApp(R,0.02);}}]},
  {id:'reg2',when:(M,R)=>R.flags.reg==='vol'&&rSince(M,R,'reg')>=8,who:()=>'Your volunteer',txt:()=>'“I knocked on every door in my building and the two next to it. People knew your name. They also asked about the bus. Can you do something about the bus?”',
    ch:[{l:'Hold a community meeting in her building',n:'Retail politics',fx:(M,R)=>{rFl(M,R,'reg2','meeting');rApp(R,0.03);}},
      {l:'Ask the MBTA for a ride check on the route',n:'A letter with your name on it',fx:(M,R)=>{rFl(M,R,'reg2','mbta');rApp(R,0.01);}}]},
  // ---- the Senate seat ----
  {id:'sen1',when:(M,R)=>R.chamber==='House'&&(R.terms||1)>=2&&rMon(M,R)>=30&&!R.flags.sen,who:()=>'An old friend in party politics',txt:(M,R)=>'“Your senator is retiring. The seat covers your district and more. If you run, you give up your House seat, win or lose. People think you could win it.”',
    ch:[{l:'Run for the Senate',n:'All in',fx:(M,R)=>{rFl(M,R,'sen','run');senateRun(M,R);}},
      {l:'Stay in the House',n:'Seniority has its uses',fx:(M,R)=>{rFl(M,R,'sen','stay');R.trust=clampv(R.trust+0.03,0,1);}}]}];
// campaign scenes for each election: endorsements, where to knock, the debate
function campScenes(e){const inYear=(M,R)=>{const y=rYr(M,R);return y===e*2-1;};
  return[{id:'camp1-'+e,pri:2,when:(M,R)=>inYear(M,R)&&rMo(M)>=1&&rMo(M)<=6,who:()=>'Your campaign manager',txt:()=>['','“The primary is in September. Endorsements come early, and we can chase one big one this spring.”','“Two years goes fast. Now you have a record, which means something to defend and something for an opponent to attack. Which endorsement do we go after first?”','“Third campaign. People know you now, for better or worse. One big endorsement this spring might keep a challenger from filing at all. Who do we ask?”'][e],
    ch:[{l:'The building trades and the teachers’ union',n:'Money and doors',fx:(M,R)=>{rFl(M,R,'end'+e,'labor');R.primaryAdj=(R.primaryAdj||0)-0.05;R.chest=(R.chest||0)+1;}},
      {l:'The progressive groups',n:'Volunteers; leadership raises an eyebrow',fx:(M,R)=>{rFl(M,R,'end'+e,'prog');R.primaryAdj=(R.primaryAdj||0)-0.06;R.trust=clampv(R.trust-0.03,0,1);}},
      {l:'The local mayors and managers',n:'Quiet credibility',fx:(M,R)=>{rFl(M,R,'end'+e,'local');R.primaryAdj=(R.primaryAdj||0)-0.03;}}]},
    {id:'camp2-'+e,pri:2,when:(M,R)=>inYear(M,R)&&rMo(M)>=3&&rMo(M)<=7&&R.flags['end'+e]&&rSince(M,R,'end'+e)>=1,who:()=>'Your field director',txt:()=>['','“We have six weekends of volunteers. Where do they knock?”','“Our volunteer list doubled since last time, but most of them live on the same four streets. Where do we send them?”','“Some of our best volunteers from last time have moved out of the district; the rents did that. We have five weekends. Where do they knock?”'][e],
    ch:[{l:'The neighborhoods that always vote',n:'Turn out your base',fx:(M,R)=>{R.primaryAdj=(R.primaryAdj||0)-0.03;rFl(M,R,'field'+e,'base');}},
      {l:'The neighborhoods that never get a knock, in Spanish and Portuguese too',n:'New voters; slower',fx:(M,R)=>{R.primaryAdj=(R.primaryAdj||0)-0.04;rApp(R,0.03);rFl(M,R,'field'+e,'new');}}]},
    {id:'camp3-'+e,pri:2,when:(M,R)=>inYear(M,R)&&rMo(M)>=5&&rMo(M)<=7&&R.flags['field'+e]&&rSince(M,R,'field'+e)>=1,who:()=>'The moderator of the candidates’ forum',txt:(M,R)=>'“'+['','','There’s a flyer going around with every leadership vote you ever cast. ','Your opponent says six years is long enough to learn how the building works and too long to remember who sent you. '][e]+(e===3?'':'Your opponent says you vote however the '+(R.chamber==='House'?'Speaker':'Senate President')+' tells you. ')+'Will you commit tonight to voting against '+rLead(R)+' for leader next session?”',
    ch:[{l:'“I’ll vote for whoever is best for this district.”',n:'A dodge, a careful one',fx:(M,R)=>{rFl(M,R,'debate'+e,'dodge');}},
      {l:'“Yes. It’s time for new leadership.”',n:'The room cheers; leadership hears it',fx:(M,R)=>{rFl(M,R,'debate'+e,'yes');R.primaryAdj=(R.primaryAdj||0)-0.05;R.trust=clampv(R.trust-0.15,0,1);}},
      {l:'“No. Seniority brings money home, and here’s the list.”',n:'Honest; some boos',fx:(M,R)=>{rFl(M,R,'debate'+e,'no');R.primaryAdj=(R.primaryAdj||0)+0.02;R.trust=clampv(R.trust+0.04,0,1);}}]}];}
for(const e of [1,2,3])LEGIS_SCENES.push(...campScenes(e));
if(typeof RSCENES!=='undefined')for(const s of LEGIS_SCENES)RSCENES.push(s);

function sigResolve(M,R){const s=R.sig,p=sigOdds(R),r=rRnd(R);s.result=r<p?'law':r<p+0.35?'study':'died';rFl(M,R,'sig','done');
  const name=SIG[s.k].name;
  if(s.result==='law'){rApp(R,0.07);const b=SIG[s.k].bill;if(b&&M.gov2&&M.gov2.policy&&!M.gov2.policy[b]&&typeof BILLS!=='undefined'){const B=BILLS.find(x=>x.id===b);if(B){M.gov2.policy[b]=true;B.fx(M,M.gov2,M.lawP||(M.lawP={}));}}
    repNote(R,M.t,'Your bill on '+name+' passed both chambers and was signed'+(s.weak?', in a smaller form':'')+'.','good');rpaper(R,M.t,'Signed: '+name,'Carried by the '+R.dist+' member'+(s.weak?'; scaled back in committee':''));}
  else if(s.result==='study'){rApp(R,0.01);repNote(R,M.t,'Your bill on '+name+' was sent to a study order, the polite way bills die on Beacon Hill. You can refile next session.','warn');}
  else{repNote(R,M.t,'Your bill on '+name+' died when formal sessions ended.','warn');}}

// run for the Senate: win, and you move chambers; lose, and you are out of office
function senateRun(M,R){const z=rTown(M,R);const sd=MA_DISTRICTS.find(d=>d.c==='Senate'&&d.t.some(([t])=>t===z.id));const p=clampv(0.3+R.approval*0.45+Math.min(0.12,R.delivered*0.04)+Math.min(0.1,(R.chest||0)*0.02)+(R.sig&&R.sig.result==='law'?0.06:0),0.1,0.9);
  if(!sd||rRnd(R)>=p){R.over={t:M.t,why:'You ran for the Senate and lost the primary. You gave up your House seat to run.'};repNote(R,M.t,R.over.why,'bad');rpaper(R,M.t,'House member falls short in Senate bid','');return;}
  const idx={};M.zones.forEach((zz,i)=>idx[zz.id]=i);const tot={};for(const x of MA_DISTRICTS)if(x.c==='Senate')for(const[t,s]of x.t)tot[t]=(tot[t]||0)+s;
  R.parts=sd.t.filter(([t])=>idx[t]!==undefined).map(([t,s])=>({zi:idx[t],id:t,share:Math.min(1,s/Math.max(1,tot[t]))})).filter(p=>p.share>=0.05);
  R.chamber='Senate';R.dist=sd.n;R.committee=null;R.chair=false;R.title='';R.trust=0.5;R.lean=districtLean(M,R.parts);R.term=Math.max(R.term,M.t-R.t0+24);
  repNote(R,M.t,'You won the Senate seat: the '+sd.n+' district. New chamber, new leader, and the committee seats start over.','good');rpaper(R,M.t,'Rep. wins open Senate seat',sd.n);}

function legisEpilogue(M,R){const f=R.flags||{},L=[];
  if(R.sig&&R.sig.result)L.push(R.sig.result==='law'?'Your bill on '+SIG[R.sig.k].name+' became law'+(R.sig.weak?', smaller than you wrote it':'')+'.':R.sig.result==='study'?'Your bill on '+SIG[R.sig.k].name+' ended in a study order.':'Your bill on '+SIG[R.sig.k].name+' died at the end of the session.');
  if(R.chair)L.push('You chaired '+(rCm(R)?rCm(R).name:'a committee')+(f.lad3==='vote'?', and gave the tenants’ bill its vote':f.lad3==='study'?', and sent the tenants’ bill to a study order':'')+'.');else if(f.lad2==='declined')L.push('You turned down a chair to vote with your district.');
  if(f.reb1==='in')L.push('You signed the reform letter'+(f.reb2?' and were moved to Tourism for it':'')+'.');
  if(f.lob==='filed')L.push('You took the towing industry’s money and filed their amendment.');else if(f.lob==='no')L.push('You turned down the steakhouse fundraiser.');
  if(f.xgov==='gov')L.push('You crossed leadership to stand with the governor'+(f.govVisit?', and she came to your district':'')+'.');
  if(f.reg==='vol')L.push('A woman your office helped became your best volunteer.');
  if(f.sen==='run')L.push(R.chamber==='Senate'?'You won the open Senate seat.':'You gave up your House seat to run for the Senate, and lost.');
  return L;}
if(typeof module!=='undefined'&&module.exports)Object.assign(module.exports,{LEGIS_SCENES,legisEpilogue,sigOdds});

// ---- more of the job: district cases, the press, labor and business, town meetings; and the Senate's own scenes ----
const rTn=(M,R,i)=>{const p=(R.parts||[])[i];return p?M.zones[p.zi].name:'';};
const rSen=R=>R.chamber==='Senate';
if(typeof RSCENES!=='undefined')RSCENES.push(
  {id:'n-case1',at:9,when:(M,R)=>rMon(M,R)>=4&&!R.flags.ncase,who:(M,R)=>'Dolores Pineda, a tenant in '+rTn(M,R,0),txt:(M,R)=>'“Our building was sold in the spring. The new owner filed to evict twelve families in one week, mine included. I’ve lived there nineteen years. Everyone says you can’t stop it. Can you?”',
    ch:[{l:'Call the new owner yourself',n:'No power to stop it; a call from you still counts',fx:(M,R)=>{rFl(M,R,'ncase','call');rApp(R,0.015);}},
      {l:'Get the families lawyers and help with back rent',n:'Slower and quieter; the court decides',fx:(M,R)=>{rFl(M,R,'ncase','legal');rApp(R,0.008);}},
      {l:'“It’s between you and the owner. My office can explain your rights.”',n:'Honest about the limits; it lands badly',fx:(M,R)=>{rFl(M,R,'ncase','none');rApp(R,-0.012);}}]},
  {id:'n-case2',pri:1,when:(M,R)=>R.flags.ncase&&!R.flags.ncase2&&rSince(M,R,'ncase')>=8,who:()=>'Dolores Pineda',txt:(M,R)=>R.flags.ncase==='call'?'“The owner slowed down after you called. Nine of the twelve families are still in the building. The other three are gone. A tenants’ group wants to change the law so this can’t happen in one week again.”':R.flags.ncase==='legal'?'“The lawyers bought us time. Most of us got a year; two families settled and left. A tenants’ group wants to change the law so this can’t happen in one week again.”':'“Eight of the twelve families are gone. I wrote to the paper about what happened, and about your office. A tenants’ group wants to change the law now. They asked me to ask you.”',
    ch:[{l:'File their bill and ask her to testify',n:'Leadership won’t move it this session; the district sees you try',fx:(M,R)=>{rFl(M,R,'ncase2','file');rApp(R,0.015);R.trust=clampv(R.trust-0.02,0,1);}},
      {l:'Co-sponsor someone else’s bill',n:'Your name on it, without the fight',fx:(M,R)=>{rFl(M,R,'ncase2','cosp');rApp(R,0.006);}},
      {l:'“I can’t carry this one.”',n:'She tells people what you said',fx:(M,R)=>{rFl(M,R,'ncase2','no');rApp(R,-0.01);}}]},
  {id:'n-roll',at:13,when:(M,R)=>rMon(M,R)>=10&&(R.votes||[]).length>=3&&!R.flags.nroll,who:()=>'A reporter from your district’s weekly',txt:(M,R)=>'“The roll call shows you missed the vote on the transportation bond last Thursday. Your calendar shows a fundraiser across town that evening. Readers will want to know why.”',
    ch:[{l:'“I made the wrong call. It won’t happen again.”',n:'A short story; it fades',fx:(M,R)=>{rFl(M,R,'nroll','own');rApp(R,-0.004);}},
      {l:'“The vote was moved up without notice.”',n:'Partly true; the paper checks',fx:(M,R)=>{rFl(M,R,'nroll','blame');rApp(R,-0.014);}},
      {l:'Post your attendance record online, every vote, from now on',n:'Voters like it; colleagues don’t',fx:(M,R)=>{rFl(M,R,'nroll','open');rApp(R,0.008);R.trust=clampv(R.trust-0.02,0,1);}}]},
  {id:'n-labor',at:15,when:(M,R)=>rMon(M,R)>=14&&!R.flags.nlabor,who:()=>'Two visitors, one after the other',txt:(M,R)=>'First, the president of a nurses’ and service workers’ local: “Paid leave should cover small employers too. Our members at the nursing homes can’t take a day.” Then the head of the '+(rTn(M,R,0)||'local')+' business association: “Half our members have five employees. One person out for twelve weeks closes a shop.” The bill comes up next week.',
    ch:[{l:'Vote with the workers',n:'Labor remembers at election time; the shops do too',fx:(M,R)=>{rFl(M,R,'nlabor','labor');rApp(R,0.008);}},
      {l:'Vote with the small businesses',n:'Leadership’s position, as it happens',fx:(M,R)=>{rFl(M,R,'nlabor','biz');R.trust=clampv(R.trust+0.03,0,1);rApp(R,-0.004);}},
      {l:'Offer an amendment: the state pays small shops for the temp',n:'Both sides call it a start; it costs the state money',fx:(M,R)=>{rFl(M,R,'nlabor','amend');rApp(R,0.004);R.trust=clampv(R.trust+0.01,0,1);}}]},
  {id:'n-town',at:19,when:(M,R)=>!rSen(R)&&rMon(M,R)>=18&&!R.flags.ntown,who:(M,R)=>'A resident at '+((R.parts||[]).length>1?rTn(M,R,1):rTn(M,R,0))+'’s public meeting',txt:(M,R)=>'“We see you at election time and on the news from Boston. Most of us couldn’t tell you what you’ve done for us. When do you come here when you’re not asking for votes?”',
    ch:[{l:'Promise office hours here every month',n:'One evening a month, for the rest of the term',fx:(M,R)=>{rFl(M,R,'ntown','monthly');rApp(R,0.014);}},
      {l:'Send a staffer to every meeting',n:'Someone is there; it isn’t you',fx:(M,R)=>{rFl(M,R,'ntown','staff');rApp(R,0.004);}},
      {l:'“I’m in Boston fighting for you. That’s the job.”',n:'Some agree; the room doesn’t',fx:(M,R)=>{rFl(M,R,'ntown','boston');R.trust=clampv(R.trust+0.01,0,1);rApp(R,-0.01);}}]},
  // the Senate: bigger districts, conference committees, Ways and Means
  {id:'s-conf',at:8,when:(M,R)=>rSen(R)&&rMon(M,R)>=8&&!R.flags.sconf,who:()=>'The Senate President’s chief of staff',txt:(M,R)=>'“The housing bond is going to conference: three senators, three representatives, behind closed doors. The President wants you in the room. The House version spends less and drops the tenant protections ours has. Can you hold our version, or get a deal?”',
    ch:[{l:'Hold the Senate version',n:'It may stall until July 31; the President notices either way',fx:(M,R)=>{rFl(M,R,'sconf','hold');rApp(R,0.01);R.trust=clampv(R.trust-0.02,0,1);}},
      {l:'Trade the tenant protections for more money',n:'A deal gets done; tenant groups feel sold out',fx:(M,R)=>{rFl(M,R,'sconf','deal');R.trust=clampv(R.trust+0.05,0,1);rApp(R,-0.006);}},
      {l:'Split it: keep the protections, accept the House’s total',n:'Less money, the rules you wanted',fx:(M,R)=>{rFl(M,R,'sconf','split');R.trust=clampv(R.trust+0.02,0,1);rApp(R,0.004);}}]},
  {id:'s-towns',at:12,when:(M,R)=>rSen(R)&&(R.parts||[]).length>=2&&rMon(M,R)>=12&&!R.flags.stowns,who:(M,R)=>'Two calls in one morning',txt:(M,R)=>'Leaders from '+rTn(M,R,0)+' and '+rTn(M,R,1)+' both called about the same state grant for a new health center. There’s money for one this year. Each says the other already got more than its share from you.',
    ch:[{l:'Back the larger town',n:'More voters there; the other town keeps score',fx:(M,R)=>{rFl(M,R,'stowns','big');rApp(R,0.004);}},
      {l:'Back the town that needs it more',n:'Harder to explain; easier to defend',fx:(M,R)=>{rFl(M,R,'stowns','need');rApp(R,0.008);}},
      {l:'Push to split it into two smaller centers',n:'Both lukewarm; the agency says it may cost more',fx:(M,R)=>{rFl(M,R,'stowns','split');rApp(R,0.002);R.trust=clampv(R.trust-0.01,0,1);}}]},
  {id:'s-wm',at:17,when:(M,R)=>rSen(R)&&rMon(M,R)>=16&&!R.flags.swm,who:()=>'A Ways and Means staffer',txt:(M,R)=>'“Budget debate starts Tuesday. Over a thousand amendments are filed. The chair can take one of yours into the bundle, if it’s modest. Pick the one you want to see in the budget.”',
    ch:[{l:'Money for a youth jobs program in the district',n:'Summer jobs for a few hundred teenagers',fx:(M,R)=>{rFl(M,R,'swm','jobs');rApp(R,0.01);}},
      {l:'Repairs at the district’s oldest school',n:'A ribbon-cutting in two years',fx:(M,R)=>{rFl(M,R,'swm','school');rApp(R,0.008);}},
      {l:'Skip the earmark; push a statewide amendment instead',n:'Likely to fail; reformers notice',fx:(M,R)=>{rFl(M,R,'swm','statewide');R.trust=clampv(R.trust-0.03,0,1);R.rebel=(R.rebel||0)+1;}}]});
