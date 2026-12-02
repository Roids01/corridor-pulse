// ---- the job you don't see: what staff handled this month, what's spoken for, who you can count on, what's coming, who's watching ----
// All passive: the player sees the volume and the constraints without managing them. Numbers use hashes, not the city's random stream.
const DG_ITEMS=[
  ['isd',(n,H)=>'Inspections: '+(60+n%90)+' building and housing inspections; '+(8+n%25)+' violations cited.'],
  ['dpw',(n,H,mo)=>mo>=10||mo<=2?'Public works: plowed and salted after '+(1+n%3)+' storms; '+(20+n%60)+' catch basins cleared.':'Public works: patched '+(40+n%160)+' potholes; swept '+(30+n%40)+' miles of street.'],
  ['parking',n=>'Parking: '+(1800+n%2500).toLocaleString('en-US')+' tickets written; '+(40+n%90)+' appeals heard.'],
  ['clerk',n=>'City clerk: '+(70+n%60)+' births, deaths and marriages recorded; '+(15+n%40)+' dog licenses.'],
  ['finance',n=>'Finance: '+(900+n%700).toLocaleString('en-US')+' vendor invoices paid; payroll ran on time.'],
  ['police',n=>'Police: '+(1500+n%900).toLocaleString('en-US')+' calls for service.'],
  ['fire',n=>'Fire: '+(350+n%250)+' responses, most of them medical.'],
  ['planning',n=>'Planning: '+(12+n%30)+' permit applications reviewed; '+(1+n%4)+' cases sent to the Zoning Board of Appeals.'],
  ['health',n=>'Health: '+(25+n%40)+' restaurant inspections; '+(1+n%5)+' closed for a day.'],
  ['clerk',n=>'Public records: '+(15+n%35)+' requests answered within ten business days.'],
  ['finance',n=>'Human resources: '+(3+n%9)+' jobs posted; '+(2+n%6)+' grievances filed by the unions.'],
  ['dpw',n=>'Trash and recycling: '+(1+n%4)+' missed-pickup complaints escalated to the contractor.']];
const DG_FLAGS=[
  {k:'dpw',q:'Your director of public works wants to close a lane of Broadway for two weeks in December to replace a water main before it breaks.',a:'Back the director: replace the main now',b:'Overrule: wait until January',fa:H=>{fxBuzz(H,-0.002);},fb:H=>{fxBuzz(H,0.001);H.flags.mainRisk=1;}},
  {k:'isd',q:'Inspections wants to condemn a three-decker with no heat. Nine tenants would need hotel rooms tonight.',a:'Back inspections: condemn it and pay for the hotels',b:'Overrule: order emergency repairs instead',fa:H=>{H.reserves-=0.03;fxBuzz(H,0.001);},fb:H=>{fxBuzz(H,-0.001);}},
  {k:'clerk',q:'The city clerk wants two extra evenings of early voting at City Hall. It costs overtime.',a:'Back the clerk: add the evenings',b:'Overrule: keep the usual hours',fa:H=>{H.reserves-=0.01;fxBuzz(H,0.002);},fb:()=>{}},
  {k:'police',q:'The police chief wants to move two officers from nights to a summer foot patrol downtown.',a:'Back the chief',b:'Overrule: keep nights staffed',fa:H=>{fxBuzz(H,0.001);},fb:()=>{}},
  {k:'finance',q:'Finance wants to hold vendor payments for two weeks to keep cash on hand until the state’s aid payment arrives.',a:'Back them: hold the payments',b:'Overrule: pay on time',fa:H=>{fxBuzz(H,-0.001);},fb:H=>{H.reserves-=0.005;}}];
function hallDigest(M,H,t){if(!H||H.over)return;const mo=(t-1)%12,items=[];const used=new Set();
  for(let k=0;items.length<7&&k<40;k++){const j=Math.floor(hu(t*41+k,(H.cid||1)+3)*DG_ITEMS.length);if(used.has(j))continue;used.add(j);items.push(DG_ITEMS[j][1](Math.floor(hu(t*7+j,11)*997),H,mo));}
  const fi=hu(t*13,(H.cid||1)+5)<0.5?Math.floor(hu(t*19,7)*DG_FLAGS.length):-1;
  H.digest={t,items,flag:fi>=0?{i:fi,ans:null}:null};}
