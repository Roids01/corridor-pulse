// Parties and factions on Beacon Hill: the legislator and the governor.
// In Massachusetts the Democratic label is the easy road: the Legislature is overwhelmingly Democratic,
// and the real contest is the September primary. Every other label is harder, in different ways.

// Statewide registration, October 2024 (Massachusetts Secretary of State): Democrats 26.3%, Republicans 8.5%, unenrolled 64.2%.
const MA_SHARES={dem:0.263,rep:0.085,ind:0.642,lib:0,dsa:0,biz:0};
const POL_SHORT={dem:'Democrat',rep:'Republican',ind:'Independent',lib:'Libertarian',dsa:'Dem. socialist',biz:'Business'};

// ---- the legislator's party ----
// caucus: which caucus you sit in; trust: leadership's trust at the start; bill: how far your bills get; core: the faction that is your base
const PARTY_REP={
  dem:{who:'a Democrat',caucus:'dem',trust:0.55,bill:1,core:'dem',blurb:'Join the majority. Leadership decides what reaches the floor; your real race is the September primary.'},
  dsa:{who:'a democratic socialist, in the Democratic caucus',caucus:'dem',trust:0.4,bill:0.8,core:'dsa',blurb:'Run as a Democrat with the socialists’ endorsement. Leadership is wary of you; your base knocks doors and expects your votes.'},
  biz:{who:'a pro-business moderate Democrat',caucus:'dem',trust:0.6,bill:1.05,core:'biz',blurb:'The Chamber’s Democrat. Leadership likes you; the left will look for someone to run against you.'},
  rep:{who:'a Republican',caucus:'rep',trust:0.3,bill:0.5,core:'rep',blurb:'A small minority. Your bills rarely get a hearing, and in a Democratic district the November election is the fight.'},
  ind:{who:'an unenrolled independent',caucus:null,trust:0.3,bill:0.45,core:'ind',blurb:'No caucus, no party money, no committee chairs. Most voters are unenrolled too; Beacon Hill isn’t.'},
  lib:{who:'a Libertarian',caucus:null,trust:0.2,bill:0.35,core:'lib',blurb:'A caucus of one, running against both parties. Every vote you cast is a statement; very few become law.'}};
// ---- the governor's party ----
// leg: the Legislature's starting trust; bill: bill odds; over: veto override odds; elect: November; prim: who challenges you in September
const PARTY_GOV={
  dem:{who:'a Democrat',leg:0.62,bill:0.08,over:-0.15,elect:0.05,core:'dem',prim:'dsa',blurb:'Your party runs both chambers. That helps less than you’d think: the Speaker and the Senate President answer to their members, not to you.'},
  dsa:{who:'a democratic socialist, elected as a Democrat',leg:0.45,bill:0,over:-0.05,elect:-0.02,core:'dsa',prim:'dem',blurb:'Your party runs the Legislature; its leaders don’t share your agenda. You have the bully pulpit and a movement behind you.'},
  biz:{who:'a moderate, business-minded Republican',leg:0.45,bill:-0.04,over:0.1,elect:0.04,core:'biz',prim:'rep',blurb:'The Weld and Baker tradition: Massachusetts has often elected governors like you. Your own state party may not like you much.'},
  rep:{who:'a conservative Republican',leg:0.3,bill:-0.12,over:0.2,elect:-0.02,core:'rep',prim:'rep',blurb:'Every veto you cast can be overridden in an afternoon. You can still set the agenda, and take it to the ballot.'},
  ind:{who:'an unenrolled independent',leg:0.4,bill:-0.06,over:0.1,elect:-0.04,core:'ind',prim:null,blurb:'No party behind you in the Legislature and no state committee. Two-thirds of voters are unenrolled like you.'},
  lib:{who:'a Libertarian',leg:0.25,bill:-0.15,over:0.25,elect:-0.05,core:'lib',prim:null,blurb:'A Legislature with no one from your party in it, and a state government you want to shrink.'}};
const POL_ORDER=['dem','rep','ind','lib','dsa','biz'];

// how each faction feels about each bill (roughly -1..1)
const BILL_FAC={
  housing:{dem:0.5,dsa:0.5,biz:0.5,lib:0.3,ind:0.2,rep:-0.2},
  rentcap:{dsa:1,dem:0.3,ind:-0.1,rep:-0.8,lib:-0.8,biz:-1},
  freebus:{dsa:0.8,dem:0.3,ind:0,biz:-0.2,rep:-0.6,lib:-0.7},
  training:{dem:0.4,ind:0.3,biz:0.3,dsa:0.3,rep:0.1,lib:-0.4},
  childcare:{dem:0.6,dsa:0.6,ind:0.2,biz:-0.2,rep:-0.3,lib:-0.6},
  nurses:{dem:0.5,ind:0.4,dsa:0.3,biz:0.3,rep:0.2,lib:-0.2},
  taxcut:{rep:1,lib:1,biz:0.6,ind:0.2,dem:-0.4,dsa:-0.8},
  cordon:{dsa:0.3,lib:0.2,dem:0.1,ind:-0.2,biz:-0.4,rep:-0.6},
  seawall:{dem:0.4,ind:0.4,biz:0.3,dsa:0.2,rep:0,lib:-0.4},
  remote:{biz:0.7,rep:0.2,ind:0,lib:-0.2,dem:-0.2,dsa:-0.5},
  counsel:{dsa:0.9,dem:0.5,ind:0.1,lib:-0.4,rep:-0.5,biz:-0.6},
  eitc:{dem:0.6,dsa:0.5,ind:0.4,biz:0.2,rep:0.1,lib:-0.3},
  snap:{dsa:0.6,dem:0.5,ind:0.3,biz:0,rep:-0.3,lib:-0.5},
  vouchers:{dsa:0.7,dem:0.6,ind:0.2,biz:0.1,rep:-0.3,lib:-0.5}};

// ---- shared machinery: support, radicalization, political capital ----
function polInit(X,party,mine){X.party=party;X.fac={};for(const F of FACTIONS)X.fac[F.k]={sup:50+(F.k===mine?10:0)-(F.k==='dsa'||F.k==='lib'?6:0),rad:F.k==='dsa'||F.k==='lib'?12:4,low:0,bump:0};if(X.pc===undefined)X.pc=40;}
function polTick(X,target){for(const F of FACTIONS){const st=X.fac[F.k];let tg=target[F.k]+(st.bump||0);st.bump=(st.bump||0)*0.85;
  st.sup=clampv(st.sup+(clampv(tg,0,100)-st.sup)*0.25,0,100);
  if(st.sup<30){st.low++;st.rad=clampv(st.rad+(30-st.sup)*0.15+(st.low>6?1:0),0,100);}else{st.low=0;if(st.sup>45)st.rad=clampv(st.rad-2,0,100);}}}
function polBump(X,k,d){if(X&&X.fac&&X.fac[k])X.fac[k].bump=(X.fac[k].bump||0)+d;}
function polRad(X,k,d){if(X&&X.fac&&X.fac[k])X.fac[k].rad=clampv(X.fac[k].rad+d,0,100);}
function polPC(X,d){X.pc=clampv((X.pc||0)+d,0,100);}
// a weighted read of how the electorate's factions feel: -0.1 .. +0.1
function polElect(X,shares){let s=0,w=0;for(const F of FACTIONS){const sh=(shares[F.k]||0)+F.clout*0.08;s+=sh*(X.fac[F.k].sup-50);w+=sh;}return clampv(s/w/250,-0.1,0.1);}

// ---- the legislator ----
const repParty=R=>PARTY_REP[R.party||'dem'];
function polPickRep(M,R,k){const P=PARTY_REP[k]||PARTY_REP.dem;R.party=k in PARTY_REP?k:'dem';R.trust=P.trust;R.facRec={};polInit(R,R.party,P.core);
  repNote(R,M.t,'You ran and won as '+P.who+'.'+(P.caucus==='dem'?'':P.caucus==='rep'?' The Republican caucus is '+ST_REAL.house.r+' of 160 in the House and '+ST_REAL.senate.r+' of 40 in the Senate.':' You sit with neither caucus.'),'good');}
