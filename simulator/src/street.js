// ===== The street, the mood map and the neighbors' faces =====
// Every window on the street is a household from the simulation. What the city or the state decides shows up on the street:
// a councillor's crosswalk, a pocket park, snow that wasn't plowed, potholes, a bus lane, a new building, a picket line.
// Drawn in the same ink as the scene art. Everyone here is invented; the places are real.

const SW=600,SG=150;// width, ground line
const stH=(n,k)=>{let x=((n*2654435761)^(k||0)*40503)>>>0;x^=x>>>15;x=Math.imul(x,2246822519)>>>0;x^=x>>>13;return(x>>>0)/4294967296;};
const stP=(d,c)=>'<path d="'+d+'"'+(c?' class="'+c+'"':'')+'/>';

// ---- buildings: each returns its drawing and the windows that belong to each household in it ----
// a slot is one household: [x,y,w,h] rectangles for its windows
const BLD={
  decker:(x,s)=>{const w=58,h=96+Math.round(stH(s,1)*10),y=SG-h,f=h/3,slots=[];let d=stP('M'+x+' '+SG+'V'+y+'h'+w+'V'+SG+'z','body')+stP('M'+(x-3)+' '+y+'h'+(w+6)+'M'+(x-1)+' '+(y+4)+'h'+(w+2));
    for(let i=0;i<3;i++){const fy=SG-(i+1)*f+7;slots.push([[x+7,fy,10,15],[x+22,fy,10,15]]);d+=stP('M'+(x+38)+' '+(fy+f-9)+'h17M'+(x+40)+' '+(fy+f-9)+'v-10M'+(x+53)+' '+(fy+f-9)+'v-10M'+(x+38)+' '+(fy-3)+'h17');}
    return{d,slots,w};},
  row:(x,s)=>{const w=44,h=112+Math.round(stH(s,2)*12),y=SG-h,f=(h-14)/4,slots=[];let d=stP('M'+x+' '+SG+'V'+y+'h'+w+'V'+SG+'z','body')+stP('M'+(x-2)+' '+y+'h'+(w+4)+'M'+x+' '+(y+5)+'h'+w)+stP('M'+(x+4)+' '+SG+'h12v-5h-8v-5h-4M'+(x+8)+' '+(SG-14)+'v-12h7v12');
    for(let i=0;i<4;i++){const fy=SG-14-(i+1)*f+6;slots.push([[x+(i?6:20),fy,8,14],[x+(i?26:31),fy,8,14]].slice(0,i?2:1));}return{d,slots,w};},
  cape:(x,s)=>{const w=74,y=SG-36;let d=stP('M'+x+' '+SG+'V'+y+'h'+w+'V'+SG+'z','body')+stP('M'+(x-4)+' '+y+'L'+(x+w/2)+' '+(y-26)+'L'+(x+w+4)+' '+y)+stP('M'+(x+w/2-6)+' '+SG+'v-20h12v20')+(stH(s,3)<0.6?stP('M'+(x+16)+' '+(y-10)+'v-8h12v8'):'');
    return{d,slots:[[[x+8,y+8,12,14],[x+w-20,y+8,12,14]]],w};},
  colonial:(x,s)=>{const w=70,h=66,y=SG-h;let d=stP('M'+x+' '+SG+'V'+y+'h'+w+'V'+SG+'z','body')+stP('M'+(x-4)+' '+y+'L'+(x+w/2)+' '+(y-16)+'L'+(x+w+4)+' '+y)+stP('M'+(x+w/2-6)+' '+SG+'v-20h12v20M'+(x+w/2-10)+' '+(SG-20)+'h20');
    return{d,slots:[[[x+8,y+8,10,13],[x+30,y+8,10,13],[x+52,y+8,10,13],[x+8,y+38,10,13],[x+52,y+38,10,13]]],w};},
  farm:(x,s)=>{const w=88,y=SG-46;let d=stP('M'+x+' '+SG+'V'+y+'h48V'+SG+'z','body')+stP('M'+(x-3)+' '+y+'L'+(x+24)+' '+(y-22)+'L'+(x+51)+' '+y)+stP('M'+(x+54)+' '+SG+'V'+(SG-34)+'l6-12h22l6 12V'+SG)+stP('M'+(x+64)+' '+SG+'v-18h14v18M'+(x+64)+' '+(SG-18)+'l14 18M'+(x+78)+' '+(SG-18)+'l-14 18');
    return{d,slots:[[[x+7,y+8,10,13],[x+31,y+8,10,13],[x+7,y+28,10,13]]],w};},
  mill:(x,s)=>{const w=96,h=88,y=SG-h,slots=[];let d=stP('M'+x+' '+SG+'V'+y+'h'+w+'V'+SG+'z','body')+stP('M'+(x-3)+' '+y+'h'+(w+6))+stP('M'+(x+w-16)+' '+y+'v-22h9v22');
    for(let i=0;i<3;i++){const fy=SG-(i+1)*(h/3)+8;slots.push([[x+7,fy,9,16],[x+22,fy,9,16]]);slots.push([[x+52,fy,9,16],[x+67,fy,9,16]]);}return{d,slots,w};},
  tower:(x,s)=>{const w=60,h=130,y=SG-h,slots=[];let d=stP('M'+x+' '+SG+'V'+y+'h'+w+'V'+SG+'z','body')+stP('M'+(x-2)+' '+y+'h'+(w+4));
    for(let i=0;i<5;i++){const fy=SG-(i+1)*(h/5)+6;slots.push([[x+6,fy,9,13],[x+18,fy,9,13]]);slots.push([[x+34,fy,9,13],[x+46,fy,9,13]]);}return{d,slots,w};}};

// what a block looks like in each place
const STYLE={chelsea:['decker'],boston:{1:['decker','row'],2:['row','tower'],3:['decker'],4:['decker','colonial'],5:['colonial','cape','decker'],6:['decker','colonial'],7:['decker','row'],8:['row'],9:['decker','tower']},
  county:{Suffolk:['row','decker'],Middlesex:['colonial','decker'],Essex:['decker','colonial'],Norfolk:['colonial','cape'],Plymouth:['cape','colonial'],Bristol:['mill','decker'],Barnstable:['cape'],Dukes:['cape'],Nantucket:['cape'],
    Worcester:['decker','colonial'],Hampden:['decker','mill'],Hampshire:['farm','colonial'],Franklin:['farm','cape'],Berkshire:['farm','colonial']}};
