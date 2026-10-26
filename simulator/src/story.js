// ===== Stories: Chelsea through its turning points, played at today's scale =====
// Each era puts you in the job that existed then, opens with what really happened, and sends people to your office.
// Facts in the openings and the history are real (sources in the README); the people who talk to you are invented,
// and so is everything they say. Real organizations appear only with their public missions.

const ERAS=[
  {id:'present',head:'New manager inherits $272 million budget, $4.5 million gap',year:2026,mon:0,title:'Today: the $272 million budget',diff:'Normal',role:null,
    blurb:'January 2026. Fixed costs growing faster than the levy, 350 fewer students, grants ending in Washington, and a city that wants to grow without pushing anyone out. Four years to prove the numbers can work.',
    open:['January 2026. You are Chelsea’s new city manager, hired by an eleven-member council: eight district seats, three at-large. The budget is yours to write; the council can cut it but not add to it.',
      'The proposed budget for next year is $272.4 million: $156.2 million for the schools, $116.1 million for everything else, and $4.5 million of reserves to make it balance. Health insurance is up a million dollars, charter tuition $2.6 million, the regional vocational school $1.8 million. Enrolment fell by nearly 350 students, so state school aid will barely move. Federal grants that pay for food aid, legal help and public health are ending one by one.',
      'Property taxes may grow 2.5% a year plus new growth, and nothing else; the levy is already at its limit. New buildings are the way out, and every one of them is a fight over displacement, parking and air quality.',
      'You won’t do it alone. GreenRoots, The Neighborhood Developers and La Colaborativa run much of what the city can’t: the food pantry, the affordable homes, the fight for cleaner air. Their staff and members sit on the council and in every hearing. Work with them and the city moves; work around them and it doesn’t.']},
  {id:'1908',head:'FIRE LEVELS HALF OF CHELSEA; 18,000 HOMELESS',year:1908,mon:3,title:'After the Great Fire',diff:'Hard',role:{who:'board',title:'chair of the Board of Control',boss:'the Governor and the voters'},orgs:'1908',
    blurb:'April 12, 1908. A fire destroys nearly half the city and leaves 18,000 people homeless. The state suspends the mayor and puts you in charge. Rebuild, and win back self-government.',
    open:['Sunday, April 12, 1908. A fire that started at a rag shop near the Everett line has burned for a day. Nearly half of Chelsea is gone: some 18,000 people, 56% of the city, have no home.',
      'In May the Legislature suspends the mayor and the board of aldermen and creates a five-member Board of Control, appointed by the Governor, to run the city while it rebuilds. You chair it.',
      'Played at today’s scale: today’s households, prices and budget; 1908’s disaster. Half the city’s homes are gone. In 1912 the voters will decide whether to take their government back. Earn it.']},
  {id:'1973',head:'Fire destroys 18 blocks; 1,100 homeless, 600 jobless',year:1973,mon:9,title:'The fire of 1973',diff:'Hard',role:{who:'mayor',title:'mayor',boss:'voters'},orgs:'1973',
    blurb:'October 14, 1973. Wind-driven fire takes 18 blocks of the Rag Shop district. 1,200 firefighters from 111 departments. You’re the mayor, with an election two years out.',
    open:['Sunday, October 14, 1973, 3:56 p.m. The first alarm sounds in the Rag Shop district: old wooden buildings, junk yards, machine shops. Winds gust toward 100 miles an hour; the water mains can’t keep up.',
      'By night 1,200 firefighters from 111 departments are on the lines. The fire consumes 18 blocks, more than 300 buildings. Over 1,100 people are homeless and 600 out of work. The Governor asks President Nixon to declare a federal disaster.',
      'You are the mayor, answering to the voters. Rebuild the district, keep the jobs, and win re-election.']},
  {id:'1991',head:'Chelsea $9.5 million in the red; state weighs receiver',year:1991,mon:5,title:'Receivership',diff:'Hard',role:{who:'mayor',title:'mayor',boss:'voters'},scenario:'1991',orgs:'1991',
    blurb:'1991. A $9.5 million hole, a quarter of city workers facing layoff, an override just voted down. The state is weighing a receiver. Keep the city out of it.',
    open:['June 1991. Years of bad bookkeeping have caught up with Chelsea: the books are $9.5 million short, about a quarter of the city’s own budget. A quarter of city workers face layoffs.',
      'Voters just rejected a $2 million Proposition 2½ override. In the State House, two options are on the table: annexation by Boston, or a state-appointed receiver with power over every budget and contract.',
      'In real life, the receiver came on September 11, 1991, and the office of mayor was abolished. Played at today’s scale. Can you keep it from happening?']},
  {id:'1995',head:'Receivership ends; new charter takes effect',year:1995,mon:7,title:'The first city manager',diff:'Normal',role:null,orgs:'1991',
    blurb:'August 1995. Receivership ends with a new charter: an eleven-member council and an appointed manager. No reserves, no trust. Make the new government work.',
    open:['August 1995. Four years of receivership are over. Under a new charter, power passes to an eleven-member city council and to you, the first appointed city manager.',
      'The books balance now, barely. There are no reserves to speak of. The council is new, the voters are wary, and the state is watching to see whether Chelsea can govern itself.',
      'Rebuild reserves to at least 5% of the budget, keep the council behind you, and don’t let the state come back.']},
  {id:'2020',head:'Chelsea leads state in COVID-19 cases',year:2020,mon:2,title:'The pandemic',diff:'Hard',role:null,shock:'covid',
    blurb:'March 2020. Within weeks Chelsea has the highest infection rate in Massachusetts. Food lines stretch for blocks. Federal money comes, but late and short.',
    open:['March 2020. The virus is reaching the cities where people can’t work from home: Chelsea’s cooks, cleaners, warehouse and hospital workers.',
      'By the end of April Chelsea has 1,965 cases, 5,217 per 100,000 people, the highest rate in the state by far; Brockton is next at 2,784. La Colaborativa’s food line stretches for blocks, and the National Guard helps hand out boxes.',
      'Relief money from Washington will come, but the federal formula shortchanges Chelsea; in 2021 the state sends an extra $28.5 million to make up for it. Keep people housed and fed until it arrives.']}];