function dgAnswer(M,H,yes){const d=H.digest;if(!d||!d.flag||d.flag.ans)return;const f=DG_FLAGS[d.flag.i];d.flag.ans=yes?'a':'b';(yes?f.fa:f.fb)(H);
  const s=typeof staffOf==='function'?staffOf(H,f.k):null;if(s)s.loy=clampv(s.loy+(yes?0.03:-0.04),0,1);hallNote(H,M.t,(yes?'You backed your staff: ':'You overruled your staff: ')+(yes?f.a:f.b).replace(/^[^:]*: /,'').toLowerCase()+'.','info');}
function digestHTML(M,H){const d=H.digest;if(!d||d.t<M.t-1)return'';const f=d.flag&&DG_FLAGS[d.flag.i];
  let h='<details class="dg"><summary>Handled this month without you: '+d.items.length+' things'+(f&&!d.flag.ans?' · <b>one needs your call</b>':'')+'</summary><ul>'+d.items.map(x=>'<li>'+x+'</li>').join('')+'</ul></details>';
  if(f)h+='<div class="dg-flag"><p>'+f.q+'</p>'+(d.flag.ans?'<p class="note">You chose: '+(d.flag.ans==='a'?f.a:f.b)+'.</p>':'<div class="row"><button data-dg="a">'+f.a+'</button><button data-dg="b">'+f.b+'</button></div>')+'</div>';
  return h;}
// what's spoken for before the budget starts
function spokenHTML(M,H){if(!H||!H.spend)return'';const sp=H.spend,tot=Object.values(sp).reduce((a,b)=>a+b,0);if(!tot)return'';
  const fin=typeof MA_FIN!=='undefined'&&MA_FIN[H.id==='boston'?'boston':'chelsea'],nss=fin&&fin.nss?Math.min(sp.schools,fin.nss*Math.pow(1.03,Math.max(0,(H.year||0)))):sp.schools*0.94;
  const depts=Object.keys(sp).filter(k=>k!=='fixed'&&k!=='schools').reduce((a,k)=>a+sp[k],0),contracts=depts*0.65,locked=sp.fixed+nss+contracts,pct=Math.round(locked/tot*100);
  return'<div class="spoken"><div class="spoken-bar" role="img" aria-label="'+pct+'% of the budget is spoken for before you start"><span style="width:'+pct+'%"></span></div><p><b>'+pct+'% of this budget was spoken for before you started.</b> Fixed costs (health insurance, pensions, debt, state assessments) '+fmtM(sp.fixed)+'; the state’s required school spending about '+fmtM(nss)+'; salaries set by union contracts about '+fmtM(contracts)+'. What’s left to shape: about '+fmtM(tot-locked)+'.</p></div>';}
// who you can count on (a city manager answers to the council, not the voters)
// a vote depends on trust in you and on how the councillor's own district feels
function councilVotes(H){const b=H.board||[],lean=x=>x.trust+(x.mood||0)*0.6;const on=b.filter(x=>lean(x)>=0.6).length,mid=b.filter(x=>lean(x)>=0.45&&lean(x)<0.6).length;return{on,mid,n:b.length};}
// what's coming
function pipelineHTML(M,H){const L=(H.later||[]).filter(x=>x.t>M.t&&x.id==='units').sort((a,b)=>a.t-b.t);const W=t=>typeof hwhen==='function'?'in '+hwhen(H,t):'in '+(t-M.t)+' months';
  const rows=L.slice(0,5).map(x=>'<li>'+(x.n||0)+' new homes'+(x.aff?' ('+x.aff+' affordable)':'')+': first buildings ready '+W(x.t)+'</li>');
  if((H.effUsed||[]).includes('curbramps'))rows.push('<li>Curb ramps: block by block, for years</li>');
  if(H.flags&&H.flags.adaMonitor)rows.push('<li>The ADA settlement: a federal monitor checks the work each year</li>');
  return rows.length?'<div class="pipe"><h3>In the pipeline</h3><ul>'+rows.join('')+'</ul><p class="note">Real projects take years: permits, bids, construction.</p></div>':'';}
