// ---- every party can sit in these seats: majority-only moments become caucus-aware, and Cape and Islands districts get their own issues ----
// Democrats (and the socialist and business wings) caucus with the majority; Republicans are the minority caucus; independents and libertarians have no caucus at all
const rMaj=R=>!R.party||((typeof PARTY_REP!=='undefined'&&PARTY_REP[R.party])||{}).caucus==='dem';
const rMin=R=>!rMaj(R)&&R.party==='rep',rNone=R=>!rMaj(R)&&!rMin(R);
const rPty=R=>R.party==='rep'?'Republican':R.party==='lib'?'libertarian':'independent';
const CAPE=['Barnstable','Bourne','Brewster','Chatham','Dennis','Eastham','Falmouth','Harwich','Mashpee','Orleans','Provincetown','Sandwich','Truro','Wellfleet','Yarmouth','Aquinnah','Chilmark','Edgartown','Oak Bluffs','Tisbury','West Tisbury','Gosnold','Nantucket'];
const rCape=(M,R)=>(R.parts||[]).some(p=>CAPE.includes(M.zones[p.zi].name));
const rCapeTown=(M,R)=>{const p=(R.parts||[]).find(p=>CAPE.includes(M.zones[p.zi].name));return p?M.zones[p.zi].name:'the Cape';};
if(typeof RSCENES!=='undefined'){
  const S_=id=>RSCENES.find(x=>x.id===id),gate=(id,f)=>{const s=S_(id);if(!s)return;const w=s.when;s.when=w?(M,R)=>f(R)&&w(M,R):(M,R)=>f(R);};
  // chairs, vice-chairs and Speaker races are the majority's to hand out
  gate('rules',R=>!(R.flags&&R.flags.rules));// one rules vote a session, whichever version you got
  for(const id of ['rules','lad1','lad2','lad3','r2-chair','r2-test','r2-speaker'])gate(id,rMaj);
  // stipends: the minority leader hands out ranking-member posts; members with no caucus get none
  gate('stip',R=>rMaj(R)||rMin(R));{const s=S_('stip');if(s){const t0=s.txt,w0=s.who;s.who=(M,R)=>rMin(R)?'The Minority Leader’s chief of staff':w0(M,R);s.txt=(M,R)=>{const t=t0(M,R);return rMin(R)?t.replace('The Speaker would like you to be vice-chair of a committee','The Minority Leader would like you to be the ranking Republican on a committee'):t;};}}
  // the conference committee: the minority gets one seat; independents get none
  gate('s-conf',R=>rMaj(R)||rMin(R));{const s=S_('s-conf');if(s){const t0=s.txt,w0=s.who;s.who=(M,R)=>rMin(R)?'The Senate Minority Leader':w0(M,R);s.txt=(M,R)=>rMin(R)?'“The housing bond is going to conference: three senators, three representatives, behind closed doors. One seat is ours, and I want you in it. You can’t outvote them, but you can make the deal cost less, or make them wish they’d listened.”':t0(M,R);}}
  // the debate question about the Speaker only makes sense inside the majority
  for(const e of [1,2,3]){const s=S_('camp3-'+e);if(!s)continue;const w=s.when;s.when=(M,R)=>rMaj(R)&&w(M,R);
    RSCENES.push({id:'camp3m-'+e,pri:2,when:(M,R)=>!rMaj(R)&&w(M,R),who:()=>'The moderator of the candidates’ forum',
      txt:(M,R)=>'“Your opponent says a'+(R.party==='ind'?'n ':' ')+rPty(R)+' can’t get anything done in a building where one party holds almost every seat. Why should this district send you back?”',
      ch:[{l:'“Here’s what I passed with Democrats’ votes.”',n:'Works if the list is real',fx:(M,R)=>{rFl(M,R,'debate'+e,'record');R.primaryAdj=(R.primaryAdj||0)+((R.cross||0)>=0.08?0.03:-0.01);}},
        {l:'“Someone has to be the check on one-party rule.”',n:'Your base cheers; the middle shrugs',fx:(M,R)=>{rFl(M,R,'debate'+e,'check');polBump(R,R.party,5);polBump(R,'ind',-2);}},
        {l:'“I answer to this district, not a caucus.”',n:'Independents like it',fx:(M,R)=>{rFl(M,R,'debate'+e,'dodge');polBump(R,'ind',4);}}]});}
  RSCENES.push(
  // the opening rules vote, seen from outside the majority
  {id:'rules-m',at:2,when:(M,R)=>!rMaj(R)&&!R.flags.rules,who:(M,R)=>rMin(R)?'The Minority Leader':'A reporter from the State House News Service',
    txt:(M,R)=>rMin(R)?'“The rules package comes up Thursday. It keeps committee votes private and lets bills sit until the end of session. We’ll offer amendments to open it up. They’ll fail. Will you speak for them, or vote with the majority and keep a door open?”':'“The rules package comes up Thursday: private committee votes, bills that sit until the end of session. Without a caucus, you get no say in writing it. How will you vote?”',
    ch:[{l:'Speak for opening committee votes',n:'It fails; good-government groups notice',fx:(M,R)=>{R.flags.rules='reform';(R.ft=R.ft||{}).rules=M.t;R.rebel=(R.rebel||0)+1;R.trust=clampv(R.trust-0.04,0,1);polBump(R,'ind',3);}},
      {l:'Vote for the rules with the majority',n:'A door stays open; your base wonders why',fx:(M,R)=>{R.flags.rules='yes';(R.ft=R.ft||{}).rules=M.t;R.trust=clampv(R.trust+0.05,0,1);polBump(R,R.party,-2);}},
      {l:'Vote no and say nothing',n:'Nobody notices',fx:(M,R)=>{R.flags.rules='no';(R.ft=R.ft||{}).rules=M.t;}}]},
  // Cape and Islands: housing lost to summer, the water, the bridges, the fishing grounds
  {id:'c-house',pri:2,when:(M,R)=>rCape(M,R)&&rMon(M,R)>=4&&!R.flags.chouse,who:(M,R)=>'The housing coordinator in '+rCapeTown(M,R),txt:(M,R)=>'“Another forty year-round homes went to summer rentals this year. Our new teachers live forty minutes away, and two of the ambulance crew sleep in their cars in August. The towns want something from the State House this session.”',
    ch:[{l:'Let towns tax short-term rentals more and build year-round housing with it',n:'Housing advocates cheer; rental owners organize',fx:(M,R)=>{rFl(M,R,'chouse','tax');rApp(R,0.008);polBump(R,'dem',4);polBump(R,'dsa',3);polBump(R,'biz',-3);polBump(R,'lib',-3);}},
      {l:'Allow accessory apartments and small multifamily homes by right',n:'More homes, fewer town votes; neighbors object',fx:(M,R)=>{rFl(M,R,'chouse','zoning');rApp(R,0.004);polBump(R,'lib',4);polBump(R,'biz',3);polBump(R,'rep',-2);}},
      {l:'Leave it to the towns: local control, no new state mandate',n:'Town halls agree; the waiting list doesn’t shrink',fx:(M,R)=>{rFl(M,R,'chouse','local');polBump(R,'rep',4);polBump(R,'ind',2);polBump(R,'dem',-2);}}]},
  {id:'c-water',pri:2,when:(M,R)=>rCape(M,R)&&rMon(M,R)>=8&&!R.flags.cwater,who:()=>'A shellfish warden',txt:(M,R)=>'“The pond by the harbor closed again for algae, and the bay’s eelgrass is half what it was. It’s nitrogen, mostly from septic systems. The state’s new rules make homeowners upgrade, at up to thirty thousand dollars each. People are furious either way.”',
    ch:[{l:'Fight for state money to build sewers',n:'Expensive; it takes years, but the water gets better',fx:(M,R)=>{rFl(M,R,'cwater','sewers');rApp(R,0.01);R.trust=clampv(R.trust-0.02,0,1);polBump(R,'dem',3);polBump(R,'lib',-2);}},
      {l:'Keep the rules, add low-interest loans and longer deadlines',n:'A middle path homeowners can live with',fx:(M,R)=>{rFl(M,R,'cwater','loans');rApp(R,0.006);polBump(R,'ind',3);polBump(R,'biz',2);}},
      {l:'Fight the mandate as an unfunded burden on homeowners',n:'Popular at the town meeting; the water waits',fx:(M,R)=>{rFl(M,R,'cwater','fight');rApp(R,0.004);polBump(R,'rep',4);polBump(R,'lib',3);polBump(R,'dem',-3);}}]},
  {id:'c-bridge',pri:2,when:(M,R)=>rCape(M,R)&&rMon(M,R)>=12&&!R.flags.cbridge,who:()=>'A transportation planner for the Cape’s regional commission',txt:(M,R)=>'“The federal government and the state are splitting the cost of replacing the two bridges over the canal. The state’s share has to be in the budget, or the federal money waits. Every summer Saturday the traffic backs up for miles. What do you push for?”',
    ch:[{l:'The state’s share now, even if other projects wait',n:'The Cape cheers; other members resent it',fx:(M,R)=>{rFl(M,R,'cbridge','now');rApp(R,0.014);R.trust=clampv(R.trust-0.03,0,1);}},
      {l:'Tolls on the new bridges to cover the state’s share',n:'It pays for itself; commuters are livid',fx:(M,R)=>{rFl(M,R,'cbridge','tolls');rApp(R,-0.012);polBump(R,'lib',3);polBump(R,'biz',2);polBump(R,'ind',-3);}},
      {l:'Go along with leadership’s timeline',n:'Slower; you’ll be owed one',fx:(M,R)=>{rFl(M,R,'cbridge','wait');R.trust=clampv(R.trust+0.04,0,1);rApp(R,-0.004);}}]},
  {id:'c-fish',pri:2,when:(M,R)=>rCape(M,R)&&rMon(M,R)>=16&&!R.flags.cfish,who:(M,R)=>'A fishing boat captain from '+rCapeTown(M,R),txt:(M,R)=>'“The offshore wind lease sits on grounds my family has fished for three generations. The developers say there’s room for both. The insurance company doesn’t think so. Whose side are you on?”',
    ch:[{l:'Back the wind farm, with a fund for fishermen who lose income',n:'Climate groups cheer; the dock isn’t sure',fx:(M,R)=>{rFl(M,R,'cfish','fund');rApp(R,0.004);polBump(R,'dem',3);polBump(R,'dsa',2);polBump(R,'rep',-2);}},
      {l:'Push to slow the lease until the fishing grounds are studied',n:'The harbor is with you; the state isn’t',fx:(M,R)=>{rFl(M,R,'cfish','slow');rApp(R,0.008);polBump(R,'rep',3);polBump(R,'lib',2);polBump(R,'dem',-3);}},
      {l:'Demand port jobs and maintenance work on the Cape as the price',n:'Both sides call it fair; nobody gets all they want',fx:(M,R)=>{rFl(M,R,'cfish','jobs');rApp(R,0.006);polBump(R,'ind',3);polBump(R,'biz',2);}}]});}
