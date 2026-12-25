// ===== Civic life around City Hall: organizations, events, 311, deals and public hearings =====
// Organizations: nonprofits, businesses and unions that want things from the city, do much of its work, and whose people sit on the council.
// Real Chelsea organizations appear with their public missions; everything they do in the game is invented.
// 501(c)(3) nonprofits can't endorse candidates; their staff and members can run, vote and knock doors, which is how ties work here.

const ORGS_CHELSEA=[
  {id:'greenroots',name:'Shoreline Justice Collective',kind:'Nonprofit',role:'env',what:'An environmental-justice group: clean air, the Chelsea Creek waterfront, trees and open space, climate resilience, youth organizing.',cares:{env:2,housing:0.7},power:0.7,grant:true},
  {id:'tnd',name:'Two Rivers Community Builders',kind:'Nonprofit',role:'housing',what:'A community development corporation that builds and manages affordable homes in Chelsea and runs tenant and first-time homebuyer programs.',cares:{housing:2,upzone:0.8},power:0.6,grant:true},
  {id:'colab',name:'Casa Unida',kind:'Nonprofit',role:'services',what:'Immigrant and worker rights, a large food pantry, eviction and housing help, youth programs.',cares:{housing:1.5,jobs:1.2,services:2},power:0.8,grant:true},
  {id:'chamber',name:'Broadway businesses',kind:'Business',role:'biz',what:'Shops, restaurants and the Chamber of Commerce downtown: parking, foot traffic, permits and the commercial tax rate.',cares:{tax:1.5,roads:1},power:0.5},
  {id:'devs',name:'Developers',kind:'Business',role:'devs',what:'Builders of new apartments near the Silver Line and the waterfront.',cares:{upzone:2,tax:0.6},power:0.5},
  {id:'port',name:'Waterfront industry',kind:'Business',role:'industry',what:'The produce markets, fuel terminals and road-salt piles along the Chelsea Creek and Mystic River: jobs and tax base, and trucks.',cares:{jobs:1.5,roads:1,tax:1},power:0.6},
  {id:'unions',name:'City and school unions',kind:'Union',role:'unions',what:'Teachers, police, firefighters and city workers: contracts, staffing, health insurance.',cares:{schools:1.2,safety:1.2},power:0.7}];
function orgsFor(z){if(z.id==='chelsea')return ORGS_CHELSEA;const n=z.name;
  return[{id:'envgroup',name:n+' environmental groups',kind:'Nonprofit',role:'env',what:'Volunteers and a land trust working on parks, trees, the shoreline or rivers, and climate.',cares:{env:2},power:0.5,grant:true},
    {id:'housingnp',name:'The local housing nonprofit',kind:'Nonprofit',role:'housing',what:'Builds and manages affordable homes; needs city money to win state tax credits.',cares:{housing:2,upzone:0.8},power:0.5,grant:true},
    {id:'services',name:'Food pantry and family services',kind:'Nonprofit',role:'services',what:'Food, rental help, elder and immigrant services.',cares:{housing:1.2,services:2},power:0.5,grant:true},
    {id:'chamber',name:n+' businesses',kind:'Business',role:'biz',what:'Downtown shops and the chamber of commerce.',cares:{tax:1.5,roads:1},power:0.5},
    {id:'devs',name:'Developers',kind:'Business',role:'devs',what:'Builders who want room to build.',cares:{upzone:2,tax:0.5},power:0.4},
    {id:'unions',name:'Town and school unions',kind:'Union',role:'unions',what:'Teachers, police, firefighters and town workers.',cares:{schools:1.2,safety:1.2},power:0.6}];}
const ORG_TIE={greenroots:'cares most about air quality and green space',tnd:'cares most about affordable housing',colab:'cares most about tenants and immigrant families',chamber:'small-business owner',devs:'real-estate agent',port:'works on the waterfront',unions:'union member (city or schools)',
  envgroup:'land-trust volunteer',housingnp:'housing-nonprofit board member',services:'food-pantry volunteer'};
const GRANT_LV=[0,0.25,0.75];// $ millions a year for Chelsea's size; other towns scale by budget
const NEIGH_CHELSEA=['Bellingham Square','Chelsea Square','Prattville','Admiral’s Hill','Mill Hill','Cottage Hill','the Box District','Shurtleff Street','Broadway','Washington Avenue'];

// Chelsea 1991, replayed at today's scale: a $9.5 million hole (then about a quarter of the city's own budget), empty reserves,
// a $2 million override just rejected by voters, and the state deciding whether to send a receiver
function scenario1991(M,H){const city=DEPTS.reduce((s,d)=>s+H.spend[d.k],H.spend.fixed)-H.spend.schools;const hole=0.24*city;H.scen='1991';H.reserves=0;H.spend.fixed+=hole;H.lastBallot={t:M.t-2,amt:S$(H,2),pass:false};H.distress=1;H.honey=0;
  for(const b of H.board)b.trust=clampv(b.trust-0.1,0,1);
  hallNote(H,M.t,'Chelsea, 1991, at today’s scale. The books are '+fmtM(hole)+' short after years of bad accounting; a quarter of the city’s workers face layoffs; voters just rejected a $2 million override. Annexation by Boston or a state receiver are on the table. Survive three years without a takeover.','bad');}
// real Chelsea history, for the card
const CHELSEA_HISTORY=[[1739,'Chelsea is incorporated as a town, run by town meeting and selectmen.'],[1857,'Becomes a city with a mayor and board of aldermen.'],
  [1908,'The Great Chelsea Fire of April 12 destroys nearly half the city and leaves 18,000 people (56% of the population) homeless. The Legislature puts an appointed Board of Control in charge until 1912.'],
  [1950,'The Tobin Bridge opens over Chelsea, carrying Route 1 to Boston. It is the state’s; Chelsea and Charlestown residents get a discounted toll.'],
  [1973,'A second great fire burns about 18 blocks of the Rag Shop district.'],
  [1991,'With a $9.5 million deficit, a quarter of city workers facing layoff and a $2 million override just voted down, the state appoints a receiver (James Carlin) on September 11. The mayor’s office is abolished.'],
  [1995,'A new charter ends receivership in August: an eleven-member council (eight districts, three at-large) and an appointed city manager. Guy Santagate is the first.'],
  [2000,'Jay Ash becomes city manager and serves until 2014; Thomas Ambrosino follows (2015–2023), then Fidel Maltez (2024–).'],
  [2018,'The Silver Line SL3 opens through Chelsea to the airport and South Station, in a busway on the old rail line.'],
  [2020,'In spring, Chelsea has the highest COVID-19 infection rate in Massachusetts. Casa Unida’s food lines stretch for blocks; the National Guard delivers boxes.'],
  [2021,'The new Chelsea commuter-rail station opens next to the Silver Line.'],
  [2026,'The City Manager proposes a $272.4 million FY2027 budget, drawing $4.5 million from reserves to cover schools, charter tuition and health insurance.']];
function civicStart(M,H){const z=M.zones[H.z];H.rentRest0=restRent(M,H);H.orgs=orgsFor(z).map(o=>({id:o.id,rel:0.5,power:o.power,ask:null}));H.gscale=Math.max(0.05,(H.spend.fixed+DEPTS.reduce((s,d)=>s+H.spend[d.k],0))/272.4);
  H.grants={};for(const o of H.orgs)if(orgDef(H,o.id).grant)H.grants[o.id]=1;H.env=50;H.buzz=0;H.c311=[];H.cid=1;H.later=[];H.events=[];H.lastEvent=M.t;H.termEnd=M.t+48;H.mem=true;
  // ties: who on the council comes out of which organization (in Chelsea, about four members came from the three big nonprofits)
  const pick=['colab','colab','tnd','greenroots'];H.board.forEach((b,i)=>{b.mem=[];b.tie=null;});
  if(z.id==='chelsea'){const order=H.board.map((b,i)=>i).sort((a,b)=>hallRnd(H)-0.5);pick.forEach((t,k)=>tieMember(H,H.board[order[k]],t));H.board.forEach(b=>{if(!b.tie){const r=hallRnd(H);b.tie=r<0.2?'chamber':r<0.4?'unions':r<0.5?'port':r<0.58?'devs':null;}});}
  else H.board.forEach(b=>{const r=hallRnd(H);const ids=H.orgs.map(o=>o.id);b.tie=r<0.5?ids[Math.floor(hallRnd(H)*ids.length)]:null;});
  for(const b of H.board)if(b.tie)applyTie(H,b);
  civicAsks(M,H);}