const BG={chelsea:'<path class="bg" d="M330 64C400 40 520 40 600 60M370 54V150M470 46V150M560 52V150M330 68H600"/>',
  boston:'<path class="bg" d="M380 150V70h22V150M410 150V44h26V150M444 150V84h20V150M470 150V60h18V150M500 150V90h30V150M540 150V74h16V150"/>',
  hills:'<path class="bg" d="M0 104C80 70 160 70 240 96S420 64 600 92"/>',sea:'<path class="bg" d="M0 120c20-4 40 4 60 0s40 4 60 0s40 4 60 0M380 116c20-4 40 4 60 0s40 4 60 0s40 4 60 0"/>',
  city:'<path class="bg" d="M420 150V80h24V150M452 150V62h20V150M480 150V90h28V150"/>'};
function streetLook(place,key){if(place==='chelsea')return{kinds:STYLE.chelsea,bg:BG.chelsea};if(place==='boston')return{kinds:STYLE.boston[key+1]||['decker'],bg:BG.boston};
  const k=STYLE.county[key]||['colonial'];return{kinds:k,bg:/Barnstable|Dukes|Nantucket|Plymouth/.test(key)?BG.sea:/Berkshire|Franklin|Hampshire/.test(key)?BG.hills:/Suffolk/.test(key)?BG.boston:BG.city};}

// ---- who lives on the street: a fixed set of homes, so you can watch people come and go ----
function streetSlots(M,X,key,pool,n){X.street=X.street||{};let S=X.street[key];const alive=new Set(pool.map(h=>h.uid));
  if(!S||S.n!==n){const order=pool.slice().sort((a,b)=>stH(a.uid,7)-stH(b.uid,7));S=X.street[key]={n,t:M.t,slots:order.slice(0,n).map(h=>({uid:h.uid,in:-99}))};while(S.slots.length<n)S.slots.push({uid:null,left:M.t-6});}
  if(S.t!==M.t){const taken=new Set(S.slots.map(s=>s.uid));const fresh=pool.filter(h=>!taken.has(h.uid)).sort((a,b)=>stH(a.uid,M.t)-stH(b.uid,M.t));
    for(const s of S.slots){if(s.uid!==null&&!alive.has(s.uid)){s.was=s.uid;s.uid=null;s.left=M.t;continue;}
      if(s.uid===null&&M.t-s.left>=3&&fresh.length&&stH(s.left,M.t)<0.35){const h=fresh.shift();s.uid=h.uid;s.in=M.t;}}S.t=M.t;}
  return S.slots;}