// ---- the rest of the state outside Greater Boston: western Massachusetts, the South Coast, Worcester County ----
const rCoOf=(M,p)=>{const z=M.zones[p.zi];return z&&typeof MA_GOV!=='undefined'&&MA_GOV[z.id]?MA_GOV[z.id].county:'';};
const rIn=(M,R,cos)=>(R.parts||[]).some(p=>cos.includes(rCoOf(M,p))),rInTown=(M,R,cos)=>{const p=(R.parts||[]).find(p=>cos.includes(rCoOf(M,p)));return p?M.zones[p.zi].name:'the district';};
const WEST=['Berkshire','Franklin','Hampshire','Hampden'],SOUTH=['Bristol'],CENT=['Worcester'];
// three answers to each: one for those who'd have the state pay, one for markets and zoning, one for local control; each moves different voters
const regScene=(id,cos,at,who,txt,ch,pri)=>({id,pri:pri||2,when:(M,R)=>rIn(M,R,cos)&&rMon(M,R)>=at&&!R.flags[id],who:(M,R)=>who(rInTown(M,R,cos)),txt:(M,R)=>txt(rInTown(M,R,cos)),
  ch:ch.map(([l,n,ap,tr,b])=>({l,n,fx:(M,R)=>{rFl(M,R,id,l);if(ap)rApp(R,ap);if(tr)R.trust=clampv(R.trust+tr,0,1);for(const k in b)polBump(R,k,b[k]);}}))});