function orgDef(H,id){return(H.orgDefs||(H.id==='chelsea'?ORGS_CHELSEA:orgsFor({id:H.id,name:H.name}))).find(o=>o.id===id)||{};}
function tieMember(H,b,t){b.tie=t;applyTie(H,b);}
function applyTie(H,b){const o=orgDef(H,b.tie);for(const k in o.cares||{})if(b.w[k]!==undefined)b.w[k]*=1+0.4*o.cares[k];if(o.role==='env')b.w.env=(b.w.env||0.4)*2;b.bg=ORG_TIE[b.tie]||'';}

// ---- what each organization asks for this year ----
function civicAsks(M,H){for(const o of H.orgs){const d=orgDef(H,o.id),g=H.gscale;let a=null;
  if(d.role==='env')a={txt:'An expanded grant for trees, the waterfront and climate work'};
  if(d.role==='housing')a={txt:'Put money into affordable housing (an expanded grant) and rezone near transit',test:p=>(p.grants||{})[o.id]>=2&&p.upzone};
  if(d.role==='services')a={txt:'Keep its grant for food, rental help and language access',test:p=>(p.grants||{})[o.id]>=1};
  if(d.role==='biz')a={txt:'Hold the tax increase to 2% or less, and no higher shift onto commercial property'};
  if(d.role==='devs')a={txt:'Rezone for more housing',test:p=>!!p.upzone};
  if(d.role==='industry')a={txt:'No tax increase above 2.5%, and keep the truck routes open',test:p=>p.levy<=2.5001&&!p.lanes};
  if(d.role==='unions')a={txt:'Fund schools and public safety at least to level service',test:p=>(p.d.schools||0)>=DEPTS[0].g*100-0.01&&(p.d.safety||0)>=DEPTS[1].g*100-0.01};
  o.ask=a?a.txt:null;o.askId=d.role;}}
const ASK_TEST={env:(o)=>p=>(p.grants||{})[o]>=2,housing:(o)=>p=>(p.grants||{})[o]>=2&&p.upzone,services:(o)=>p=>(p.grants||{})[o]>=1,biz:(o,H)=>p=>p.levy<=2.0001&&!(H&&H.cls&&p.shift>H.cls.shift+0.01),devs:()=>p=>!!p.upzone,
  industry:()=>p=>p.levy<=2.5001&&!p.lanes,unions:()=>p=>(p.d.schools||0)>=DEPTS[0].g*100-0.01&&(p.d.safety||0)>=DEPTS[1].g*100-0.01};
function askMet(H,o,p){const f=ASK_TEST[o.askId];return f?f(o.id,H)(p):false;}
function grantCost(H,p){let c=0;for(const id in p.grants||{})c+=GRANT_LV[p.grants[id]||0]*H.gscale;return c;}
function dealCost(H,p){return(p.deals||[]).reduce((s,d)=>s+(d.amt||0),0);}

// ---- a councillor's own considerations: friends, memories, deals, and what came up at the hearing ----
function civicParts(M,H,b,p){const P={org:0,mem:0,deal:0};
  if(b.tie){const o=H.orgs.find(x=>x.id===b.tie);if(o){P.org+=(o.rel-0.5)*0.3;if(o.askId&&askMet(H,o,p))P.org+=0.15;else if(o.askId)P.org-=0.08;}}
  for(const m of b.mem||[]){const age=(M.t-m.t)/12;if(age>2)continue;P.mem+=(m.kind==='grudge'?-0.15:m.kind==='favor'?0.08:0)*(1-age/2);}
  if((p.deals||[]).some(d=>d.who===b.name))P.deal=0.5;
  return P;}
function civicScore(M,H,b,p){const P=civicParts(M,H,b,p);return P.org+P.mem+P.deal;}
function remember(b,t,kind,txt){b.mem=b.mem||[];b.mem.unshift({t,kind,txt});if(b.mem.length>6)b.mem.length=6;}

// ---- deals: a councillor who would vote no names a price ----
const DEAL_BY={roads:['works','street and sidewalk repairs in their district',0.35],schools:['schools','a reading program at their district’s school',0.5],safety:['safety','a community policing post in their district',0.3],
  housing:['housing','rental help for families in their district',0.3],jobs:['admin','a small-business grant program',0.2],env:['works','trees and a playground in their district',0.25],tax:[null,'keeping the levy at or under 2%',0]};
function hallDeals(M,H,p,w){if(!w||!w.members)return[];const out=[];
  for(const x of w.members){if(x.s>-0.05||x.s<-0.6||x.protest)continue;const b=x.b;if((p.deals||[]).some(d=>d.who===b.name))continue;
    const k=worst(M,H,b),D=DEAL_BY[k]||DEAL_BY.roads;const W=seatWhole(H,b);out.push({who:b.name,seat:b.seat,k:D[0],what:W?D[1].replace(' at their district’s school',' at the schools that need it most').replace(/ in their district$/,' in the neighborhoods that need it most'):D[1],amt:+(D[2]*H.gscale).toFixed(3),cond:k==='tax'?'levy2':null});}
  return out.slice(0,4);}
function acceptDeal(H,p,d){p.deals=p.deals||[];p.deals.push(d);if(d.cond==='levy2')p.levy=Math.min(p.levy,2);}

// ---- the public hearing: who shows up and what they say ----
// ---- the hearing: what each speaker says comes from their own household in the simulation, worded a different way each time ----
const hd$=(M,v)=>'$'+(Math.round(v*(M.money||1)/50)*50).toLocaleString('en-US');
const hNum=n=>['no','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve'][n]||String(n);
const hMonths=n=>n>=24?'two years':n>=12?'over a year':hNum(Math.max(1,n))+' month'+(n===1?'':'s');
function hLaid(h){const s=(h.story||[]).slice().reverse().find(x=>/^Laid off/.test(x.txt));if(!s)return'';
  const m=/^Laid off when (.+) closed/.exec(s.txt);if(m)return'when '+m[1].replace(/^an? /,'the ')+' closed';const n=/^Laid off by (.+)$/.exec(s.txt);return n?'when '+n[1]+' cut staff':'';}
