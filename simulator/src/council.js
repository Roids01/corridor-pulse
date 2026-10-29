// The council up close: where each councillor comes from, what they want for their district, how they vote and why,
// the orders they file, and the January race for council president. Everyone here is invented.

// Chelsea's districts follow the city's 2021 redistricting map (Chelsea Record, November 18, 2021); the names are the neighborhoods each district mostly covers
const DIST_WHERE={chelsea:['Prattville','Cottage Hill','Powderhorn Hill and Eastern Avenue','Bellingham Square','Shurtleff Street','Marginal Street and the creek','Chelsea Square and the Box District','Admiral’s Hill and Carter Street'],
  boston:['East Boston and Charlestown','Downtown and South Boston','Dorchester','Mattapan','Hyde Park and Roslindale','Jamaica Plain and West Roxbury','Roxbury','Back Bay and the Fenway','Allston-Brighton']};
function distWhere(H,b){const m=/^District (\d+)/.exec(b.seat||'');if(!m)return'';const L=DIST_WHERE[H.id];return L?L[(+m[1]-1)%L.length]:'';}
function aldermen(H){return H.era==='1973'||H.era==='1991';}
function cTitle(H){return aldermen(H)?'Alderman':H.F.board==='council'?'Councillor':'Board member';}
function presTitle(H){return aldermen(H)?'Board president':H.F.board==='council'?'Council president':'Chair';}
// the council features run where there is a council or board of aldermen that votes on the budget
function councilOn(H){return!!(H&&H.board&&H.board.length>=5&&H.era!=='1908'&&(H.F.board==='council'||aldermen(H))&&!(H.F.leg==='otm'||H.F.leg==='rtm'));}

// ---- what each councillor wants for their district ----
const AGENDA={
  roads:['works','a new signal and crosswalk by the school {in}','safer crosswalks by every school','a crosswalk by the school',0.25],
  schools:['schools','an after-school program at the school {in}','after-school programs in every elementary school','an after-school program',0.3],
  safety:['safety','a walking beat and brighter streetlights around {w}','brighter streetlights on the main streets','a walking beat and streetlights',0.25],
  housing:['housing','a tenant-help clinic {in}','a citywide tenant-help clinic','a tenant-help clinic',0.2],
  jobs:['admin','summer jobs for teenagers from {w}','a summer jobs program for teenagers','summer jobs for teenagers',0.2],
  env:['works','street trees and a pocket park {in}','a thousand new street trees','trees and a pocket park',0.3],
  tax:['admin','a program letting seniors {in} work off part of their tax bill','a program letting seniors work off part of their tax bill','a senior tax work-off program',0.1]};
function cAgenda(H,b){if(b.agenda&&b.agenda.v===2)return b.agenda;let hsh=0;for(const ch of b.name+b.seat)hsh=(hsh*31+ch.charCodeAt(0))>>>0;
  const top=MOOD_K.slice().sort((a,c)=>b.w[c]-b.w[a]),used=H.board.filter(x=>x!==b&&x.agenda).map(x=>x.agenda.topic);// one of their top three concerns, and not what everyone else is asking for
  const k=top.slice(0,4).find(x=>!used.includes(x))||top[hsh%2],A=AGENDA[k]||AGENDA.roads,w=distWhere(H,b);
  b.agenda={v:2,topic:k,k:A[0],what:w?A[1].replace('{in}',(/Street|Avenue|Broadway/.test(w)?'on ':'in ')+w).replace('{w}',w):A[2],short:A[3],amt:+(A[4]*(H.gscale||1)).toFixed(3),done:false,asked:-99};return b.agenda;}

// ---- votes on your budgets, and who votes with whom ----
function cRecord(b){const r=b.rec||[];return{n:r.length,yes:r.filter(x=>x).length};}
function cAllies(H,b){return H.board.filter(x=>x!==b&&(b.fac&&x.fac===b.fac||b.tie&&x.tie===b.tie)).slice(0,2).map(x=>x.name);}

