// ---- Boston today: play the mayor of Boston (strong-mayor charter, 13-member council) ----
// Real anchors (as of early 2026): the FY2026 budget ($4.8 billion) and the FY2027 recommended budget ($4.9 billion, +2.1%,
// BPS $1.73 billion, health insurance +17.5%, recurring local receipts down $41 million); the 2021 charter change (Question 1)
// that lets the council amend the budget (7 votes) and override a veto (9 of 13); the tax-shift home rule petition the
// state Senate voted down 33-5 in January 2026; Mass and Cass; BPS closures (about 46,800 students, down from 56,000 in 2017);
// police overtime above $100 million in 2024 and 2025; White Stadium; and the rent-control initiative the SJC kept off the
// 2026 ballot. The mayor you play and everyone you meet are invented.

// the real budget, so the panel starts at Boston's own numbers (FY2027 recommended; the split below the schools is estimated
// from the cabinet changes in the executive summary, and revenue from state aid and local receipts as published)
if(typeof HALL_REAL!=='undefined')HALL_REAL.boston={fy:'FY2027 recommended',total:4900,schools:1730,city:3170,reserveDraw:40,
  split:{safety:780,works:200,housing:250,admin:488,fixed:1452},rev:{levy:3523,aid:538,local:839},reserves:735,
  notes:['The FY2027 recommended budget is $4.9 billion, up 2.1%, the smallest increase since the Great Recession: $1.73 billion for the schools, health insurance up 17.5%, recurring local receipts down $41 million.']};

const BOS_SHARES={dem:0.397,rep:0.043,ind:0.552,lib:0.003,dsa:0,biz:0};// Boston registration, November 2024 (Elections Department)
const BOS_BLURB={
  dem:'The party of about four in ten Boston voters, and of nearly every elected official in the city. Protect the schools and services, back city workers, build affordable housing, and keep the bond rating.',
  rep:'Lower taxes, public safety, sound finances. Only about 4% of Boston voters are registered Republicans, and none sits on the council, but homeowners facing bigger tax bills are listening.',
  ind:'More than half of Boston voters are unenrolled in any party. No platform but competence: plowed streets, buses that come, honest numbers, promises kept.',
  lib:'Fewer rules and lower taxes: let people build, park, open a business and run a food truck without a year of permits.',
  dsa:'Housing as a right: rent stabilization, social housing, a bigger share of the levy on commercial property, and a budget the neighborhoods write.',
  biz:'Growth is the answer: fill the empty office towers, keep commercial taxes competitive, permit housing fast, and let new value on the rolls pay for services.'};

function bosRentOutcome(M,H){fl(M,H,'rent',H._rentWin?'won':'lost');if(H._rentWin){H.approval=clampv(H.approval+0.03,0,1);facBump(H,'dsa',8);facBump(H,'biz',-6);hallNote(H,M.t,'Rent stabilization became law.','good');}else hallNote(H,M.t,'Rent stabilization died at the State House.','warn');}
const BOSTON_ERA={id:'boston',place:'boston',head:'New mayor faces slowest budget growth since the Great Recession',year:2026,mon:0,date:'January 2026',title:'Boston today: the $4.9 billion city',diff:'Normal',
  role:{who:'mayor',title:'mayor',boss:'voters'},
  blurb:'Office towers worth less, homeowners’ tax bills climbing, a State House that said no, schools closing buildings, and police overtime past $100 million. Four years in the strongest mayor’s office in Massachusetts.',
  open:['Your first week as mayor, every meeting on the calendar is about the budget. Boston elected you for four years. Under the strong-mayor charter you write the budget and appoint the School Committee. The thirteen-member City Council (nine districts, four at-large) can move money between lines and add new ones, but since voters changed the charter in 2021 it can’t raise the total. You can veto its changes; nine votes override you.',
    'This year’s budget is $4.8 billion. Next year’s will grow about 2%, to roughly $4.9 billion, the least since the Great Recession. Health insurance for city workers is up more than 17%, the schools want $1.73 billion, and local receipts (excise, permits, interest) are expected to fall by $41 million.',
    'Property taxes are at the Proposition 2½ limit, and as downtown office towers lose value, more of the levy lands on homeowners, whose bills are up sharply again. Your plan to shift more of it onto commercial property for three years needed the Legislature’s permission. The House said yes. This month the Senate said no, 33 to 5.',
    'Beyond the budget: the tents are gone from Mass and Cass, but the crisis has spread into nearby neighborhoods. The schools have lost about 9,000 students since 2017 and are closing buildings. Police overtime passed $100 million again. And federal cuts could cost the Boston Housing Authority thousands of rental vouchers.',
    'The mayor you play is invented, and so is everyone you meet; the numbers and the history are real as of early 2026.']};