function eraOf(H){return ERAS.find(e=>e.id===(H&&H.era))||ERAS[0];}
function hallDate(H,t){const e=eraOf(H),mo=(t-1)%12,y=e.year+Math.floor((t-1)/12)-Math.floor((H.t0-1)/12);return MON3[mo]+' '+y;}
const MON3=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

// organizations of other eras (Chelsea): who you deal with when there's no GreenRoots yet
const ERA_ORGS={
  '1908':[{id:'relief',name:'The Chelsea Relief Committee',kind:'Volunteers',role:'services',what:'Churches, synagogues and volunteers feeding and sheltering the burned-out families in tents and halls.',cares:{housing:1.5,services:2},power:0.7,grant:true},
    {id:'builders',name:'Builders and contractors',kind:'Business',role:'devs',what:'They want to rebuild fast and cheap, in wood if the city allows it.',cares:{upzone:2,tax:0.6},power:0.6},
    {id:'board',name:'The Board of Trade',kind:'Business',role:'biz',what:'Merchants and manufacturers: get the factories and Broadway open again; keep taxes down.',cares:{tax:1.5,roads:1},power:0.6},
    {id:'labor',name:'City workers and teachers',kind:'Union',role:'unions',what:'Police, firemen, teachers and laborers, many of them burned out too.',cares:{schools:1.2,safety:1.2},power:0.5}],
  '1973':[{id:'relief',name:'Church and neighbourhood relief',kind:'Volunteers',role:'services',what:'Parishes and neighbourhood groups taking in families the fire left homeless.',cares:{housing:1.5,services:2},power:0.6,grant:true},
    {id:'tenants',name:'Tenant groups',kind:'Advocates',role:'housing',what:'They want the burned district rebuilt with homes working families can afford.',cares:{housing:2},power:0.5,grant:true},
    {id:'renewal',name:'Urban-renewal developers',kind:'Business',role:'devs',what:'Federal renewal money is on offer for whoever clears and rebuilds the district.',cares:{upzone:2,tax:0.6},power:0.6},
    {id:'port',name:'The rag shops and the waterfront',kind:'Business',role:'industry',what:'Junk dealers, rag shops and waterfront industry: hundreds of jobs, and the fire risk that came with them.',cares:{jobs:1.5,roads:1,tax:1},power:0.6},
    {id:'labor',name:'City and school unions',kind:'Union',role:'unions',what:'Firefighters, police, teachers and city workers.',cares:{schools:1.2,safety:1.2},power:0.6}],
  '1991':[{id:'colab',name:'Chelsea Collaborative',kind:'Nonprofit',role:'services',what:'Founded in the late 1980s: immigrant and tenant organizing, youth programs, a voice for the city’s new Latino majority.',cares:{housing:1.5,jobs:1.2,services:2},power:0.6,grant:true},
    {id:'tnd',name:'The Neighborhood Developers',kind:'Nonprofit',role:'housing',what:'A community development corporation building affordable homes.',cares:{housing:2,upzone:0.8},power:0.5,grant:true},
    {id:'chamber',name:'Broadway businesses',kind:'Business',role:'biz',what:'Merchants watching taxes and the city’s reputation.',cares:{tax:1.5,roads:1},power:0.5},
    {id:'port',name:'Waterfront industry',kind:'Business',role:'industry',what:'Produce markets, oil terminals and salt piles on the creek: jobs and tax base.',cares:{jobs:1.5,roads:1,tax:1},power:0.6},
    {id:'unions',name:'City and school unions',kind:'Union',role:'unions',what:'Facing layoffs of a quarter of the workforce.',cares:{schools:1.2,safety:1.2},power:0.8}]};
