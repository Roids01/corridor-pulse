// ===== History check: replay 2019–2024 on Greater Boston and compare with what happened =====
let histRes=null,histBusy=false;
async function runHistory(){if(histBusy)return;histBusy=true;const card=$('hist-card');card.hidden=false;card.innerHTML='<h2>Check against 2019–2024</h2><p class="note">Running six years of Greater Boston, month by month…</p>';card.scrollIntoView({behavior:'smooth',block:'start'});
  const pl=PLACES.gb,ZD=GB_ZONES,tot=ZD.reduce((a,z)=>a+z.hh,0),runs=[];
  for(const seed of[5,6,7]){const P=Object.assign({},DEFAULTS);const M=newModel({sigma:pl.sigma,place:'gb',nh:pl.nh,zones:ZD,median:ZD.reduce((a,z)=>a+z.median*z.hh,0)/tot,net:'gb',renterSkew:true,seed});
    for(let i=0;i<36;i++)step(M,P);for(const k in M.hist)M.hist[k]=[];M.t=0;M.cpiHist=M.cpiHist.slice(-13);
    const u=[],inf=[];for(let k=0;k<HIST_MONTHS;k++){histApply(M,P);step(M,P);u.push(M.hist.unemp.at(-1));inf.push(M.hist.infl.at(-1));
      if(k%6===5){card.querySelector('.note').textContent='Running six years of Greater Boston, month by month… run '+(runs.length+1)+' of 3, '+(2019+Math.floor(k/12))+'.';await new Promise(r=>setTimeout(r,0));}}
    runs.push({u,inf});}
  const real=[...Array(HIST_MONTHS)].map((_,i)=>histUnemp(i+1)),sim=real.map((_,i)=>runs.reduce((a,r)=>a+r.u[i],0)/runs.length);
  const base=a=>a.slice(0,12).reduce((x,y)=>x+y,0)/12,off=base(sim)-base(real),b0=base(real),simA=sim.map(v=>v-off);
  let se=0;for(let i=0;i<HIST_MONTHS;i++)se+=(simA[i]-real[i])**2;
  const years=[2019,2020,2021,2022,2023,2024].map((y,j)=>{const s=[...Array(12)].map((_,m)=>runs.reduce((a,r)=>a+r.inf[j*12+m],0)/runs.length);return{y,real:histInfl(j*12+1),sim:s.reduce((a,b)=>a+b,0)/12,ru:real.slice(j*12,j*12+12).reduce((a,b)=>a+b,0)/12,su:simA.slice(j*12,j*12+12).reduce((a,b)=>a+b,0)/12};});
  histRes={real:real.map(v=>v-b0),sim:simA.map(v=>v-b0),off,b0,rmse:Math.sqrt(se/HIST_MONTHS),years:years.map(y=>Object.assign(y,{ru:y.ru-b0,su:y.su-b0}))};histBusy=false;renderHistory();}