if(typeof RSCENES!=='undefined')RSCENES.push(
  regScene('w-school',WEST,6,t=>'The superintendent of a regional school district near '+t,t=>'“Enrollment is down by a third since 2000. Our buses run forty minutes each way, and the state’s school aid formula was built for districts that grow. Next year we close a school or cut the music program.”',
    [['Fight for more state aid for rural schools','Costs the state; the hill towns notice',0.01,-0.02,{dem:3,dsa:2,lib:-2}],
     ['Push districts to merge and share services','Saves money; nobody wants to lose their school',-0.004,0.01,{biz:3,lib:3,ind:-1}],
     ['Keep the schools local and ask for a study first','The towns are grateful; the deficit stays',0.006,0,{rep:3,ind:3,biz:-1}]]),
  regScene('w-net',WEST,10,t=>'A select board member from '+t,t=>'“Half the town still can’t get real internet, and there are roads where you can’t call an ambulance. The carriers say it doesn’t pay to wire us. We’re tired of waiting.”',
    [['State money for town-owned fiber','Works where it’s tried; it takes years',0.01,-0.01,{dem:3,dsa:3,lib:-2}],
     ['Tax credits for carriers that build out','Faster on paper; the carriers choose where',0.004,0.01,{biz:3,lib:2,rep:2}],
     ['Hold the carriers to the coverage they promised','Popular; regulators move slowly',0.008,0,{ind:4,rep:1}]]),
  regScene('w-rail',WEST,14,t=>'A rail advocate from '+t,t=>'“More passenger trains between Boston, Springfield and Pittsfield would bring people out here and let people here work there. It’s in the plans. It isn’t in the budget. Will you fight for it?”',
    [['Fund more trains now','Your region cheers; members from elsewhere grumble',0.012,-0.02,{dem:4,dsa:2}],
     ['Only with federal money and ridership targets','Careful; slower',0.004,0.01,{biz:3,ind:3}],
     ['Fix the roads and bridges first','Practical to some, small-minded to others',0.002,0.01,{rep:4,lib:3,dem:-2}]]),
  regScene('sc-rail',SOUTH,6,t=>'A commuter from '+t,t=>'“The trains to Boston finally run, and I take them. But there are few trips, almost none on weekends, and a missed train means a two-hour wait. People are going back to driving.”',
    [['Press the MBTA, and the budget, for more trips','More service; the state pays',0.01,-0.01,{dem:3,dsa:3}],
     ['Allow more housing by the new stations','More riders, more homes; neighbors object',0.004,0.01,{lib:3,biz:3,rep:-1}],
     ['Hold the line on what the towns pay the MBTA','Town budgets thank you; service stays thin',0.004,0,{rep:3,ind:3,dsa:-2}]]),
  regScene('sc-port',SOUTH,10,t=>'A scallop boat owner from '+t,t=>'“The port is the most valuable fishing port in the country, and now the wind companies want the piers too. There’s work in that, and there’s risk. The harbor wants to know where you stand.”',
    [['Training so local workers get the wind jobs','Jobs at home; it costs the state',0.008,-0.01,{dem:3,dsa:2}],
     ['Tax breaks for port businesses, wind and fishing alike','Business is pleased; critics call it a giveaway',0.004,0.01,{biz:4,lib:2}],
     ['Fishing comes first at the piers','The fleet is with you; the developers aren’t',0.008,0,{rep:3,ind:2,dem:-2}]]),
  regScene('sc-mill',SOUTH,14,t=>'A city planner in '+t,t=>'“The old mill on the river is for sale. One buyer wants two hundred apartments. Another wants to bring back manufacturing: eighty jobs, if the state helps with the cleanup. We can’t do both.”',
    [['Back the apartments','Homes, sooner',0.006,0,{lib:3,dem:2,dsa:1}],
     ['Back the factory, with state cleanup money','Jobs, if they come',0.008,-0.01,{rep:3,biz:3,ind:1}],
     ['Push for both: housing on top, workshops below','A harder deal to put together',0.004,0.01,{ind:3,dem:1}]]),
  regScene('ce-wh',CENT,6,t=>'A resident of '+t,t=>'“Three new warehouses went up by the highway. The jobs are real, but trucks come through the town center all night, and the road is falling apart. The town says its hands are tied.”',
    [['Let towns charge fees and set truck routes','Towns get leverage; developers threaten to go elsewhere',0.008,0,{dem:3,ind:3,biz:-3}],
     ['Welcome the jobs; speed up the permits','Business likes it; neighbors don’t',0,0.01,{biz:4,lib:3,rep:2,dsa:-3}],
     ['State road money for a truck bypass','Everyone likes it; it takes years',0.008,-0.01,{ind:2,rep:2,dem:1}]]),
  regScene('ce-solar',CENT,10,t=>'A farmer in '+t,t=>'“A solar company offered me more for my back forty than I make farming it in a decade. My neighbors hate it: they’d rather see trees. The state wants solar. The town wants rules. I want to keep my farm.”',
    [['State rules that favor rooftops and parking lots','Forests stay; solar costs more',0.006,0,{dem:3,ind:3,lib:-2}],
     ['It’s the landowner’s call','Farmers agree; the neighbors don’t',0.002,0,{lib:4,rep:3,dem:-1}],
     ['Pay farmers to farm under the panels','Both, for a price',0.006,-0.01,{biz:3,dem:2}]]));