// ---- one street ----
// opts: {M,X,key,place,pool,marks:[...], sel}
function streetSVG(o){const M=o.M,look=streetLook(o.place,o.lookKey!==undefined?o.lookKey:o.key);const idx=new Map();for(const h of o.pool)idx.set(h.uid,h);
  // lay out buildings across the width, leaving room for a park or a new building when the story calls for one
  const marks=o.marks||{},bl=[];let x=8;const park=marks.park,nb=marks.newBuilding;
  const cap=Math.ceil(o.pool.length*1.1)+1;let have=0;
  while(x<SW-60&&have<cap){const i=bl.length;if(park&&i===3){bl.push({park:true,x});x+=96;continue;}const k=look.kinds[Math.floor(stH(i+3,(o.key||'').length+7)*look.kinds.length)],b=BLD[k](x,i+(''+o.key).length);if(x+b.w>SW-(nb?70:6))break;bl.push(Object.assign(b,{x,k}));have+=b.slots.length;x+=b.w+(k==='cape'||k==='farm'||k==='colonial'?16:6);}
  const nSlots=bl.reduce((a,b)=>a+(b.slots?b.slots.length:0),0),slots=streetSlots(M,o.X,o.key,o.pool,nSlots);
  let out='',wins='',props='',si=0,cnt={home:0,late:0,idle:0,empty:0,kids:0,crowd:0};const trucks=[];
  for(const b of bl){if(b.park){props+=stPark(b.x);continue;}out+=b.d;
    for(const win of b.slots){const s=slots[si++]||{uid:null,left:-99},h=s.uid!==null?idx.get(s.uid):null;let cls,lbl;
      if(!h){cls='w-empty';cnt.empty++;lbl='Empty apartment';if(M.t-(s.left||-99)<=2)trucks.push(win[0][0]);}
      else{cnt.home++;const late=(h.arr||0)>=1,idle=h.emp===null&&!h.ret;if(late)cnt.late++;else if(idle)cnt.idle++;if(h.kids&&h.kids.length)cnt.kids++;if(h.guests>0)cnt.crowd++;
        cls=late?'w-late':idle?'w-idle':'w-lit';lbl=resName(h.uid)+(h.guests>0?', sharing with another family':'')+(late?', behind on rent':idle?', nobody working':'')+(M.t-(s.in||-99)<=3?', just moved in':'');}
      const sel=o.sel===s.uid&&h;wins+='<g class="win '+cls+(h&&h.guests>0?' w-crowd':'')+(sel?' w-sel':'')+'"'+(h?' data-street-hh="'+h.uid+'" tabindex="0" role="button" aria-label="'+esc(lbl)+'"':'')+'>'+(h?(()=>{const x0=Math.min(...win.map(r=>r[0]))-2,y0=Math.min(...win.map(r=>r[1]))-2,x1=Math.max(...win.map(r=>r[0]+r[2]))+2,y1=Math.max(...win.map(r=>r[1]+r[3]))+2;return'<rect class="hit" x="'+x0+'" y="'+y0+'" width="'+(x1-x0)+'" height="'+(y1-y0)+'"/>';})():'')+win.map(r=>'<rect x="'+r[0]+'" y="'+r[1]+'" width="'+r[2]+'" height="'+r[3]+'"/>').join('')+
        (h&&h.guests>0?win.map(r=>'<path class="crowd" d="M'+(r[0]+1.5)+' '+(r[1]+r[3]*0.5)+'h'+(r[2]-3)+'"/>').join(''):'')+(h&&cls==='w-late'?'<path class="tag" d="M'+(win[0][0]+win[0][2]/2)+' '+(win[0][1]+win[0][3])+'v3"/><rect class="tag" x="'+(win[0][0]+win[0][2]/2-3)+'" y="'+(win[0][1]+win[0][3]+3)+'" width="6" height="4"/>':'')+(h&&cls==='w-idle'?win.map(r=>'<path class="slash" d="M'+(r[0]+1)+' '+(r[1]+r[3]-1)+'L'+(r[0]+r[2]-1)+' '+(r[1]+1)+'"/>').join(''):'')+(h&&h.kids&&h.kids.length?'<circle class="kid" cx="'+(win[0][0]+win[0][2]-3)+'" cy="'+(win[0][1]+4)+'" r="1.6"/>':'')+
        (!h?'<rect class="sign" x="'+(win[0][0]-2)+'" y="'+(win[0][1]+win[0][3]+1)+'" width="'+(win[0][2]+4)+'" height="6"/>':'')+
        (h&&M.t-(s.in||-99)<=3?'<path class="new" d="M'+(win[0][0]+win[0][2]/2)+' '+(win[0][1]-4)+'l1.5 3h-3z"/>':'')+'</g>';}}
  if(nb)props+=nb==='building'?stTower(SW-64):stCrane(SW-64);
  for(const tx of trucks.slice(0,2))props+=stTruck(tx-6);
  // the street itself
  let street=stP('M0 '+SG+'H'+SW)+stP('M0 '+(SG+6)+'H'+SW,'curb')+stP('M0 '+(SG+20)+'H'+SW,'lane');
  if(marks.busLane)street+='<rect class="buslane" x="0" y="'+(SG+21)+'" width="'+SW+'" height="9"/>'+stBus(40);
  if(marks.crosswalk)street+=[0,1,2,3,4,5].map(i=>'<rect class="zebra" x="'+(250+i*9)+'" y="'+(SG+8)+'" width="5" height="22"/>').join('')+stP('M246 '+SG+'v-34M246 '+(SG-34)+'h8v12h-8','pole')+'<circle class="sig" cx="250" cy="'+(SG-25)+'" r="2"/>';
  if(marks.potholes)street+=[70,190,330,470].map((x,i)=>'<ellipse class="hole" cx="'+(x+i*7)+'" cy="'+(SG+14+(i%2)*8)+'" rx="6" ry="1.8"/>').join('');
  if(marks.lights)street+=[100,300,500].map(x=>stP('M'+x+' '+SG+'v-40h8','pole')+'<circle class="lamp" cx="'+(x+9)+'" cy="'+(SG-38)+'" r="3"/>').join('');
  if(marks.trees){const xs=[];for(let i=1;i<bl.length;i++)if(!bl[i].park&&!bl[i-1].park)xs.push((bl[i-1].x+bl[i-1].w+bl[i].x)/2);if(bl.length){const L=bl[bl.length-1];if(!L.park&&L.w)xs.push(Math.min(SW-8,L.x+L.w+10));}
    const sea=marks.season||'summer';street+=xs.map((x,i)=>stH(i,9)<marks.trees?stP('M'+x+' '+(SG+6)+'v-12','pole')+(sea==='winter'?stP('M'+x+' '+(SG-4)+'l-5-6M'+x+' '+(SG-4)+'l5-7M'+x+' '+(SG-1)+'l-4-3','pole'):'<ellipse class="tree t-'+sea+'" cx="'+x+'" cy="'+(SG-9)+'" rx="6" ry="7"/>'):'').join('');}
  if(marks.season==='fall')street+=Array.from({length:10},(_,i)=>'<circle class="leaf" cx="'+Math.round(stH(i,41)*SW)+'" cy="'+(SG+3+Math.round(stH(i,43)*20))+'" r="1.3"/>').join('');
  if(marks.trash)street+=[120,230,410].map(x=>'<path class="bag" d="M'+x+' '+SG+'c-5 0-6-8 0-9c6 1 5 9 0 9z"/>').join('');
  if(marks.snow)street+=stP(bl.filter(b=>!b.park).map(b=>'M'+(b.x-2)+' '+(SG-(b.k==='cape'||b.k==='farm'?36:b.k==='colonial'?66:b.k==='row'?112:b.k==='mill'?88:b.k==='tower'?130:96)-1)+'h'+(b.w+4)).join(''),'snowcap')+(marks.snow==='deep'?'<path class="bank" d="M0 '+(SG+6)+'c40-8 80 6 120-2s80 6 120-2s80 6 120-2s80 6 120-2s80 6 120-2V'+(SG+6)+'"/>':'')+Array.from({length:26},(_,i)=>'<circle class="flake" cx="'+Math.round(stH(i,31)*SW)+'" cy="'+Math.round(stH(i,37)*120)+'" r="1.2"/>').join('');
  if(marks.flood)street+='<path class="water" d="M0 '+(SG+2)+'c30-4 60 4 90 0s60 4 90 0s60 4 90 0s60 4 90 0s60 4 90 0s60 4 90 0s60 4 90 0V'+(SG+30)+'H0z"/>';
  if(marks.protest)props+=[180,196,212,228].map((x,i)=>stFig(x,i)+'<rect class="placard" x="'+(x-6)+'" y="'+(SG-44)+'" width="14" height="9"/>').join('');
  if(marks.storefront)props+='<rect class="store" x="'+(bl[0]?bl[0].x+2:10)+'" y="'+(SG-16)+'" width="40" height="7"/><text class="store-t" x="'+(bl[0]?bl[0].x+22:30)+'" y="'+(SG-10.6)+'">'+esc(marks.storefront)+'</text>';
  if(marks.busStop)props+=stP('M560 '+SG+'v-30h14','pole')+'<rect class="sign" x="568" y="'+(SG-34)+'" width="12" height="8"/>'+(marks.busStop==='crowd'?[520,532,544].map((x,i)=>stFig(x,i)).join(''):'');
  const sum=cnt.home+' household'+(cnt.home===1?'':'s')+(cnt.crowd?', '+cnt.crowd+' sharing with another family':'')+(cnt.late?', '+cnt.late+' behind on rent':'')+(cnt.idle?', '+cnt.idle+' with nobody working':'')+(cnt.empty?', '+cnt.empty+' empty':'');
  return{svg:'<svg class="street-svg" viewBox="0 -6 '+SW+' '+(SG+38)+'" role="img" aria-label="'+esc('A street of homes: '+sum)+'" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">'+(look.bg||'')+out+wins+street+props+'</svg>',cnt,sum};}
function stFig(x,i){const y=SG;return'<circle cx="'+x+'" cy="'+(y-27)+'" r="3.4"/>'+stP('M'+x+' '+(y-23)+'v12M'+(x-5)+' '+(y-19)+'h10M'+x+' '+(y-11)+'l-4 11M'+x+' '+(y-11)+'l4 11');}
function stTruck(x){return'<g class="truck">'+stP('M'+x+' '+(SG+4)+'v-20h30v20zM'+(x+30)+' '+(SG+4)+'v-13h9l5 6v7z')+'<circle cx="'+(x+8)+'" cy="'+(SG+5)+'" r="3"/><circle cx="'+(x+36)+'" cy="'+(SG+5)+'" r="3"/></g>';}
function stBus(x){return'<g class="bus">'+stP('M'+x+' '+(SG+28)+'v-16h70v16z')+stP('M'+(x+5)+' '+(SG+15)+'h12v5h-12zM'+(x+22)+' '+(SG+15)+'h12v5h-12zM'+(x+39)+' '+(SG+15)+'h12v5h-12z')+'</g>';}
function stPark(x){return stP('M'+x+' '+SG+'h88','pole')+[12,44,76].map(d=>stP('M'+(x+d)+' '+SG+'v-16','pole')+'<circle class="tree" cx="'+(x+d)+'" cy="'+(SG-26)+'" r="11"/>').join('')+stP('M'+(x+24)+' '+(SG-6)+'h18M'+(x+26)+' '+(SG-6)+'v6M'+(x+40)+' '+(SG-6)+'v6M'+(x+24)+' '+(SG-11)+'h18');}
function stTower(x){let d=stP('M'+x+' '+SG+'V36h56V'+SG,'newb');for(let i=0;i<7;i++)d+=stP('M'+(x+6)+' '+(46+i*14)+'h44','newb');return d;}
function stCrane(x){return stP('M'+x+' '+SG+'V'+(SG-40)+'h40V'+SG,'newb')+stP('M'+(x+46)+' '+SG+'V20M'+(x+20)+' 24h60M'+(x+70)+' 24v30','pole')+stP('M'+(x+46)+' 20l-26 4M'+(x+46)+' 20l34 4','pole');}

