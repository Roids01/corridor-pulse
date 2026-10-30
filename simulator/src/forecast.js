// ---- forecasts: a staffer plays the next six months forward on copies of your game and writes you a memo ----
// The runs are honest; the memo is only as good as the person writing it. A strong staffer gives a fair range,
// a struggling one gives a narrow range, sure of itself and pointed the wrong way. Six months later you see how it did.
const FC_H=6;// months ahead
const fcUnemp=(M,f)=>{let n=0,u=0;for(const h of M.hh){if(h.ret||!f(h))continue;n++;if(h.emp===null)u++;}return n?u/n*100:0;};
const fcRent=(M,f)=>{if(!M.zones)return 0;const c=new Array(M.zones.length).fill(0);for(const h of M.hh)if(h.zone>=0&&f(h))c[h.zone]++;let w=0,s=0;M.zones.forEach((z,i)=>{if(c[i]&&z.rentU){w+=c[i];s+=c[i]*z.rentU;}});return w?s/w:0;};
const fcBn=v=>'$'+(+v).toFixed(1)+' billion';
const FC_MODES={
  city:{x:M=>M.hall,who:'finance',area:X=>h=>h.zone===X.z,where:X=>X.name||'the city',
    m:[{k:'ap',l:'Approval',g:(M,X)=>X.approval*100,f:v=>Math.round(v)+'%',sc:6},
       {k:'un',l:'Unemployment, region',g:M=>fcUnemp(M,()=>true),f:v=>v.toFixed(1)+'%',sc:0.8},
       {k:'rent',l:'Rents',g:(M,X)=>M.zones[X.z].rentU,f:null,sc:2,pct:1},
       {k:'cash',l:'Reserves',g:(M,X)=>X.reserves||0,f:v=>typeof fmtM==='function'?fmtM(v):'$'+v.toFixed(1)+'M',sc:0.15,rel:1}]},
  gov:{x:M=>M.gov2,who:'anf',area:()=>()=>true,where:()=>'Massachusetts',
    m:[{k:'ap',l:'Approval',g:(M,X)=>X.approval*100,f:v=>Math.round(v)+'%',sc:6},
       {k:'un',l:'Unemployment',g:M=>fcUnemp(M,()=>true),f:v=>v.toFixed(1)+'%',sc:0.8},
       {k:'rent',l:'Rents',g:M=>fcRent(M,()=>true),f:null,sc:2,pct:1},
       {k:'cash',l:'Rainy day fund',g:(M,X)=>X.rainy||0,f:fcBn,sc:0.15,rel:1}]},
  school:{x:M=>M.school,who:'bm',area:()=>()=>true,where:()=>'the schools',
    m:[{k:'ap',l:'Approval',g:(M,X)=>X.approval*100,f:v=>Math.round(v)+'%',sc:6},
       {k:'ach',l:'Students meeting expectations',g:(M,X)=>X.ach,f:v=>v.toFixed(1)+'%',sc:1.2},
       {k:'abs',l:'Chronically absent',g:(M,X)=>X.absent,f:v=>v.toFixed(1)+'%',sc:1.2},
       {k:'bus',l:'Buses on time',g:(M,X)=>X.onTime,f:v=>Math.round(v)+'%',sc:3}]},
  rep:{x:M=>M.rep,who:'cos',area:()=>()=>true,where:()=>'the district',
    m:[{k:'ap',l:'District approval',g:(M,X)=>X.approval*100,f:v=>Math.round(v)+'%',sc:6},
       {k:'tr',l:'Leadership’s trust',g:(M,X)=>(X.trust||0)*100,f:v=>Math.round(v)+'/100',sc:6},
       {k:'un',l:'Unemployment, statewide',g:M=>fcUnemp(M,()=>true),f:v=>v.toFixed(1)+'%',sc:0.8},
       {k:'rent',l:'Rents, statewide',g:M=>fcRent(M,()=>true),f:null,sc:2,pct:1}]}};