// trust lost by voting against Democratic leadership: they expect it from the minority
const polLeadScale=R=>{const c=repParty(R).caucus;return c==='dem'?1:c==='rep'?0.35:0.5;};
function polRepVote(M,R,id,yes){const L=BILL_FAC[id];if(!L||!R.fac)return;R.facRec=R.facRec||{};const dv=districtView(M,R,id);R.cross=(R.cross||0)+((dv>0.5)===yes?0.012:-0.015)*Math.min(1,Math.abs(dv-0.5)*4);for(const k in L){R.facRec[k]=(R.facRec[k]||0)+L[k]*(yes?1:-1)*14;}}
function polRepMonth(M,R){if(!R.party){if(R.pending&&R.pending.kind==='intro'&&M.t-R.pending.t<1)return;polPickRep(M,R,'dem');}const P=repParty(R),tg={};
  for(const F of FACTIONS){const rec=(R.facRec&&R.facRec[F.k])||0;let v=50+clampv(rec,-35,35)+(R.approval-0.5)*(F.k==='ind'?40:20);
    if(F.k===P.core){v+=8+polRepExpect(M,R);const crossed=R.votes.filter(x=>!x.skipped&&BILL_FAC[x.id]&&Math.abs(BILL_FAC[x.id][P.core]||0)>=0.5&&x.yes!==(BILL_FAC[x.id][P.core]>0)).length;v-=crossed*9;}if(F.k==='dem'&&P.caucus==='dem')v+=(R.trust-0.5)*20;if(F.k==='rep'&&P.caucus==='rep')v+=4;tg[F.k]=v;}
  if(R.facRec)for(const k in R.facRec)R.facRec[k]*=0.98;
  polTick(R,tg);polPC(R,0.6+(R.approval-0.5)*4+(R.trust-0.5)*3);
  const own=R.fac[P.core];if(own.sup<40)polPC(R,-(40-own.sup)*0.15-(own.rad>=40?1.5:0));
  // local credibility: what crosses party lines in a district that doesn't share yours
  R.cross=(R.cross||0)*0.99;const dd=R.delivered-(R.del0||0),dh=R.helped-(R.help0||0);R.del0=R.delivered;R.help0=R.helped;if(dd>0)R.cross+=dd*0.03;if(dh>0)R.cross+=dh*0.001;R.cross=clampv(R.cross,-0.1,0.15);}
// partisan drag: voters who don't share your label approve of you less, unless you've earned local credibility
function polPartisan(R){const P=repParty(R),L=R.lean,c=clampv((R.cross||0)/0.2,0,1)*0.7;if(P.caucus==='dem')return L<0.5?-(0.5-L)*0.6:0;
  const gap=Math.max(0,L-0.5);return-(gap*(P.caucus==='rep'?0.9:R.party==='lib'?0.6:0.35))*(1-c)-(R.party==='lib'?0.03:0);}
// what your base expects: a record on its issues, measured by your platform
function polRepExpect(M,R){const m=M.t-R.t0;if(m<6)return 0;const pg=polRepGoals(R).filter(([,f])=>f(R)).length;return -16+5*pg;}
// your bills: odds scale with your party's standing in the building
const polBill=R=>repParty(R).bill;
// September: who runs against you depends on your party
function polRepPrimary(M,R,t){const P=repParty(R);if(!P.caucus){repNote(R,t,'Unenrolled and third-party candidates have no primary; you went straight to the November ballot.','info');return true;}
  const core=R.fac[P.core].sup;let threat=clampv(0.5-R.approval+(50-core)/150+(P.core==='biz'?(R.fac.dsa.rad-30)/200:0)+(P.core==='dsa'?(50-R.fac.dem.sup)/200:0)+(P.core==='dem'?(R.fac.dsa.rad-30)/200:0)-Math.min(0.1,(R.chest||0)*0.02)+(R.primaryAdj||0),0,1);
  if(P.caucus==='rep')threat*=0.6;// few Republicans face primaries
  if(rRnd(R)>threat*1.6){repNote(R,t,'No one ran against you in the primary.','good');return true;}
  const from=P.core==='biz'?'a progressive challenger':P.core==='dsa'?'a challenger backed by the Democratic establishment':P.caucus==='rep'?'a challenger from your party’s right':'a progressive challenger';
  const rival=PRIMARY_NAMES[Math.floor(rRnd(R)*PRIMARY_NAMES.length)];const v=clampv(R.approval*0.7+core/100*0.35+(rRnd(R)-0.5)*0.1,0,1);
  if(v<0.5){R.over={t,why:'You lost the primary to '+rival+', '+from+', '+Math.round((1-v)*100)+'% to '+Math.round(v*100)+'%.'};repNote(R,t,R.over.why,'bad');rpaper(R,t,'Incumbent ousted in the '+R.dist,rival+' wins the primary');}
  else{R.primaryWon=(R.primaryWon||0)+1;repNote(R,t,'You beat '+rival+', '+from+', '+Math.round(v*100)+'% to '+Math.round((1-v)*100)+'%.','good');rpaper(R,t,'Incumbent survives a primary in the '+R.dist,'');}
  return true;}
// November: a Democrat in a blue district is usually unopposed; everyone else has a real race
// the November race without the luck: what the polls would say, and why
function polRepProjection(R){const P=repParty(R),f=R.fac,c=R.cross||0,parts=[];let v;
  if(P.caucus==='dem'){if(R.lean>0.7)return{v:1,unopposed:true,parts:[]};v=R.lean*0.7+R.approval*0.35+(f.ind.sup-50)/500;parts.push(['Your district’s Democratic lean',R.lean*0.7],['Your approval',R.approval*0.35],['Independents',(f.ind.sup-50)/500]);}
  else if(P.caucus==='rep'){const base=(1-R.lean)*0.75;v=base+R.approval*0.2+0.02+c*0.7+(f.ind.sup-50)/400+(f.rep.sup-50)/600;parts.push(['Republican-leaning voters in the district',base+0.02],['Your approval ('+Math.round(R.approval*100)+'%)',R.approval*0.2],['Crossover credit from local fights',c*0.7],['Independents and your base',(f.ind.sup-50)/400+(f.rep.sup-50)/600]);}
  else if(R.party==='ind'){v=0.01+R.approval*0.4+c*0.6+(f.ind.sup-50)/300;parts.push(['Your approval ('+Math.round(R.approval*100)+'%)',R.approval*0.4+0.01],['Crossover credit from local fights',c*0.6],['Independents',(f.ind.sup-50)/300]);}
  else{v=0.06+R.approval*0.42+c*0.5+(f.lib.sup+f.ind.sup-100)/400;parts.push(['Your approval ('+Math.round(R.approval*100)+'%)',R.approval*0.42+0.06],['Crossover credit from local fights',c*0.5],['Libertarians and independents',(f.lib.sup+f.ind.sup-100)/400]);}
  // outside the two parties, a deep-blue district's Democratic nominee starts with most of the vote
  if(!P.caucus){const pull=Math.max(0,R.lean-0.55)*0.6;if(pull>0){v-=pull;parts.push(['The Democratic nominee’s head start in this district',-pull]);}}
  const core=f[P.core].sup;if(core<45){v-=(45-core)/300;parts.push(['Your base staying home',-(45-core)/300]);}
  return{v,parts};}
function polRepWhy(R,pr){const opp=repParty(R).caucus?'':'';const lines=pr.parts.map(([k,x])=>k+': '+(x>=0?'+':'−')+Math.round(Math.abs(x)*100));
  const tip=repParty(R).caucus==='dem'?'':(R.cross||0)<0.08?' What moves votes across party lines here: bringing money home, solving constituents’ cases, voting with the district on local issues, and taking the district’s side in its crises.':'';
  return lines.join(' · ')+'.'+tip;}
function polRepGeneral(M,R,t){const P=repParty(R),n=(rRnd(R)-0.5)*0.06,pr=polRepProjection(R);
  if(pr.unopposed){repNote(R,t,'You won the general election without a major-party opponent.','good');return true;}
  const opp=P.caucus==='dem'?'a Republican':P.caucus==='rep'?'a Democrat':'a Democrat and a Republican';const v=clampv(pr.v+n,0,1);
  if(v<0.5){R.over={t,why:'You lost the general election to '+opp+', with '+Math.round(v*100)+'% of the vote.'};repNote(R,t,R.over.why,'bad');repNote(R,t,'How the vote added up: '+polRepWhy(R,pr),'info');rpaper(R,t,'Incumbent loses in the '+R.dist,'');}
  else{repNote(R,t,'Re-elected over '+opp+' with '+Math.round(v*100)+'% of the vote.','good');if(!P.caucus||P.caucus==='rep')rpaper(R,t,'The '+R.dist+' re-elects its '+POL_SHORT[R.party].toLowerCase(),Math.round(v*100)+'% of the vote');}
  return true;}