if(typeof ERAS!=='undefined')ERAS.push(BOSTON_ERA);
if(typeof CAST!=='undefined')CAST.boston={fin:'Nadia Farouk, the chief financial officer',sup:'Dr. Elena Ruiz, the superintendent of schools',chief:'Commissioner Ray Whitfield of the police department',rep:'Owen Tran of The Boston Ledger',plan:'Sofia Lam, the chief of planning',union:'Kevin Moriarty, president of the patrolmen’s union',health:'Dr. Ama Boateng of the Public Health Commission',srep:'Your city’s delegation at the State House'};

// what Boston changes after City Hall's usual start
function bostonSetup(M,H){H.cls.shift=1.75;H.cls.res0=0.66;// Boston taxes commercial property at the 175% maximum
  H.opt.resex=true;H.opt.cpa=true;H.resex0=true;H.cpa0=true;
  H.ngBase=0.021;// new growth: $78.1 million in FY2026 (2.3% of the levy, the lowest share in over a decade, per the Boston Municipal Research Bureau); a bit lower ahead as office values fall
  // the residential exemption at the 35% maximum; the CPA since 2016
  if(typeof facInit==='function'){facInit(H);bosAssign(H,M);}}
// the council's leanings: no Republicans; a progressive bloc, a moderate bloc, and the Democrats between
function bosAssign(H,M){const ds=H.board.filter(b=>/^District/.test(b.seat)),own=M&&typeof distOwners==='function'?ds.map(b=>[b,distOwners(M,H,b.i)]).sort((a,b)=>b[1]-a[1]):ds.map((b,i)=>[b,1-i/ds.length]);
  const byRank=['ind','biz','dem','dem','dem','dem','dsa','dsa','dsa'];own.forEach(([b,s],r)=>{b.owners=s;b.fac=byRank[Math.min(r,byRank.length-1)];});
  const at=['dem','dsa','ind','dem'];let k=0;for(const b of H.board)if(!/^District/.test(b.seat))b.fac=at[k++%at.length];}
// in a mayoral race, how the factions feel moves the vote (Boston's registration)
function bosElectShift(H){if(!H.fac)return 0;let s=0,w=0;for(const F of FACTIONS){const sh=(BOS_SHARES[F.k]||0)+F.clout*0.08;s+=sh*(H.fac[F.k].sup-50);w+=sh;}return clampv(s/w/250,-0.08,0.08);}
const bosCouncil=H=>'Council President '+H.board[0].name;
const bosMood=(H,d,facs)=>{for(const b of H.board)if(!facs||facs.includes(b.fac))b.trust=clampv((b.trust||0.5)+d,0,1);};

