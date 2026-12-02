// ===== Your office, month by month: charts of what the game is actually tracking for your role =====
// The economy charts describe the whole region; these follow your city (or state, district, schools) and mark
// the moments that move them: budgets passed and elections.
function rcRole(M){if(M.school)return{k:'school',X:M.school};if(M.gov2&&!M.gov2.ai)return{k:'gov',X:M.gov2};if(M.rep)return{k:'rep',X:M.rep};if(M.hall&&!M.hall.ai)return{k:'city',X:M.hall};return null;}
function rcZone(M,zs,uR){let n=0,lf=0,un=0,rent=0;const set=new Set(zs);for(const h of M.hh){if(!set.has(h.zone))continue;n++;if(!h.ret){lf++;if(h.emp===null)un++;}}
  for(const zi of zs)rent+=(M.zones[zi]?M.zones[zi].rentU:0)/zs.length;return{n,un:lf?(un+(uR||0)/100*20)/(lf+20)*100:0,rent:rent*(M.money||1)};}
const rcRegion=M=>({un:M.hist.unemp.length?M.hist.unemp[M.hist.unemp.length-1]:0,rent:M.hist.rent.length?M.hist.rent[M.hist.rent.length-1]*(M.money||1):0});
// called by the model every month, after the offices have had their turn
function roleTrack(M,t){const r=rcRole(M);if(!r)return;const X=r.X;if(X.over&&X.mh&&X.mh.length&&X.mh[X.mh.length-1].t>=X.over.t)return;const mh=X.mh=X.mh||[];if(mh.length&&mh[mh.length-1].t===t)return;
  const e={t},rg=rcRegion(M),ev=[];
  if(r.k==='city'){const H=X,z=rcZone(M,[H.z],rg.un);Object.assign(e,{ap:H.approval*100,res:H.reserves,levy:H.rev.levy,lim:H.limit,q:DEPTS.reduce((s,d)=>s+H.q[d.k],0)/DEPTS.length,rent:z.rent,rentR:rg.rent,un:z.un,unR:rg.un,n:z.n*(H.scale||1)});if(H.s311){const S3=H.s311;e.ot=(S3.ot||0.78)*100;e.late=S3.lateNow||0;e.cr=S3.crews||0;e.nt=(H.c311||[]).filter(c=>c.t===t).length;e.rule=S3.rule;const ld={};for(const c of H.c311||[])if(c.status!=='fixed'&&t-c.t>c.sla+1&&c.d>=0)ld[c.d]=(ld[c.d]||0)+1;e.ld=ld;}const Zc=M.zones[H.z];e.cin=Zc.movedIn||0;e.cout=Zc.movedOut||0;if(Zc.awayNow)e.aw=Object.assign({},Zc.awayNow);
    if(H.adoptedLast&&H.adoptedLast.t===t)ev.push('Budget passed');if((H.inbox||[]).some(n=>n.t===t&&/election/i.test(n.txt)))ev.push('Election');}
  else if(r.k==='school'){const S=X;Object.assign(e,{ap:S.approval*100,ach:S.ach,absent:S.absent,onTime:S.onTime,turn:S.turnover});
    if((S.inbox||[]).some(n=>n.t===t&&/^The committee adopted a /.test(n.txt)))ev.push('Budget passed');if((S.inbox||[]).some(n=>n.t===t&&/^Re-elected|^You lost/.test(n.txt)))ev.push('Election');}
  else if(r.k==='gov'){const G=X;Object.assign(e,{ap:G.approval*100,rainy:G.rainy,un:rg.un,rent:rg.rent,unin:G.uninsured});
    if((G.inbox||[]).some(n=>n.t===t&&/^Re-elected|^You lost/.test(n.txt)))ev.push('Election');}
  else if(r.k==='rep'){const R=X,z=rcZone(M,(R.parts||[]).map(p=>p.zi),rg.un);Object.assign(e,{ap:R.approval*100,trust:(R.trust||0)*100,un:z.un,unR:rg.un,rent:z.rent,rentR:rg.rent});
    if((R.inbox||[]).some(n=>n.t===t&&/^Re-elected|^You lost|^You won|primary/.test(n.txt)))ev.push('Election');}
  if(r.k==='city'&&X.mp){e.mp={};for(const k in X.mp)e.mp[k]=+X.mp[k].toFixed(4);e.hb=X.honey>0?1:0;e.buzz=+(X.buzz||0).toFixed(3);}
  const notes=(X.inbox||[]).filter(n=>n.t===t).slice(0,5).map(n=>[n.kind||'info',String(n.txt).slice(0,180)]);if(notes.length)e.notes=notes;
  if(ev.length)e.ev=ev;mh.push(e);if(mh.length>240)mh.shift();}