// polls before November, so a close race is never a surprise
function polRepPoll(M,R,t){const P=repParty(R);if(P.caucus==='dem'&&R.lean>0.7)return;const pr=polRepProjection(R),v=Math.round(clampv(pr.v,0,1)*100);
  rpaper(R,t,'Poll: '+(v>=50?'you lead ':'you trail ')+v+' to '+(100-v)+' in the '+R.dist,'Margin of error about 4 points');repNote(R,t,'A poll of the November race has you at '+v+'%. '+polRepWhy(R,pr),v>=52?'good':v>=48?'warn':'bad');}

const rIs=(R,...ks)=>ks.includes(R.party);
const POL_RSCENES=[
  // Republicans: the minority's tools are the floor, the press and the ballot
  {id:'lp-rep1',pri:1,when:(M,R)=>rIs(R,'rep')&&M.t-R.t0>=3,who:()=>'The House Minority Leader',txt:()=>'“Here’s how it works for us. A Republican bill doesn’t get a hearing until the last week, if ever. If you want your idea to become law, find a Democrat to file it and let them take the credit. Or take it to the voters.”',
    ch:[{l:'Hand the idea to a Democrat',n:'Better odds; less credit at home',fx:(M,R)=>{rFl(M,R,'giveaway',1);R.trust=clampv(R.trust+0.06,0,1);rApp(R,-0.02);polBump(R,'rep',-4);polBump(R,'ind',4);}},
      {l:'Keep your name on it and make noise',n:'Your base likes it; the bill likely dies',fx:(M,R)=>{rFl(M,R,'giveaway',0);polBump(R,'rep',8);polPC(R,4);}},
      {l:'Start a ballot question',n:'Costs political capital; a year of signatures',fx:(M,R)=>{rFl(M,R,'ballot','go');polPC(R,-12);polBump(R,'rep',6);polBump(R,'lib',6);}}]},
  {id:'lp-ballot',pri:1,when:(M,R)=>R.flags.ballot==='go'&&rSince(M,R,'ballot')>=10,who:()=>'Your ballot committee',txt:(M,R)=>'“We turned in the signatures. The question is on the November ballot. The Legislature can still pass its own version to head it off. Leadership has called to ask what you’d accept.”',
    ch:[{l:'Hold out for the ballot',n:'All or nothing',fx:(M,R)=>{const win=rRnd(R)<0.3+R.approval*0.4+(R.fac.ind.sup-50)/200;rFl(M,R,'ballot',win?'won':'lost');if(win){rApp(R,0.05);R.cross=(R.cross||0)+0.06;polBump(R,'rep',10);polBump(R,'ind',8);polPC(R,10);rpaper(R,M.t,'Voters pass a question the Legislature wouldn’t','The '+R.dist+' led the campaign');}else{rApp(R,-0.02);polBump(R,'rep',-4);}}},
      {l:'Take the Legislature’s compromise',n:'Half a loaf, and a law',fx:(M,R)=>{rFl(M,R,'ballot','deal');R.trust=clampv(R.trust+0.08,0,1);polBump(R,'ind',6);polBump(R,'lib',-6);polBump(R,'rep',2);}}]},
  {id:'lp-rep2',when:(M,R)=>rIs(R,'rep','biz')&&M.t-R.t0>=10&&R.votes.length>=3,who:()=>'A reporter from the State House News Service',txt:(M,R)=>{const w=R.votes.filter(v=>v.yes===(v.lp>0)).length;return'“You voted with Democratic leadership on '+w+' of '+R.votes.length+' roll calls. Your party’s activists are calling you a Democrat in all but name. Are they wrong?”';},
    ch:[{l:'“I vote for my district, not a party.”',n:'Independents nod; activists don’t',fx:(M,R)=>{polBump(R,'ind',6);polBump(R,R.party==='rep'?'rep':'dsa',R.party==='rep'?-6:-3);}},
      {l:'“From here on, I hold the line.”',n:'Your base cheers; leadership notices',fx:(M,R)=>{rFl(M,R,'line',1);polBump(R,'rep',8);polBump(R,'ind',-3);R.trust=clampv(R.trust-0.05,0,1);}}]},
  // unenrolled and Libertarian: outside both caucuses
  {id:'lp-ind1',pri:1,when:(M,R)=>rIs(R,'ind','lib')&&M.t-R.t0>=2,who:()=>'The Majority Whip',txt:(M,R)=>'“Caucus day. Both parties are behind closed doors deciding the session, and you’re in the hallway. I’ll be blunt: enroll as a Democrat and I can find you a vice-chair. Stay out, and you’re a vote nobody needs to count.”',
    ch:[{l:'Enroll as a Democrat',n:'Your bills get easier; your base feels betrayed',fx:(M,R)=>{rFl(M,R,'switch',R.party);polBump(R,R.party,-18);polRad(R,R.party,10);polBump(R,'dem',10);R.party='dem';R.trust=clampv(R.trust+0.2,0,1);repNote(R,M.t,'You enrolled as a Democrat.','warn');rpaper(R,M.t,'Independent lawmaker joins the Democrats','The '+R.dist+' switches');}},
      {l:'Stay out, and say why',n:'Voters like independence; leadership shrugs',fx:(M,R)=>{rFl(M,R,'switch','no');polBump(R,R.party,8);polBump(R,'ind',6);rApp(R,0.02);R.trust=clampv(R.trust-0.03,0,1);}}]},
  {id:'lp-audit',pri:1,when:(M,R)=>M.t-R.t0>=8&&!!R.party&&(repParty(R).caucus!=='dem'||R.flags.rules==='reform'),who:()=>'The State Auditor’s office',txt:(M,R)=>'“Voters approved an audit of the Legislature. Leadership is fighting it. We need members willing to say on the record that the Auditor should be let in. You’d be one of very few.”',
    ch:[{l:'Go on the record for the audit',n:'Popular at home; costly inside',fx:(M,R)=>{rFl(M,R,'audit','yes');rApp(R,0.03);R.trust=clampv(R.trust-(repParty(R).caucus==='dem'?0.15:0.05),0,1);polBump(R,'ind',8);polBump(R,'lib',8);polBump(R,'rep',6);}},
      {l:'Let the courts sort it out',n:'Leadership is grateful',fx:(M,R)=>{rFl(M,R,'audit','no');R.trust=clampv(R.trust+0.03,0,1);polBump(R,'ind',-4);}}]},
  // the democratic socialist: the base or the building
  {id:'lp-dsa1',pri:1,when:(M,R)=>rIs(R,'dsa')&&M.t-R.t0>=4,who:()=>'Your socialist chapter’s steering committee',txt:()=>'“When we endorsed you, you pledged to vote against any budget without rent stabilization. Leadership’s budget has none. The vote is Thursday.”',
    ch:[{l:'Vote no, as pledged',n:'The chapter is proud; leadership won’t forget',fx:(M,R)=>{rFl(M,R,'pledge','kept');R.trust=clampv(R.trust-0.15,0,1);R.rebel++;polBump(R,'dsa',14);polBump(R,'dem',-6);}},
      {l:'Vote yes and explain why',n:'Leadership notices; the chapter is furious',fx:(M,R)=>{rFl(M,R,'pledge','broke');R.trust=clampv(R.trust+0.05,0,1);R.loyal++;polBump(R,'dsa',-16);polRad(R,'dsa',12);}},
      {l:'Trade your vote for a rent study commission',n:'Costs political capital; a half-win',fx:(M,R)=>{rFl(M,R,'pledge','deal');polPC(R,-10);polBump(R,'dsa',2);R.trust=clampv(R.trust+0.02,0,1);}}]},
  {id:'lp-dsa2',pri:1,when:(M,R)=>rIs(R,'dsa')&&(R.flags.pledge==='broke'||R.fac.dsa.sup<35)&&M.t-R.t0>=8&&!R.flags.chap,who:()=>'A chapter member, at your district office',txt:()=>'“People are talking about endorsing someone else next time. Not because you’re bad. Because you’re comfortable. What do we tell them?”',
    ch:[{l:'Show up at the next chapter meeting',n:'An evening of hard questions',fx:(M,R)=>{rFl(M,R,'chap','meet');polBump(R,'dsa',10);polRad(R,'dsa',-10);}},
      {l:'“I answer to the district, not the chapter.”',n:'They’ll endorse someone else',fx:(M,R)=>{rFl(M,R,'chap','split');polBump(R,'dsa',-10);polBump(R,'ind',4);R.primaryAdj=(R.primaryAdj||0)+0.1;}}]},
  // the business Democrat: the Chamber's money comes with a job
  {id:'lp-biz1',pri:1,when:(M,R)=>rIs(R,'biz')&&M.t-R.t0>=4,who:()=>'The Chamber of Commerce’s political director',txt:()=>'“Our PAC will max out to you and run ads if you lead the fight against the local-option rent bill. We need a Democrat out front on this, not a Republican.”',
    ch:[{l:'Lead the fight',n:'Money and enemies',fx:(M,R)=>{rFl(M,R,'chamber','lead');R.chest=(R.chest||0)+2;polBump(R,'biz',12);polBump(R,'dsa',-14);polRad(R,'dsa',10);polBump(R,'dem',-3);}},
      {l:'Vote your conscience, quietly',n:'The Chamber is cooler',fx:(M,R)=>{rFl(M,R,'chamber','quiet');polBump(R,'biz',-6);polBump(R,'ind',3);}}]},
  // the Democrat: what the majority asks of its members
  {id:'lp-dem1',pri:1,when:(M,R)=>rIs(R,'dem')&&M.t-R.t0>=6,who:()=>'The Majority Leader',txt:()=>'“Leadership needs someone to carry the energy bill on the floor. It has something for everyone, including a gas pipeline expansion your district’s climate groups hate. Carry it and you’ll be remembered at committee time.”',
    ch:[{l:'Carry the bill',n:'Trust up; your district grumbles',fx:(M,R)=>{rFl(M,R,'carry','yes');R.trust=clampv(R.trust+0.1,0,1);R.loyal++;rApp(R,-0.03);polBump(R,'dsa',-8);polBump(R,'biz',5);}},
      {l:'Politely decline',n:'Someone else carries it',fx:(M,R)=>{rFl(M,R,'carry','no');R.trust=clampv(R.trust-0.04,0,1);polBump(R,'dsa',3);}}]},
  // what radicalized factions do to a legislator, whatever the party
  {id:'lf-left',where:'Your district office',pri:1,when:(M,R)=>R.fac&&R.fac.dsa.rad>=40&&M.t-R.t0>=6,who:()=>'Your district office manager',txt:()=>'“Thirty tenants are sitting in our office with signs. They want you to sign a pledge for rent stabilization and right to counsel. They’re filming.”',
    ch:[{l:'Sign the pledge',n:'The left relaxes; business and leadership notice',fx:(M,R)=>{rFl(M,R,'lfleft','sign');polBump(R,'dsa',14);polRad(R,'dsa',-15);polBump(R,'biz',-8);if(repParty(R).caucus==='dem')R.trust=clampv(R.trust-0.05,0,1);}},
      {l:'Meet with them, but don’t sign',n:'A long afternoon; some respect',fx:(M,R)=>{rFl(M,R,'lfleft','meet');polBump(R,'dsa',3);polBump(R,'ind',3);polPC(R,-4);}},
      {l:'Close the office for the day',n:'The video makes the rounds',fx:(M,R)=>{rFl(M,R,'lfleft','close');polRad(R,'dsa',10);rApp(R,-0.03);polBump(R,'rep',4);}}]},
  {id:'lf-right',pri:1,when:(M,R)=>R.fac&&(R.fac.rep.rad>=40||R.fac.lib.rad>=40)&&M.t-R.t0>=6,who:()=>'A taxpayers’ group',txt:()=>'“Our scorecard gives you an F. We’re mailing it to every household in your district in October, unless you sign the no-new-taxes pledge.”',
    ch:[{l:'Sign the pledge',n:'The right relaxes; your options narrow',fx:(M,R)=>{rFl(M,R,'lfright','sign');polBump(R,'rep',12);polBump(R,'lib',10);polRad(R,'rep',-15);polRad(R,'lib',-15);polBump(R,'dsa',-6);}},
      {l:'Refuse, and mail your own record',n:'Costs political capital',fx:(M,R)=>{rFl(M,R,'lfright','fight');polPC(R,-8);polBump(R,'ind',5);}}]},
  {id:'lf-biz',pri:1,when:(M,R)=>R.fac&&R.fac.biz.sup<30&&M.t-R.t0>=10,who:()=>'A lobbyist you know',txt:()=>'“Heads up. The business PACs are pooling money for whoever runs against you. Half a dozen CEOs had lunch about it.”',
    ch:[{l:'Ask for a meeting with them',n:'Some fences mended',fx:(M,R)=>{rFl(M,R,'lfbiz','meet');polBump(R,'biz',10);polBump(R,'dsa',-4);}},
      {l:'Tell your district who’s paying',n:'The left loves it; it’s a fight now',fx:(M,R)=>{rFl(M,R,'lfbiz','fight');polBump(R,'dsa',8);polBump(R,'biz',-6);rApp(R,0.01);R.primaryAdj=(R.primaryAdj||0)+(repParty(R).caucus==='dem'?0.04:0);}}]}];