// every option that fits this household; the hearing picks one it hasn't used yet
function hearOpts(M,H,h,k,where){const O=[],kids=h.kids||[],nk=kids.length,young=kids.filter(a=>a<5).length,rent=typeof rentOf==='function'?rentOf(M,h):0,firm=h.firm&&typeof firmLabel==='function'?firmLabel(h.firm):'';
  const add=(who,txt)=>O.push([who,txt]);
  if(k==='jobs'){
    if(h.emp===null&&!h.ret){const l=hLaid(h);
      if(l)add('a worker','“I lost my job '+(h.unemp<=1?'last month, '+l:l+', '+hMonths(h.unemp)+' ago')+'. I’ve applied everywhere from Everett to the airport.”');
      if(h.inel)add('a worker','“I don’t qualify for unemployment, so I take day work when it comes. Some weeks it doesn’t.”');
      else if(h.unemp>12)add('a worker','“My unemployment ran out months ago. '+(nk?'My '+(nk>1?'kids':'kid')+' don’t know how close we are.':'I’m behind on everything.')+'”');
      else add('a worker','“'+hMonths(h.unemp).replace(/^./,c=>c.toUpperCase())+' out of work. The unemployment check is about half what I used to make.”');}
    if(h.emp!==null){
      if(h.ptx)add('a part-time worker','“I get about twenty hours a week'+(firm?' at '+firm:'')+'. I ask for more every week, and every week it’s “next month.”'+(nk?' I have '+hNum(nk)+(nk>1?' kids':' kid')+' to feed.':'')+'”');
      if(h.pt)add('a parent','“I cut back to part-time because full-time day care would cost more than I make.”');
      if(h.cash)add('a worker','“I get paid in cash. When the boss is short, I’m short, and there’s no one to call.”');
      if(h.renter&&h.burden>=0.4)add('a worker','“I work full-time'+(firm?' at '+firm:'')+' and the rent still takes '+Math.round(h.burden*100)+'% of my pay.”');
      add('a worker','“I do two part-time jobs and still can’t make the rent.”');}
    if(h.dis)add('a resident','“I can’t work anymore, and the disability check doesn’t cover rent and food both.”');}
  if(k==='housing'){
    if(h.dbl)add('a renter','“We share a two-bedroom with another family: '+(nk?hNum(nk+2)+' kids between us':'six adults')+', one bathroom. It’s that or leave Chelsea.”'.replace('leave Chelsea','leave '+(H.name||'the city')));
    if(h.renter&&!h.sub&&rent>0&&h.burden>=0.5)add('a renter','“Our rent is '+hd$(M,rent)+' a month. That’s more than half of everything we bring in.”');
    if(h.renter&&!h.sub&&rent>0&&nk)add('a parent','“The rent went up again: '+hd$(M,rent)+' now. We have '+hNum(nk)+(nk>1?' kids':' kid')+' and nowhere else to go.”');
    if(h.renter&&!h.sub&&(h.age||40)>=60)add('a longtime renter','“I’ve lived here '+Math.max(15,Math.round(((h.age||60)-35)/5)*5)+' years. The new owner wants everyone out by June.”');
    if(h.renter&&!h.sub&&(h.gross||0)*(M.money||1)*12<45000)add('a renter','“I’ve been on the waiting list for a housing voucher for six years. Six.”');
    if(h.renter&&h.sub)add('a tenant in public housing','“The heat in our building went out twice this winter. The repairs list is two years long.”');
    add('a renter','“My lease is up in the summer, and the landlord already told us it’s going up.”');}
  if(k==='tax'){
    if(!h.renter&&h.ret)add('a homeowner','“I’m '+Math.floor(h.age||70)+' and on a fixed income. My tax bill went up again. I can’t keep doing this.”');
    if(!h.renter&&nk)add('a homeowner','“We bought here because it was the one place we could afford. The tax bill keeps climbing faster than our pay.”');
    if(!h.renter)add('a landlord','“I own a triple-decker. Every increase on my bill ends up on my tenants’ rent. There’s nowhere else for it to go.”');
    add('a homeowner','“Water, sewer, taxes: every bill from City Hall goes up, and the street looks the same.”');}
  if(k==='schools'){
    const sk=kids.filter(a=>a>=5&&a<18);if(sk.length)add('a parent','“My '+Math.floor(sk[0])+'-year-old’s class has 28 kids and no reading specialist.”');
    if(nk&&h.lep)add('a parent','“The notices from school come home in English. I find out what happened from my son.”');
    if(nk)add('a parent','“The after-school program has a waiting list. I leave work early three days a week.”');
    if(h.firm&&SECTORS[h.firm.sec||0]&&/educ/i.test(SECTORS[h.firm.sec||0].name))add('a teacher','“We lost two aides last year. Tell me which kids don’t get help.”');
    add('a grandparent','“My grandkids’ school still has the windows that don’t open. In June it’s ninety degrees in that classroom.”');}
  if(k==='safety'){
    add('a resident','“It took twenty minutes for an ambulance to come'+(where?where.replace(/^ from/,' to'):'')+'.”');
    if(firm||h.owner)add('a shop owner','“Three break-ins on our block since the fall and nobody comes.”');
    if(nk)add('a parent','“My kids can’t walk to the park after dark. That’s not how it was.”');
    if(h.ret)add('a retiree','“I don’t go out after dark anymore. I used to walk every night.”');}
  if(k==='roads'){
    if(h.car)add('a driver','“The potholes on my street have been there since March.”');
    if(nk)add('a parent','“The crosswalk by the school has no signal. Someone is going to get hit.”');
    if(!h.car)add('a bus rider','“The sidewalks on my way to the bus are broken. With a stroller it’s impossible.”');
    if(h.ret)add('a retiree','“I tripped on the sidewalk outside my building. I reported it twice.”');
    add('a resident','“I called 311 about the streetlight in October. It’s still out.”');}
  if(k==='env'){
    if(nk)add('a parent','“My '+(kids.some(a=>a<12)?'son':'daughter')+'’s asthma is worse every summer, with the trucks and the heat.”');
    add('a resident','“The trucks start at five in the morning. We can’t open the windows.”');
    add('a resident','“When it rains hard, the water comes up through the storm drains on our street.”');
    if(h.ret)add('a retiree','“There isn’t one tree on my block. In August I stay inside all day.”');}
  return O;}
function hearPick(M,H,h,k,where){const U=H.heard||(H.heard={});const O=hearOpts(M,H,h,k,where).filter(o=>!U[o[1]]);if(!O.length)return null;
  const o=O[Math.floor(hu(((M.seed||1)%100003)+h.uid*31,M.t*7+k.length)*O.length)];U[o[1]]=M.t;return o;}
// community groups: what they say depends on the year they're having
function orgSpeech(M,H,o,d){const z=M.zones[H.z],hh=M.hh.filter(h=>h.zone===H.z),lf=hh.filter(h=>!h.ret),u=lf.length?lf.filter(h=>h.emp===null).length/lf.length:0,dbl=hh.filter(h=>h.dbl).length/Math.max(1,hh.length),r=hu(((M.seed||1)%100003)+o.id.length*977,M.t*13);
  const lc=d.name.charAt(0).toLowerCase()+d.name.slice(1),W={devs:['A developer','A builder who works in '+(H.name||'the city')],biz:['A shop owner speaking for '+d.name,'A speaker for '+d.name],
    industry:['A speaker for '+d.name,'A manager speaking for '+d.name],unions:['A teacher speaking for the '+lc.replace(/^the /,''),'A firefighter speaking for the '+lc.replace(/^the /,''),'A speaker for the '+lc.replace(/^the /,'')]}[d.role]||['A speaker for '+d.name,'The director of '+d.name,'An organizer with '+d.name,'A volunteer with '+d.name];
  const who=W[Math.floor(hu(((M.seed||1)%100003)+o.id.length,M.t)*W.length)];
  const P={services:['“More families came to our food pantry this year than last'+(u>0.06?', and more of them have someone out of work':'')+'. Keep our grant for food, rental help and language access.”',
      '“'+(dbl>0.05?'We see more and more families doubled up, two to an apartment. ':'Every week we help someone who is one month from losing their apartment. ')+'Our grant pays for the rental help and the interpreters. Please keep it.”',
      '“Half the people who call us need someone who speaks their language before they need anything else. Keep the grant that pays for that, and for food and rental help.”'],
    env:['“Last summer the heat index passed 100 for a week, and our neighborhoods have the fewest trees in the city. Expand the grant for trees, the waterfront and climate work.”',
      '“The creek floods a little higher every year. Expand our grant: trees, the waterfront and getting ready for the next storm.”',
      '“Our young people planted trees on four blocks this year. Give us the money and they’ll do forty. Expand the grant for trees, the waterfront and climate work.”'],
    housing:['“We have a site, a design and state money waiting on a city match. Put money into affordable housing and rezone near transit, and we can start next year.”',
      '“Every affordable apartment we open gets hundreds of applications. Expand our grant and rezone near transit so we can build more.”'],
    biz:['“Our members run on thin margins. Hold the tax increase to 2% or less, and don’t shift more of it onto commercial property.”',
      '“Three storefronts on Broadway went dark this year. Hold the tax increase to 2% or less, and no higher shift onto businesses.”'],
    devs:['“Projects pencil out near the Silver Line if we can build to the height the market supports. Rezone for more housing.”',
      '“We have permits waiting on zoning that dates from the 1970s. Rezone for more housing.”'],
    industry:['“The produce market feeds New England, and it runs on trucks. No tax increase above 2.5%, and keep the truck routes open.”',
      '“Our jobs pay well without a college degree. Keep the truck routes open and the tax increase at 2.5% or under.”'],
    unions:['“Our members answer the calls and teach the kids. Fund schools and public safety at least to level service.”',
      '“We were short-staffed all year. Fund schools and public safety at least to level service, or the overtime eats the savings.”']}[d.role];
  if(!P)return{who,txt:'“'+o.ask+'.”'};const last=(H.orgLast||(H.orgLast={}))[o.id];let i=Math.floor(r*P.length);if(P.length>1&&P[i]===last)i=(i+1)%P.length;H.orgLast[o.id]=P[i];
  let t=P[i];if(H.id!=='chelsea')t=t.replace(/ on Broadway/,' downtown').replace('The produce market feeds New England, and it runs on trucks','Our warehouses and yards run on trucks').replace(' near the Silver Line',' near transit');return{who,txt:t};}
