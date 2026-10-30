// ===== Chelsea, told by the simulation: residents you get to know, scenes the numbers set off, characters who remember,
// the issues people argue about (parking, bus lanes, traffic, crowding), council elections, and a second term =====
// Everything here is invented around the simulated city; real places and laws are named only for what they are.

// ---- the pulse: what the simulation says about Chelsea this month ----
function cityPulse(M,H){const z=M.zones[H.z],hh=M.hh.filter(h=>h.zone===H.z),lf=hh.filter(h=>!h.ret);
  const u=lf.length?lf.filter(h=>h.emp===null).length/lf.length:0,cars=hh.filter(h=>h.car).length,added=(z.added||0)-(H.added00||0);
  const lines=M.transit&&typeof zoneLines==='function'?zoneLines(M,H.z):'';let crowd=1;if(M.crowd&&lines)for(const k in M.crowd)if(lines.indexOf(k)>=0)crowd=Math.max(crowd,M.crowd[k]);
  return{t:M.t,u,rent:z.rentU,ev:z.evR||0,evTot:z.evicted||0,cars,n:hh.length,added,crowd,perUnit:hh.length/Math.max(1,z.units)};}
// how residents feel about parking and traffic: both rise with cars and new buildings, and fall with what the city does about them
function pressures(M,H){const P=H.pulse,P0=H.pulse0;if(!P||!P0)return;const f=H.flags||{};
  let park=(P.cars/Math.max(1,P0.cars)-1)*1.2+P.added/Math.max(1,M.zones[H.z].n0)*1.5;if(f.park==='permits')park*=0.55;if(f.park==='minimums')park*=0.8;if(f.park==='meters')park*=0.85;if(f.lanes==='full'&&f.lanes2!=='removed')park+=0.02;
  let traf=P.added/Math.max(1,M.zones[H.z].n0)*2+(H.detour?0.04:0)+(f.growth==='fast'?0.02:0);if(f.traffic==='study')traf*=0.75;if(f.traffic==='fees')traf*=0.85;if(f.traffic==='pause')traf*=0.7;
  H.parkP=clampv(park*0.6,0,0.07);H.trafP=clampv(traf*0.5,0,0.05);}

// ---- residents: five simulated households the story follows by name ----
const RES_KINDS=[['family','a renter raising kids',h=>h.renter&&h.kids&&h.kids.length&&h.emp!==null],['homeowner','a longtime homeowner',h=>h.owner&&(h.age||40)>=55],
  ['worker','a young worker',h=>h.renter&&(h.age||40)<35&&h.emp!==null],['struggling','a renter between jobs',h=>h.renter&&h.emp===null&&!h.ret],['driver','a commuter who drives',h=>h.car&&h.emp!==null]];
function resName(uid){return FIRST[(uid*13)%FIRST.length]+' '+LAST[(uid*17+5)%LAST.length];}
function resNb(uid){return NEIGH_CHELSEA[(uid*7)%NEIGH_CHELSEA.length];}
function pickResidents(M,H){const hh=M.hh.filter(h=>h.zone===H.z),used=new Set();H.res=[];
  for(const[k,d0,test]of RES_KINDS){let h=hh.find(x=>!used.has(x.uid)&&test(x)),d=d0;if(!h){h=hh.find(x=>!used.has(x.uid));if(h&&typeof descOf==='function')d=descOf(h);}if(!h)continue;used.add(h.uid);
    H.res.push({uid:h.uid,name:resName(h.uid),nb:typeof nbOf==='function'?nbOf(H,h):resNb(h.uid),kind:k,desc:d,n:(h.story||[]).length,here:true,met:false,helped:0,last:null});}
  // in Chelsea, one of the people you follow always lives in Prattville (District 1), where most homes are owned by the people who live in them
  const mine=H.res.find(r=>r.nb==='Prattville');if(mine)mine.prat=1;
  if(!mine&&H.id==='chelsea'&&H.nd&&typeof distOf==='function'){const pr=hh.filter(x=>!used.has(x.uid)&&distOf(H,x)===0);const h=pr.find(x=>!x.renter&&(x.age||40)>=50)||pr.find(x=>!x.renter)||pr[0];
    if(h){used.add(h.uid);if(H.res.length>=5)H.res.pop();/* still five neighbors: the Prattville one takes the last place */H.res.push({uid:h.uid,name:resName(h.uid),nb:'Prattville',kind:'prattville',prat:1,desc:typeof descOf==='function'?descOf(h):'a neighbor',n:(h.story||[]).length,here:true,met:false,helped:0,last:null});}}}
const resById=(H,uid)=>(H.res||[]).find(r=>r.uid===uid);
function resLabel(r){return r.name+' of '+r.nb;}
// each month: what happened to them, from their own life stories in the simulation
function residentMonth(M,H,t){if(!H.res)return;const idx=new Map();for(const h of M.hh)if(H.res.some(r=>r.uid===h.uid))idx.set(h.uid,h);
  for(const r of H.res){if(!r.here)continue;const h=idx.get(r.uid);
    if(!h||h.zone!==H.z){r.here=false;r.last={t,kind:'gone',txt:h&&h.story.length?resTxt(h.story[h.story.length-1].txt):'moved away'};hallNote(H,t,resLabel(r)+', '+r.desc+(r.met?' you met at a hearing':'')+', has left '+H.name+': '+r.last.txt.replace(/^./,c=>c.toLowerCase())+'.','warn');(H.resQ=H.resQ||[]).push({uid:r.uid,kind:'gone',t});continue;}
    const s=h.story||[];if(s.length<=r.n&&s.length>=r.n)continue;const fresh=s.slice(Math.max(0,s.length-(s.length-r.n)));r.n=s.length;
    for(const e of fresh){const raw=e.txt,txt=resTxt(raw);let kind=null;
      if(/^Evicted/.test(txt))kind='evicted';else if(/Laid off|lost .*job|Six months without work/i.test(txt))kind='jobless';else if(/^Hired by/.test(raw))kind='hired';else if(/rent/i.test(txt)&&/rais|went up|increase/i.test(txt))kind='rent';else if(/baby was born/.test(txt))kind='baby';else if(/^Bought a home/.test(txt))kind='bought';else if(/Retired/.test(txt))kind='retired';
      if(!kind)continue;r.last={t,kind,txt};
      const note=kind==='hired'?(r.helped?resLabel(r)+' found work. '+txt+'. The program the city funded made the difference, '+r.name.split(' ')[0]+' says.':resLabel(r)+' found work. '+txt+'.'):resLabel(r)+': '+txt.replace(/^./,c=>c.toLowerCase())+'.';
      hallNote(H,t,note.replace(/^./,c=>c.toUpperCase()),kind==='hired'||kind==='baby'||kind==='bought'?'good':kind==='evicted'||kind==='jobless'?'warn':'info');
      if(kind==='evicted'||kind==='jobless')(H.resQ=H.resQ||[]).push({uid:r.uid,kind,t});
      if((kind==='hired'||kind==='evicted')&&t-(r.paperT||-99)>=12){r.paperT=t;paper(H,t,kind==='hired'?r.name.split(' ')[0]+' of '+r.nb+' is back at work':'An eviction in '+r.nb,txt);}}}}