// ---- what the story has put on this street ----
function seasonOf(M){const mo=(M.t-1)%12;return mo===11||mo<=1?'winter':mo<=4?'spring':mo<=7?'summer':'fall';}
function hallMarks(M,H,d){const mo=(M.t-1)%12,m={season:seasonOf(M)},done=k=>H.board.some(b=>b.agenda&&b.agenda.done&&b.agenda.topic===k&&(b.i===d||!/^District/.test(b.seat)));
  m.crosswalk=done('roads');m.park=done('env');m.lights=done('safety')||H.q.safety>=70;m.trees=done('env')?0.9:(H.env||50)>=56?0.6:(H.env||50)>=48?0.3:0.1;
  if(done('housing'))m.storefront='TENANT HELP';else if(done('jobs'))m.storefront='SUMMER JOBS';else if(done('schools'))m.storefront='AFTER SCHOOL';
  m.potholes=H.q.works<48;m.trash=(H.backlog||0)>=6||(H.c311||[]).filter(c=>c.status==='open').length>=10;
  m.busLane=!!H.lanes&&(H.id!=='chelsea'||d===6||d===4||d<0);
  const sn=H.lastChoice&&H.lastChoice.id==='snow'&&M.t-H.lastChoice.t<=1;m.snow=sn?(H.lastChoice.i===2?'deep':'light'):(mo===0||mo===1)?'light':null;
  const lu=(H.later||[]).find(L=>L.id==='units'&&!L.done);const added=(M.zones[H.z].added||0)-(H.added00===undefined?(H.added00=M.zones[H.z].added||0):H.added00);m.newBuilding=lu?'crane':added>0&&stH(d+1,3)<0.5?'building':null;
  m.protest=(H.seen||[]).includes('fx-cut1')&&M.t-(H.adoptedLast?H.adoptedLast.t:-99)<=3;
  return m;}
function schoolMarks(M,SC,H,d){const mo=(M.t-1)%12,m={season:seasonOf(M)};m.snow=(mo===0||mo===1)?'light':null;m.busStop=SC.onTime<85?'crowd':'stop';m.trees=0.3;
  if(SC.q.support>(SC.q0.support||50)+4)m.storefront='AFTER SCHOOL';m.protest=!!SC.flags.strike;m.potholes=H.q.works<48;return m;}
function govMarks(M,G,c){const mo=(M.t-1)%12,m={season:seasonOf(M)};m.snow=(mo===0||mo===1)&&!/Barnstable|Dukes|Nantucket/.test(c)?'light':null;m.busStop=G.fund<0.95?'crowd':'stop';m.trees=/Berkshire|Franklin|Hampshire|Worcester|Norfolk/.test(c)?0.7:0.3;
  m.potholes=(G.ctrl&&G.ctrl.localaid<0.97);m.newBuilding=G.policy&&G.policy.housing&&stH(c.length,5)<0.6?'crane':null;return m;}

// ---- the panel for City Hall and for the Governor ----
let STREET_SEL=null,STREET_KEY={hall:null,gov:null,school:null,rep:null};
function streetPanel(M,X,role){let keys,key,pool,place,marks,label;
  if(role==='hall'){const H=X;place=H.id==='chelsea'?'chelsea':H.id==='boston'?'boston':'city';const all=M.hh.filter(h=>h.zone===H.z);
    if(H.nd){keys=[];for(let i=0;i<H.nd;i++)keys.push([i,(distWhere(H,{seat:'District '+(i+1)})||'District '+(i+1))]);
      const r0=(H.res||[]).find(r=>r.here&&r.d!==undefined);key=STREET_KEY.hall!==null&&STREET_KEY.hall<H.nd?STREET_KEY.hall:r0?r0.d:0;pool=all.filter(h=>distOf(H,h)===key);}
    else{keys=null;key=-1;pool=all;}
    marks=hallMarks(M,H,key);label=keys?keys.find(k=>k[0]===key)[1]:H.name;}
  else if(role==='school'){const SC=X,H=M.hall;place='chelsea';const all=M.hh.filter(h=>h.zone===H.z);keys=[];for(let i=0;i<H.nd;i++)keys.push([i,(distWhere(H,{seat:'District '+(i+1)})||'District '+(i+1))]);
    const r0=(SC.res||[]).find(r=>r.here&&r.d!==undefined);key=STREET_KEY.school!==null?STREET_KEY.school:r0?r0.d:0;pool=all.filter(h=>distOf(H,h)===key);marks=schoolMarks(M,SC,H,key);label=keys.find(k=>k[0]===key)[1];}
  else if(role==='rep'){const R=X;place='county';keys=R.parts.map(p=>[p.zi,M.zones[p.zi].name+(p.share<0.95?' (part)':'')]);key=STREET_KEY.rep!==null&&R.parts.some(p=>p.zi===STREET_KEY.rep)?STREET_KEY.rep:R.parts[0].zi;
    pool=repHH(M,R).filter(h=>h.zone===key);marks=M.gov2?govMarks(M,M.gov2,MA_GOV[M.zones[key].id]?MA_GOV[M.zones[key].id].county:''):{};label=M.zones[key].name;}
  else{const G=X;place='county';keys=MA_COUNTIES.map(c=>[c,c+' County']);key=STREET_KEY.gov||'Suffolk';pool=M.hh.filter(h=>govCounty(M,h)===key);marks=govMarks(M,G,key);label=key+' County';}
  pool=pool.filter(h=>!h.dbl);// a doubled-up family lives behind its host's windows
  if(!pool.length)return'';
  if(!marks.season)marks.season=seasonOf(M);if(marks.trees===undefined)marks.trees=0.4;
  const S=streetSVG({M,X,key:role==='gov'?key:role==='rep'?'z'+key:key+'',lookKey:role==='rep'?(MA_GOV[M.zones[key].id]||{}).county:undefined,place,pool,marks,sel:STREET_SEL&&STREET_SEL.role===role?STREET_SEL.uid:null});
  const sel=keys?'<label class="street-pick">Street in <select data-street-key="'+role+'">'+keys.map(k=>'<option value="'+esc(k[0])+'"'+(k[0]===key?' selected':'')+'>'+esc(k[1])+'</option>').join('')+'</select></label>':'';
  const why=[];if(marks.crosswalk)why.push('the crosswalk a councillor asked for');if(marks.park)why.push('a pocket park the city paid for');if(marks.storefront)why.push('a '+marks.storefront.toLowerCase()+' storefront');if(marks.potholes)why.push(role==='gov'?'potholes: local aid is short':'potholes: public works is underfunded');if(marks.trash)why.push('trash piling up while 311 falls behind');if(marks.busLane)why.push('the bus lane');if(marks.snow==='deep')why.push('snow left on the side street');if(marks.newBuilding)why.push(marks.newBuilding==='crane'?'a building going up':'a new building');if(marks.protest)why.push('a picket against the cuts');if(marks.busStop==='crowd')why.push(role==='school'?'kids waiting for a late school bus':'a crowd at the bus stop: the MBTA is underfunded');if(marks.storefront==='AFTER SCHOOL'&&role==='school')why.pop();
  return'<figure class="street" data-role="'+role+'"><div class="street-h"><b>'+esc(label)+' <span class="chal-meta">'+esc(marks.season)+'</span></b>'+sel+'</div><div class="street-scroll">'+S.svg+'</div><figcaption><span class="lg"><i class="sw-lit"></i>home</span><span class="lg"><i class="sw-idle"></i>nobody working (slash)</span><span class="lg"><i class="sw-late"></i>behind on rent (tag)</span><span class="lg"><i class="sw-empty"></i>for rent</span><span class="lg"><i class="sw-kid"></i>kids</span><span class="lg"><i class="sw-crowd"></i>two families</span> · '+esc(S.sum)+'.'+(why.length?' On the street: '+esc(why.join('; '))+'.':'')+' Tap a window.</figcaption>'+streetPick(M,X,role)+'</figure>';}