function renderHistory(){const card=$('hist-card');if(!histRes){card.hidden=true;return;}card.hidden=false;const R=histRes;
  const peakR=Math.max(...R.real),peakS=Math.max(...R.sim);
  card.innerHTML='<h2>Check against 2019–2024</h2><p class="note">Greater Boston run three times from January 2019 with what actually happened: COVID-19 shutdowns in March 2020, three rounds of relief checks, extra unemployment benefits, supply shortages in 2021 and the energy shock of 2022. The simulation’s own central bank stands in for the Fed. Its normal unemployment runs about '+R.off.toFixed(1)+' points higher than Boston’s '+R.b0.toFixed(1)+'%, so the chart and table compare changes from each one’s 2019 level.</p>'+
    '<canvas class="histchart" id="hist-chart" aria-label="Change in unemployment since 2019, in percentage points: Boston metro area versus the simulation, 2019 to 2024"></canvas>'+
    '<table class="ind hist"><thead><tr><th scope="col">Year</th><th scope="col" class="num">Unemployment vs 2019, real · model</th><th scope="col" class="num">Inflation, real · model</th></tr></thead><tbody>'+
    R.years.map(y=>'<tr><th scope="row">'+y.y+'</th><td class="num">'+sgn(y.ru,1)+' · '+sgn(y.su,1)+'</td><td class="num">'+y.real.toFixed(1)+'% · '+y.sim.toFixed(1)+'%</td></tr>').join('')+'</tbody></table>'+
    '<p class="note"><b style="color:var(--ink)">How close?</b> Month to month, simulated unemployment is off by '+R.rmse.toFixed(1)+' points on average (root mean square). At the 2020 peak, unemployment was '+peakR.toFixed(0)+' points above its 2019 level in reality and '+peakS.toFixed(0)+' in the simulation. '+(()=>{const miss=R.years.filter(y=>Math.abs(y.sim-y.real)>=1.5).map(y=>y.y);return miss.length?'Inflation is furthest off in '+miss.join(', ')+'.':'Inflation stays within about a point and a half of reality every year.';})()+' A model this simple won’t match month by month; what matters is whether it gets the size and direction of big events about right.</p>'+
    '<p class="note">Real numbers: unemployment for the Boston-Cambridge-Newton metro area (BLS, via <a href="https://fred.stlouisfed.org/series/LAUMT257165000000003A" target="_blank" rel="noopener">FRED</a>), three-month averages; consumer prices for the Boston area (BLS CPI-U, via <a href="https://fred.stlouisfed.org/series/CUUSA103SA0" target="_blank" rel="noopener">FRED</a>), annual averages.</p>'+(window.__liveEcon?window.__liveEcon():'');
  drawHistChart();}
function drawHistChart(){const cv=$('hist-chart');if(!cv||!histRes)return;const r=cv.getBoundingClientRect();if(!r.width)return;const dpr=Math.min(2,window.devicePixelRatio||1);cv.width=r.width*dpr;cv.height=r.height*dpr;
  const ctx=cv.getContext&&cv.getContext('2d');if(!ctx)return;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,r.width,r.height);
  const R=histRes,n=R.real.length,padL=30,padR=78,padT=10,padB=22,W=r.width-padL-padR,H=r.height-padT-padB,hi=Math.ceil(Math.max(...R.real,...R.sim)/5)*5,lo=Math.min(0,Math.floor(Math.min(...R.sim,...R.real)));
  const X=i=>padL+i/(n-1)*W,Y=v=>padT+H-(v-lo)/(hi-lo)*H;
  ctx.font='11px "IBM Plex Sans", sans-serif';ctx.fillStyle=TOK['--muted']||'#666';ctx.strokeStyle=TOK['--grid']||'#ddd';ctx.lineWidth=1;ctx.textBaseline='middle';
  for(let v=Math.ceil(lo/5)*5;v<=hi;v+=5){ctx.beginPath();ctx.moveTo(padL,Math.round(Y(v))+0.5);ctx.lineTo(padL+W,Math.round(Y(v))+0.5);ctx.stroke();ctx.textAlign='right';ctx.fillText((v>0?'+':'')+v,padL-4,Y(v));}
  ctx.textAlign='center';ctx.textBaseline='top';for(let y=0;y<6;y++)ctx.fillText(String(2019+y),X(y*12+6),padT+H+5);
  const line=(a,col,dash,label)=>{ctx.strokeStyle=col;ctx.lineWidth=2;ctx.setLineDash(dash);ctx.beginPath();a.forEach((v,i)=>{i?ctx.lineTo(X(i),Y(v)):ctx.moveTo(X(i),Y(v));});ctx.stroke();ctx.setLineDash([]);
    ctx.fillStyle=col;ctx.textAlign='left';ctx.textBaseline='middle';ctx.font='600 11px "IBM Plex Sans", sans-serif';ctx.fillText(label,padL+W+6,Y(a[n-1])+(label==='Real'?-7:7));ctx.font='11px "IBM Plex Sans", sans-serif';};
  line(R.real,TOK['--ink']||'#222',[5,4],'Real');line(R.sim,TOK['--serA']||'#13805f',[],'Simulated');}
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('[data-history]'))runHistory();});

