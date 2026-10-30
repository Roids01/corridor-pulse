// ---- access at the State House: The RIDE, personal care attendants, the state's own websites (everyone invented; the programs and laws are real) ----
// The governor watches two numbers: how often The RIDE (the MBTA's door-to-door paratransit) arrives on time, and how many
// personal care attendant hours under MassHealth go unfilled. The legislator meets the same problems as constituent cases.
const gaHas=(G,id)=>(G.actsUsed||[]).includes(id);
if(typeof GACTS!=='undefined')GACTS.push(
  {id:'ridefix',yr:1,name:'Fund The RIDE’s on-time plan and same-day trips',note:'Paratransit riders wait less; costs the MBTA tens of millions a year',need:{transport:0.004},ap:0.002},
  {id:'pcawage',yr:1,name:'Raise personal care attendant pay in the next contract',note:'More attendants stay in the job; MassHealth costs rise, with Washington paying about half',need:{masshealth:0.004},ap:0.002},
  {id:'webfirst',name:'Order every state agency to meet the web accessibility rule early',note:'Forms and sites that work with screen readers; agencies grumble about the cost',need:{other:0.001},ap:0.001});
function adaGovMonth(M,G){if(!G||G.over||G.ai)return;if(G.ride==null){G.ride=84;G.pcaGap=18;}
  G.ride=clampv(G.ride-0.08+(gaHas(G,'ridefix')?0.45:0)+(G.flags&&G.flags.rideFix?0.25:0),60,97);
  G.pcaGap=clampv(G.pcaGap+0.08-(gaHas(G,'pcawage')?0.5:0)-(G.flags&&G.flags.pcaRecruit?0.15:0),3,40);
  if(G.ride<78||G.pcaGap>25)G.approval=clampv(G.approval-0.0006,0,1);}
if(typeof govMonth==='function'){const _gmA=govMonth;govMonth=function(M,P,t){if(M.gov2)adaGovMonth(M,M.gov2);_gmA(M,P,t);};}
const gaAp=(G,d)=>{G.approval=clampv(G.approval+d,0,1);};
const gaFl=(M,G,k,v)=>{(G.flags=G.flags||{})[k]=v;};
const gaSince=(M,G)=>M.t-(G.t0||0);
if(typeof GSCENES!=='undefined')GSCENES.push(
  {id:'g-ada1',alt:1,when:(M,G)=>gaSince(M,G)>=5,who:()=>'A RIDE rider from Lynn, at a town hall',txt:(M,G)=>'“The RIDE came seventy minutes late on Tuesday and I missed dialysis. They say on-time is '+Math.round(G.ride||84)+'%. That’s one late van in six, and I take four rides a week. You appoint the MBTA board. Who else do I ask?”',
    ch:[{l:'Have the MBTA board put penalties in the contractor’s contract',n:'Slow to bite; the vans start coming on time',fx:(M,G)=>{gaFl(M,G,'rideFix',1);gaAp(G,0.004);}},
      {l:'Fund same-day trips with taxis and ride-hail',n:'Faster rides now; the MBTA’s costs rise',fx:(M,G)=>{gaFl(M,G,'rideFix',1);G.ride=clampv((G.ride||84)+3,60,97);if(G.spend&&G.spend.transport)G.spend.transport*=1.002;gaAp(G,0.006);}},
      {l:'“The MBTA board sets service, not me.”',n:'True on paper; nobody believes it',fx:(M,G)=>{gaAp(G,-0.006);}}]},
  {id:'g-ada4',alt:1,when:(M,G)=>gaSince(M,G)>=8,who:()=>'The director of the Massachusetts Office on Disability',txt:()=>'“A federal rule says state websites and apps have to work for people who are blind or deaf or can’t use a mouse. For a state, the deadline is April 26, 2027. We tested forty agency forms. Thirty-one fail a screen reader.”',
    ch:[{l:'Order every agency to fix them early, starting with benefits forms',n:'Costs a little in every agency',fx:(M,G)=>{if(!gaHas(G,'webfirst')){(G.actsUsed=G.actsUsed||[]).push('webfirst');(G.actT=G.actT||{}).webfirst=M.t;}gaAp(G,0.003);}},
      {l:'Meet the deadline, no sooner',n:'No new money this year',fx:(M,G)=>{gaFl(M,G,'webLate',1);}}]},
  {id:'g-ada2',alt:1,when:(M,G)=>gaSince(M,G)>=10,who:()=>'An organizer for personal care attendants',txt:(M,G)=>'“About '+Math.round(G.pcaGap||18)+'% of attendant hours MassHealth approves go unfilled. When nobody comes, people stay in bed, or end up in a nursing home that costs the state three times as much. Our contract with the PCA Workforce Council is open. The pay is why nobody stays.”',
    ch:[{l:'Back a raise in the contract',n:'MassHealth costs more; more attendants stay',fx:(M,G)=>{if(!gaHas(G,'pcawage')){(G.actsUsed=G.actsUsed||[]).push('pcawage');(G.actT=G.actT||{}).pcawage=M.t;if(G.spend&&G.spend.masshealth)G.spend.masshealth*=1.004;}gaAp(G,0.005);}},
      {l:'Fund a recruiting and training push instead',n:'Cheaper; slower',fx:(M,G)=>{gaFl(M,G,'pcaRecruit',1);gaAp(G,0.002);}},
      {l:'Hold the line this year',n:'The gap keeps growing',fx:(M,G)=>{gaAp(G,-0.004);}}]},
  {id:'g-ada3',alt:1,when:(M,G)=>gaSince(M,G)>=16,who:()=>'The Secretary of Health and Human Services',txt:()=>'“A class action says hundreds of people with disabilities are living in nursing facilities who could live at home with services. Under the Supreme Court’s Olmstead decision, keeping someone in an institution they don’t need counts as discrimination. The lawyers want a settlement and a timeline.”',
    ch:[{l:'Settle: a five-year plan to move people home with services',n:'MassHealth costs rise for years; people go home',fx:(M,G)=>{gaFl(M,G,'olmstead','settle');if(G.spend&&G.spend.masshealth)G.spend.masshealth*=1.006;gaAp(G,0.006);}},
      {l:'Fight it in court',n:'Legal costs; you may lose and get a faster schedule',fx:(M,G)=>{gaFl(M,G,'olmstead','fight');if(G.spend&&G.spend.masshealth)G.spend.masshealth*=1.003;gaAp(G,-0.006);}},
      {l:'Offer a pilot for two hundred people',n:'Buys time; the lawyers keep going',fx:(M,G)=>{gaFl(M,G,'olmstead','pilot');if(G.spend&&G.spend.masshealth)G.spend.masshealth*=1.0015;}}]});