if(typeof RSCENES!=='undefined')for(const s of POL_RSCENES)RSCENES.push(s);
function polRepEpilogue(M,R){if(!R.fac)return[];const f=R.flags||{},L=[],P=repParty(R);
  L.push(f.switch&&f.switch!=='no'?'You came in as '+PARTY_REP[f.switch].who+' and enrolled as a Democrat.':'You served as '+P.who+'.');
  if(f.ballot==='won')L.push('Your ballot question passed over the Legislature’s objections.');else if(f.ballot==='lost')L.push('Your ballot question lost.');else if(f.ballot==='deal')L.push('You traded your ballot question for a law.');
  if(f.giveaway===1)L.push('You let a Democrat file your idea.');
  if(f.pledge==='kept')L.push('You kept your pledge to the socialists and paid for it with leadership.');if(f.pledge==='broke')L.push('You broke your pledge to the socialists.');
  if(f.chamber==='lead')L.push('You led the Chamber’s fight against the rent bill.');if(f.carry==='yes')L.push('You carried leadership’s energy bill.');
  if(f.audit==='yes')L.push('You went on the record for auditing the Legislature.');
  const m=FACTIONS.map(F=>[F,R.fac[F.k]]).filter(([,s])=>s.rad>=40||s.sup>=65);for(const[F,s]of m)L.push(F.name+(s.rad>=40?' ended up organizing against you.':' ended up firmly with you.'));
  return L;}

// ---- the governor ----
const govParty=G=>PARTY_GOV[G.party||'dem'];
function polPickGov(M,G,k){const P=PARTY_GOV[k]||PARTY_GOV.dem;G.tot0=gTot(G);G.revTot0=gRev(G);G.taxMax={income:G.tax.income,surtax:G.tax.surtax,sales:G.tax.sales};G.party=k in PARTY_GOV?k:'dem';G.leg.house.trust=P.leg;G.leg.senate.trust=P.leg;polInit(G,G.party,P.core);
  govNote(G,M.t,'You won as '+P.who+'.','good');}
function polGovSignals(M,G){const tot=gTot(G),L=G.log[G.log.length-1]||{},pol=G.policy||{},u=M.hist.unemp[M.hist.unemp.length-1]||G.unemp0;
  const n=ids=>ids.filter(i=>pol[i]).length;
  return{tax:clampv((G.tax.income-5)*1.5+(G.tax.surtax-4)*0.5,-1,1.5),human:clampv((L.human||0)/10,-1,1),aid:clampv((L.aid||0)/10,-1,1),transit:clampv((G.fund-1)*5,-1,1),
    rainy:clampv((G.rainy/tot-0.1)/0.05,-1,1),unin:clampv(-(G.uninsured-0.03)*50,-1,1),appr:clampv((G.approval-0.5)*3,-1,1),
    left:n(['rentcap','freebus','counsel','childcare'])/2,mkt:n(['taxcut','remote']),housing:pol.housing?1:0,unemp:clampv((u-G.unemp0)/2,-1,1),veto:clampv((L.vetoes||0)/3,0,1)};}
const GOV_W={dem:{human:0.15,aid:0.2,transit:0.1,appr:0.2,unin:0.15,left:0.1,tax:-0.05},
  rep:{tax:-0.4,rainy:0.2,mkt:0.2,left:-0.2,veto:0.1},
  ind:{appr:0.3,rainy:0.1,transit:0.15,unin:0.1,tax:-0.15,unemp:-0.15},
  lib:{tax:-0.5,mkt:0.25,left:-0.3,veto:0.15,human:-0.1},
  dsa:{left:0.4,unin:0.2,human:0.2,mkt:-0.3,housing:0.1,transit:0.15,tax:0.1},
  biz:{tax:-0.35,mkt:0.3,housing:0.2,left:-0.25,unemp:-0.2,transit:0.1}};