const rcPct=v=>Math.round(v)+'%',rcPct1=v=>v.toFixed(1)+'%',rcMoney=v=>typeof fmtM==='function'?fmtM(v):'$'+v.toFixed(1)+'M',rcRent=v=>'$'+Math.round(v).toLocaleString('en-US'),rcNum=v=>Math.round(v).toLocaleString('en-US');
const RC_SPECS={
  city:[{jump:4,span:20,k:'ap',t:'Residents who approve',fmt:rcPct,good:1,ref:50,refL:'half'},
    {jump:0.08,pct:1,span:0.2,k:'res',t:'Reserves',fmt:rcMoney,good:1},
    {jump:0.03,pct:1,k:'levy',t:'Property tax levy',fmt:rcMoney,cmp:'lim',cmpL:'the Prop 2½ limit'},
    {jump:2,span:10,k:'q',t:'City services (average of five)',fmt:v=>Math.round(v)+' / 100',good:1},
    {jump:0.04,pct:1,k:'rent',t:'Typical rent in your city',fmt:rcRent,good:-1,cmp:'rentR',cmpL:'the region'},
    {jump:0.8,span:4,k:'un',t:'Unemployment in your city',fmt:rcPct1,good:-1,cmp:'unR',cmpL:'the region'},
    {jump:0.02,pct:1,k:'n',t:'Households in your city',fmt:rcNum},
    {jump:8,span:20,k:'ot',t:'311 requests closed on time',fmt:rcPct,good:1,ref:78,refL:'Boston, 2024'}],
  school:[{jump:4,k:'ap',t:'Families who approve',fmt:rcPct,good:1,ref:50,refL:'half'},{jump:1.5,k:'ach',t:'Students meeting expectations',fmt:rcPct,good:1},{jump:1.5,k:'absent',t:'Chronically absent',fmt:rcPct,good:-1},{jump:3,k:'onTime',t:'Buses on time',fmt:rcPct,good:1},{jump:1.5,k:'turn',t:'Teacher turnover',fmt:rcPct,good:-1}],
  gov:[{jump:4,k:'ap',t:'Voters who approve',fmt:rcPct,good:1,ref:50,refL:'half'},{jump:0.1,pct:1,k:'rainy',t:'Rainy-day fund',fmt:v=>typeof fmtB==='function'?fmtB(v):rcMoney(v),good:1},{jump:0.6,span:4,k:'un',t:'Unemployment, statewide',fmt:rcPct1,good:-1},{jump:0.03,pct:1,k:'rent',t:'Typical rent',fmt:rcRent,good:-1},{jump:0.4,span:4,k:'unin',t:'Uninsured',fmt:rcPct1,good:-1}],
  rep:[{jump:4,k:'ap',t:'Approval in your district',fmt:rcPct,good:1,ref:50,refL:'half'},{jump:6,k:'trust',t:'Leadership’s trust in you',fmt:rcPct,good:1},{jump:0.8,span:4,k:'un',t:'Unemployment in your district',fmt:rcPct1,good:-1,cmp:'unR',cmpL:'the state'},{jump:0.04,pct:1,k:'rent',t:'Typical rent in your district',fmt:rcRent,good:-1,cmp:'rentR',cmpL:'the state'}]};
