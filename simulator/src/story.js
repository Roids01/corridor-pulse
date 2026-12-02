// ===== Stories: Chelsea through its turning points, played at today's scale =====
// Each era puts you in the job that existed then, opens with what really happened, and sends people to your office.
// Facts in the openings and the history are real (sources in the README); the people who talk to you are invented,
// and so is everything they say. Real organizations appear only with their public missions.

const ERAS=[
  {id:'present',head:'New manager inherits $272 million budget, $4.5 million gap',year:2026,mon:0,date:'January 2026',title:'Today: the $272 million budget',diff:'Normal',role:null,
    blurb:'Fixed costs growing faster than the levy, 350 fewer students, federal grants running out, and a city that wants to grow without pushing anyone out. Four years to prove the numbers can work.',
    open:['On your first morning as Chelsea’s city manager, the budget binder is already on your desk. You write it. The eleven-member council that hired you (eight district seats, three at-large) can cut it but not add to it.',
      'The draft comes to $272.4 million: $156.2 million for the schools, $116.1 million for everything else, and $4.5 million drawn from reserves to make it balance. Health insurance is up a million dollars, charter tuition $2.6 million, the regional vocational school $1.8 million. Enrollment fell by nearly 350 students, so state school aid will barely move. Federal grants for food aid, legal help and public health are ending one by one.',
      'Property taxes can grow 2.5% a year plus new growth, and the levy is already at its limit. New buildings are the way out, and every one of them is a fight over displacement, parking and air quality.',
      'And you won’t be deciding alone. The people who run the food pantry, build the affordable homes and fight for cleaner air will be at every hearing. So will shop owners, the city’s unions and the congregations that hold neighborhoods together. Each has something it needs from this budget, and residents will be watching whom you listen to.']},
  {id:'1908',head:'FIRE LEVELS HALF OF CHELSEA; 18,000 HOMELESS',year:1908,mon:3,date:'Sunday, April 12, 1908',title:'After the Great Fire',diff:'Hard',role:{who:'board',title:'chair of the Board of Control',boss:'the Governor and the voters'},orgs:'1908',
    blurb:'A fire destroys nearly half the city and leaves 18,000 people homeless. The state suspends the mayor and puts you in charge. Rebuild, and win back self-government.',
    open:['The ruins are still smoking. The fire started at a rag shop near the Everett line and burned for a day. Nearly half of Chelsea is gone, and some 18,000 people, 56% of the city, have no home.',
      'In May the Legislature suspends the mayor and the board of aldermen and creates a five-member Board of Control, appointed by the Governor, to run the city while it rebuilds. You chair it. In 1912 the voters will decide whether to take their own government back. Earn it.',
      'Played at today’s scale: today’s households, prices and budget, with 1908’s disaster. Half the city’s homes are gone.']},
  {id:'1973',head:'Fire destroys 18 blocks; 1,100 homeless, 600 jobless',year:1973,mon:9,date:'Sunday, October 14, 1973',title:'The fire of 1973',diff:'Hard',role:{who:'mayor',title:'mayor',boss:'voters'},orgs:'1973',
    blurb:'Wind-driven fire takes 18 blocks of the Rag Shop district, fought by 1,200 firefighters from 111 departments. You’re the mayor, with an election two years out.',
    open:['At 3:56 in the afternoon the first alarm sounds in the Rag Shop district: old wooden buildings, junk yards, machine shops. Winds gust toward 100 miles an hour, and the water mains can’t keep up.',
      'By night 1,200 firefighters from 111 departments are on the lines. The fire consumes 18 blocks, more than 300 buildings. Over 1,100 people are homeless and 600 are out of work. The Governor asks President Nixon to declare a federal disaster.',
      'The cleanup is yours, and so is the blame if it goes wrong. Rebuild the district, keep the jobs, and win re-election in two years.']},
  {id:'1991',head:'Chelsea $9.5 million in the red; state weighs receiver',year:1991,mon:5,date:'June 1991',title:'Receivership',diff:'Hard',role:{who:'mayor',title:'mayor',boss:'voters'},scenario:'1991',orgs:'1991',
    blurb:'A $9.5 million hole, a quarter of city workers facing layoff, an override just voted down. The state is weighing a receiver. Keep the city out of it.',
    open:['Years of bad bookkeeping have caught up with Chelsea. The books are $9.5 million short, about a quarter of the city’s own budget, and a quarter of city workers face layoffs.',
      'Voters just rejected a $2 million Proposition 2½ override. At the State House, two options are on the table: annexation by Boston, or a state-appointed receiver with power over every budget and contract.',
      'In real life the receiver arrived on September 11, 1991, and the office of mayor was abolished. This is played at today’s scale. Can you keep it from happening?']},
  {id:'1995',head:'Receivership ends; new charter takes effect',year:1995,mon:7,date:'August 1995',title:'The first city manager',diff:'Normal',role:null,orgs:'1991',
    blurb:'Receivership ends with a new charter: an eleven-member council and an appointed manager. No reserves, no trust. Make the new government work.',
    open:['The receiver’s staff is packing up after four years. Under a new charter, power passes to an eleven-member city council and to you, Chelsea’s first appointed city manager.',
      'The books balance now, barely, and there are no reserves to speak of. The council is new, the voters are wary, and the state is watching to see whether Chelsea can govern itself.',
      'Rebuild reserves to at least 5% of the budget, keep the council behind you, and don’t let the state come back.']},
  {id:'2020',head:'Chelsea leads state in COVID-19 cases',year:2020,mon:2,date:'March 2020',title:'The pandemic',diff:'Hard',role:null,shock:'covid',
    blurb:'Within weeks Chelsea has the highest infection rate in Massachusetts. Food lines stretch for blocks. Federal money comes, but late and short.',
    open:['The virus is finding the cities where people can’t work from home: Chelsea’s cooks, cleaners, warehouse workers and hospital staff.',
      'By the end of April Chelsea has 1,965 cases, 5,217 per 100,000 people, by far the highest rate in the state; Brockton is next at 2,784. Casa Unida’s food line stretches for blocks, and the National Guard helps hand out boxes.',
      'Relief money from Washington will come, but the federal formula shortchanges Chelsea; in 2021 the state sends an extra $28.5 million to make up for it. Keep people housed and fed until it arrives.']}];
function eraOf(H){return ERAS.find(e=>e.id===(H&&H.era))||ERAS[0];}
function hallDate(H,t){const e=eraOf(H),mo=(t-1)%12,y=e.year+Math.floor((t-1)/12)-Math.floor((H.t0-1)/12);return MON3[mo]+' '+y;}
const MON3=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

// organizations of other eras (Chelsea): who you deal with when there's no Shoreline Justice Collective yet
const ERA_ORGS={
  '1908':[{id:'relief',name:'The Chelsea Relief Committee',kind:'Volunteers',role:'services',what:'Churches, synagogues and volunteers feeding and sheltering the burned-out families in tents and halls.',cares:{housing:1.5,services:2},power:0.7,grant:true},
    {id:'builders',name:'Builders and contractors',kind:'Business',role:'devs',what:'They want to rebuild fast and cheap, in wood if the city allows it.',cares:{upzone:2,tax:0.6},power:0.6},
    {id:'board',name:'The Board of Trade',kind:'Business',role:'biz',what:'Merchants and manufacturers: get the factories and Broadway open again; keep taxes down.',cares:{tax:1.5,roads:1},power:0.6},
    {id:'labor',name:'City workers and teachers',kind:'Union',role:'unions',what:'Police, firemen, teachers and laborers, many of them burned out too.',cares:{schools:1.2,safety:1.2},power:0.5}],
  '1973':[{id:'relief',name:'Church and neighborhood relief',kind:'Volunteers',role:'services',what:'Parishes and neighborhood groups taking in families the fire left homeless.',cares:{housing:1.5,services:2},power:0.6,grant:true},
    {id:'tenants',name:'Tenant groups',kind:'Advocates',role:'housing',what:'They want the burned district rebuilt with homes working families can afford.',cares:{housing:2},power:0.5,grant:true},
    {id:'renewal',name:'Urban-renewal developers',kind:'Business',role:'devs',what:'Federal renewal money is on offer for whoever clears and rebuilds the district.',cares:{upzone:2,tax:0.6},power:0.6},
    {id:'port',name:'The rag shops and the waterfront',kind:'Business',role:'industry',what:'Junk dealers, rag shops and waterfront industry: hundreds of jobs, and the fire risk that came with them.',cares:{jobs:1.5,roads:1,tax:1},power:0.6},
    {id:'labor',name:'City and school unions',kind:'Union',role:'unions',what:'Firefighters, police, teachers and city workers.',cares:{schools:1.2,safety:1.2},power:0.6}],
  '1991':[{id:'colab',name:'Casa Unida',kind:'Nonprofit',role:'services',what:'A young community group: immigrant and tenant organizing, youth programs, a voice for the city’s new Latino majority.',cares:{housing:1.5,jobs:1.2,services:2},power:0.6,grant:true},
    {id:'tnd',name:'Two Rivers Community Builders',kind:'Nonprofit',role:'housing',what:'A community development corporation building affordable homes.',cares:{housing:2,upzone:0.8},power:0.5,grant:true},
    {id:'chamber',name:'Broadway businesses',kind:'Business',role:'biz',what:'Merchants watching taxes and the city’s reputation.',cares:{tax:1.5,roads:1},power:0.5},
    {id:'port',name:'Waterfront industry',kind:'Business',role:'industry',what:'Produce markets, oil terminals and salt piles on the creek: jobs and tax base.',cares:{jobs:1.5,roads:1,tax:1},power:0.6},
    {id:'unions',name:'City and school unions',kind:'Union',role:'unions',what:'Facing layoffs of a quarter of the workforce.',cares:{schools:1.2,safety:1.2},power:0.8}]};
// events that couldn't happen in an era
const EVENT_ERAS={heatoil:['present','2020','1995','1991'],lanes:['present','2020'],mbtacut:['present','2020','1991','1995','1973'],fare:['present','2020','1991','1995','1973'],charter:['present','2020','1995'],
  fedcut:['present','2020','1991','1995'],statecut:['present','2020','1995'],growth:['present','2020'],insurance:['present','2020','1995'],bridge:['present','2020','1991','1995','1973'],fuel:['present','2020','1991','1995','1973'],pandemic:['2020'],contract:['present','2020','1991','1995','1973'],
  waterfront:['present','2020','1991','1995','1973'],closing:['present','2020','1991','1995','1973','1908'],sale:['present','2020','1991','1995','1973']};
function eventAllowed(H,id){const ok=EVENT_ERAS[id];return!ok||ok.includes(H.era||'present');}

