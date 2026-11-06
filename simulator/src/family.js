// ===== Follow a family: one household’s story, with its income and rent over the years =====
let fam=null;
// follow a particular household (from the city view)
function famFollow(h){const M=A.M;fam={id:h.uid,t0:M.t,log:[],events:[{t:M.t,txt:'We start following this household'+(M.zones?' in '+M.zones[h.zone].name:'')+'.'}],seen:new Set(h.story.map(s=>s.t+'|'+s.txt))};famRecord();renderFam(true);const c=$('fam-card');if(c)c.scrollIntoView({behavior:'smooth',block:'nearest'});}
// who to follow: a Chelsea renter, a family with young children, a nurse, a retiree, a family from abroad, or anyone
const FAM_KINDS=[['me','Like me',()=>true],['chelsea','A Chelsea renter',M=>!!M.zones],['kids','Young kids',()=>true],['nurse','A nurse',()=>true],['retiree','A retiree',()=>true],['abroad','From abroad',()=>true],['renter','Any renter',()=>true],['any','Anyone',()=>true]];
function famPick(kind){const M=A.M;let pool=M.hh;fam&&(fam.kind=kind);
  if(kind==='chelsea'&&M.zones){const ci=M.zones.findIndex(z=>z.id==='chelsea');if(ci>=0)pool=M.hh.filter(h=>h.zone===ci&&h.renter&&!h.owner);}
  else if(kind==='kids')pool=M.hh.filter(h=>h.kids&&h.kids.some(a=>a<6)&&!h.ret);
  else if(kind==='nurse')pool=M.hh.filter(h=>h.rn);
  else if(kind==='retiree')pool=M.hh.filter(h=>h.ret&&!h.dis);
  else if(kind==='abroad')pool=M.hh.filter(h=>h.intl);
  else if(kind!=='any')pool=M.hh.filter(h=>h.renter&&!h.owner);
  if(!pool.length)pool=M.hh;const h=pool[Math.floor(Math.random()*pool.length)];
  fam={id:h.uid,kind,t0:M.t,log:[],events:[{t:M.t,txt:'We start following this household'+(M.zones?' in '+M.zones[h.zone].name:'')+'.'}],seen:new Set(h.story.map(s=>s.t+'|'+s.txt))};famRecord();renderFam(true);}
function famMonth(){const el=$('fam-month'),h=famHH();if(el&&h&&typeof hhMonthHTML==='function')el.innerHTML=hhMonthHTML(A.M,h);}
function famHH(){return fam&&A?A.M.hh.find(x=>x.uid===fam.id):null;}
function famRecord(){if(!fam)return;const M=A.M,h=famHH();if(!h){if(!fam.ended){fam.ended=M.t;fam.events.push({t:M.t,txt:'This household has left the region, or its head has died. Their story ends here.'});}return;}
  const rent=h.renter?(h.sub?0.3*Math.max(0,h.gross||0):(M.zones&&M.zones[h.zone]?M.zones[h.zone].rentU*h.size:0)):(h.mbal>0?h.mpay||0:0);
  const prev=fam.log[fam.log.length-1],cur={t:M.t,inc:(h.inc||0)+rent,rent,emp:h.emp!==null,zone:h.zone,sav:h.savings||0,arr:h.arr||0,th:Math.max(0,(h.gross||0)-(h.bTx||0)),wage:h.emp!==null?h.wage||0:0,fid:h.firm?h.firm.id:null};
  fam.log.push(cur);if(fam.log.length>600)fam.log.shift();
  // a diary in plain words: the changes a family would notice, not every wiggle
  if(prev){const money=M.money,d$=v=>'$'+Math.round(Math.abs(v)*money).toLocaleString('en-US'),add=txt=>fam.events.push({t:M.t,txt,auto:true});
    if(h.renter&&prev.rent>0&&cur.zone===prev.zone&&cur.rent>prev.rent*1.04)add('Rent went up '+Math.round((cur.rent/prev.rent-1)*100)+'%, to '+d$(cur.rent)+' a month.');
    if(cur.arr>=1&&!prev.arr)add('Fell behind on rent this month.');
    if(!cur.arr&&prev.arr>=2)add('Caught up on the rent.');
    const left=cur.inc-cur.rent,pl=prev.inc-prev.rent;
    if(cur.rent>0&&prev.sav<3*prev.rent&&cur.sav>=3*cur.rent)add('Built up three months of rent in savings.');
    // pay at the same job: raises and cuts in hours (new jobs and layoffs are already in the story)
    if(cur.fid!==null&&cur.fid===prev.fid&&prev.wage>0){const r=cur.wage/prev.wage;if(r>=1.05)add('A raise at work: about '+d$(cur.wage-prev.wage)+' more a month before taxes.');else if(r<=0.9)add('Fewer hours or a pay cut at work: about '+d$(prev.wage-cur.wage)+' less a month.');}
    if((M.t-fam.t0)%12===0&&M.t-fam.t0>=12){const y=fam.log.find(r=>r.t===M.t-12);if(y&&y.th>0){const ch=Math.round((cur.th/y.th-1)*100);add('A year on: take-home pay '+(Math.abs(ch)<1?'about the same':(ch>0?'up ':'down ')+Math.abs(ch)+'%')+(cur.rent>0?'; '+(h.renter?'rent ':'mortgage ')+d$(cur.rent)+' a month':'')+(cur.rent>0?(cur.sav>0.5*cur.rent?'; savings worth '+Math.round(cur.sav/Math.max(1e-9,cur.rent))+' month'+(Math.round(cur.sav/Math.max(1e-9,cur.rent))===1?'':'s')+' of it':'; no savings'):'')+'.');}}
    void left;void pl;}
  for(const s of h.story){const k=s.t+'|'+s.txt;if(!fam.seen.has(k)){fam.seen.add(k);fam.events.push({t:s.t,txt:s.txt});}}
  if(fam.events.length>400)fam.events.splice(1,1);}