// events that couldn't happen in an era
const EVENT_ERAS={lanes:['present','2020'],mbtacut:['present','2020','1991','1995','1973'],fare:['present','2020','1991','1995','1973'],charter:['present','2020','1995'],
  fedcut:['present','2020','1991','1995'],statecut:['present','2020','1995'],growth:['present','2020'],insurance:['present','2020','1995'],bridge:['present','2020','1991','1995','1973'],fuel:['present','2020','1991','1995','1973'],pandemic:['2020'],contract:['present','2020','1991','1995','1973'],
  waterfront:['present','2020','1991','1995','1973'],closing:['present','2020','1991','1995','1973','1908'],sale:['present','2020','1991','1995','1973']};
function eventAllowed(H,id){const ok=EVENT_ERAS[id];return!ok||ok.includes(H.era||'present');}

// ---- people who come to your office ----
const CAST={
  present:{fin:'Rosa Méndez, the finance director',sup:'Dr. Alan Chu, the school superintendent',chief:'Chief Dana Kowalski of the fire department',rep:'Luis Ortega of The Chelsea Ledger'},
  '2020':{fin:'Rosa Méndez, the finance director',sup:'Dr. Alan Chu, the school superintendent',chief:'Maria Santos, the public health director',rep:'Luis Ortega of The Chelsea Ledger'},
  '1995':{fin:'Frank DiNapoli, the finance director the receiver hired',sup:'the school superintendent',chief:'the fire chief',rep:'a reporter from The Chelsea Ledger'},
  '1991':{fin:'Frank DiNapoli, the city auditor',sup:'the school superintendent',chief:'the police chief',rep:'a reporter from The Chelsea Ledger'},
  '1973':{fin:'Joseph Sullivan, the city treasurer',sup:'the school superintendent',chief:'a deputy fire chief',rep:'a reporter from The Chelsea Ledger'},
  '1908':{fin:'Walter Kaplan, secretary to the Board',sup:'the superintendent of schools',chief:'the fire chief',rep:'a reporter from The Chelsea Gazette'}};