// the outside players: the rating agency each summer, the state's free-cash certification each fall
function outsideMonth(M,H,t){if(!H||H.over||H.school)return;const mo=(t-1)%12,tot=Object.values(H.spend||{}).reduce((a,b)=>a+b,0)||1;
  if(mo===6){H.resJuly=H.reserves;}
  if(mo===6&&M.t-H.t0>=10){const r=(H.reserves+(H.fcPend||0))/tot,prev=H.bondR==null?r:H.bondR;H.bondN=H.bondN||0;let msg,kind='info';
    if(r<0.025&&r<prev){H.bondN--;msg='downgraded the city’s bonds one notch: reserves are thin and still falling. Borrowing just got more expensive.';kind='bad';H.spend.fixed*=1.003;}
    else if(r>0.07&&r>prev&&H.bondN<2){H.bondN++;msg='upgraded the city’s bonds one notch, citing healthy reserves. Borrowing gets cheaper.';kind='good';H.spend.fixed*=0.998;}
    else msg=r<0.04?'kept the city’s rating but lowered its outlook to negative.':'affirmed the city’s rating with a stable outlook.';
    H.bondR=r;hallNote(H,t,'A bond rating agency '+msg,kind);if(typeof paper==='function')paper(H,t,'Rating agency '+(kind==='bad'?'downgrades':kind==='good'?'upgrades':'reviews')+' '+(H.name||'city')+' bonds',msg.replace(/^./,c=>c.toUpperCase()));}
  if(mo===9&&H.fcPend!=null){const fc=H.fcPend;H.fcPend=null;H.reserves+=fc;hallNote(H,t,'The state’s Division of Local Services certified '+fmtM(fc)+' in free cash from last year: money left over that now goes into reserves, where the council can spend it.',fc>0?'good':'warn');}}
if(typeof hallMonth==='function'){const _hmC=hallMonth;hallMonth=function(M,P,t){_hmC(M,P,t);if(M.hall&&!M.school&&!M.hall.ai){hallDigest(M,M.hall,t);outsideMonth(M,M.hall,t);}};}
const SIMPLIFIES='<details class="src-page"><summary>What this game simplifies</summary><ul class="hall-own"><li>The real job is dozens of small decisions a day. The game shows you about one a month and lists the rest under “Handled this month.”</li><li>Projects take years of permits, bids and construction. Here they take months to a couple of years.</li><li>A city manager is judged mostly by the council, the bond rating and the state’s auditors. Resident approval stands in for much of that.</li><li>Union contracts, civil service rules, lawsuits and the state’s oversight shape far more than the game shows.</li><li>The people are invented and their reactions are tuned for the game, not predicted from real ones.</li></ul></details>';
if(typeof document!=='undefined')document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-dg]');if(!b||typeof A==='undefined'||!A.M||!A.M.hall)return;dgAnswer(A.M,A.M.hall,b.dataset.dg==='a');if(typeof renderHall==='function')renderHall();});
if(typeof module!=='undefined'&&module.exports)Object.assign(module.exports,{hallDigest,dgAnswer,digestHTML,spokenHTML,councilVotes,pipelineHTML,outsideMonth});
// ---- since last month: what moved, and why ----
const WC_LBL={hb:'the mood around City Hall',tax:'taxes',schools:'schools',safety:'public safety',roads:'streets and 311',housing:'rents and housing',jobs:'jobs',env:'parks and air'};
function wcSnap(M,H){const v=typeof councilVotes==='function'?councilVotes(H):{on:0};return{t:M.t,ap:H.approval*100,res:H.reserves,on:v.on,mp:Object.assign({},H.mp||{})};}
function wcMonth(M,H){const now=wcSnap(M,H),p=H.wcPrev;if(p&&p.t<now.t){const why=Object.keys(WC_LBL).map(k=>[k,((now.mp[k]||0)-(p.mp[k]||0))*100]).filter(x=>Math.abs(x[1])>=0.3&&Math.sign(x[1])===Math.sign(now.ap-p.ap)).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1])).slice(0,2);
    H.wc={t:now.t,dap:now.ap-p.ap,ap:now.ap,dres:now.res-p.res,res:now.res,don:now.on-p.on,on:now.on,why};}H.wcPrev=now;}
