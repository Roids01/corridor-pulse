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