const COUNTY_SHORT={Berkshire:'Berk.',Franklin:'Frank.',Worcester:'Worc.',Middlesex:'Midd.',Essex:'Essex',Hampshire:'Hamp.',Norfolk:'Norf.',Suffolk:'Suff.',Hampden:'Hmpdn.',Bristol:'Brist.',Plymouth:'Plym.',Barnstable:'Barn.',Dukes:'Dukes',Nantucket:'Nant.'};
const MA_COUNTIES=['Suffolk','Middlesex','Essex','Norfolk','Plymouth','Bristol','Barnstable','Dukes','Nantucket','Worcester','Hampden','Hampshire','Franklin','Berkshire'];
function streetPick(M,X,role){if(!STREET_SEL||STREET_SEL.role!==role)return'';const h=M.hh.find(x=>x.uid===STREET_SEL.uid);if(!h)return'';
  const z=M.zones[h.zone],rent=h.renter?(h.sub?'a subsidized apartment':'rent '+usd(M,rentOf(M,h))+' a month'):'owns their home',job=h.emp!==null?(h.firm&&typeof firmLabel==='function'?'works at '+firmLabel(h.firm):'working'):h.ret?'retired':'looking for work';
  const fol=(X.res||[]).find(r=>r.uid===h.uid),st=(h.story||[]).slice(-3).reverse();
  return'<div class="street-hh">'+portraitSVG(h)+'<div><b>'+esc(resName(h.uid))+'</b> <span class="chal-meta">'+esc(role==='hall'&&X.nd?nbOf(X,h):role==='school'?nbOf(M.hall,h):z.name+(role==='gov'?', '+govCounty(M,h)+' County':''))+'</span><br><span class="note">'+esc(hcapN(job))+' · '+esc(rent)+(h.kids&&h.kids.length?' · '+h.kids.length+' kid'+(h.kids.length>1?'s':''):'')+((h.arr||0)>=1?' · '+h.arr+' month'+(h.arr>1?'s':'')+' behind':'')+'</span>'+(()=>{const tg=[];if(h.dbl)tg.push('Lives with another family, splitting their rent');if(h.guests>0)tg.push('Shares the apartment with '+(h.guests>1?h.guests+' other families':'another family'));if(h.cash)tg.push('Paid in cash: no pay stub');if(h.inel)tg.push('Can’t use federal programs like unemployment insurance');if(h.lep)tg.push('Needs an interpreter to deal with the city');return tg.length?'<span class="hh-tags">'+tg.map(x=>'<i>'+esc(x)+'</i>').join('')+'</span>':'';})()+
    (st.length?'<ul>'+st.map(s=>'<li>'+esc(s.txt)+'</li>').join('')+'</ul>':'')+(fol?'<span class="note">One of the five neighbors you follow; their diary is with the others.</span>':'')+'</div><button type="button" class="link" data-street-close aria-label="Close">×</button></div>';}

// ---- what the official numbers miss ----
function hiddenPanel(M,hh,where){if(!M.traits||!hh.length||typeof hiddenNumbers!=='function')return'';const x=hiddenNumbers(M,hh),p=v=>Math.round(v*100)+'%';
  return'<div class="hidden-n"><h4>What the official numbers miss'+(where?' in '+esc(where):'')+'</h4><div class="hn-grid">'+
    [[p(x.shared),'of households share an apartment with another family'],[p(x.cash),'of workers are paid in cash: no pay stub, no unemployment insurance'],[p(x.inel),'of households can’t use federal safety-net programs'],[p(x.lep),'of households need an interpreter to deal with the city']].map(([v,t])=>'<div><b>'+v+'</b><span>'+esc(t)+'</span></div>').join('')+
    '</div><p class="note">From the simulation. Born-abroad shares follow the Census ('+p(x.fb)+' of households here); eligibility, overcrowding and cash work are estimates. The game tracks who can use which programs, never anyone’s immigration status.</p></div>';}
// ---- the mood map: districts (or counties) as tiles, shaded by how residents feel ----
const TILE_POS={chelsea:{1:[1,0],8:[0,1],2:[1,1],3:[2,1],7:[0,2],4:[1,2],5:[2,2],6:[1,3]},boston:{9:[0,0],8:[1,0],1:[2,0],6:[0,1],7:[1,1],2:[2,1],5:[0,2],4:[1,2],3:[2,2]},
  county:{Berkshire:[0,0],Franklin:[1,0],Worcester:[2,0],Middlesex:[3,0],Essex:[4,0],Hampshire:[1,1],Norfolk:[3,1],Suffolk:[4,1],Hampden:[1,2],Bristol:[3,2],Plymouth:[4,2],Barnstable:[5,2],Dukes:[4,3],Nantucket:[5,3]}};