// ---- Greater Boston's suburbs, the North Shore and Merrimack Valley, and the South Shore ----
const BURBS=['Middlesex','Norfolk'],NORTH=['Essex'],SOUTHSH=['Plymouth'];
if(typeof RSCENES!=='undefined')RSCENES.push(
  regScene('b-zoning',BURBS,6,t=>'A member of the planning board in '+t,t=>'“The state says we have to zone for apartments near the station. Half the room at last night’s meeting called it a land grab; the other half are teachers and nurses who can’t afford to live here. The town wants to know where you stand.”',
    [['Back the state law and help the town comply','Housing gets built, slowly; the loud half of the room is angry',0.002,0.02,{dem:3,lib:2,biz:2,rep:-2}],
     ['Push for more state money for towns that comply','A carrot, not a stick; it costs the state',0.008,-0.01,{dem:2,ind:3}],
     ['Fight to let towns decide for themselves','Popular at town meeting; the waiting lists grow',0.008,-0.01,{rep:4,ind:2,dsa:-3}]]),
  regScene('b-school',BURBS,12,t=>'A parent at a school committee meeting in '+t,t=>'“Our class sizes went from 20 to 27 in three years. The town says Proposition 2½ won’t let it raise more without an override, and the last override failed. What is the state going to do?”',
    [['More state school aid for growing districts','Costs the state; parents are grateful',0.01,-0.02,{dem:3,dsa:2,lib:-2}],
     ['Make overrides easier to pass','The town decides; taxpayers worry',0.004,0,{dem:2,ind:2,rep:-3}],
     ['Find savings first: share services with nearby towns','Sensible to some, stingy to others',0.002,0.01,{rep:3,lib:3,biz:2}]]),
  regScene('n-mill',NORTH,6,t=>'A city councillor from '+t,t=>'“The mill buildings along the river are filling up again: small manufacturers, artists, startups. The landlords want to turn the rest into luxury lofts. Our residents want jobs and homes they can afford. We need the state’s help with one or the other.”',
    [['Tax credits to keep space for manufacturing','Jobs, if the firms come',0.006,0,{biz:3,rep:2,ind:2}],
     ['State money for affordable homes in the mills','Homes for residents; the landlords sulk',0.008,-0.01,{dem:3,dsa:3}],
     ['Let the market decide what the mills become','Fast, and not for everyone',0,0.01,{lib:4,biz:2,dsa:-3}]]),
  regScene('n-coast',NORTH,12,t=>'A harbormaster from '+t,t=>'“The winter storms took out part of the seawall again, and the marsh behind it floods at every big tide. The town can’t pay for this alone. Do we rebuild the wall, raise the road, or start moving people back from the water?”',
    [['State money to rebuild the seawall','Safe for now; the next storm will test it',0.012,-0.02,{rep:2,ind:2,dem:1}],
     ['Restore the marsh to take the water','Cheaper, slower; some homes stay at risk',0.006,0,{dem:3,dsa:2}],
     ['Buy out the homes that flood most, if owners want','Hard choices; it saves money over time',0.002,0.01,{lib:2,biz:2,ind:2,rep:-1}]]),
  regScene('p-sprawl',SOUTHSH,6,t=>'A selectman from '+t,t=>'“Every farm that sells becomes a subdivision. Route 3 is a parking lot at seven in the morning, and our wells are running lower in August. We’re growing faster than we can pay for.”',
    [['State money for open space and water protection','The land stays green; the towns pay a share',0.006,-0.01,{dem:3,ind:2}],
     ['More commuter rail and fewer cars','A long-term bet; costs the state',0.006,-0.01,{dem:2,dsa:2,rep:-1}],
     ['Let towns set their own pace on growth','Local control; growth goes where it can',0.006,0,{rep:4,lib:2,biz:-1}]]),
  regScene('p-plant',SOUTHSH,12,t=>'A shellfisherman from '+t,t=>'“The old nuclear plant is being taken apart, and the company wants to release its treated wastewater into the bay. They say it’s safe. My customers don’t care what they say. Neither do I.”',
    [['Push the state to block the release','The bay is with you; the cleanup slows down',0.012,-0.01,{dem:2,ind:3,rep:2}],
     ['Demand independent testing, then decide','Careful; nobody is fully satisfied',0.006,0.01,{ind:2,biz:2,dem:1}],
     ['Let the federal regulators decide','It’s their call by law; locals call it a dodge',-0.006,0.01,{lib:3,biz:2}]]));
