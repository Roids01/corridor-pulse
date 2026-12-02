// ===== 311: what residents report, who fixes it, and what happens when nobody does =====
// Calibrated to Boston's public 311 records for 2024: about 282,000 requests, roughly one per household a year; parking
// enforcement 22%, then street cleaning, trash barrels, code enforcement, needle pickup, potholes, missed trash, poor property
// conditions, trees and dead animals; August the busiest month (students moving); 78% closed on time citywide, from 67% to 88%
// by neighborhood (Boston Globe, WBUR, Dorchester Reporter analyses of the city's data). The game shows the requests that
// matter most each month as tickets; each stands for many calls.
const R311_RATE=0.995;// requests per household a year (Boston, 2024: ~282,000 for ~283,000 households)
const R311_ONTIME=0.78;// Boston's citywide on-time rate, 2024
// type: share of Boston's requests (2024), who handles it, the city's deadline in months (game time), how bad it is, what it turns into if ignored
const T311=[
  {k:'parking',share:0.22,dept:'Transportation',sla:1,sev:1,txt:['Cars parked in the bike lane','A car blocking a driveway','Double-parked delivery trucks'],esc:'council'},
  {k:'clean',share:0.08,dept:'Public Works',sla:1,sev:1,txt:['Street cleaning missed','Litter piling up'],esc:'council'},
  {k:'barrels',share:0.07,dept:'Code Enforcement',sla:1,sev:1,txt:['Trash barrels left on the sidewalk','Overflowing trash cans'],esc:'rats'},
  {k:'code',share:0.06,dept:'Code Enforcement',sla:1,sev:1,txt:['Illegal dumping','A mattress and furniture dumped'],esc:'rats'},
  {k:'needles',share:0.04,dept:'Public Health',sla:1,sev:3,txt:['Needles near a playground','Needles by a bus stop'],esc:'needles'},
  {k:'pothole',share:0.04,dept:'Public Works',sla:1,sev:2,txt:['A pothole','Potholes along the block'],esc:'claim',state:0.3},
  {k:'trash',share:0.04,dept:'Public Works',sla:1,sev:1,txt:['Missed trash pickup','Missed recycling pickup'],esc:'rats'},
  {k:'housing',share:0.03,dept:'Inspectional Services',sla:2,sev:3,txt:['No heat in an apartment','A leaking ceiling the landlord won’t fix','Mold in a basement unit'],esc:'housing'},
  {k:'tree',share:0.03,dept:'Parks',sla:2,sev:2,txt:['A dead tree over the sidewalk','A cracked limb over parked cars'],esc:'tree'},
  {k:'animal',share:0.03,dept:'Public Works',sla:1,sev:1,txt:['A dead animal in the street'],esc:'council'},
  {k:'rodents',share:0.02,dept:'Inspectional Services',sla:1,sev:2,txt:['Rats in the alley','Rats around the dumpsters'],esc:'rats'},
  {k:'light',share:0.03,dept:'Public Works',sla:1,sev:2,txt:['A streetlight out','A dark corner: three lights out'],esc:'crash',state:0.2},
  {k:'signal',share:0.02,dept:'Transportation',sla:1,sev:3,txt:['A traffic signal stuck on red','A walk signal that never changes'],esc:'crash',state:0.25},
  {k:'sidewalk',share:0.03,dept:'Public Works',sla:2,sev:2,txt:['A heaved sidewalk','A broken curb ramp'],esc:'claim'},
  {k:'drain',share:0.02,dept:'Public Works',sla:1,sev:2,txt:['A clogged storm drain','A flooded catch basin'],esc:'flood',state:0.2},
  {k:'snow',share:0.03,dept:'Public Works',sla:1,sev:2,txt:['An unplowed side street','Unshoveled sidewalks near the school'],esc:'council'},
  {k:'transit',share:0.02,dept:'MBTA',sla:2,sev:2,txt:['A broken bus shelter','Buses bunching and late','A broken station elevator'],owner:'MBTA',esc:'council'}];