const WORRY={tax:'taxes',schools:'schools',safety:'safety',roads:'streets',housing:'rents',jobs:'jobs',env:'air and parks',econ:'the economy',rent:'rents',transit:'the T',svc:'local services',health:'health coverage'};
function moodColor(v,mid){mid=mid===undefined?0.5:mid;const p=Math.round(Math.min(1,Math.abs(v-mid)*3.2)*70);return v>=mid?'color-mix(in srgb,var(--accent) '+p+'%,var(--paper2))':'color-mix(in srgb,var(--stamp) '+p+'%,var(--paper2))';}
let MOOD_SEL=null;
function moodTiles(units,pos,note,role,mid){const pick=MOOD_SEL&&MOOD_SEL.role===role?units.find(u=>u.k===MOOD_SEL.k):null;const cols=Math.max(...units.map(u=>(pos[u.k]||[0])[0]))+1;
  return'<div class="mood"><div class="mood-grid" style="grid-template-columns:repeat('+cols+',minmax(0,1fr));max-width:'+(cols*230)+'px">'+units.map(u=>{const p=pos[u.k]||[0,0];const dv=u.d===null?'':(u.d>=0.01?' ▲'+Math.round(u.d*100):u.d<=-0.01?' ▼'+Math.round(-u.d*100):'');
    return'<button type="button" class="mt'+(pick===u?' on':'')+'" aria-pressed="'+(pick===u)+'" data-mood-key="'+role+'" data-k="'+esc(u.k)+'" style="grid-column:'+(p[0]+1)+';grid-row:'+(p[1]+1)+';background:'+moodColor(u.v,mid)+'"><b><span class="mt-full">'+esc(u.name)+'</span><span class="mt-short">'+esc(u.short||u.name)+'</span></b><span class="mt-v">'+Math.round(u.v*100)+'%<small>'+dv+'</small></span>'+(u.sub?'<span class="mt-s">'+esc(u.sub)+'</span>':'')+'<span class="mt-s">worried about '+esc(u.worry)+'</span></button>';}).join('')+
    '</div>'+(pick?'<div class="mood-pick"><b>'+esc(pick.name)+'</b>: '+Math.round(pick.v*100)+'% approve'+(pick.d!==null&&Math.abs(pick.d)>=0.01?' ('+(pick.d>0?'up ':'down ')+Math.round(Math.abs(pick.d)*100)+' since six months ago)':'')+(pick.sub?' · '+esc(pick.sub):'')+' · worried about '+esc(pick.worry)+' <button type="button" class="link" data-mood-go="'+role+'" data-k="'+esc(pick.k)+'">See its street</button></div>':'')+'<div class="mood-key"><span>Worse than when you started</span>'+[-0.2,-0.1,0,0.1,0.2].map(d=>'<i style="background:'+moodColor(mid+d,mid)+'"></i>').join('')+'<span>Better</span></div><p class="note">'+esc(note)+'</p></div>';}
function hallMoodUnits(M,H){if(!H.nd)return null;const c=H._moodC;if(c&&c.t===M.t)return c.u;const sum=[],w=[],K=MOOD_K,pk=[];for(let i=0;i<H.nd;i++){sum.push(0);w.push(0);pk.push({});}
  for(const h of M.hh){if(h.zone!==H.z||h.townMood===undefined)continue;const i=distOf(H,h),wt=(h.renter?0.8:1.4)*((h.age||40)>55?1.3:1);sum[i]+=wt*approve(h.townMood);w[i]+=wt;const pp=moodParts(M,H,h);for(const k of K)pk[i][k]=(pk[i][k]||0)+pp[k];}
  H.dAp=H.dAp||{};const mo=(M.t-1)%12;if(!H.dAp.t0||M.t-H.dAp.t0>=6&&mo%6===0){H.dAp.prev=H.dAp.cur;H.dAp.cur=sum.map((s,i)=>w[i]?s/w[i]:0.5);H.dAp.t0=M.t;}
  const u=[];for(let i=0;i<H.nd;i++){const b=H.board.find(x=>x.i===i&&/^District/.test(x.seat)),v=w[i]?sum[i]/w[i]:0.5;u.push({k:String(i+1),i,name:distWhere(H,{seat:'District '+(i+1)})||'District '+(i+1),sub:b?cTitle(H)+' '+b.name:'',v,d:H.dAp.prev?v-H.dAp.prev[i]:null,worry:WORRY[b?K.slice().sort((x,y)=>pk[i][x]*b.w[x]-pk[i][y]*b.w[y])[0]:'tax']});}
  H._moodC={t:M.t,u};return u;}
function govMoodUnits(M,G){const c=G._moodC;if(c&&c.t===M.t)return c.u;const A={};
  for(const h of M.hh){const k=govCounty(M,h);if(!k)continue;const p=govMoodParts(M,G,h);let s=0;for(const q in p)s+=clampv(p[q],-0.5,0.5);const m=lean(h)+0.05+(G.honey>0?0.1:0)+(G.buzz||0)+squash(s),wt=(h.renter?0.8:1.3)*((h.age||40)>55?1.3:1);
    const a=A[k]||(A[k]={w:0,y:0,p:{},n:0});a.w+=wt;a.y+=wt*approve(m);a.n++;for(const q in p)a.p[q]=(a.p[q]||0)+p[q];}
  G.cAp=G.cAp||{};const mo=(M.t-1)%12;if(!G.cAp.t0||M.t-G.cAp.t0>=6&&mo%6===0){G.cAp.prev=G.cAp.cur;G.cAp.cur={};for(const k in A)G.cAp.cur[k]=A[k].y/A[k].w;G.cAp.t0=M.t;}
  const u=MA_COUNTIES.filter(k=>A[k]).map(k=>{const a=A[k],v=a.y/a.w,wq=Object.keys(a.p).sort((x,y)=>a.p[x]-a.p[y])[0];return{k,name:k,short:COUNTY_SHORT[k]||k,sub:'',v,d:G.cAp.prev&&G.cAp.prev[k]!==undefined?v-G.cAp.prev[k]:null,worry:WORRY[wq]||wq};});
  G._moodC={t:M.t,u};return u;}
