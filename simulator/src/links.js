// ---- decisions that meet twice: a story scene and a savings-and-revenue option about the same thing ----
// If you adopted the option in a budget, the scene acknowledges it and the matching choice becomes the next step.
// If you chose it in the scene, the option counts as in place and can't be adopted a second time.
const SC_LINKS=[
  {sc:'g1',ch:1,eff:'byright',ack:'You already let builders build by right citywide, so the question now is the Silver Line parcels.',lab:'Extend by-right building to the Silver Line parcels'},
  {sc:'i-park',ch:2,eff:'meters',ack:'I know you already raised the meter rates.',lab:'Send the new meter money to the neighborhoods'},
  {sc:'i-park',ch:1,opp:'parkmin',lab:'Reverse course: require parking in new buildings again'},
  {sc:'bo-ot',ch:1,eff:'overtime',ack:'The overtime cap from your budget is already in place.',lab:'Hold the cap you set and make the department live within it'},
  {sc:'ds1',ch:0,eff:'social',ack:'The social-housing fund from your budget is up and running.',lab:'“Grow the social-housing fund we started.”'},
  {sc:'fx-ind1',ch:0,eff:'opendata',ack:'You already put the budget online. People want to see more of it.',lab:'Expand the dashboard you already launched'},
  {sc:'t2-legacy',ch:1,eff:'housingtrust',ack:'You already grew the housing trust with Community Preservation money.',lab:'Give the housing trust you grew a permanent revenue stream'},
  {sc:'p20f',ch:0,eff:'grants',ack:'You already have a grants writer, but this is a bigger job.',lab:'Put the grants writer you hired on it, with help'},
  {sc:'f73c',ch:0,eff:'surplus',ack:'You already sold some surplus land for housing.',lab:'Set aside more city land for family housing'},
  {sc:'fx-coal1',ch:0,eff:'parkmin',ack:'Parking minimums are already gone citywide; you did that in the budget.',lab:'Build the coalition on what you already did'}];
const lkHas=(H,id)=>!!id&&(H.effUsed||[]).includes(id);
if(typeof SCENES!=='undefined')for(const s of SCENES){const L=SC_LINKS.filter(x=>x.sc===s.id&&x.eff&&x.ack);if(!L.length||typeof s.txt!=='function')continue;const t0=s.txt;
  s.txt=(M,H)=>{let t=t0(M,H);const a=L.filter(x=>lkHas(H,x.eff)).map(x=>x.ack).join(' ');if(!a)return t;return /”$/.test(t)?t.replace(/”$/,' '+a+'”'):t+' '+a;};}
if(typeof chLabel==='function'){const _chl=chLabel;chLabel=function(s,H,i){const k=SC_LINKS.find(x=>x.sc===s.id&&x.ch===i&&(lkHas(H,x.eff)||lkHas(H,x.opp)));return k?k.lab:_chl(s,H,i);};}
if(typeof sceneChoose==='function'){const _scc=sceneChoose;sceneChoose=function(M,H,i){const P=H&&H.pending,id=P&&P.kind==='scene'?P.id:null;_scc(M,H,i);if(!id)return;
  for(const k of SC_LINKS)if(k.sc===id&&k.ch===i&&k.eff&&!lkHas(H,k.eff)){(H.effUsed=H.effUsed||[]).push(k.eff);(H.effT=H.effT||{})[k.eff]=M.t;(H.effSrc=H.effSrc||{})[k.eff]='scene';}};}
// how each tool works in Massachusetts (the laws and programs are real)
const EFF_MA={gic:'State law (c. 32B, § 19) lets a city join the state employee health plan if a coalition of its unions agrees.',
  dispatch:'The State 911 Department gives grants to cities that combine their dispatch centers.',
  energy:'State Green Communities grants help pay for LED streetlights and efficiency upgrades.',
  taxtitle:'Under c. 60 a city can take a property after years of unpaid taxes; since a 2023 Supreme Court ruling, owners get back any equity above what they owed.',
  fees:'A Massachusetts fee has to pay for a service, not raise general revenue; the courts drew that line in Emerson College v. Boston (1984).',
  pilot:'Payments are voluntary. Boston asks large nonprofits for about a quarter of what they’d owe if they were taxed.',
  str:'State law lets cities add a local excise on short-term rentals of up to 6% (6.5% in Boston), plus a community impact fee.',
  surplus:'State procurement law (c. 30B) generally requires a public request for proposals before the city sells land.',
  landsale:'State procurement law (c. 30B) generally requires a public request for proposals before the city sells land.',
  byright:'The MBTA Communities law (c. 40A, § 3A) already requires Chelsea and 176 other cities and towns near transit to allow multifamily homes by right in at least one district.',
  social:'The best-known U.S. version is in Montgomery County, Maryland: a revolving fund that builds mixed-income homes the public keeps.',
  clt:'Boston has several community land trusts, including Dudley Neighbors in Roxbury.',
  pb:'Cambridge has let residents vote on part of its capital budget every year since 2014.',
  freebus:'Boston has paid the MBTA to run the 23, 28 and 29 fare-free since 2022, renewing a few months or years at a time.',busfree:'Boston has paid the MBTA to run the 23, 28 and 29 fare-free since 2022, renewing a few months or years at a time.',
  prek:'State Commonwealth Preschool Partnership Initiative grants help cities build universal pre-K with local providers.',
  parkmin:'Cambridge ended parking minimums citywide in 2020.',
  tif:'The state’s Economic Development Incentive Program lets cities offer tax increment financing: a break on new value for a set number of years.',
  bid:'Under c. 40O, a business improvement district needs the owners of at least 60% of the properties, holding 51% of the value, to petition for it.',
  speed25:'State law (c. 90, §§ 17C and 18B) lets cities post 25 mph citywide and 20 mph safety zones.',
  workoff:'State law (c. 59, § 5K) lets older homeowners work off part of their property tax bill.',
  deferral:'Under state law (c. 59, § 5, clause 41A) the deferred tax builds up interest until the home is sold.',
  transfer:'It takes a home-rule petition: the council votes to ask, and the Legislature has to pass it.',
  overtime:'Staffing and overtime rules are often written into police and fire contracts; when talks stall, the state’s Joint Labor-Management Committee steps in.',
  curbramps:'The ADA expects curb ramps wherever streets and sidewalks are built or resurfaced.',
  adaplan:'Under Title II of the ADA, a city with 50 or more employees needs a self-evaluation, a transition plan, a grievance procedure and a coordinator.',
  cod:'State law lets a city put fines from accessible-parking violations toward its disability commission.'};
const lkEsc=v=>String(v).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
function effMA(e){const t=EFF_MA[e.id];return t?'<i class="eff-ma">'+lkEsc(t)+'</i>':'';}
// what you've already put in place, and when
function effDone(H){const u=H.effUsed||[];if(!u.length)return'';const yr=t=>{const y=Math.floor((t-(H.t0||0))/12)+1;return'year '+Math.max(1,y);};
  return'<div class="eff-done"><b>Already in place</b><ul>'+u.map(id=>{const e=EFFS.find(x=>x.id===id);if(!e)return'';const t=H.effT&&H.effT[id];return'<li>'+lkEsc(e.name)+' <span>'+(t!=null?yr(t)+', ':'')+(H.effSrc&&H.effSrc[id]==='scene'?'decided in your office':'in your budget')+'</span></li>';}).join('')+'</ul></div>';}
if(typeof module!=='undefined'&&module.exports)Object.assign(module.exports,{SC_LINKS,EFF_MA,effDone});