function renderFam(force){const el=$('fam-card');if(!el||!A)return;if(!fam||(!famHH()&&!fam.ended)){famPick(A.M.zones?'chelsea':'renter');return;}
  const M=A.M,h=famHH()||{uid:fam.id,story:[],kids:[],age:0},f=h.firm,yrs=Math.floor((M.t-fam.t0)/12);
  const where=M.zones&&M.zones[h.zone]?M.zones[h.zone].name:'';
  const chips='<div class="fam-kinds" role="group" aria-label="Who to follow">'+FAM_KINDS.filter(k=>k[2](M)).map(([k,l])=>'<button type="button" data-fam="'+k+'" aria-pressed="'+(fam.kind===k)+'">'+esc(l)+'</button>').join('')+'</div>';
  const head='<h2>Follow a family</h2>'+chips+'<p class="note">'+(fam.ended?'Household '+(h.uid+1)+'. ':'Household '+(h.uid+1)+': head of household aged '+Math.floor(h.age)+(h.kids.length?', '+h.kids.length+' child'+(h.kids.length===1?'':'ren')+' at home':'')+(where?', living in '+esc(where):'')+(h.renter?(h.sub?', in subsidized housing':', renting'):', owns their home')+'. ')+(fam.ended?'':h.ret?(h.dis?'Out of the workforce: living on disability benefits or caring for family. ':'Retired.'):f?'Works'+(h.rn?' as a registered nurse':'')+' at '+firmLabel(f)+' ('+esc(SECTORS[f.sec||0].name.toLowerCase())+')'+(M.zones&&f.zone>=0?' in '+esc(M.zones[f.zone].name):'')+'.':'Looking for work.')+(yrs?' Followed for '+yrs+' year'+(yrs===1?'':'s')+'.':'')+'</p>';
  const ev=fam.events.slice().reverse().slice(0,force==='all'?400:10);
  const month=!fam.ended&&typeof hhMonthHTML==='function'?hhMonthHTML(M,h):'';
  el.innerHTML=head+'<div class="fam-grid"><div>'+'<canvas class="spark" id="fam-spark" aria-label="This household’s monthly income and housing costs over time"></canvas>'+'</div>'+(month?'<div id="fam-month">'+month+'</div>':'')+'</div>'+
    '<ol class="timeline">'+ev.map(e=>'<li'+(e.auto?' class="auto"':'')+'><time>'+when(e.t)+'</time><span>'+esc(e.txt)+'</span></li>').join('')+'</ol>'+
    '<div class="row">'+(fam.events.length>10&&force!=='all'?'<button data-fam="all">Whole story ('+fam.events.length+')</button>':'')+'<button data-fam="'+(fam.kind||'renter')+'">Another '+(fam.kind==='me'?'household like yours':(fam.kind==='nurse'?'nurse':fam.kind==='retiree'?'retiree':'family')+' like this')+'</button></div>';
  drawSpark();}
