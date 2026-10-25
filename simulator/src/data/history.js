// ===== 2019–2024 replay: what actually happened, and the real numbers to compare against =====
// Unemployed people in the Boston-Cambridge-Newton metro area (BLS LAUS via FRED, LAUMT251446000000004, not seasonally adjusted), Jan 2019 – Dec 2024.
const HIST_UNEMPLOYED=[93398,85157,81052,65656,73508,80611,84639,77812,68298,66644,62927,65759,84720,80456,90962,414197,365466,388079,339787,268407,247362,207384,188208,180060,
 177330,167815,154540,138179,134454,148026,141078,128535,109668,102974,90749,85760,104564,98064,89878,78926,87005,96143,97847,98304,83424,84688,79234,79468,
 94765,95882,87771,69884,83697,92286,93356,93880,83661,86690,83428,89661,102142,106632,100794,87883,100721,111437,120124,114942,98552,101854,102268,103883];
// Labor force (BLS via FRED, LAUMT251446000000006A): 2021–2024 published; 2019 and 2020 are estimates.
const HIST_LF={2019:2735000,2020:2690000,2021:2711488,2022:2741710,2023:2777511,2024:2845715};
// Consumer prices, Boston-Cambridge-Newton (BLS CPI-U via FRED, CUUSA103SA0), annual averages.
const HIST_CPI={2018:275.815,2019:281.082,2020:284.266,2021:293.521,2022:314.356,2023:326.016,2024:336.376};
// Approximate monthly effective federal funds rate, 2019–2024.
const HIST_FED=[2.40,2.40,2.41,2.42,2.39,2.38,2.40,2.13,2.04,1.83,1.55,1.55, 1.55,1.58,0.65,0.05,0.05,0.08,0.09,0.10,0.09,0.09,0.09,0.09,
 0.09,0.08,0.07,0.07,0.06,0.08,0.10,0.09,0.08,0.08,0.08,0.08, 0.08,0.08,0.20,0.33,0.77,1.21,1.68,2.33,2.56,3.08,3.78,4.10,
 4.33,4.57,4.65,4.83,5.06,5.08,5.12,5.33,5.33,5.33,5.33,5.33, 5.33,5.33,5.33,5.33,5.33,5.33,5.33,5.33,5.13,4.83,4.64,4.48];
// What happened, month by month (month 1 = January 2019). Shocks and policy changes are applied before that month runs.
const HIST_EVENTS={
 15:[['shock','covid','COVID-19 shutdowns']],
 16:[['shock','stim:0.25','First relief checks'],['P',{benefit:77},'Extra $600 a week in unemployment benefits'],['P',{remote:true},'Offices go remote; many stay hybrid']],
 20:[['P',{benefit:40},'Extra benefits end']],
 25:[['shock','stim:0.12','Second relief checks'],['P',{benefit:58},'Extra $300 a week in unemployment benefits']],
 27:[['shock','stim:0.3','Third relief checks']],
 33:[['P',{benefit:40},'Extra benefits end']],
 29:[['shock','energy:0.5','Supply shortages push prices up']],
 39:[['shock','energy:0.8','Energy prices jump after the invasion of Ukraine']]};
const HIST_MONTHS=72;
function histYear(t){return 2019+Math.floor((t-1)/12);}
function histUnemp(t){const i=t-1;if(i<0||i>=HIST_UNEMPLOYED.length)return null;const a=HIST_UNEMPLOYED.slice(Math.max(0,i-1),i+2);return a.reduce((x,y)=>x+y,0)/a.length/HIST_LF[histYear(t)]*100;}
function histInfl(t){const y=histYear(t);return HIST_CPI[y]&&HIST_CPI[y-1]?(HIST_CPI[y]/HIST_CPI[y-1]-1)*100:null;}
// apply the events due before month t+1 (the simulation's own central bank stands in for the Fed)
function histApply(M,P,log){const t=M.t+1;if(t>HIST_MONTHS)return false;P.auto=true;
  for(const[type,what,label]of HIST_EVENTS[t]||[]){if(type==='shock')applyShock(M,what);else Object.assign(P,what);if(log)log(t,type,what,label);}
  return true;}
if(typeof module!=='undefined')module.exports={HIST_UNEMPLOYED,HIST_LF,HIST_CPI,HIST_FED,HIST_EVENTS,HIST_MONTHS,histUnemp,histInfl,histApply,histYear};