const RULES311={oldest:['Oldest first','The longest wait gets the next crew'],worst:['Worst first','Dangers first: signals, needles, no heat'],fair:['Fairest first','The district waiting longest goes first'],council:['Council politics','Districts of councillors you need, first']};
// the streets (Chelsea's real ones; Boston's; anywhere else, generic)
const ST311={chelsea:{city:['Broadway','Washington Avenue','Shurtleff Street','Spencer Avenue','Hawthorn Street','Cottage Street','Bellingham Square','Chestnut Street','Eastern Avenue','Everett Avenue','Marginal Street','Highland Street','Garfield Avenue','Webster Avenue','Gerrish Avenue','Third Street'],
    MassDOT:['the Route 1 viaduct','the Route 1 ramp at Fifth Street','under the Tobin Bridge'],DCR:['the Revere Beach Parkway (Route 16)'],MBTA:['the SL3 stop at Bellingham Square','the 111 bus stop on Broadway','the Chelsea commuter-rail station']},
  boston:{city:['Blue Hill Avenue','Dorchester Avenue','Washington Street','Centre Street','Massachusetts Avenue','Hyde Park Avenue','Bennington Street','Tremont Street','Columbia Road','Commonwealth Avenue'],
    MassDOT:['an I-93 ramp','under the Southeast Expressway'],DCR:['Morrissey Boulevard','Storrow Drive','the VFW Parkway'],MBTA:['a Route 28 bus stop','Ashmont station','the Silver Line on Washington Street']}};
function streets311(M,H){const z=M.zones[H.z];if(ST311[z.id])return ST311[z.id];const s={city:['Main Street','a side street near the school','the town center','a residential street']};
  const N=netOf(M);if((N.road||[]).some(r=>r[0]===z.id||r[1]===z.id))s.MassDOT=['the state route through town'];if(M.transit&&typeof zoneLines==='function'&&zoneLines(M,H.z))s.MBTA=['a bus stop','the station'];return s;}
const pick311=(H,a)=>a[Math.floor(hallRnd(H)*a.length)];
const on311=w=>/^(under|at|near) /.test(w)?w:'on '+w,at311=w=>/^(under|at|near) /.test(w)?w:'at '+w;
const dname311=(H,d)=>d>=0&&H.nd?'District '+(d+1):'citywide';
const cllr311=(H,d)=>d>=0&&d<(H.nd||0)?H.board[d]:null;
// how much of each kind of request this month: the season, and what the city is going through
function mix311(M,H,t){const mo=(t-1)%12,z=M.zones[H.z],q=H.q||{works:55};let rs=0,rb=0;for(const h of M.hh)if(h.zone===H.z&&h.renter&&!h.sub){rs++;if(h.burden>0.3)rb++;}
  const burden=rs?rb/rs*100:50,ev=(z.evR||0);
  const f={parking:1+(H.parkP||0)*3,clean:mo>=3&&mo<=10?1.1:0.7,barrels:mo===7||mo===8?1.5:1,code:mo===7||mo===8?1.6:1,needles:1,pothole:(mo>=1&&mo<=3?2.2:0.8)*Math.pow(55/Math.max(25,q.works),1.5),trash:(mo===7||mo===8?1.5:1)*Math.pow(55/Math.max(25,q.works),0.7),
    housing:(mo>=10||mo<=2?1.5:0.7)*(1+Math.max(0,burden-45)/40+ev*0.05),tree:mo>=5&&mo<=9?1.4:0.8,animal:1,rodents:mo>=4&&mo<=9?1.9:0.6,light:(mo>=9||mo<=1?1.3:0.9),signal:1,sidewalk:Math.pow(55/Math.max(25,q.works),1.2),drain:(mo>=7&&mo<=10?1.5:1)*(1+(z.flood||0)),snow:mo===11||mo<=2?(H.storm?5:2):0,transit:M.transit?1:0.2};
  return T311.map(T=>T.share*(f[T.k]??1));}