const fcModeOf=M=>M.school?'school':M.hall?'city':M.gov2&&!M.gov2.ai?'gov':M.rep?'rep':null;
const fcVals=(M,mode)=>{const C=FC_MODES[mode],X=C.x(M),o={};for(const m of C.m){const v=m.g(M,X);o[m.k]=isFinite(v)?v:0;}return o;};
function fcWho(X,mode){const s=(X.staff||[]).find(p=>p.k===FC_MODES[mode].who);if(!s||s.vacant)return{name:'An acting deputy',title:'filling in',skill:0.42,uid:1,vac:1};return{name:s.name,title:s.title,skill:s.skill,uid:s.uid};}
// a job runs one copy forward one month per call, so the page never freezes
function fcStart(M,P,mode,runs){return{mode,t:M.t,runs:runs||3,i:0,m:0,C:null,P:Object.assign({},P),out:[],now:fcVals(M,mode)};}
function fcTick(job,M){const C=FC_MODES[job.mode];if(job.i>=job.runs)return true;const prev=typeof CUR!=='undefined'?CUR:null;
  try{if(!job.C){job.C=cloneModel(M);const k=job.i+1;job.C.seed=(job.C.seed^Math.imul(k,0x9E3779B1))|0;const X=C.x(job.C);if(X){X.seed=(X.seed^Math.imul(k,0x85EBCA6B))|0;}job.m=0;}
    const X=C.x(job.C);if(X&&!X.over){step(job.C,job.P);const X2=C.x(job.C);if(X2)X2.pending=null;}job.m++;
    if(job.m>=FC_H||!X||X.over){job.out.push(fcVals(job.C,job.mode));job.C=null;job.i++;}}
  finally{if(prev)CUR=prev;}return job.i>=job.runs;}
// turn the runs into the memo the staffer would actually write
function fcMemo(job,M){const C=FC_MODES[job.mode],X=C.x(M),w=fcWho(X,job.mode),s=w.skill,rows=[];
  C.m.forEach((m,j)=>{const now=job.now[m.k];let vs=job.out.map(o=>o[m.k]);if(m.pct)vs=vs.map(v=>now?(v/now-1)*100:0);vs.sort((a,b)=>a-b);
    const mid=vs[Math.floor(vs.length/2)],half=Math.max((vs[vs.length-1]-vs[0])/2,m.rel?Math.abs(now)*0.05+0.2:m.sc*0.45);
    const dir=(hu(w.uid+M.t,j+11)<0.5?-1:1),bias=(1-s)*dir*(m.rel?Math.abs(now)*m.sc+0.5:m.sc)*(s<0.5?1.3:0.6);
    const wid=s>=0.7?1.3:s>=0.5?1:0.45,c=mid+bias;rows.push({k:m.k,lo:c-half*wid,hi:c+half*wid,now:m.pct?0:now,lo0:vs[0],hi0:vs[vs.length-1]});});
  return{t:M.t,h:FC_H,name:w.name,title:w.title,skill:s,vac:w.vac,rows,base:job.now};}
// six months on: how did it do?
function fcGrade(M,mode){const C=FC_MODES[mode],X=C.x(M);if(!X||!X.fc||X.fc.graded||M.t<X.fc.t+X.fc.h)return;const f=X.fc,v=fcVals(M,mode);let hit=0;
  f.rows.forEach(r=>{const m=C.m.find(x=>x.k===r.k);let a=v[r.k];if(m&&m.pct)a=f.base[r.k]?(a/f.base[r.k]-1)*100:0;r.act=a;r.ok=a>=r.lo&&a<=r.hi;if(r.ok)hit++;});
  f.graded=M.t;f.hit=hit;(X.fcLog=X.fcLog||[]).push({t:f.t,name:f.name,hit,n:f.rows.length});if(X.fcLog.length>8)X.fcLog.shift();
  if(typeof hallNote==='function'&&mode==='city')hallNote(X,M.t,f.name+'’s forecast from six months ago: '+hit+' of '+f.rows.length+' numbers landed in range.',hit>=f.rows.length-1?'good':hit<=1?'bad':'');}