const RC_TITLE={city:'Your city, month by month',school:'Your schools, month by month',gov:'Your state, month by month',rep:'Your district, month by month'};
let RC_HOVER=null,RC_SEL=null;// what the pointer is over; what was last tapped (the explanation follows either)
const RC_MOOD={tax:'Tax bills',schools:'Schools',safety:'Police and fire',roads:'Streets, parking, traffic and 311',housing:'Rent and housing',jobs:'Jobs',env:'Air, parks and flooding'};
function rcDate(M,r,t){const X=r.X;try{if(r.k==='gov'&&typeof govDate==='function')return govDate(X,t);if(r.k==='rep'&&typeof repDate==='function')return repDate(X,t);const H=M.hall;if(H&&typeof hwhen==='function')return hwhen(H,t);}catch(e){}return typeof whenLong==='function'?whenLong(t):'Month '+t;}
const rcPts=(mh,s)=>mh.filter(e=>e[s.k]!==undefined&&isFinite(e[s.k]));
// change over a season (three months), as a share for money and counts, in points otherwise
const rcChg=(s,a,b)=>s.pct?(a?b/a-1:0):b-a;
const rcChgTxt=(s,d)=>(d>0?'+':'−')+(s.pct?(Math.abs(d)*100).toFixed(1)+'%':s.fmt(Math.abs(d)).replace(/^-/,'').replace(/%$| \/ 100$/,' pts'));
// the biggest moves: points where the three-month change passes the chart's threshold, one per stretch
function rcJumps(s,pts){const n=pts.length,out=[];if(!s.jump)return out;const d=pts.map((e,i)=>i<3?0:rcChg(s,pts[i-3][s.k],e[s.k]));
  for(let i=3;i<n;i++){if(Math.abs(d[i])<s.jump)continue;let peak=true;for(let j=Math.max(3,i-2);j<=Math.min(n-1,i+2);j++)if(j!==i&&Math.abs(d[j])>Math.abs(d[i]))peak=false;if(peak&&(!out.length||i-out[out.length-1]>2))out.push(i);}return out;}