function schoolMoodUnits(M,SC){const H=M.hall;if(!H||!H.nd)return null;const c=SC._moodC;if(c&&c.t===M.t)return c.u;const dq=k=>(SC.q[k]-SC.q0[k])/30;
  const D=[];for(let i=0;i<H.nd;i++)D.push({n:0,kids:0,noCar:0,rent:0,s:0});let all=0,alln=0;
  for(const h of M.hh){if(h.zone!==H.z||!h.kids||!h.kids.length)continue;const i=distOf(H,h),d=D[i];const s=0.45*dq('teachers')+(h.car?0.08:0.35)*dq('bus')+0.2*dq('build')+(h.renter?0.2:0.05)*dq('ell')+0.15*dq('sped')+0.15*dq('support');
    d.n++;d.s+=s;d.noCar+=h.car?0:1;d.rent+=h.renter?1:0;all+=s;alln++;}
  const mean=alln?all/alln:0;SC.dAp=SC.dAp||{};const mo=(M.t-1)%12;const vals=D.map(d=>clampv(SC.approval+(d.n?d.s/d.n-mean:0)*3,0.03,0.97));if(!SC.dAp.t0||M.t-SC.dAp.t0>=6&&mo%6===0){SC.dAp.prev=SC.dAp.cur;SC.dAp.cur=vals;SC.dAp.t0=M.t;}
  const L={teachers:'class sizes',bus:'late buses',build:'old buildings',ell:'English learner classes',sped:'special education',support:'counselors and aides'};
  const u=D.map((d,i)=>{const b=SC.board[i],wt={teachers:1,bus:d.n?0.2+1.4*d.noCar/d.n:0.3,build:0.4,ell:d.n?0.2+d.rent/d.n*0.6:0.3,sped:0.5,support:0.5};const wk=Object.keys(wt).sort((x,y)=>(dq(x)-0.04)*wt[x]-(dq(y)-0.04)*wt[y])[0];
    return{k:String(i+1),name:distWhere(H,{seat:'District '+(i+1)})||'District '+(i+1),sub:b?'Member '+b.name:'',v:vals[i],d:SC.dAp.prev?vals[i]-SC.dAp.prev[i]:null,worry:L[wk]};});
  SC._moodC={t:M.t,u};return u;}
function schoolMoodPanel(M,SC){const u=schoolMoodUnits(M,SC);if(!u)return'';return'<h3>How families feel, district by district</h3>'+moodTiles(u,TILE_POS.chelsea,'Families with children in the schools: how many approve of the committee ('+Math.round((SC.approval0||0.55)*100)+'% when you became chair), the change since six months ago, and what worries them most. Tiles are arranged roughly by where the neighborhoods sit; not to scale. Tap one to see its street.','school',SC.approval0||0.55);}
function repMoodUnits(M,R){const c=R._moodC;if(c&&c.t===M.t)return c.u;const part=R.party&&typeof polPartisan==='function'?polPartisan(R):0,T={};
  for(const h of repHH(M,R)){let s=(h.emp===null&&!h.ret?-0.3:0)+((M.stateAid||1)-1)*0.6+(R.boost||0)+(R.helpedSet&&R.helpedSet.includes(h.uid)?0.4:0)+(R.alignBuzz||0)+part;const z=M.zones[h.zone];s+=((z.svc||1)-1)*0.2;
    const a=T[h.zone]||(T[h.zone]={n:0,y:0,jobs:0,rent:0,svc:0});a.n++;a.y+=approve(lean(h)+0.12+squash(s+(R.repu||0)));if(h.emp===null&&!h.ret)a.jobs++;if(h.renter&&(h.burden||0)>0.4)a.rent++;a.svc+=(z.svc||1)<0.98?1:0;}
  R.dAp=R.dAp||{};const mo=(M.t-1)%12;const cur={};for(const k in T)cur[k]=T[k].y/T[k].n;if(!R.dAp.t0||M.t-R.dAp.t0>=6&&mo%6===0){R.dAp.prev=R.dAp.cur;R.dAp.cur=cur;R.dAp.t0=M.t;}
  const u=R.parts.filter(p=>T[p.zi]).map(p=>{const a=T[p.zi],z=M.zones[p.zi],w=[['jobs',a.jobs/a.n*3],['rents',a.rent/a.n],['local services',a.svc/a.n*0.8],['state aid',(M.stateAid||1)<0.99?0.3:0]].sort((x,y)=>y[1]-x[1])[0][0];
    return{k:String(p.zi),name:z.name+(p.share<0.95?' (part)':''),sub:a.n+' households',v:cur[p.zi],d:R.dAp.prev&&R.dAp.prev[p.zi]!==undefined?cur[p.zi]-R.dAp.prev[p.zi]:null,worry:w};});
  R._moodC={t:M.t,u};return u;}
function repMoodPanel(M,R){const u=repMoodUnits(M,R);if(!u.length)return'';const pos={};u.forEach((x,i)=>pos[x.k]=[i%4,Math.floor(i/4)]);return'<h3>How each town in your district feels</h3>'+moodTiles(u,pos,'The share of households in each part of your district who approve of you ('+Math.round((R.approval0||0.5)*100)+'% when you were sworn in), the change since six months ago, and what worries them most. Tap a town to see one of its streets.','rep',R.approval0||0.5);}
function hallMoodPanel(M,H){const u=hallMoodUnits(M,H);if(!u)return'';const pos=TILE_POS[H.id]||{};const auto=!TILE_POS[H.id];if(auto)u.forEach((x,i)=>pos[x.k]=[i%4,Math.floor(i/4)]);
  return'<h3>How each district feels</h3>'+moodTiles(u,pos,'The share of households in each district who approve of City Hall ('+Math.round((H.approval0||0.5)*100)+'% citywide when you started), the change since six months ago, and what worries them most. Tiles are arranged roughly by where the neighborhoods sit; they are not drawn to scale'+(H.id==='chelsea'?'. Districts follow the city’s 2021 redistricting map':'')+'. Tap one to see its street.','hall',H.approval0||0.5);}
function govMoodPanel(M,G){const u=govMoodUnits(M,G);return'<h3>How each county feels</h3>'+moodTiles(u,TILE_POS.county,'The share of households in each county who approve of you ('+Math.round((G.approval0||0.5)*100)+'% statewide when you started), the change since six months ago, and what worries them most. Tiles are arranged roughly west to east; they are not drawn to scale. Tap a county to see one of its streets.','gov',G.approval0||0.5);}