// life-story lines read better without the model's firm numbers
function resTxt(txt){return String(txt);}
function nextResCase(M,H){const q=(H.resQ||[]).filter(x=>!x.done&&M.t-x.t<=4);return q[0]||null;}
function resCaseScene(slot){return{id:'res'+slot,era:'present',when:(M,H)=>!!nextResCase(M,H)&&M.t-(H.lastRes||-99)>=5,
  who:(H,M)=>{const c=nextResCase(M,H)||H.curRes,r=c&&resById(H,c.uid);return r?resLabel(r)+', '+r.desc:'A resident';},
  txt:(M,H)=>{const c=nextResCase(M,H)||H.curRes,r=c&&resById(H,c.uid);H.curRes=c;if(!c)return'“Thank you for seeing me.”';const met=r&&r.met?'You may remember me from the budget hearing. ':'';
    return c.kind==='jobless'?'“'+met+'I lost my job. The career center has a waiting list for training, and my rent is due on the first. I’m not asking for a handout. I’m asking what this city has for someone like me.”'
      :c.kind==='evicted'?'“'+met+'We were evicted last week. My kids are sleeping at my cousin’s in Revere and still going to school here. Nobody told us there was help until it was too late.”'
      :'“'+met+'We had to leave Chelsea. I wanted you to hear it from someone who loved living here: we couldn’t afford to stay.”';},
  ch:[{l:'“Let’s fix the gap you fell through.”',n:'Funds the program; you’ll hear how it went',fx:(M,H)=>{const c=nextResCase(M,H)||H.curRes,r=c&&resById(H,c.uid);H.curRes=c;if(c)c.done=true;H.lastRes=M.t;if(r)r.helped=1;
      if(c&&c.kind==='jobless'){fxRes(H,S$(H,0.25));fl(M,H,'jobsHelp',(H.flags.jobsHelp||0)+1);}else{fxRes(H,S$(H,0.3));M.zones[H.z].evictHelp=Math.max(0.6,(M.zones[H.z].evictHelp||1)*0.88);fl(M,H,'evictHelp',(H.flags.evictHelp||0)+1);}fxBuzz(H,0.02);}},
    {l:'“I’m sorry. The city can’t fix every case.”',n:'Honest; they tell their neighbors',fx:(M,H)=>{const c=nextResCase(M,H)||H.curRes;H.curRes=c;if(c)c.done=true;H.lastRes=M.t;fxBuzz(H,-0.02);}}]};}

// ---- the promise ledger: things you said that someone will check ----
const PROMISES={
  firefighters:{txt:'all ten firefighters would be in the city budget',check:(M,H)=>H.flags.engine==='full'||H.flags.cliffFire==='keep'},
  stateHouse:{txt:'you would push the State House for school aid',check:(M,H)=>['deal','won','lost'].includes(H.flags.school)},
  community:{txt:'the community would have a real say in the Silver Line rezoning',check:(M,H)=>H.flags.growth==='cba-kept'||H.flags.growth==='cba'},
  nurses:{txt:'the public-health nurses would stay',check:(M,H)=>H.flags.cliff==='absorb'},
  parking:{txt:'you would fix parking in the neighborhoods',check:(M,H)=>!!H.flags.park&&H.parkP<0.035},
  reserves:{txt:'you would rebuild the reserves',check:(M,H)=>{const tot=DEPTS.reduce((s,d)=>s+H.spend[d.k],H.spend.fixed);return H.reserves>=0.05*tot;}},
  traffic:{txt:'you would do something about traffic from the new buildings',check:(M,H)=>!!H.flags.traffic&&H.flags.traffic!=='stand'}};
function promise(M,H,id){H.promises=H.promises||[];if(!H.promises.some(p=>p.id===id))H.promises.push({id,t:M.t,checked:false});}
function duePromise(M,H){return(H.promises||[]).find(p=>!p.checked&&M.t-p.t>=14);}
function luisScene(slot){return{id:'luis'+slot,pri:1,era:'present',when:(M,H)=>!!duePromise(M,H)&&M.t-(H.lastLuis||-99)>=8,who:H=>who(H,'rep'),
  txt:(M,H)=>{const p=duePromise(M,H)||H.curPromise;H.curPromise=p;if(!p)return'“Got a minute for the Ledger?”';return'“In '+hallDate(H,p.t)+' you told me '+PROMISES[p.id].txt+'. I’m writing a piece on what City Hall promised and what it did. Did you keep that one?”';},
  ch:[{l:'“Yes. Here are the numbers.”',n:'Good if it’s true; worse if it isn’t',fx:(M,H)=>{const p=duePromise(M,H)||H.curPromise;if(!p)return;p.checked=true;H.lastLuis=M.t;const ok=PROMISES[p.id].check(M,H);p.kept=ok;fxBuzz(H,ok?0.04:-0.06);
      paper(H,M.t,ok?'Promise kept: '+PROMISES[p.id].txt.replace(/^(all|you|the) /,m=>m):'City Hall says it kept a promise. The numbers say otherwise.',ok?'The Ledger checked':'The Ledger checked '+PROMISES[p.id].txt);}},
    {l:'“Not all of it. Here’s what changed and why.”',n:'Owning it costs a little',fx:(M,H)=>{const p=duePromise(M,H)||H.curPromise;if(!p)return;p.checked=true;p.kept=PROMISES[p.id].check(M,H);H.lastLuis=M.t;fxBuzz(H,p.kept?0.02:-0.01);}}]};}

