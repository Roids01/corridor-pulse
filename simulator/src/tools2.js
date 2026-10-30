// ---- what the new tools set in motion: City Hall follow-ups, and the governor's executive actions ----
const effSince=(M,H,id)=>(H.effUsed||[]).includes(id)&&H.effT&&H.effT[id]!==undefined?M.t-H.effT[id]:-1;
if(typeof SCENES!=='undefined')SCENES.push(
  {id:'t-overtime',pri:1,when:(M,H)=>effSince(M,H,'overtime')>=4,who:()=>'The president of the firefighters’ union',txt:()=>'“A three-alarm fire on Broadway last night, and the second engine came from Everett, because your overtime cap left one of our companies dark. Nobody died. Next time, maybe.”',
    ch:[{l:'Exempt the fire department from the cap',n:'The savings shrink; the union stands down',fx:(M,H)=>{H.need.safety*=1.012;fxOrg(H,'unions',0.06);}},
      {l:'Hold the cap; sign a mutual-aid deal with Everett and Revere',n:'The savings hold; the union files a grievance',fx:(M,H)=>{fxOrg(H,'unions',-0.06);fxBuzz(H,-0.006);}},
      {l:'Ask the chief to redeploy before deciding',n:'A month of headlines while you wait',fx:(M,H)=>{fxBuzz(H,-0.01);}}]},
  {id:'t-pilot',pri:1,when:(M,H)=>effSince(M,H,'pilot')>=5,who:()=>'A vice president of the hospital system',txt:()=>'“We’re prepared to pay more toward city services. In return, the board would like the city to approve our new parking garage this year, without the traffic study.”',
    ch:[{l:'Take the deal',n:'Money now; the neighbors near the garage are furious',fx:(M,H)=>{H.rev.local+=S$(H,0.2);fxBuzz(H,-0.006);}},
      {l:'Take the money, keep the traffic study',n:'They pay a little less, and the process holds',fx:(M,H)=>{H.rev.local+=S$(H,0.08);}},
      {l:'Walk away from the table',n:'No money; the hospital remembers',fx:(M,H)=>{H.rev.local-=S$(H,0.1);fxOrg(H,'chamber',-0.04);}}]},
  {id:'t-surplus',pri:1,when:(M,H)=>effSince(M,H,'surplus')>=6,who:()=>'Neighbors at the corner lot',txt:()=>'“The kids play ball on that lot. We planted the garden on it. Now there’s a fence and a sign for twelve condos. Nobody asked us.”',
    ch:[{l:'Keep a corner of the lot as a park',n:'Fewer homes; the neighbors come around',fx:(M,H)=>{H.builtAff=Math.max(0,H.builtAff-Math.round(4*(H.gscale||1)));fxBuzz(H,0.008);}},
      {l:'Build all twelve; promise a park elsewhere',n:'Homes now; a promise to keep',fx:(M,H)=>{fxBuzz(H,-0.008);}},
      {l:'Hold a neighborhood meeting first',n:'It slows the builder down',fx:(M,H)=>{fxOrg(H,'builders',-0.04);fxBuzz(H,0.003);}}]},
  {id:'t-inclusion',pri:1,when:(M,H)=>effSince(M,H,'inclusion')>=6,who:()=>'A developer with a project on Everett Avenue',txt:()=>'“With your new affordable-housing requirement, our 150 units don’t pencil out. We’re pausing the project unless the city meets us halfway.”',
    ch:[{l:'Lower the requirement for this one project',n:'The building goes ahead; housing advocates cry foul',fx:(M,H)=>{fxOrg(H,'devs',0.08);fxOrg(H,'tenants',-0.06);}},
      {l:'Hold firm',n:'The site sits empty for now',fx:(M,H)=>{fxOrg(H,'devs',-0.06);fxOrg(H,'tenants',0.04);}},
      {l:'Offer a tax break in return for the full share',n:'Both sides get something; the city gives up some tax',fx:(M,H)=>{H.rev.local-=S$(H,0.1);H.builtAff+=Math.round(6*(H.gscale||1));}}]},
  {id:'t-meters',pri:1,when:(M,H)=>effSince(M,H,'meters')>=4,who:()=>'Shop owners from Broadway',txt:()=>'“Since the meter increase, people drive to the mall instead. Saturday sales are down a fifth. Give us something.”',
    ch:[{l:'Make the first 15 minutes free',n:'Some of the money goes; the shops cheer',fx:(M,H)=>{H.rev.local-=S$(H,0.12);fxOrg(H,'chamber',0.06);}},
      {l:'Keep the rates; run meters until 8 p.m. instead of 10',n:'A gesture',fx:(M,H)=>{H.rev.local-=S$(H,0.04);fxOrg(H,'chamber',0.02);}},
      {l:'Keep them as they are',n:'The money holds; the shops grumble',fx:(M,H)=>{fxOrg(H,'chamber',-0.04);}}]},
  {id:'t-retire',pri:1,when:(M,H)=>effSince(M,H,'retire')>=6,who:()=>'Your finance director',txt:()=>'“Three of the people who took the early retirement ran the assessor’s office. Abatement requests are backing up, and the state wants our new values by fall.”',
    ch:[{l:'Hire two experienced assessors back as consultants',n:'Costs money; the work gets done',fx:(M,H)=>{H.need.admin*=1.01;}},
      {l:'Contract the revaluation out',n:'Faster; a little more expensive',fx:(M,H)=>{H.reserves=Math.max(0,H.reserves-S$(H,0.15));}},
      {l:'Let the backlog ride',n:'Tax bills go out late; residents notice',fx:(M,H)=>{fxBuzz(H,-0.012);}}]},
  {id:'t-busfree',pri:1,when:(M,H)=>effSince(M,H,'busfree')>=6,who:()=>'A rider on the fare-free route',txt:()=>'“I save seventy dollars a month, and the bus is full now. Too full: I let two go by this morning. Can the city pay for more buses too?”',
    ch:[{l:'Pay the MBTA for more trips',n:'Costs more every year',fx:(M,H)=>{H.spend.works+=S$(H,0.3);fxOrg(H,'colab',0.04);}},
      {l:'Ask the MBTA to add trips on its own dime',n:'Sends it to the State tab',fx:(M,H)=>{if(typeof hallAsk==='function')hallAsk(M,H,'busfreq');}},
      {l:'Leave it as it is',n:'Crowded but free',fx:()=>{}}]});