// ---- the roll call: each councillor's vote and the biggest reason for it ----
const VTOPIC={tax:'tax bills',schools:'schools',safety:'police and fire',roads:'streets',housing:'rents and housing',jobs:'jobs',env:'air and parks'};
function cWhy(H,x){const b=x.b,P=x.P||{},yes=x.s>-0.05,sg=yes?1:-1;if(x.won)return'Won over with political capital';if(x.protest)return'A protest vote: '+(distWhere(H,b)||(seatWhole(H,b)?'the '+seatWhole(H,b):'their district'))+' is unhappy, and the budget passes anyway'+(H.elecSoon?'; there’s an election in November':'');
  const deal=(H._draft&&H._draft.deals||[]).find(d=>d.who===b.name);if(yes&&P.deal>0&&deal)return'You promised '+deal.what;
  const c=[];const w=distWhere(H,b)||(/^District/.test(b.seat)?'Their district':'The city');
  let bk=null,bv=0;for(const k in P.dist||{})if(P.dist[k]*sg>bv){bv=P.dist[k]*sg;bk=k;}
  if(bk)c.push([bv,(yes?w+' comes out ahead on ':w+' loses on ')+VTOPIC[bk]+((H.sal||{})[bk]>0?' (raised at the hearing)':'')]);
  if(P.org&&b.tie){const o=orgDef(H,b.tie);const on=o.name||'Their group',pl=/s$/.test(on);c.push([P.org*sg,yes?on+' got what '+(pl?'they':'it')+' asked for':on+(pl?'’':'’s')+' ask isn’t in it']);}
  if(P.mem){const m=(b.mem||[]).find(m=>m.kind==='grudge'||m.kind==='favor');if(m)c.push([P.mem*sg,(yes?'Remembers: ':'Still sore: ')+m.txt.replace(/^You /,'you ')]);}
  if(P.fis)c.push([P.fis*sg,yes?(b.fis>0?'A fiscal hawk who likes the restraint':'Likes the investment'):(b.fis>0?'Too much spending for a fiscal hawk':'Wants the city to invest more')]);
  if(P.fac&&b.fac&&typeof facShort==='function')c.push([P.fac*sg,yes?facShort(b.fac)+' voters are with you':facShort(b.fac)+' voters are angry at City Hall']);
  if(P.trust)c.push([P.trust*sg*0.35,yes?'Trusts you':'Doesn’t trust you']);
  if(P.pres)c.push([P.pres*sg,'Goes along with the '+presTitle(H).toLowerCase()]);
  if(P.elec)c.push([P.elec*sg,'Worried about re-election']);
  if(P.draw)c.push([P.draw*sg,'Doesn’t like draining reserves']);
  if(P.policy)c.push([P.policy*sg,yes?'Likes the tax and zoning changes':'Dislikes the tax and zoning changes']);
  c.sort((a,z)=>z[0]-a[0]);return c.length&&c[0][0]>0.005?c[0][1]:yes?'Councils pass most budgets':'Not convinced';}
function cRoll(H,W,p){if(!W||!W.members||!W.members.length)return[];H._draft=p;const out=W.members.map(x=>({name:x.b.name,seat:x.b.seat,yes:x.s>-0.05,why:cWhy(H,x),pres:x.b===presOf(H)}));H._draft=null;return out;}
function cAfterVote(M,H,W,p){if(!councilOn(H)||!W||!W.members)return;const roll=cRoll(H,W,p);for(const x of W.members){(x.b.rec=x.b.rec||[]).push(x.s>-0.05);if(x.b.rec.length>8)x.b.rec.shift();}return roll;}

// ---- orders: a councillor asks for something for their district ----
function orderWho(H){return H.order&&H.board.find(b=>b.name===H.order.name)||H.board[0];}
function orderPrep(M,H){let best=null,bs=-1e9;for(const b of H.board){const A=cAgenda(H,b);if(A.done||M.t-A.asked<18)continue;const s=(b.mood<-0.03?0.6:0)+(1-b.trust)+cRnd(H)*0.8;if(s>bs){bs=s;best=b;}}
  if(!best)return false;H.order={name:best.name};H.lastOrder=M.t;cAgenda(H,best).asked=M.t;return true;}
function orderLine(M,H,b){const r=cRecord(b);const A0=cAgenda(H,b),again=A0.n>0;A0.n=(A0.n||0)+1;const W=seatWhole(H,b),L=again?(W?'“I asked for this before. People all over the '+W+' haven’t stopped asking, so neither have I.”':'“I asked for this before. My district hasn’t stopped asking, so neither have I.”'):b.mood<-0.05?(W?'“I hear it in every neighborhood: people feel forgotten. This is how you show them they aren’t.”':'“People in my district feel forgotten. This is how you show them they aren’t.”'):b.trust>0.65?(W?'“You’ve been fair with me, and the whole '+W+' elected me. This is the one thing voters keep asking me about.”':'“You’ve been fair with my district. This is the one thing they keep asking me about.”'):(W?'“It isn’t a big ask. It comes up at every community meeting I go to, in every part of the '+W+'.”':'“It isn’t a big ask. It’s the thing my neighbors bring up at every coffee hour.”');
  return L+' '+cTitle(H)+' '+b.name+' ('+b.seat+') has filed an order asking the '+H.role.title+' for '+cAgenda(H,b).what+'. It would cost about '+fmtM(cAgenda(H,b).amt)+'.'+(r.n?' They voted '+(b.rec[b.rec.length-1]?'for':'against')+' your last budget.':'')+(b.trust<0.4?' They don’t trust you much.':'');}