// ---- Greater Boston outside Chelsea: the suburbs and the North and South Shores, and the rest of Suffolk County ----
const SUBS=['Middlesex','Norfolk','Essex','Plymouth'],SUFF=['Suffolk'];
if(typeof RSCENES!=='undefined')RSCENES.push(
  regScene('gb-zone',SUBS,6,t=>'A planning board member in '+t,t=>'“The MBTA Communities law says we have to zone for apartments near the station. Half the town says it will ruin the place; the other half says their kids can’t afford to live here. The state can withhold grants if we don’t comply. Where are you?”',
    [['Back the law: towns near transit should zone for homes','Housing groups cheer; the town meeting doesn’t',0.004,0.02,{dem:3,lib:2,biz:3,rep:-3}],
     ['Push the state for more time and more say for towns','The town is grateful; the law stays',0.01,-0.01,{ind:3,rep:2,dsa:-2}],
     ['Repeal the mandate: zoning belongs to towns','Popular at home; leadership is cold',0.008,-0.03,{rep:4,ind:2,dem:-3}]]),
  regScene('gb-override',SUBS,10,t=>'The school committee chair in '+t,t=>'“We’re asking voters for a Proposition 2½ override: about $400 a year on the average tax bill, or we cut forty teaching jobs. Seniors on fixed incomes are scared of the bill. Parents are scared of the cuts. They want to know what you think.”',
    [['Endorse the override','Parents rally; some seniors feel abandoned',0.006,0,{dem:3,dsa:2,lib:-3}],
     ['Stay out of it, and push the state for more school aid','Safe; the aid is a long shot',0.006,0.01,{ind:3,biz:1}],
     ['Oppose it: taxes are high enough','Taxpayer groups thank you; the schools don’t',0.004,0,{rep:4,lib:4,dem:-3}]]),
  regScene('gb-rail',SUBS,14,t=>'A commuter on the platform in '+t,t=>'“The train comes once an hour off-peak, and the highway is parked from six to ten. The plans for faster, more frequent trains have been around for years. Is anyone going to pay for them?”',
    [['Push for state money for more frequent trains','Your commuters are with you',0.01,-0.02,{dem:3,dsa:2,ind:1}],
     ['Fix the highway bottlenecks first','Drivers like it; it takes years too',0.006,0.01,{rep:3,biz:2}],
     ['Tie new money to MBTA reforms and audits','Reformers like it; the unions don’t',0.004,0,{lib:3,ind:3,biz:2,dsa:-2}]]),
  regScene('bos-office',SUFF,15,t=>'A building owner downtown',t=>'“A quarter of the offices downtown are empty, and their tax bills are falling, which pushes more of the tax onto homes. I’d convert my building to apartments if the numbers worked. Right now they don’t.”',
    [['State tax credits for office-to-home conversions','Homes downtown; the state pays part',0.006,0,{dem:2,biz:3,lib:1}],
     ['Let the city shift more tax onto commercial property','Homeowners are spared; business warns of more vacancies',0.008,0,{dsa:3,dem:2,biz:-3}],
     ['Cut the red tape on conversions; no new money','Cheap; slower',0.004,0.01,{lib:3,rep:3,ind:2}]],1),
  regScene('bos-flood',SUFF,19,t=>'A resident of the waterfront in '+t,t=>'“King tides already put water in the street twice a year. The flood maps say it gets worse every decade. The city has a plan for berms and raised parks. It needs state money.”',
    [['Fight for state money for the flood plan','Expensive; the waterfront is grateful',0.01,-0.02,{dem:3,dsa:2}],
     ['Require new buildings to build higher and pay for protection','Developers grumble; the cost shifts to them',0.006,0,{dsa:2,dem:2,biz:-3}],
     ['Local first: the city and owners should carry it','Taxpayers elsewhere agree; the waterfront doesn’t',0.002,0.01,{rep:3,lib:3,dem:-2}]],1));