// ---- people who come to your office ----
const CAST={
  present:{fin:'Rosa Méndez, the finance director',sup:'Dr. Alan Chu, the school superintendent',chief:'Chief Dana Kowalski of the fire department',rep:'Luis Ortega of The Chelsea Ledger',plan:'Teresa Ng, the planning director',union:'Mike Brennan, president of the firefighters’ union',health:'Maria Santos, the public health director',srep:'Your state representative'},
  '2020':{fin:'Rosa Méndez, the finance director',sup:'Dr. Alan Chu, the school superintendent',chief:'Maria Santos, the public health director',rep:'Luis Ortega of The Chelsea Ledger'},
  '1995':{fin:'Frank DiNapoli, the finance director the receiver hired',sup:'the school superintendent',chief:'the fire chief',rep:'a reporter from The Chelsea Ledger'},
  '1991':{fin:'Frank DiNapoli, the city auditor',sup:'the school superintendent',chief:'the police chief',rep:'a reporter from The Chelsea Ledger'},
  '1973':{fin:'Joseph Sullivan, the city treasurer',sup:'the school superintendent',chief:'a deputy fire chief',rep:'a reporter from The Chelsea Ledger'},
  '1908':{fin:'Walter Kaplan, secretary to the Board',sup:'the superintendent of schools',chief:'the fire chief',rep:'a reporter from The Chelsea Gazette'}};
function who(H,k){return(H&&H.castOv&&H.castOv[k])||(CAST[H.era]||CAST.present)[k]||CAST.present[k];}
// story flags remember when they were set, so later scenes can follow from earlier choices
function fl(M,H,k,v){H.flags[k]=v;(H.ft=H.ft||{})[k]=M.t;}
function since(M,H,k){return H.ft&&H.ft[k]!==undefined?M.t-H.ft[k]:-1;}
const grow=(H,k,amt)=>{H.spend[k]+=amt;H.need[k]+=amt;};
// scenes: {id, at (months after start) or when(M,H), who, txt, ch:[{l,n,fx,flag}]}
function chLabel(s,H,i){return(s.chFor&&s.chFor[H.era]&&s.chFor[H.era][i])||s.ch[i].l;}
// the first visit of every game: each era's finance officer, in their own words
function welcomeLine(H){const r=fmtM(H.reserves);switch(H.era){
  case'1908':return'“The relief committee is feeding thousands from the armory, and the insurance men are still counting what they owe. The city has '+r+' in hand. Every dollar that goes to tents is a dollar that doesn’t go to streets and water mains. The Board meets Tuesday.”';
  case'1973':return'“Those buildings were paying taxes last week. Now they’re ash, and the tax base burned with them. Reserves are '+r+'. Before the aldermen talk about rebuilding, they’ll want to know who pays the overtime for a hundred fire departments.”';
  case'1995':return'“I stayed on from the receiver’s team, so I’ll tell you what I told him. Reserves are '+r+', close to nothing for a city this size. The council meets Monday, and every one of them campaigned on bringing something back.”';
  case'2020':return'“Forget the budget we drafted in January. Meals tax, hotel tax, parking fines: they’re all falling off a cliff. Reserves are '+r+'. Whatever we spend this spring, we may not see again until Washington acts.”';
  case'boston':return'“The budget goes to the council in April. Reserves are '+r+', healthy by any standard. But fixed costs are growing faster than the levy, and new growth is the weakest it has been in a decade. Somebody’s priority won’t make it into this budget, and all thirteen councillors will want to know whose.”';}
  return'“Before the council meets, you should know where we stand. Reserves are '+r+'. Fixed costs will rise about 6.5% next year, and the levy can rise only 2.5%. Every budget from here is about what we stop doing.”';}