function hallHearing(M,H){const z=M.zones[H.z],hh=M.hh.filter(h=>h.zone===H.z);const sp=[];const nb=H.id==='chelsea'?NEIGH_CHELSEA:null;
  const say={tax:[['a homeowner','“My tax bill went up again. I’m retired; I can’t keep doing this.”'],['a landlord','“Every increase on my bill ends up on my tenants’ rent. There’s nowhere else for it to go.”']],
    schools:[['a parent','“My daughter’s class has 28 kids and no reading specialist.”'],['a teacher','“We lost two aides last year. Tell me which kids don’t get help.”']],
    safety:[['a resident','“It took twenty minutes for an ambulance to come.”'],['a shop owner','“Three break-ins on our block since the fall and nobody comes.”']],
    roads:[['a driver','“The potholes on my street have been there since March.”'],['a parent','“The crosswalk by the school has no signal. Someone is going to get hit.”']],
    housing:[['a renter','“Our rent went up $300. We have two kids and nowhere else to go.”'],['a renter','“I’ve lived here twenty years. The new owner wants us out by June.”']],
    jobs:[['a worker','“I’ve been out of work since the warehouse closed.”'],['a worker','“I do two part-time jobs and still can’t make the rent.”']],
    env:[['a parent','“My son’s asthma is worse every summer, with the trucks and the heat.”'],['a resident','“The trucks start at five in the morning. We can’t open the windows.”']]};
  const scored=hh.map(h=>{const p=moodParts(M,H,h);const k=MOOD_K.slice().sort((a,b)=>p[a]-p[b])[0];return{h,k,v:p[k]};}).filter(x=>x.v<-0.03).sort((a,b)=>a.v-b.v);
  if(H.res){const ru=new Set(H.res.filter(r=>r.here).map(r=>r.uid));scored.sort((a,b)=>(ru.has(b.h.uid)?1:0)-(ru.has(a.h.uid)?1:0)||a.v-b.v);}
  const seen={};for(const x of scored){if((seen[x.k]=(seen[x.k]||0)+1)>2)continue;const where=nb?' from '+(typeof nbOf==='function'?nbOf(H,x.h):nb[(x.h.uid*7)%nb.length]):'';const s=hearPick(M,H,x.h,x.k,where)||say[x.k][(seen[x.k]-1)%say[x.k].length];const R=H.res&&H.res.find(r=>r.uid===x.h.uid);if(R)R.met=true;sp.push({who:(R?R.name:FIRST[(x.h.uid*13)%FIRST.length])+', '+s[0]+where,txt:s[1],k:x.k,res:!!R,uid:x.h.uid,age:x.h.age});if(sp.length>=4)break;}
  for(const o of H.orgs)if(o.ask&&hallRnd(H)<o.power*0.8){const d=orgDef(H,o.id);const os=orgSpeech(M,H,o,d);sp.push({who:os.who,txt:os.txt,k:d.role==='env'?'env':d.role==='biz'||d.role==='industry'?'tax':d.role==='unions'?'schools':'housing',org:o.id});}
  H.hearing={t:M.t,sp};H.sal={};for(const s of sp)H.sal[s.k]=Math.min(1,(H.sal[s.k]||0)+0.35);}/* each speaker makes their topic count about a third more in every councillor's vote, up to double */

// ---- 311: see c311.js ----

