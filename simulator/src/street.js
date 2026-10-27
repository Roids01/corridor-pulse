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
function streetSVG(o){const M=o.M,look=streetLook(o.place,o.key);const idx=new Map();for(const h of o.pool)idx.set(h.uid,h);
  // lay out buildings across the width, leaving room for a park or a new building when the story calls for one
  const marks=o.marks||{},bl=[];let x=8;const park=marks.park,nb=marks.newBuilding;
  while(x<SW-60){const i=bl.length;if(park&&i===3){bl.push({park:true,x});x+=96;continue;}const k=look.kinds[Math.floor(stH(i+3,(o.key||'').length+7)*look.kinds.length)],b=BLD[k](x,i+(''+o.key).length);if(x+b.w>SW-(nb?70:6))break;bl.push(Object.assign(b,{x,k}));x+=b.w+(k==='cape'||k==='farm'||k==='colonial'?16:6);}
  const nSlots=bl.reduce((a,b)=>a+(b.slots?b.slots.length:0),0),slots=streetSlots(M,o.X,o.key,o.pool,nSlots);
  let out='',wins='',props='',si=0,cnt={home:0,late:0,idle:0,empty:0,kids:0};const trucks=[];
  for(const b of bl){if(b.park){props+=stPark(b.x);continue;}out+=b.d;
    for(const win of b.slots){const s=slots[si++]||{uid:null,left:-99},h=s.uid!==null?idx.get(s.uid):null;let cls,lbl;
      if(!h){cls='w-empty';cnt.empty++;lbl='Empty apartment';if(M.t-(s.left||-99)<=2)trucks.push(win[0][0]);}
      else{cnt.home++;const late=(h.arr||0)>=1,idle=h.emp===null&&!h.ret;if(late)cnt.late++;else if(idle)cnt.idle++;if(h.kids&&h.kids.length)cnt.kids++;
        cls=late?'w-late':idle?'w-idle':'w-lit';lbl=resName(h.uid)+(late?', behind on rent':idle?', nobody working':'')+(M.t-(s.in||-99)<=3?', just moved in':'');}
      const sel=o.sel===s.uid&&h;wins+='<g class="win '+cls+(sel?' w-sel':'')+'"'+(h?' data-street-hh="'+h.uid+'" tabindex="0" role="button" aria-label="'+esc(lbl)+'"':'')+'>'+(h?(()=>{const x0=Math.min(...win.map(r=>r[0]))-2,y0=Math.min(...win.map(r=>r[1]))-2,x1=Math.max(...win.map(r=>r[0]+r[2]))+2,y1=Math.max(...win.map(r=>r[1]+r[3]))+2;return'<rect class="hit" x="'+x0+'" y="'+y0+'" width="'+(x1-x0)+'" height="'+(y1-y0)+'"/>';})():'')+win.map(r=>'<rect x="'+r[0]+'" y="'+r[1]+'" width="'+r[2]+'" height="'+r[3]+'"/>').join('')+
        (h&&h.kids&&h.kids.length?'<circle class="kid" cx="'+(win[0][0]+win[0][2]-3)+'" cy="'+(win[0][1]+4)+'" r="1.6"/>':'')+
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
  if(marks.trees)street+=[30,150,270,390,510].map((x,i)=>stH(i,9)<marks.trees?stP('M'+x+' '+SG+'v-14','pole')+'<circle class="tree" cx="'+x+'" cy="'+(SG-22)+'" r="9"/>':'').join('');
  if(marks.trash)street+=[120,230,410].map(x=>'<path class="bag" d="M'+x+' '+SG+'c-5 0-6-8 0-9c6 1 5 9 0 9z"/>').join('');
  if(marks.snow)street+=stP(bl.filter(b=>!b.park).map(b=>'M'+(b.x-2)+' '+(SG-(b.k==='cape'||b.k==='farm'?36:b.k==='colonial'?66:b.k==='row'?112:b.k==='mill'?88:b.k==='tower'?130:96)-1)+'h'+(b.w+4)).join(''),'snowcap')+(marks.snow==='deep'?'<path class="bank" d="M0 '+(SG+6)+'c40-8 80 6 120-2s80 6 120-2s80 6 120-2s80 6 120-2s80 6 120-2V'+(SG+6)+'"/>':'')+Array.from({length:26},(_,i)=>'<circle class="flake" cx="'+Math.round(stH(i,31)*SW)+'" cy="'+Math.round(stH(i,37)*120)+'" r="1.2"/>').join('');
  if(marks.flood)street+='<path class="water" d="M0 '+(SG+2)+'c30-4 60 4 90 0s60 4 90 0s60 4 90 0s60 4 90 0s60 4 90 0s60 4 90 0s60 4 90 0V'+(SG+30)+'H0z"/>';
  if(marks.protest)props+=[180,196,212,228].map((x,i)=>stFig(x,i)+'<rect class="placard" x="'+(x-6)+'" y="'+(SG-44)+'" width="14" height="9"/>').join('');
  if(marks.storefront)props+='<rect class="store" x="'+(bl[0]?bl[0].x+2:10)+'" y="'+(SG-16)+'" width="40" height="7"/><text class="store-t" x="'+(bl[0]?bl[0].x+22:30)+'" y="'+(SG-10.6)+'">'+esc(marks.storefront)+'</text>';
  if(marks.busStop)props+=stP('M560 '+SG+'v-30h14','pole')+'<rect class="sign" x="568" y="'+(SG-34)+'" width="12" height="8"/>'+(marks.busStop==='crowd'?[520,532,544].map((x,i)=>stFig(x,i)).join(''):'');
  const sum=cnt.home+' household'+(cnt.home===1?'':'s')+(cnt.late?', '+cnt.late+' behind on rent':'')+(cnt.idle?', '+cnt.idle+' with nobody working':'')+(cnt.empty?', '+cnt.empty+' empty':'');
  return{svg:'<svg class="street-svg" viewBox="0 -6 '+SW+' '+(SG+38)+'" role="img" aria-label="'+esc('A street of homes: '+sum)+'" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">'+(look.bg||'')+out+wins+street+props+'</svg>',cnt,sum};}
function stFig(x,i){const y=SG;return'<circle cx="'+x+'" cy="'+(y-27)+'" r="3.4"/>'+stP('M'+x+' '+(y-23)+'v12M'+(x-5)+' '+(y-19)+'h10M'+x+' '+(y-11)+'l-4 11M'+x+' '+(y-11)+'l4 11');}
function stTruck(x){return'<g class="truck">'+stP('M'+x+' '+(SG+4)+'v-20h30v20zM'+(x+30)+' '+(SG+4)+'v-13h9l5 6v7z')+'<circle cx="'+(x+8)+'" cy="'+(SG+5)+'" r="3"/><circle cx="'+(x+36)+'" cy="'+(SG+5)+'" r="3"/></g>';}
function stBus(x){return'<g class="bus">'+stP('M'+x+' '+(SG+28)+'v-16h70v16z')+stP('M'+(x+5)+' '+(SG+15)+'h12v5h-12zM'+(x+22)+' '+(SG+15)+'h12v5h-12zM'+(x+39)+' '+(SG+15)+'h12v5h-12z')+'</g>';}
function stPark(x){return stP('M'+x+' '+SG+'h88','pole')+[12,44,76].map(d=>stP('M'+(x+d)+' '+SG+'v-16','pole')+'<circle class="tree" cx="'+(x+d)+'" cy="'+(SG-26)+'" r="11"/>').join('')+stP('M'+(x+24)+' '+(SG-6)+'h18M'+(x+26)+' '+(SG-6)+'v6M'+(x+40)+' '+(SG-6)+'v6M'+(x+24)+' '+(SG-11)+'h18');}
function stTower(x){let d=stP('M'+x+' '+SG+'V36h56V'+SG,'newb');for(let i=0;i<7;i++)d+=stP('M'+(x+6)+' '+(46+i*14)+'h44','newb');return d;}
function stCrane(x){return stP('M'+x+' '+SG+'V'+(SG-40)+'h40V'+SG,'newb')+stP('M'+(x+46)+' '+SG+'V20M'+(x+20)+' 24h60M'+(x+70)+' 24v30','pole')+stP('M'+(x+46)+' 20l-26 4M'+(x+46)+' 20l34 4','pole');}

// ---- what the story has put on this street ----
function hallMarks(M,H,d){const mo=(M.t-1)%12,m={},done=k=>H.board.some(b=>b.agenda&&b.agenda.done&&b.agenda.topic===k&&(b.i===d||!/^District/.test(b.seat)));
  m.crosswalk=done('roads');m.park=done('env');m.lights=done('safety')||H.q.safety>=70;m.trees=done('env')?0.9:(H.env||50)>=56?0.6:(H.env||50)>=48?0.3:0.1;
  if(done('housing'))m.storefront='TENANT HELP';else if(done('jobs'))m.storefront='SUMMER JOBS';else if(done('schools'))m.storefront='AFTER SCHOOL';
  m.potholes=H.q.works<48;m.trash=(H.backlog||0)>=6||(H.c311||[]).filter(c=>c.status==='open').length>=10;
  m.busLane=!!H.lanes&&(H.id!=='chelsea'||d===6||d===4||d<0);
  const sn=H.lastChoice&&H.lastChoice.id==='snow'&&M.t-H.lastChoice.t<=1;m.snow=sn?(H.lastChoice.i===2?'deep':'light'):(mo===0||mo===1)?'light':null;
  const lu=(H.later||[]).find(L=>L.id==='units'&&!L.done);const added=(M.zones[H.z].added||0)-(H.added00===undefined?(H.added00=M.zones[H.z].added||0):H.added00);m.newBuilding=lu?'crane':added>0&&stH(d+1,3)<0.5?'building':null;
  m.protest=(H.seen||[]).includes('fx-cut1')&&M.t-(H.adoptedLast?H.adoptedLast.t:-99)<=3;
  return m;}
function govMarks(M,G,c){const mo=(M.t-1)%12,m={};m.snow=(mo===0||mo===1)&&!/Barnstable|Dukes|Nantucket/.test(c)?'light':null;m.busStop=G.fund<0.95?'crowd':'stop';m.trees=/Berkshire|Franklin|Hampshire|Worcester|Norfolk/.test(c)?0.7:0.3;
  m.potholes=(G.ctrl&&G.ctrl.localaid<0.97);m.newBuilding=G.policy&&G.policy.housing&&stH(c.length,5)<0.6?'crane':null;return m;}

// ---- the panel for City Hall and for the Governor ----
let STREET_SEL=null,STREET_KEY={hall:null,gov:null};
function streetPanel(M,X,role){let keys,key,pool,place,marks,label;
  if(role==='hall'){const H=X;place=H.id==='chelsea'?'chelsea':H.id==='boston'?'boston':'city';const all=M.hh.filter(h=>h.zone===H.z);
    if(H.nd){keys=[];for(let i=0;i<H.nd;i++)keys.push([i,(distWhere(H,{seat:'District '+(i+1)})||'District '+(i+1))]);
      const r0=(H.res||[]).find(r=>r.here&&r.d!==undefined);key=STREET_KEY.hall!==null&&STREET_KEY.hall<H.nd?STREET_KEY.hall:r0?r0.d:0;pool=all.filter(h=>distOf(H,h)===key);}
    else{keys=null;key=-1;pool=all;}
    marks=hallMarks(M,H,key);label=keys?keys.find(k=>k[0]===key)[1]:H.name;}
  else{const G=X;place='county';keys=MA_COUNTIES.map(c=>[c,c+' County']);key=STREET_KEY.gov||'Suffolk';pool=M.hh.filter(h=>govCounty(M,h)===key);marks=govMarks(M,G,key);label=key+' County';}
  if(!pool.length)return'';
  const S=streetSVG({M,X,key:role==='gov'?key:key+'',place,pool,marks,sel:STREET_SEL&&STREET_SEL.role===role?STREET_SEL.uid:null});
  const sel=keys?'<label class="street-pick">Street in <select data-street-key="'+role+'">'+keys.map(k=>'<option value="'+esc(k[0])+'"'+(k[0]===key?' selected':'')+'>'+esc(k[1])+'</option>').join('')+'</select></label>':'';
  const why=[];if(marks.crosswalk)why.push('the crosswalk a councillor asked for');if(marks.park)why.push('a pocket park the city paid for');if(marks.storefront)why.push('a '+marks.storefront.toLowerCase()+' storefront');if(marks.potholes)why.push(role==='gov'?'potholes: local aid is short':'potholes: public works is underfunded');if(marks.trash)why.push('trash piling up while 311 falls behind');if(marks.busLane)why.push('the bus lane');if(marks.snow==='deep')why.push('snow left on the side street');if(marks.newBuilding)why.push(marks.newBuilding==='crane'?'a building going up':'a new building');if(marks.protest)why.push('a picket against the cuts');if(marks.busStop==='crowd')why.push('a crowd at the bus stop: the MBTA is underfunded');
  return'<figure class="street"><div class="street-h"><b>'+esc(label)+'</b>'+sel+'</div><div class="street-scroll">'+S.svg+'</div><figcaption><span class="lg"><i class="sw-lit"></i>home</span><span class="lg"><i class="sw-idle"></i>nobody working</span><span class="lg"><i class="sw-late"></i>behind on rent</span><span class="lg"><i class="sw-empty"></i>for rent</span><span class="lg"><i class="sw-kid"></i>kids</span> · '+esc(S.sum)+'.'+(why.length?' On the street: '+esc(why.join('; '))+'.':'')+' Tap a window.</figcaption>'+streetPick(M,X,role)+'</figure>';}
const COUNTY_SHORT={Berkshire:'Berk.',Franklin:'Frank.',Worcester:'Worc.',Middlesex:'Midd.',Essex:'Essex',Hampshire:'Hamp.',Norfolk:'Norf.',Suffolk:'Suff.',Hampden:'Hmpdn.',Bristol:'Brist.',Plymouth:'Plym.',Barnstable:'Barn.',Dukes:'Dukes',Nantucket:'Nant.'};
const MA_COUNTIES=['Suffolk','Middlesex','Essex','Norfolk','Plymouth','Bristol','Barnstable','Dukes','Nantucket','Worcester','Hampden','Hampshire','Franklin','Berkshire'];
function streetPick(M,X,role){if(!STREET_SEL||STREET_SEL.role!==role)return'';const h=M.hh.find(x=>x.uid===STREET_SEL.uid);if(!h)return'';
  const z=M.zones[h.zone],rent=h.renter?(h.sub?'a subsidized apartment':'rent '+usd(M,rentOf(M,h))+' a month'):'owns their home',job=h.emp!==null?(h.firm&&typeof firmLabel==='function'?'works at '+firmLabel(h.firm):'working'):h.ret?'retired':'looking for work';
  const fol=(X.res||[]).find(r=>r.uid===h.uid),st=(h.story||[]).slice(-3).reverse();
  return'<div class="street-hh">'+portraitSVG(h)+'<div><b>'+esc(resName(h.uid))+'</b> <span class="chal-meta">'+esc(role==='hall'&&X.nd?nbOf(X,h):z.name+(role==='gov'?', '+govCounty(M,h)+' County':''))+'</span><br><span class="note">'+esc(hcapN(job))+' · '+esc(rent)+(h.kids&&h.kids.length?' · '+h.kids.length+' kid'+(h.kids.length>1?'s':''):'')+((h.arr||0)>=1?' · '+h.arr+' month'+(h.arr>1?'s':'')+' behind':'')+'</span>'+
    (st.length?'<ul>'+st.map(s=>'<li>'+esc(s.txt)+'</li>').join('')+'</ul>':'')+(fol?'<span class="note">One of the five neighbors you follow; their diary is with the others.</span>':'')+'</div><button type="button" class="link" data-street-close aria-label="Close">×</button></div>';}

// ---- the mood map: districts (or counties) as tiles, shaded by how residents feel ----
const TILE_POS={chelsea:{1:[1,0],2:[0,0],4:[2,0],8:[0,1],7:[1,1],6:[2,1],3:[3,1],5:[1,2]},boston:{9:[0,0],8:[1,0],1:[2,0],6:[0,1],7:[1,1],2:[2,1],5:[0,2],4:[1,2],3:[2,2]},
  county:{Berkshire:[0,0],Franklin:[1,0],Worcester:[2,0],Middlesex:[3,0],Essex:[4,0],Hampshire:[1,1],Norfolk:[3,1],Suffolk:[4,1],Hampden:[1,2],Bristol:[3,2],Plymouth:[4,2],Barnstable:[5,2],Dukes:[4,3],Nantucket:[5,3]}};
const WORRY={tax:'taxes',schools:'schools',safety:'safety',roads:'streets',housing:'rents',jobs:'jobs',env:'air and parks',econ:'the economy',rent:'rents',transit:'the T',svc:'local services',health:'health coverage'};
function moodColor(v){const p=Math.round(Math.min(1,Math.abs(v-0.5)*2.6)*70);return v>=0.5?'color-mix(in srgb,var(--accent) '+p+'%,var(--paper2))':'color-mix(in srgb,var(--stamp) '+p+'%,var(--paper2))';}
function moodTiles(units,pos,note,role){const cols=Math.max(...units.map(u=>(pos[u.k]||[0])[0]))+1;
  return'<div class="mood"><div class="mood-grid" style="grid-template-columns:repeat('+cols+',minmax(0,1fr))">'+units.map(u=>{const p=pos[u.k]||[0,0];const dv=u.d===null?'':(u.d>=0.01?' ▲'+Math.round(u.d*100):u.d<=-0.01?' ▼'+Math.round(-u.d*100):'');
    return'<button type="button" class="mt" data-mood-key="'+role+'" data-k="'+esc(u.k)+'" style="grid-column:'+(p[0]+1)+';grid-row:'+(p[1]+1)+';background:'+moodColor(u.v)+'"><b><span class="mt-full">'+esc(u.name)+'</span><span class="mt-short">'+esc(u.short||u.name)+'</span></b><span class="mt-v">'+Math.round(u.v*100)+'%<small>'+dv+'</small></span>'+(u.sub?'<span class="mt-s">'+esc(u.sub)+'</span>':'')+'<span class="mt-s">worried about '+esc(u.worry)+'</span></button>';}).join('')+
    '</div><div class="mood-key"><span>Unhappy</span><i style="background:'+moodColor(0.2)+'"></i><i style="background:'+moodColor(0.35)+'"></i><i style="background:'+moodColor(0.5)+'"></i><i style="background:'+moodColor(0.65)+'"></i><i style="background:'+moodColor(0.8)+'"></i><span>Pleased</span></div><p class="note">'+esc(note)+'</p></div>';}
function hallMoodUnits(M,H){if(!H.nd)return null;const c=H._moodC;if(c&&c.t===M.t)return c.u;const sum=[],w=[],K=MOOD_K;for(let i=0;i<H.nd;i++){sum.push(0);w.push(0);}
  for(const h of M.hh){if(h.zone!==H.z||h.townMood===undefined)continue;const i=distOf(H,h),wt=(h.renter?0.8:1.4)*((h.age||40)>55?1.3:1);sum[i]+=wt*approve(h.townMood);w[i]+=wt;}
  H.dAp=H.dAp||{};const mo=(M.t-1)%12;if(!H.dAp.t0||M.t-H.dAp.t0>=6&&mo%6===0){H.dAp.prev=H.dAp.cur;H.dAp.cur=sum.map((s,i)=>w[i]?s/w[i]:0.5);H.dAp.t0=M.t;}
  const u=[];for(let i=0;i<H.nd;i++){const b=H.board.find(x=>x.i===i&&/^District/.test(x.seat)),v=w[i]?sum[i]/w[i]:0.5;u.push({k:String(i+1),i,name:distWhere(H,{seat:'District '+(i+1)})||'District '+(i+1),sub:b?cTitle(H)+' '+b.name:'',v,d:H.dAp.prev?v-H.dAp.prev[i]:null,worry:WORRY[b?worst(M,H,b):'tax']});}
  H._moodC={t:M.t,u};return u;}
function govMoodUnits(M,G){const c=G._moodC;if(c&&c.t===M.t)return c.u;const A={};
  for(const h of M.hh){const k=govCounty(M,h);if(!k)continue;const p=govMoodParts(M,G,h);let s=0;for(const q in p)s+=clampv(p[q],-0.5,0.5);const m=lean(h)+0.05+(G.honey>0?0.1:0)+(G.buzz||0)+squash(s),wt=(h.renter?0.8:1.3)*((h.age||40)>55?1.3:1);
    const a=A[k]||(A[k]={w:0,y:0,p:{},n:0});a.w+=wt;a.y+=wt*approve(m);a.n++;for(const q in p)a.p[q]=(a.p[q]||0)+p[q];}
  G.cAp=G.cAp||{};const mo=(M.t-1)%12;if(!G.cAp.t0||M.t-G.cAp.t0>=6&&mo%6===0){G.cAp.prev=G.cAp.cur;G.cAp.cur={};for(const k in A)G.cAp.cur[k]=A[k].y/A[k].w;G.cAp.t0=M.t;}
  const u=MA_COUNTIES.filter(k=>A[k]).map(k=>{const a=A[k],v=a.y/a.w,wq=Object.keys(a.p).sort((x,y)=>a.p[x]-a.p[y])[0];return{k,name:k,short:COUNTY_SHORT[k]||k,sub:'',v,d:G.cAp.prev&&G.cAp.prev[k]!==undefined?v-G.cAp.prev[k]:null,worry:WORRY[wq]||wq};});
  G._moodC={t:M.t,u};return u;}
function hallMoodPanel(M,H){const u=hallMoodUnits(M,H);if(!u)return'';const pos=TILE_POS[H.id]||{};const auto=!TILE_POS[H.id];if(auto)u.forEach((x,i)=>pos[x.k]=[i%4,Math.floor(i/4)]);
  return'<h3>How each district feels</h3>'+moodTiles(u,pos,'The share of households in each district who approve of City Hall, the change since six months ago, and what worries them most. Tiles are arranged roughly by where the neighborhoods sit; they are not drawn to scale. Tap one to see its street.','hall');}
function govMoodPanel(M,G){const u=govMoodUnits(M,G);return'<h3>How each county feels</h3>'+moodTiles(u,TILE_POS.county,'The share of households in each county who approve of you, the change since six months ago, and what worries them most. Tiles are arranged roughly west to east; they are not drawn to scale. Tap a county to see one of its streets.','gov');}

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

// ---- clicks ----
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-street-hh],[data-street-close],[data-mood-key]');if(!t)return;const M=A.M;
  if(t.dataset.streetClose!==undefined){STREET_SEL=null;}
  else if(t.dataset.streetHh){const role=t.closest('#gov-card')?'gov':'hall';const uid=+t.dataset.streetHh;STREET_SEL=STREET_SEL&&STREET_SEL.uid===uid?null:{role,uid};}
  else if(t.dataset.moodKey){const role=t.dataset.moodKey;STREET_KEY[role]=role==='gov'?t.dataset.k:(+t.dataset.k-1);STREET_SEL=null;if(role==='hall'){HTAB='now';}else GTAB='now';}
  if(A.M.gov2&&!A.M.gov2.ai)renderGov();if(A.M.hall)renderHall();
  if(t.dataset.moodKey){const f=document.querySelector((t.dataset.moodKey==='gov'?'#gov-card':'#hall-card')+' .street');if(f)f.scrollIntoView({behavior:'smooth',block:'center'});}});
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.closest&&e.target.closest('[data-street-hh]')){e.preventDefault();e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}));}});
document.addEventListener('change',e=>{const t=e.target.closest&&e.target.closest('[data-street-key]');if(!t)return;const role=t.dataset.streetKey;STREET_KEY[role]=role==='gov'?t.value:+t.value;STREET_SEL=null;if(role==='gov')renderGov();else renderHall();});
