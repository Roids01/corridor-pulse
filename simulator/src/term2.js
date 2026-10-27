// Second terms: what you postponed comes back, what you promised comes due, and seniority buys you one big thing.
// Each scene appears only in a second term; follow-ups only on the road you took.

// ---- City Hall ----
const t2=H=>(H.terms||1)>=2;
const T2_CITY=[
  // the high school that's been "next year" for a decade
  {id:'sx-school',era:'present',when:(M,H)=>t2(H)&&M.t-(H.termEnd-48)>=3,who:H=>who(H,'sup'),txt:()=>'“The high school’s heating failed again in January. The state school building authority will pay about half of a new building if we commit now; miss this window and we wait years for the next one. The other half needs a debt-exclusion vote: a temporary tax increase, for twenty-five years.”',
    ch:[{l:'Commit, and put the debt exclusion on the ballot',n:'Voters decide; it shapes a generation',fx:(M,H)=>{fl(M,H,'sxs','ballot');H.pc=Math.max(0,(H.pc||0)-10);}},
      {l:'Patch the building and wait for a better year',n:'Cheaper now; the problem stays',fx:(M,H)=>{fl(M,H,'sxs','patch');fxRes(H,S$(H,0.5));H.q.schools-=2;facBump(H,'dem',-4);facBump(H,'rep',3);}}]},
  {id:'sx-vote',where:'The city clerk’s office',era:'present',pri:1,when:(M,H)=>H.flags.sxs==='ballot'&&since(M,H,'sxs')>=5,who:()=>'The city clerk',txt:()=>'“The high school debt exclusion is on Tuesday’s ballot. Homeowners will see it on their bills; renters will see it in the building their kids walk into. The last poll had it close.”',
    ch:[{l:'Campaign for it, door to door',n:'Your political capital rides on it',fx:(M,H)=>{const yes=hallRnd(H)<0.3+H.approval*0.5+(H.fac.dem.sup-50)/200;fl(M,H,'sxv',yes?'won':'lost');if(yes){H.q.schools+=6;paper(H,M.t,'Voters approve a new high school','The state pays about half');facBump(H,'dem',8);fxBuzz(H,0.04);}else{paper(H,M.t,'Voters reject the high school debt exclusion','Back to the drawing board');fxBuzz(H,-0.03);H.pc=Math.max(0,(H.pc||0)-8);}}},
      {l:'Stay neutral and let voters decide',n:'Less risk to you; less chance it passes',fx:(M,H)=>{const yes=hallRnd(H)<0.2+H.approval*0.4;fl(M,H,'sxv',yes?'won':'lost');if(yes){H.q.schools+=6;paper(H,M.t,'Voters approve a new high school','');}else paper(H,M.t,'Voters reject the high school debt exclusion','');}}]},
  // the union contract comes due
  {id:'sx-contract',era:'present',when:(M,H)=>t2(H)&&M.t-(H.termEnd-48)>=6,who:H=>who(H,'union'),txt:(M,H)=>'“Four years of tight budgets'+((H.effUsed||[]).includes('gic')?', and you moved us to the state health plan':'')+'. Our contract is up. We’re asking 4% a year for three years. Arbitration would give us close to it anyway, and you know it.”',
    ch:[{l:'Settle at 3.5%',n:'Labor peace; fixed costs rise',fx:(M,H)=>{fl(M,H,'sxc','settle');H.spend.fixed*=1.01;fxOrg(H,'unions',0.15);facBump(H,'dem',5);facBump(H,'rep',-4);}},
      {l:'Hold at 2.5% and go to arbitration',n:'A year of bad blood; maybe a better number',fx:(M,H)=>{fl(M,H,'sxc','arb');fxOrg(H,'unions',-0.15);if(hallRnd(H)<0.6)H.spend.fixed*=1.008;facBump(H,'rep',5);facBump(H,'dem',-5);}},
      {l:'Trade: a bigger raise for a cheaper health plan',n:'Costs political capital; both sides get something',fx:(M,H)=>{fl(M,H,'sxc','trade');H.pc=Math.max(0,(H.pc||0)-8);H.spend.fixed*=1.005;fxOrg(H,'unions',0.05);facBump(H,'ind',5);}}]},
  // the creek floods
  {id:'sx-flood',era:'present',when:(M,H)=>t2(H)&&M.t-(H.termEnd-48)>=10,who:()=>'The emergency management director',txt:()=>'“A king tide and a nor’easter put Marginal Street under two feet of water, and the creek came up behind the fuel terminals. Federal resilience money can pay for most of a flood barrier, but we owe a local match and the paperwork takes a year.”',
    ch:[{l:'Apply, and budget the local match',n:'Costs reserves; the waterfront is protected in a few years',fx:(M,H)=>{fl(M,H,'sxf','barrier');fxRes(H,S$(H,1));H.env=(H.env||50)+3;fxOrg(H,'greenroots',0.1);fxOrg(H,'port',0.05);facBump(H,'ind',4);}},
      {l:'Ask the terminals to pay for it',n:'Costs political capital; industry pushes back',fx:(M,H)=>{fl(M,H,'sxf','industry');H.pc=Math.max(0,(H.pc||0)-8);fxOrg(H,'port',-0.12);facBump(H,'dsa',5);facBump(H,'biz',-5);}},
      {l:'Sandbags and pumps for now',n:'Cheap; the next storm will be worse',fx:(M,H)=>{fl(M,H,'sxf','pumps');fxRes(H,S$(H,0.1));fxBuzz(H,-0.02);}}]},
  // what you leave behind
  {id:'sx-heir',era:'present',when:(M,H)=>t2(H)&&M.t-(H.termEnd-48)>=30,who:H=>'Council President '+H.board[0].name,txt:()=>'“People are asking whether you’ll want a third contract, or whether we should start a search. Either way, the council wants to know what comes after you. The deputy you trained, or someone from outside?”',
    ch:[{l:'Groom your deputy',n:'Continuity; your base relaxes',fx:(M,H)=>{fl(M,H,'sxh','deputy');if(H.ideo)facBump(H,H.ideo,6);}},
      {l:'Recommend a national search',n:'Fresh eyes; independents approve',fx:(M,H)=>{fl(M,H,'sxh','search');facBump(H,'ind',6);}}]}];