// ---- the people around you, with lives of their own ----
function castOverride(H,k,v){(H.castOv=H.castOv||{})[k]=v;}
// ---- what the sim's numbers set off ----
// the newest councillor (a scene can be answered a month or two late); takes the hall in either argument
function elNew(a,b){const H=a&&a.board?a:b;return H.board.filter(x=>x.newT).sort((x,y)=>y.newT-x.newT)[0]||H.board[0];}
const CHELSEA_SCENES=[
  // ---- Prattville (District 1): the north end of the city, up the hill toward the Revere line; more homeowners than anywhere else in Chelsea ----
  {id:'pr-traffic',era:'present',at:5,when:(M,H)=>!(H.terms>1)&&H.board&&H.board[0]&&/^District 1/.test(H.board[0].seat),who:H=>'Councillor '+H.board[0].name+' (District 1, Prattville)',
    txt:()=>'“Drivers use Washington Avenue and the side streets in Prattville as a shortcut to Revere and Route 1. Two kids were nearly hit at a crossing this spring. People want speed humps and a crossing guard before school starts, and they asked me to bring it to you myself.”',
    ch:[{l:'Speed humps, raised crosswalks and a crossing guard',n:'Costs reserves; slower streets; some drivers complain',fx:(M,H)=>{fl(M,H,'prt','calm');fxRes(H,S$(H,0.25));H.q.works+=2;H.q.safety+=1;H.board[0].trust=clampv(H.board[0].trust+0.1,0,1);facBump(H,'ind',3);facBump(H,'rep',2);}},
      {l:'More traffic enforcement on Washington Avenue',n:'Cheap; more tickets, and more complaints about them',fx:(M,H)=>{fl(M,H,'prt','enforce');H.q.safety+=1;fxBuzz(H,-0.01);H.board[0].trust=clampv(H.board[0].trust+0.04,0,1);facBump(H,'rep',3);facBump(H,'dsa',-2);}},
      {l:'Count the traffic first and decide next year',n:'No cost now; the neighborhood waits',fx:(M,H)=>{fl(M,H,'prt','study');fxBuzz(H,-0.015);H.board[0].trust=clampv(H.board[0].trust-0.08,0,1);}}]},
  {id:'pr-adu',era:'present',at:12,when:(M,H)=>!(H.terms>1),who:(H,M)=>{const r=(H.res||[]).find(r=>r.prat&&r.here),h=r&&M.hh.find(x=>x.uid===r.uid);return h&&!h.renter?r.name+', a homeowner in Prattville you’ve been following':'A homeowner in Prattville';},
    txt:()=>'“My daughter, her husband and the baby pay $2,400 for a one-bedroom in Revere. I have a garage and a backyard. Since 2025 the state lets me build a small apartment for them without a zoning fight, but the city’s permit line is months long and the fees are more than I can manage.”',
    ch:[{l:'Fast-track backyard apartments and waive the city’s fees',n:'More small homes over time; a little less fee money',fx:(M,H)=>{fl(M,H,'adu','fast');M.zones[H.z].units+=1;H.rev.local-=S$(H,0.05);facBump(H,'ind',3);facBump(H,'dsa',2);facBump(H,'lib',2);}},
      {l:'A small city loan fund for backyard apartments',n:'Costs reserves; owners who couldn’t afford it can build',fx:(M,H)=>{fl(M,H,'adu','loan');fxRes(H,S$(H,0.3));M.zones[H.z].units+=1;facBump(H,'dem',3);facBump(H,'dsa',2);facBump(H,'lib',-2);}},
      {l:'The state law is enough; no special help',n:'Nothing changes; the line stays long',fx:(M,H)=>{fl(M,H,'adu','none');fxBuzz(H,-0.01);facBump(H,'lib',1);}}]},
  {id:'pr-adu2',era:'present',when:(M,H)=>(H.flags.adu==='fast'||H.flags.adu==='loan')&&since(M,H,'adu')>=12,who:()=>'The city’s building commissioner',
    txt:(M,H)=>'“'+(H.flags.adu==='loan'?'The loan fund has paid for its first dozen backyard apartments, most of them in Prattville and Cottage Hill. Almost every one went to a relative of the owner.':'Applications for backyard apartments tripled after we cut the fees. Most are in Prattville and Cottage Hill, and most are for family.')+' Neighbors on two streets are asking about parking. Do we keep going?”',
    ch:[{l:'Keep going',n:'A few more small homes each year',fx:(M,H)=>{fl(M,H,'adu2','more');M.zones[H.z].units+=1;facBump(H,'ind',2);}},
      {l:'Keep going, but require a parking space',n:'Fewer get built; the neighbors calm down',fx:(M,H)=>{fl(M,H,'adu2','park');facBump(H,'rep',2);facBump(H,'dsa',-2);}}]},

  {id:'n-jobs',era:'present',when:(M,H)=>H.pulse&&H.pulse0&&H.pulse.u-H.pulse0.u>=0.025&&M.t-H.t0>=4,who:()=>'The director of the city’s career center',txt:(M,H)=>'“Unemployment in Chelsea is up to '+(H.pulse.u*100).toFixed(1)+'% from '+(H.pulse0.u*100).toFixed(1)+'% when you started. The line at our door starts at eight. I can double the training slots with '+fmtM(S$(H,0.4))+', or we keep the waiting list.”',
    ch:[{l:'Double the training slots',n:'Costs reserves; people get skills',fx:(M,H)=>{fl(M,H,'njobs','train');fxRes(H,S$(H,0.4));for(const h of M.hh)if(h.zone===H.z&&h.emp===null&&!h.ret&&hallRnd(H)<0.25)h.skill*=1.05;fxBuzz(H,0.02);}},
      {l:'Bring the big employers in for a hiring fair',n:'Cheap; helps some',fx:(M,H)=>{fl(M,H,'njobs','fair');fxRes(H,S$(H,0.05));fxOrg(H,'chamber',0.05);}},
      {l:'Keep the waiting list',n:'No cost; the line stays',fx:(M,H)=>{fl(M,H,'njobs','none');fxBuzz(H,-0.03);}}]},
  {id:'n-evict',era:'present',when:(M,H)=>H.pulse&&H.pulse.ev>=Math.max(1.5,H.pulse.n*0.004)&&M.t-H.t0>=5,who:()=>'A mediator from the state’s housing court',txt:(M,H)=>'“Chelsea cases are a third of my docket this month. Most of these families are two or three months behind, and most of them could have stayed with a little help early. By the time they reach me it’s usually too late.”',
    ch:[{l:'Fund a lawyer-for-tenants pilot with legal aid',n:'Fewer evictions; landlords grumble',fx:(M,H)=>{fl(M,H,'nevict','counsel');fxRes(H,S$(H,0.5));M.zones[H.z].evictHelp=Math.max(0.5,(M.zones[H.z].evictHelp||1)*0.75);fxOrg(H,'colab',0.1);}},
      {l:'An emergency rent fund with Casa Unida',n:'Quicker help, smaller reach',fx:(M,H)=>{fl(M,H,'nevict','fund');fxRes(H,S$(H,0.35));M.zones[H.z].evictHelp=Math.max(0.6,(M.zones[H.z].evictHelp||1)*0.85);fxOrg(H,'colab',0.12);}},
      {l:'Point people to the state’s RAFT program',n:'Free; slow',fx:(M,H)=>{fl(M,H,'nevict','raft');}}]},
  {id:'n-rent',era:'present',when:(M,H)=>H.pulse&&H.pulse0&&H.pulse.rent/H.pulse0.rent>=1.08,who:H=>'Councillor '+H.board.slice().sort((a,b)=>a.mood-b.mood)[0].name,txt:(M,H)=>{const b=H.board.slice().sort((a,b)=>a.mood-b.mood)[0];return'“Rents in Chelsea are up '+Math.round((H.pulse.rent/H.pulse0.rent-1)*100)+'% since you started. '+(seatWhole(H,b)?'Everywhere I knock, people are doubling up.':'In my district people are doubling up.')+' What can the city actually do?”';},
    ch:[{l:'A rental registry and regular inspections',n:'Better conditions; landlords pass on some cost',fx:(M,H)=>{fl(M,H,'nrent','registry');grow(H,'admin',S$(H,0.3));H.q.housing+=3;}},
      {l:'A home-rule petition for rent stabilization',n:'Needs the Legislature; long odds',fx:(M,H)=>{fl(M,H,'nrent','petition');hallAsk(M,H,'rentcap');}},
      {l:'“More homes is the only real answer.”',n:'Points to rezoning',fx:(M,H)=>{fl(M,H,'nrent','build');fxOrg(H,'devs',0.05);}}]},
  // parking: the complaint that never ends
  {id:'i-park',era:'present',when:(M,H)=>M.t-H.t0>=7&&(H.parkP>0.01||M.t-H.t0>=14),who:H=>'Council President '+presOf(H).name,txt:(M,H)=>'“My phone doesn’t ring about the budget. It rings about parking. People circle for twenty minutes after work, the new buildings come with half a space per apartment, and the online groups have decided it’s all your fault. I need something to tell them.”',
    ch:[{l:'Expand resident permit parking and enforce it',n:'Residents happier; visitors and caregivers get tickets',fx:(M,H)=>{fl(M,H,'park','permits');grow(H,'admin',S$(H,0.15));H.rev.local+=S$(H,0.2);promise(M,H,'parking');}},
      {l:'Require more parking in new buildings',n:'Fewer cars on the street; fewer homes get built',fx:(M,H)=>{fl(M,H,'park','minimums');H.growthBonus=Math.max(0,(H.growthBonus||0)-S$(H,0.4));fxOrg(H,'devs',-0.15);fxOrg(H,'tnd',-0.05);promise(M,H,'parking');}},
      {l:'Meters on Broadway, and the money goes to the neighborhoods',n:'Revenue; shop owners object',fx:(M,H)=>{fl(M,H,'park','meters');H.rev.local+=S$(H,0.5);fxOrg(H,'chamber',-0.15);}},
      {l:'“The city can’t promise everyone a space.”',n:'True; unpopular',fx:(M,H)=>{fl(M,H,'park','none');fxBuzz(H,-0.03);}}]},
  {id:'i-park2',era:'present',when:(M,H)=>H.flags.park==='permits'&&since(M,H,'park')>=8,who:()=>'A home health aide who works in Chelsea',txt:()=>'“I see six clients a day in Chelsea. Since the permit zones, I get a ticket at almost every stop. My clients are old and sick. Do you want me to stop coming?”',
    ch:[{l:'Caregiver and contractor passes',n:'Fixes it; a bit more paperwork',fx:(M,H)=>{fl(M,H,'park2','passes');grow(H,'admin',S$(H,0.05));fxBuzz(H,0.02);}},
      {l:'“The rules are the rules.”',n:'Residents keep their spaces',fx:(M,H)=>{fl(M,H,'park2','strict');fxBuzz(H,-0.02);}}]},
  {id:'i-park3',era:'present',when:(M,H)=>H.flags.park==='minimums'&&since(M,H,'park')>=10,who:H=>who(H,'plan'),txt:()=>'“A developer just pulled out of a 90-unit building near Bellingham Square. With the new parking rule, the garage alone would have cost more than the land. That was about a third of next year’s new growth.”',
    ch:[{l:'Waive the rule near the Silver Line',n:'The building comes back; neighbors object',fx:(M,H)=>{fl(M,H,'park3','waive');H.later.push({t:M.t+18,id:'units',n:90,aff:9});H.growthBonus=(H.growthBonus||0)+S$(H,0.3);}},
      {l:'Keep the rule',n:'Parking protected; growth slower',fx:(M,H)=>{fl(M,H,'park3','keep');}}]},
  // bus lanes: faster buses, fewer parking spaces
  {id:'i-lanes',era:'present',when:(M,H)=>M.t-H.t0>=10&&!H.flags.lanes,who:()=>'A planner from the MBTA’s bus priority team',txt:()=>'“The Broadway bus lane has been permanent since 2023, and the 111 and 112 move faster through downtown because of it. We’d like to extend bus priority up Washington Avenue and along Everett Avenue. That means losing about sixty parking spaces.”',
    ch:[{l:'Extend the lanes, all day',n:'Buses faster across the city; the parking fight gets louder',fx:(M,H)=>{fl(M,H,'lanes','full');const z=M.zones[H.z];z.busBoost=0.9;if(M.transit)M.transit.forceTT=true;fxOrg(H,'greenroots',0.1);fxOrg(H,'chamber',-0.15);}},
      {l:'Rush hours only, like the Everett Avenue morning lane',n:'A compromise: parking returns after 10 a.m.',fx:(M,H)=>{fl(M,H,'lanes','rush');const z=M.zones[H.z];z.busBoost=0.95;if(M.transit)M.transit.forceTT=true;fxOrg(H,'chamber',-0.05);}},
      {l:'Keep what we have on Broadway',n:'Parking stays; no new lanes',fx:(M,H)=>{fl(M,H,'lanes','no');fxOrg(H,'greenroots',-0.05);}}]},
  {id:'i-lanes2',era:'present',when:(M,H)=>(H.flags.lanes==='full'||H.flags.lanes==='rush')&&since(M,H,'lanes')>=8,who:H=>who(H,'rep'),txt:(M,H)=>'“The MBTA says buses are faster on Washington Avenue since the new lanes went in. Shop owners there say sales are down and blame the lost parking. The comments section is a war zone. Do you keep them?”',
    ch:[{l:'Keep them, and add loading zones for the shops',n:'Riders keep their gains; merchants calm a little',fx:(M,H)=>{fl(M,H,'lanes2','keep');fxOrg(H,'chamber',0.05);}},
      {l:'Take out the new lanes; keep Broadway’s',n:'Parking back on Washington Avenue; buses slower there',fx:(M,H)=>{fl(M,H,'lanes2','removed');const z=M.zones[H.z];z.busBoost=1;if(M.transit)M.transit.forceTT=true;fxOrg(H,'chamber',0.1);fxOrg(H,'greenroots',-0.1);fxBuzz(H,-0.01);}}]},
  // traffic and the new buildings
  {id:'i-traffic',era:'present',when:(M,H)=>M.t-H.t0>=12&&(H.trafP>0.01||H.flags.growth==='fast'||H.flags.growth==='cba')&&!H.flags.traffic,who:()=>'The organizer of a neighborhood petition',txt:()=>'“Twelve hundred signatures. Every new building means more cars on streets that were already jammed, and the buses are packed. We want a pause on new development until there’s a real traffic plan.”',
    ch:[{l:'A traffic study and new signals on Everett Avenue',n:'Costs a little; shows you listened',fx:(M,H)=>{fl(M,H,'traffic','study');grow(H,'works',S$(H,0.3));promise(M,H,'traffic');}},
      {l:'Traffic fees on every new project',n:'Developers pay for the fixes; some projects slow down',fx:(M,H)=>{fl(M,H,'traffic','fees');H.rev.local+=S$(H,0.3);fxOrg(H,'devs',-0.1);promise(M,H,'traffic');}},
      {l:'A one-year pause on new permits',n:'The petitioners win; new growth stops for a year',fx:(M,H)=>{fl(M,H,'traffic','pause');H.growthBonus=0;for(const L of H.later)if(L.id==='units'&&!L.done)L.t+=12;fxOrg(H,'devs',-0.25);fxOrg(H,'tnd',-0.1);fxBuzz(H,0.03);}},
      {l:'“Homes near transit are how we pay for schools.”',n:'Stand firm',fx:(M,H)=>{fl(M,H,'traffic','stand');fxBuzz(H,-0.03);}}]},
  // crowding: more people than homes
  {id:'i-crowd',era:'present',when:(M,H)=>M.t-H.t0>=16&&H.pulse&&H.pulse0&&H.pulse.perUnit>=H.pulse0.perUnit*1.01,who:()=>'The city’s chief building inspector',txt:()=>'“A fire in a basement apartment on Cottage Hill. Everyone got out. The unit wasn’t legal: no second exit, one window. There are hundreds like it, because people can’t afford anything else. If we shut them all, people end up on the street.”',
    ch:[{l:'Legalize basement and backyard units that meet safety codes',n:'The state now allows them; slow, real progress',fx:(M,H)=>{fl(M,H,'crowd','legalize');grow(H,'admin',S$(H,0.15));M.zones[H.z].units+=Math.max(1,Math.round(30/H.scale));fxOrg(H,'tnd',0.05);}},
      {l:'Inspect, fix the dangerous ones, and help families move',n:'Safer; some families displaced',fx:(M,H)=>{fl(M,H,'crowd','inspect');fxRes(H,S$(H,0.3));H.q.safety+=2;}},
      {l:'Crack down and close them',n:'Safest on paper; evictions rise',fx:(M,H)=>{fl(M,H,'crowd','close');H.q.safety+=3;M.zones[H.z].evictHelp=Math.min(1.3,(M.zones[H.z].evictHelp||1)*1.1);fxOrg(H,'colab',-0.2);fxBuzz(H,-0.03);}}]},
  {id:'i-sl3',where:'Bellingham Square',era:'present',when:(M,H)=>H.pulse&&H.pulse.crowd>=1.25&&M.t-H.t0>=6,who:()=>'A rider at the Bellingham Square stop',txt:(M,H)=>'“Three buses went by full this morning. Three. I was late for my shift at the hospital again. Who do I complain to?”',
    ch:[{l:'Ask the MBTA for more SL3 and 111 trips',n:'The MBTA decides',fx:(M,H)=>{fl(M,H,'sl3','ask');hallAsk(M,H,'busfreq');}},
      {l:'Pay the MBTA for extra rush-hour trips',n:'Costs the city; works',fx:(M,H)=>{fl(M,H,'sl3','pay');fxRes(H,S$(H,0.6));const z=M.zones[H.z];z.busBoost=0.85;if(M.transit)M.transit.forceTT=true;}}]},
  // the neighborhood's other neighbors: the highway, the market, the airport
  {id:'i-route1',where:'Public comment',era:'present',when:(M,H)=>M.t-H.t0>=18,who:()=>'A parent from a school near the Route 1 viaduct',txt:()=>'“The school sits a block from the highway. My daughter’s inhaler is in her backpack every day. The highway is the state’s, I know. What will you ask them for?”',
    ch:[{l:'Ask MassDOT for sound walls and air filters in the schools',n:'Shoreline Justice Collective joins you; the state decides',fx:(M,H)=>{fl(M,H,'route1','ask');fxOrg(H,'greenroots',0.1);if(hallRnd(H)<0.4){H.env+=3;hallNote(H,M.t,'MassDOT agreed to fund air filtration in the schools nearest Route 1.','good');}}},
      {l:'Pay for filters ourselves, plant trees along the viaduct',n:'Costs the city; certain',fx:(M,H)=>{fl(M,H,'route1','pay');fxRes(H,S$(H,0.4));H.env+=4;fxOrg(H,'greenroots',0.15);}}]},
  {id:'i-market',where:'Public comment',era:'present',when:(M,H)=>M.t-H.t0>=22,who:()=>'A resident of a street near the produce market',txt:()=>'“The trucks to the market start at three in the morning and idle outside my window. The market is good for jobs; I know that. But my street is not a truck route.”',
    ch:[{l:'A truck-route ordinance and no idling near homes',n:'Neighbors win; the market adjusts',fx:(M,H)=>{fl(M,H,'market','route');H.env+=2;fxOrg(H,'port',-0.1);fxOrg(H,'greenroots',0.05);}},
      {l:'Work it out with the market owners, no new rules',n:'Slower; keeps the peace with business',fx:(M,H)=>{fl(M,H,'market','talk');fxOrg(H,'port',0.05);}}]},
  {id:'i-logan',where:'Public comment',era:'present',when:(M,H)=>M.t-H.t0>=28,who:()=>'A homeowner under the flight path',txt:()=>'“When the wind is from the west, the planes come in low over our house every two minutes. Massport has a soundproofing program. We’re told we don’t qualify.”',
    ch:[{l:'Press Massport to expand soundproofing to Chelsea streets',n:'Massport decides; sometimes yes',fx:(M,H)=>{fl(M,H,'logan','press');if(hallRnd(H)<0.35)hallNote(H,M.t,'Massport agreed to add more Chelsea streets to its sound-insulation program.','good');}},
      {l:'“That’s Massport’s decision, not the city’s.”',n:'True; it sounds like a shrug',fx:(M,H)=>{fl(M,H,'logan','shrug');fxBuzz(H,-0.01);}}]},
  {id:'i-311',era:'present',when:(M,H)=>M.t-H.t0>=6&&(((H.s311&&H.s311.gap&&H.s311.gap.ratio>=1.6&&H.s311.gap.diff>=10))||(H.backlog||0)>=5),who:H=>'The city’s 311 manager',txt:(M,H)=>{const g=H.s311&&H.s311.gap;return g&&g.ratio>=1.6&&g.diff>=10?'“I ran the numbers. Requests from District '+(g.fast+1)+' get closed in about '+Math.round(g.fastDays)+' days. From District '+(g.slow+1)+' it’s closer to '+Math.round(g.slowDays)+'. People there have noticed, and so has their councillor.”':'“We have '+H.backlog+' requests past their deadline. Crews are doing what they can; the calls keep coming. Something has to give.”';},
    ch:[{l:'Dispatch by wait time, not by who calls loudest',n:'Fairer; some quick fixes slow down',fx:(M,H)=>{fl(M,H,'c311','equity');if(typeof c311Rule==='function')c311Rule(H,'fair');fxBuzz(H,0.02);}},
      {l:'Hire two more crews',n:'Faster everywhere; costs money',fx:(M,H)=>{fl(M,H,'c311','crews');grow(H,'works',S$(H,0.25));H.s311=H.s311||{eq:{}};H.s311.crewBonus=(H.s311.crewBonus||0)+2;}},
      {l:'Publish the numbers by district, every month',n:'Honest; the slow districts will hold you to it',fx:(M,H)=>{fl(M,H,'c311','open');fxBuzz(H,0.015);if(typeof facBump==='function'){facBump(H,'ind',5);facBump(H,'dsa',3);}}}]},
  // the people around you, with lives of their own
  {id:'c-rosa',era:'present',at:22,who:H=>who(H,'fin'),txt:()=>'“I’ll be straight with you. Revere offered me their finance director job, with a raise. I like it here. But I have two kids in college.”',
    ch:[{l:'Match the offer',n:'She stays; the budget office stays steady',fx:(M,H)=>{fl(M,H,'rosa','stay');grow(H,'admin',S$(H,0.03));H.q.admin+=2;}},
      {l:'“I can’t match it. I’ll write you a great reference.”',n:'She leaves; the budget office has a rough year',fx:(M,H)=>{fl(M,H,'rosa','left');castOverride(H,'fin','Ken Alvarez, the acting finance director');H.q.admin-=4;hallNote(H,M.t,'Rosa Méndez left to become Revere’s finance director.','info');}}]},
  {id:'c-chief',era:'present',when:(M,H)=>M.t-H.t0>=32,who:H=>who(H,'chief'),txt:()=>'“Thirty-one years. I’m retiring in the spring. You pick my successor. My deputy knows every street and every firefighter. An outside search might bring new ideas, and the union will fight it.”',
    ch:[{l:'Promote the deputy',n:'Continuity; the union is pleased',fx:(M,H)=>{fl(M,H,'chief','deputy');castOverride(H,'chief','Chief Ray Doherty of the fire department');fxOrg(H,'unions',0.1);}},
      {l:'A national search',n:'Fresh eyes; a year of grumbling',fx:(M,H)=>{fl(M,H,'chief','search');castOverride(H,'chief','Chief Andrea Okoye of the fire department');fxOrg(H,'unions',-0.15);H.later.push({t:M.t+8,id:'chiefNew'});}}]},
  {id:'c-pres',era:'present',when:(M,H)=>M.t-H.t0>=26,who:H=>'Council President '+presOf(H).name,txt:()=>'“I’m thinking of running for state representative. I won’t ask you to endorse me, I know a city manager can’t. But a good word to the right people wouldn’t hurt.”',
    ch:[{l:'“I stay out of elections. That’s the job.”',n:'Correct; a little cool',fx:(M,H)=>{fl(M,H,'pres','neutral');presOf(H).trust=clampv(presOf(H).trust-0.03,0,1);}},
      {l:'A quiet word, off the record',n:'An ally; a risk if it gets out',fx:(M,H)=>{fl(M,H,'pres','helped');presOf(H).trust=clampv(presOf(H).trust+0.1,0,1);if(hallRnd(H)<0.3){fxBuzz(H,-0.05);paper(H,M.t,'Manager helped council president’s campaign, sources say','City Hall declines to comment');}}}]},
  // council elections: the vote count changes when councillors are worried
  {id:'el-pre',pri:1,era:'present',when:(M,H)=>H.elecSoon&&!H.flags['el'+Math.floor(M.t/24)],who:H=>'Council President '+presOf(H).name,txt:(M,H)=>{const n=H.board.filter(b=>b.mood<-0.02).length;const w=['','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten'][n]||String(n);return'“Election’s in November. '+(n===1?'One of my colleagues is in a district that’s unhappy, and hearing it at every door.':n?w+' of my colleagues are in districts that are unhappy, and they’re hearing it at every door.':'Most of us are safe, but nobody likes a close race.')+' Until the votes are counted, they’ll want something for their districts before they vote for anything of yours.”';},
    ch:[{l:'A district projects fund: a little for every ward',n:'Spends money; buys goodwill',fx:(M,H)=>{H.flags['el'+Math.floor(M.t/24)]='fund';grow(H,'works',S$(H,0.5));for(const b of H.board)b.trust=clampv(b.trust+0.04,0,1);}},
      {l:'“The budget is the budget, election or not.”',n:'Principled; the worried ones dig in',fx:(M,H)=>{H.flags['el'+Math.floor(M.t/24)]='firm';for(const b of H.board)if(b.mood<-0.02)b.trust=clampv(b.trust-0.05,0,1);}}]},
  {id:'el-post',pri:1,era:'present',when:(M,H)=>(H.elections||0)>(H.elSeen||0)&&H.board.some(b=>b.newT&&M.t-b.newT<=2),who:(x,y)=>{const b=elNew(x,y);return'Councillor-elect '+b.name+' ('+b.seat+')';},txt:(M,H)=>{const b=elNew(M,H);return'“I knocked on four thousand doors running on '+b.focus+'. People told me City Hall doesn’t listen. I want to work with you, but I didn’t run to rubber-stamp anybody.”';},
    ch:[{l:'“Tell me what you heard. My door is open.”',n:'A new relationship starts well',fx:(M,H)=>{H.elSeen=H.elections;const b=elNew(M,H);if(b)b.trust=clampv(b.trust+0.1,0,1);}},
      {l:'“Let’s see how you vote.”',n:'Cool',fx:(M,H)=>{H.elSeen=H.elections;}}]},
  // the second term: what you started comes back
  {id:'t2-open',pri:1,era:'present',when:(M,H)=>(H.terms||1)>=2&&!H.flags.t2,who:H=>who(H,'fin'),txt:(M,H)=>{const done=(H.promises||[]).filter(p=>p.checked&&p.kept).length,open=(H.promises||[]).filter(p=>!p.kept).length;return'“Four more years. The council renewed you, and the city is watching what you do with it. '+(done?'You kept '+done+' public promise'+(done>1?'s':'')+'. ':'')+(open?open+' are still open, and people remember those better. ':'')+'What’s the focus this time?”';},
    ch:[{l:'“Finish what we started.”',n:'Projects and promises first',fx:(M,H)=>{fl(M,H,'t2','finish');for(const p of H.promises||[])if(!p.kept)p.checked=false;}},
      {l:'“Parking and traffic. It’s what people talk about.”',n:'A new agenda',fx:(M,H)=>{fl(M,H,'t2','streets');grow(H,'works',S$(H,0.6));H.parkP*=0.7;}},
      {l:'“Rebuild the reserves before the next downturn.”',n:'Prudent',fx:(M,H)=>{fl(M,H,'t2','reserves');H.reserves+=S$(H,1.5);}}]},
  {id:'t2-ribbon',where:'Your office',era:'present',when:(M,H)=>(H.terms||1)>=2&&H.pulse&&H.pulse.added>=1&&!H.flags.ribbon,who:H=>who(H,'plan'),txt:()=>'“The first building from the rezoning opens Saturday. The developer wants a ribbon cutting with you. Some of the neighbors who fought it will be across the street.”',
    ch:[{l:'Invite the neighbors who opposed it to speak',n:'Awkward; generous',fx:(M,H)=>{fl(M,H,'ribbon','neighbors');fxBuzz(H,0.03);fxOrg(H,'devs',-0.03);}},
      {l:'Cut the ribbon with the developer',n:'Good photo; the neighbors notice',fx:(M,H)=>{fl(M,H,'ribbon','dev');fxOrg(H,'devs',0.1);fxBuzz(H,-0.02);}}]},
  {id:'t2-legacy',era:'present',when:(M,H)=>(H.terms||1)>=2&&H.termEnd-M.t<=20&&!H.flags.legacy,who:H=>'Council President '+presOf(H).name,txt:()=>'“You have about a year and a half left on this contract. People remember a manager for one thing. What’s yours?”',
    ch:[{l:'A public path along the Chelsea Creek waterfront',n:'Green space where there was industry',fx:(M,H)=>{fl(M,H,'legacy','creek');fxRes(H,S$(H,1.5));H.env+=6;fxOrg(H,'greenroots',0.2);}},
      {l:'An affordable housing trust with a permanent revenue stream',n:'Homes for decades',fx:(M,H)=>{fl(M,H,'legacy','trust');grow(H,'housing',S$(H,0.8));fxOrg(H,'tnd',0.2);}},
      {l:'Pay down debt and leave the next manager a clean slate',n:'Unglamorous; lasting',fx:(M,H)=>{fl(M,H,'legacy','debt');H.spend.fixed=Math.max(0,H.spend.fixed-S$(H,0.6));H.reserves+=S$(H,1);}}]}];