function adaGovHTML(M,G){if(!G||G.ride==null)return'';return'<div class="fc"><h3>Access across the state</h3><table class="fc-t"><tbody><tr><th>The RIDE on time</th><td>'+Math.round(G.ride)+'%</td></tr><tr><th>Personal care hours unfilled</th><td>'+Math.round(G.pcaGap)+'%</td></tr></tbody></table><p class="note">The RIDE is the MBTA’s door-to-door service for riders who can’t use buses and trains. Personal care attendants, paid through MassHealth, help people live at home; their pay is bargained with the state’s PCA Workforce Council. The Massachusetts Office on Disability advises every state agency.</p></div>';}
// the legislator: the same problems, one constituent at a time
if(typeof RSCENES!=='undefined'&&typeof rApp==='function')RSCENES.push(
  {id:'r-ada1',at:5,who:(M,R)=>'A constituent from '+(rTn(M,R,0)||'your district')+', at office hours',txt:()=>'“The RIDE says I’m not eligible anymore. They watched me walk across a room for five minutes. I have MS. Some days I can walk to the corner; most days I can’t. Without The RIDE I can’t get to work.”',
    ch:[{l:'Call the MBTA’s eligibility office yourself and ask for a new assessment',n:'Your office’s time; she may get her rides back',fx:(M,R)=>{rFl(M,R,'rideCase','call');rApp(R,0.012);R.helped=(R.helped||0)+1;}},
      {l:'File a bill for independent appeals of RIDE decisions',n:'Bigger fix; leadership has other priorities',fx:(M,R)=>{rFl(M,R,'rideCase','bill');rApp(R,0.006);R.trust=clampv((R.trust||0.5)-0.01,0,1);}},
      {l:'Refer her to the Disability Law Center',n:'Free legal help; she wanted you',fx:(M,R)=>{rFl(M,R,'rideCase','refer');rApp(R,0.003);}}]},
  {id:'r-ada3',at:11,who:()=>'Your constituent services aide',txt:()=>'“Our district office is up a flight of stairs. A man in a wheelchair waited outside for twenty minutes on Monday and a neighbor posted a photo. There’s a ground-floor space two blocks away. It costs more.”',
    ch:[{l:'Move to the ground floor',n:'Costs more from your office budget; nobody waits outside again',fx:(M,R)=>{rFl(M,R,'office','moved');rApp(R,0.006);}},
      {l:'Hold office hours at the library instead',n:'Accessible and free; the office stays upstairs',fx:(M,R)=>{rFl(M,R,'office','library');rApp(R,0.003);}},
      {l:'Apologize and keep the office',n:'The photo keeps circulating',fx:(M,R)=>{rFl(M,R,'office','stay');rApp(R,-0.008);}}]},
  {id:'r-ada2',at:16,who:()=>'An attendant and her client, at the State House',txt:()=>'“I work sixty hours a week for two clients, and the state caps my overtime. If I go over, one of them goes without. There’s a bill to raise the pay and lift the cap. We need cosponsors.”',
    ch:[{l:'Cosponsor the bill',n:'Advocates cheer; the budget writers frown',fx:(M,R)=>{rFl(M,R,'pcaBill','cosponsor');rApp(R,0.008);R.trust=clampv((R.trust||0.5)-0.01,0,1);}},
      {l:'Ask the chair to study the cost first',n:'Safe with leadership; the attendants notice',fx:(M,R)=>{rFl(M,R,'pcaBill','study');R.trust=clampv((R.trust||0.5)+0.005,0,1);rApp(R,-0.003);}}]});
if(typeof module!=='undefined'&&module.exports)Object.assign(module.exports,{adaGovMonth,adaGovHTML});