function polGovMonth(M,G,t){if(G.ai)return;if(!G.party){if(G.pending&&G.pending.kind==='intro'&&t-G.pending.t<1)return;polPickGov(M,G,'dem');}const S=polGovSignals(M,G),P=govParty(G),tg={};
  for(const F of FACTIONS){let v=50;const w=GOV_W[F.k];for(const k in w)v+=100*w[k]*(S[k]||0)*0.5;if(F.k===P.core)v+=6+polGovExpect(M,G);tg[F.k]=v;}
  polTick(G,tg);{const own=G.fac[P.core];if(own.sup<40)polPC(G,-(40-own.sup)*0.15-(own.rad>=40?1.5:0));}
  polGovFlight(M,G,t);polPC(G,0.8+(G.approval-0.5)*6+((G.leg.house.trust+G.leg.senate.trust)/2-0.5)*3+(G.honey>0?0.5:0));
  // a Democratic Legislature takes its cues from Democrats
  const d=(G.fac.dem.sup-50)/4000;G.leg.house.trust=clampv(G.leg.house.trust+d,0,1);G.leg.senate.trust=clampv(G.leg.senate.trust+d,0,1);
  // the September primary, two months before the election
  if(t-G.t0===G.term-4&&P.prim&&!G.over)polGovPrimary(M,G,t);}
function polGovPrimary(M,G,t){const P=govParty(G),core=G.fac[P.core].sup,ch=G.fac[P.prim];const threat=clampv((50-core)/60+(P.prim===P.core?(core<40?0.3:-0.2):(ch.rad-30)/120)+(0.5-G.approval),0,1);
  if(stRnd(G)>threat*1.4){govNote(G,t,'You won your party’s primary without a serious challenge.','good');return;}
  const from=P.prim===P.core?'a challenger from your party’s base, who says you abandoned it':{dsa:'a progressive challenger',dem:'a challenger backed by the party establishment',rep:'a conservative challenger endorsed by the state party'}[P.prim];
  const v=clampv(G.approval*0.6+core/100*0.45+(stRnd(G)-0.5)*0.1,0,1);
  if(v<0.5){G.over={t,why:'You lost your party’s primary to '+from+', '+Math.round((1-v)*100)+'% to '+Math.round(v*100)+'%.'};govNote(G,t,G.over.why,'bad');gpaper(G,t,'Governor loses the primary','');}
  else{govNote(G,t,'You beat '+from+' in the primary, '+Math.round(v*100)+'% to '+Math.round((1-v)*100)+'%.','good');gpaper(G,t,'Governor survives a primary challenge',Math.round(v*100)+'%');G.primWon=1;}}
const polGovElect=G=>{if(!G.fac)return 0;const core=G.fac[govParty(G).core].sup;return govParty(G).elect+polElect(G,MA_SHARES)-(core<45?(45-core)/300:0);};
const polGovBill=(G,id)=>{if(!G.fac)return 0;let s=govParty(G).bill;const L=BILL_FAC[id];if(L)for(const k in L)s+=L[k]*(G.fac[k].sup-50)/1500;return s;};
const polGovOver=G=>G.party?govParty(G).over:0;
function polGovBillDone(M,G,id){const L=BILL_FAC[id];if(L&&G.fac)for(const k in L)polBump(G,k,L[k]*10);}