const BOS_SCENES=[
  // the tax shift
  {id:'bo-shift',era:'boston',at:1,who:H=>who(H,'fin'),txt:()=>'“The Senate vote was 33 to 5. Without the shift, the average single-family bill goes up again next January, maybe by $700. Downtown towers keep losing value, and every dollar they lose lands on homeowners. The Senate passed its own bill instead: cities may give rebates or credits in years residential taxes jump more than 10%, paid out of our own budget.”',
    ch:[{l:'Go back to the State House: the House is with us',n:'A long shot in the Senate; homeowners and the left approve; business doesn’t',fx:(M,H)=>{fl(M,H,'shift','lobby');H.pc=Math.max(0,H.pc-6);facBump(H,'dem',5);facBump(H,'dsa',6);facBump(H,'biz',-8);}},
      {l:'Take the Senate’s deal: credits for seniors and lower-income owners',n:'About $25 million a year from the budget; most groups accept it',fx:(M,H)=>{fl(M,H,'shift','credit');grow(H,'housing',25);H.approval=clampv(H.approval+0.02,0,1);facBump(H,'ind',5);facBump(H,'rep',3);facBump(H,'dsa',-3);}},
      {l:'Let it go and hold spending down instead',n:'Taxpayer groups and business approve; homeowners still pay more',fx:(M,H)=>{fl(M,H,'shift','hold');facBump(H,'biz',6);facBump(H,'rep',5);facBump(H,'lib',5);facBump(H,'dsa',-6);facBump(H,'dem',-3);}}]},
  {id:'bo-shift2',era:'boston',when:(M,H)=>H.flags.shift==='lobby'&&since(M,H,'shift')>=6,who:H=>who(H,'srep'),txt:(M,H)=>{H._shiftWin=H._shiftWin===undefined?hallRnd(H)<0.3:H._shiftWin;return H._shiftWin?'“It’s in the conference report. Three years of a higher commercial share, with a phase-down, and the Senate’s credit option for everyone else. Business groups are furious. The governor will sign it if you stand with her on the housing bill.”':'“The Senate won’t take it up. Leadership says if Boston gets an exception, every city will want one. They’ll give you the credit program and nothing more this session.”';},
    ch:[{l:'Take what’s on the table',n:'Win or lose, close the fight',fx:(M,H)=>{if(H._shiftWin){fl(M,H,'shift','won');H.cls.shift=Math.min(2,H.cls.shift+0.1);H.approval=clampv(H.approval+0.04,0,1);facBump(H,'biz',-10);facBump(H,'dem',6);facBump(H,'ind',4);hallNote(H,M.t,'The Legislature approved Boston’s temporary tax shift.','good');}else{fl(M,H,'shift','credit');grow(H,'housing',25);hallNote(H,M.t,'No tax shift this session; Boston adopted the Senate’s credit for seniors and lower-income owners.','warn');}}},
      {l:'Keep fighting into next session',n:'Political capital, and the business community’s patience',fx:(M,H)=>{fl(M,H,'shift',H._shiftWin?'won':'fight');H.pc=Math.max(0,H.pc-5);facBump(H,'biz',-6);facBump(H,'dsa',5);if(H._shiftWin){H.cls.shift=Math.min(2,H.cls.shift+0.1);hallNote(H,M.t,'The Legislature approved Boston’s temporary tax shift.','good');}}}]},
  // federal cuts and vouchers
  {id:'bo-fed',era:'boston',at:3,who:()=>'The administrator of the Boston Housing Authority',txt:()=>'“If the federal cuts go through as proposed, we may have to end thousands of rental vouchers. Those are families paying 30% of their income for an apartment that costs $3,000. Without the voucher, most of them can’t stay in Boston.”',
    ch:[{l:'Backfill with city vouchers, as many as we can',n:'$30 million a year; the left and Democrats approve; the budget tightens',fx:(M,H)=>{fl(M,H,'vouch','city');grow(H,'housing',30);facBump(H,'dsa',8);facBump(H,'dem',6);facBump(H,'rep',-4);}},
      {l:'Protect seniors and families with children first',n:'$12 million; triage, with a waiting list for the rest',fx:(M,H)=>{fl(M,H,'vouch','triage');grow(H,'housing',12);facBump(H,'dem',3);facBump(H,'ind',3);}},
      {l:'Ask the state and the philanthropies to step in',n:'No city money; maybe nobody does',fx:(M,H)=>{fl(M,H,'vouch','ask');facBump(H,'dsa',-6);facBump(H,'biz',3);}}]},
  {id:'bo-fed2',era:'boston',when:(M,H)=>H.flags.vouch==='ask'&&since(M,H,'vouch')>=8,who:H=>who(H,'rep'),txt:()=>'“I followed four families who lost their vouchers in the spring. Two moved in with relatives in Brockton and Lynn; one is in a shelter; one is still here, paying 70% of what they earn. What happened to the state and the foundations?”',
    ch:[{l:'Find the money now',n:'$18 million, mid-year',fx:(M,H)=>{fl(M,H,'vouch','late');grow(H,'housing',18);facBump(H,'dsa',4);}},
      {l:'“We can’t replace Washington.”',n:'True, and it will be quoted',fx:(M,H)=>{fl(M,H,'vouch','no');H.approval=clampv(H.approval-0.02,0,1);facBump(H,'dsa',-6);facBump(H,'dem',-4);}}]},
  // Mass and Cass
  {id:'bo-mc',era:'boston',at:5,who:H=>who(H,'health'),txt:()=>'“The tents have been gone from Mass and Cass for more than two years. The people haven’t. They’re in the South End, Newmarket and Nubian Square now, and the neighbors want arrests. My outreach teams say arrests send people away from treatment. The Long Island bridge would cost hundreds of millions and is still tied up in court with Quincy.”',
    ch:[{l:'More patrols, more civil commitments, no more open-air use',n:'Neighbors and the police union approve; providers warn people will hide',fx:(M,H)=>{fl(M,H,'mc','enforce');grow(H,'safety',10);H.q.safety+=2;facBump(H,'rep',8);facBump(H,'ind',4);facBump(H,'dsa',-8);}},
      {l:'A regional recovery campus, shared with neighboring cities',n:'$15 million a year to start; slow, and the neighbors must agree',fx:(M,H)=>{fl(M,H,'mc','campus');grow(H,'housing',15);facBump(H,'dem',5);facBump(H,'ind',3);}},
      {l:'Housing first: low-threshold units and outreach, not arrests',n:'$12 million; the left approves; the neighbors may not',fx:(M,H)=>{fl(M,H,'mc','housing');grow(H,'housing',12);facBump(H,'dsa',8);facBump(H,'rep',-6);facBump(H,'ind',-2);}}]},
  {id:'bo-mc2',where:'A South End sidewalk',era:'boston',when:(M,H)=>H.flags.mc==='enforce'&&since(M,H,'mc')>=7,who:()=>'A nurse from a South End street-medicine team',txt:()=>'“Arrests are up, the corners are clear, and our patients are under bridges and in stairwells where we can’t find them. We had three overdose deaths in a week in places we used to check every day.”',
    ch:[{l:'Pair the patrols with outreach and beds',n:'$8 million more',fx:(M,H)=>{fl(M,H,'mc','both');grow(H,'housing',8);facBump(H,'dem',4);facBump(H,'dsa',3);}},
      {l:'Stay the course; the neighborhoods asked for this',n:'The street-medicine teams go public',fx:(M,H)=>{fl(M,H,'mc','hard');facBump(H,'rep',4);facBump(H,'dsa',-6);H.approval=clampv(H.approval-0.01,0,1);}}]},
  {id:'bo-mc3',era:'boston',when:(M,H)=>(H.flags.mc==='housing'||H.flags.mc==='campus')&&since(M,H,'mc')>=9,who:()=>'The president of a South End neighborhood association',txt:(M,H)=>H.flags.mc==='campus'?'“The campus is still a plan, and two of the three cities you asked haven’t signed. Meanwhile there are needles in the tot lot. My neighbors want to know what happens this summer.”':'“The new units opened, and some people got off the street. Others are still sleeping in our doorways. We were promised this would get better. What happens this summer?”',
    ch:[{l:'Add patrols for the summer alongside the services',n:'$5 million; both sides grumble',fx:(M,H)=>{fl(M,H,'mc2','summer');grow(H,'safety',5);facBump(H,'ind',3);facBump(H,'rep',3);}},
      {l:'Hold the line: “Treatment takes time.”',n:'Neighborhood groups organize',fx:(M,H)=>{fl(M,H,'mc2','hold');facBump(H,'rep',-4);facBump(H,'ind',-3);facBump(H,'dsa',3);}}]},
  // the council's amendments (the 2021 charter change)
  {id:'bo-amend',era:'boston',when:(M,H)=>!!H.adoptedLast&&M.t-H.adoptedLast.t<=2&&M.t-H.t0>=3&&!H.flags['amend'+H.adoptedLast.t],who:H=>bosCouncil(H),txt:()=>'“The council passed your budget twelve to one, with amendments: $12 million moved out of transportation and the police overtime line, into rental vouchers, right to counsel, youth jobs and senior programs. The total doesn’t change. Your chief financial officer says some of it means layoffs. It’s your veto, and our nine votes if we want to override it.”',
    ch:[{l:'Sign it as amended',n:'The council’s trust rises; overtime will run over again',fx:(M,H)=>{fl(M,H,'amend'+H.adoptedLast.t,'sign');fl(M,H,'amend','sign');grow(H,'housing',12);grow(H,'works',-6);grow(H,'safety',-6);bosMood(H,0.06);facBump(H,'dsa',6);facBump(H,'dem',3);}},
      {l:'Veto the cuts to overtime and transportation',n:'Nine votes override you; the council may find them',fx:(M,H)=>{fl(M,H,'amend'+H.adoptedLast.t,'veto');fl(M,H,'amend','veto');const pro=H.board.filter(b=>b.fac==='dsa'||b.fac==='dem').length;const over=hallRnd(H)<(pro>=9?0.6:0.3);if(over){grow(H,'housing',12);grow(H,'works',-6);grow(H,'safety',-6);bosMood(H,-0.08);hallNote(H,M.t,'The council overrode your veto, 9 to 4.','bad');H.approval=clampv(H.approval-0.02,0,1);}else{bosMood(H,-0.04,['dsa']);hallNote(H,M.t,'Your veto stood: the override fell short of nine votes.','info');facBump(H,'rep',4);facBump(H,'biz',4);}}},
      {l:'Keep the youth jobs and vouchers; veto the rest',n:'A split decision; most councillors can live with it',fx:(M,H)=>{fl(M,H,'amend'+H.adoptedLast.t,'split');fl(M,H,'amend','split');grow(H,'housing',6);grow(H,'safety',-3);grow(H,'works',-3);bosMood(H,0.02);facBump(H,'ind',3);}}]},
  // the schools
  {id:'bo-bps',era:'boston',at:8,who:H=>who(H,'sup'),txt:()=>'“We have about 46,800 students, down from 56,000 in 2017, in buildings meant for far more. The School Committee closed three more schools in December. To reach 95 buildings by 2030 I need the next round: four elementary schools in Dorchester and Roxbury, merged into two. Every one of them has families who will fight it.”',
    ch:[{l:'Back the next round, with new buildings for the merged schools',n:'Savings later; the state’s building authority helps pay; parents march',fx:(M,H)=>{fl(M,H,'bps','close');grow(H,'schools',-15);H.q.schools+=1;facBump(H,'ind',4);facBump(H,'biz',3);facBump(H,'dsa',-5);facBump(H,'dem',-3);H.approval=clampv(H.approval-0.02,0,1);}},
      {l:'Pause: no more closures until every family has a better school to go to',n:'About $15 million a year in half-empty buildings',fx:(M,H)=>{fl(M,H,'bps','pause');facBump(H,'dem',4);facBump(H,'dsa',4);facBump(H,'rep',-4);}},
      {l:'Let the School Committee decide; you stay out of it',n:'They’re your appointees: everyone knows that',fx:(M,H)=>{fl(M,H,'bps','hands');H.pc=Math.max(0,H.pc-2);facBump(H,'ind',-3);}}]},
  {id:'bo-bps2',era:'boston',when:(M,H)=>H.flags.bps==='close'&&since(M,H,'bps')>=10,who:()=>'A parent from one of the merged schools',txt:()=>'“The new school is fine. The bus isn’t: my daughter’s ride went from ten minutes to forty, and it was late eleven days in September. You said the merger would mean better schools. It means earlier alarms.”',
    ch:[{l:'Fix the routes, whatever it costs',n:'$6 million for buses and monitors',fx:(M,H)=>{fl(M,H,'bps2','bus');grow(H,'schools',6);H.q.schools+=1;facBump(H,'dem',3);}},
      {l:'Give it a year to settle',n:'Parents remember',fx:(M,H)=>{fl(M,H,'bps2','wait');H.approval=clampv(H.approval-0.01,0,1);}}]},
  // police overtime
  {id:'bo-ot',era:'boston',at:12,who:H=>who(H,'chief'),txt:()=>'“Overtime was $101.7 million last year, the second year past $100 million. We’ve lost more than 200 positions in five years, so we fill minimum shifts with mandatory overtime. Every budget sets aside far less than we spend, and then we spend it anyway.”',
    ch:[{l:'Budget the real cost, even if the headline says “police budget up 25%”',n:'Honest numbers; independents approve; the left calls it a giveaway',fx:(M,H)=>{fl(M,H,'ot','real');grow(H,'safety',35);facBump(H,'ind',6);facBump(H,'rep',4);facBump(H,'dsa',-6);}},
      {l:'Hire two academy classes and civilianize the details',n:'$20 million now; overtime falls in a few years, if the union agrees',fx:(M,H)=>{fl(M,H,'ot','hire');grow(H,'safety',20);H.q.safety+=2;facBump(H,'ind',3);facBump(H,'dem',2);}},
      {l:'Cap overtime and make the department live within it',n:'Savings on paper; shifts go short; the union fights',fx:(M,H)=>{fl(M,H,'ot','cap');grow(H,'safety',-10);H.q.safety-=3;facBump(H,'dsa',5);facBump(H,'lib',3);facBump(H,'rep',-5);}}]},
  {id:'bo-ot2',era:'boston',when:(M,H)=>(H.flags.ot==='hire'||H.flags.ot==='cap')&&since(M,H,'ot')>=8,who:H=>who(H,'union'),txt:(M,H)=>H.flags.ot==='cap'?'“My members worked a double during the blizzard and got told the overtime line was empty. Two districts ran short on a Saturday night. The contract expires in June. We’ll remember.”':'“Civilian flaggers at construction sites, fine. But that detail money was part of how my members paid their mortgages. If you want peace on the contract, it has to show up somewhere else.”',
    ch:[{l:'Settle the contract with a raise',n:'$15 million a year',fx:(M,H)=>{fl(M,H,'ot2','settle');grow(H,'safety',15);facBump(H,'rep',3);facBump(H,'dsa',-3);}},
      {l:'Go to arbitration',n:'Cheaper now; risky later',fx:(M,H)=>{fl(M,H,'ot2','arb');H.pc=Math.max(0,H.pc-4);if(hallRnd(H)<0.5){grow(H,'safety',20);hallNote(H,M.t,'The arbitrator awarded the patrolmen more than you offered.','warn');}}}]},
  // White Stadium
  {id:'bo-white',era:'boston',at:7,who:H=>who(H,'rep'),txt:()=>'“The Supreme Judicial Court just ruled for the city on White Stadium. Construction can go ahead for a summer 2027 opening. The city’s share is about $135 million, for a stadium the high school teams share with a pro soccer team. The park’s defenders lost in court but not in Franklin Park. Is the price still right?”',
    ch:[{l:'Finish it: the schools get a real stadium',n:'Cost overruns are the city’s risk',fx:(M,H)=>{fl(M,H,'white','build');H.spend.fixed+=8;H.need.fixed+=8;facBump(H,'biz',4);facBump(H,'dsa',-3);if(hallRnd(H)<0.4){H.spend.fixed+=4;H.need.fixed+=4;hallNote(H,M.t,'White Stadium’s budget grew; the city covers the overrun.','warn');}}},
      {l:'Reopen the deal: the team pays more, or the city builds less',n:'Delay, and the team’s patience',fx:(M,H)=>{fl(M,H,'white','renego');H.pc=Math.max(0,H.pc-4);facBump(H,'dsa',4);facBump(H,'ind',3);facBump(H,'biz',-4);}}]},
  // flooding
  {id:'bo-flood',era:'boston',at:16,who:H=>who(H,'plan'),txt:()=>'“A king tide and a storm surge put water on Border Street in East Boston and into the Charlestown Navy Yard again. The flood maps say this is the ordinary future, not the exception. A raised waterfront park and berm would protect both neighborhoods, if we borrow for it and if the federal grant comes through.”',
    ch:[{l:'Borrow for the berms and the raised parks now',n:'Debt service grows by about $12 million a year',fx:(M,H)=>{fl(M,H,'flood','build');H.spend.fixed+=12;H.need.fixed+=12;H.q.works+=3;facBump(H,'dem',4);facBump(H,'ind',3);facBump(H,'rep',-3);}},
      {l:'A flood-resilience zoning overlay: new buildings must build higher',n:'No city money; developers object',fx:(M,H)=>{fl(M,H,'flood','zone');facBump(H,'biz',-5);facBump(H,'dsa',2);H.q.works+=1;}},
      {l:'Wait for the federal grant',n:'Washington is cutting climate grants',fx:(M,H)=>{fl(M,H,'flood','wait');}}]},
  {id:'bo-flood2',where:'Border Street, East Boston',era:'boston',when:(M,H)=>H.flags.flood==='wait'&&since(M,H,'flood')>=10,who:()=>'An East Boston tenant organizer',txt:()=>'“The grant never came. Last month’s storm flooded twenty basements on our street, and three families in basement units lost everything. Our landlords got insurance. We got a flyer.”',
    ch:[{l:'Start the berm with city money',n:'$12 million a year in debt service',fx:(M,H)=>{fl(M,H,'flood','late');H.spend.fixed+=12;H.need.fixed+=12;H.q.works+=2;}},
      {l:'Emergency relief for the families, and keep waiting',n:'$2 million',fx:(M,H)=>{fl(M,H,'flood','relief');grow(H,'housing',2);facBump(H,'dsa',-3);}}]},
  // empty offices
  {id:'bo-office',era:'boston',at:19,who:()=>'A developer with two half-empty office towers downtown',txt:()=>'“The tower at 60% occupancy is worth half what it was in 2019. Converting the top floors to apartments works only with a deep, long tax break. Extend the conversion program and I can start next spring. Without it, I hand the keys to the bank.”',
    ch:[{l:'Extend and widen the conversion tax break',n:'Less tax per building; more homes downtown; values stop falling',fx:(M,H)=>{fl(M,H,'office','extend');H.growthBonus=(H.growthBonus||0)+20;facBump(H,'biz',8);facBump(H,'lib',4);facBump(H,'dsa',-4);}},
      {l:'Extend it, but require 20% of the units to be affordable',n:'Fewer conversions; the ones that happen house more people',fx:(M,H)=>{fl(M,H,'office','afford');H.growthBonus=(H.growthBonus||0)+8;H.builtAff=(H.builtAff||0)+40;facBump(H,'dem',4);facBump(H,'dsa',4);facBump(H,'biz',-3);}},
      {l:'Let it expire: no more breaks for downtown landlords',n:'Commercial values keep sliding',fx:(M,H)=>{fl(M,H,'office','end');H.rev.levy=Math.max(H.rev.levy*0.995,H.rev.levy-15);facBump(H,'dsa',6);facBump(H,'biz',-8);}}]},
  // rent stabilization
  {id:'bo-rent',era:'boston',when:(M,H)=>M.t-H.t0>=6&&(M.t-1)%12>=6&&!H.flags.rent,who:()=>'An organizer with a tenants’ coalition',txt:()=>'“The Supreme Judicial Court threw rent control off the ballot over one exemption: a technicality. We had the signatures. The governor and the developers say they’d talk about a compromise in the Legislature. Will you file a home rule petition for Boston, or lead the push for a statewide law?”',
    ch:[{l:'File a Boston home rule petition for rent stabilization',n:'The left and tenants approve; landlords and business organize against you',fx:(M,H)=>{fl(M,H,'rent','petition');H.pc=Math.max(0,H.pc-5);facBump(H,'dsa',10);facBump(H,'dem',3);facBump(H,'biz',-10);facBump(H,'rep',-5);facBump(H,'lib',-6);}},
      {l:'Back a statewide compromise: a cap with an exemption for new buildings',n:'Something might actually pass; nobody is thrilled',fx:(M,H)=>{fl(M,H,'rent','compromise');facBump(H,'dem',5);facBump(H,'ind',3);facBump(H,'dsa',-2);facBump(H,'biz',-3);}},
      {l:'Stay out of it: build more instead',n:'Business approves; tenants feel abandoned',fx:(M,H)=>{fl(M,H,'rent','build');facBump(H,'biz',6);facBump(H,'lib',4);facBump(H,'dsa',-10);}}]},
  {id:'bo-rent2',era:'boston',when:(M,H)=>(H.flags.rent==='petition'||H.flags.rent==='compromise')&&since(M,H,'rent')>=10,who:H=>who(H,'srep'),txt:(M,H)=>{H._rentWin=H._rentWin===undefined?hallRnd(H)<(H.flags.rent==='compromise'?0.45:0.15):H._rentWin;return H._rentWin?'“It passed: increases capped at inflation, with a ceiling, and an exemption for buildings less than fifteen years old. Landlord groups say they’ll sue. Tenants say the cap is too high. Your phone is going to ring.”':'“It died in committee. Leadership wouldn’t bring it to the floor in an election year. The tenant groups are already collecting signatures again, and they want you on the first page.”';},
    ch:[{l:'Stay out front: defend it in court, or sign the next petition',n:'Tenant groups count on you; landlords notice',fx:(M,H)=>{bosRentOutcome(M,H);facBump(H,'dsa',3);facBump(H,'biz',-3);}},
      {l:'Step back and let others carry it from here',n:'Quieter; the tenant groups notice',fx:(M,H)=>{bosRentOutcome(M,H);facBump(H,'dsa',-3);}}]},
  // bus and bike lanes
  {id:'bo-lanes',era:'boston',at:10,who:()=>'The head of an invented neighborhood business association',txt:()=>'“The new separated bike lane on our main street took forty parking spaces. Two of my members say sales are down 20%. The cyclists say the street is finally safe. We want the lane moved to a side street, and three councillors are with us.”',
    ch:[{l:'Keep the lane, add loading zones and short-term parking nearby',n:'A compromise; neither side is happy yet',fx:(M,H)=>{fl(M,H,'lanes','keep');grow(H,'works',1);facBump(H,'ind',2);facBump(H,'biz',-2);}},
      {l:'Move it to the side street',n:'Business approves; safety advocates protest at City Hall',fx:(M,H)=>{fl(M,H,'lanes','move');facBump(H,'biz',5);facBump(H,'rep',3);facBump(H,'dsa',-4);facBump(H,'dem',-2);}},
      {l:'Keep it and build the rest of the network faster',n:'The climate and safety crowd cheers; more fights ahead',fx:(M,H)=>{fl(M,H,'lanes','more');grow(H,'works',4);facBump(H,'dsa',5);facBump(H,'dem',3);facBump(H,'biz',-5);facBump(H,'rep',-4);}}]}];