// ---- each month ----
function c311Month(M,H,t){if((H.yearOf||2026)<2005)return;// before 311 lines, complaints went to the aldermen
  const S=H.s311=Object.assign({rule:'oldest',ot:R311_ONTIME,eq:{},esc:0,claims:0,closed:0,late:0,lateNow:0,crewBonus:0,cf:0},H.s311||{});if(S.left===undefined)S.left=crews311(H);c311Decay(H);
  const mo=(t-1)%12;H.storm=(mo===11||mo<=2)&&hallRnd(H)<0.35;// a winter storm this month
  // finished work
  let onTime=0,closed=0;
  for(const c of H.c311){
    if(c.status==='crew'&&t>=c.due)close311(M,H,c,t);
    if(c.status==='forwarded'&&t>=c.due){const ag=(S.ag=S.ag||{})[c.owner]=S.ag[c.owner]||{n:0,days:0,st:0};if(c.ok){close311(M,H,c,t);ag.n++;ag.days+=c.days||((t-c.t)*30);}else{ag.st++;c.status='stalled';hallNote(H,t,c.owner+' hasn’t fixed '+c.txt.toLowerCase()+' '+on311(c.where)+'. Residents are calling City Hall again.','warn','c311:'+c.id);}}}
  // what's overdue now, and what it turns into
  const over=H.c311.filter(c=>(c.status==='open'||c.status==='stalled')&&t-c.t>c.sla+1);// a month to get to it, then the deadline
  for(const c of over){c.late=true;const b=cllr311(H,c.d);if(b&&c.owner==='city')b.trust=clampv(b.trust-0.0025*c.sev,0,1);if(t-c.t===c.sla+2)S.lateNew=(S.lateNew||0)+1;}
  // the worst one or two neglected problems a month turn into something worse (not every one: a few stories a year, more when it piles up)
  const cand=over.filter(c=>!c.esc).sort((a,b)=>(b.sev-a.sev)||(a.t-b.t)),kEsc=Math.min(2,1+Math.floor(over.length/12));
  for(const c of cand.slice(0,kEsc))if(hallRnd(H)<0.3+0.05*c.sev)escalate311(M,H,c,t);
  // after half a year, people stop calling: the request drops off the list, the resentment stays
  const gave=H.c311.filter(c=>(c.status==='open'||c.status==='stalled')&&t-c.t>c.sla+7);
  if(gave.length){const byD={};for(const c of gave){c.status='fixed';c.fixedAt=t;c.gaveUp=1;(S.dHit=S.dHit||{})[c.d]=(S.dHit[c.d]||0)+0.4;byD[c.d]=(byD[c.d]||0)+1;const b=cllr311(H,c.d);if(b)b.trust=clampv(b.trust-0.01,0,1);}
    const top=Object.entries(byD).sort((a,b)=>b[1]-a[1])[0];hallNote(H,t,gave.length+' 311 request'+(gave.length>1?'s':'')+' went unanswered for over half a year; residents stopped calling'+(top&&top[0]>=0&&H.nd?', most in District '+(+top[0]+1):'')+'. They haven’t forgotten.','warn');}
  // new requests: the real-scale volume, and the ones that reach your desk
  const w=mix311(M,H,t),tw=w.reduce((a,b)=>a+b,0),sh0=T311.reduce((a,T)=>a+T.share,0);
  // the real-scale count follows the season's mix (spring potholes, summer rodents, winter snow and heat), normal month-to-month swings, and repeat calls when things sit
  // each kind of request rises and falls on its own: its season, its own month-to-month swing, and repeat calls when things sit
  const base=(H.realHH||1)*R311_RATE/12*(1+Math.min(0.2,over.length*0.02)),cnt=T311.map((T,i)=>base*w[i]/sh0*(0.88+hu(t*31+i*7,(H.cid||1)+i)*0.24));
  const raw=cnt.reduce((a,b)=>a+b,0),cap=base*1.3,k311=raw>cap?cap/raw:1;// a snowstorm month can't swamp the whole system
  const real=Math.round(raw*k311);
  S.prevBy=S.by||null;S.by=T311.map((T,i)=>[T.k,Math.round(cnt[i]*k311)]).sort((a,b)=>b[1]-a[1]);
  const n=Math.max(2,Math.min(9,Math.round(4.3*tw/0.99+(hallRnd(H)-0.5)*2)));
  const st=streets311(M,H),hh=M.hh.filter(h=>h.zone===H.z);
  for(let i=0;i<n;i++){let x=hallRnd(H)*tw,k=0;for(;k<T311.length-1;k++){x-=w[k];if(x<0)break;}const T=T311[k];
    let owner=T.owner||'city';if(!T.owner&&T.state&&hallRnd(H)<T.state){const o=Object.keys(st).filter(s=>s!=='city'&&s!=='MBTA');if(o.length)owner=pick311(H,o);}
    if(owner==='MBTA'&&!st.MBTA)owner='city';
    const where=pick311(H,st[owner]||st.city),hz=hh.length?hh[Math.floor(hallRnd(H)*hh.length)]:null,d=hz&&H.nd?distOf(H,hz):-1;
    const r=(H.res||[]).find(r=>r.here&&hz&&r.uid===hz.uid)||((H.res||[]).length&&hallRnd(H)<0.12?pick311(H,H.res.filter(r=>r.here)):null);
    H.c311.unshift({id:H.cid++,t,k:T.k,txt:pick311(H,T.txt),where,owner,d:r&&H.nd?distOfUid(M,H,r.uid,d):d,res:r?r.uid:null,sla:T.sla,sev:T.sev,status:'open'});}
  // crews: how many jobs public works can take on this month (the budget and the department's condition), and the standing rule for the rest
  for(const c of H.c311)if(c.status==='open'&&c.owner!=='city'&&t>c.t){c.status='forwarded';c.due=t+2+Math.floor(hallRnd(H)*5);c.ok=hallRnd(H)<(c.owner==='MBTA'?0.55:0.65);}
  const rank=order311(H,S.rule,t);for(const c of rank){if(S.left<=0)break;if(c.owner!=='city'||c.status!=='open')continue;c.status='crew';c.due=t+1;S.left--;}
  S.crews=crews311(H);S.left=S.crews;// next month's crews start fresh
  // the record: on time, by district
  const lateNow=H.c311.filter(c=>(c.status==='open'||c.status==='stalled')&&t-c.t>c.sla+1).length;S.lateNow=lateNow;H.backlog=lateNow;
  const m=S.mClosed||0,on=S.mOn||0,den=m+(S.lateNew||0);if(den>0)S.ot=clampv(0.7*S.ot+0.3*on/den,0.2,0.98);S.mClosed=0;S.mOn=0;S.lateNew=0;
  S.real=real;S.realOnTime=Math.round(real*S.ot);
  (S.hist=S.hist||[]).push({t,real,ot:S.ot,late:lateNow});
  {const nbw=c=>c.d>=0&&H.nd&&typeof distWhere==='function'?distWhere(H,{seat:'District '+(c.d+1)}):'';const nm=c=>{const r=c.res&&(H.res||[]).find(x=>x.uid===c.res);return r?resLabel(r):FIRST[(c.id*13+7)%FIRST.length]+(nbw(c)?' from '+nbw(c):'');};
   const fixed=H.c311.filter(c=>c.status==='fixed'&&c.fixedAt===t),late=H.c311.filter(c=>(c.status==='open'||c.status==='stalled')&&c.late),lc=c=>(c.txt.charAt(0).toLowerCase()+c.txt.slice(1)).replace(/^(a|an|the) /,''),pick=a=>a[Math.floor(hu(t*31+(H.cid||1),t*7+3)*a.length)];let v=null;
   const r=hu(t*31+(H.cid||1),t*7+3);if(fixed.length&&(r<0.55||!late.length)){const c=pick(fixed);const G=['“I called about the '+lc(c)+' '+on311(c.where)+' on a Tuesday. By Friday it was done. First time that’s happened.”','“Somebody actually came. The '+lc(c)+' is fixed. I told my neighbors.”','“I put in the request on the app and forgot about it. Then a crew showed up. Credit where it’s due.”','“My mother has been complaining about the '+lc(c)+' for years. It’s finally taken care of.”'],
     B=['“They fixed the '+lc(c)+', eventually. Two months of calling.”','“It got done. Nobody ever called me back to say so; I just noticed one morning.”'];
     const fresh=a=>{const last=(S.voices||[]).map(x=>x.tpl);const o=a.map((x,i)=>i).filter(i=>!last.includes(a===G?'g'+i:'b'+i));const i=o.length?o[Math.floor(hu(t*31+(H.cid||1),t*7+3)*o.length)]:0;return[a[i],(a===G?'g':'b')+i];};
     if(c.gaveUp)v={who:nm(c),txt:'“I stopped calling about the '+lc(c)+' '+on311(c.where)+'. What’s the point?”',k:'bad'};else{const [tx,tp]=fresh(c.onT?G:B);v={who:nm(c),txt:tx,tpl:tp,k:c.onT?'good':'info'};}}
   else if(late.length){const c=pick(late);v={who:nm(c),txt:pick(['“Still waiting on the '+lc(c)+' '+on311(c.where)+'. I’ve called four times.”','“Every time I call about the '+lc(c)+' they give me a new ticket number.”','“My councillor says she’s on it. The '+lc(c)+' says otherwise.”','“I’m starting to think 311 is a recording.”']),k:'bad'};}
   if(v){v.t=t;(S.voices=S.voices||[]).unshift(v);if(S.voices.length>3)S.voices.length=3;}}if(S.hist.length>24)S.hist.shift();
  // a district that waits twice as long as the best one: the gap
  S.gap=gap311(H);
  H.c311=H.c311.filter(c=>c.status!=='fixed'||t-c.fixedAt<2);if(H.c311.length>40)H.c311.length=40;}