const gIs=(G,...ks)=>ks.includes(G.party);
const gPaced=(M,G)=>M.t-(G.polT||-9)>=2&&!G.ai&&!!G.fac;
const gMark=(M,G,k,v)=>{G.flags[k]=v;G.polT=M.t;};
const POL_GSCENES=[
  {id:'gp-dem1',when:(M,G)=>gPaced(M,G)&&gIs(G,'dem','dsa')&&M.t-G.t0>=7,who:()=>'Your chief of staff',txt:(M,G)=>'“Your own party runs both chambers, and your top bill has sat in conference committee for eight months. The Speaker and the Senate President are feuding with each other, not with you. How do we move it?”',
    ch:[{l:'Go public: tour the districts of members who are blocking it',n:'Costs political capital; the House resents it',fx:(M,G)=>{gMark(M,G,'gpdem','public');polPC(G,-10);G.leg.house.trust-=0.05;G.flags.push=1;polBump(G,'dsa',6);polBump(G,'ind',4);}},
      {l:'Wait them out',n:'Nothing happens, for a while',fx:(M,G)=>{gMark(M,G,'gpdem','wait');G.leg.house.trust+=0.02;}},
      {l:'Trade: sign their local-aid add in exchange',n:'Trust up; the budget gets fatter',fx:(M,G)=>{gMark(M,G,'gpdem','trade');G.leg.house.trust+=0.06;G.leg.senate.trust+=0.04;G.spend.localaid*=1.01;polBump(G,'rep',-4);}}]},
  {id:'gp-rep1',when:(M,G)=>gPaced(M,G)&&gIs(G,'rep','biz','lib','ind')&&G.lastBudget&&M.t-G.lastBudget.t<=2,who:()=>'Your legislative director',txt:(M,G)=>{const o=G.lastBudget.log.filter(l=>/overridden/.test(l)).length,s=G.lastBudget.log.filter(l=>/sustained/.test(l)).length;return'“'+(o+s?o+' of your '+(o+s)+' vetoes were overridden. ':'')+'With this Legislature, a veto is a press release. If you want to change what this state does, you need Democratic votes, or the voters.”';},
    ch:[{l:'Build a working group of moderate Democrats',n:'Costs political capital; trust rises',fx:(M,G)=>{gMark(M,G,'gprep','coalition');polPC(G,-8);G.leg.house.trust+=0.08;G.leg.senate.trust+=0.05;polBump(G,'ind',6);polBump(G,'rep',-4);}},
      {l:'Take a tax cut to the ballot',n:'A year-long campaign',fx:(M,G)=>{gMark(M,G,'gprep','ballot');G.flags.gballot=M.t;polPC(G,-6);polBump(G,'rep',8);polBump(G,'lib',8);polBump(G,'dem',-4);}},
      {l:'Veto anyway; make them own it',n:'Your base loves it',fx:(M,G)=>{gMark(M,G,'gprep','veto');polBump(G,'rep',6);polBump(G,'lib',6);G.leg.house.trust-=0.04;}}]},
  {id:'gp-ballot',when:(M,G)=>!G.ai&&G.flags.gballot&&M.t-G.flags.gballot>=10,who:()=>'Your ballot committee',txt:()=>'“The income-tax question is on the November ballot. Legislative leaders are offering a smaller cut in a bill if you pull it.”',
    ch:[{l:'Keep it on the ballot',n:'All or nothing',fx:(M,G)=>{const win=stRnd(G)<0.3+G.approval*0.4+(G.fac.ind.sup-50)/200;G.flags.gballot=0;gMark(M,G,'gballotRes',win?'won':'lost');if(win){G.tax.income=Math.max(4.5,G.tax.income-0.25);polBump(G,'rep',10);polBump(G,'lib',10);polBump(G,'dsa',-10);gpaper(G,M.t,'Voters cut the income tax','The governor’s question passes');}else{polBump(G,'rep',-4);gpaper(G,M.t,'Voters reject the governor’s tax cut','');}}},
      {l:'Take the smaller cut',n:'A law, and a deal',fx:(M,G)=>{G.flags.gballot=0;gMark(M,G,'gballotRes','deal');G.tax.income=Math.max(4.5,G.tax.income-0.1);G.leg.house.trust+=0.05;polBump(G,'ind',5);polBump(G,'lib',-5);}}]},
  {id:'gp-biz1',when:(M,G)=>gPaced(M,G)&&gIs(G,'biz')&&M.t-G.t0>=24,who:()=>'The Republican state committee chair',txt:()=>'“The state committee voted to endorse your primary opponent. They say you govern like a Democrat. You can come to the convention and make your case, or you can keep doing what polls well.”',
    ch:[{l:'Go to the convention and court the base',n:'The right softens; independents notice',fx:(M,G)=>{gMark(M,G,'gpbiz','court');polBump(G,'rep',10);polRad(G,'rep',-10);polBump(G,'ind',-5);}},
      {l:'Skip it and run on your record',n:'A real primary',fx:(M,G)=>{gMark(M,G,'gpbiz','skip');polBump(G,'ind',6);polRad(G,'rep',10);}}]},
  {id:'gp-ind1',when:(M,G)=>gPaced(M,G)&&gIs(G,'ind','lib')&&M.t-G.t0>=3,who:()=>'Your chief of staff',txt:()=>'“No party, no caucus, no state committee. When we need votes, nobody owes us anything. I want to name a floor leader from each party in each chamber and meet them every week. It costs us favors.”',
    ch:[{l:'Do it: a bipartisan floor team',n:'Costs political capital; trust rises in both chambers',fx:(M,G)=>{gMark(M,G,'gpind','team');polPC(G,-8);G.leg.house.trust+=0.07;G.leg.senate.trust+=0.07;polBump(G,'ind',4);}},
      {l:'Govern over their heads, through the public',n:'Approval matters even more',fx:(M,G)=>{gMark(M,G,'gpind','public');G.buzz+=0.02;polBump(G,'ind',6);G.leg.house.trust-=0.03;}}]},
  {id:'gp-lib1',when:(M,G)=>gPaced(M,G)&&gIs(G,'lib')&&M.t-G.t0>=6,who:()=>'Your Secretary of Administration and Finance',txt:()=>'“You asked for a list of boards and commissions to abolish. There are over seven hundred. Each one has a legislator who created it and a constituency that likes it. Where do we start?”',
    ch:[{l:'File a bill to abolish a hundred',n:'Costs political capital; it will mostly die',fx:(M,G)=>{gMark(M,G,'gplib','bill');polPC(G,-8);polBump(G,'lib',12);polBump(G,'rep',6);G.leg.house.trust-=0.05;G.spend.other*=0.995;}},
      {l:'Stop filling seats as terms expire',n:'Quiet, slow, and yours to do',fx:(M,G)=>{gMark(M,G,'gplib','attrition');polBump(G,'lib',5);G.spend.other*=0.998;}}]},
  {id:'gp-dsa1',when:(M,G)=>gPaced(M,G)&&gIs(G,'dsa')&&M.t-G.t0>=4,who:()=>'An organizer who ran your field campaign',txt:()=>'“The House won’t touch fare-free buses or rent stabilization. We have ten thousand volunteers. Say the word and they’ll be in every committee chair’s district this summer.”',
    ch:[{l:'Say the word',n:'The left is energized; the House is furious',fx:(M,G)=>{gMark(M,G,'gpdsa','mobilize');polBump(G,'dsa',12);polRad(G,'dsa',-10);G.leg.house.trust-=0.08;G.flags.push=1;polBump(G,'biz',-6);}},
      {l:'Not yet; let me negotiate first',n:'The House listens; the organizers wait',fx:(M,G)=>{gMark(M,G,'gpdsa','wait');G.leg.house.trust+=0.04;polBump(G,'dsa',-6);}}]},
  // what radicalized factions do to a governor
  {id:'gf-teach',where:'The State House steps',when:(M,G)=>gPaced(M,G)&&G.fac.dem.rad>=40,who:()=>'The president of the teachers’ union',txt:()=>'“Five thousand teachers are on the State House steps today. Chapter 70 didn’t keep up with costs, and districts are laying people off. We want a commitment, Governor, on the microphone.”',
    ch:[{l:'Commit to fully funding Chapter 70 growth',n:'Democrats relax; the budget tightens',fx:(M,G)=>{gMark(M,G,'gfteach','commit');G.flags.restoreAid=1;G.spend.ch70*=1.01;polBump(G,'dem',12);polRad(G,'dem',-15);polBump(G,'rep',-4);}},
      {l:'Meet the leaders, not the crowd',n:'Costs political capital',fx:(M,G)=>{gMark(M,G,'gfteach','meet');polPC(G,-6);polBump(G,'dem',4);}}]},
  {id:'gf-tax',when:(M,G)=>gPaced(M,G)&&(G.fac.rep.rad>=40||G.fac.lib.rad>=40||G.tax.income>5),who:()=>'A taxpayers’ group',txt:()=>'“We’ve filed a ballot question to cut the sales tax from 6.25% to 5%. We’ll have the signatures. You can support it, fight it, or offer something smaller.”',
    ch:[{l:'Fight it: show what it would cut',n:'Costs political capital; the left and Democrats rally',fx:(M,G)=>{gMark(M,G,'gftax','fight');polPC(G,-8);polBump(G,'dem',5);polBump(G,'rep',-6);polRad(G,'rep',8);}},
      {l:'Stay neutral and let voters decide',n:'If it passes, revenue falls',fx:(M,G)=>{const pass=stRnd(G)<0.3+(G.tax.income>5?0.2:0);gMark(M,G,'gftax',pass?'passed':'failed');if(pass){G.tax.sales=5;G.rev.sales=(G.rev.sales||0)*0.8;gpaper(G,M.t,'Voters cut the sales tax to 5%','');polBump(G,'rep',8);polRad(G,'rep',-15);}}},
      {l:'Offer a property-tax credit for seniors instead',n:'A compromise; costs money',fx:(M,G)=>{gMark(M,G,'gftax','credit');G.spend.other*=1.003;polBump(G,'rep',6);polRad(G,'rep',-10);polBump(G,'ind',4);}}]},
  {id:'gf-left',when:(M,G)=>gPaced(M,G)&&G.fac.dsa.rad>=40,who:()=>'A tenants’ coalition',txt:()=>'“Rent stabilization is going on the ballot. The Legislature wouldn’t act, so the voters will. We want you with us. The realtors and the Chamber are raising millions against it.”',
    ch:[{l:'Endorse the question',n:'The left is with you; business and the right are not',fx:(M,G)=>{gMark(M,G,'gfleft','endorse');polBump(G,'dsa',15);polRad(G,'dsa',-15);polBump(G,'biz',-12);polRad(G,'biz',8);polBump(G,'rep',-6);}},
      {l:'Oppose it, and file a housing-production bill',n:'Business is relieved; the left organizes',fx:(M,G)=>{gMark(M,G,'gfleft','oppose');polBump(G,'biz',8);polBump(G,'dsa',-10);polRad(G,'dsa',10);G.flags.housing2=G.flags.housing2||'filed';}},
      {l:'Broker a legislative compromise: tenant protections, no cap',n:'Costs political capital',fx:(M,G)=>{gMark(M,G,'gfleft','broker');polPC(G,-12);polBump(G,'dsa',4);polRad(G,'dsa',-8);polBump(G,'ind',5);}}]},
  {id:'gf-biz',when:(M,G)=>gPaced(M,G)&&(G.fac.biz.sup<30||G.fac.biz.rad>=40),who:()=>'The CEO of a life-sciences company',txt:()=>'“We’re choosing where to put our next campus: Massachusetts or North Carolina. North Carolina offered $50 million. Your taxes and housing costs are the problem, Governor, not your people.”',
    ch:[{l:'Match it with tax credits',n:'They stay; the left calls it a giveaway',fx:(M,G)=>{gMark(M,G,'gfbiz','match');G.rainy=Math.max(0,G.rainy-0.05);polBump(G,'biz',12);polRad(G,'biz',-10);polBump(G,'dsa',-8);}},
      {l:'Offer a housing and training deal instead',n:'Costs political capital; maybe enough',fx:(M,G)=>{gMark(M,G,'gfbiz','deal');polPC(G,-6);const stay=stRnd(G)<0.55;if(stay){polBump(G,'biz',8);}else{polBump(G,'biz',-6);gpaper(G,M.t,'A biotech picks North Carolina','');}}},
      {l:'Call the bluff',n:'Maybe they go',fx:(M,G)=>{gMark(M,G,'gfbiz','bluff');if(stRnd(G)<0.5){gpaper(G,M.t,'A biotech picks North Carolina','The governor wouldn’t match');polBump(G,'biz',-8);G.buzz-=0.02;}else polBump(G,'dsa',4);}}]}];
if(typeof GSCENES!=='undefined')for(const s of POL_GSCENES)GSCENES.push(s);
function polGovEpilogue(M,G){if(!G.fac)return[];const f=G.flags||{},L=['You governed as '+govParty(G).who+'.'];
  if(f.gballotRes==='won')L.push('Your income-tax question passed over the Legislature.');else if(f.gballotRes==='lost')L.push('Voters rejected your income-tax question.');else if(f.gballotRes==='deal')L.push('You traded your ballot question for a smaller cut in law.');
  if(f.gprep==='coalition'||f.gpind==='team')L.push('You built a working coalition across the aisle.');if(f.gpdsa==='mobilize'||f.gpdem==='public')L.push('You went over the Legislature’s head to the public.');
  if(f.gfleft==='endorse')L.push('You endorsed the rent stabilization question.');if(f.gftax==='passed')L.push('Voters cut the sales tax on your watch.');if(f.gfbiz==='match')L.push('You matched North Carolina’s offer to keep a biotech campus.');
  if(G.primWon)L.push('You survived a primary from inside your own party.');
  for(const F of FACTIONS){const s=G.fac[F.k];if(s.rad>=40)L.push(F.name+' ended up organizing against you.');else if(s.sup>=65)L.push(F.name+' ended up firmly with you.');}
  return L;}