// ---- the governor's executive actions: chosen with the January budget, they take effect when the budget is signed ----
const GACTS=[
  {id:'gas',name:'Raise the gas tax by 5 cents a gallon',note:'About $150 million a year for roads and transit; drivers notice at the pump',rev:0.15,ap:-0.015,leg:{house:-0.02}},
  {id:'holiday',name:'A sales-tax holiday weekend in August',note:'Shoppers love it; it costs about $30 million',rev:-0.03,ap:0.008},
  {id:'freeze',yr:1,name:'A hiring freeze across state agencies',note:'Saves about 1.5% of agency budgets; services slow and unions object',need:{other:-0.015},ap:-0.004},
  {id:'shelter',yr:1,name:'Limit how long families can stay in emergency shelter',note:'Cuts shelter costs; advocates and the Senate push back',need:{humansvc:-0.02},leg:{senate:-0.05}},
  {id:'permits',yr:1,name:'Order state agencies to speed housing permits',note:'No cost; builders cheer, some towns grumble',ap:0.003},
  {id:'mbtaboard',yr:2,name:'Appoint a reform slate to the MBTA board',note:'Promises better service for the same money; the unions are wary',need:{transport:-0.01},leg:{house:-0.01}}];
function gactAvail(G){const u=G.actsUsed||[];return GACTS.filter(a=>!u.includes(a.id)&&(!a.yr||(G.yr||0)>=a.yr));}
function gactOn(G,p){const u=G.actsUsed||[];return(p.acts||[]).map(id=>GACTS.find(a=>a.id===id)).filter(a=>a&&!u.includes(a.id));}
if(typeof govProject==='function'){const f0=govProject;govProject=function(M,G,p){const pr=f0(M,G,p);let dt=0,dr=0;for(const a of gactOn(G,p||{})){dr+=a.rev||0;for(const k in a.need||{})dt+=(pr.spend[k]||0)*a.need[k];}
  if(dt||dr){pr.tot+=dt;pr.rt+=dr;pr.gap=pr.tot-pr.rt-(pr.draw||0);}return pr;};}