if(typeof SCENES!=='undefined')for(const s of BOS_SCENES)SCENES.push(s);
if(typeof STORY_ARCS!=='undefined')STORY_ARCS.boston=[['The tax shift',[['bo-shift','The Senate said no'],['bo-shift2','The conference report']]],
  ['Washington’s cuts',[['bo-fed','The vouchers'],['bo-fed2','Four families']]],
  ['Mass and Cass',[['bo-mc','The crisis spreads'],['bo-mc2','Under the bridges'],['bo-mc3','The summer']]],
  ['The council’s power',[['bo-amend','Amendments and the veto']]],
  ['The schools',[['bo-bps','The next round of closures'],['bo-bps2','The bus']]],
  ['Police overtime',[['bo-ot','$101.7 million'],['bo-ot2','The contract']]],
  ['White Stadium',[['bo-white','The court rules']]],
  ['The harbor rises',[['bo-flood','King tide'],['bo-flood2','Basement units']]],
  ['Downtown',[['bo-office','Empty towers']]],
  ['Rent',[['bo-rent','Off the ballot'],['bo-rent2','At the State House']]],
  ['Streets',[['bo-lanes','The bike lane']]]];

function bostonEpilogue(M,H){const f=H.flags||{},L=[];
  if(f.shift==='won')L.push('The Legislature let Boston shift more of the levy onto commercial property for three years; homeowners got a reprieve and business never forgot.');
  else if(f.shift==='credit')L.push('Boston paid for tax credits for seniors and lower-income owners out of its own budget; the shift never came.');
  else if(f.shift==='hold')L.push('You dropped the tax shift and held spending down; homeowners kept paying more as office values fell.');
  else if(f.shift==='fight'||f.shift==='lobby')L.push('The tax shift stayed stuck in the Senate for your whole term.');
  if(f.vouch==='city'||f.vouch==='late')L.push('City vouchers kept families housed when federal ones ended.');else if(f.vouch==='no')L.push('Families who lost federal vouchers left Boston.');
  if(f.mc==='enforce'||f.mc==='hard')L.push('Mass and Cass was policed hard; the corners cleared and the crisis moved out of sight.');else if(f.mc==='campus')L.push('You pushed a regional recovery campus'+(f.mc2==='summer'?' and added summer patrols while it was built':'')+'.');else if(f.mc==='housing'||f.mc==='both')L.push('Low-threshold housing and outreach became the city’s answer at Mass and Cass.');
  if(f.amend==='sign')L.push('You signed the council’s amendments: the 2021 charter change worked as its authors hoped.');else if(f.amend==='veto')L.push('You vetoed the council’s amendments and tested the nine-vote override.');
  if(f.bps==='close')L.push('BPS closed and merged more schools on its way to 95 buildings.');else if(f.bps==='pause')L.push('You paused school closures and paid to keep half-empty buildings open.');
  if(f.ot==='real')L.push('For the first time, the police budget showed what overtime really cost.');else if(f.ot==='hire')L.push('Two academy classes graduated and civilians took over the construction details.');else if(f.ot==='cap')L.push('You capped police overtime'+(f.ot2==='arb'?' and took the patrolmen to arbitration':'')+'.');
  if(f.white==='build')L.push('White Stadium opened for the high school teams and a pro soccer club.');
  if(f.flood==='build'||f.flood==='late')L.push('Berms and raised parks began to protect East Boston and Charlestown from the harbor.');
  if(f.office==='extend'||f.office==='afford')L.push('Empty office floors downtown became apartments'+(f.office==='afford'?', one in five of them affordable':'')+'.');
  if(f.rent==='won')L.push('Rent stabilization became law.');else if(f.rent==='petition'||f.rent==='lost')L.push('You put Boston behind rent stabilization; the State House said no.');
  return L;}
// play it: Boston on the Greater Boston map, every bus and train
function bostonRun(){if(typeof CHAL!=='undefined'&&CHAL){CHAL=null;renderChal();}if(typeof CITY!=='undefined'&&CITY&&CITY.on)setCity(false);place='gb';$('s-place').value=place;sizeMult=typeof deviceSize==='function'?Math.min(1,deviceSize()/2.5):1;$('s-size').value='1';
  say('Building Greater Boston: this takes a few seconds…');setTimeout(()=>{reset();syncControls();const zi=A.M.zones.findIndex(z=>z.id==='boston');if(zi<0)return;hallRun(zi,{era:'boston'});},40);}
if(typeof document!=='undefined')document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-bos-start]');if(t)bostonRun();});
if(typeof module!=='undefined'&&module.exports)Object.assign(module.exports,{BOSTON_ERA,BOS_SCENES,BOS_SHARES,bostonSetup,bostonEpilogue,bosElectShift});