const SCENES=[
  // ---- everyone, any era ----
  {id:'welcome',at:0,notEra:['1991'],who:H=>who(H,'fin'),txt:(M,H)=>welcomeLine(H),
    ch:[{l:'“Show me where the money goes. I want to find savings before I ask for more.”',n:'Your finance director trusts you more',fx:(M,H)=>{fl(M,H,'thrifty',1);}},
      {l:'“Then we make the case for more revenue. People will pay for services they can see.”',n:'Sets you up for a fight over taxes',fx:(M,H)=>{fl(M,H,'revenue',1);}}],
    chFor:{'1908':['“Show me every account. Nothing gets paid for twice.”','“Then we raise the rate. People will pay to see the city rebuilt.”'],
      '1973':['“Show me where the money goes before we ask anyone for more.”','“We raise what we must here, and we go to Washington for the rest.”'],
      '1995':['“Then we save before we spend. Show me where.”','“People need to see the city work again. We make the case for what it costs.”'],
      '2020':['“Track every dollar. When the federal money comes, we need receipts.”','“Spend what it takes now. We’ll make the case for help later.”']}},
  {id:'reporter1',when:(M,H)=>H.lastVote&&M.t-H.lastVote.t<=1&&!H.flags.rep1,who:H=>who(H,'rep'),txt:(M,H)=>'“The budget passed '+(H.lastVote.amended?'after the council cut it':'as you sent it')+'. Residents want to know: will their taxes go up, and what are they getting for it?”',
    ch:[{l:'“Yes, a little. Here’s exactly what it pays for.”',n:'Honest; some readers grumble',fx:(M,H)=>{H.flags.rep1='candid';fxBuzz(H,0.02);}},
      {l:'“We held the line on taxes as much as the law and our costs allow.”',n:'Reassuring; if services slip, it will be remembered',fx:(M,H)=>{H.flags.rep1='spin';fxBuzz(H,0.03);}},
      {l:'“No comment until the tax rate is set.”',n:'Safe and forgettable',fx:(M,H)=>{H.flags.rep1='quiet';}}]},
  {id:'reporter2',when:(M,H)=>H.flags.rep1==='spin'&&DEPTS.some(d=>H.q[d.k]<H.q0[d.k]-5)&&!H.flags.rep2,who:H=>who(H,'rep'),txt:(M,H)=>'“Last year you said you were holding the line. Since then '+DEPTS.filter(d=>H.q[d.k]<H.q0[d.k]-5).map(d=>d.name.toLowerCase()).join(' and ')+' have slipped. Readers are asking whether the line you held was theirs.”',
    ch:[{l:'“I was wrong about how fast costs would rise. Here’s the plan.”',n:'Owning it costs less than dodging',fx:(M,H)=>{H.flags.rep2=1;fxBuzz(H,-0.02);}},
      {l:'“The state and the MBTA are the reason. Ask them.”',n:'Partly true; readers notice the dodge',fx:(M,H)=>{H.flags.rep2=1;fxBuzz(H,-0.05);}}]},
  {id:'grudge',when:(M,H)=>H.board.some(b=>(b.mem||[]).some(m=>m.kind==='grudge'&&M.t-m.t<3))&&!H.flags['gr'+Math.floor(M.t/12)],who:(H,M)=>{const b=H.board.find(b=>(b.mem||[]).some(m=>m.kind==='grudge'&&M.t-m.t<3));return'Councillor '+b.name+' ('+b.seat+')';},
    txt:(M,H)=>{const b=H.board.find(b=>(b.mem||[]).some(m=>m.kind==='grudge'&&M.t-m.t<3)),W=seatWhole(H,b);return'“You made me a promise, and you broke it. '+(W?'Voters all over the '+W:'People in my district')+' saw me vote for your budget and got nothing. Why should I trust you on the next one?”';},
    ch:[{l:'“You’re right. It’s in next year’s budget, first line.”',n:'They’ll hold you to it',fx:(M,H)=>{H.flags['gr'+Math.floor(M.t/12)]=1;const b=H.board.find(b=>(b.mem||[]).some(m=>m.kind==='grudge'));if(b){b.trust=clampv(b.trust+0.1,0,1);remember(b,M.t,'promise','You promised to make it right next year');}}},
      {l:'“The money wasn’t there. I won’t pretend otherwise.”',n:'Honest; the grudge stays',fx:(M,H)=>{H.flags['gr'+Math.floor(M.t/12)]=1;}}]},
  {id:'reserves',when:(M,H)=>{const tot=DEPTS.reduce((s,d)=>s+H.spend[d.k],H.spend.fixed);return H.reserves<0.02*tot&&!H.flags.resWarn&&M.t-H.t0>4;},who:H=>who(H,'fin'),txt:(M,H)=>'“We’re nearly out of reserves. If anything goes wrong this year (a storm, an arbitration award, a state aid cut) we won’t be able to pay for it. The rating agencies will notice, and so will the Division of Local Services.”',
    ch:[{l:'“Then next year we rebuild them, even if it hurts.”',n:'A promise to yourself',fx:(M,H)=>{H.flags.resWarn=1;H.flags.rebuild=1;if(typeof promise==='function')promise(M,H,'reserves');}},
      {l:'“We’ll manage. Services come first.”',n:'A gamble',fx:(M,H)=>{H.flags.resWarn=1;}}]},
  {id:'schools',when:(M,H)=>H.sc&&H.sc.mood<-0.2&&!H.flags.sup,who:H=>who(H,'sup'),txt:(M,H)=>'“The school committee voted the cuts your budget forced: larger classes, fewer aides, no summer program. I wanted you to hear it from me. The families will hear it from their kids.”',
    ch:[{l:'“I’ll find you money mid-year from reserves.”',n:'Costs reserves; schools steady',fx:(M,H)=>{H.flags.sup=1;const a=S$(H,1.5);fxRes(H,a);H.spend.schools+=a;}},
      {l:'“Next year. I can’t this year.”',n:'Families notice',fx:(M,H)=>{H.flags.sup=1;fxBuzz(H,-0.03);}}]},
  {id:'orgVisit',when:(M,H)=>H.orgs&&H.orgs.some(o=>o.rel<0.25)&&!H.flags.orgV,who:(H)=>{const o=H.orgs.slice().sort((a,b)=>a.rel-b.rel)[0];return'An organizer from '+orgDef(H,o.id).name;},
    txt:(M,H)=>{const o=H.orgs.slice().sort((a,b)=>a.rel-b.rel)[0];return'“We’ve been at every hearing. We asked for '+(o.ask||'a seat at the table').replace(/^./,c=>c.toLowerCase())+'. You haven’t answered. Our members vote, and they talk to their neighbors.”';},
    ch:[{l:'“Come to my office next week. Bring your numbers.”',n:'A real meeting mends things a little',fx:(M,H)=>{H.flags.orgV=1;const o=H.orgs.slice().sort((a,b)=>a.rel-b.rel)[0];fxOrg(H,o.id,0.12);}},
      {l:'“I hear you. The budget is the budget.”',n:'They’ll organize against you',fx:(M,H)=>{H.flags.orgV=1;const o=H.orgs.slice().sort((a,b)=>a.rel-b.rel)[0];fxOrg(H,o.id,-0.05);fxBuzz(H,-0.02);}}]},
  // ---- today: four arcs that branch on what you choose ----
  // the fire department (the FY2027 budget really takes staffing from 98 to 108, after 14 large fires in 2024 and the loss of Engine 4)
  {id:'e1',era:'present',at:2,who:H=>who(H,'chief'),txt:()=>'“Fourteen large fires in 2024. With 98 firefighters I can’t staff every company on every shift, and Engine 4 sat empty more nights than it ran. The budget gets me to 108. I need to know those ten jobs are real, not just this year.”',
    ch:[{l:'“They’re real. All ten go in the city budget.”',n:'Safety improves; fixed costs grow for good',fx:(M,H)=>{fl(M,H,'engine','full');grow(H,'safety',S$(H,1.2));H.q.safety+=1.5;fxOrg(H,'unions',0.15);promise(M,H,'firefighters');/* the promise lands now; the coverage arrives as the new hires finish the academy */H.later.push({id:'q',k:'safety',v:1.5,t:M.t+3},{id:'q',k:'safety',v:3,t:M.t+7,txt:'The ten new firefighters finished the academy and joined their companies. Engine 4 is staffed every night now.'});}},
      {l:'“Apply for a federal SAFER grant. It pays for three years.”',n:'Free now; in three years the city pays',fx:(M,H)=>{fl(M,H,'engine','safer');H.q.safety+=1;H.later.push({id:'q',k:'safety',v:4,t:M.t+8,txt:'The federal SAFER grant came through and the new firefighters joined their companies. The grant runs three years; then the city pays.'});}},
      {l:'“Five this year, five next year.”',n:'Half the cost now; half the coverage',fx:(M,H)=>{fl(M,H,'engine','half');grow(H,'safety',S$(H,0.6));H.q.safety+=0.5;H.later.push({id:'q',k:'safety',v:1.5,t:M.t+7,txt:'Five new firefighters finished the academy and joined their companies.'});}}]},
  {id:'e2',era:'present',when:(M,H)=>H.flags.engine==='half'&&since(M,H,'engine')>=8,who:H=>who(H,'chief'),txt:()=>'“A three-decker fire off Broadway last night. Everyone got out. But the second engine came from Everett, eleven minutes after the first. Residents are asking why the city is hiring slower than it promised.”',
    ch:[{l:'“Hire the other five now, from reserves.”',n:'Coverage now; reserves down',fx:(M,H)=>{fl(M,H,'engine','full');fxRes(H,S$(H,0.6));grow(H,'safety',S$(H,0.6));H.q.safety+=4;fxBuzz(H,0.02);}},
      {l:'“We stick to the plan. Next July.”',n:'Defensible; not popular this week',fx:(M,H)=>{fl(M,H,'engine','half2');fxBuzz(H,-0.04);}}]},
  {id:'e3',era:'present',when:(M,H)=>H.flags.engine==='full'&&since(M,H,'engine')>=12,who:H=>who(H,'union'),txt:()=>'“The new members are on the trucks. Now we want it in the contract: four on every engine, every shift. Without it, the next manager cuts us back to 98 the first bad year.”',
    ch:[{l:'Agree to the minimum-staffing clause',n:'Locks the staffing in; the city can’t flex it later',fx:(M,H)=>{fl(M,H,'manning',1);H.spend.fixed+=S$(H,0.4);fxOrg(H,'unions',0.2);}},
      {l:'“Staffing is management’s call. Not in the contract.”',n:'Flexibility kept; the union heads to arbitration',fx:(M,H)=>{fl(M,H,'manning',0);fxOrg(H,'unions',-0.2);H.later.push({t:M.t+8,id:'appeal'});}}]},
  {id:'e4',pri:1,era:'present',when:(M,H)=>H.flags.engine==='safer'&&since(M,H,'engine')>=30,who:H=>who(H,'fin'),txt:(M,H)=>'“The SAFER grant ends in June. From July, ten firefighters are ours to pay: '+fmtM(S$(H,1.2))+' a year, forever. This is the cliff we signed up for.”',
    ch:[{l:'Keep them on the city budget',n:'Coverage stays; fixed costs jump',fx:(M,H)=>{fl(M,H,'cliffFire','keep');grow(H,'safety',S$(H,1.2));}},
      {l:'Let retirements bring the number down',n:'Saves money slowly; the union fights it',fx:(M,H)=>{fl(M,H,'cliffFire','attrit');H.q.safety-=4;fxOrg(H,'unions',-0.25);}},
      {l:'Apply for a second SAFER round',n:'Sometimes granted; often not',fx:(M,H)=>{const ok=hallRnd(H)<0.35;fl(M,H,'cliffFire',ok?'again':'denied');if(!ok){grow(H,'safety',S$(H,1.2));hallNote(H,M.t,'FEMA turned down the second SAFER application; the positions moved onto the city budget.','warn');}else hallNote(H,M.t,'FEMA awarded a second SAFER grant: three more years.','good');}}]},
  // schools and enrollment (Chelsea really lost nearly 350 students in a year)
  {id:'s1',era:'present',at:9,who:H=>who(H,'sup'),txt:()=>'“We lost nearly 350 students last year, and the state formula follows students. Two of our elementary schools are now at about two-thirds capacity. The school committee will take its cue from you.”',
    ch:[{l:'“Merge the two schools next fall.”',n:'Saves money; two neighborhoods lose a school',fx:(M,H)=>{fl(M,H,'school','merge');H.need.schools*=0.975;H.spend.schools*=0.975;H.q.schools-=2;fxOrg(H,'unions',-0.1);}},
      {l:'“Keep every school open. I’ll push the State House for help.”',n:'The gap stays; the lobbying starts',fx:(M,H)=>{fl(M,H,'school','lobby');promise(M,H,'stateHouse');}},
      {l:'“A commission of parents and teachers decides by next year.”',n:'Slower; the decision will stick',fx:(M,H)=>{fl(M,H,'school','study');fxBuzz(H,0.01);}}]},
  {id:'s2',where:'Public comment',era:'present',when:(M,H)=>H.flags.school==='merge'&&since(M,H,'school')>=3,who:()=>'A parent from the school slated to close',txt:()=>'“My son walks four blocks to school. Next year it’s a mile and a half, across Broadway, with two little ones. We weren’t asked. We were told.”',
    ch:[{l:'“I’m sorry. The merger stands, and we’ll run a bus.”',n:'Savings stay; the bus costs a little',fx:(M,H)=>{fl(M,H,'school','merged');grow(H,'schools',S$(H,0.2));fxBuzz(H,-0.03);}},
      {l:'“You’re right that you weren’t asked. We’ll pause it a year and ask.”',n:'Trust repaired; the savings vanish',fx:(M,H)=>{fl(M,H,'school','study');H.need.schools/=0.975;H.spend.schools/=0.975;fxBuzz(H,0.03);for(const b of H.board)b.trust=clampv(b.trust-0.02,0,1);}}]},
  {id:'s3',pri:1,era:'present',when:(M,H)=>H.flags.school==='lobby'&&since(M,H,'school')>=5&&(M.t-1)%12>=3&&(M.t-1)%12<=5,who:H=>who(H,'srep'),txt:()=>'“The House budget is on the floor. I can file an amendment for districts losing students, but leadership has its own list. If you stand next to the Speaker on the housing bill, I think our amendment ends up in the consolidated package. If not, I’ll still fight for it.”',
    ch:[{l:'“I’ll stand with the Speaker.”',n:'Likely money; a favor owed at the State House',fx:(M,H)=>{fl(M,H,'school','deal');H.rev.aid+=S$(H,1.0);hallNote(H,M.t,'The House budget included enrollment-loss aid for districts like Chelsea.','good');}},
      {l:'“Fight for it on the merits.”',n:'Maybe',fx:(M,H)=>{const ok=hallRnd(H)<0.4;fl(M,H,'school',ok?'won':'lost');if(ok){H.rev.aid+=S$(H,0.6);hallNote(H,M.t,'The amendment survived conference: a smaller sum for districts losing students.','good');}else hallNote(H,M.t,'The amendment died in the consolidated package.','warn');}}]},
  {id:'s4',era:'present',when:(M,H)=>H.flags.school==='study'&&since(M,H,'school')>=10,who:H=>who(H,'sup'),txt:()=>'“The commission’s report is in. Merge the two schools in two years, into one new building, with the state’s School Building Authority paying most of the cost. Parents on the commission signed it.”',
    ch:[{l:'Accept it and apply to the School Building Authority',n:'Debt for the city’s share; a new school in the end',fx:(M,H)=>{fl(M,H,'school','msba');H.spend.fixed+=S$(H,0.5);H.q.schools+=4;fxBuzz(H,0.03);}},
      {l:'Shelve it for now',n:'No debt; the commission feels ignored',fx:(M,H)=>{fl(M,H,'school','shelved');fxBuzz(H,-0.03);}}]},
  // federal money running out (pandemic-era money must be spent by the end of 2026)
  {id:'f1',era:'present',at:5,who:H=>who(H,'fin'),txt:()=>'“The last of the federal pandemic money has to be spent by December. It pays for two public-health nurses, a rental-help caseworker and a food-card program. In January it’s gone, and the people using them won’t be.”',
    ch:[{l:'Move the nurses and the caseworker into the city budget',n:'Services continue; the budget grows',fx:(M,H)=>{fl(M,H,'cliff','absorb');promise(M,H,'nurses');grow(H,'housing',S$(H,0.6));H.q.housing+=3;}},
      {l:'Fund Casa Unida and Two Rivers to carry the programs',n:'Cheaper; the nonprofits take on the work',fx:(M,H)=>{fl(M,H,'cliff','partner');fxRes(H,S$(H,0.5));fxOrg(H,'colab',0.15);fxOrg(H,'tnd',0.1);}},
      {l:'Let them end. The city can’t replace Washington.',n:'No cost; people notice',fx:(M,H)=>{fl(M,H,'cliff','end');fxBuzz(H,-0.03);M.zones[H.z].evictHelp=Math.min(1.25,(M.zones[H.z].evictHelp||1)*1.1);}}]},
  {id:'f2',era:'present',when:(M,H)=>H.flags.cliff==='partner'&&since(M,H,'cliff')>=8,who:()=>'A program director from Casa Unida',txt:()=>'“We took on the rental-help cases. The calls doubled when the federal money ended everywhere at once. Either we hire two more caseworkers or we start a waiting list.”',
    ch:[{l:'A second-year grant for two caseworkers',n:'No waiting list; reserves down',fx:(M,H)=>{fl(M,H,'cliff','partner2');fxRes(H,S$(H,0.3));fxOrg(H,'colab',0.15);M.zones[H.z].evictHelp=Math.max(0.6,(M.zones[H.z].evictHelp||1)*0.85);}},
      {l:'Help them apply for the state’s RAFT money instead',n:'Free to the city; slower',fx:(M,H)=>{fl(M,H,'cliff','raft');fxOrg(H,'colab',0.03);}}]},
  {id:'f3',era:'present',when:(M,H)=>H.flags.cliff==='end'&&since(M,H,'cliff')>=6,who:H=>who(H,'rep'),txt:()=>'“I talked to families who lost the food card in January. One mother told me she skips lunch so her kids don’t. What do you say to her?”',
    ch:[{l:'“That I made a hard call, and I’d like to hear from her.”',n:'Honest; readers respect it',fx:(M,H)=>{fl(M,H,'cliffPress','own');fxBuzz(H,0.01);}},
      {l:'“That Washington ended the money, not City Hall.”',n:'True; it sounds like a dodge',fx:(M,H)=>{fl(M,H,'cliffPress','blame');fxBuzz(H,-0.03);}}]},
  // growth near the Silver Line
  {id:'g1',era:'present',at:12,who:H=>who(H,'plan'),txt:()=>'“The land along the Silver Line could take a lot more homes than today’s zoning allows. New buildings are the only thing that raises the levy limit beyond 2.5%. But every rezoning here is a fight over rents next door, trucks and air.”',
    ch:[{l:'Rezone with 20% affordable and a community-benefits process',n:'Slower, fewer homes; the groups at the table',fx:(M,H)=>{fl(M,H,'growth','cba');promise(M,H,'community');fxOrg(H,'tnd',0.15);fxOrg(H,'greenroots',0.1);fxOrg(H,'devs',-0.05);H.later.push({t:M.t+20,id:'units',n:260,aff:52});H.growthBonus=(H.growthBonus||0)+S$(H,0.9);}},
      {l:'Rezone by right: builders who meet the rules can build',n:'Fast and more; a fight at every hearing',fx:(M,H)=>{fl(M,H,'growth','fast');fxOrg(H,'devs',0.25);fxOrg(H,'colab',-0.1);H.later.push({t:M.t+14,id:'units',n:400});H.growthBonus=(H.growthBonus||0)+S$(H,1.5);}},
      {l:'Hold off for now',n:'No fight; no new growth',fx:(M,H)=>{fl(M,H,'growth','hold');fxOrg(H,'devs',-0.2);}}]},
  {id:'g2',era:'present',when:(M,H)=>H.flags.growth==='cba'&&since(M,H,'growth')>=7,who:()=>'An organizer from Shoreline Justice Collective',txt:()=>'“The first project wants a waiver to run its trucks down a residential street for two years of construction. The neighbors say no. You said the community would have a real say. This is the test.”',
    ch:[{l:'No waiver: the trucks use the industrial route',n:'Construction slows; the promise holds',fx:(M,H)=>{fl(M,H,'growth','cba-kept');fxOrg(H,'greenroots',0.15);fxOrg(H,'devs',-0.1);H.env+=2;}},
      {l:'A waiver with limited hours and air monitors',n:'A compromise both sides grumble about',fx:(M,H)=>{fl(M,H,'growth','cba-split');fxOrg(H,'greenroots',-0.05);fxOrg(H,'devs',0.05);}}]},
  {id:'g3',where:'Public comment',era:'present',when:(M,H)=>H.flags.growth==='fast'&&since(M,H,'growth')>=9,who:()=>'A tenant from a building near the new construction',txt:()=>'“Our building sold last month. The new owner says rents go up 30% when our leases end. We’ve been here eleven years. Is this what the rezoning was for?”',
    ch:[{l:'Put city money in so Two Rivers can buy the building',n:'Forty homes stay affordable; reserves down',fx:(M,H)=>{fl(M,H,'tenants','buy');fxRes(H,S$(H,1.5));H.builtAff+=40;fxOrg(H,'tnd',0.2);fxOrg(H,'colab',0.1);}},
      {l:'File a home-rule petition giving tenants the first right to buy',n:'Needs the Legislature; it may never come',fx:(M,H)=>{fl(M,H,'tenants','topa');fxOrg(H,'colab',0.15);hallNote(H,M.t,'The council sent a tenant right-of-first-refusal petition to the State House. Similar bills have stalled there for years.','info');}},
      {l:'“The market will add supply. Rents will settle.”',n:'Developers agree; tenants don’t',fx:(M,H)=>{fl(M,H,'tenants','market');fxOrg(H,'colab',-0.15);fxBuzz(H,-0.03);}}]},
  {id:'g4',era:'present',when:(M,H)=>H.flags.growth==='hold'&&since(M,H,'growth')>=12,who:H=>who(H,'fin'),txt:(M,H)=>'“New growth added almost nothing to the levy limit this year. Fixed costs grew three times faster than the levy. Without buildings, the only other door is an override, and the last time Chelsea asked, in 1991, voters said no.”',
    ch:[{l:'“Bring the rezoning back, with the groups at the table.”',n:'A second chance at growth',fx:(M,H)=>{fl(M,H,'growth','cba');fxOrg(H,'tnd',0.1);H.later.push({t:M.t+20,id:'units',n:220,aff:44});H.growthBonus=(H.growthBonus||0)+S$(H,0.7);}},
      {l:'“Then we prepare an override, the first since 1991.”',n:'A campaign; voters decide',fx:(M,H)=>{fl(M,H,'revenue',2);fxBuzz(H,-0.01);}}]},
  {id:'w2',era:'present',when:(M,H)=>H.flags.revenue&&M.t-H.t0>=16&&!H.flags.w2,who:H=>'Council President '+presOf(H).name,txt:()=>'“You’ve talked about revenue since your first week. Chelsea voters turned down the last Proposition 2½ override, in 1991. If you’re going to try again, the council needs a year to sell it, and a clear list of what it buys.”',
    ch:[{l:'“Next spring. Schools and firefighters, nothing else.”',n:'Voters like a short list',fx:(M,H)=>{fl(M,H,'w2','plan');H.ovrBoost=0.06;}},
      {l:'“Not yet. I want growth to carry us first.”',n:'The idea waits',fx:(M,H)=>{fl(M,H,'w2','wait');}}]},
  // ---- 1908 ----
  {id:'f08a',era:'1908',at:0,who:()=>'The Governor’s secretary',txt:()=>'“The Board of Control has every power the mayor and aldermen had, and the Legislature’s confidence. The insurance companies are already arguing about what they owe. What do you rebuild first?”',
    ch:[{l:'Homes first: tents now, houses by winter',n:'Families come back; the tax base waits',fx:(M,H)=>{H.flags.first='homes';rebuildPlan(M,H,10);fxOrg(H,'relief',0.15);}},
      {l:'Factories and Broadway first: jobs bring people back',n:'Faster revenue; families wait longer',fx:(M,H)=>{H.flags.first='jobs';rebuildPlan(M,H,18);fxOrg(H,'board',0.2);H.rev.local+=S$(H,2);}}]},
  {id:'f08b',era:'1908',at:2,who:()=>'The secretary of the Board of Trade',txt:()=>'“The builders want to put up wood again. It’s half the price and twice as fast. Brick and fire walls will take years and cost a fortune.”',
    ch:[{l:'Require brick and fire walls in the burned district',n:'Slower and costlier; it won’t burn again',fx:(M,H)=>{H.flags.code='brick';fxRes(H,S$(H,3));fxOrg(H,'builders',-0.2);H.q.safety+=6;}},
      {l:'Allow wood, as before',n:'Fast and cheap; the risk comes back',fx:(M,H)=>{H.flags.code='wood';fxOrg(H,'builders',0.2);H.q.safety-=4;rebuildPlan(M,H,-4);}}]},
  {id:'f08c',era:'1908',at:30,who:()=>'A delegation of citizens',txt:(M,H)=>'“The Board has run this city for '+(['','a year','two years','three years','four years'][Math.round((M.t-H.t0)/12)]||'years')+'. We want our own government back. Will you support the referendum?”',
    ch:[{l:'“Yes. The city is ready.”',n:'Your record will decide it',fx:(M,H)=>{H.flags.ref='support';fxBuzz(H,0.05);}},
      {l:'“Not yet. The work isn’t finished.”',n:'They may vote anyway',fx:(M,H)=>{H.flags.ref='delay';fxBuzz(H,-0.06);}}]},
  {id:'f08d',era:'1908',when:(M,H)=>H.flags.code==='wood'&&since(M,H,'code')>=14,who:H=>who(H,'chief'),txt:()=>'“A stove fire in one of the new wooden blocks on Second Street. It took four houses before we stopped it. The insurers are writing to say what they’ll charge to cover wood.”',
    ch:[{l:'Require brick from now on',n:'Too late for some; right for the rest',fx:(M,H)=>{fl(M,H,'code','brick-late');fxRes(H,S$(H,1.5));H.q.safety+=4;fxOrg(H,'builders',-0.1);}},
      {l:'Keep the rules; buy more hose and horses',n:'Cheaper; the insurers raise rates',fx:(M,H)=>{fl(M,H,'code','wood2');grow(H,'safety',S$(H,0.4));fxBuzz(H,-0.04);}}]},
  {id:'f08e',era:'1908',when:(M,H)=>H.flags.code==='brick'&&since(M,H,'code')>=8,who:()=>'A delegation of builders',txt:()=>'“Brick costs twice what wood does, and families are still in tents and halls. Let us build wood outside the burned district, or help pay for the brick.”',
    ch:[{l:'The city pays part of the difference',n:'Faster rebuilding; the treasury pays',fx:(M,H)=>{fl(M,H,'brick','subsidy');fxRes(H,S$(H,2));rebuildPlan(M,H,6);fxOrg(H,'builders',0.2);}},
      {l:'Brick everywhere, no help',n:'Slower; the rule holds',fx:(M,H)=>{fl(M,H,'brick','firm');fxOrg(H,'builders',-0.1);fxOrg(H,'relief',-0.05);}}]},
  {id:'f08f',era:'1908',when:(M,H)=>H.flags.first==='jobs'&&since(M,H,'first')>=6&&(M.t-1)%12>=9,who:()=>'The Chelsea Relief Committee',txt:()=>'“Winter is coming and three hundred families are still in tents on the Highlands. The factories are open; the homes are not.”',
    ch:[{l:'Build temporary barracks before the snow',n:'Costly; no one freezes',fx:(M,H)=>{fl(M,H,'winter','barracks');fxRes(H,S$(H,1));fxOrg(H,'relief',0.2);fxBuzz(H,0.04);}},
      {l:'Ask Boston and the churches to take them in',n:'Free; families scatter',fx:(M,H)=>{fl(M,H,'winter','scatter');fxBuzz(H,-0.05);fxOrg(H,'relief',-0.1);}}]},
  // ---- 1973 ----
  {id:'f73a',era:'1973',at:0,who:H=>who(H,'chief'),txt:()=>'“We lost 18 blocks. If the mains had held, we’d have lost two. Every company in the region came, and half of them couldn’t talk to each other: no common radio channel. It will happen again unless the city fixes the water and the radios.”',
    ch:[{l:'Bond for new water mains and a regional radio system',n:'Expensive now; safer for decades',fx:(M,H)=>{H.flags.mains=1;H.spend.fixed+=S$(H,1.2);H.q.safety+=8;}},
      {l:'Patch what burned; ask the state to pay for the rest',n:'Cheap; the next fire is someone else’s problem',fx:(M,H)=>{H.flags.mains=0;H.q.safety-=3;}}]},
  {id:'f73b',era:'1973',at:3,who:()=>'A federal urban-renewal official',txt:()=>'“The disaster declaration means renewal money. You can clear the burned district for new industry and offices, or for housing. Not both: the plan has to pick.”',
    ch:[{l:'Industry and offices: bring the jobs back',n:'Jobs and tax base; fewer homes',fx:(M,H)=>{H.flags.renew='jobs';fxOrg(H,'renewal',0.2);fxOrg(H,'tenants',-0.15);H.rev.local+=S$(H,2.5);}},
      {l:'Homes: replace what the families lost',n:'Families stay; less revenue',fx:(M,H)=>{H.flags.renew='homes';fxOrg(H,'tenants',0.2);fxOrg(H,'renewal',-0.1);rebuildPlan(M,H,8);H.builtAff+=Math.round(300*H.gscale);}}]},
  {id:'f73c',era:'1973',when:(M,H)=>H.flags.renew==='jobs'&&since(M,H,'renew')>=12,who:()=>'A tenant organizer',txt:()=>'“The renewal plan cleared our blocks for a produce market and warehouses. The families who lived there are in Revere and Everett now. Where do they come home to?”',
    ch:[{l:'Set aside city land for family housing',n:'A few homes; tenants pleased',fx:(M,H)=>{fl(M,H,'renew2','homes');H.builtAff+=Math.round(80*H.gscale);fxOrg(H,'tenants',0.2);fxRes(H,S$(H,1));}},
      {l:'“The jobs are how they come home.”',n:'The market district grows',fx:(M,H)=>{fl(M,H,'renew2','jobs');H.rev.local+=S$(H,0.6);fxOrg(H,'tenants',-0.15);}}]},
  {id:'f73d',era:'1973',when:(M,H)=>H.flags.mains===0&&since(M,H,'mains')>=18,who:H=>who(H,'chief'),txt:()=>'“A warehouse fire in the market district last night. Pressure dropped on the old mains again; we held it to one building, barely. The state never paid for the pipes.”',
    ch:[{l:'Bond for the water mains now',n:'Expensive; finally done',fx:(M,H)=>{fl(M,H,'mains',2);H.spend.fixed+=S$(H,1.2);H.q.safety+=6;}},
      {l:'Go back to the State House',n:'Maybe this time',fx:(M,H)=>{const ok=hallRnd(H)<0.4;fl(M,H,'mains',ok?3:-1);if(ok){H.q.safety+=6;hallNote(H,M.t,'The Legislature funded new water mains for the burned district.','good');}else hallNote(H,M.t,'The State House said no again.','warn');}}]},
  // ---- 1991 / 1995 ----
  {id:'r91a',era:'1991',at:0,who:H=>who(H,'fin'),txt:()=>'“I’ve been through the books. There are bills nobody recorded and revenues nobody collected. Even if every department takes a 10% cut, we’re short. The state wants a plan by September.”',
    ch:[{l:'Lay off a quarter of city workers now',n:'Balances the books; services collapse',fx:(M,H)=>{for(const d of DEPTS){H.spend[d.k]*=0.85;}fxOrg(H,'unions',-0.4);H.flags.layoffs=1;}},
      {l:'Ask voters for the override again, smaller',n:'A second try often passes',fx:(M,H)=>{H.flags.retry=1;}},
      {l:'Go to the State House and ask for a loan',n:'Money with strings: an overseer',fx:(M,H)=>{hallAsk(M,H,'loan');}}]},
  {id:'c95a',era:'1995',at:0,who:H=>'Council President '+presOf(H).name,txt:()=>'“For four years nobody in this city had a vote that counted. The council wants to show people government works again. We’ll back you, but you have to give us something to show for it.”',
    ch:[{l:'“Fix the streets people drive every day. They’ll see it.”',n:'Streets improve; reserves wait',fx:(M,H)=>{H.q.works+=6;fxRes(H,S$(H,1));H.flags.show='streets';}},
      {l:'“Rebuild the reserves first. Boring, but it keeps the state away.”',n:'The council grumbles; the state notices',fx:(M,H)=>{H.reserves+=S$(H,2);for(const b of H.board)b.trust=clampv(b.trust-0.04,0,1);H.flags.show='reserves';}}]},
  {id:'r91b',era:'1991',at:2,who:()=>'A state senator from a neighboring district',txt:()=>'“There’s talk on Beacon Hill of letting Boston annex Chelsea. Boston doesn’t want your debts, but some people here would trade the city’s name for Boston’s services. Where do you stand?”',
    ch:[{l:'“Chelsea stays Chelsea.”',n:'Pride; the hole is still yours',fx:(M,H)=>{fl(M,H,'annex','no');fxBuzz(H,0.04);}},
      {l:'“Everything is on the table.”',n:'Realistic; it frightens people',fx:(M,H)=>{fl(M,H,'annex','open');fxBuzz(H,-0.05);for(const b of H.board)b.trust=clampv(b.trust-0.04,0,1);}}]},
  {id:'r91c',era:'1991',when:(M,H)=>H.flags.layoffs&&!H.flags.r91c&&M.t-H.t0>=3,who:()=>'The president of the teachers’ union',txt:()=>'“You laid off a quarter of the city. Class sizes are over thirty. We’ll take a pay freeze if you bring back the teachers. That’s the offer.”',
    ch:[{l:'Take the deal',n:'Teachers back; raises frozen',fx:(M,H)=>{fl(M,H,'r91c','deal');H.q.schools+=4;fxOrg(H,'unions',0.2);}},
      {l:'“There’s no money to bring anyone back.”',n:'Books balance; schools suffer',fx:(M,H)=>{fl(M,H,'r91c','no');H.q.schools-=3;fxOrg(H,'unions',-0.2);}}]},
  {id:'c95b',era:'1995',when:(M,H)=>H.flags.show&&since(M,H,'show')>=12,who:H=>who(H,'fin'),txt:(M,H)=>H.flags.show==='streets'?'“The streets look better. The reserves don’t. The Division of Local Services wrote to ask about our plan for a rainy day.”':'“Reserves are up. Moody’s is looking at our rating again for the first time since receivership. But councillors say voters can’t see what changed.”',
    ch:[{l:'Split next year: half to reserves, half to services',n:'The balanced answer',fx:(M,H)=>{fl(M,H,'show2','split');H.reserves+=S$(H,0.8);H.q.works+=2;}},
      {l:'Stay the course',n:'Commit to what you chose',fx:(M,H)=>{fl(M,H,'show2','stay');if(H.flags.show==='reserves')H.reserves+=S$(H,1.2);else H.q.works+=3;}}]},
  // ---- 2020 ----
  {id:'p20a',era:'2020',at:1,who:H=>who(H,'chief'),txt:()=>'“People are sick in apartments with eight, ten people. They can’t isolate, and they can’t stop working. If we had hotel rooms for the sick, we could stop it spreading through whole buildings.”',
    ch:[{l:'Rent a hotel for isolation and pay for it now',n:'Costs reserves; the right thing, people will say',fx:(M,H)=>{fxRes(H,S$(H,1.2));fxBuzz(H,0.05);H.flags.hotel=1;}},
      {l:'Ask the state to set one up',n:'Free; it takes weeks',fx:(M,H)=>{H.flags.hotel=0;fxBuzz(H,-0.03);}}]},
  {id:'p20b',era:'2020',at:2,who:()=>'An organizer from Casa Unida',txt:()=>'“The line went around three blocks today. People who never needed help before. We need trucks, a warehouse and money for food, and we need it this week.”',
    ch:[{l:'City money and the National Guard’s help: feed everyone who comes',n:'Expensive; the city’s finest hour',fx:(M,H)=>{fxRes(H,S$(H,1.5));fxOrg(H,'colab',0.3);fxBuzz(H,0.06);for(const h of M.hh)if(h.zone===H.z&&h.savings<0)h.savings*=0.6;}},
      {l:'Give what we can spare',n:'A partial answer',fx:(M,H)=>{fxRes(H,S$(H,0.5));fxOrg(H,'colab',0.1);}}]},
  {id:'p20c',era:'2020',at:3,who:H=>'Councillor '+H.board[1].name+' ('+H.board[1].seat+')',txt:()=>'“The state’s eviction moratorium won’t last forever. When it ends, half my district owes months of rent. Can the city do anything?”',
    ch:[{l:'A city rental-relief fund, run with the nonprofits',n:'Keeps families housed; costs reserves',fx:(M,H)=>{fxRes(H,S$(H,2));M.zones[H.z].evictHelp=0.4;fxOrg(H,'colab',0.15);fxOrg(H,'tnd',0.1);}},
      {l:'Wait for federal rental aid',n:'It comes, slowly',fx:(M,H)=>{H.later.push({t:M.t+9,id:'era'});}}]},
  {id:'p20d',era:'2020',at:15,who:H=>who(H,'fin'),txt:()=>'“The federal rescue money is here, plus $28.5 million more from the state, because the federal formula shortchanged us. It has to be committed in the next few years. Where does it go?”',
    ch:[{l:'Housing: rental relief and affordable homes',n:'Two Rivers and Casa Unida pleased',fx:(M,H)=>{H.reserves+=S$(H,6);H.builtAff+=Math.round(120*H.gscale);fxOrg(H,'tnd',0.2);fxOrg(H,'colab',0.15);H.flags.arpa='housing';}},
      {l:'Small businesses and jobs',n:'Broadway pleased',fx:(M,H)=>{H.reserves+=S$(H,8);fxOrg(H,'chamber',0.25);H.flags.arpa='business';}},
      {l:'Rebuild the reserves and the streets',n:'Prudent; few will notice',fx:(M,H)=>{H.reserves+=S$(H,14);H.q.works+=5;H.flags.arpa='reserves';}}]},
  {id:'p20e',era:'2020',when:(M,H)=>H.flags.hotel===0&&M.t-H.t0>=3,who:H=>who(H,'chief'),txt:()=>'“Eleven cases in one three-decker on Chestnut Street, three families on three floors. The state’s isolation site is in another city, and nobody wants to go that far from their kids.”',
    ch:[{l:'Rent the hotel now',n:'Late, but it helps',fx:(M,H)=>{H.flags.hotel=2;fxRes(H,S$(H,1.2));fxBuzz(H,0.02);}},
      {l:'Send outreach workers with food and supplies',n:'Cheaper; spreads anyway',fx:(M,H)=>{H.flags.hotel=-1;fxRes(H,S$(H,0.3));fxOrg(H,'colab',0.05);}}]},
  {id:'p20f',era:'2020',when:(M,H)=>H.flags.hotel===1&&M.t-H.t0>=6&&!H.flags.fema,who:H=>who(H,'fin'),txt:(M,H)=>'“FEMA says it will reimburse most of the isolation hotel, if our paperwork is perfect. It will take a year, and they audit everything.”',
    ch:[{l:'Hire a grants manager to do it right',n:'Costs a salary; most of the money comes back',fx:(M,H)=>{H.flags.fema=1;H.later.push({t:M.t+12,id:'fema'});fxRes(H,S$(H,0.1));}},
      {l:'Have the finance office squeeze it in',n:'Free; some claims will be denied',fx:(M,H)=>{H.flags.fema=2;H.reserves+=S$(H,0.5);}}]}];