function drawSpark(){const cv=$('fam-spark');if(!cv||!fam)return;const r=cv.getBoundingClientRect();if(!r.width)return;const dpr=Math.min(2,window.devicePixelRatio||1);cv.width=r.width*dpr;cv.height=r.height*dpr;
  const ctx=cv.getContext&&cv.getContext('2d');if(!ctx)return;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,r.width,r.height);const L=fam.log;if(L.length<2)return;
  const money=A.M.money;ctx.font='600 11px "IBM Plex Sans", sans-serif';const lab=k=>(k==='inc'?'Income ':(famHH()&&!famHH().renter?'Mortgage ':'Rent '))+'$'+Math.round(L[L.length-1][k]*money).toLocaleString('en-US');/* room for the end labels, measured */
  const W=r.width-Math.max(64,Math.max(ctx.measureText(lab('inc')).width,ctx.measureText(lab('rent')).width)+14),H=r.height-18,mx=Math.max(...L.map(p=>p.inc),...L.map(p=>p.rent),0.01);
  const X=i=>4+i/(L.length-1)*W,Y=v=>6+H-(v/mx)*H;
  ctx.strokeStyle=TOK['--grid']||'#ddd';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(4,Y(0)+0.5);ctx.lineTo(4+W,Y(0)+0.5);ctx.stroke();
  // months out of work, shaded
  ctx.fillStyle=TOK['--band']||'rgba(0,0,0,.06)';for(let i=0;i<L.length;i++)if(!L[i].emp)ctx.fillRect(X(i)-W/(L.length-1)/2,6,Math.max(1,W/(L.length-1)),H);
  const line=(k,col)=>{ctx.strokeStyle=col;ctx.lineWidth=2;ctx.beginPath();L.forEach((p,i)=>{const y=Y(p[k]);i?ctx.lineTo(X(i),y):ctx.moveTo(X(i),y);});ctx.stroke();
    ctx.fillStyle=col;ctx.font='600 11px "IBM Plex Sans", sans-serif';ctx.textBaseline='middle';const last=L[L.length-1][k];ctx.fillText(lab(k),8+W,Math.max(10,Math.min(H,Y(last))));};
  line('inc',TOK['--serA']||'#13805f');if(L.some(p=>p.rent>0))line('rent',TOK['--serB']||'#7a4fc9');}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-fam]');if(!b)return;if(b.dataset.fam==='all'){fam.expanded='all';renderFam('all');}else if(b.dataset.fam==='me')meFollow(6);else famPick(b.dataset.fam);});


// ---------- colleges card ----------
function renderColleges(){const el=$('col-card');if(!el||!A)return;const C=A.M.campuses||[];if(!C.length){el.hidden=true;return;}el.hidden=false;
  const by=t=>C.filter(c=>c.t===t),sum=a=>a.reduce((x,c)=>x+c.s,0),fmtN=n=>Math.round(n/100)*100;
  const top=C.slice().sort((a,b)=>b.s-a.s).slice(0,6),ccs=by('cc').slice().sort((a,b)=>b.enr-a.enr).slice(0,4);
  const key=C.map(c=>Math.round(c.s/50)+':'+c.enr+':'+Math.round(c.dorm*100)).join(',');if(el.dataset.k===key)return;el.dataset.k=key;
  el.innerHTML='<h2>Colleges</h2><p class="note">'+C.length+' campuses on the map: '+by('research').length+' research universities, '+by('college').length+' colleges and '+by('cc').length+' community colleges, with about '+fmtN(sum(C)).toLocaleString('en-US')+' students. Students who live off campus compete for apartments nearby.</p>'+
    '<table class="ind"><thead><tr><th scope="col">Largest</th><th scope="col" class="num">Students</th><th scope="col" class="num">In dorms</th></tr></thead><tbody>'+
    top.map(c=>'<tr><th scope="row">'+esc(COLLEGES[c.i].n)+'</th><td class="num">'+fmtN(c.s).toLocaleString('en-US')+'</td><td class="num">'+Math.round(c.dorm*100)+'%</td></tr>').join('')+'</tbody></table>'+
    (ccs.some(c=>c.enr)?'<p class="note"><b style="color:var(--ink)">Studying at community colleges in the simulation:</b> '+ccs.filter(c=>c.enr).map(c=>esc(COLLEGES[c.i].n)+' '+c.enr).join(' · ')+'. Each simulated household stands for many real ones.</p>':'<p class="note">Turn on job training or free community college to see people from the simulation enroll.</p>');}