function rcFocus(s,n){const f=RC_HOVER&&RC_HOVER.k===s.k?RC_HOVER:RC_SEL&&RC_SEL.k===s.k?RC_SEL:null;return f?Math.max(0,Math.min(n-1,f.i)):null;}
function rcChart(M,r,s,mh){const pts=rcPts(mh,s);if(pts.length<2)return'';
  const W=300,Hh=96,pl=4,pr=4,pt=8,pb=14,vals=pts.map(e=>e[s.k]).concat(s.cmp?pts.map(e=>e[s.cmp]).filter(isFinite):[]).concat(s.ref!==undefined?[s.ref]:[]);
  let lo=Math.min(...vals),hi=Math.max(...vals);
  // a floor on the visible range, so a tiny change can't fill the whole chart: ±5% for money and counts, s.span points otherwise
  {const mid=(lo+hi)/2,minSpan=s.pct?Math.max(Math.abs(mid)*(s.span||0.1),1e-6):(s.span||10);if(hi-lo<minSpan){lo=mid-minSpan/2;hi=mid+minSpan/2;}
   if(s.floor0!==false&&lo<0&&Math.min(...vals)>=0){hi-=lo;lo=0;}}
  const padv=(hi-lo)*0.12;lo-=padv;hi+=padv;
  const n=pts.length,x=i=>pl+(W-pl-pr)*i/(n-1),y=v=>pt+(Hh-pt-pb)*(1-(v-lo)/(hi-lo));
  const line=k=>pts.map((e,i)=>(i?'L':'M')+x(i).toFixed(1)+' '+y(e[k]).toFixed(1)).join('');
  const foc=rcFocus(s,n),hi_=foc===null?n-1:foc,cur=pts[hi_],first=pts[0][s.k];
  const d=cur[s.k]-first,same=s.fmt(cur[s.k])===s.fmt(first)&&(!s.pct||Math.abs(d/first)<0.005),dir=s.good&&!same?Math.sign(d)*s.good:0,cls=dir>0?'up':dir<0?'down':'';
  const dtx=same?'unchanged since you took office':(d>0?'+':'−')+(s.pct?(Math.abs(d/first)*100).toFixed(1)+'%':s.fmt(Math.abs(d)).replace(/^-/,'').replace(/%$| \/ 100$/,' pts'))+' since you took office';
  const evs=pts.map((e,i)=>e.ev?'<g class="rc-ev"><path d="M'+x(i).toFixed(1)+' '+pt+'V'+(Hh-pb)+'"/><text x="'+x(i).toFixed(1)+'" y="'+(Hh-2)+'">'+(e.ev.some(v=>/Election/.test(v))?'E':'B')+'</text></g>':'').join('');
  const jumps=rcJumps(s,pts).map(i=>'<circle class="rc-j" cx="'+x(i).toFixed(1)+'" cy="'+y(pts[i][s.k]).toFixed(1)+'" r="5"/>').join('');
  const sel=RC_SEL&&RC_SEL.k===s.k;
  const cross=foc!==null?'<path class="rc-x" d="M'+x(hi_).toFixed(1)+' '+pt+'V'+(Hh-pb)+'"/><circle class="rc-dot" cx="'+x(hi_).toFixed(1)+'" cy="'+y(cur[s.k]).toFixed(1)+'" r="3.5"/>':'<circle class="rc-dot" cx="'+x(n-1).toFixed(1)+'" cy="'+y(cur[s.k]).toFixed(1)+'" r="3"/>';
  const cmpTxt=s.cmp&&isFinite(cur[s.cmp])?' · '+s.cmpL+' '+s.fmt(cur[s.cmp]):'';
  const evTxt=cur.ev?' · '+cur.ev.join(', '):'';
  return'<div class="rc-chart'+(sel?' sel':'')+'" data-rc="'+s.k+'" tabindex="0" role="button" aria-label="'+esc(s.t)+': explain"><div class="rc-h"><span class="rc-t">'+esc(s.t)+'</span><b class="rc-v">'+esc(s.fmt(cur[s.k]))+'</b></div>'+
    '<div class="rc-s"><span>'+esc(rcDate(M,r,cur.t))+'</span>'+(foc===null?'<span class="rc-d '+cls+'">'+esc(dtx)+'</span>':'<span>'+esc((cmpTxt+evTxt).replace(/^ · /,''))+'</span>')+'</div>'+
    '<svg viewBox="0 0 '+W+' '+Hh+'" preserveAspectRatio="none" role="img" aria-label="'+esc(s.t)+' over your time in office">'+
    '<path class="rc-base" d="M'+pl+' '+(Hh-pb)+'H'+(W-pr)+'"/>'+(s.ref!==undefined?'<path class="rc-ref" d="M'+pl+' '+y(s.ref).toFixed(1)+'H'+(W-pr)+'"/>':'')+evs+
    '<path class="rc-area '+cls+'" d="'+line(s.k)+'V'+(Hh-pb)+'H'+pl+'Z"/>'+(s.cmp?'<path class="rc-cmp" d="'+line(s.cmp)+'"/>':'')+'<path class="rc-line" d="'+line(s.k)+'"/>'+jumps+cross+'</svg>'+
    (s.cmp||s.ref!==undefined?'<div class="rc-k">'+(s.cmp?'<span><i class="l"></i>yours</span><span><i class="c"></i>'+esc(s.cmpL)+'</span>':'')+(s.ref!==undefined?'<span><i class="r"></i>'+esc(s.refL)+'</span>':'')+'</div>':'')+'</div>';}