if(typeof SCENES!=='undefined')for(const s of T2_CITY){s.alt=1;SCENES.push(s);}
if(typeof STORY_ARCS!=='undefined'&&STORY_ARCS.present)STORY_ARCS.present.push(['More of the second term',[['sx-school','The high school'],['sx-vote','The debt exclusion'],['sx-contract','The contract'],['sx-flood','The creek floods'],['sx-heir','What comes after you']]]);

// ---- State House ----
const r2=R=>(R.terms||1)>=2;
const T2_REP=[
  {id:'r2-chair',pri:1,when:(M,R)=>r2(R)&&!R.flags.r2chair&&R.trust>=0.45,who:()=>'The Speaker',txt:(M,R)=>'“You’ve been here long enough to know how it works. I’d like you to chair '+(R.committee?COMMITTEES.find(c=>c.k===R.committee).name:'a committee')+'. Chairs move bills, and chairs vote with leadership on the big ones.”',
    ch:[{l:'Accept the gavel',n:'Your bills move; your votes are spoken for',fx:(M,R)=>{rFl(M,R,'r2chair','yes');R.chair=true;R.title='Chair';R.trust=clampv(R.trust+0.08,0,1);polBump(R,'ind',-3);if(repParty(R).caucus!=='dem')polBump(R,repParty(R).core,-6);}},
      {l:'Decline and keep your independence',n:'Reformers notice; leadership doesn’t forget',fx:(M,R)=>{rFl(M,R,'r2chair','no');R.trust=clampv(R.trust-0.06,0,1);polBump(R,'ind',6);polBump(R,repParty(R).core,4);}}]},
  {id:'r2-test',when:(M,R)=>R.flags.r2chair==='yes'&&rSince(M,R,'r2chair')>=4,who:()=>'The Majority Leader',txt:()=>'“Big vote Thursday: the leadership’s tax package. It includes a cut your district likes and a carve-out your district hates. Chairs vote yes.”',
    ch:[{l:'Vote yes, as a chair does',n:'Trust holds; your base grumbles',fx:(M,R)=>{rFl(M,R,'r2test','yes');R.trust=clampv(R.trust+0.04,0,1);R.loyal++;rApp(R,-0.02);}},
      {l:'Vote no and risk the gavel',n:'The gavel may go; the district notices',fx:(M,R)=>{rFl(M,R,'r2test','no');R.rebel++;rApp(R,0.03);if(rRnd(R)<0.5){R.chair=false;R.title=null;repNote(R,M.t,'Leadership took back your gavel.','warn');}R.trust=clampv(R.trust-0.1,0,1);}}]},
  {id:'r2-speaker',where:'A State House hallway',when:(M,R)=>r2(R)&&rMon(M,R)>=30,who:()=>'A colleague in the hallway',txt:(M,R)=>'“The Speaker is stepping down at the end of the session. Two people are counting votes: the Majority Leader, who’ll keep things as they are, and a reformer who wants committee votes made public. Nobody likes to be on the losing side of a Speaker’s race.”',
    ch:[{l:'Back the Majority Leader',n:'The safe side, probably',fx:(M,R)=>{const win=rRnd(R)<0.7;rFl(M,R,'r2spk',win?'insider-won':'insider-lost');R.trust=clampv(R.trust+(win?0.08:-0.12),0,1);}},
      {l:'Back the reformer',n:'A long shot that remembers who stood with it',fx:(M,R)=>{const win=rRnd(R)<0.3;rFl(M,R,'r2spk',win?'reform-won':'reform-lost');R.trust=clampv(R.trust+(win?0.2:-0.15),0,1);polBump(R,'ind',5);rApp(R,0.02);}},
      {l:'Stay neutral until the votes are counted',n:'Nobody’s ally',fx:(M,R)=>{rFl(M,R,'r2spk','neutral');R.trust=clampv(R.trust-0.03,0,1);}}]},
  {id:'r2-return',when:(M,R)=>r2(R)&&rMon(M,R)>=26&&R.helped>=6,who:()=>'A constituent you helped two years ago',txt:()=>'“You got my mother’s MassHealth fixed when nobody else would. Now I run a small bakery on Broadway and I want to help you. I can host a fundraiser, or I can tell you what’s really going on with small businesses here.”',
    ch:[{l:'Host the fundraiser',n:'Money for the campaign',fx:(M,R)=>{rFl(M,R,'r2ret','fund');R.chest=(R.chest||0)+1;polBump(R,'biz',3);}},
      {l:'Listen, and file a bill to cut licensing fees for small shops',n:'Local credibility',fx:(M,R)=>{rFl(M,R,'r2ret','bill');R.cross=(R.cross||0)+0.03;rApp(R,0.02);polBump(R,'biz',5);polBump(R,'lib',3);}}]}];