function wcHTML(M,H){const w=H.wc;if(!w||w.t<M.t-1)return'';const R=typeof hallRole==='function'?hallRole(H.F):{};const sg=(v,f)=>(v>0?'▲ ':v<0?'▼ ':'')+f(Math.abs(v));
  const ap=Math.round(w.dap*10)/10,parts=['<span><b>Approval</b> '+Math.round(w.ap)+'%'+(Math.abs(ap)>=0.5?' <em class="'+(ap<0?'dn':'up')+'">'+sg(ap,v=>v.toFixed(1))+'</em>':' <em>steady</em>')+(w.why.length&&Math.abs(ap)>=0.5?' <i>'+w.why.map(([k,d])=>WC_LBL[k]+' '+(d>0?'+':'−')+Math.abs(d).toFixed(1)).join(', ')+'</i>':'')+'</span>'];
  if(Math.abs(w.dres)>=0.05)parts.push('<span><b>Reserves</b> '+fmtM(w.res)+' <em class="'+(w.dres<0?'dn':'up')+'">'+sg(w.dres,v=>fmtM(v))+'</em></span>');
  if(R.boss!=='voters'&&w.don)parts.push('<span><b>Votes you can count on</b> '+w.on+' <em class="'+(w.don<0?'dn':'up')+'">'+sg(w.don,v=>String(v))+'</em></span>');
  return'<div class="wc" aria-label="Since last month"><span class="wc-h">Since last month</span>'+parts.join('')+'</div>'+wcSeason(H);}
// a slow slide (or climb) hides behind small monthly changes: when approval has moved 5 points or more over three months, say what drove it
function wcSeason(H){const mh=H.mh||[];if(mh.length<4)return'';const b=mh[mh.length-1],a=mh[mh.length-4];if(!a.mp||!b.mp||!isFinite(a.ap)||!isFinite(b.ap))return'';const d=b.ap-a.ap;if(Math.abs(d)<5)return'';
  const why=Object.keys(WC_LBL).map(k=>[k,((b.mp[k]||0)-(a.mp[k]||0))*100]).filter(x=>Math.abs(x[1])>=0.5&&Math.sign(x[1])===Math.sign(d)).sort((x,y)=>Math.abs(y[1])-Math.abs(x[1])).slice(0,3);
  return'<div class="wc wc-season" aria-label="Over the last three months"><span class="wc-h">Last three months</span><span><b>Approval</b> '+Math.round(a.ap)+'% → '+Math.round(b.ap)+'% <em class="'+(d<0?'dn':'up')+'">'+(d<0?'▼ ':'▲ ')+Math.abs(d).toFixed(1)+'</em>'+(why.length?' <i>'+(d<0?'Biggest drags: ':'Biggest lifts: ')+why.map(([k,v])=>WC_LBL[k]+' '+(v>0?'+':'−')+Math.abs(v).toFixed(1)).join(', ')+'</i>':'')+'</span><span class="wc-more">The charts below explain each month.</span></div>';}
// ---- each January: last year's births and deaths, at the city's real scale ----
function bdYear(M,H,t){if((t-1)%12!==0||M.births==null)return;const ppl=x=>((x.size0||1)>1.2?2:1)+(x.kids||[]).length;
  const all=M.hh.length||1,real=H.realHH||M.hh.filter(x=>x.zone===H.z).length;// per household: the region's rate times the city's real households
  const p=H.bdLast;H.bdLast={b:M.births||0,d:M.deaths||0,all,t};if(!p||t-p.t<12)return;
  // the whole region's rates, applied to the city's real population (one city has too few simulated households to count on its own)
  const nb=Math.round((H.bdLast.b-p.b)/((all+p.all)/2)*real/10)*10,nd=Math.round((H.bdLast.d-p.d)/((all+p.all)/2)*real/10)*10;if(nb+nd<=0)return;
  hallNote(H,t,'Last year in '+(H.name||'the city')+', about '+nb.toLocaleString('en-US')+' babies were born and about '+nd.toLocaleString('en-US')+' residents died.','info');}
if(typeof hallMonth==='function'){const _hmW=hallMonth;hallMonth=function(M,P,t){_hmW(M,P,t);if(M.hall&&!M.school&&!M.hall.ai){wcMonth(M,M.hall);}};}
if(typeof module!=='undefined'&&module.exports)Object.assign(module.exports,{wcMonth,wcHTML,bdYear});