// ---- why did this move? ----
// compares the chosen month with three months earlier: what residents felt about each part of city life (for approval),
// how your city moved against the region, and what happened in between (your decisions, budgets, events)
function rcExplain(M,r,s,mh,i){const pts=rcPts(mh,s);if(pts.length<2)return'';i=Math.max(1,Math.min(pts.length-1,i));const j=Math.max(0,i-3),a=pts[j],b=pts[i];
  const d=rcChg(s,a[s.k],b[s.k]),big=s.jump&&Math.abs(d)>=s.jump,flat=s.pct?Math.abs(d)<0.003:s.fmt(a[s.k])===s.fmt(b[s.k]);
  let h='<div class="rc-why-h"><b>'+esc(s.t)+'</b> '+(flat?'held steady at '+esc(s.fmt(b[s.k])):'went from '+esc(s.fmt(a[s.k]))+' to '+esc(s.fmt(b[s.k]))+' <span class="rc-d '+(s.good?(Math.sign(d)*s.good>0?'up':'down'):'')+'">('+esc(rcChgTxt(s,d))+')</span>')+'<br><span class="note">'+esc(rcDate(M,r,a.t))+' to '+esc(rcDate(M,r,b.t))+(big?' · one of the biggest moves of your term':'')+'</span></div>';
  const why=[];
  // approval in a city: what residents felt, part by part (each part's pull on approval, in points)
  if(r.k==='city'&&s.k==='ap'&&a.mp&&b.mp){const parts=Object.keys(RC_MOOD).map(k=>[k,((b.mp[k]||0)-(a.mp[k]||0))*100]);let expl=parts.reduce((t,[,v])=>t+v,0);
    if(a.mp.hb!==undefined&&b.mp.hb!==undefined)parts.push(['hb',(b.mp.hb-a.mp.hb)*100]);
    const tot=b.ap-a.ap;expl=parts.reduce((t,[,v])=>t+v,0);const rest=tot-expl;
    const rows=parts.filter(([,v])=>Math.abs(v)>=0.3).sort((x,y)=>Math.abs(y[1])-Math.abs(x[1])).slice(0,4);
    if(rows.length)why.push('<p class="rc-wl">How residents felt about…</p><ul class="rc-drv">'+rows.map(([k,v])=>'<li><span>'+esc(k==='hb'?(a.hb&&!b.hb?'Your honeymoon ending':'The news about City Hall'):RC_MOOD[k])+'</span><i class="'+(v>0?'up':'down')+'" style="width:'+Math.min(100,Math.abs(v)*12).toFixed(0)+'%"></i><b class="'+(v>0?'up':'down')+'">'+(v>0?'+':'−')+Math.abs(v).toFixed(1)+' pts</b></li>').join('')+'</ul>');
    if(Math.abs(rest)>=1)why.push('<p class="note">'+(rest>0?'+':'−')+Math.abs(rest).toFixed(1)+' pts from the rest: who moved in or out, and mixed feelings adding up.</p>');}
  // your city against the region
  if(s.cmp&&isFinite(a[s.cmp])&&isFinite(b[s.cmp])&&s.k!=='levy'){const dc=rcChg(s,a[s.cmp],b[s.cmp]);const mine=rcChgTxt(s,d),theirs=rcChgTxt(s,dc);
    const close=s.pct?Math.abs(d-dc)<0.01:Math.abs(d-dc)<0.4;
    why.push('<p>'+esc('Yours: '+mine+'; '+s.cmpL+': '+theirs+' over the same months. ')+(close?'Mostly a regional trend: your city moved with everyone else.':(s.good?(Math.sign(d-dc)*s.good>0?'Better than the region: something here is working.':'Worse than the region: look at what changed here.'):'Faster than the region.'))+'</p>');}
  if(s.k==='levy'&&isFinite(b.lim))why.push('<p>'+esc('The levy can grow 2.5% a year plus new growth, up to the Proposition 2½ limit ('+s.fmt(b.lim)+' now).')+(b[s.k]>=b.lim*0.995?' You are at the limit: more money means new buildings, or asking voters for an override.':'')+'</p>');
  if(s.k==='n'&&b.cin!==undefined&&a.cin!==undefined){const sc=r.X.scale||1,inn=(b.cin-a.cin)*sc,out=(b.cout-a.cout)*sc,aw={};for(let k=j+1;k<=i;k++)for(const[nm,c]of Object.entries(pts[k].aw||{}))aw[nm]=(aw[nm]||0)+c;
    const away=Object.entries(aw).sort((x,y)=>y[1]-x[1]),left=away.reduce((t,[,c])=>t+c,0)*sc;
    why.push('<p>'+esc('About '+rcNum(inn)+' households moved in and '+rcNum(out)+' moved out, in real numbers.')+(left?esc(' Of those leaving, about '+rcNum(left)+' were priced out of the area entirely, mostly to '+away.slice(0,3).map(([nm])=>nm).join(', ')+'.'):'')+'</p>');}
  if(s.k==='ot'&&b.cr!==undefined){let cr=0,nt=0;for(let k=j+1;k<=i;k++){cr+=pts[k].cr||0;nt+=pts[k].nt||0;}const mths=Math.max(1,i-j),worst=Object.entries(b.ld||{}).sort((x,y)=>y[1]-x[1])[0];
    why.push('<p>'+esc('Your crews could take about '+Math.round(cr/mths)+' jobs a month; about '+Math.round(nt/mths)+' requests a month reached your desk. ')+(cr<nt?esc('More came in than crews could handle, so the queue grew. More public works money, or two more crews, would close the gap.'):esc('Crews kept up with what came in.'))+(b.late?' '+esc(b.late+' past deadline now'+(worst?', most in District '+(+worst[0]+1):'')+'.'):'')+' '+esc('Standing rule: '+(RULES311[b.rule||'oldest']||['oldest first'])[0].toLowerCase()+'.')+'</p>');}
  if(s.k==='rent'&&r.k==='city'&&M.region)why.push('<p class="note">'+esc('Across the rest of Greater Boston, rents keep rising a little faster than prices. When your city gets dear relative to the region, more people are priced out to cheaper towns; when it stays affordable, more move in from elsewhere.')+'</p>');
  // what happened in between
  const notes=[];for(let k=i;k>j;k--)for(const[kd,tx]of(pts[k].notes||[])){if(/^(Councillor|City election|Re-elected)/.test(tx)&&!/(budget|elect)/i.test(s.t+' '+tx))continue;notes.push([pts[k].t,kd,tx]);}
  const resident=tx=>/^[A-ZÁÉÍÓÚÑ][\wáéíóúñ’'-]+ [A-ZÁÉÍÓÚÑ][\wáéíóúñ’'-]+ (of|from) /.test(tx)||/^[A-ZÁÉÍÓÚÑ][\wáéíóúñ’'-]+ [A-ZÁÉÍÓÚÑ][\wáéíóúñ’'-]+, /.test(tx);
  const rank=([,kd,tx])=>/: you said |; you decided: |^Budget adopted|budget|^You |council|override|levy/i.test(tx)&&!resident(tx)?0:resident(tx)?3:kd==='bad'||kd==='warn'?1:2;
  notes.sort((x,y)=>rank(x)-rank(y)||y[0]-x[0]);{let r=0;for(let q=notes.length-1;q>=0;q--)if(rank(notes[q])===3&&++r>1)notes.splice(q,1);}
  if(notes.length)why.push('<p class="rc-wl">What happened in these months</p><ul class="rc-notes">'+notes.slice(0,5).map(([t,kd,tx])=>'<li class="'+kd+'"><time>'+esc(rcDate(M,r,t))+'</time>'+esc(tx)+'</li>').join('')+'</ul>');
  else why.push('<p class="note">Nothing you decided in these months. '+(s.cmp?'It moved with the region’s economy, prices and people moving.':'This is the slow drift: costs rising, prices, people moving.')+'</p>');
  return'<div class="rc-why" aria-live="polite">'+h+why.join('')+'</div>';}