if(typeof hallMonth==='function'){const _hm=hallMonth;hallMonth=function(M,P,t){_hm(M,P,t);if(M.hall&&!M.school)fcGrade(M,'city');};}
if(typeof govMonth==='function'){const _gm=govMonth;govMonth=function(M,P,t){_gm(M,P,t);fcGrade(M,'gov');};}
if(typeof schoolMonth==='function'){const _scm=schoolMonth;schoolMonth=function(M,P,t){_scm(M,P,t);if(M.school)fcGrade(M,'school');};}
if(typeof repMonth==='function'){const _rm=repMonth;repMonth=function(M,P,t){_rm(M,P,t);fcGrade(M,'rep');};}
// ---- the panel ----
let FC_JOB=null;
const fcPhrase=(s,vac)=>vac?'“The director’s chair is empty, so this is my best guess. Take it with a grain of salt.”':s>=0.7?'“Here’s my honest read if nothing changes. Where I’m unsure, the range is wide.”':s>=0.5?'“If we hold today’s policies, this is what I expect.”':'“I ran the numbers myself. I’m confident in these.”';
function fcFmt(m,v){return m.pct?(v>=0?'+':'')+v.toFixed(1)+'%':m.f(v);}
function fcHTML(M,X,mode){if(!FC_MODES[mode]||!X||X.over)return'';const C=FC_MODES[mode],w=fcWho(X,mode),f=X.fc,busy=FC_JOB&&FC_JOB.mode===mode;
  let h='<div class="fc"><h3>Six-month outlook</h3>';
  const asked=f&&f.t===M.t;
  if(busy)h+='<p class="note">'+w.name+' is running the numbers… <span class="fc-prog">'+Math.round(FC_JOB.i/FC_JOB.runs*100)+'%</span></p>';
  else if(!asked)h+='<p class="note">Ask '+w.name+' ('+w.title.toLowerCase()+') to play the next six months forward a few times, holding today’s policies. How much to trust the memo depends on who writes it.</p><button data-fc="'+mode+'">Ask for a forecast</button>';
  if(f&&!f.graded&&!busy){const mo=f.t===M.t?'This month':(M.t-f.t)+' month'+(M.t-f.t>1?'s':'')+' ago';
    h+='<div class="fc-memo"><div class="fc-from">'+mo+', from <b>'+f.name+'</b>, '+f.title.toLowerCase()+'</div><p>'+fcPhrase(f.skill,f.vac)+'</p><table class="fc-t"><tbody>';
    f.rows.forEach(r=>{const m=C.m.find(x=>x.k===r.k);if(!m)return;const lo=Math.min(r.lo,r.now,r.hi),hi=Math.max(r.lo,r.now,r.hi),pad=(hi-lo)*0.15||1,a=lo-pad,b=hi+pad,x=v=>((v-a)/(b-a)*100).toFixed(1);
      h+='<tr><th>'+m.l+'</th><td>'+(m.pct?'now':fcFmt(m,r.now))+' → <b>'+fcFmt(m,r.lo)+' to '+fcFmt(m,r.hi)+'</b><div class="fc-bar" aria-hidden="true"><span class="fc-band" style="left:'+x(r.lo)+'%;width:'+Math.max(1.5,x(r.hi)-x(r.lo))+'%"></span><span class="fc-now" style="left:'+x(r.now)+'%"></span></div></td></tr>';});
    h+='</tbody></table><p class="note">Six months out. It can’t see storms, scandals, or what you decide next.</p></div>';}
  if(f&&f.graded){h+='<div class="fc-memo"><div class="fc-from">Last forecast, from '+f.name+': <b>'+f.hit+' of '+f.rows.length+'</b> landed in range</div><table class="fc-t"><tbody>';
    f.rows.forEach(r=>{const m=C.m.find(x=>x.k===r.k);if(!m)return;h+='<tr><th>'+m.l+'</th><td>said '+fcFmt(m,r.lo)+' to '+fcFmt(m,r.hi)+'; came in at <b>'+fcFmt(m,r.act)+'</b> '+(r.ok?'<span class="stamp ok">In range</span>':'<span class="stamp bad">Missed</span>')+'</td></tr>';});
    h+='</tbody></table></div>';}
  const lg=(X.fcLog||[]).filter(x=>x.t!==(f&&f.t));if(lg.length)h+='<p class="note">Track record: '+lg.slice(-4).map(x=>x.name.split(' ')[0]+' '+x.hit+'/'+x.n).join(', ')+'.</p>';
  return h+'</div>';}
function fcRerender(mode){if(mode==='city'&&typeof renderHall==='function')renderHall();else if(mode==='gov'&&typeof renderGov==='function')renderGov();else if(mode==='rep'&&typeof renderRep==='function')renderRep();else if(mode==='school'&&typeof renderHall==='function')renderHall();}
if(typeof document!=='undefined')document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-fc]');if(!b||FC_JOB||typeof A==='undefined'||!A||!A.M)return;
  const mode=b.dataset.fc,M=A.M;FC_JOB=fcStart(M,A.P,mode,2);fcRerender(mode);
  const run=()=>{const job=FC_JOB;if(!job)return;if(A.M!==M||M.t!==job.t){FC_JOB=null;fcRerender(mode);return;}// the month moved on: drop it
    const t0=Date.now();let done=false;while(!done&&Date.now()-t0<40)done=fcTick(job,M);
    if(done){const X=FC_MODES[mode].x(M);if(X)X.fc=fcMemo(job,M);FC_JOB=null;fcRerender(mode);return;}
    const p=document.querySelector('.fc-prog');if(p)p.textContent=Math.round((job.i+job.m/FC_H)/job.runs*100)+'%';setTimeout(run,0);};
  setTimeout(run,30);});
if(typeof module!=='undefined'&&module.exports)Object.assign(module.exports,{fcStart,fcTick,fcMemo,fcGrade,fcVals,fcHTML,FC_MODES,fcModeOf});