// ===== Your stand-in: the household in this economy most like yours =====
function meRead(){const g=id=>$(id);return{where:g('me-where')?g('me-where').value:'',inc:+(g('me-inc')||{}).value||0,home:(g('me-home')||{}).value||'rent',kids:+(g('me-kids')||{}).value||0,age:+(g('me-age')||{}).value||38,work:(g('me-work')||{}).value||'job'};}
function meScore(M,h,f){const yr=Math.max(1,(h.gross||0)*M.money*12),want=Math.max(1,f.inc);let d=Math.abs(Math.log(yr/want))*2;
  const home=h.renter?(h.sub?'sub':'rent'):(h.mbal>0?'own':'free');d+=home===f.home?0:((home==='rent'||home==='sub')===(f.home==='rent'||f.home==='sub')?0.6:2);
  if(M.zones&&f.where!==''&&+f.where!==h.zone)d+=1.2;
  const nk=h.kids?h.kids.length:0;d+=Math.abs(Math.min(3,nk)-f.kids)*0.5;d+=Math.abs((h.age||40)-f.age)/15;
  const work=h.ret?'ret':h.emp!==null?'job':'none';d+=work===f.work?0:1.2;return d;}
function meMatch(f){const M=A.M;return M.hh.map(h=>[meScore(M,h,f),h]).sort((a,b)=>a[0]-b[0]);}
function meFillZones(){const s=$('me-where'),l=$('me-where-l');if(!s||!A)return;const Z=A.M.zones;l.hidden=!Z;if(!Z)return;const key=Z.map(z=>z.id).join();if(s.dataset.k===key)return;s.dataset.k=key;
  let saved=null;try{saved=JSON.parse(localStorage.getItem('ath-me')||'null');}catch(e){}
  s.innerHTML='<option value="">Anywhere</option>'+Z.map((z,i)=>'<option value="'+i+'">'+esc(z.name)+'</option>').join('');
  const ci=Z.findIndex(z=>z.id==='chelsea');s.value=saved&&saved.whereId?String(Math.max(-1,Z.findIndex(z=>z.id===saved.whereId))):ci>=0?String(ci):'';if(s.value==='-1')s.value='';}
function meLoad(){let f=null;try{f=JSON.parse(localStorage.getItem('ath-me')||'null');}catch(e){}if(!f)return;for(const[k,id]of[['inc','me-inc'],['home','me-home'],['kids','me-kids'],['age','me-age'],['work','me-work']]){const e=$(id);if(e&&f[k]!=null)e.value=f[k];}}
function meFollow(pickFrom=1){if(!A)return;meFillZones();const f=meRead(),M=A.M;try{localStorage.setItem('ath-me',JSON.stringify({...f,whereId:M.zones&&f.where!==''?M.zones[+f.where].id:''}));}catch(e){}
  const ranked=meMatch(f);if(!ranked.length)return;const top=ranked.slice(0,pickFrom),[sc,h]=top[Math.floor(Math.random()*top.length)];
  famFollow(h);fam.kind='me';fam.events[0].txt='We start following your stand-in'+(M.zones?' in '+M.zones[h.zone].name:'')+': the household most like yours.';renderFam(true);
  const yr=Math.round((h.gross||0)*M.money*12/1000);const fit=sc<0.8?'a close match':sc<2?'a fair match':'the nearest this economy has';
  const o=$('me-out');if(o)o.textContent='Household '+(h.uid+1)+', earning about $'+yr+'k a year: '+fit+'.';}
document.addEventListener('submit',e=>{if(e.target&&e.target.id==='me-form'){e.preventDefault();meFollow(1);}});
document.addEventListener('toggle',e=>{if(e.target&&e.target.id==='fam-me'&&e.target.open)meFillZones();},true);
if(typeof window!=='undefined')setTimeout(meLoad,0);
