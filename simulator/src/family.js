// ===== Follow a family: one household’s story, with its income and rent over the years =====
let fam=null;
// follow a particular household (from the city view)
function famFollow(h){const M=A.M;fam={id:h.uid,t0:M.t,log:[],events:[{t:M.t,txt:'We start following this household'+(M.zones?' in '+M.zones[h.zone].name:'')+'.'}],seen:new Set(h.story.map(s=>s.t+'|'+s.txt))};famRecord();renderFam(true);const c=$('fam-card');if(c)c.scrollIntoView({behavior:'smooth',block:'nearest'});}
function famPick(kind){const M=A.M;let pool=M.hh;
  if(kind==='chelsea'&&M.zones){const ci=M.zones.findIndex(z=>z.id==='chelsea');if(ci>=0)pool=M.hh.filter(h=>h.zone===ci&&h.renter&&!h.owner);}
  else if(kind!=='any')pool=M.hh.filter(h=>h.renter&&!h.owner);
  if(!pool.length)pool=M.hh;const h=pool[Math.floor(Math.random()*pool.length)];
  fam={id:h.uid,t0:M.t,log:[],events:[{t:M.t,txt:'We start following this household'+(M.zones?' in '+M.zones[h.zone].name:'')+'.'}],seen:new Set(h.story.map(s=>s.t+'|'+s.txt))};famRecord();renderFam(true);}
function famHH(){return fam&&A?A.M.hh.find(x=>x.uid===fam.id):null;}
function famRecord(){if(!fam)return;const M=A.M,h=famHH();if(!h){if(!fam.ended){fam.ended=M.t;fam.events.push({t:M.t,txt:'This household has left the region, or its head has died. Their story ends here.'});}return;}
  const rent=h.renter?(h.sub?0.3*Math.max(0,h.gross||0):(M.zones&&M.zones[h.zone]?M.zones[h.zone].rentU*h.size:0)):(h.mbal>0?h.mpay||0:0);
  fam.log.push({t:M.t,inc:(h.inc||0)+rent,rent,emp:h.emp!==null,zone:h.zone});if(fam.log.length>600)fam.log.shift();
  for(const s of h.story){const k=s.t+'|'+s.txt;if(!fam.seen.has(k)){fam.seen.add(k);fam.events.push({t:s.t,txt:s.txt});}}
  if(fam.events.length>400)fam.events.splice(1,1);}
function renderFam(force){const el=$('fam-card');if(!el||!A)return;if(!fam||(!famHH()&&!fam.ended)){famPick(A.M.zones?'chelsea':'renter');return;}
  const M=A.M,h=famHH()||{uid:fam.id,story:[],kids:[],age:0},f=h.firm,yrs=Math.floor((M.t-fam.t0)/12);
  const where=M.zones&&M.zones[h.zone]?M.zones[h.zone].name:'';
  const head='<h2>Follow a family</h2><p class="note">'+(fam.ended?'Household '+(h.uid+1)+'. ':'Household '+(h.uid+1)+': head of household aged '+Math.floor(h.age)+(h.kids.length?', '+h.kids.length+' child'+(h.kids.length===1?'':'ren')+' at home':'')+(where?', living in '+esc(where):'')+(h.renter?(h.sub?', in subsidized housing':', renting'):', owns their home')+'. ')+(fam.ended?'':h.ret?(h.dis?'Out of the workforce: living on disability benefits or caring for family. ':'Retired.'):f?'Works'+(h.rn?' as a registered nurse':'')+' at '+firmLabel(f)+' ('+esc(SECTORS[f.sec||0].name.toLowerCase())+')'+(M.zones&&f.zone>=0?' in '+esc(M.zones[f.zone].name):'')+'.':'Looking for work.')+(yrs?' Followed for '+yrs+' year'+(yrs===1?'':'s')+'.':'')+'</p>';
  const ev=fam.events.slice().reverse().slice(0,force==='all'?400:10);
  el.innerHTML=head+'<canvas class="spark" id="fam-spark" aria-label="This household’s monthly income and housing costs over time"></canvas>'+
    '<ol class="timeline">'+ev.map(e=>'<li><time>'+when(e.t)+'</time><span>'+esc(e.txt)+'</span></li>').join('')+'</ol>'+
    '<div class="row">'+(fam.events.length>10&&force!=='all'?'<button data-fam="all">Whole story ('+fam.events.length+')</button>':'')+(M.zones?'<button data-fam="chelsea">A Chelsea family</button>':'')+'<button data-fam="renter">Another family</button></div>';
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
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-fam]');if(!b)return;if(b.dataset.fam==='all'){fam.expanded='all';renderFam('all');}else famPick(b.dataset.fam);});


// ---------- colleges card ----------
function renderColleges(){const el=$('col-card');if(!el||!A)return;const C=A.M.campuses||[];if(!C.length){el.hidden=true;return;}el.hidden=false;
  const by=t=>C.filter(c=>c.t===t),sum=a=>a.reduce((x,c)=>x+c.s,0),fmtN=n=>Math.round(n/100)*100;
  const top=C.slice().sort((a,b)=>b.s-a.s).slice(0,6),ccs=by('cc').slice().sort((a,b)=>b.enr-a.enr).slice(0,4);
  const key=C.map(c=>Math.round(c.s/50)+':'+c.enr+':'+Math.round(c.dorm*100)).join(',');if(el.dataset.k===key)return;el.dataset.k=key;
  el.innerHTML='<h2>Colleges</h2><p class="note">'+C.length+' campuses on the map: '+by('research').length+' research universities, '+by('college').length+' colleges and '+by('cc').length+' community colleges, with about '+fmtN(sum(C)).toLocaleString('en-US')+' students. Students who live off campus compete for apartments nearby.</p>'+
    '<table class="ind"><thead><tr><th scope="col">Largest</th><th scope="col" class="num">Students</th><th scope="col" class="num">In dorms</th></tr></thead><tbody>'+
    top.map(c=>'<tr><th scope="row">'+esc(COLLEGES[c.i].n)+'</th><td class="num">'+fmtN(c.s).toLocaleString('en-US')+'</td><td class="num">'+Math.round(c.dorm*100)+'%</td></tr>').join('')+'</tbody></table>'+
    (ccs.some(c=>c.enr)?'<p class="note"><b style="color:var(--ink)">Studying at community colleges in the simulation:</b> '+ccs.filter(c=>c.enr).map(c=>esc(COLLEGES[c.i].n)+' '+c.enr).join(' · ')+'. Each simulated household stands for many real ones.</p>':'<p class="note">Turn on job training or free community college to see people from the simulation enroll.</p>');}