// ---- events: things happen, and you choose ----
function fxRes(H,amt){H.reserves-=amt;if(H.reserves<0){H.spend.works*=1+H.reserves/Math.max(1,H.spend.works);H.reserves=0;}}
function fxOrg(H,id,d){const o=H.orgs.find(x=>x.id===id);if(o)o.rel=clampv(o.rel+d,0,1);for(const b of H.board)if(b.tie===id)b.trust=clampv(b.trust+d*0.4,0,1);}
function fxBuzz(H,d){H.buzz=(H.buzz||0)+d;}
const S$=(H,v)=>+(v*H.gscale).toFixed(3);// scale a Chelsea-sized dollar amount to this town
const EVENTS=[
  {id:'snow',when:(M,H,mo)=>mo===0||mo===1||mo===11,rep:true,title:'Nor’easter',txt:(M,H)=>'Two feet of snow. Plowing, salt and overtime blew through the snow budget by '+fmtM(S$(H,1.2))+'.',
    ch:[{l:'Pay from reserves',n:'Reserves down; streets stay on schedule',fx:(M,H)=>fxRes(H,S$(H,1.2))},
      {l:'Cancel spring paving to cover it',n:'No new money; streets slip',fx:(M,H)=>{H.q.works-=5;fxBuzz(H,-0.02);}},
      {l:'Plow main streets only next time',n:'Half the cost; side streets wait days',fx:(M,H)=>{fxRes(H,S$(H,0.6));H.q.works-=2;fxBuzz(H,-0.05);}}]},
  {id:'contract',when:(M,H,mo)=>mo>=6&&mo<=9,title:'Police and fire arbitration award',txt:(M,H)=>'A state arbitration panel awarded police and firefighters raises of 3% a year for three years, back-dated: '+fmtM(S$(H,1.4))+' this year, and more every year after.',
    ch:[{l:'Pay it',n:'Unions pleased; costs rise for good',fx:(M,H)=>{fxRes(H,S$(H,1.4));H.need.safety*=1.03;H.spend.safety*=1.03;fxOrg(H,'unions',0.15);}},
      {l:'Appeal in court',n:'Legal bills; likely to lose; unions angry',fx:(M,H)=>{fxRes(H,S$(H,0.15));fxOrg(H,'unions',-0.25);H.later.push({t:M.t+8,id:'appeal'});}}]},
  {id:'waterfront',when:(M,H)=>H.id==='chelsea'||/^(rapid|adjacent)$/.test(M.zones[H.z].cat||''),title:'A waterfront development',txt:(M,H)=>'A developer proposes 300 apartments on an industrial site by the water. The zoning board and council have a say; you set the city’s position. Some of the site floods in big storms.',
    ch:[{l:'Support it as proposed',n:'More homes and tax base; flood and industry worries',fx:(M,H)=>{H.later.push({t:M.t+14,id:'units',n:300});fxOrg(H,'devs',0.2);fxOrg(H,'port',-0.1);fxOrg(H,H.id==='chelsea'?'greenroots':'envgroup',-0.2);H.env-=3;}},
      {l:'Support it with 20% affordable and flood protection',n:'Fewer homes, more of them affordable',fx:(M,H)=>{H.later.push({t:M.t+18,id:'units',n:240,aff:48});fxOrg(H,'devs',0.05);fxOrg(H,H.id==='chelsea'?'tnd':'housingnp',0.15);fxOrg(H,H.id==='chelsea'?'greenroots':'envgroup',0.05);}},
      {l:'Oppose it',n:'Keeps industrial jobs; developers walk',fx:(M,H)=>{fxOrg(H,'devs',-0.25);fxOrg(H,'port',0.1);}}]},
  {id:'heatoil',when:(M,H,mo)=>(mo>=10||mo<=1)&&M.shock.energy>0&&H.orgs.some(o=>orgDef(H,o.id).role==='services'),title:'Heating bills come due',
    txt:(M,H)=>{const lv=typeof window!=='undefined'&&window.__liveHeat&&window.__liveHeat();
      return 'Energy prices have jumped'+(lv?': wholesale heating oil in New York Harbor is $'+lv.v.toFixed(2)+' a gallon'+(lv.ch90!=null?', '+(lv.ch90>=0?'up ':'down ')+Math.abs(lv.ch90).toFixed(0)+'% in three months':''):'')+', just as the cold sets in. '+
        'Much of New England’s heating oil arrives through the terminals on Chelsea Creek, and '+(orgDef(H,H.id==='chelsea'?'colab':'services').name)+' says families who heat with oil are calling for help: the state’s fuel assistance covers only part of a winter. It asks the city for '+fmtM(S$(H,0.5))+'.';},
    ch:[{l:'Fund emergency fuel help',n:'Families stay warm; reserves down',fx:(M,H)=>{fxRes(H,S$(H,0.5));fxOrg(H,H.id==='chelsea'?'colab':'services',0.2);fxBuzz(H,0.03);}},
      {l:'Open warming centers and a hotline',n:'Cheaper; helps the worst cases',fx:(M,H)=>{fxRes(H,S$(H,0.12));fxOrg(H,H.id==='chelsea'?'colab':'services',0.05);fxBuzz(H,0.01);}},
      {l:'Point families to the state program',n:'No cost; frozen pipes and angry calls',fx:(M,H)=>{fxOrg(H,H.id==='chelsea'?'colab':'services',-0.15);fxBuzz(H,-0.04);}}]},
  {id:'fuel',when:(M,H)=>H.id==='chelsea',title:'A fuel-storage permit on Chelsea Creek',txt:()=>'A company wants a state permit for new fuel storage tanks on Chelsea Creek. The state environmental agencies decide; the city can only testify.',
    ch:[{l:'Testify against it',n:'Shoreline Justice Collective and neighbors with you; industry not',fx:(M,H)=>{fxOrg(H,'greenroots',0.2);fxOrg(H,'port',-0.15);H.later.push({t:M.t+6,id:'fuel',p:0.35});}},
      {l:'Stay neutral',n:'No one is pleased',fx:(M,H)=>{fxOrg(H,'greenroots',-0.1);H.later.push({t:M.t+6,id:'fuel',p:0.6});}},
      {l:'Support it for the tax base',n:'Industry pleased; neighbors furious',fx:(M,H)=>{fxOrg(H,'port',0.15);fxOrg(H,'greenroots',-0.3);fxBuzz(H,-0.05);H.later.push({t:M.t+6,id:'fuel',p:0.85});}}]},
  {id:'enrol',when:(M,H,mo)=>mo<=2,title:'School enrollment falls',txt:(M,H)=>'Enrollment fell by about '+Math.round(350*H.gscale)+' students. State school aid (Chapter 70) follows students, so it will grow only about 1% next year.',
    ch:[{l:'Merge two elementary schools',n:'Saves money; families upset',fx:(M,H)=>{H.need.schools*=0.97;H.spend.schools*=0.97;H.q.schools-=3;fxBuzz(H,-0.06);fxOrg(H,'unions',-0.1);H.aidG=0.01;}},
      {l:'Keep every school open',n:'The gap grows',fx:(M,H)=>{H.aidG=0.01;}}]},
  {id:'fedcut',when:(M,H)=>H.orgs.some(o=>orgDef(H,o.id).role==='services'),title:'A federal grant is cut',txt:(M,H)=>'A federal grant for food aid and immigrant legal services ended. '+(orgDef(H,H.id==='chelsea'?'colab':'services').name)+' asks the city for '+fmtM(S$(H,0.5))+' to keep the doors open this year.',
    ch:[{l:'Give the full amount from reserves',n:'Keeps services; reserves down',fx:(M,H)=>{fxRes(H,S$(H,0.5));fxOrg(H,H.id==='chelsea'?'colab':'services',0.25);fxBuzz(H,0.03);}},
      {l:'Give half',n:'A compromise',fx:(M,H)=>{fxRes(H,S$(H,0.25));fxOrg(H,H.id==='chelsea'?'colab':'services',0.05);}},
      {l:'Say no',n:'The city can’t replace federal money',fx:(M,H)=>{fxOrg(H,H.id==='chelsea'?'colab':'services',-0.2);fxBuzz(H,-0.03);M.zones[H.z].evictHelp=Math.min(1.2,(M.zones[H.z].evictHelp||1)*1.1);}}]},
  {id:'sale',when:()=>true,title:'An apartment building is sold',txt:(M,H)=>'A 40-unit building '+(H.id==='chelsea'?'on Broadway ':'')+'was sold to an out-of-town investor. Tenants fear big rent increases. '+orgDef(H,H.id==='chelsea'?'tnd':'housingnp').name+' could buy it instead if the city puts in '+fmtM(S$(H,1.5))+'.',
    ch:[{l:'Put in the money',n:'40 homes stay affordable; reserves down',fx:(M,H)=>{fxRes(H,S$(H,1.5));H.builtAff+=40;fxOrg(H,H.id==='chelsea'?'tnd':'housingnp',0.2);fxBuzz(H,0.02);}},
      {l:'Stay out of it',n:'The market decides',fx:(M,H)=>{const z=M.zones[H.z];z.rentU*=1.01;fxOrg(H,H.id==='chelsea'?'colab':'services',-0.1);fxBuzz(H,-0.03);}}]},
  {id:'heat',when:(M,H,mo)=>mo===6||mo===7,title:'A heat wave',txt:(M,H)=>'A week over 95°F.'+(H.id==='chelsea'?' Chelsea has some of the least tree cover and the hottest streets in the region.':''),
    ch:[{l:'Open cooling centers and keep pools open late',n:'A modest cost; keeps people safe',fx:(M,H)=>{fxRes(H,S$(H,0.2));fxBuzz(H,0.02);}},
      {l:'Start a tree-planting program',n:'Costs more now; cooler streets in years',fx:(M,H)=>{fxRes(H,S$(H,0.6));H.env+=5;fxOrg(H,H.id==='chelsea'?'greenroots':'envgroup',0.15);}},
      {l:'Do nothing special',n:'Free',fx:(M,H)=>{fxBuzz(H,-0.04);fxOrg(H,H.id==='chelsea'?'greenroots':'envgroup',-0.1);}}]},
  {id:'bridge',when:(M,H)=>H.id==='chelsea',title:'Route 1 repairs',txt:()=>'MassDOT is starting two years of repairs on the Route 1 viaduct and the Tobin Bridge, as it did in 2018–2022. Traffic will spill onto Chelsea’s streets. The road is the state’s; the detours are yours.',
    ch:[{l:'Ask MassDOT for mitigation money and police details',n:'Their decision; takes months',fx:(M,H)=>{H.detour=24;H.later.push({t:M.t+5,id:'mitig'});}},
      {l:'Pay for police details at the worst intersections',n:'Costs the city',fx:(M,H)=>{H.detour=12;fxRes(H,S$(H,0.4));}},
      {l:'Do nothing',n:'Residents will blame you anyway',fx:(M,H)=>{H.detour=24;fxBuzz(H,-0.05);}}]},
  {id:'surplus',when:(M,H,mo)=>mo>=6&&mo<=8,title:'Extra state aid',txt:(M,H)=>'The Legislature closed the year with a surplus and sent every city one-time aid: '+fmtM(S$(H,1.0))+' for '+H.name+'.',
    ch:[{l:'Put it in reserves',n:'For a rainy day',fx:(M,H)=>{H.reserves+=S$(H,1.0);}},
      {l:'Repave streets',n:'Streets improve now',fx:(M,H)=>{H.q.works+=6;}},
      {l:'Add it to the affordable-housing trust',n:'More homes',fx:(M,H)=>{H.builtAff+=Math.round(S$(H,1.0)*4e6/350000);fxOrg(H,H.id==='chelsea'?'tnd':'housingnp',0.1);}}]},
  {id:'closing',when:(M,H)=>M.firms.some(f=>f.zone===H.z&&f.workers.length>=8),title:'An employer may leave',txt:(M,H)=>{const f=bigFirm(M,H);return(f?firmLabel(f):'A large employer')+', with '+(f?'about '+Math.max(20,Math.round(f.workers.length*(H.scale||1)/10)*10)+' jobs':'many jobs')+', says it may move to a cheaper site. It asks for a 10-year property-tax break (a TIF).';},
    ch:[{l:'Grant the tax break',n:'Jobs stay; less tax revenue',fx:(M,H)=>{H.rev.local-=S$(H,0.3);fxOrg(H,'chamber',0.1);fxOrg(H,'port',0.1);}},
      {l:'Refuse',n:'Some jobs may go',fx:(M,H)=>{const f=bigFirm(M,H);if(f){const ws=f.workers.slice(0,Math.ceil(f.workers.length*0.5));for(const h of ws)fire(M,h,'Laid off when '+firmLabel(f)+' moved out of '+H.name);}fxOrg(H,'port',-0.1);fxBuzz(H,-0.03);}}]},
  {id:'lanes',when:(M,H)=>!!H.lanes,title:'Merchants against the bus lanes',txt:(M,H)=>'Business owners say the bus lanes took their parking and customers. Bus riders say their trips are faster.',
    ch:[{l:'Keep the bus lanes',n:'Riders happy; businesses not',fx:(M,H)=>{fxOrg(H,'chamber',-0.15);}},
      {l:'Remove them',n:'Parking back; buses slower',fx:(M,H)=>{H.lanes=false;fxOrg(H,'chamber',0.1);fxOrg(H,H.id==='chelsea'?'greenroots':'envgroup',-0.1);}}]},
  {id:'pandemic',when:(M,H)=>M.shock&&M.shock.pandemic>0,title:'The pandemic',txt:(M,H)=>(H.id==='chelsea'?'In spring 2020 Chelsea had the highest COVID-19 infection rate in Massachusetts: crowded homes, essential workers who couldn’t stay home, and the hospitals’ laundries and kitchens. Thousands lined up for food; the National Guard delivered boxes. ':'Infections are climbing fastest among people who can’t work from home. ')+'Local public health is the city’s job; the money and the rules come from the state and Washington.',
    ch:[{l:'Fund food distribution and an isolation hotel',n:'With the food pantry; costs reserves',fx:(M,H)=>{fxRes(H,S$(H,1.5));fxOrg(H,H.id==='chelsea'?'colab':'services',0.3);fxBuzz(H,0.06);M.zones[H.z].evictHelp=Math.max(0.5,(M.zones[H.z].evictHelp||1)*0.7);}},
      {l:'Testing and outreach in every language, nothing more',n:'Cheaper; slower to reach people',fx:(M,H)=>{fxRes(H,S$(H,0.4));fxBuzz(H,0.01);}},
      {l:'Wait for state and federal money',n:'It comes, months later',fx:(M,H)=>{fxBuzz(H,-0.08);fxOrg(H,H.id==='chelsea'?'colab':'services',-0.2);H.later.push({t:M.t+4,id:'cares'});}}]},
  {id:'mbtacut',when:(M,H)=>!!(M.transit&&typeof zoneLines==='function'&&zoneLines(M,H.z)),title:'The MBTA cuts bus service',txt:(M,H)=>'Facing its own deficit, the MBTA is cutting bus frequency on routes through '+H.name+' for a year. Buses will come less often; more people will drive. The city has no vote on the MBTA board.',
    ch:[{l:'Pay the MBTA to keep the frequency',n:'Cities can buy extra service; it costs',fx:(M,H)=>{fxRes(H,S$(H,0.8));}},
      {l:'Lobby the Legislature and the governor',n:'Free; works sometimes',fx:(M,H)=>{const z=M.zones[H.z];if(hallRnd(H)<0.4){hallNote(H,M.t,'The Legislature found money to reverse the MBTA cuts.','good');}else{z.busBoost=1.3;M.transit.forceTT=true;H.later.push({t:M.t+12,id:'busback'});fxBuzz(H,-0.03);}}},
      {l:'Accept it',n:'Slower buses for a year',fx:(M,H)=>{const z=M.zones[H.z];z.busBoost=1.3;M.transit.forceTT=true;H.later.push({t:M.t+12,id:'busback'});fxBuzz(H,-0.04);}}]},
  {id:'fare',when:(M,H)=>!!(M.transit&&typeof zoneLines==='function'&&zoneLines(M,H.z)),title:'An MBTA fare increase',txt:()=>'The MBTA board approved a fare increase. Riders in your city, many of them low-wage workers, will pay more. The city can’t set fares.',
    ch:[{l:'Fund free bus passes for low-income residents',n:'Like Boston’s fare-free routes; costs',fx:(M,H)=>{fxRes(H,S$(H,0.5));fxBuzz(H,0.03);fxOrg(H,H.id==='chelsea'?'colab':'services',0.1);}},
      {l:'Write a letter of protest',n:'Free; changes nothing',fx:(M,H)=>{fxBuzz(H,-0.02);}}]},
  {id:'statecut',when:(M,H,mo)=>mo>=6&&mo<=8,title:'The state budget comes in short',txt:(M,H)=>'The Legislature’s final budget, signed in July, set local aid below the governor’s January figure, and the governor held back some Chapter 70 under a mid-year 9C cut. '+H.name+' gets '+fmtM(S$(H,1.8))+' less than you pencilled in.',
    ch:[{l:'Cover it from reserves',n:'Services whole; reserves down',fx:(M,H)=>{fxRes(H,S$(H,1.8));H.rev.aid-=S$(H,1.8);}},
      {l:'Freeze hiring and defer paving',n:'No reserves used; works and admin slip',fx:(M,H)=>{H.rev.aid-=S$(H,1.8);H.q.works-=4;H.q.admin-=3;fxBuzz(H,-0.02);}},
      {l:'Join the mayors lobbying for a supplemental budget',n:'Free; sometimes works by fall',fx:(M,H)=>{H.rev.aid-=S$(H,1.8);if(hallRnd(H)<0.45){hallNote(H,M.t,'The Legislature passed a supplemental budget restoring the aid.','good');H.rev.aid+=S$(H,1.8);}else{fxRes(H,S$(H,0.9));H.q.works-=2;hallNote(H,M.t,'No supplemental budget came; the city split the difference.','warn');}}}]},
  {id:'growth',when:(M,H)=>H.id==='chelsea'||!!(M.zones[H.z].cat),title:'A 500-home project on an industrial site',txt:(M,H)=>'A developer wants to build 500 apartments with ground-floor shops on a '+(H.id==='chelsea'?'former scrapyard near the Silver Line':'former industrial site near transit')+'. It would be the biggest new growth in years: about '+fmtM(S$(H,2.2))+' a year in new taxes once built. Neighbors worry about rents nearby, parking and truck traffic; '+(H.id==='chelsea'?'Shoreline Justice Collective wants air-quality conditions, Two Rivers Community Builders wants a real affordable share, and Casa Unida wants protections for tenants next door':'the housing and tenant groups want conditions')+'.',
    ch:[{l:'Negotiate: 20% affordable, electric buildings, a tenant fund',n:'Slower and smaller; the groups back it; it gets built',fx:(M,H)=>{H.later.push({t:M.t+20,id:'units',n:420,aff:84});H.growthBonus=(H.growthBonus||0)+S$(H,1.6);fxOrg(H,H.id==='chelsea'?'tnd':'housingnp',0.2);fxOrg(H,H.id==='chelsea'?'greenroots':'envgroup',0.15);fxOrg(H,H.id==='chelsea'?'colab':'services',0.1);fxOrg(H,'devs',0.05);fxBuzz(H,0.02);}},
      {l:'Approve it as proposed',n:'All the tax base; a fight at every hearing',fx:(M,H)=>{H.later.push({t:M.t+14,id:'units',n:500});H.growthBonus=(H.growthBonus||0)+S$(H,2.2);fxOrg(H,'devs',0.25);fxOrg(H,H.id==='chelsea'?'greenroots':'envgroup',-0.2);fxOrg(H,H.id==='chelsea'?'colab':'services',-0.15);fxBuzz(H,-0.04);}},
      {l:'Turn it down',n:'No new growth; the squeeze continues',fx:(M,H)=>{fxOrg(H,'devs',-0.3);fxOrg(H,'chamber',-0.1);fxBuzz(H,0.01);}}]},
  {id:'insurance',when:(M,H,mo)=>mo>=1&&mo<=3,title:'The health insurance renewal',txt:(M,H)=>'The city’s health plan renewal came in 11% higher: '+fmtM(S$(H,1.1))+' more next year, for city and school employees alike. Under state law the city can move to the state’s plan (the GIC) or change plan design only by bargaining with the unions.',
    ch:[{l:'Absorb it',n:'Fixed costs rise; nothing else changes',fx:(M,H)=>{H.spend.fixed+=S$(H,1.1);}},
      {l:'Bargain plan changes with the unions',n:'Higher co-pays; saves about half; unions unhappy',fx:(M,H)=>{H.spend.fixed+=S$(H,0.55);fxOrg(H,'unions',-0.15);}},
      {l:'Move to the state’s plan',n:'Saves most of it; a year of fights',fx:(M,H)=>{H.spend.fixed+=S$(H,0.25);fxOrg(H,'unions',-0.3);fxBuzz(H,-0.02);}}]},
  {id:'charter',when:()=>true,title:'Charter school assessment',txt:(M,H)=>'The state approved more charter school seats. Under state law the city’s charter tuition assessment rises by '+fmtM(S$(H,1.0))+' a year; state reimbursement covers only part of it.',
    ch:[{l:'Absorb it from reserves this year',n:'Fixed costs rise for good',fx:(M,H)=>{fxRes(H,S$(H,1.0));H.spend.fixed+=S$(H,1.0);}},
      {l:'Cut city hall to cover it',n:'Services slip',fx:(M,H)=>{H.spend.fixed+=S$(H,1.0);H.spend.admin-=S$(H,1.0);}}]}];
