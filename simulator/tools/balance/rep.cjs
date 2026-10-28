// State House balance: each party × strategy × seed in a district, one two-year term
const {S,PLACES}=require('../../tests/helpers.cjs');
// start the way the page does: settle in for a few years, then restart the clock (dates stamped in the warm-up shift with it)
const warm=(M,P,n)=>{n=process.env.WARM?+process.env.WARM:n;for(let i=0;i<n;i++)S.step(M,P);const T0=M.t;for(const h of M.hh)if(h.hiredT!==undefined)h.hiredT-=T0;for(const mv of M.moves||[])mv.t-=T0;for(const k in M.hist)M.hist[k]=[];M.events=[];M.marks=[];M.recession=[];M.inRec=false;M.t=0;M.filedM=[];M.cpiHist=M.cpiHist.slice(-13);};
const parties=(process.argv[2]||'dem,rep,ind,lib,dsa,biz').split(','),strats=(process.argv[3]||'believer,smart,centrist').split(','),seeds=(process.argv[4]||'4,5,6').split(',').map(Number),dist=process.argv[5]||'11th Suffolk';
const CORE={dem:'dem',dsa:'dsa',biz:'biz',rep:'rep',ind:'ind',lib:'lib'};
const snap=R=>{const o={pc:R.pc,cross:R.cross||0,ap:R.repu||0,tr:R.trust,del:R.delivered};for(const k in R.fac)o[k]=R.fac[k].sup+(R.fac[k].bump||0);return o;};
function pick(M,R,n,strat){const core=CORE[R.party],dem=S.PARTY_REP[R.party].caucus==='dem';let best=0,bs=-1e9;
  for(let i=0;i<n;i++){const C=JSON.parse(JSON.stringify(R)),a=snap(C);const sv=M.rep;M.rep=C;try{S.repSceneChoose(M,C,i);}catch(e){M.rep=sv;continue;}M.rep=sv;const b=snap(C),d={};for(const k in a)d[k]=b[k]-a[k];
    let s;if(strat==='believer')s=d[core]+d.pc*0.05;
    else if(strat==='smart')s=d[core]+d.ind*0.5+d.cross*250+d.ap*150+d.tr*(dem?40:10)+d.pc*0.3+d.del*20;
    else{const fs=['dem','rep','ind','lib','dsa','biz'].map(k=>Math.abs(d[k]));s=-Math.max(...fs)+d.tr*30+d.ap*60;}
    if(s>bs){bs=s;best=i;}}return best;}
function vote(M,R,strat){const id=R.pending.id,L=S.BILL_FAC[id]||{},core=CORE[R.party],lp=(S.LEAD_POS?S.LEAD_POS[R.chamber][id]:0)||0,dv=S.districtView(M,R,id);
  if(strat==='believer')return L[core]!==undefined&&L[core]!==0?L[core]>0:lp>0;
  if(strat==='smart')return L[core]!==undefined&&Math.abs(L[core])>=0.4?L[core]>0:dv>0.5;
  return lp>0;}
for(const party of parties)for(const strat of strats)for(const seed of seeds){
  const M=S.newModel(Object.assign({seed},PLACES.ma())),P=Object.assign({},S.DEFAULTS);warm(M,P,24);while((M.t-1)%12!==0)S.step(M,P);
  const R0=S.repStart(M,{chamber:'House',district:dist});S.polPickRep(M,R0,party);R0.pending=null;const seen=[];
  try{for(let i=0;i<27;i++){S.step(M,P);const R=M.rep;if(!R||R.over)break;const k=R.pending&&R.pending.kind;
    for(const c of R.cases.filter(c=>!c.done).slice(0,2))S.repHelp(M,R,c.id);
    if(k==='scene'){seen.push(R.pending.id);const sc=S.RSCENES.find(x=>x.id===R.pending.id);S.repSceneChoose(M,R,pick(M,R,sc.ch.length,strat));}
    else if(k==='speaker'){const dem=S.PARTY_REP[R.party].caucus==='dem';S.repSpeaker(M,R,strat==='centrist'?0:dem?0:1);}
    else if(k==='committee')S.repCommittee(M,R,strat==='smart'&&R.trust>0.5?'wm':'housing');
    else if(k==='budget'){const no=(R.party==='lib'&&strat!=='centrist');S.repBudget(M,R,no?[]:S.repAmendOptions(M,R).slice(0,3).map(o=>o.id),!no);}
    else if(k==='vote')S.repVote(M,R,vote(M,R,strat));
    else if(k==='term')break;else if(k)R.pending=null;}}catch(e){console.log('ERR',party,strat,seed,e.stack.split('\n').slice(0,4).join(' | '));}
  const R=M.rep;const r=S.polRepReport(M,R),own=R.fac[CORE[R.party]];if(process.env.DBG)console.log('  votes',R.votes.map(v=>v.id+':'+(v.yes?'Y':'N')+(v.skipped?'s':'')+'/'+(S.BILL_FAC[v.id]?S.BILL_FAC[v.id][CORE[R.party]]:'-')).join(' '));
  console.log([party,strat,seed,dist,r.stars+'★',R.over?'LOST:'+R.over.why.slice(0,60):'kept','plat'+r.g.filter(x=>x.sec==='Your platform'&&x.ok).length,'base'+Math.round(own.sup)+'/'+Math.round(own.rad),'pc'+Math.round(R.pc),'ap'+Math.round(R.approval*100),'tr'+Math.round(R.trust*100),'x'+(R.cross||0).toFixed(2),'$'+R.delivered.toFixed(1),'| '+r.g.filter(x=>!x.ok).map(x=>x.txt.slice(0,26)).join(';'),'| '+seen.filter(x=>/^l[pf]-/.test(x)).join(' ')].join(' '));}