function distOfUid(M,H,uid,d){const h=M.hh.find(x=>x.uid===uid);return h&&H.nd?distOf(H,h):d;}
function crews311(H){const S=H.s311||{};const pace=3.7*Math.pow(clampv((H.q.works||55)/55,0.3,1.6),1.4)+(S.crewBonus||0);const n=Math.floor(pace+(S.cf||0));if(H.s311)S.cf=(S.cf||0)+pace-n;return Math.max(1,n);}
function order311(H,rule,t){const open=H.c311.filter(c=>c.status==='open'&&c.owner==='city'&&c.t<t);const S=H.s311||{eq:{}};
  const wait=d=>{const e=S.eq[d];return e&&e.n?e.days/e.n:15;};
  const need=d=>{const b=cllr311(H,d);return b?1-Math.abs((b.trust||0.5)-0.5)*2:0;};// councillors on the fence count most
  const key={oldest:c=>c.t,worst:c=>-c.sev*100+c.t,fair:c=>-wait(c.d)*10+c.t,council:c=>-need(c.d)*100+c.t}[rule]||(c=>c.t);
  return open.sort((a,b)=>key(a)-key(b));}
function close311(M,H,c,t){const S=H.s311;c.status='fixed';c.fixedAt=t;const days=Math.max(1,Math.round((t-c.t-1)*30.4+6+hallRnd(H)*10));/* within the month it was dispatched, or a month for each one it waited */c.days=days;
  const ok=t-c.t<=c.sla+1;c.onT=ok;S.mClosed=(S.mClosed||0)+1;if(ok)S.mOn=(S.mOn||0)+1;S.closed++;if(!ok)S.late++;
  if(c.d>=0){const e=S.eq[c.d]=S.eq[c.d]||{n:0,days:0,on:0};e.n=e.n*0.94+1;e.days=e.days*0.94+days;e.on=e.on*0.94+(ok?1:0);}
  const b=cllr311(H,c.d);if(b&&c.owner==='city')b.trust=clampv(b.trust+(ok?0.005:0.0015)*c.sev,0,1);
  if(c.res){const r=(H.res||[]).find(x=>x.uid===c.res);if(r&&r.here){hallNote(H,t,resLabel(r)+' got '+c.txt.toLowerCase()+' '+on311(c.where)+' fixed'+(ok?', fast. They told their neighbors.':', eventually.'),ok?'good':'info');if(typeof diaryAdd==='function'&&!(r.diary||[]).some(d=>d.k311&&t-d.t<18)){diaryAdd(r,t,'A 311 call they made got fixed: '+c.txt.toLowerCase()+'.',ok?'Crews came within the week.':'It took a while; crews were stretched.',ok?'good':'info');r.diary[0].k311=1;}}}}