// ---- a win, on your own terms (legislator) ----
const LEFT_B=['rentcap','counsel','freebus','childcare'],PROG_B=['training','nurses','seawall','remote','housing'];
const vOf=(R,ids)=>R.votes.filter(v=>!v.skipped&&ids.includes(v.id));
const allYes=(R,ids)=>vOf(R,ids).every(v=>v.yes),allNo=(R,ids)=>vOf(R,ids).every(v=>!v.yes);
// voting your base's line: at least two roll calls on bills it cares about, and never against it
function lineVotes(R,core){const vs=R.votes.filter(v=>!v.skipped&&BILL_FAC[v.id]&&Math.abs(BILL_FAC[v.id][core]||0)>=0.5);return vs.length>=1&&vs.every(v=>v.yes===(BILL_FAC[v.id][core]>0));}
function polRepGoals(R){return({
  dem:[['Brought home at least $2 million',R=>R.delivered>=2],['Leadership trusts you (65% or more)',R=>R.trust>=0.65],['Your signature bill became law',R=>!!R.sig&&R.sig.result==='law'],['District approval of 60% or more',R=>R.approval>=0.6]],
  dsa:[['Voted the left’s line on every bill it cared about (at least one roll call)',R=>lineVotes(R,'dsa')],['Kept faith with the chapter',R=>R.flags.pledge!=='broke'&&R.flags.chap!=='split'],['Brought home at least $0.8 million, with leadership against you',R=>R.delivered>=0.8],['District approval of 50% or more',R=>R.approval>=0.5]],
  biz:[['Voted business’s line on every bill it cared about (at least one roll call)',R=>lineVotes(R,'biz')],['Brought home at least $2 million',R=>R.delivered>=2],['Leadership trusts you (60% or more)',R=>R.trust>=0.6],['District approval of 50% or more',R=>R.approval>=0.5]],
  rep:[['Voted the conservative line on every bill it cared about (at least one roll call)',R=>lineVotes(R,'rep')],['Brought home at least $1 million for your district',R=>R.delivered>=1],['District approval of 55% or more',R=>R.approval>=0.55],['Independents at 55 or more',R=>R.fac.ind.sup>=55]],
  ind:[['District approval of 60% or more',R=>R.approval>=0.6],['Independents at 60 or more',R=>R.fac.ind.sup>=60],['Went on record for auditing the Legislature',R=>R.flags.audit==='yes'],['Stayed unenrolled',R=>!R.flags.switch||R.flags.switch==='no']],
  lib:[['Voted the libertarian line on every bill it cared about (at least one roll call)',R=>lineVotes(R,'lib')],['Voted against the state budget every year',R=>(R.budVotes||0)>=1&&(R.budNo||0)>=R.budVotes],['Went on record for auditing the Legislature',R=>R.flags.audit==='yes'],['District approval of 45% or more',R=>R.approval>=0.45]]})[R.party||'dem'];}
function polRepReport(M,R){R._raw=1;const old=repReport(M,R);R._raw=0;R.reportT=M.t;const P=repParty(R),own=R.fac[P.core],F=FACTIONS.find(f=>f.k===P.core);
  const surv={sec:'Keep your seat',txt:'Still in office',val:R.over?'no':'yes',ok:!R.over};
  const plat=polRepGoals(R).map(([txt,f])=>({sec:'Your platform',txt,val:'',ok:!!f(R)}));
  const base={sec:'Your base',txt:F.name+' still with you (support 50+, not organizing against you)',val:String(Math.round(own.sup)),ok:own.sup>=50&&own.rad<40};
  const g=[surv,...plat,base],pm=plat.filter(x=>x.ok).length;
  const stars=!surv.ok?0:pm===plat.length&&base.ok?3:pm>=plat.length-1&&base.ok?2:1;
  return Object.assign(old,{g,stars,ideo:true,score:Math.round(g.filter(x=>x.ok).length*100+R.approval*150+own.sup*2)});}

// local crises: where a legislator from the wrong party for the district earns crossover votes
const lTown=(M,R)=>rTown(M,R).name;
POL_RSCENES.push(
  {id:'lp-school',pri:1,when:(M,R)=>!!R.fac&&M.t-R.t0>=5&&(repParty(R).caucus!=='dem'||R.lean<0.6),who:(M,R)=>'The superintendent of '+lTown(M,R)+'’s schools',txt:(M,R)=>'“Chapter 70 didn’t keep up with health insurance and charter costs. We’re short, and layoff notices go out in March unless the delegation wins emergency aid in the budget. Every family in this district will hear what you did.”',
    ch:[{l:'Fight for emergency aid, whatever your caucus thinks',n:'Local credibility; your party’s purists object',fx:(M,R)=>{const P=repParty(R);rFl(M,R,'local','aid');R.cross=(R.cross||0)+(P.caucus==='dem'?0.02:0.05);rApp(R,0.03);if(rRnd(R)<0.35+R.trust*0.5){R.delivered+=0.5;repNote(R,M.t,'The emergency school aid made it into the budget.','good');}if(P.caucus==='rep')polBump(R,'rep',-6);if(R.party==='lib')polBump(R,'lib',-12);polBump(R,'dem',4);polBump(R,'dsa',3);}},
      {l:'Push for a permanent formula fix instead of a one-time patch',n:'Costs political capital; slower, and it lasts',fx:(M,R)=>{rFl(M,R,'local','formula');polPC(R,-8);R.cross=(R.cross||0)+0.04;polBump(R,'ind',5);polBump(R,'rep',2);polBump(R,'lib',-3);}},
      {l:'Hold the line: the city has to live within its means',n:'Your base approves; the district notices',fx:(M,R)=>{rFl(M,R,'local','hold');R.cross=(R.cross||0)-0.03;rApp(R,-0.03);polBump(R,'rep',6);polBump(R,'lib',8);polBump(R,'dem',-4);}}]},
  {id:'lp-deficit',pri:1,when:(M,R)=>!!R.fac&&M.t-R.t0>=13&&repParty(R).caucus!=='dem',who:(M,R)=>lTown(M,R)+'’s city manager',txt:(M,R)=>'“We’re facing a deficit we can’t close. Reserves are nearly gone. Some people are saying the words nobody here wants to hear again: state receivership, like 1991. We need the delegation to file a home-rule petition so we can raise local revenue, or broker state help.”',
    ch:[{l:'File the city’s home-rule petition for new local revenue',n:'The district thanks you; it’s still a tax',fx:(M,R)=>{const P=repParty(R);rFl(M,R,'deficit','petition');R.cross=(R.cross||0)+(P.caucus==='dem'?0.02:0.045);rApp(R,0.02);polBump(R,'rep',-8);polBump(R,'lib',-10);polBump(R,'dsa',4);polBump(R,'dem',3);}},
      {l:'Broker state help with an oversight board attached',n:'Costs political capital; independents like the accountability',fx:(M,R)=>{rFl(M,R,'deficit','board');polPC(R,-8);R.cross=(R.cross||0)+0.05;R.delivered+=0.4;polBump(R,'ind',6);polBump(R,'rep',3);polBump(R,'dsa',-5);}},
      {l:'Say no: the city made its own choices',n:'Your base approves; the district remembers',fx:(M,R)=>{rFl(M,R,'deficit','no');R.cross=(R.cross||0)-0.04;rApp(R,-0.04);polBump(R,'rep',6);polBump(R,'lib',8);polBump(R,'dem',-5);}}]});
if(typeof RSCENES!=='undefined')for(const s of POL_RSCENES.slice(-2))RSCENES.push(s);