if(typeof govSign==='function'){const f1=govSign;govSign=function(M,G,bill){const acts=gactOn(G,bill&&bill.p||{});const r=f1.apply(this,arguments);
  for(const a of acts){(G.actsUsed=G.actsUsed||[]).push(a.id);(G.actT=G.actT||{})[a.id]=M.t;if(a.rev&&G.rev0)G.rev0.othertax+=a.rev;for(const k in a.need||{})if(G.spend[k]!==undefined)G.spend[k]*=1+a.need[k];
    if(a.ap)G.approval=clampv(G.approval+a.ap,0,1);if(a.leg&&G.leg)for(const c in a.leg)if(G.leg[c])G.leg[c].trust=clampv(G.leg[c].trust+a.leg[c],0,1);if(typeof govNote==='function')govNote(G,M.t,'In effect: '+a.name.toLowerCase()+'.','info');}
  return r;};}
const actSince=(M,G,id)=>(G.actsUsed||[]).includes(id)&&G.actT?M.t-G.actT[id]:-1;
if(typeof GSCENES!=='undefined')GSCENES.push(
  {id:'ga-gas',when:(M,G)=>actSince(M,G,'gas')>=4,who:()=>'A trucking company owner from Worcester County',txt:()=>'“Five cents a gallon is two thousand dollars a month across my fleet. Commuters in my town feel it too, and we don’t have a train to take instead.”',
    ch:[{l:'“It’s paying for the bridges your trucks drive on.”',n:'You hold the line',fx:(M,G)=>{G.approval=clampv(G.approval-0.004,0,1);}},
      {l:'Promise a rebate for low-income drivers',n:'Costs part of the new money',fx:(M,G)=>{if(G.rev0)G.rev0.othertax-=0.04;G.approval=clampv(G.approval+0.006,0,1);}}]},
  {id:'ga-shelter',when:(M,G)=>actSince(M,G,'shelter')>=4,who:()=>'A caseworker at a family shelter',txt:()=>'“A mother and two kids aged out of their stay on Friday. They’re in her car tonight, in a hospital parking lot. There are forty more families coming up on the limit this month.”',
    ch:[{l:'Allow extensions for families with young children',n:'Some savings go; advocates soften',fx:(M,G)=>{if(G.spend.humansvc!==undefined)G.spend.humansvc*=1.008;if(G.leg&&G.leg.senate)G.leg.senate.trust=clampv(G.leg.senate.trust+0.03,0,1);}},
      {l:'Hold the limit; fund more rehousing help',n:'The limit stays; more families get placed faster',fx:(M,G)=>{if(G.spend.housing!==undefined)G.spend.housing*=1.01;}},
      {l:'Hold the limit as it is',n:'The savings hold; the story runs',fx:(M,G)=>{G.approval=clampv(G.approval-0.008,0,1);}}]},
  {id:'ga-freeze',when:(M,G)=>actSince(M,G,'freeze')>=5,who:()=>'Your secretary of transportation',txt:()=>'“The hiring freeze hit the Registry hardest. Wait times for a license appointment are up to six weeks, and the inspectors we lost haven’t been replaced.”',
    ch:[{l:'Exempt the Registry and inspectors',n:'Some savings go',fx:(M,G)=>{if(G.spend.other!==undefined)G.spend.other*=1.004;}},
      {l:'Keep the freeze; move more services online',n:'Slow, but the savings hold',fx:(M,G)=>{G.approval=clampv(G.approval-0.005,0,1);}}]},
  {id:'ga-mbta',when:(M,G)=>actSince(M,G,'mbtaboard')>=5,who:()=>'The MBTA’s general manager',txt:()=>'“Your new board wants a faster capital plan and fewer slow zones by spring. I can do one of those with the money I have, not both.”',
    ch:[{l:'Slow zones first',n:'Riders feel it soon',fx:(M,G)=>{G.approval=clampv(G.approval+0.006,0,1);}},
      {l:'The long-term capital plan first',n:'Less to show this year',fx:()=>{}},
      {l:'Find more money for both',n:'Costs more next year',fx:(M,G)=>{if(G.spend.transport!==undefined)G.spend.transport*=1.01;}}]});
if(typeof module!=='undefined'&&module.exports)Object.assign(module.exports,{GACTS,gactAvail});