function gap311(H){const S=H.s311;if(!S||!H.nd)return null;const rows=Object.entries(S.eq).filter(([,e])=>e.n>=3).map(([d,e])=>[+d,e.days/e.n]);if(rows.length<3)return null;
  rows.sort((a,b)=>a[1]-b[1]);const lo=rows[0],hi=rows[rows.length-1];return{ratio:hi[1]/Math.max(1,lo[1]),diff:hi[1]-lo[1],slow:hi[0],fast:lo[0],slowDays:hi[1],fastDays:lo[1]};}
// left too long, a request becomes something worse
function escalate311(M,H,c,t){const S=H.s311;c.esc=1;S.esc++;const T=T311.find(x=>x.k===c.k)||{esc:'council'},b=cllr311(H,c.d),dn=dname311(H,c.d),where=c.where;
  if(c.owner!=='city'){// the state's problem; the city takes the blame anyway
    hallNote(H,t,c.owner+' still hasn’t dealt with '+c.txt.toLowerCase()+' '+on311(where)+'. A neighbor’s video of it went around, and the comments blame City Hall as much as the state.','warn','c311:'+c.id);fxBuzz(H,-0.005);(S.dHit=S.dHit||{})[c.d]=((S.dHit||{})[c.d]||0)+0.5;return;}
  const claim=v=>{const amt=S$(H,v);H.reserves-=amt;S.claims+=amt;return fmtM(amt);};
  const hit=(d,v)=>{(S.dHit=S.dHit||{})[d]=(S.dHit[d]||0)+v;};
  switch(T.esc){
    case'claim':hallNote(H,t,'A driver filed a damage claim over '+c.txt.toLowerCase()+' '+on311(where)+' that sat for months: the city paid '+claim(0.006+hallRnd(H)*0.01)+'.','warn');hit(c.d,0.5);break;
    case'flood':if(H.storm||mo311(t)>=7&&mo311(t)<=10){hallNote(H,t,'Heavy rain and '+c.txt.toLowerCase()+' '+on311(where)+': basements flooded on the block. Claims cost '+claim(0.02+hallRnd(H)*0.02)+'.','bad');fxBuzz(H,-0.012);hit(c.d,1.5);if(typeof paper==='function')paper(H,t,'Basements flood '+on311(where),'Residents had reported the drain months ago');}else{c.esc=0;S.esc--;}break;
    case'crash':hallNote(H,t,'A crash '+at311(where)+', where '+c.txt.toLowerCase()+' had been reported and left. No one was badly hurt.','bad');H.q.safety=Math.max(0,H.q.safety-0.5);fxBuzz(H,-0.012);hit(c.d,1);if(typeof paper==='function')paper(H,t,'Crash at a corner residents had flagged','311 records show the problem was reported');break;
    case'rats':hallNote(H,t,'Rats are spreading '+on311(where)+'. The Board of Health cited the block, and photos are all over the neighborhood’s social media.','warn');H.env=Math.max(0,(H.env||50)-0.5);fxBuzz(H,-0.006);hit(c.d,0.8);break;
    case'needles':hallNote(H,t,'Parents posted photos of needles near the playground '+on311(where)+', reported weeks ago. The story ran.','bad');fxBuzz(H,-0.015);hit(c.d,1);if(typeof paper==='function')paper(H,t,'Needles by a playground, weeks after the first call','');break;
    case'housing':hallNote(H,t,'A family '+on311(where)+' went weeks without heat or repairs after calling 311. Tenant organizers brought them to City Hall.','bad');fxBuzz(H,-0.015);if(typeof facBump==='function'){facBump(H,'dsa',-4);facBump(H,'dem',-2);}hit(c.d,1);break;
    case'tree':hallNote(H,t,'In a windstorm, the limb residents reported on '+where+' came down on a parked car. The city paid '+claim(0.004+hallRnd(H)*0.006)+'.','warn');hit(c.d,0.5);break;
    default:if(b){b.trust=clampv(b.trust-0.03,0,1);hallNote(H,t,'Councillor '+b.name+' ('+dn+') stood up at the meeting with a stack of unanswered 311 requests from the district, '+c.txt.toLowerCase()+' '+on311(where)+' among them.','warn');}hit(c.d,0.5);}}