// ---- the neighbors: faces and diaries ----
function portraitSVG(h){const u=h.uid,hair=Math.floor(stH(u,11)*6),gl=stH(u,12)<0.3,old=(h.age||40)>=60,beard=hair<3&&stH(u,13)<0.25;
  let d='<circle cx="32" cy="28" r="12"/>'+stP('M14 62c2-14 10-19 18-19s16 5 18 19');
  d+=[stP('M20 26c0-12 24-12 24 0'),stP('M20 28c-2-16 26-16 24 0M20 28c-2 8-1 16-4 22M44 28c2 8 1 16 4 22'),stP('M20 25c1-11 23-11 24 0')+'<circle cx="32" cy="12" r="4"/>',
    stP('M19 27c-3-3 0-8 3-8c0-5 6-6 8-4c3-3 8-1 8 2c4 0 7 4 5 8'),stP('M21 22c3-6 19-6 22 0'),stP('M18 30c-2-18 30-18 28 0v10c-4 4-24 4-28 0z')][hair];
  if(gl)d+='<circle cx="27" cy="29" r="3.2"/><circle cx="37" cy="29" r="3.2"/>'+stP('M30.2 29h3.6');else d+='<circle cx="27.5" cy="29" r=".9" class="fill"/><circle cx="36.5" cy="29" r=".9" class="fill"/>';
  d+=stP(beard?'M24 34c2 8 14 8 16 0':'M28 35c2 1.5 6 1.5 8 0');if(old)d+=stP('M24 23h4M36 23h4','thin');
  if(h.kids&&h.kids.length)d+='<circle cx="54" cy="44" r="5.5"/>'+stP('M46 62c1-7 4-10 8-10s7 3 8 10');
  return'<svg class="portrait" viewBox="0 0 64 64" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">'+d+'</svg>';}
function neighborCards(M,X,res,when,intro){if(!res||!res.length)return'';const idx=new Map();for(const h of M.hh)if(res.some(r=>r.uid===h.uid))idx.set(h.uid,h);
  return'<h3>Five neighbors</h3><p class="note">'+esc(intro)+'</p><div class="nb-list">'+res.map(r=>{const h=idx.get(r.uid)||{uid:r.uid,age:40},dy=r.diary||[];
    return'<div class="nb'+(r.here?'':' gone')+'">'+portraitSVG(h)+'<div class="nb-b"><div><b>'+esc(r.name)+'</b> <span class="chal-meta">'+esc(r.nb)+(r.county&&r.county!==r.nb?', '+esc(r.county)+' County':'')+'</span></div><span class="note nb-d">'+esc(hcapN(r.desc))+(r.met?' · spoke at a hearing':'')+(!r.here?' · moved away':'')+'</span>'+
      (dy.length?'<ol class="diary">'+dy.slice(0,3).map(e=>'<li class="'+e.kind+'"><time>'+esc(when(e.t))+'</time> '+esc(e.txt)+(e.why?'<span class="why">Why: '+esc(e.why)+'</span>':'')+'</li>').join('')+'</ol>'+(dy.length>3?'<details class="diary-more"><summary>Earlier</summary><ol class="diary">'+dy.slice(3).map(e=>'<li class="'+e.kind+'"><time>'+esc(when(e.t))+'</time> '+esc(e.txt)+(e.why?'<span class="why">Why: '+esc(e.why)+'</span>':'')+'</li>').join('')+'</ol></details>':''):'<span class="note nb-d">Nothing in the diary yet.</span>')+'</div></div>';}).join('')+'</div>';}

// ---- an icon for each inbox line, so a long list can be scanned ----
const IB_ICON=[[/school|teacher|student|class size|superintendent|English learner/i,'school','M3 4h8v8H3zM11 4l4 2v8l-4-2M5 7h4M5 9h4'],[/rent|evict|apartment|housing|homes?\b|landlord|tenant|shelter/i,'housing','M2 8l6-5 6 5M4 7v7h8V7M7 14v-4h2v4'],
  [/hired|laid off|\bjobs?\b|employer|wage|union|started work|find work|retired from/i,'jobs','M3 6h10v7H3zM6 6V4h4v2M3 9h10'],[/MBTA|\bbus\b|\btrains?\b|pothole|311|snow|plow|traffic|parking|bridge|road work|storm drain|sidewalk|streetlight|crosswalk|detour|viaduct/i,'streets','M5 15l2-12M11 15L9 3M8 5v2M8 9v2M8 13v1'],
  [/\$|million|billion|budget|levy|reserve|\btax|aid\b|override|grant|bond|free cash/i,'money','M8 2a6 6 0 1 0 .01 0M8 4v8M10 6c-1-1-4-1-4 .8s4 1 4 2.4-3 1.6-4 .4'],[/council|councillor|vote|election|president|committee|Legislature|Senate|Speaker|faction|mayor/i,'politics','M2 14h12M3 12h10M4 6h8l-4-3zM5 6v6M8 6v6M11 6v6']];
function inboxIcon(txt){const m=IB_ICON.find(x=>x[0].test(txt))||[null,'people','M8 7a2.5 2.5 0 1 0 .01 0M3 14c0-3 2.2-5 5-5s5 2 5 5'];return'<svg class="ib ib-'+m[1]+'" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><path d="'+m[2]+'"/></svg>';}
// ---- clicks ----
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-street-hh],[data-street-close],[data-mood-key],[data-mood-go]');if(!t)return;const M=A.M;
  if(t.dataset.moodKey&&window.matchMedia&&window.matchMedia('(max-width:560px)').matches&&!(MOOD_SEL&&MOOD_SEL.role===t.dataset.moodKey&&MOOD_SEL.k===t.dataset.k)){MOOD_SEL={role:t.dataset.moodKey,k:t.dataset.k};if(A.M.gov2&&!A.M.gov2.ai)renderGov();if(A.M.hall)renderHall();if(A.M.rep&&typeof renderRep==='function')renderRep();return;}
  if(t.dataset.moodGo){t.dataset.moodKey=t.dataset.moodGo;}MOOD_SEL=null;
  if(t.dataset.streetClose!==undefined){STREET_SEL=null;}
  else if(t.dataset.streetHh){const fg=t.closest('.street'),role=fg?fg.dataset.role:'hall';const uid=+t.dataset.streetHh;STREET_SEL=STREET_SEL&&STREET_SEL.uid===uid?null:{role,uid};}
  else if(t.dataset.moodKey){const role=t.dataset.moodKey;STREET_KEY[role]=role==='gov'?t.dataset.k:role==='rep'?+t.dataset.k:(+t.dataset.k-1);STREET_SEL=null;if(role==='hall')HTAB='now';else if(role==='gov')GTAB='now';else if(role==='school')STAB='now';else RTAB='now';}
  if(A.M.gov2&&!A.M.gov2.ai)renderGov();if(A.M.hall)renderHall();if(A.M.rep&&typeof renderRep==='function')renderRep();
  if(t.dataset.moodKey){const f=document.querySelector('.street[data-role="'+t.dataset.moodKey+'"]');if(f)f.scrollIntoView({behavior:'smooth',block:'center'});}});
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.closest&&e.target.closest('[data-street-hh]')){e.preventDefault();e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}));}});
document.addEventListener('change',e=>{const t=e.target.closest&&e.target.closest('[data-street-key]');if(!t)return;const role=t.dataset.streetKey;STREET_KEY[role]=role==='gov'?t.value:+t.value;STREET_SEL=null;if(role==='gov')renderGov();else if(role==='rep')renderRep();else renderHall();});