CHELSEA_SCENES.push(resCaseScene(1),resCaseScene(2),resCaseScene(3),luisScene(1),luisScene(2),luisScene(3));
if(typeof SCENES!=='undefined')for(const s of CHELSEA_SCENES)SCENES.push(s);

// ---- each month ----
function chelseaMonth(M,H,t){if(H.id!=='chelsea'||!H.flags)return;
  if(!H.pulse0){H.pulse0=cityPulse(M,H);if(!H.res)pickResidents(M,H);}
  H.pulse=cityPulse(M,H);pressures(M,H);residentMonth(M,H,t);
  // council elections every other November: worried councillors bargain from July
  const mo=(t-1)%12,electionYear=Math.floor((t-1)/12)%2===0;H.elecSoon=electionYear&&mo>=6&&mo<=10;
  for(const L of H.later||[])if(!L.done&&L.id==='chiefNew'&&t>=L.t){L.done=true;H.q.safety+=3;hallNote(H,t,'The new fire chief reorganized the shifts; response times are down.','good');}}

// ---- what people are saying online (invented, from how the simulated city feels) ----
function onlineFeed(M,H){if(H.id!=='chelsea'||!H.pulse)return[];const out=[],P=H.pulse,P0=H.pulse0||P,f=H.flags||{};
  // each topic has a few voices; they take turns every couple of months so the same post doesn't sit there all term
  const MON=['January','February','March','April','May','June','July','August','September','October','November','December'],mon=k=>MON[((M.t-1+k)%12+12)%12];
  let n=0;const say=(k,pool)=>{out.push([k,pool[(Math.floor(M.t/2)+n++)%pool.length]]);};
  if(H.parkP>0.015)say('parking',f.park==='permits'?['Got a permit ticket in front of my own mother’s house. Visitors can’t park anywhere.','Permit zones are great until your cousin comes for dinner.','My visitor pass ran out on day two of a three-day visit. Who designed this?']:['Circled for 25 minutes on Shurtleff tonight. Every new building, more cars, same streets.','New building on my block: ninety apartments, forty spaces. Do the math.',((M.t-1)%12>=3&&(M.t-1)%12<=9?'Someone put a lawn chair in a parking space. In '+mon(0)+'. There’s no snow.':'Space savers are still out on my street. The snow melted a week ago.')]);
  if(H.trafP>0.01)say('traffic',['Everett Ave at 5pm is a parking lot. Who approved all these buildings without a traffic plan?','Twenty minutes from Bellingham Square to the Tobin. It’s a mile.','Trucks idling on Second Street again this morning. My kid walks past that.','Ambulance stuck behind traffic on Broadway tonight. That should scare everyone.']);
  if(f.lanes||M.t%3===0)say('bus lanes',f.lanes==='full'||f.lanes==='rush'?['The 111 actually moves on Washington Ave now.','Lost the parking in front of my shop on Washington Ave for a bus lane. Thanks, City Hall.','Bus lane cut my commute by ten minutes. My neighbor says it cost him his parking. We’re both right.']:['The Broadway bus lane is the only part of my commute that moves.','Why do buses get a whole lane on Broadway when I can’t find a single space?','Watched the bus fly by in its lane while I sat in traffic. Starting to think I should take the bus.']);
  if(P.rent/P0.rent>1.05)say('rent',['Our landlord just raised us $250. Where are families supposed to go?','Twenty people at a showing for a two-bedroom on Cottage Hill. Twenty.','Three families from my kid’s class moved to Lynn this year.','Lease renewal came today. I’m afraid to open it.']);
  if(P.crowd>1.2)say('the bus',['Third full SL3 this morning. I can see the bus, I just can’t get on it.','The 112 skipped my stop because it was full. Again.','Left twenty minutes early and was still late. The SL3 is packed by Eastern Ave.']);
  if(H.backlog>=3)say('311',['Reported this pothole in '+mon(-7)+'. It’s '+mon(0)+'.','Streetlight on my corner has been out three weeks. The 311 ticket still says “open.”','Called 311 about the missed trash pickup. Got a case number. Still have the trash.']);
  if((H.rev.levy/H.rev0.levy-1)>0.05)say('taxes',['Property tax bill up again. On a fixed income this is getting impossible.','My tax bill went up more than my Social Security did.','Landlord says the rent increase is because of the tax bill. Is that true?']);
  if(P.u-P0.u>0.02)say('jobs',['Anyone know who’s hiring? Lost my warehouse job last month.','The market cut a shift. Anyone know a place hiring nights?','Thirty applications, two callbacks, both in Burlington. No car.']);
  if(f.lanes2==='removed')say('bus lanes',['They pulled the Washington Ave bus lane. Back to crawling.']);
  if(!out.length)say('general',['Honestly the city seems to be doing okay lately. Streets got plowed fast at least.','Saturday soccer at the park was packed this morning. Good day in Chelsea.','The new crosswalk signal on Broadway actually gives you time to cross. Small things.']);
  return out.slice(0,3);}