function cBoost(M,H,b){(H.dBoost=H.dBoost||[]).push({i:/^District/.test(b.seat)?b.i:-1,t:M.t,what:cAgenda(H,b).short,name:b.name});}
function orderDo(M,H){const b=orderWho(H),A=cAgenda(H,b);fxRes(H,A.amt);cBoost(M,H,b);A.done=true;A.doneT=M.t;b.trust=clampv(b.trust+0.12,0,1);remember(b,M.t,'favor','You delivered '+A.short);H.q[A.k]=Math.min(98,H.q[A.k]+0.8);fxBuzz(H,0.01);if(typeof facBump==='function'&&b.fac)facBump(H,b.fac,1);
  paperTop(H,M.t,hcapC(A.short)+' for '+(distWhere(H,b)||H.name),'The city will pay for '+cTitle(H).toLowerCase()+' '+b.name+'’s order this year.');}
function orderPromise(M,H){const b=orderWho(H),A=cAgenda(H,b);b.trust=clampv(b.trust+0.03,0,1);remember(b,M.t,'promise','You promised '+A.short+' in next year’s budget');(H.orderDue=H.orderDue||[]).push({name:b.name,t:M.t});}
function orderNo(M,H){const b=orderWho(H),A=cAgenda(H,b);b.trust=clampv(b.trust-0.06,0,1);remember(b,M.t,b.trust<0.5?'grudge':'note','You turned down their order for '+A.short);/* a councillor who trusts you takes no for an answer, this once */if(typeof facBump==='function'&&b.fac)facBump(H,b.fac,-1);}
function paperTop(H,t,head,sub){if(!H.paper)return;H.paper=H.paper.filter(p=>p.t!==t);paper(H,t,head,sub);}
const hcapC=s=>s?s[0].toUpperCase()+s.slice(1):s;
// a promised order is kept if next year's budget funds the department it belongs to at level service or better
function councilAdopted(M,H,p,log){const due=H.orderDue||[];H.orderDue=[];for(const o of due){const b=H.board.find(x=>x.name===o.name);if(!b)continue;const A=cAgenda(H,b),D=DEPTS.find(d=>d.k===A.k);
  if(D&&(p.d[A.k]||0)>=D.g*100-0.01){fxRes(H,A.amt);cBoost(M,H,b);A.done=true;A.doneT=M.t;b.trust=clampv(b.trust+0.08,0,1);remember(b,M.t,'favor','You kept your promise: '+A.short);log.push('The budget includes '+A.short+' for '+cTitle(H).toLowerCase()+' '+b.name+'.');}
  else{b.trust=clampv(b.trust-0.15,0,1);remember(b,M.t,'grudge','You broke your promise: '+A.short);hallNote(H,M.t,cTitle(H)+' '+b.name+' says the budget broke your promise of '+A.short+'.','bad');}}}

// ---- January: the council picks its president ----
function presPrep(M,H){const inc=presOf(H);let best=null,bs=-1e9;for(const b of H.board){if(b===inc)continue;const al=H.board.filter(x=>x!==b&&x.fac&&x.fac===b.fac).length;const s=al*0.5+(b.fac!==inc.fac?0.4:0)+(b.mood<-0.03?0.3:0)+cRnd(H)*1.2;if(s>bs){bs=s;best=b;}}
  H.race={a:inc.name,b:best.name};}
function presVotes(M,H,back){const A=H.board.find(b=>b.name===H.race.a),B=H.board.find(b=>b.name===H.race.b);let va=0,vb=0;
  for(const m of H.board){if(m===A){va++;continue;}if(m===B){vb++;continue;}
    let s=0.25;// a sitting president starts ahead
    if(m.fac&&m.fac===A.fac)s+=0.8;if(m.fac&&m.fac===B.fac)s-=0.8;if(m.tie&&m.tie===A.tie)s+=0.4;if(m.tie&&m.tie===B.tie)s-=0.4;s+=(cRnd(H)-0.5)*1.2;
    if(back===A)s+=(m.trust-0.45)*1.8;if(back===B)s-=(m.trust-0.45)*1.8;if(s>0)va++;else vb++;}
  return{A,B,va,vb};}