function who(H,k){return(CAST[H.era]||CAST.present)[k];}
// scenes: {id, at (months after start) or when(M,H), who, txt, ch:[{l,n,fx,flag}]}
const SCENES=[
  // ---- everyone, any era ----
  {id:'welcome',at:0,who:H=>who(H,'fin'),txt:(M,H)=>'“Before the '+(H.era&&ERA_GOV[H.era]?ERA_GOV[H.era].board.replace(/^Board of Control$/,'Board'):'council')+' meets, you should know where we stand. Reserves are '+fmtM(H.reserves)+'. Fixed costs will rise about 6.5% next year; '+(H.noLimit?'we can raise the tax rate, but every increase costs us votes and businesses.':'the levy can rise 2.5%.')+' Every budget from here is about what we stop doing.”',
    ch:[{l:'“Show me where the money goes. I want to find savings before I ask for more.”',n:'Your finance director trusts you more',fx:(M,H)=>{H.flags.thrifty=1;}},
      {l:'“Then we make the case for more revenue. People will pay for services they can see.”',n:'Sets you up for an override fight',fx:(M,H)=>{H.flags.revenue=1;}}]},
  {id:'reporter1',when:(M,H)=>H.lastVote&&M.t-H.lastVote.t<=1&&!H.flags.rep1,who:H=>who(H,'rep'),txt:(M,H)=>'“The budget passed '+(H.lastVote.amended?'after the council cut it':'as you sent it')+'. Residents want to know: will their taxes go up, and what are they getting for it?”',
    ch:[{l:'“Yes, a little. Here’s exactly what it pays for.”',n:'Honest; some readers grumble',fx:(M,H)=>{H.flags.rep1='candid';fxBuzz(H,0.02);}},
      {l:'“We held the line on taxes as much as the law and our costs allow.”',n:'Reassuring; if services slip, it will be remembered',fx:(M,H)=>{H.flags.rep1='spin';fxBuzz(H,0.03);}},
      {l:'“No comment until the tax rate is set.”',n:'Safe and forgettable',fx:(M,H)=>{H.flags.rep1='quiet';}}]},
  {id:'reporter2',when:(M,H)=>H.flags.rep1==='spin'&&DEPTS.some(d=>H.q[d.k]<H.q0[d.k]-5)&&!H.flags.rep2,who:H=>who(H,'rep'),txt:(M,H)=>'“Last year you said you were holding the line. Since then '+DEPTS.filter(d=>H.q[d.k]<H.q0[d.k]-5).map(d=>d.name.toLowerCase()).join(' and ')+' have slipped. Readers are asking whether the line you held was theirs.”',
    ch:[{l:'“I was wrong about how fast costs would rise. Here’s the plan.”',n:'Owning it costs less than dodging',fx:(M,H)=>{H.flags.rep2=1;fxBuzz(H,-0.02);}},
      {l:'“The state and the MBTA are the reason. Ask them.”',n:'Partly true; readers notice the dodge',fx:(M,H)=>{H.flags.rep2=1;fxBuzz(H,-0.05);}}]},
  {id:'grudge',when:(M,H)=>H.board.some(b=>(b.mem||[]).some(m=>m.kind==='grudge'&&M.t-m.t<3))&&!H.flags['gr'+Math.floor(M.t/12)],who:(H,M)=>{const b=H.board.find(b=>(b.mem||[]).some(m=>m.kind==='grudge'&&M.t-m.t<3));return'Councillor '+b.name+' ('+b.seat+')';},
    txt:(M,H)=>'“You made me a promise, and you broke it. People in my district saw me vote for your budget and got nothing. Why should I trust you on the next one?”',
    ch:[{l:'“You’re right. It’s in next year’s budget, first line.”',n:'They’ll hold you to it',fx:(M,H)=>{H.flags['gr'+Math.floor(M.t/12)]=1;const b=H.board.find(b=>(b.mem||[]).some(m=>m.kind==='grudge'));if(b){b.trust=clampv(b.trust+0.1,0,1);remember(b,M.t,'promise','You promised to make it right next year');}}},
      {l:'“The money wasn’t there. I won’t pretend otherwise.”',n:'Honest; the grudge stays',fx:(M,H)=>{H.flags['gr'+Math.floor(M.t/12)]=1;}}]},
  {id:'reserves',when:(M,H)=>{const tot=DEPTS.reduce((s,d)=>s+H.spend[d.k],H.spend.fixed);return H.reserves<0.02*tot&&!H.flags.resWarn&&M.t-H.t0>4;},who:H=>who(H,'fin'),txt:(M,H)=>'“We’re nearly out of reserves. If anything goes wrong this year (a storm, an arbitration award, a state aid cut) we won’t be able to pay for it. The rating agencies will notice, and so will the Division of Local Services.”',
    ch:[{l:'“Then next year we rebuild them, even if it hurts.”',n:'A promise to yourself',fx:(M,H)=>{H.flags.resWarn=1;H.flags.rebuild=1;}},
      {l:'“We’ll manage. Services come first.”',n:'A gamble',fx:(M,H)=>{H.flags.resWarn=1;}}]},
  {id:'schools',when:(M,H)=>H.sc&&H.sc.mood<-0.2&&!H.flags.sup,who:H=>who(H,'sup'),txt:(M,H)=>'“The school committee voted the cuts your budget forced: larger classes, fewer aides, no summer program. I wanted you to hear it from me. The families will hear it from their kids.”',
    ch:[{l:'“I’ll find you money mid-year from reserves.”',n:'Costs reserves; schools steady',fx:(M,H)=>{H.flags.sup=1;const a=S$(H,1.5);fxRes(H,a);H.spend.schools+=a;}},
      {l:'“Next year. I can’t this year.”',n:'Families notice',fx:(M,H)=>{H.flags.sup=1;fxBuzz(H,-0.03);}}]},
  {id:'orgVisit',when:(M,H)=>H.orgs&&H.orgs.some(o=>o.rel<0.25)&&!H.flags.orgV,who:(H)=>{const o=H.orgs.slice().sort((a,b)=>a.rel-b.rel)[0];return'An organizer from '+orgDef(H,o.id).name;},
    txt:(M,H)=>{const o=H.orgs.slice().sort((a,b)=>a.rel-b.rel)[0];return'“We’ve been at every hearing. We asked for '+(o.ask||'a seat at the table').replace(/^./,c=>c.toLowerCase())+'. You haven’t answered. Our members vote, and they talk to their neighbours.”';},
    ch:[{l:'“Come to my office next week. Bring your numbers.”',n:'A real meeting mends things a little',fx:(M,H)=>{H.flags.orgV=1;const o=H.orgs.slice().sort((a,b)=>a.rel-b.rel)[0];fxOrg(H,o.id,0.12);}},
      {l:'“I hear you. The budget is the budget.”',n:'They’ll organize against you',fx:(M,H)=>{H.flags.orgV=1;const o=H.orgs.slice().sort((a,b)=>a.rel-b.rel)[0];fxOrg(H,o.id,-0.05);fxBuzz(H,-0.02);}}]},
  // ---- 1908 ----
  {id:'f08a',era:'1908',at:0,who:()=>'The Governor’s secretary',txt:()=>'“The Board of Control has every power the mayor and aldermen had, and the Legislature’s confidence. The insurance companies are already arguing about what they owe. What do you rebuild first?”',
    ch:[{l:'Homes first: tents now, houses by winter',n:'Families come back; the tax base waits',fx:(M,H)=>{H.flags.first='homes';rebuildPlan(M,H,10);fxOrg(H,'relief',0.15);}},
      {l:'Factories and Broadway first: jobs bring people back',n:'Faster revenue; families wait longer',fx:(M,H)=>{H.flags.first='jobs';rebuildPlan(M,H,18);fxOrg(H,'board',0.2);H.rev.local+=S$(H,2);}}]},
  {id:'f08b',era:'1908',at:2,who:H=>'Councillor '+H.board[0].name+', for the Board of Trade',txt:()=>'“The builders want to put up wood again. It’s half the price and twice as fast. Brick and fire walls will take years and cost a fortune.”',
    ch:[{l:'Require brick and fire walls in the burned district',n:'Slower and costlier; it won’t burn again',fx:(M,H)=>{H.flags.code='brick';fxRes(H,S$(H,3));fxOrg(H,'builders',-0.2);H.q.safety+=6;}},
      {l:'Allow wood, as before',n:'Fast and cheap; the risk comes back',fx:(M,H)=>{H.flags.code='wood';fxOrg(H,'builders',0.2);H.q.safety-=4;rebuildPlan(M,H,-4);}}]},
  {id:'f08c',era:'1908',at:30,who:()=>'A delegation of citizens',txt:(M,H)=>'“The Board has run this city for '+Math.round((M.t-H.t0)/12)+' years. We want our own government back. Will you support the referendum?”',
    ch:[{l:'“Yes. The city is ready.”',n:'Your record will decide it',fx:(M,H)=>{H.flags.ref='support';fxBuzz(H,0.05);}},
      {l:'“Not yet. The work isn’t finished.”',n:'They may vote anyway',fx:(M,H)=>{H.flags.ref='delay';fxBuzz(H,-0.06);}}]},
  // ---- 1973 ----
  {id:'f73a',era:'1973',at:0,who:H=>who(H,'chief'),txt:()=>'“We lost 18 blocks. If the mains had held, we’d have lost two. Every company in the region came, and half of them couldn’t talk to each other: no common radio channel. It will happen again unless the city fixes the water and the radios.”',
    ch:[{l:'Bond for new water mains and a regional radio system',n:'Expensive now; safer for decades',fx:(M,H)=>{H.flags.mains=1;H.spend.fixed+=S$(H,1.2);H.q.safety+=8;}},
      {l:'Patch what burned; ask the state to pay for the rest',n:'Cheap; the next fire is someone else’s problem',fx:(M,H)=>{H.flags.mains=0;H.q.safety-=3;}}]},
  {id:'f73b',era:'1973',at:3,who:()=>'A federal urban-renewal official',txt:()=>'“The disaster declaration means renewal money. You can clear the burned district for new industry and offices, or for housing. Not both: the plan has to pick.”',
    ch:[{l:'Industry and offices: bring the jobs back',n:'Jobs and tax base; fewer homes',fx:(M,H)=>{H.flags.renew='jobs';fxOrg(H,'renewal',0.2);fxOrg(H,'tenants',-0.15);H.rev.local+=S$(H,2.5);}},
      {l:'Homes: replace what the families lost',n:'Families stay; less revenue',fx:(M,H)=>{H.flags.renew='homes';fxOrg(H,'tenants',0.2);fxOrg(H,'renewal',-0.1);rebuildPlan(M,H,8);H.builtAff+=Math.round(300*H.gscale);}}]},
  // ---- 1991 / 1995 ----
  {id:'r91a',era:'1991',at:0,who:H=>who(H,'fin'),txt:()=>'“I’ve been through the books. There are bills nobody recorded and revenues nobody collected. Even if every department takes a 10% cut, we’re short. The state wants a plan by September.”',
    ch:[{l:'Lay off a quarter of city workers now',n:'Balances the books; services collapse',fx:(M,H)=>{for(const d of DEPTS){H.spend[d.k]*=0.85;}fxOrg(H,'unions',-0.4);H.flags.layoffs=1;}},
      {l:'Ask voters for the override again, smaller',n:'A second try often passes',fx:(M,H)=>{H.flags.retry=1;}},
      {l:'Go to the State House and ask for a loan',n:'Money with strings: an overseer',fx:(M,H)=>{hallAsk(M,H,'loan');}}]},
  {id:'c95a',era:'1995',at:0,who:H=>'Council President '+H.board[0].name,txt:()=>'“For four years nobody in this city had a vote that counted. The council wants to show people government works again. We’ll back you, but you have to give us something to show for it.”',
    ch:[{l:'“Fix the streets people drive every day. They’ll see it.”',n:'Streets improve; reserves wait',fx:(M,H)=>{H.q.works+=6;fxRes(H,S$(H,1));H.flags.show='streets';}},
      {l:'“Rebuild the reserves first. Boring, but it keeps the state away.”',n:'The council grumbles; the state notices',fx:(M,H)=>{H.reserves+=S$(H,2);for(const b of H.board)b.trust=clampv(b.trust-0.04,0,1);H.flags.show='reserves';}}]},
  // ---- 2020 ----
  {id:'p20a',era:'2020',at:1,who:H=>who(H,'chief'),txt:()=>'“People are sick in apartments with eight, ten people. They can’t isolate, and they can’t stop working. If we had hotel rooms for the sick, we could stop it spreading through whole buildings.”',
    ch:[{l:'Rent a hotel for isolation and pay for it now',n:'Costs reserves; the right thing, people will say',fx:(M,H)=>{fxRes(H,S$(H,1.2));fxBuzz(H,0.05);H.flags.hotel=1;}},
      {l:'Ask the state to set one up',n:'Free; it takes weeks',fx:(M,H)=>{H.flags.hotel=0;fxBuzz(H,-0.03);}}]},
  {id:'p20b',era:'2020',at:2,who:()=>'An organizer from La Colaborativa',txt:()=>'“The line went around three blocks today. People who never needed help before. We need trucks, a warehouse and money for food, and we need it this week.”',
    ch:[{l:'City money and the National Guard’s help: feed everyone who comes',n:'Expensive; the city’s finest hour',fx:(M,H)=>{fxRes(H,S$(H,1.5));fxOrg(H,'colab',0.3);fxBuzz(H,0.06);for(const h of M.hh)if(h.zone===H.z&&h.savings<0)h.savings*=0.6;}},
      {l:'Give what we can spare',n:'A partial answer',fx:(M,H)=>{fxRes(H,S$(H,0.5));fxOrg(H,'colab',0.1);}}]},
  {id:'p20c',era:'2020',at:3,who:H=>'Councillor '+H.board[1].name+' ('+H.board[1].seat+')',txt:()=>'“The state’s eviction moratorium won’t last forever. When it ends, half my district owes months of rent. Can the city do anything?”',
    ch:[{l:'A city rental-relief fund, run with the nonprofits',n:'Keeps families housed; costs reserves',fx:(M,H)=>{fxRes(H,S$(H,2));M.zones[H.z].evictHelp=0.4;fxOrg(H,'colab',0.15);fxOrg(H,'tnd',0.1);}},
      {l:'Wait for federal rental aid',n:'It comes, slowly',fx:(M,H)=>{H.later.push({t:M.t+9,id:'era'});}}]},
  {id:'p20d',era:'2020',at:15,who:H=>who(H,'fin'),txt:()=>'“The federal rescue money is here, plus $28.5 million more from the state, because the federal formula shortchanged us. It has to be committed in the next few years. Where does it go?”',
    ch:[{l:'Housing: rental relief and affordable homes',n:'TND and La Colaborativa pleased',fx:(M,H)=>{H.reserves+=S$(H,6);H.builtAff+=Math.round(120*H.gscale);fxOrg(H,'tnd',0.2);fxOrg(H,'colab',0.15);H.flags.arpa='housing';}},
      {l:'Small businesses and jobs',n:'Broadway pleased',fx:(M,H)=>{H.reserves+=S$(H,8);fxOrg(H,'chamber',0.25);H.flags.arpa='business';}},
      {l:'Rebuild the reserves and the streets',n:'Prudent; few will notice',fx:(M,H)=>{H.reserves+=S$(H,14);H.q.works+=5;H.flags.arpa='reserves';}}]}];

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
  const H=hallStart(M,zi,Object.assign({},opts||{},E.scenario?{scenario:E.scenario}:{},{era:E.id}));if(!H)return null;H.era=E.id;
  if(E.role){H.role=Object.assign({},E.role);if(E.role.who==='mayor')H.term=2;}
  if(E.orgs&&ERA_ORGS[E.orgs]){H.orgDefs=ERA_ORGS[E.orgs];H.orgs=H.orgDefs.map(o=>({id:o.id,rel:0.5,power:o.power,ask:null}));H.grants={};for(const o of H.orgDefs)if(o.grant)H.grants[o.id]=1;for(const b of H.board){b.tie=null;b.bg='';const r=hallRnd(H);if(r<0.5){b.tie=H.orgDefs[Math.floor(hallRnd(H)*H.orgDefs.length)].id;applyTie(H,b);}}civicAsks(M,H);}
  if(E.id==='1908'){cityFire(M,H,0.5,0.4);H.reserves=Math.max(H.reserves,S$(H,8));H.board.length=5;H.board.forEach((b,i)=>{b.seat='Board of Control';});H.nd=0;}
  if(E.id==='1973'){cityFire(M,H,0.09,0.25);}
  if(E.id==='1995'){H.reserves=S$(H,3);H.distress=0;for(const b of H.board)b.trust=0.5;}
  if(E.id==='2020'){H.reserves=Math.max(H.reserves,S$(H,18));}
  // what didn't exist yet: Proposition 2½ (1980), tax classification (1980), the school-spending floor (1993), the local meals tax (2009), the CPA (2000; Chelsea 2016)
  if(E.year<1980){H.noLimit=true;H.cls=null;}if(E.year<1993)H.nssFloor=0;if(H.opt){if(E.year<2009)H.opt.meals='na';if(E.year<2016)H.opt.cpa=E.year<2000?'na':false;}
  if(E.id==='1991')H.noMayorVote=true;// the receiver, not the voters, decided this mayor's fate
  H.yearOf=E.year;H.inbox=H.inbox.filter(n=>!/^(You took office|The City Manager proposed)/.test(n.txt));hallNote(H,M.t,'You took office as '+H.role.title+' of Chelsea, '+E.year+'. '+(H.role.boss==='voters'?'Voters decide whether you stay.':'Your job depends on '+H.role.boss+'.'),'good');
  H.flags={};H.seen=[];H.paper=[];H.ev0=M.zones[zi].evicted||0;
  paper(H,M.t,E.head,E.title);
  H.pending={kind:'intro',t:M.t};return H;}