// the story map: each era's threads, and what each scene is called
const STORY_ARCS={
  present:[['The fire department',[['e1','108 firefighters'],['e2','The three-decker fire'],['e3','Four on every engine'],['e4','The grant runs out']]],
    ['Schools and enrollment',[['s1','350 fewer students'],['s2','The parents’ hearing'],['s3','A deal at the State House'],['s4','The commission’s report']]],
    ['When Washington’s money ends',[['f1','The last federal dollars'],['f2','The caseload doubles'],['f3','The food card']]],
    ['Growth near the Silver Line',[['g1','Rezoning'],['g2','The truck route'],['g3','A building sold'],['g4','A levy that can’t keep up'],['w2','An override?']]],
    ['Parking, buses and traffic',[['i-park','No parking'],['i-park2','The caregiver’s tickets'],['i-park3','A building pulled'],['i-lanes','More bus lanes?'],['i-lanes2','Keep the new lanes?'],['i-traffic','The traffic petition'],['i-sl3','Full buses'],['i-crowd','The basement fire']]],
    ['What the numbers set off',[['n-jobs','Unemployment rising'],['n-evict','The eviction docket'],['n-rent','Rents climbing']]],
    ['Prattville',[['pr-traffic','Shortcut traffic on Washington Avenue'],['pr-adu','A backyard apartment'],['pr-adu2','A year of backyard apartments']]],
    ['The neighbors you follow',[['res1','A neighbor in trouble'],['res2','Another neighbor'],['res3','A third neighbor']]],
    ['Chelsea’s other neighbors',[['i-route1','The highway'],['i-market','The market trucks'],['i-logan','The flight path'],['i-311','Who waits longest']]],
    ['People around you',[['c-rosa','Revere’s offer'],['c-chief','The chief retires'],['c-pres','A campaign'],['luis1','Promise check'],['luis2','Another promise'],['luis3','A third promise']]],
    ['Elections and a second term',[['el-pre','Election season'],['el-post','The new councillor'],['t2-open','Four more years'],['t2-ribbon','The ribbon cutting'],['t2-legacy','Your legacy']]]],
  '1908':[['Rebuilding',[['f08a','Homes or factories'],['f08b','Wood or brick'],['f08d','A second fire'],['f08e','The cost of brick'],['f08f','Winter in tents']]],['Self-government',[['f08c','The referendum']]]],
  '1973':[['After the fire',[['f73a','Water and radios'],['f73b','Renewal money'],['f73c','Where families come home'],['f73d','The mains fail again']]]],
  '1991':[['The hole',[['r91a','$9.5 million short'],['r91b','Annexation talk'],['r91c','The teachers’ offer']]]],
  '1995':[['The new charter',[['c95a','Something to show'],['c95b','A year later']]]],
  '2020':[['The pandemic',[['p20a','An isolation hotel'],['p20e','Eleven cases in one house'],['p20b','The food line'],['p20c','When the moratorium ends'],['p20f','FEMA paperwork'],['p20d','The rescue money']]]]};
