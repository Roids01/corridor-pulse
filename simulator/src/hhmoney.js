// ---- a household's month in dollars, and what a budget did to the households you follow ----
function hhMonth(M,h){if(!h||h.bSp===undefined)return null;const th=Math.max(0,(h.gross||0)-(h.bTx||0)),home=(h.bRt||0)+(h.bHo||0);
  const rows=[['Housing',home,h.renter?(h.dbl?'their share of another family’s rent':h.sub?'subsidized rent':'rent'):h.bHo?'mortgage':'owned outright'],['Childcare',h.bCc||0,''],['Getting around',h.bFa||0,'fares and tolls'],['Food and everything else',h.bSp||0,'']];
  const out=rows.reduce((a,r)=>a+r[1],0);return{th,rows,out,left:th-out};}
function hhMonthHTML(M,h){const m=hhMonth(M,h);if(!m)return'';const tot=Math.max(m.th,m.out,0.0001),pct=v=>Math.max(0,Math.min(100,v/tot*100)).toFixed(1);
  const cls=['hm-h','hm-c','hm-t','hm-s'];
  return'<div class="hm" aria-label="Their month in dollars"><div class="hm-k">Their month</div><div class="hm-bar" aria-hidden="true">'+m.rows.map((r,i)=>r[1]>0?'<i class="'+cls[i]+'" style="width:'+pct(r[1])+'%"></i>':'').join('')+(m.left>0?'<i class="hm-l" style="width:'+pct(m.left)+'%"></i>':'')+'</div>'+
    '<dl><dt>Take-home pay'+(h.emp===null?(h.ret?' (retirement income)':' (benefits)'):'')+'</dt><dd>'+usd(M,m.th)+'</dd>'+m.rows.filter(r=>r[1]>0).map((r,i)=>'<dt><span class="hm-sw '+cls[m.rows.indexOf(r)]+'"></span>'+r[0]+(r[2]?' <small>'+esc(r[2])+'</small>':'')+'</dt><dd>−'+usd(M,r[1])+'</dd>').join('')+
    '<dt class="hm-tot">'+(m.left>=0?'Left over':'Short, from savings')+'</dt><dd class="hm-tot '+(m.left>=0?'pos':'neg')+'">'+(m.left>=0?'':'−')+usd(M,m.left)+'</dd></dl>'+
    ((h.savings||0)>0&&m.out>0?'<p class="note hm-n">Savings would cover about '+Math.max(0,Math.round(h.savings/m.out))+' month'+(Math.round(h.savings/m.out)===1?'':'s')+' of these costs.</p>':'<p class="note hm-n">No savings to fall back on.</p>')+'</div>';}
// snapshot the followed households when a budget passes; the people tab shows then → now
function hhSnap(M,X){if(!X||!X.res)return;const idx=new Map();for(const h of M.hh)idx.set(h.uid,h);
  X.hhSnap={t:M.t,rows:X.res.filter(r=>r.here!==false).map(r=>{const h=idx.get(r.uid),m=hhMonth(M,h);return m?{uid:r.uid,name:r.name,left:m.left,th:m.th,home:m.rows[0][1],emp:h.emp!==null,zone:h.zone}:null;}).filter(Boolean)};}
function hhAfterHTML(M,X,what){const S=X&&X.hhSnap;if(!S||M.t-S.t<3)return'';const idx=new Map();for(const h of M.hh)idx.set(h.uid,h);const mo=M.t-S.t;
  const rows=S.rows.map(o=>{const h=idx.get(o.uid);if(!h||h.zone!==o.zone)return'<li><b>'+esc(o.name)+'</b><span class="chal-meta">moved away</span></li>';const m=hhMonth(M,h);if(!m)return'';const d=m.left-o.left,why=[];
    if(o.emp&&h.emp===null)why.push('lost a job');else if(!o.emp&&h.emp!==null)why.push('found work');else if(Math.abs(m.th-o.th)>=Math.max(0.0001,Math.abs(o.th)*0.04))why.push('pay '+(m.th>o.th?'up':'down')+' '+usd(M,Math.abs(m.th-o.th)));
    if(Math.abs(m.rows[0][1]-o.home)>=Math.max(0.0001,o.home*0.03))why.push((h.renter?'rent':'housing')+' '+(m.rows[0][1]>o.home?'up':'down')+' '+usd(M,Math.abs(m.rows[0][1]-o.home)));
    const small=Math.abs(d)<Math.max(0.0001,Math.abs(o.th)*0.01);
    return'<li><b>'+esc(o.name)+'</b><span class="ha-d '+(small?'':d>0?'pos':'neg')+'">'+(small?'about the same':(d>0?'+':'−')+usd(M,Math.abs(d))+' a month')+'</span>'+(why.length?'<span class="chal-meta">'+esc(why.join(' · '))+'</span>':'')+'</li>';}).join('');
  return rows?'<div class="hh-after"><h4>Since '+esc(what)+' <span>'+mo+' months on</span></h4><p class="note">What each household you follow has left at the end of the month, then and now. Your budget is one cause among many: jobs, rents and prices move on their own.</p><ul>'+rows+'</ul></div>':'';}
// take the snapshot whenever a budget is final, in every job
if(typeof hallSubmit==='function'){const f=hallSubmit;hallSubmit=function(M,H){const r=f.apply(this,arguments);try{hhSnap(M,H);}catch(e){}return r;};}
if(typeof govSign==='function'){const f=govSign;govSign=function(M,G){const r=f.apply(this,arguments);try{hhSnap(M,G);}catch(e){}return r;};}
if(typeof repBudget==='function'){const f=repBudget;repBudget=function(M,R){const r=f.apply(this,arguments);try{hhSnap(M,R);}catch(e){}return r;};}
if(typeof scSubmit==='function'){const f=scSubmit;scSubmit=function(M,SC){const r=f.apply(this,arguments);try{hhSnap(M,SC);}catch(e){}return r;};}