// ---- the paper ----
function paper(H,t,head,sub){H.paper=H.paper||[];if(H.paper.some(p=>p.t===t))return;H.paper.unshift({t,head,sub:sub||''});if(H.paper.length>24)H.paper.length=24;}
function paperMonth(M,H,t){if(!H.paper||H.paper.some(p=>p.t===t))return;const notes=H.inbox.filter(n=>n.t===t);const rank={bad:0,warn:1,good:2,info:3};const top=notes.sort((a,b)=>(rank[a.kind]??4)-(rank[b.kind]??4))[0];
  const z=M.zones[H.z],hh=M.hh.filter(h=>h.zone===H.z),lf=hh.filter(h=>!h.ret),u=lf.length?lf.filter(h=>h.emp===null).length/lf.length*100:0;
  const stat='Unemployment '+u.toFixed(1)+'% · approval of City Hall '+Math.round(H.approval*100)+'%';
  const vote=notes.find(n=>/^Budget adopted/.test(n.txt));
  if(top&&/^You lost the mayoral election/.test(top.txt)){paper(H,t,'Voters oust the mayor',top.txt.replace(/^You lost the mayoral election to /,'The winner: '));return;}
  const head=vote?(H.lastVote&&H.lastVote.amended?'Council cuts the manager’s budget, then passes it':'Council passes the budget as proposed'):top?top.txt.split(/(?<=[.!?])\s/)[0].replace(/^You /,'City Hall '):null;
  if(head)paper(H,t,head,stat);else if((t-1)%3===0){const ren=H.rebuild&&H.rebuild.n>0?H.rebuild.n+' burned homes still to rebuild':'';paper(H,t,ren?'Rebuilding continues: '+ren:'At City Hall, a quiet month',stat);}}