const STORY_COMMON=[['welcome','The briefing'],['reporter1','The first interview'],['reporter2','The line you held'],['grudge','A broken promise'],['reserves','Nearly out of reserves'],['schools','The school cuts'],['orgVisit','An organizer at the door']];
// at today's scale: a share of the city's homes burns; families relocate; jobs go with the shops; rebuilding takes months
function cityFire(M,H,share,jobsShare){const z=M.zones[H.z];const occ=M.hh.filter(h=>h.zone===H.z);const lost=Math.round(z.units*share);z.units-=lost;H.burned=lost;H.rebuild={n:lost,m:24};
  let out=0;for(const h of occ){if(((h.uid*2654435761)>>>0)%1000<share*1000){h.flooded=true;out++;if(h.owner)h.savings-=2*(z.rentU||0.3)*h.size;}}
  let lostJobs=0;for(const f of M.firms.filter(f=>f.zone===H.z&&!isHealth(f))){const ws=f.workers.slice(0,Math.ceil(f.workers.length*jobsShare));for(const h of ws){fire(M,h,'Lost a job when the fire destroyed '+firmLabel(f)+'’s building in '+H.name);lostJobs++;}}
  H.q.works-=10;H.q.safety-=6;hallNote(H,M.t,'The fire destroyed '+lost+' simulated homes ('+Math.round(share*100)+'% of the city); '+out+' households had to leave and '+lostJobs+' lost jobs.','bad');}