// ---- your Chelsea, the rest of the epilogue ----
function chelseaEpilogue(M,H){const f=H.flags||{},L=[];if(H.id!=='chelsea')return L;
  if(f.park==='permits')L.push('Resident permit parking spread across the city'+(f.park2==='passes'?', with passes for caregivers':'')+'.');if(f.park==='minimums')L.push('New buildings had to come with more parking'+(f.park3==='keep'?', and some were never built':'')+'.');if(f.park==='meters')L.push('Broadway got parking meters, and the neighborhoods got the money.');
  if(f.lanes==='full'||f.lanes==='rush')L.push(f.lanes2==='removed'?'Bus lanes spread from Broadway to Washington Avenue, then were pulled back.':'Bus lanes spread from Broadway to Washington Avenue and Everett Avenue'+(f.lanes==='rush'?', at rush hours':'')+'.');else if(f.lanes==='no')L.push('The bus lanes stayed on Broadway only.');
  if(f.traffic==='pause')L.push('You paused new development for a year after the traffic petition.');else if(f.traffic==='fees'||f.traffic==='study')L.push('You answered the traffic petition with '+(f.traffic==='fees'?'fees on new projects':'a study and new signals')+'.');
  if(f.crowd==='legalize')L.push('Basement and backyard apartments became legal, and safer.');if(f.crowd==='close')L.push('Illegal basement units were closed, and some families had nowhere to go.');
  const helped=(H.res||[]).filter(r=>r.helped).length,gone=(H.res||[]).filter(r=>!r.here).length;if(H.res&&H.res.length){const w=n=>['none','one','two','three','four','five'][n]||String(n);L.push('Of the five neighbors the story followed, '+w(gone)+' left Chelsea'+(helped?', and '+w(helped)+' got help from City Hall when they needed it':'')+'.');}
  const kept=(H.promises||[]).filter(p=>p.checked&&p.kept).length,broke=(H.promises||[]).filter(p=>p.checked&&!p.kept).length;if(kept||broke)L.push('The Ledger checked your promises: '+kept+' kept, '+broke+' broken.');
  if(f.rosa==='left')L.push('Rosa Méndez went to Revere.');if(f.chief==='search')L.push('An outside chief took over the fire department.');
  if(f.legacy==='creek')L.push('People walk along the Chelsea Creek now, where the fuel tanks used to be the view.');if(f.legacy==='trust')L.push('The housing trust you created kept building after you left.');if(f.legacy==='debt')L.push('You left the next manager a clean balance sheet.');
  return L;}
if(typeof module!=='undefined'&&module.exports)Object.assign(module.exports,{cityPulse,pickResidents,chelseaMonth,onlineFeed,chelseaEpilogue,CHELSEA_SCENES,PROMISES});