const mo311=t=>(t-1)%12;
// ---- what you do ----
function c311Act(M,H,id,act){const c=H.c311.find(x=>x.id===id);if(!c)return'';const S=H.s311=H.s311||{rule:'oldest',eq:{}};
  if(act==='fix'){if(c.status!=='open')return'';if(c.owner!=='city')return'That’s '+c.owner+'’s, not the city’s. City crews can’t work on it; forward it instead.';
    const left=(S.left===undefined?(S.left=crews311(H)):S.left);if(left<=0)return'No crews left this month. The standing rule will take it up next month, or fund more public works.';
    S.left=left-1;c.status='crew';c.due=M.t+1;c.mine=1;c.sentT=M.t;return'Sent a crew: '+c.txt.toLowerCase()+' '+on311(c.where)+'.';}
  if(act==='fwd'){if(c.status!=='open')return'';if(c.owner==='city')return'That one is the city’s own street. Nobody else will fix it.';c.status='forwarded';c.due=M.t+2+Math.floor(hallRnd(H)*5);c.ok=hallRnd(H)<(c.owner==='MBTA'?0.55:0.65);return'Forwarded to '+c.owner+'.';}
  if(act==='press'){if(c.status!=='stalled'&&c.status!=='forwarded')return'';const cost=4;if((H.pc||0)<cost)return'Not enough political capital to lean on the state ('+cost+' needed).';
    H.pc-=cost;c.status='forwarded';c.pressed=1;c.ok=hallRnd(H)<0.85;c.due=M.t+1+Math.floor(hallRnd(H)*2);return'Your state representative called '+c.owner+' about '+c.where+'. Expect action soon.';}
  if(act==='undo'){if(c.status!=='crew'||!c.mine||c.sentT!==M.t)return'';c.status='open';c.mine=0;delete c.due;S.left=(S.left||0)+1;return'Called the crew back: '+c.txt.toLowerCase()+' '+on311(c.where)+' is open again.';}
  return'';}
function c311Rule(H,rule){if(!RULES311[rule])return;const S=H.s311=H.s311||{eq:{}};S.rule=rule;}
// how residents feel it: the citywide backlog, and much more in the district where things sit
function c311Feel(H,h){const S=H.s311;if(!S)return Math.min(0.15,(H.backlog||0)*0.012);const d=H.nd?distOf(H,h):-1;
  const local=S.dHit&&d>=0?(S.dHit[d]||0):0,lateD=d>=0?H.c311.filter(c=>c.d===d&&c.late&&c.status!=='fixed').length:0;
  return Math.min(0.3,(H.backlog||0)*0.008+lateD*0.03+local*0.03);}
function c311Decay(H){const S=H.s311;if(S&&S.dHit)for(const d in S.dHit)S.dHit[d]*=0.85;}
if(typeof module!=='undefined'&&module.exports)Object.assign(module.exports,{T311,RULES311,c311Month,c311Act,c311Rule,crews311,gap311,c311Feel});