let RC_KEY='';
function renderRoleCharts(){const el=$('role-charts');if(!el)return;const M=A.M,r=rcRole(M);const mh=r&&r.X.mh;
  if(!r||!mh||mh.length<2){el.hidden=true;RC_KEY='';return;}el.hidden=false;
  // rebuild only when something changed, so a tap isn't lost to a redraw between press and release
  const key=(r.X.coachWhy?1:0)+r.k+'|'+mh.length+'|'+mh[mh.length-1].t+'|'+JSON.stringify(RC_HOVER)+'|'+JSON.stringify(RC_SEL)+'|'+(typeof TOK!=='undefined'&&TOK.isDark?1:0);if(key===RC_KEY&&el.innerHTML)return;RC_KEY=key;
  const card=r.k==='gov'?$('gov-card'):r.k==='rep'?$('rep-card'):$('hall-card');if(card&&card.nextElementSibling!==el)card.insertAdjacentElement('afterend',el);
  const specs=RC_SPECS[r.k];
  // the explanation: the chart and month you're on, or the one you tapped, or approval this season
  const f=RC_SEL;let fs=f&&specs.find(x=>x.k===f.k)||specs[0],fi=f&&f.k===fs.k?f.i:rcPts(mh,fs).length-1;
  if(!f){const ps=rcPts(mh,fs),js=rcJumps(fs,ps);if(js.length&&js[js.length-1]>=ps.length-4)fi=js[js.length-1];}
  const coachWhy=!r.X.coachWhy&&mh.length>=4&&!(typeof guideOff==='function'&&guideOff())?'<div class="gbar rc-coach"><div class="gbar-k">New</div><b>Tap a chart to see why it moved</b><p>Each chart follows your time in office. Tap any month and the panel below explains it: what residents felt, how your city compared with the region, and what you decided.</p></div>':'';
  el.innerHTML='<h2>'+esc(RC_TITLE[r.k])+'</h2>'+coachWhy+'<p class="note">What your choices are doing, from the day you took office. Tap a chart to see why it moved. <span class="rc-kk">B</span> a budget passed, <span class="rc-kk">E</span> an election, <span class="rc-kk">○</span> one of the biggest moves.</p><div class="rc-grid">'+specs.map(s=>rcChart(M,r,s,mh)).join('')+'</div>'+
    '<h3>Why did it move?</h3>'+rcExplain(M,r,fs,mh,fi);}
