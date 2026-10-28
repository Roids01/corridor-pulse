// City Hall balance: each philosophy × strategy × seed, 4-year term in today's Chelsea
const {S,PLACES}=require('../../tests/helpers.cjs');
// start the way the page does: settle in for a few years, then restart the clock (dates stamped in the warm-up shift with it)
const warm=(M,P,n)=>{n=process.env.WARM?+process.env.WARM:n;for(let i=0;i<n;i++)S.step(M,P);const T0=M.t;for(const h of M.hh)if(h.hiredT!==undefined)h.hiredT-=T0;for(const mv of M.moves||[])mv.t-=T0;for(const k in M.hist)M.hist[k]=[];M.events=[];M.marks=[];M.recession=[];M.inRec=false;M.t=0;M.filedM=[];M.cpiHist=M.cpiHist.slice(-13);};
const ideos=(process.argv[2]||'dem,rep,ind,lib,dsa,biz').split(','),strats=(process.argv[3]||'believer,smart,centrist').split(','),seeds=(process.argv[4]||'31,32,33').split(',').map(Number);
const PLAN={dem:/Protect the core/,rep:/Lean and flat/,lib:/Lean and flat/,dsa:/Invest in housing/,biz:/Grow the tax base/,ind:/Protect schools/};
const snap=H=>{const o={pc:H.pc,ap:H.approval,conf:H.conf};for(const k in H.fac)o[k]=H.fac[k].sup+(H.fac[k].bump||0);return o;};
function evalChoice(M,i,kind){const C=S.cloneModel(M),Hc=C.hall,a=snap(Hc);try{kind==='scene'?S.sceneChoose(C,Hc,i):S.eventChoose(C,Hc,i);}catch(e){return null;}const b=snap(Hc),d={};for(const k in a)d[k]=b[k]-a[k];return d;}
function pick(M,H,kind,n,strat){let best=0,bs=-1e9;for(let i=0;i<n;i++){const d=evalChoice(M,i,kind);if(!d)continue;const own=H.ideo;let s;
  if(strat==='believer')s=d[own]*1+d.pc*0.05;
  else if(strat==='smart')s=d[own]*1+d.ind*0.4+d.pc*0.4+d.ap*120+d.conf*80;
  else{const fs=['dem','rep','ind','lib','dsa','biz'].map(k=>Math.abs(d[k]));s=-Math.max(...fs)+d.ind*0.3+d.ap*60;}
  if(s>bs){bs=s;best=i;}}return best;}
function budget(M,H,strat){const plans=S.hallPlans(M,H);const pl=strat==='centrist'?plans.find(x=>/Everyone trims/.test(x.name))||plans[0]:plans[0];
  const p=JSON.parse(JSON.stringify(pl.p));p.eff=p.eff||[];
  if(strat==='believer'){if(H.ideo==='lib')p.levy=-2;if(H.ideo==='dsa'&&H.cls)p.shift=1.75;}
  if(strat!=='centrist'){let pc=H.pc-p.eff.reduce((s,id)=>s+(S.pcCost({id})||0),0);const mine=S.effAvail(H).filter(e=>e.ideo&&[].concat(e.ideo).includes(H.ideo));
    for(const e of mine){const c=S.pcCost(e);if(p.eff.includes(e.id)||pc<c+(strat==='smart'?16:0))continue;
      if(strat==='smart'){const q=JSON.parse(JSON.stringify(p));q.eff.push(e.id);let pq=S.hallProject(M,H,q);const room=H.reserves*0.3-(q.draw||0);if(pq.gap>Math.max(0,room))continue;}
      p.eff.push(e.id);pc-=c;}}
  let pr=S.hallProject(M,H,p);if(pr.gap>0&&strat!=='believer'){p.draw=+Math.min((p.draw||0)+pr.gap+0.01,H.reserves*0.3).toFixed(2);pr=S.hallProject(M,H,p);}
  let n=0;while(pr.gap>0.0005&&n<200){const open=['admin','works','housing'].filter(k=>p.d[k]>-10);for(const k of (open.length?open:['admin','works','housing','safety']))p.d[k]-=0.25;pr=S.hallProject(M,H,p);n++;}
  if(strat==='smart'){const W=S.hallWhip(M,H,p);const need=Math.floor(W.n/2)+1-W.yes;if(need>0&&H.pc>=need*8)p.pcVotes=need;}
  const W2=S.hallWhip(M,H,p);const r=S.hallSubmit(M,H,p);if(process.env.DBG)console.log('  budget y'+H.year,pl.name.slice(0,20),'levy',p.levy,'d',JSON.stringify(p.d),'eff',p.eff.join('/'),'draw',p.draw,'whip',W2.yes+'/'+W2.n,'pcv',p.pcVotes||0,'ok',r.ok,(r.msg||'').slice(0,60),'pc',Math.round(H.pc),'ap',Math.round(H.approval*100),'q',S.DEPTS.map(d=>Math.round(H.q[d.k])).join(','));if(!r.ok)S.hallSubmit(M,H,p,true);}