if(typeof RSCENES!=='undefined')for(const s of T2_REP)RSCENES.push(s);
const REP_ARCS3=[['A second term',[['r2-chair','The gavel'],['r2-test','The chair’s vote'],['r2-speaker','The Speaker’s race'],['r2-return','Someone you helped']]]];

// ---- Governor ----
const g2=(M,G)=>!G.ai&&M.t-G.t0>=48;
const T2_GOV=[
  {id:'g2-open',first:1,when:(M,G)=>g2(M,G)&&!G.flags.g2open,who:()=>GCAST.anf,txt:()=>'“Second inaugural. The Legislature knows you’re a lame duck in four years, and some of them are already waiting you out. You have one big push left in you, maybe two. Which?”',
    ch:[{l:'Transit: a long-term funding law for the MBTA',n:'Costs political capital; riders feel it in years',fx:(M,G)=>{G.flags.g2open='transit';G.flags.g2T=M.t;polPC(G,-15);polBump(G,'dsa',5);polBump(G,'biz',3);}},
      {l:'Housing: a statewide production law with teeth',n:'Costs political capital; suburbs fight',fx:(M,G)=>{G.flags.g2open='housing';G.flags.g2T=M.t;polPC(G,-15);polBump(G,'biz',5);polBump(G,'dsa',3);polBump(G,'rep',-4);}},
      {l:'Taxes: simplify the code and cut the rate',n:'Costs political capital; the left calls it a giveaway',fx:(M,G)=>{G.flags.g2open='tax';G.flags.g2T=M.t;polPC(G,-15);polBump(G,'rep',6);polBump(G,'lib',6);polBump(G,'dsa',-6);}},
      {l:'No grand plan: govern well and leave the books clean',n:'Independents like it; your base wanted more',fx:(M,G)=>{G.flags.g2open='steady';polBump(G,'ind',6);polBump(G,govParty(G).core,-5);}}]},
  {id:'g2-push',when:(M,G)=>['transit','housing','tax'].includes(G.flags.g2open)&&M.t-G.flags.g2T>=8&&!G.flags.g2push,who:()=>GCAST.rep,txt:(M,G)=>'“Your '+({transit:'transit funding',housing:'housing',tax:'tax'})[G.flags.g2open]+' bill is stuck in conference. Leadership says it will move if you drop one piece of it. Your supporters say that piece is the whole point.”',
    ch:[{l:'Drop the piece and sign what you can get',n:'A law, smaller than you wanted',fx:(M,G)=>{G.flags.g2push='deal';const b=G.flags.g2open;if(b==='transit'){G.fund=Math.max(G.fund,1.08);G.spend.transport+=0.2;}if(b==='housing'){G.policy.housing=true;}if(b==='tax'){G.tax.income=Math.max(4.75,G.tax.income-0.1);}polBump(G,'ind',4);polBump(G,govParty(G).core,-4);}},
      {l:'Hold out and take it to the public',n:'All or nothing, on your way out',fx:(M,G)=>{const win=stRnd(G)<0.25+G.approval*0.4;G.flags.g2push=win?'won':'lost';const b=G.flags.g2open;if(win){if(b==='transit'){G.fund=Math.max(G.fund,1.15);G.spend.transport+=0.35;}if(b==='housing')G.policy.housing=true;if(b==='tax')G.tax.income=Math.max(4.5,G.tax.income-0.25);gpaper(G,M.t,'Legislature passes the governor’s signature bill','');polBump(G,govParty(G).core,8);}else{gpaper(G,M.t,'Governor’s signature bill dies in conference','');polBump(G,govParty(G).core,-4);}}}]},
  {id:'g2-audit',when:(M,G)=>g2(M,G)&&M.t-G.t0>=60,who:()=>'The State Auditor',txt:()=>'“Our audit found a state agency paying overtime for shifts nobody worked, for years, under three administrations including yours. We release it Monday. What will you say?”',
    ch:[{l:'Fire the agency’s leadership and refer it to prosecutors',n:'Decisive; the union fights the firings',fx:(M,G)=>{G.flags.g2aud='fire';G.buzz+=0.02;polBump(G,'ind',6);polBump(G,'rep',4);}},
      {l:'Order an independent review and new controls',n:'Careful; some call it slow',fx:(M,G)=>{G.flags.g2aud='review';polBump(G,'ind',2);}},
      {l:'Defend the workforce: the problem was the system, not the people',n:'Unions grateful; editorial boards aren’t',fx:(M,G)=>{G.flags.g2aud='defend';G.buzz-=0.03;polBump(G,'dem',3);polBump(G,'ind',-6);}}]},
  {id:'g2-heir',when:(M,G)=>g2(M,G)&&M.t-G.t0>=80,who:()=>'Your political director',txt:()=>'“Three people from your side want your job. Your endorsement probably decides the primary. Your lieutenant governor has been loyal; the attorney general is more popular; the mayor of a gateway city is the outsider.”',
    ch:[{l:'Endorse your lieutenant governor',n:'Loyalty rewarded; continuity',fx:(M,G)=>{G.flags.g2heir='lg';polBump(G,govParty(G).core,4);}},
      {l:'Endorse the most electable',n:'Your base calls it cold',fx:(M,G)=>{G.flags.g2heir='electable';polBump(G,'ind',5);polBump(G,govParty(G).core,-3);}},
      {l:'Stay out of it',n:'The primary gets ugly',fx:(M,G)=>{G.flags.g2heir='none';}}]}];