function bigFirm(M,H){return M.firms.filter(f=>f.zone===H.z&&!isHealth(f)).sort((a,b)=>b.workers.length-a.workers.length)[0];}
function eventPick(M,H,t){const mo=(t-1)%12;const ok=EVENTS.filter(e=>(e.rep||!H.events.includes(e.id))&&(typeof eventAllowed!=='function'||eventAllowed(H,e.id))&&e.when(M,H,mo));if(!ok.length)return null;return ok[Math.floor(hallRnd(H)*ok.length)];}
const evS=(v,M,H)=>typeof v==='function'?v(M,H):v;// event text can depend on who is involved
function eventChoose(M,H,i){const P=H.pending;if(!P||P.kind!=='event')return;const e=EVENTS.find(x=>x.id===P.id),c=e&&e.ch[i];if(!c)return;const title=evS(e.title,M,H),l=evS(c.l,M,H);c.fx(M,H);
  hallNote(H,M.t,title+': you chose “'+l.replace(/^“|”$/g,'').replace(/[.]$/,'')+'.”',  'info');if(typeof paper==='function'&&H.paper)paper(H,M.t,title,'City Hall’s choice: '+l.replace(/^“|”$/g,'').replace(/[.]$/,'')+'.');H.pending=null;H.lastChoice={id:e.id,i,t:M.t,title,l};}