function presResolve(M,H,i){if(!H.race)return;const A0=H.board.find(b=>b.name===H.race.a),B0=H.board.find(b=>b.name===H.race.b);if(!A0||!B0){H.race=null;return;}
  const back=i===0?A0:i===1?B0:null;if(back)H.pc=Math.max(0,(H.pc||0)-3);const{A,B,va,vb}=presVotes(M,H,back),win=va>=vb?A:B,lose=win===A?B:A,hi=Math.max(va,vb),lo=Math.min(va,vb);
  H.pres=H.board.indexOf(win);H.presT=M.t;const T=presTitle(H).toLowerCase();
  if(back===win){win.trust=clampv(win.trust+0.12,0,1);remember(win,M.t,'favor','You backed them for '+T);lose.trust=clampv(lose.trust-0.1,0,1);remember(lose,M.t,'grudge','You worked against them for '+T);}
  else if(back){win.trust=clampv(win.trust-0.12,0,1);remember(win,M.t,'grudge','You backed their rival for '+T);lose.trust=clampv(lose.trust+0.04,0,1);}
  hallNote(H,M.t,win.name+' ('+win.seat+') was elected '+T+', '+hi+' votes to '+lo+(win===A?'.':', unseating '+A.name+'.')+(back?(back===win?' Your side won.':' Your side lost.'):''),back&&back!==win?'warn':'info');
  paperTop(H,M.t,win.name+(win===A?' keeps the gavel':' takes the gavel'),hcapC(T)+' vote, '+hi+' to '+lo+(win===A?'':'; '+A.name+' is out')+'.');H.race=null;}
function councilMonth(M,H,t){if(!councilOn(H))return;const mo=(t-1)%12,yr=Math.floor((t-1)/12);if(H.pres===undefined)H.pres=0;
  if(H.presY===yr||M.t-H.t0<10)return;
  if(mo<=1&&!H.pending){H.presY=yr;presPrep(M,H);H.pending={kind:'event',id:'pres',t};}
  else if(mo===2){H.presY=yr;presPrep(M,H);presResolve(M,H,2);}}// the council goes ahead without you
// orders come in every half year or so, outside budget season, in months the story leaves free (called after storyMonth)
function orderMonth(M,H,t){if(!councilOn(H)||H.pending||H.over)return;const mo=(t-1)%12;if(mo>=3&&mo<=5||M.t-H.t0<5||M.t-(H.lastOrder||H.t0)<8||cRnd(H)>0.6)return;
  if(orderPrep(M,H)){H.pending={kind:'event',id:'order',t};H.lastEvent=t;}}

// ---- both stories run through City Hall's events ----
EVENTS.push(
  {id:'order',rep:true,when:()=>false,// scheduled by orderMonth
    title:(M,H)=>cTitle(H)+' '+orderWho(H).name+' files an order',txt:(M,H)=>orderLine(M,H,orderWho(H)),
    ch:[{l:'Do it this year',n:(M,H)=>'About '+fmtM(cAgenda(H,orderWho(H)).amt)+' from reserves; they’ll owe you',fx:orderDo},
      {l:'Promise it in next year’s budget',n:'No cost now; they’ll check the budget',fx:orderPromise},
      {l:'Say no',n:'Saves the money; they won’t forget it',fx:orderNo}]},
  {id:'pres',rep:true,when:()=>false,
    title:(M,H)=>'The race for '+presTitle(H).toLowerCase(),
    txt:(M,H)=>{const A=H.board.find(b=>b.name===H.race.a),B=H.board.find(b=>b.name===H.race.b),fs=b=>b.fac&&typeof facShort==='function'?facShort(b.fac).toLowerCase()+', ':'';
      return'Every January the '+(aldermen(H)?'aldermen pick':'council picks')+' a president, who runs the meetings, sends orders to committee and decides what comes up for a vote. '+A.name+' ('+A.seat+', '+fs(A)+'trusts you '+Math.round(A.trust*100)+'%) wants another year. '+B.name+' ('+B.seat+', '+fs(B)+'trusts you '+Math.round(B.trust*100)+'%) has been counting votes. A '+H.role.title+' isn’t supposed to take sides; everyone knows they do. Members who trust you will listen.';},
    ch:[{l:(M,H)=>'Quietly back '+H.race.a,n:'3 political capital; a friend with the gavel, if they win',fx:(M,H)=>presResolve(M,H,0)},
      {l:(M,H)=>'Quietly back '+H.race.b,n:'3 political capital; a friend with the gavel, if they win',fx:(M,H)=>presResolve(M,H,1)},
      {l:'Stay out of it',n:'No favors, no enemies',fx:(M,H)=>presResolve(M,H,2)}]});

if(typeof module!=='undefined'&&module.exports)Object.assign(module.exports,{councilOn,cAgenda,cRoll,cWhy,councilMonth,presResolve,orderPrep,distWhere,cRecord});