if(typeof GSCENES!=='undefined')for(const s of T2_GOV){s.alt=1;GSCENES.push(s);}
const GOV_ARCS3=[['A second term',[['g2-open','One big push'],['g2-push','Conference'],['g2-audit','The audit'],['g2-heir','Who comes next']]]];
function term2Epilogue(kind,X){const f=X.flags||{},L=[];
  if(kind==='city'){if(f.sxv)L.push(f.sxv==='won'?'Voters approved a new high school.':'The high school debt exclusion lost at the ballot box.');if(f.sxs==='patch')L.push('You patched the old high school one more time.');if(f.sxc==='arb')L.push('You took the unions to arbitration.');if(f.sxf==='barrier')L.push('You started a flood barrier on the creek.');}
  if(kind==='rep'){if(f.r2chair==='yes')L.push('You took a committee gavel'+(f.r2test==='no'?', and risked it on a vote':'')+'.');if(f.r2spk==='reform-won')L.push('You backed the reformer who became Speaker.');if(f.r2spk==='insider-lost'||f.r2spk==='reform-lost')L.push('You backed the losing side in the Speaker’s race.');}
  if(kind==='gov'){if(f.g2push==='won'||f.g2push==='deal')L.push('Your second-term '+({transit:'transit funding',housing:'housing',tax:'tax'})[f.g2open]+' law passed'+(f.g2push==='deal'?', smaller than you wanted':'')+'.');if(f.g2push==='lost')L.push('Your second-term signature bill died in conference.');if(f.g2aud==='fire')L.push('You fired an agency’s leadership over an overtime scandal.');}
  return L;}
if(typeof module!=='undefined'&&module.exports)Object.assign(module.exports,{T2_CITY,T2_REP,T2_GOV,term2Epilogue});