if(typeof document!=='undefined'){
  const at=(e)=>{const c=e.target.closest&&e.target.closest('.rc-chart');if(!c)return null;const sv=c.querySelector('svg');if(!sv)return null;const r=sv.getBoundingClientRect(),M=A.M,ro=rcRole(M);if(!ro||!ro.X.mh)return null;
    const s=RC_SPECS[ro.k].find(x=>x.k===c.dataset.rc);const n=rcPts(ro.X.mh,s).length;const fx=e.clientX!==undefined&&e.clientX>=r.left&&e.clientX<=r.right?(e.clientX-r.left)/r.width:1;return{k:s.k,i:Math.round(fx*(n-1))};};
  document.addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;const p=at(e);if(!p){if(RC_HOVER&&!(e.target.closest&&e.target.closest('#role-charts'))){RC_HOVER=null;renderRoleCharts();}return;}if(RC_HOVER&&RC_HOVER.k===p.k&&RC_HOVER.i===p.i)return;RC_HOVER=p;renderRoleCharts();});
  document.addEventListener('pointerdown',e=>{const p=at(e);if(!p)return;RC_SEL=p;{const ro=rcRole(A.M);if(ro)ro.X.coachWhy=1;}RC_HOVER=null;renderRoleCharts();if(window.innerWidth<761){const w=document.querySelector('#role-charts .rc-why');if(w)setTimeout(()=>w.scrollIntoView({behavior:'smooth',block:'nearest'}),60);}});
  document.addEventListener('keydown',e=>{const c=e.target.closest&&e.target.closest('.rc-chart');if(!c||(e.key!=='Enter'&&e.key!==' '))return;e.preventDefault();const ro=rcRole(A.M);if(!ro)return;const s=RC_SPECS[ro.k].find(x=>x.k===c.dataset.rc);RC_SEL={k:s.k,i:rcPts(ro.X.mh,s).length-1};renderRoleCharts();});}