function rebuildPlan(M,H,dm){if(H.rebuild)H.rebuild.m=Math.max(6,H.rebuild.m-dm);}
function rebuildMonth(M,H){const R=H.rebuild;if(!R||R.n<=0)return;R.m--;const z=M.zones[H.z];const step=Math.ceil(R.n/Math.max(1,R.m+1));if(step>0){z.units+=step;R.n-=step;}if(R.n<=0){hallNote(H,M.t,'The burned district is rebuilt: every lost home has been replaced.','good');H.rebuilt=M.t;}}

// start an era: step the clock to the right month, take the job, set the stage
function eraStart(M,zi,eraId,opts){const E=ERAS.find(e=>e.id===eraId)||ERAS[0];let n=0;while((M.t-1)%12!==E.mon&&n<12){step(M,Object.assign({},DEFAULTS));n++;}
  if(E.shock)applyShock(M,E.shock);
  const H=hallStart(M,zi,Object.assign({},opts||{},E.scenario?{scenario:E.scenario}:{},{era:E.id}));if(!H)return null;H.era=E.id;if(E.id==='boston'&&typeof bostonSetup==='function')bostonSetup(M,H);
  if(E.role){H.role=Object.assign({},E.role);if(E.role.who==='mayor')H.term=E.id==='boston'?4:2;}
  if(E.orgs&&ERA_ORGS[E.orgs]){H.orgDefs=ERA_ORGS[E.orgs];H.orgs=H.orgDefs.map(o=>({id:o.id,rel:0.5,power:o.power,ask:null}));H.grants={};for(const o of H.orgDefs)if(o.grant)H.grants[o.id]=1;for(const b of H.board){b.tie=null;b.bg='';const r=hallRnd(H);if(r<0.5){b.tie=H.orgDefs[Math.floor(hallRnd(H)*H.orgDefs.length)].id;applyTie(H,b);}}civicAsks(M,H);}
  if(E.id==='1908'){cityFire(M,H,0.5,0.4);H.reserves=Math.max(H.reserves,S$(H,8));H.board.length=5;H.board.forEach((b,i)=>{b.seat='Board of Control';});H.nd=0;}
  if(E.id==='1973'){cityFire(M,H,0.09,0.25);}
  if(E.id==='1995'){H.reserves=S$(H,3);H.distress=0;for(const b of H.board)b.trust=0.5;}
  if(E.id==='2020'){H.reserves=Math.max(H.reserves,S$(H,18));}
  // Broadway’s bus and bike lane (Fay Square to Third Street) was made permanent by the Traffic and Parking Commission in February 2023
  if(E.id==='present'){H.lanes=true;H.lanesOn=true;M.zones[zi].lanes=true;if(M.transit)M.transit.forceTT=true;}
  // what didn't exist yet: Proposition 2½ (1980), tax classification (1980), the school-spending floor (1993), the local meals tax (2009), the CPA (2000; Chelsea 2016)
  if(E.year<1980){H.noLimit=true;H.cls=null;}if(E.year<1993)H.nssFloor=0;if(H.opt){if(E.year<2009)H.opt.meals='na';if(E.year<2016)H.opt.cpa=E.year<2000?'na':false;}
  if(E.id==='1991')H.noMayorVote=true;// the receiver, not the voters, decided this mayor's fate
  H.yearOf=E.year;H.inbox=H.inbox.filter(n=>!/^(You took office|The City Manager proposed)/.test(n.txt));hallNote(H,M.t,'You took office as '+H.role.title+' of '+H.name+', '+E.year+'. '+(H.role.boss==='voters'?'Voters decide whether you stay.':'Your job depends on '+H.role.boss+'.'),'good');
  H.flags={};H.seen=[];H.paper=[];H.ev0=M.zones[zi].evicted||0;H.added00=M.zones[zi].added||0;
  paper(H,M.t,E.head,E.title);
  H.pending={kind:'intro',t:M.t};return H;}

// ---- the paper ----
function paper(H,t,head,sub){H.paper=H.paper||[];if(H.paper.some(p=>p.t===t))return;H.paper.unshift({t,head,sub:sub||''});if(H.paper.length>24)H.paper.length=24;}
function paperMonth(M,H,t){if(!H.paper||H.paper.some(p=>p.t===t))return;const notes=H.inbox.filter(n=>n.t===t);const rank={bad:0,warn:1,good:2,info:3};const top=notes.sort((a,b)=>(rank[a.kind]??4)-(rank[b.kind]??4))[0];
  const z=M.zones[H.z],hh=M.hh.filter(h=>h.zone===H.z),lf=hh.filter(h=>!h.ret),u=lf.length?lf.filter(h=>h.emp===null).length/lf.length*100:0;
  const stat='Unemployment '+u.toFixed(1)+'% · approval of City Hall '+Math.round(H.approval*100)+'%';
  const vote=notes.find(n=>/^Budget adopted/.test(n.txt));
  if(top&&/^You lost the mayoral election/.test(top.txt)){paper(H,t,'Voters oust the mayor',top.txt.replace(/^You lost the mayoral election to /,'The winner: '));return;}
  const cand=notes.filter(n=>!/: you said, |; you decided: /.test(n.txt)).sort((a,b)=>(rank[a.kind]??4)-(rank[b.kind]??4)).map(n=>noteHead(n.txt)).filter(Boolean);
  const recent=new Set(H.paper.slice(0,6).map(p=>p.head));const nh=cand.find(c=>!recent.has(c.head));
  const head=vote?(H.lastVote&&H.lastVote.amended?(H.era&&ERA_GOV[H.era]?'The '+ERA_GOV[H.era].board.replace(/^Board of Control$/,'Board')+' trims the budget, then passes it':'Council cuts the budget, then passes it'):'Budget passes as proposed'):nh?nh.head:null;
  if(head)paper(H,t,head,nh&&!vote&&nh.sub?nh.sub:stat);else if((t-1)%3===0){const ren=H.rebuild&&H.rebuild.n>0?H.rebuild.n+' burned homes still to rebuild':'';const Q=['At City Hall, a quiet month','Little news from City Hall this month','No big votes at City Hall this month','City Hall, between fights'];paper(H,t,ren?'Rebuilding continues: '+ren:Q[Math.floor(t/3)%Q.length],stat);}}
