// Governor balance: each party × strategy × seed, one four-year term
const {S,PLACES}=require('../../tests/helpers.cjs');
// start the way the page does: settle in for a few years, then restart the clock (dates stamped in the warm-up shift with it)
const warm=(M,P,n)=>{n=process.env.WARM?+process.env.WARM:n;for(let i=0;i<n;i++)S.step(M,P);const T0=M.t;for(const h of M.hh)if(h.hiredT!==undefined)h.hiredT-=T0;for(const mv of M.moves||[])mv.t-=T0;for(const k in M.hist)M.hist[k]=[];M.events=[];M.marks=[];M.recession=[];M.inRec=false;M.t=0;M.filedM=[];M.cpiHist=M.cpiHist.slice(-13);};
const parties=(process.argv[2]||'dem,rep,ind,lib,dsa,biz').split(','),strats=(process.argv[3]||'believer,smart,centrist').split(','),seeds=(process.argv[4]||'4,5,6').split(',').map(Number);
const BILLS={dem:['housing','childcare','nurses'],dsa:['rentcap','freebus','counsel','childcare','housing'],rep:['taxcut'],biz:['housing','remote','taxcut'],lib:['taxcut'],ind:['training','seawall','housing']};
const snap=G=>{const o={pc:G.pc,ap:G.approval,buzz:G.buzz||0,tr:G.leg.house.trust+G.leg.senate.trust};for(const k in G.fac)o[k]=G.fac[k].sup+(G.fac[k].bump||0);return o;};
function pick(M,G,kind,n,strat){const core=S.PARTY_GOV[G.party].core;let best=0,bs=-1e9;
  for(let i=0;i<n;i++){const C=S.cloneModel(M),Gc=C.gov2,a=snap(Gc);try{kind==='scene'?S.govSceneChoose(C,Gc,i):S.govEventChoose(C,Gc,i);}catch(e){continue;}const b=snap(Gc),d={};for(const k in a)d[k]=b[k]-a[k];
    let s;if(strat==='believer')s=d[core]+d.pc*0.05;else if(strat==='smart')s=d[core]+d.ind*0.5+d.pc*0.4+d.buzz*400+d.tr*40;
    else{const fs=['dem','rep','ind','lib','dsa','biz'].map(k=>Math.abs(d[k]));s=-Math.max(...fs)+d.buzz*200+d.tr*20;}
    if(s>bs){bs=s;best=i;}}return best;}
function budget(M,G,strat){const p=S.govBase(G),d=p.d,fixed=new Set(S.ST_SPEND.filter(s=>s.fixed).map(s=>s.k)),k=G.party,soft=strat==='smart'?0.6:1;
  if(strat!=='centrist'){const add=(key,v)=>{d[key]=+(d[key]+v*soft).toFixed(2);};
    if(k==='dem'){add('ch70',1.5);add('localaid',1.5);add('masshealth',1);add('housing',3);}
    if(k==='dsa'){add('masshealth',2);add('humansvc',3);add('transport',6);add('housing',6);p.tax.surtax=Math.min(6,G.tax.surtax+(strat==='smart'?0.5:1));}
    if(k==='rep'){for(const s of S.ST_SPEND)if(!fixed.has(s.k)&&s.k!=='safety'&&s.k!=='ch70')add(s.k,-1.5);add('safety',0.5);p.tax.income=Math.max(4.5,G.tax.income-0.25);}
    if(k==='lib'){for(const s of S.ST_SPEND)if(!fixed.has(s.k))add(s.k,-3);p.tax.income=Math.max(4,G.tax.income-0.25);}
    if(k==='biz'){for(const s of S.ST_SPEND)if(!fixed.has(s.k))add(s.k,-0.5);add('housing',2);add('transport',1);p.tax.income=Math.max(4.5,G.tax.income-0.1);}
    if(k==='ind'){add('transport',2);}}
  const bill=S.legislate(M,G,p);let vet=[];
  if(strat!=='centrist'&&['rep','lib','biz'].includes(k)){const over=S.ST_SPEND.filter(s=>!s.fixed&&(bill.p.d[s.k]||0)>(p.d[s.k]||0)+0.4).sort((a,b)=>(bill.p.d[b.k]-p.d[b.k])-(bill.p.d[a.k]-p.d[a.k])).map(s=>s.k);vet=strat==='believer'?over:over.slice(0,k==='lib'?3:k==='rep'?2:1);}
  S.govSign(M,G,bill,vet);}
for(const party of parties)for(const strat of strats)for(const seed of seeds){
  const M=S.newModel(Object.assign({seed},PLACES.ma())),P=Object.assign({},S.DEFAULTS);warm(M,P,24);
  const G0=S.govStart(M,{});S.polPickGov(M,G0,party);G0.pending=null;const seen=[];
  for(const b of (strat==='centrist'?['training','nurses']:BILLS[party]))S.govFile(M,G0,b);
  try{for(let i=0;i<50;i++){S.step(M,P);const G=M.gov2;if(!G||G.over)break;const k=G.pending&&G.pending.kind;
    if(i===14||i===26)for(const b of (strat==='centrist'?[]:BILLS[party]))if(!G.policy[b])S.govFile(M,G,b);
    if(k==='scene'){seen.push(G.pending.id);const sc=S.GSCENES.find(x=>x.id===G.pending.id);S.govSceneChoose(M,G,pick(M,G,'scene',sc.ch.length,strat));}
    else if(k==='event'){const e=S.GEVENTS.find(x=>x.id===G.pending.id);S.govEventChoose(M,G,pick(M,G,'event',e.ch.length,strat));}
    else if(k==='budget')budget(M,G,strat);
    else if(k==='ninec'){if(['lib','rep'].includes(party)&&strat!=='centrist')S.gov9C(M,G,G.pending.amt);G.pending=null;}
    else if(k==='term')break;else if(k)G.pending=null;}}catch(e){console.log('ERR',party,strat,seed,e.stack.split('\n').slice(0,4).join(' | '));}
  const G=M.gov2;const r=S.polGovReport(M,G),own=G.fac[S.PARTY_GOV[party].core];
  console.log([party,strat,seed,r.stars+'★',G.over?'LOST:'+G.over.why.slice(0,50):'vote'+Math.round((G.vote||0)*100),'plat'+r.g.filter(x=>x.sec==='Your platform'&&x.ok).length,'base'+Math.round(own.sup)+'/'+Math.round(own.rad),r.g.find(x=>x.sec==='Your weak spot').ok?'weakOK':'weakX','pc'+Math.round(G.pc),'ap'+Math.round(G.approval*100),'tr'+Math.round(G.leg.house.trust*100),'fl'+(G.flight||0),'tax'+G.tax.income+'/'+G.tax.surtax,'mbta'+Math.round(G.fund*100),'un'+(G.uninsured*100).toFixed(1),'| '+r.g.filter(x=>!x.ok).map(x=>x.txt.slice(0,26)).join(';'),'| '+seen.filter(x=>/^g[pf]-/.test(x)).join(' ')].join(' '));}