// ---- a win, on your own terms (governor) ----
const gLeft=G=>LEFT_B.filter(i=>G.policy[i]).length;
const gAidBase=()=>ST_SPEND.find(s=>s.k==='ch70').g*100+ST_SPEND.find(s=>s.k==='localaid').g*100;
const gVetoes=G=>G.log.reduce((s,L)=>s+(L.vetoes||0),0);
const gUnemp=(M,G)=>M.hist.unemp[M.hist.unemp.length-1]||G.unemp0;
function polGovGoals(M,G){const tm=G.taxMax||G.tax;return({
  dem:[['Nearly everyone insured (under 4.5%)',()=>G.uninsured<0.045],['Schools and towns funded: Chapter 70 and local aid keeping up with costs',()=>(G.spend.ch70/G.need.ch70)>=0.98&&(G.spend.localaid/G.need.localaid)>=0.98],['A housing production law',()=>!!G.policy.housing],['Approval of 50% or more',()=>G.approval>=0.5]],
  rep:[['Income tax never raised',()=>tm.income<=5&&tm.surtax<=4],['Rainy day fund at least what you inherited',()=>G.rainy>=ST_REAL.rainy],['Spending grew slower than revenue',()=>gTot(G)/G.tot0<=gRev(G)/G.revTot0],['At least three line-item vetoes cast',()=>gVetoes(G)>=3]],
  biz:[['Unemployment no higher than when you started',()=>gUnemp(M,G)<=G.unemp0+0.3],['A housing production law',()=>!!G.policy.housing],['No new broad-based taxes',()=>tm.income<=5&&tm.surtax<=4],['Rainy day fund at least 8% of the budget',()=>G.rainy>=0.08*gTot(G)]],
  ind:[['Approval of 55% or more',()=>G.approval>=0.55],['Rainy day fund at least 8% of the budget',()=>G.rainy>=0.08*gTot(G)],['MBTA at full funding (100% or more)',()=>G.fund>=1],['Democrats and Republicans both at 45 or more',()=>G.fac.dem.sup>=45&&G.fac.rep.sup>=45]],
  lib:[['Income tax cut below 5%',()=>G.tax.income<5],['State spending down, after inflation',()=>gTot(G)/G.tot0<=M.cpi/G.cpi0],['No tax ever raised',()=>tm.income<=5&&tm.surtax<=4&&tm.sales<=6.25],['At least five line-item vetoes cast',()=>gVetoes(G)>=5]],
  dsa:[['Uninsured under 2.5%',()=>G.uninsured<0.025],['Two progressive laws: rent stabilization, right to counsel, fare-free buses or childcare',()=>gLeft(G)>=2],['MBTA funded at 105% or more',()=>G.fund>=1.05],['A housing law: production or rent stabilization',()=>!!(G.policy.housing||G.policy.rentcap)]]})[G.party||'dem'];}
const GOV_WEAK={
  dem:['No structural deficit: rainy day fund at least 5% of the budget',(M,G)=>G.rainy>=0.05*gTot(G)],
  rep:['Towns held: local aid never cut',(M,G)=>G.log.every(L=>L.aid>=0)],
  biz:['Rents grew no faster than pay',(M,G)=>avgRent(M)/G.W<=G.rent0/G.W0*1.02],
  ind:['No faction mobilized against you',(M,G)=>FACTIONS.every(F=>G.fac[F.k].rad<65)],
  lib:['Services survived: MBTA at 90% or more and uninsured under 5%',(M,G)=>G.fund>=0.9&&G.uninsured<0.05],
  dsa:['The money held: rainy day fund at least 5% of the budget, unemployment no more than a point above where you started',(M,G)=>G.rainy>=0.05*gTot(G)&&gUnemp(M,G)<=G.unemp0+1]};
function polGovExpect(M,G){if(M.t-G.t0<6)return 0;return -16+5*polGovGoals(M,G).filter(([,f])=>f()).length;}
function polGovReport(M,G){G._raw=1;const old=govReport(M,G);G._raw=0;const P=govParty(G),own=G.fac[P.core],F=FACTIONS.find(f=>f.k===P.core);
  const surv={sec:'Keep your office',txt:'Re-elected',val:G.vote!==undefined?Math.round(G.vote*100)+'%':'—',ok:!G.over&&(G.vote===undefined||G.vote>=0.5)};
  const plat=polGovGoals(M,G).map(([txt,f])=>({sec:'Your platform',txt,val:'',ok:!!f()}));
  const base={sec:'Your base',txt:F.name+' still with you (support 50+, not organizing against you)',val:String(Math.round(own.sup)),ok:own.sup>=50&&own.rad<40};
  const W=GOV_WEAK[G.party||'dem'],weak={sec:'Your weak spot',txt:W[0],val:'',ok:!!W[1](M,G)};
  const g=[surv,...plat,base,weak],pm=plat.filter(x=>x.ok).length;
  const stars=!surv.ok?0:pm===plat.length&&base.ok&&weak.ok?3:pm>=plat.length-1&&base.ok?2:1;
  return Object.assign(old,{g,stars,ideo:true,score:Math.round(g.filter(x=>x.ok).length*100+G.approval*200+(G.vote||0)*100+own.sup*2)});}
// capital flight: a mobilized business community moves jobs and revenue out of state
function polGovFlight(M,G,t){const tm=G.taxMax=G.taxMax||{income:G.tax.income,surtax:G.tax.surtax,sales:G.tax.sales};tm.income=Math.max(tm.income,G.tax.income);tm.surtax=Math.max(tm.surtax,G.tax.surtax);tm.sales=Math.max(tm.sales,G.tax.sales);
  if(G.fac.biz.rad>=65&&stRnd(G)<1/5&&t-(G.flightT||-99)>=6){G.flightT=t;G.flight=(G.flight||0)+1;const f=M.firms.filter(x=>x.workers&&x.workers.length>=8).sort((a,b)=>b.workers.length-a.workers.length)[Math.floor(stRnd(G)*5)];
    if(f){for(const h of f.workers.slice(0,Math.ceil(f.workers.length*0.4)))fire(M,h,'Laid off when the company moved jobs out of state');}
    for(const k in G.rev)G.rev[k]*=0.993;govNote(G,t,'A major employer moved jobs out of Massachusetts, citing taxes and mandates. Revenue dips.','bad');gpaper(G,t,'Employer moves jobs out of state','Business groups blame Beacon Hill');}}

// ---- shared display: the politics strip on the desk, and the full table ----
function polStrip(X,tabAttr,tab,label){if(!X.fac)return'';return'<div class="pol"><div class="pol-pc"><span class="pol-t">'+esc(label)+' · Political capital</span><b>'+Math.round(X.pc)+'</b><i class="pcbar"><i style="width:'+Math.round(clampv(X.pc,0,100))+'%"></i></i></div><div class="pol-f">'+
  FACTIONS.map(F=>{const st=X.fac[F.k],[w,c]=facStatus(st);return'<button type="button" class="fchip '+c+'" '+tabAttr+'="'+tab+'" title="'+esc(F.name+': '+w)+'"><span>'+esc(POL_SHORT[F.k])+'</span><b>'+Math.round(st.sup)+'</b><em>'+esc(w)+'</em></button>';}).join('')+'</div></div>';}
function polTable(X,shares,intro,outro){if(!X.fac)return'';return'<h3>Factions</h3><p class="note">'+intro+'</p><div class="ftab">'+
  FACTIONS.map(F=>{const st=X.fac[F.k],[w,c]=facStatus(st);const sh=shares[F.k];return'<div class="frow"><div class="fh"><b>'+esc(F.name)+'</b><span class="chal-meta">'+(sh?Math.round(sh*1000)/10+'% of voters statewide · ':'')+(F.clout>=0.8?'high':F.clout>=0.45?'medium':'low')+' clout</span><span class="svc '+c+'">'+esc(w)+'</span></div>'+
    '<div class="fbars"><span>Support</span><i class="fb"><i style="width:'+Math.round(st.sup)+'%"></i></i><b>'+Math.round(st.sup)+'</b><span>Radicalization</span><i class="fb rad"><i style="width:'+Math.round(st.rad)+'%"></i></i><b>'+Math.round(st.rad)+'</b></div></div>';}).join('')+'</div><p class="note">'+outro+'</p>';}
// how hard each path is, from the balance runs (a Republican or Libertarian rarely wins statewide here; minor parties rarely hold a Democratic district)
const POL_DIFF={rep:{rep:'Hard',ind:'Hard',lib:'Hard'},gov:{rep:'Hard',lib:'Hard',dsa:'Hard',ind:'Hard'}};
function polPartyPicker(table,attr){const D=table===PARTY_GOV?POL_DIFF.gov:POL_DIFF.rep;return'<h3>Which party do you run under?</h3><div class="hall-choices">'+POL_ORDER.map(k=>{const P=table[k],d=D[k]||'Normal';return'<button '+attr+'="'+k+'"><b>As '+esc(P.who)+' <span class="stamp'+(d==='Hard'?'':' ok')+'">'+d+'</span></b><span>'+esc(P.blurb)+'</span></button>';}).join('')+'</div>';}

if(typeof module!=='undefined'&&module.exports)Object.assign(module.exports,{polRepProjection,polRepWhy,polRepReport,polGovReport,polRepGoals,polGovGoals,PARTY_REP,PARTY_GOV,BILL_FAC,polPickRep,polPickGov,polRepMonth,polGovMonth,polRepPrimary,polRepGeneral,polGovPrimary,polGovElect,POL_RSCENES,POL_GSCENES,MA_SHARES});
