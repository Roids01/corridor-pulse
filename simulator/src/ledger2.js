// ---- the newspapers cover what's new: forecasts, access, special education, The RIDE ----
// One headline a month at most (the papers already skip a month that has one), and each story runs once.
const lgOnce=(X,k)=>{X.lgSeen=X.lgSeen||{};if(X.lgSeen[k])return false;X.lgSeen[k]=1;return true;};
function lgCity(M,H,t){if(!H||H.over||H.access==null||typeof paper!=='function')return;
  if(H.access>=50&&lgOnce(H,'acc50'))paper(H,t,'Curb ramps reach the side streets','Getting around '+(H.name||'the city')+' is easier for wheelchair users and older residents, advocates say');
  if(H.access<30&&lgOnce(H,'acc30'))paper(H,t,'Broken sidewalks and missing ramps strand residents','Advocates for people with disabilities ask what happened to the city’s transition plan');}
function lgSchool(M,SC,t){if(!SC||SC.over||typeof scPaper!=='function')return;const mo=(t-1)%12;
  if(mo===6&&SC.cbLast&&lgOnce(SC,'cb'+Math.floor(t/12)))scPaper(SC,t,'State repays '+fmtM(SC.cbLast)+' in special-education costs','The circuit breaker covers part of last year’s out-of-district bills');
  if(SC.flags&&SC.flags.pac1==='no'&&SC.seen&&SC.seen.includes('sc2-pac3')&&lgOnce(SC,'bsea'))scPaper(SC,t,'Family wins special-education appeal against Chelsea schools','The district will pay for a private placement and the family’s lawyer');}
function lgGov(M,G,t){if(!G||G.over||G.ai||G.ride==null||typeof gpaper!=='function')return;
  if(G.ride<78&&lgOnce(G,'ride'))gpaper(G,t,'The RIDE’s late vans leave riders stranded','Paratransit on-time rate falls to '+Math.round(G.ride)+'%');
  if(G.pcaGap>25&&lgOnce(G,'pca'))gpaper(G,t,'A quarter of home-care hours go unfilled','Families say no one comes; attendants say the pay is why');
  if(G.ride>=90&&lgOnce(G,'ride90'))gpaper(G,t,'The RIDE is running on time','Riders notice the difference');}
if(typeof hallMonth==='function'){const _hmL=hallMonth;hallMonth=function(M,P,t){_hmL(M,P,t);if(M.hall&&!M.school)lgCity(M,M.hall,t);};}
if(typeof schoolMonth==='function'){const _smL=schoolMonth;schoolMonth=function(M,P,t){_smL(M,P,t);if(M.school)lgSchool(M,M.school,t);};}
if(typeof govMonth==='function'){const _gmL=govMonth;govMonth=function(M,P,t){_gmL(M,P,t);if(M.gov2)lgGov(M,M.gov2,t);};}
// a graded forecast makes the paper too
if(typeof fcGrade==='function'){const _fcg=fcGrade;fcGrade=function(M,mode){const X=FC_MODES[mode]&&FC_MODES[mode].x(M),was=X&&X.fc&&!X.fc.graded;_fcg(M,mode);if(!was||!X.fc.graded)return;const f=X.fc,good=f.hit>=f.rows.length-1,bad=f.hit<=1;if(!good&&!bad)return;
  const head=(good?'Six months on, the '+f.title.toLowerCase()+'’s forecast held up':'The '+f.title.toLowerCase()+'’s forecast missed badly'),sub=f.hit+' of '+f.rows.length+' numbers landed in range';
  if(mode==='city'&&typeof paper==='function')paper(X,M.t,head,sub);else if(mode==='gov'&&typeof gpaper==='function')gpaper(X,M.t,head,sub);else if(mode==='rep'&&typeof rpaper==='function')rpaper(X,M.t,head,sub);else if(mode==='school'&&typeof scPaper==='function')scPaper(X,M.t,head,sub);};}