// things that come back months later
function laterMonth(M,H,t){const z=M.zones[H.z];
  // talks whose scene never got answered (or never came) end on trust after six months, so nothing hangs forever
  if(H.talks)for(const[id,t0]of Object.entries(H.talks))if(t-t0>=6&&!(H.pending&&H.pending.id==='talks-'+id)){const e=EFFS.find(x=>x.id===id),u=(H.orgs||[]).find(x=>x.id==='unions'),rel=u?u.rel:0.5;if(e)bargainSettle(M,H,e,hallRnd(H)<clampv(0.2+0.75*rel,0.1,0.9),1,t);else delete H.talks[id];}
  for(const L of H.later){if(L.done||t<L.t)continue;L.done=true;
  if(L.id==='units'){const u=Math.max(1,Math.round(L.n/H.scale));z.units+=u;z.added=(z.added||0)+u;if(L.aff)H.builtAff+=L.aff;(H.opened=H.opened||[]).push({t,n:L.n,aff:L.aff||0,u});hallNote(H,t,(L.n>=400?'The new buildings opened: ':'The waterfront building opened: ')+L.n+' apartments'+(L.aff?', '+L.aff+' of them affordable':'')+'.','good');}
  if(L.id==='fuel'){const yes=hallRnd(H)<L.p;if(yes){H.env-=6;fxBuzz(H,-0.04);}hallNote(H,t,'The state '+(yes?'approved':'denied')+' the fuel-storage permit on Chelsea Creek.',yes?'warn':'good');}
  if(L.id==='mitig'){const yes=hallRnd(H)<0.55;if(yes){H.detour=Math.max(0,(H.detour||0)-8);H.grant=(H.grant||0)+S$(H,0.5);}hallNote(H,t,'MassDOT '+(yes?'agreed to pay for police details and signal changes on the detours.':'said no to mitigation money.'),yes?'good':'warn');}
  // a savings tool that needed the unions: the more they trust City Hall, the likelier a deal; if they say no, it can come back in a later budget
  // a savings tool that needed the unions: in a city with scenes the union president comes to your office (story.js, union scenes);
  // elsewhere the deal turns on how much they trust City Hall. If they say no, it can come back in a later budget.
  if(L.id==='bargain'){const e=typeof EFFS!=='undefined'&&EFFS.find(x=>x.id===L.e);if(e){if(H.flags&&typeof SCENES!=='undefined'&&SCENES.some(x=>x.talks===e.id)){H.talks=H.talks||{};H.talks[e.id]=t;const sid='talks-'+e.id;if(!H.pending&&H.seen&&!H.seen.includes(sid)){H.pending={kind:'scene',id:sid,t};H.seen.push(sid);H.lastSceneT=t;}}// the negotiator is at the door the month talks end, unless something else already is
    else{const u=(H.orgs||[]).find(x=>x.id==='unions'),rel=u?u.rel:0.5;bargainSettle(M,H,e,hallRnd(H)<clampv(0.2+0.75*rel,0.1,0.9),1,t);}}}
  if(L.id==='q'){H.q[L.k]=(H.q[L.k]||0)+L.v;if(L.txt)hallNote(H,t,L.txt,L.v>=0?'good':'warn');}// a promise that pays off once the work is actually done
  if(L.id==='busback'){z.busBoost=1;M.transit.forceTT=true;hallNote(H,t,'The MBTA restored bus frequency through '+H.name+'.','good');}
  if(L.id==='cares'){H.reserves+=S$(H,2.0);hallNote(H,t,'Federal relief money arrived: '+fmtM(S$(H,2.0))+' for the city.','good');}
  if(L.id==='era'){z.evictHelp=Math.max(0.5,(z.evictHelp||1)*0.7);hallNote(H,t,'Federal emergency rental assistance reached Chelsea, months after the city asked; caseworkers started clearing the backlog.','good');}
  if(L.id==='fema'){H.reserves+=S$(H,1.0);hallNote(H,t,'FEMA reimbursed most of the isolation hotel: '+fmtM(S$(H,1.0))+' back to reserves.','good');}
  if(L.id==='appeal'){const win=hallRnd(H)<0.25;if(!win){H.need.safety*=1.03;H.spend.safety*=1.03;fxRes(H,S$(H,1.6));}hallNote(H,t,'The court '+(win?'sided with the city on the arbitration award.':'upheld the arbitration award; the city owes the raises plus interest.'),win?'good':'warn');}}
  H.later=H.later.filter(L=>!L.done);}

// ---- every month, called from City Hall ----
function civicMonth(M,H,t){if(!H.orgs)return;const z=M.zones[H.z],mo=(t-1)%12;
  H.buzz=(H.buzz||0)*0.93;H.env+=(50-H.env)*0.01;for(const o of H.orgs)o.rel+=(0.5-o.rel)*0.008;// old quarrels fade
  c311Month(M,H,t);laterMonth(M,H,t);
  // detours from state road work slow every trip in and out of town
  if(H.detour>0){H.detour--;M.roadPen=M.roadPen||{};const p=(M.roadPen[H.z]||0);if(!H.detourOn){H.detourOn=true;M.roadPen[H.z]=p+3;M.transit.forceTT=true;}if(H.detour===0){M.roadPen[H.z]=Math.max(0,p-3);H.detourOn=false;M.transit.forceTT=true;hallNote(H,t,'The state road work is finished; the detours are gone.','good');}}
  // nonprofits' work this year: rental help, flood resilience
  const g=H.grants||{};let svc=0,env=0;for(const id in g){const r=orgDef(H,id).role;if(r==='services')svc=g[id];if(r==='env')env=g[id];}
  {const cur=z.evictHelp||1,tg=1-0.2*svc;z.evictHelp=cur+(tg-cur)*0.1;}z.floodProt=1-0.05*env;H.env+=0.15*env;
  // events, outside budget season
  if(!H.pending&&!(mo>=3&&mo<=5)&&t-H.lastEvent>=3&&hallRnd(H)<0.45){let e=eventPick(M,H,t);if(e&&e.prep&&!e.prep(M,H))e=null;if(e){H.pending={kind:'event',id:e.id,t};H.lastEvent=t;if(!e.rep)H.events.push(e.id);}}
  // nobody chose (no one at the screen): the first choice happens
  else if(H.pending&&H.pending.kind==='event'&&t-H.pending.t>=1)eventChoose(M,H,0);
  if(H.pending&&H.pending.kind==='budget'&&!H.hearing)hallHearing(M,H);
  // end of the term
  if(mo===6)fiscalCheck(M,H,t);
  if(H.scen==='1991'&&!H.over&&!H.scenDone&&t-H.t0>=36){H.scenDone=true;hallNote(H,t,'Three years without a receiver. In 1991 Chelsea didn’t manage it: the state took over on September 11, 1991, and elected government only returned with the 1995 charter.','good');fxBuzz(H,0.08);}
  if(t>=H.termEnd&&!H.pending&&!H.over){H.report=termReport(M,H);H.pending={kind:'term',t};}}
