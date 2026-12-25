// ===== City Hall and the Chelsea Twin: which of your decisions change real streets =====
// The twin (game/twin/, built in the ai_ops repository) is a map of the real Chelsea with a simulated weekday. This turns
// the state of City Hall into the plan it understands. Nothing comes back into the economy: the twin only shows the result.
// The same sizes as the decisions that build them (civic.js, story.js, ideology.js, chelsea.js): the waterfront project is
// 240 or 300 homes, the old scrapyard near the Silver Line 420 or 500, and the rest are near the Silver Line.
const TWIN_WHERE={240:'waterfront',300:'waterfront',420:'everett-ave',500:'everett-ave'};
const TWIN_SITE={waterfront:'on the waterfront','everett-ave':'on the old scrapyard near the Silver Line',station:'by Chelsea Station'};
function twinPlan(M,H){if(!M||!H||H.id!=='chelsea'||(H.era&&H.era!=='present'))return null;
  const z=M.zones[H.z],f=H.flags||{},notes=[],p={v:1,lanes:null,lostLanes:[],stateLane:false,moreBuses:0,freeRoutes:[],newHomes:[]};
  if((f.lanes==='full'||f.lanes==='rush')&&f.lanes2!=='removed'){p.lanes={streets:['Washington Avenue','Everett Avenue'],hours:f.lanes==='rush'?'rush':'all'};notes.push('Bus lanes on Washington and Everett avenues, '+(f.lanes==='rush'?'at rush hours':'all day'));}
  if(!H.lanes){p.lostLanes.push('Broadway');notes.push('No more bus lane on Broadway');}
  if(z.stateLanes){p.stateLane=true;notes.push('A state bus lane that speeds up the 111 over the Tobin');}
  // busBoost scales the wait for a bus; 0.9 and 0.95 stand for the new lanes above, so they add no trips
  const b=z.busBoost||1;if(b!==1&&b!==0.9&&b!==0.95){p.moreBuses=+(1/b-1).toFixed(2);notes.push(b<1?'About '+Math.round(p.moreBuses*100)+'% more bus trips from the MBTA':'The MBTA cut about '+Math.round(-p.moreBuses*100)+'% of bus trips');}
  if((H.effUsed||[]).includes('busfree')){p.freeRoutes.push('112');notes.push('A fare-free bus route (the twin makes it the 112)');}
  // homes from your decisions, by site; then whatever else the city's builders finished since you took office
  const homes={waterfront:[0,0],'everett-ave':[0,0],station:[0,0]};let units=0;
  for(const o of H.opened||[]){const s=homes[TWIN_WHERE[o.n]||'station'];s[0]+=o.n;s[1]+=o.aff;units+=o.u;}
  for(const k in homes)if(homes[k][0])notes.push(homes[k][0]+' new apartments '+TWIN_SITE[k]+(homes[k][1]?', '+homes[k][1]+' of them affordable':''));
  const rest=Math.round(Math.max(0,(z.added||0)-(H.added00||0)-units)*H.scale/10)*10;
  if(rest>0){homes.station[0]+=rest;notes.push('About '+rest.toLocaleString('en-US')+' homes in other new buildings, drawn by Chelsea Station');}
  p.newHomes=Object.keys(homes).filter(k=>homes[k][0]>0).map(k=>({site:k,homes:homes[k][0],affordable:homes[k][1]}));
  p.worn=+clampv((100-H.q.works)/200,0.01,0.5).toFixed(2);// streets due for repaving, from the public works score
  p.notes=notes;return p;}
// what the twin sends back, as plain numbers; anything unexpected is dropped
function twinResult(r){if(!r||typeof r!=='object')return null;const pair=v=>Array.isArray(v)&&v.length===2&&v.every(Number.isFinite)?v:null;
  const t=pair(r.transitMinutes),n=pair(r.transitTrips);if(!t||!n)return null;const int=v=>Number.isFinite(v)?Math.max(0,Math.round(v)):0;
  return{min:t,trips:n,crowded:pair(r.crowded),passedUp:pair(r.passedUp),slower:int(r.slower),faster:int(r.faster),people:r.added?int(r.added.people):0};}
function twinSays(r){const s=[],d=r.min[1]-r.min[0],n=Math.round(r.trips[1]-r.trips[0]),N=v=>Math.abs(v).toLocaleString('en-US');
  s.push(Math.abs(d)<0.05?'The average bus or train trip still takes '+r.min[1].toFixed(1)+' minutes.':'The average bus or train trip takes '+r.min[1].toFixed(1)+' minutes, '+Math.abs(d).toFixed(1)+(d<0?' less':' more')+' than without your changes.');
  if(Math.abs(n)>=20)s.push(N(n)+(n>0?' more':' fewer')+' trips a day go by bus or train.');
  if(r.people)s.push('The new buildings bring '+N(r.people)+' people.');
  if(r.passedUp&&r.passedUp[1]-r.passedUp[0]>=20)s.push('Full buses pass waiting riders '+N(r.passedUp[1])+' times a day, up from '+N(r.passedUp[0])+'.');
  return s;}