const rows=[];
for(const ideo of ideos)for(const strat of strats)for(const seed of seeds){
  const M=S.newModel(Object.assign({seed},PLACES.gb())),P=Object.assign({},S.DEFAULTS);warm(M,P,36);
  S.eraStart(M,M.zones.findIndex(z=>z.id==='boston'),'boston',{diff:'normal'});const H0=M.hall;
  H0.ideo=ideo;H0.tot0=S.DEPTS.reduce((s,d)=>s+H0.spend[d.k],0);H0.pop0=M.hh.filter(h=>h.zone===H0.z).length;H0.pending=null;const seen=[];
  try{for(let i=0;i<62;i++){S.step(M,P);const h=M.hall;if(!h||h.over)break;const k=h.pending&&h.pending.kind;
    if(k==='intro')h.pending=null;
    else if(k==='scene'){if(process.env.DBG){const hh=M.hh.filter(x=>x.zone===h.z),K=['tax','schools','safety','roads','housing','jobs','env'],av={};for(const k of K)av[k]=0;for(const x of hh){const pp=S.moodParts(M,h,x);for(const k of K)av[k]+=Math.max(-0.5,Math.min(0.5,pp[k]))/hh.length;}console.log('   mood',K.map(k=>k+':'+av[k].toFixed(2)).join(' '),'park',(h.parkP||0).toFixed(2),'traf',(h.trafP||0).toFixed(2),'added',h.pulse&&h.pulse.added);const sc=S.SCENES.find(x=>x.id===h.pending.id);const i2=pick(M,h,'scene',sc?sc.ch.length:2,strat);console.log('  scene',h.pending.id,'->',sc?sc.ch[i2].l.slice(0,50):'?','ap',Math.round(h.approval*100),'q',S.DEPTS.map(d=>Math.round(h.q[d.k])).join(','));}seen.push(h.pending.id);const sc=S.SCENES.find(x=>x.id===h.pending.id);S.sceneChoose(M,h,pick(M,h,'scene',sc?sc.ch.length:2,strat));}
    else if(k==='event'){const ev=S.EVENTS.find(x=>x.id===h.pending.id);S.eventChoose(M,h,pick(M,h,'event',ev?ev.ch.length:2,strat));}
    else if(k==='budget')budget(M,h,strat);
    else if(k==='term')break;else if(k)h.pending=null;}}catch(e){console.log('ERR',ideo,strat,seed,e.stack.split('\n').slice(0,3).join(' | '));}
  const H=M.hall;const r=S.termReport(M,H);const own=H.fac[ideo];const g=r.g;
  rows.push({ideo,strat,seed,stars:r.stars,fired:!!H.over,surv:g.filter(x=>x.sec==='Keep your job').every(x=>x.ok),plat:g.filter(x=>x.sec==='Your platform').filter(x=>x.ok).length,base:Math.round(own.sup)+'/'+Math.round(own.rad),weak:(g.find(x=>x.sec==='Your weak spot')||{}).ok,pc:Math.round(H.pc),ap:Math.round(H.approval*100),conf:Math.round(H.conf*100),flight:H.flight||0,miss:g.filter(x=>!x.ok).map(x=>x.txt.slice(0,28)).join(';'),fx:seen.filter(x=>/^fx|^sg|^ds/.test(x)).join(' ')});
  const x=rows[rows.length-1];console.log([x.ideo,x.strat,x.seed,x.stars+'★',x.fired?'FIRED':'',x.surv?'surv':'out','plat'+x.plat,'base'+x.base,x.weak?'weakOK':'weakX','pc'+x.pc,'ap'+x.ap,'cf'+x.conf,'fl'+x.flight,'rent'+(M.zones[H.z].rentU/(H.W||1)/(H.rent0/(H.W0||H.W||1))).toFixed(2),'seen:'+seen.filter(x=>/^bo-/.test(x)).length+' '+seen.filter(x=>!/^bo-/.test(x)).join(',')+' over:'+(H.over?H.over.why.slice(0,60):''),'| '+x.miss].join(' '));}