// ---- each month: scenes and the rebuilding ----
function storyMonth(M,H,t){if(!H.flags)return;rebuildMonth(M,H);
  if(!H.pending){const m=t-H.t0;const sc=SCENES.find(s=>!H.seen.includes(s.id)&&(!s.era||s.era===H.era)&&(s.at!==undefined?m>=s.at&&m<=s.at+3:false)||(!H.seen.includes(s.id)&&(!s.era||s.era===H.era)&&s.when&&s.at===undefined&&s.when(M,H)));
    if(sc){H.pending={kind:'scene',id:sc.id,t};H.seen.push(sc.id);}}
  else if(H.pending.kind==='scene'&&t-H.pending.t>=1)sceneChoose(M,H,0);
  else if(H.pending.kind==='intro'&&t-H.pending.t>=1)H.pending=null;
  // 1912: the referendum on self-government
  if(H.era==='1908'&&t-H.t0===44&&!H.over){const v=clampv(H.approval+(H.flags.ref==='support'?0.05:0)+(H.rebuilt?0.08:-0.08)+(hallRnd(H)-0.5)*0.06,0,1);
    H.flags.selfRule=v>=0.5;hallNote(H,t,v>=0.5?'Voters approved the return of self-government, '+Math.round(v*100)+'% to '+Math.round((1-v)*100)+'%. As in 1912, the Board of Control will hand the city back to an elected mayor.':'Voters rejected the new charter ('+Math.round(v*100)+'% yes). The Board of Control stays.',v>=0.5?'good':'bad');paper(H,t,v>=0.5?'Chelsea votes to govern itself again':'Voters keep the Board of Control','The referendum on a new charter');}
  paperMonth(M,H,t);}