function civicAdopted(M,H,p,log){if(!H.orgs)return;
  for(const o of H.orgs){const met=o.askId&&askMet(H,o,p);o.rel=clampv(o.rel+(met?0.12:-0.04),0,1);o.met=met;}
  if(H.cls&&H.clsLast!==undefined&&H.cls.shift!==H.clsLast){const d=H.cls.shift-H.clsLast;for(const id of ['chamber','port','devs'])fxOrg(H,id,-d*0.5);log.push(d>0?'Businesses say the shift onto commercial property will cost jobs.':'Businesses welcomed the lower commercial rate; homeowners noticed their bills.');}
  if(H.cls)H.clsLast=H.cls.shift;
  if(H.sc){const pr=hallProject(M,H,p),r=pr.spend.schools/pr.need.schools;if(r<0.985)hallNote(H,M.t,'School Committee chair '+H.sc.name+': “This budget means larger classes and fewer aides. The committee will decide what to cut, but the council should know what it voted for.”','warn');else if(r>1.03)hallNote(H,M.t,'School Committee chair '+H.sc.name+' thanked the council: the committee will put the extra money into reading specialists and counsellors.','good');}
  if(typeof councilAdopted==='function')councilAdopted(M,H,p,log);
  // promises: deals made last year must be kept this year, or councillors remember
  for(const old of H.deals||[]){const b=H.board.find(x=>x.name===old.who);if(!b)continue;const kept=(p.deals||[]).some(d=>d.who===old.who)||old.cond==='levy2'&&p.levy<=2.0001||old.k&&(p.d[old.k]||0)>=DEPTS.find(d=>d.k===old.k).g*100;
    if(kept){remember(b,M.t,'favor','You kept your promise: '+old.what);b.trust=clampv(b.trust+0.05,0,1);}
    else{remember(b,M.t,'grudge','You broke your promise: '+old.what);b.trust=clampv(b.trust-0.2,0,1);hallNote(H,M.t,'Councillor '+b.name+' says you broke your promise on '+old.what+'.','bad');}}
  for(const d of p.deals||[]){const b=H.board.find(x=>x.name===d.who);if(b)remember(b,M.t,'promise','You promised '+d.what+' for their vote');}
  H.deals=(p.deals||[]).map(d=>Object.assign({},d));H.grants=Object.assign({},p.grants||H.grants);H.hearing=null;H.sal={};
  // affordable homes from the housing nonprofit's grant, with state tax credits behind it (about 4 dollars per city dollar)
  for(const id in H.grants){const r=orgDef(H,id).role,lv=H.grants[id];if(r==='housing'&&lv){const homes=Math.round(GRANT_LV[lv]*H.gscale*4e6/350000);H.builtAff+=homes;const u=Math.round(homes/H.scale);if(u>0)M.zones[H.z].units+=u;
    if(homes)hallNote(H,M.t,orgDef(H,id).name+' will use the city’s money to build or preserve about '+homes+' affordable homes.','good');}}
  civicAsks(M,H);}
// the term in review
// ---- fiscal distress: when a city can't balance its books, the state steps in (Chelsea 1991: receiver; Springfield 2004: control board; Lawrence 2010: overseer) ----
function fiscalCheck(M,H,t){const tot=DEPTS.reduce((s,d)=>s+H.spend[d.k],H.spend.fixed);const a=H.adoptedLast;const deepCut=a&&a.p&&DEPTS.every(d=>(a.p.d[d.k]||0)<=-2);
  const broke=H.reserves<0.015*tot;const base=hallBase(H);base.draw=0;const structural=hallProject(M,H,base).gap/tot;// what level services would cost beyond what the levy and aid bring in
  H.distress=(broke&&deepCut)||structural>0.06||H.gapLeft>0?(H.distress||0)+1:Math.max(0,(H.distress||0)-1);
  if(H.overseer&&!broke&&H.distress===0&&t-H.overseerT>=24){H.overseer=false;hallNote(H,t,'The state’s fiscal overseer signed off: the city’s books are balanced and the oversight ended.','good');}
  if(H.distress===1&&!H.overseer)hallNote(H,t,'The Division of Local Services flagged '+H.name+' for fiscal distress: no reserves and a budget balanced by cuts. Another year like this and the state steps in.','warn');
  if(H.distress>=2&&!H.overseer){H.overseer=true;H.overseerT=t;hallNote(H,t,'The state appointed a fiscal overseer'+((H.yearOf||2026)>=2010?', as it did in Lawrence in 2010':'')+'. Your budgets now need the overseer’s approval: no reserve draws, and the levy stays within the limit.','bad');}
  if(H.distress>=3){H.over={t,why:'The Legislature placed '+H.name+' under a state control board '+((H.yearOf||2026)>=2004?'(as Springfield in 2004)':'')+' with power over the budget, contracts and hiring. In Chelsea in 1991 this was a receiver with near-total control. Your job ended with it.'};hallNote(H,t,H.over.why,'bad');}}
// families kept in their homes: evictions in your last year, against your first
function evGoal(M,H){const e=H.evHist||[];if(e.length<13)return{txt:'Families kept in their homes',val:'too early to tell',ok:true};const last=e[e.length-1]-e[e.length-13],n=M.hh.filter(h=>h.zone===H.z).length,cap=Math.max(4,Math.round(n*0.02));
  return{txt:'Families kept in their homes: under 2 in 100 evicted last year',val:(n?(last/n*100).toFixed(1):'0')+' in 100',ok:last<cap};}
function termReport(M,H){if(H.ideo&&H.fac&&typeof ideoTermReport==='function'){const r=ideoTermReport(M,H);if(r)return r;}const z=M.zones[H.z],tot=DEPTS.reduce((s,d)=>s+H.spend[d.k],H.spend.fixed),qAvg=DEPTS.reduce((s,d)=>s+H.q[d.k],0)/DEPTS.length,q0=DEPTS.reduce((s,d)=>s+H.q0[d.k],0)/DEPTS.length;
  const rentG=(z.rentU/H.rent0)/(restRent(M,H)/H.rentRest0)-1,orgAvg=H.orgs.reduce((s,o)=>s+o.rel,0)/H.orgs.length;
  const g=[{txt:'Residents approve of the job you’re doing',val:Math.round(H.approval*100)+'%',ok:H.approval>=0.5},
    {txt:H.role.boss==='voters'?'The council still backs you':(/^the /i.test(H.role.boss)?hcapS(H.role.boss):'The '+H.role.boss)+' still back'+(/ and /.test(H.role.boss)?'':'s')+' you',val:Math.round(H.conf*100)+'%',ok:H.conf>=0.5},
    {txt:'Reserves at least 5% of the budget',val:Math.round(H.reserves/tot*100)+'%',ok:H.reserves>=0.05*tot},
    {txt:'City services about as good as when you started',val:Math.round(qAvg)+' vs '+Math.round(q0),ok:qAvg>=q0-4},
    evGoal(M,H),
    {txt:'Community groups and businesses on speaking terms',val:Math.round(orgAvg*100)+'%',ok:orgAvg>=0.5},
    {txt:'Affordable homes built or saved',val:String(H.builtAff),ok:H.builtAff>=Math.round(60*H.gscale)}];
  if(typeof eraGoals==='function')g.push(...eraGoals(M,H));
  const n=g.filter(x=>x.ok).length;const score=Math.round(n*100+H.approval*150+H.conf*100+clampv(H.reserves/tot,0,0.1)*500+Math.min(60,H.builtAff/Math.max(1,H.gscale)/2)-(H.overseer?100:0))*(H.diff==='hard'?1.5:H.diff==='normal'?1.2:1);
  const need=g.length;return{g,stars:n>=need?3:n>=need-2?2:n>=need-4?1:0,style:typeof hallStyle==='function'?hallStyle(M,H):[],end:typeof ERA_END!=='undefined'?ERA_END[H.era||'present']:'',score:Math.round(score),diff:H.diff,t:M.t,years:Math.round((M.t-H.t0)/12)};}
function restRent(M,H){let s=0,n=0;M.zones.forEach((z,i)=>{if(i!==H.z){s+=z.rentU;n++;}});return n?s/n:1;}
function termContinue(H){H.termEnd+=48;H.pending=null;H.report=null;H.terms=(H.terms||1)+1;}
if(typeof module!=='undefined'&&module.exports)Object.assign(module.exports,{CHELSEA_HISTORY,scenario1991,fiscalCheck,civicStart,civicMonth,hallDeals,acceptDeal,eventChoose,termReport,EVENTS,ORGS_CHELSEA});
// how union talks end: share is how much of the savings survive the deal (a compromise keeps half)
function bargainSettle(M,H,e,yes,share,t){if(H.talks)delete H.talks[e.id];const nm=e.deal||e.name.replace(/^./,c=>c.toLowerCase());
  if(yes){if(e.fixed)H.spend.fixed*=1+e.fixed*share;if(e.need)for(const k in e.need)H.need[k]*=1+e.need[k]*share;(H.effT=H.effT||{})[e.id]=t;hallNote(H,t,'The unions signed off on '+nm+(share<1?', on softer terms. About half the savings start now.':'. The savings start now.'),'good');}
  else{H.effUsed=(H.effUsed||[]).filter(x=>x!==e.id);if(H.seen)H.seen=H.seen.filter(x=>x!=='talks-'+e.id);hallNote(H,t,'No deal: the unions turned down '+nm+'. You can try again in a later budget, ideally with more of their trust.','warn');}}