// a log line, rewritten as a headline (and a line under it)
function noteHead(txt){const nw=n=>['','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten'][n]||String(n);let m;
  if((m=txt.match(/^(\d+) 311 requests? went unanswered[^;]*;[^,.]*(?:, most in (District \d+))?/)))return{head:(+m[1]===1?'A 311 request':nw(+m[1])+' 311 requests')+' went unanswered for six months'+(m[2]?(+m[1]===1?' in ':', most in ')+m[2]:''),sub:'Residents stopped calling. They haven’t forgotten.'};
  if((m=txt.match(/^City election: (.*)$/))){if(/every councillor kept/.test(m[1]))return{head:'Every councillor keeps their seat',sub:''};const n=m[1].split('; ').length;return{head:(n===1?'One councillor loses':nw(n)+' councillors lose')+' in the city election',sub:m[1].split('; ')[0].replace(/\.$/,'')+(n>1?'; and more':'')+'.'};}
  if((m=txt.match(/^(\S+) \S+ of ([^:]+): laid off by (.+?)\.?$/)))return{head:'Layoffs at '+m[3]+' reach '+m[2],sub:''};
  if((m=txt.match(/^.+? of ([^,]+?)(?:,[^,]*,)? got (.+?) fixed, (fast|eventually)\b/)))return{head:(m[3]==='fast'?'Fixed fast: ':'Fixed, eventually: ')+m[2],sub:(/^[AEIOU]/.test(m[1])?'An ':'A ')+m[1]+' resident’s 311 request'};
  if((m=txt.match(/^(.+?) of ([^,]+), [^,]+, has left (\w+)/)))return{head:m[1]+' of '+m[2]+' has left '+m[3],sub:''};
  let h=txt.split(/(?<=[.!?])\s/)[0].replace(/^You /,'City Hall ').replace(/[.]$/,'');const c=h.indexOf(': ');if(c>20&&c<h.length-6)h=h.slice(0,c);
  if(h.length>95){const k=h.lastIndexOf(',',95);h=k>40?h.slice(0,k):h.slice(0,h.lastIndexOf(' ',92))+'…';}return{head:h,sub:''};}

// ---- each month: scenes and the rebuilding ----
function storyMonth(M,H,t){if(!H.flags)return;rebuildMonth(M,H);if(typeof chelseaMonth==='function')chelseaMonth(M,H,t);if((!H.era||H.era==='present'||H.era==='boston')&&typeof facMonth==='function'){if(!H.fac){facInit(H);facAssign(H,M);}facMonth(M,H,t);}
  if(!H.pending){const m=t-H.t0;const gap=t-(H.lastSceneT||-9);// a scene every other month; the consequences of your own choices (and timely ones) can come the very next month
    const ok=SCENES.filter(s=>!H.seen.includes(s.id)&&(!s.era||s.era===H.era)&&!(s.notEra&&s.notEra.includes(H.era))&&(s.at!==undefined?m>=s.at&&m<=s.at+6&&(!s.when||!!s.when(M,H)):gap>=(s.pri?1:2)&&!!(s.when&&s.when(M,H))));
    // the era's own scheduled scenes come first, then its follow-ups, then the scenes any era can have
    const alt=ok.filter(s=>s.alt);// the newer storylines take turns with the original ones
    const sc=ok.find(s=>s.talks)||ok.filter(s=>s.at!==undefined).sort((a,b)=>a.at-b.at||(b.era?1:0)-(a.era?1:0))[0]||(alt.length&&(H.sinceAlt||0)>=4?alt[0]:null)||ok.find(s=>s.pri)||(alt.length&&(H.sinceAlt||0)>=2?alt[0]:null)||ok.find(s=>s.era&&!s.alt)||ok.find(s=>s.era)||ok[0];if(sc)H.sinceAlt=sc.alt?0:(H.sinceAlt||0)+1;
    if(sc){H.pending={kind:'scene',id:sc.id,t};H.seen.push(sc.id);H.lastSceneT=t;H.sinceAlt=sc.alt?0:(H.sinceAlt||0)+1;}}
  else if(H.pending.kind==='scene'&&t-H.pending.t>=1)sceneChoose(M,H,0);
  else if(H.pending.kind==='intro'&&t-H.pending.t>=1)H.pending=null;
  // 1912: the referendum on self-government
  if(H.era==='1908'&&t-H.t0===44&&!H.over){const v=clampv(H.approval+(H.flags.ref==='support'?0.05:0)+(H.rebuilt?0.08:-0.08)+(hallRnd(H)-0.5)*0.06,0,1);
    H.flags.selfRule=v>=0.5;hallNote(H,t,v>=0.5?'Voters approved the return of self-government, '+Math.round(v*100)+'% to '+Math.round((1-v)*100)+'%. As in 1912, the Board of Control will hand the city back to an elected mayor.':'Voters rejected the new charter ('+Math.round(v*100)+'% yes). The Board of Control stays.',v>=0.5?'good':'bad');paper(H,t,v>=0.5?'Chelsea votes to govern itself again':'Voters keep the Board of Control','The referendum on a new charter');}
  paperMonth(M,H,t);}
function sceneChoose(M,H,i){const P=H.pending;if(!P||P.kind!=='scene')return;const s=SCENES.find(x=>x.id===P.id),c=s&&s.ch[i];if(!c)return;const L=chLabel(s,H,i);const before=Object.assign({},H.flags);c.fx(M,H);H.ft=H.ft||{};for(const k in H.flags)if(before[k]!==H.flags[k])H.ft[k]=M.t;
  const w=typeof s.who==='function'?s.who(H,M):s.who;hallNote(H,M.t,recapLine(hcapS(w),L),'info');H.pending=null;H.style=H.style||{};}
const hcapS=s=>s?s[0].toUpperCase()+s.slice(1):s;

// ---- what kind of leader were you? No ranking; a portrait ----
function hallStyle(M,H){const L=H.log||[];const n=Math.max(1,L.length),avg=k=>L.reduce((s,x)=>s+(x[k]||0),0)/n;
  const levy=avg('levy'),spend=avg('spend'),grants=avg('grants'),deals=L.reduce((s,x)=>s+(x.deals||0),0),ovr=L.filter(x=>x.override).length,draw=avg('draw'),up=L.some(x=>x.upzone),auto=L.filter(x=>x.auto).length;
  const tags=[];if(H.over)tags.push(['The one the state replaced','Your city ended up in other hands. Chelsea’s did in 1908 and 1991; the people who ran it before were not all villains.']);
  if(auto>=n/2&&L.length)tags.push(['The caretaker','You let the defaults run. Budgets passed, nothing broke loudly, and little changed.']);
  if(levy<1.8&&spend<2.5)tags.push(['The fiscal hawk','You held taxes and spending down and accepted that services would slip.']);
  if(ovr)tags.push(['The one who asked','You went to the voters for more money'+(H.lastBallot&&H.lastBallot.pass?' and they said yes.':'.')]);
  if(up||H.builtAff>=80*H.gscale)tags.push(['The builder','You made room for homes: rezoning, the housing nonprofits, the waterfront.']);
  if(grants>=1.5)tags.push(['The neighborhoods’ ally','You funded the groups that work closest to families: food, rent help, trees.']);
  if(deals>=3)tags.push(['The dealmaker','You bought votes with district projects, and kept '+(H.board.some(b=>(b.mem||[]).some(m=>m.kind==='grudge'))?'most':'all')+' of your promises.']);
  if(draw>0.5)tags.push(['The bridge-builder','You spent reserves to buy time, betting that better years would come.']);
  if(!tags.length)tags.push(['The pragmatist','No single theme: you took each budget as it came.']);
  return tags.slice(0,3);}
function logBudget(H,p,pr,auto){H.log=H.log||[];H.log.push({levy:p.levy,spend:DEPTS.reduce((s,d)=>s+(p.d[d.k]||0),0)/DEPTS.length,grants:Object.values(p.grants||{}).reduce((s,v)=>s+v,0)/Math.max(1,Object.keys(p.grants||{}).length),deals:(p.deals||[]).length,override:pr.over>0.0005,draw:p.draw||0,upzone:!!p.upzone,auto:!!auto});}
// your ending: what your choices added up to, told like the last page of a local history
function hallEpilogue(M,H){const f=H.flags||{},L=[];
  if(!H.era||H.era==='present'){
    if(f.engine==='full'||f.engine==='half2'||f.cliffFire==='keep'||f.cliffFire==='again')L.push('The fire department reached 108'+(f.manning?' and wrote four-to-an-engine into its contract':'')+'; Engine 4 ran every night.');
    else if(f.cliffFire==='attrit')L.push('When the federal grant ran out, the extra firefighters retired away one by one.');
    if(f.school==='merged')L.push('Two elementary schools became one; the buses ran, and some families never forgave City Hall.');
    else if(f.school==='msba')L.push('Parents on a commission chose to merge two schools into a new building the state helped pay for.');
    else if(f.school==='deal'||f.school==='won')L.push('Every school stayed open, kept afloat by money won at the State House.');
    else if(f.school==='lost'||f.school==='lobby'||f.school==='shelved')L.push('Every school stayed open, half-empty, while the gap grew.');
    if(f.cliff==='absorb')L.push('The pandemic-era nurses and caseworker became city employees.');else if(f.cliff==='partner'||f.cliff==='partner2'||f.cliff==='raft')L.push('Casa Unida and Two Rivers carried the programs Washington stopped paying for.');else if(f.cliff==='end')L.push('The food cards and rental help ended with the federal money.');
    if(f.growth&&f.growth.startsWith('cba'))L.push('The Silver Line corridor was rezoned with the community at the table'+(f.growth==='cba-kept'?', and the trucks stayed off residential streets':'')+'.');
    else if(f.growth==='fast')L.push('The Silver Line corridor was rezoned for speed; cranes went up'+(f.tenants==='buy'?', and Two Rivers bought one threatened building':f.tenants==='topa'?', and a tenant petition went to the State House':', and rents around them rose')+'.');
    else if(f.growth==='hold')L.push('The city chose not to rezone, and the levy limit barely moved.');
    if(f.w2==='plan')L.push('You set Chelsea on course for its first Proposition 2½ override vote since 1991.');}
  if((!H.era||H.era==='present')&&typeof chelseaEpilogue==='function')L.push(...chelseaEpilogue(M,H));
  if(H.era==='boston'&&typeof bostonEpilogue==='function')L.push(...bostonEpilogue(M,H));
  if(typeof ideoEpilogue==='function')L.push(...ideoEpilogue(M,H));
  if(typeof facEpilogue==='function')L.push(...facEpilogue(M,H));
  if(typeof stories2Epilogue==='function'&&(!H.era||H.era==='present'))L.push(...stories2Epilogue('city',H));
  if(typeof term2Epilogue==='function'&&(!H.era||H.era==='present'))L.push(...term2Epilogue('city',H));
  if(H.era==='1908'){if(f.code&&f.code.startsWith('brick'))L.push('The rebuilt city was brick'+(f.code==='brick-late'?', after a second fire forced the rule':'')+'.');else if(f.code)L.push('The rebuilt city was wood, as before.');if(f.winter==='barracks')L.push('No family spent the winter in a tent.');}
  if(H.era==='1973'){if(f.renew==='jobs')L.push('The burned blocks became a market and industrial district'+(f.renew2==='homes'?', with some city land kept for families':'')+'.');if(f.renew==='homes')L.push('The burned blocks were rebuilt as homes.');if(f.mains===1||f.mains===2||f.mains===3)L.push('New water mains went in under the old district.');}
  if(H.era==='1991'){if(f.annex==='open')L.push('For a season, Chelsea talked openly about becoming part of Boston.');if(f.r91c==='deal')L.push('Teachers came back in exchange for a pay freeze.');}
  if(H.era==='1995'){if(f.show==='streets')L.push('People could see the new manager in their streets'+(f.show2==='stay'?', and the reserves stayed thin':'')+'.');if(f.show==='reserves')L.push('The new government rebuilt its reserves before anything else'+(f.show2==='split'?', then began to spend on what people could see':'')+'.');}
  if(H.era==='2020'){if(f.hotel===1||f.hotel===2)L.push('The isolation hotel opened'+(f.hotel===2?' after the outbreak on Chestnut Street':' in the first weeks')+'.');if(f.arpa)L.push('The rescue money went to '+(f.arpa==='housing'?'housing':f.arpa==='business'?'small businesses':'reserves and streets')+'.');}
  return L;}