function sceneChoose(M,H,i){const P=H.pending;if(!P||P.kind!=='scene')return;const s=SCENES.find(x=>x.id===P.id),c=s&&s.ch[i];if(!c)return;c.fx(M,H);
  const w=typeof s.who==='function'?s.who(H,M):s.who;hallNote(H,M.t,hcapS(w)+': you said '+c.l.replace(/^“|”$/g,'').replace(/^./,x=>x.toLowerCase())+(c.l.endsWith('”')?'':'.'),'info');H.pending=null;H.style=H.style||{};}
const hcapS=s=>s?s[0].toUpperCase()+s.slice(1):s;

// ---- what kind of leader were you? No ranking; a portrait ----
function hallStyle(M,H){const L=H.log||[];const n=Math.max(1,L.length),avg=k=>L.reduce((s,x)=>s+(x[k]||0),0)/n;
  const levy=avg('levy'),spend=avg('spend'),grants=avg('grants'),deals=L.reduce((s,x)=>s+(x.deals||0),0),ovr=L.filter(x=>x.override).length,draw=avg('draw'),up=L.some(x=>x.upzone),auto=L.filter(x=>x.auto).length;
  const tags=[];if(H.over)tags.push(['The one the state replaced','Your city ended up in other hands. Chelsea’s did in 1908 and 1991; the people who ran it before were not all villains.']);
  if(auto>=n/2&&L.length)tags.push(['The caretaker','You let the defaults run. Budgets passed, nothing broke loudly, and little changed.']);
  if(levy<1.8&&spend<2.5)tags.push(['The fiscal hawk','You held taxes and spending down and accepted that services would slip.']);
  if(ovr)tags.push(['The one who asked','You went to the voters for more money'+(H.lastBallot&&H.lastBallot.pass?' and they said yes.':'.')]);
  if(up||H.builtAff>=80*H.gscale)tags.push(['The builder','You made room for homes: rezoning, the housing nonprofits, the waterfront.']);
  if(grants>=1.5)tags.push(['The neighbourhoods’ ally','You funded the groups that work closest to families: food, rent help, trees.']);
  if(deals>=3)tags.push(['The dealmaker','You bought votes with district projects, and kept '+(H.board.some(b=>(b.mem||[]).some(m=>m.kind==='grudge'))?'most':'all')+' of your promises.']);
  if(draw>0.5)tags.push(['The bridge-builder','You spent reserves to buy time, betting that better years would come.']);
  if(!tags.length)tags.push(['The pragmatist','No single theme: you took each budget as it came.']);
  return tags.slice(0,3);}
function logBudget(H,p,pr,auto){H.log=H.log||[];H.log.push({levy:p.levy,spend:DEPTS.reduce((s,d)=>s+(p.d[d.k]||0),0)/DEPTS.length,grants:Object.values(p.grants||{}).reduce((s,v)=>s+v,0)/Math.max(1,Object.keys(p.grants||{}).length),deals:(p.deals||[]).length,override:pr.over>0.0005,draw:p.draw||0,upzone:!!p.upzone,auto:!!auto});}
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
    return[{txt:'Reserves rebuilt to 8% of the budget',val:Math.round(H.reserves/tot*100)+'%',ok:H.reserves>=0.08*tot},{txt:'New growth: buildings added while you served',val:built+' in the simulation',ok:built>=3},{txt:'Never under state oversight',val:H.overseer||H.over?'you were':'never',ok:!H.overseer&&!H.over}];}
  if(H.era==='2020'){const ev=(M.zones[H.z].evicted||0)-(H.ev0||0);return[{txt:'Families kept housed',val:ev+' simulated evictions',ok:ev<=Math.max(2,Math.round(0.01*M.hh.filter(h=>h.zone===H.z).length))}];}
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