// the real ending, to compare with yours
const ERA_END={present:'',
  '1908':'In 1911 Chelsea voted for a new charter, and in January 1912 an elected mayor took office again. The city was rebuilt largely in brick.',
  '1973':'Chelsea did rebuild. Part of the burned district became the industrial park and market district that still lines the creek; the region’s fire departments moved toward common radio channels.',
  '1991':'In real life, the state appointed a receiver on September 11, 1991, abolished the office of mayor, and ran the city until the 1995 charter.',
  '1995':'The real first manager served until 2000; his successor stayed fourteen years. Chelsea rebuilt its reserves and its bond rating, and the state never came back.',
  '2020':'Chelsea came through with its food lines, an isolation hotel and rental relief; the state’s extra $28.5 million arrived in June 2021.'};
if(typeof module!=='undefined'&&module.exports)Object.assign(module.exports,{ERAS,eraStart,sceneChoose,hallStyle,SCENES,cityFire,eventAllowed});
// the era's own test, added to the term review
function eraGoals(M,H){const tot=DEPTS.reduce((s,d)=>s+H.spend[d.k],H.spend.fixed);
  if(H.era==='1908')return[{txt:'Voters took back self-government',val:H.flags.selfRule===undefined?'not yet voted':H.flags.selfRule?'yes':'no',ok:!!H.flags.selfRule},{txt:'Every burned home rebuilt',val:H.rebuilt?'by '+hallDate(H,H.rebuilt):(H.rebuild?H.rebuild.n+' still missing':'—'),ok:!!H.rebuilt}];
  if(H.era==='1973')return[{txt:'The burned district rebuilt',val:H.rebuilt?'by '+hallDate(H,H.rebuilt):(H.rebuild?H.rebuild.n+' homes still missing':'—'),ok:!!H.rebuilt},{txt:'Still mayor',val:H.over?'no':'yes',ok:!H.over}];
  if(H.era==='1991')return[{txt:'No receiver, no control board',val:H.over?'taken over':'self-governing',ok:!H.over}];
  if(H.era==='1995')return[{txt:'The state never came back',val:H.overseer||H.over?'it did':'it didn’t',ok:!H.overseer&&!H.over}];
  if(!H.era||H.era==='present'){const built=(M.zones[H.z].added||0)-(H.added00===undefined?(H.added00=M.zones[H.z].added||0):H.added00);
    return[{txt:'Reserves rebuilt to 8% of the budget',val:Math.round(H.reserves/tot*100)+'%',ok:H.reserves>=0.08*tot},{txt:'New growth: buildings added while you served',val:built+(built===1?' building':' buildings'),ok:built>=3},{txt:'Never under state oversight',val:H.overseer||H.over?'you were':'never',ok:!H.overseer&&!H.over}];}
  if(H.era==='2020'){const ev=(M.zones[H.z].evicted||0)-(H.ev0||0);return[{txt:'Families kept housed',val:'about '+Math.round(ev*(H.scale||1)/10)*10+' evictions',ok:ev<=Math.max(2,Math.round(0.01*M.hh.filter(h=>h.zone===H.z).length))}];}
  return[];}
if(typeof module!=='undefined'&&module.exports)Object.assign(module.exports,{eraGoals});
// how the city was governed in each era, for the card
const ERA_GOV={
  '1908':{desc:'The Legislature suspended the mayor and aldermen in May 1908 and put the city under a five-member Board of Control appointed by the Governor. You answer to the Governor now and to the voters at the 1912 referendum.',board:'Board of Control'},
  '1973':{desc:'Chelsea is a city with an elected mayor and a board of aldermen (its form since 1857). The mayor proposes the budget; the aldermen pass it; voters elect the mayor every two years.',board:'Board of Aldermen'},
  '1991':{desc:'Chelsea is a city with an elected mayor and a board of aldermen. The state is weighing a receiver who would take the mayor’s powers.',board:'Board of Aldermen'},
  '1995':{desc:'Under the new 1995 charter an eleven-member city council (eight districts, three at-large) makes policy and hires the city manager, who runs the city; there is no elected mayor.',board:'City Council'}};
const ERA_OWN={
  '1908':[['The state','the Chelsea bridges to Charlestown and East Boston'],['The Boston Elevated Railway','the streetcar lines through Broadway'],['The city','its streets, its fire stations, and the rules about what may be built in wood']],
  '1973':[['The state','Route 1 and the Tobin Bridge (opened 1950; run by the Mystic River Bridge Authority, later Massport)'],['The MBTA','the buses and the commuter rail'],['The city','its streets, its water mains, its fire department, and the burned district’s zoning']],
  '1991':[['The state','Route 1, Route 16 and the Tobin Bridge'],['The MBTA','the buses and the commuter rail'],['The city','its streets, sidewalks, signals and zoning']],
  '1995':[['The state','Route 1, Route 16 and the Tobin Bridge'],['The MBTA','the buses and the commuter rail'],['The city','its streets, sidewalks, signals and zoning']]};
// requests that make sense in an era
function askAllowed(H,id){const y=H.yearOf||2026;if(id==='busfreq'||id==='statelane')return y>=1965;if(id==='ch70')return y>=1993;if(id==='loan')return y>=1991;return true;}
function askWhy(H,a){const y=H.yearOf||2026;if(a.id==='rentcap'&&y<1994)return'Rent control takes a special act of the Legislature; Boston, Cambridge and Brookline have one. Statewide voters will ban it in 1994.';if(a.id==='ch70'&&y<2026)return'School aid is set in the state budget each July by a formula the Legislature controls.';return a.why;}

// the state's road agency had other names before 2009
function ownerName(H,o){const y=H&&H.yearOf||2026;if(o==='MassDOT'&&y<2009)return y<1991?'the state Department of Public Works':'the Massachusetts Highway Department';return o;}

// ---- union talks: the health plan and regional 911 need a deal, and the deal is a conversation, not a roll of the dice ----
function talksScene(eid,who,open,give){return{id:'talks-'+eid,talks:eid,pri:1,when:(M,H)=>!!(H.talks&&H.talks[eid]!=null),who:()=>who,
  txt:(M,H)=>{const u=(H.orgs||[]).find(x=>x.id==='unions'),r=u?u.rel:0.5;return open+(r>=0.6?' “We’ve worked well with you. That counts for something here.”':r<=0.35?' “Frankly, our members don’t trust this office right now.”':'');},
  ch:[{l:'Meet them halfway',n:'A deal is likely; about half the savings',fx:(M,H)=>{const e=EFFS.find(x=>x.id===eid);bargainSettle(M,H,e,hallRnd(H)<0.85,0.5,M.t);if(H.flags)fl(M,H,'talks-'+eid,'half');fxOrg(H,'unions',0.04);}},
    {l:'Hold firm on the full savings',n:'Full savings if they sign; the more they trust you, the likelier',fx:(M,H)=>{const e=EFFS.find(x=>x.id===eid),u=(H.orgs||[]).find(x=>x.id==='unions'),r=u?u.rel:0.5,yes=hallRnd(H)<clampv(0.15+0.75*r,0.1,0.85);bargainSettle(M,H,e,yes,1,M.t);if(H.flags)fl(M,H,'talks-'+eid,yes?'firm':'firmNo');fxOrg(H,'unions',yes?-0.06:-0.03);}},
    {l:'Take your case to the public',n:'A Ledger op-ed; works if residents are with you, and the unions won’t forget it',fx:(M,H)=>{const e=EFFS.find(x=>x.id===eid),yes=hallRnd(H)<clampv(0.1+0.8*(H.approval||0.5),0.1,0.85);bargainSettle(M,H,e,yes,1,M.t);if(H.flags)fl(M,H,'talks-'+eid,yes?'public':'publicNo');fxOrg(H,'unions',-0.15);fxBuzz(H,yes?0.004:-0.006);
      if(typeof paper==='function')paper(H,M.t,yes?'Manager wins public fight over '+give:'Unions hold the line on '+give,yes?'The unions signed after a month of letters to the editor':'Residents sided with the workers');}},
    {l:'Walk away for now',n:'No savings this year; the unions remember you didn’t push',fx:(M,H)=>{const e=EFFS.find(x=>x.id===eid);bargainSettle(M,H,e,false,0,M.t);if(H.flags)fl(M,H,'talks-'+eid,'walk');fxOrg(H,'unions',0.06);}}]};}
SCENES.push(
  talksScene('gic','Denise Achterberg, who bargains for the city’s unions on health insurance','“Moving to the state plan saves you money because our members pay more: higher deductibles, higher copays. A school custodian with two kids feels that. If you want this, the city covers part of the difference for three years. Or we can keep talking.”','health insurance'),
  talksScene('dispatch','Walt Dunigan, president of the dispatchers’ union local','“Regional dispatch means a center in another city, and some of my people won’t have a job. The other cities are ready to sign. We want everyone placed first: any dispatcher who wants to move goes with the work, at the same pay.”','911 dispatch'));
