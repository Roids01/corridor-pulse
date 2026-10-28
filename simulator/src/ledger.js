// ===== The Ledger: an invented local paper, written each month from what happened in the simulation =====
// Every story is built from facts in the model: inbox events, votes, the households' own life stories and diaries,
// their rents and jobs. Quotes come from the households a story is about; the people are invented, the patterns are not.

// ---- which paper, which place, which households ----
function ldCtx(M,X,role){
  if(role==='hall'){const H=X;return{role,name:H.yearOf&&H.yearOf<1950?'The Chelsea Gazette':'The '+H.name+' Ledger',place:H.name,who:H.role.who==='mayor'?'the mayor':H.role.who==='manager'?'the city manager':'City Hall',
    office:'City Hall',pool:M.hh.filter(h=>h.zone===H.z),nb:h=>typeof nbOf==='function'?nbOf(H,h):H.name,res:H.res||[],approval:H.approval,since:H.t0};}
  if(role==='school'){const H=M.hall;return{role,name:'The Chelsea Ledger',place:'Chelsea',who:'the School Committee chair',office:'the School Committee',pool:M.hh.filter(h=>H&&h.zone===H.z&&h.kids&&h.kids.length),
    nb:h=>H&&typeof nbOf==='function'?nbOf(H,h):'Chelsea',res:X.res||[],approval:X.approval,since:X.t0};}
  if(role==='gov')return{role,name:'The Beacon Hill Ledger',place:'Massachusetts',who:'the Governor',office:'the Governor’s office',pool:M.hh,nb:h=>M.zones[h.zone].name,res:X.res||[],approval:X.approval,since:X.t0};
  return{role,name:'The Beacon Hill Ledger',place:'the '+X.dist+' district',who:X.chamber==='House'?'the representative':'the senator',office:'the State House',pool:typeof repHH==='function'?repHH(M,X):[],nb:h=>M.zones[h.zone].name,res:X.res||[],approval:X.approval,since:X.t0};}
const ldH=(n,k)=>{let x=((n*2654435761)^((k|0)*40503+0x51ed))>>>0;x^=x>>>15;x=Math.imul(x,2246822519)>>>0;x^=x>>>13;return(x>>>0)/4294967296;};
const ldCap=s=>s?s[0].toUpperCase()+s.slice(1):s;
// the paper speaks about the player in the third person
function ldThird(C,s){if(!s)return s;const w=C.who,W=ldCap(w);return String(s).replace(/\bYou were\b/g,W+' was').replace(/\bYou are\b/g,W+' is').replace(/\byou were\b/g,w+' was').replace(/\byou are\b/g,w+' is').replace(/\bYou\b/g,W).replace(/\byou\b/g,w).replace(/\bYour\b/g,W+'’s').replace(/\byour\b/g,w+'’s').replace(/\byourself\b/g,w);}
const ldD=v=>'$'+(Math.round(v/50)*50).toLocaleString('en-US');
const ldNum=n=>['no','one','two','three','four','five','six','seven','eight','nine','ten'][n]||String(n);
function ldWho(C,h){return resName(h.uid)+', '+(typeof descOf==='function'?descOf(h):'a resident')+' from '+C.nb(h);}

// ---- what a household says, from what just happened to it ----
const LD_QUOTES=[[/^Evicted/,['“We had a few weeks to find somewhere. There was nothing in {place} we could afford.”','“The kids are sleeping at my sister’s. We’ll figure out the rest.”']],
  [/payment plan/,['“The judge gave us a plan. We’ll make it, if nothing else goes wrong.”','“We pay a little extra every month now. One bad month and we’re back in court.”']],
  [/^Laid off|lost .*job/i,['“They let a bunch of us go on a Friday. I’ve been looking every day since.”','“Twelve years there. Now I’m filling out applications on my phone at night.”','“I didn’t see it coming. Nobody did.”']],
  [/^The cash job/,['“No notice, no last check. That’s how cash work goes.”','“The boss just stopped calling.”']],
  [/didn’t pay for/,['“Three weeks of work and he never paid. Who do you even call?”','“He said next Friday. That was a month ago.”']],
  [/^Hired by|^Started work/,['“It’s steady work, finally. We can breathe a little.”','“The pay isn’t great, but it’s every week.”','“First interview in months, and they called back the same day.”','“It’s a long trip there, but it’s a job.”']],
  [/Moved in with another family/,['“Two families, one kitchen. It was that or leave {place}.”','“My cousin had a room. We took it.”']],[/Took in another family/,['“They needed a place, and we needed help with the rent.”','“It’s crowded. It’s also the only way either of us stays.”']],
  [/rent went up/i,['“Every year it’s more. We cut back on everything else first.”','“I opened the renewal letter standing in the kitchen and just sat down.”']],[/property tax bill/i,['“It goes up every year, and my income doesn’t.”','“I’ve paid this bill for thirty years. It’s never been this hard.”']],
  [/baby was born/,['“We’re out of room, but we’re happy.”','“She’s already the loudest one in the building.”']],[/^Priced out|^Left .*behind on rent/,['“We loved it here. We just couldn’t pay for it anymore.”','“Twenty years in {place}. Now we’re starting over somewhere we don’t know anyone.”']],
  [/311 call/,['“They came the same week. That never used to happen.”','“I called, and somebody actually came.”']],[/^Moved into an apartment of their own/,['“Our own door again. You don’t know what that means until you’ve shared one.”']],
  [/Retired/,['“Forty years of work. Now we’ll see if we can afford to stay.”','“I’ll finally see my grandkids in the afternoon.”']]];
function ldQuote(C,txt,k){const q=LD_QUOTES.find(x=>x[0].test(txt));if(!q)return null;const a=q[1];return a[Math.floor(ldH(k||0,txt.length)*a.length)].replace('{place}',C.place);}
// this month's human angle: a followed neighbor's diary first, then anyone in the place whose life just changed
function ldVoices(M,C,t,n){const out=[],used=new Set();
  for(const r of C.res){const d=(r.diary||[]).find(e=>e.t===t);if(!d)continue;const q=ldQuote(C,d.txt,r.uid);if(!q||out.some(o=>o.q===q))continue;if(!q)continue;const h=M.hh.find(x=>x.uid===r.uid)||{uid:r.uid};used.add(r.uid);out.push({uid:r.uid,who:r.name+', '+r.desc+' from '+r.nb,q,txt:d.txt,why:d.why,kind:d.kind});if(out.length>=n)return out;}
  const cand=[];for(const h of C.pool){const s=h.story;if(!s||!s.length)continue;const e=s[s.length-1];if(e.t!==t||used.has(h.uid))continue;const q=ldQuote(C,e.txt,h.uid);if(q)cand.push({h,e,q});}
  cand.sort((a,b)=>ldH(a.h.uid,t)-ldH(b.h.uid,t));for(const c of cand){if(out.length>=n)break;if(out.some(o=>o.q===c.q))continue;out.push({uid:c.h.uid,who:ldWho(C,c.h),q:c.q,txt:c.e.txt,kind:/Hired|own again|311|baby/.test(c.e.txt)?'good':'bad'});}
  return out;}

// ---- the numbers box ----
function ldNumbers(M,C,X,t){const P=C.pool,lf=P.filter(h=>!h.ret),u=lf.length?lf.filter(h=>h.emp===null).length/lf.length:0;
  const rents=P.filter(h=>h.renter&&!h.sub&&!h.dbl).map(h=>rentOf(M,h)).sort((a,b)=>a-b),med=rents.length?rents[rents.length>>1]:0;
  const ev=P.filter(h=>(h.story||[]).some(s=>s.t===t&&/^Evicted/.test(s.txt))).length;const hid=typeof hiddenNumbers==='function'?hiddenNumbers(M,P):null;
  const zs=new Set(P.map(h=>h.zone));let open=0;for(const f of M.firms)if(zs.has(f.zone)&&f.vac>0)open++;
  return{u,rent:med*(M.money||1),ap:C.approval,ev,share:hid?hid.shared:0,cash:hid?hid.cash:0,open,n:P.length};}

// ---- classifieds, made from the place's own rents, jobs and comings and goings ----
const LD_JOBS=[['home health aide','medical assistant'],['teacher’s aide','after-school counselor'],['office assistant','bookkeeper'],['line cook','cashier','dishwasher'],['laborer','carpenter’s helper'],['machine operator','warehouse packer'],['fish cutter','dock worker'],['delivery driver','cleaner','warehouse associate'],['housekeeper','airport ramp agent','front desk clerk']];
function ldAds(M,C,X,t){const ads=[],P=C.pool,zs=new Set(P.map(h=>h.zone)),R=v=>'$'+(Math.round(v/25)*25).toLocaleString('en-US');
  const nbs=[...new Set(P.slice(0,400).map(h=>C.nb(h)))];const nbAt=k=>nbs.length?nbs[Math.floor(ldH(t,k)*nbs.length)]:C.place;
  const zr=P.length?M.zones[P[0].zone].rentU*(M.money||1):0;
  if(zr){ads.push({k:'For rent',txt:'2BR, '+nbAt(1)+'. '+R(zr*1.2)+'/mo. Heat not included. First, last and security.'});if(ldH(t,2)<0.6)ads.push({k:'For rent',txt:'Studio near the bus, '+nbAt(3)+'. '+R(zr*0.78)+'/mo. No pets.'});}
  if(P.some(h=>h.dbl))ads.push({k:'Room for rent',txt:'Room in a shared apartment, '+nbAt(4)+'. '+R(zr*0.45)+'/mo, utilities included. Share kitchen and bath.'});
  const firms=M.firms.filter(f=>zs.has(f.zone)&&f.vac>0).sort((a,b)=>ldH(a.id,t)-ldH(b.id,t)).slice(0,3);
  for(const f of firms){const fl=firmLabel(f),jobs=/Hardware|Market|Shop|Store|Books|Pharmacy/.test(fl)?['cashier','stock clerk']:/Grill|Taquer|Kitchen|Bakery|Caf|Diner|Pizza|Restaurant|Catering/.test(fl)?['line cook','dishwasher','server']:/Clinic|Hospital|Care|Health/.test(fl)?['medical assistant','home health aide']:LD_JOBS[f.sec]||LD_JOBS[7],j=jobs[Math.floor(ldH(f.id,t+5)*jobs.length)],hr=f.w*0.42*(M.money||1)/173,cash=typeof CASH_SEC!=='undefined'&&CASH_SEC.includes(f.sec)&&ldH(f.id,9)<0.3;
    ads.push({k:'Help wanted',txt:ldCap(firmLabel(f))+' is hiring a '+j+'. $'+Math.max(15,Math.round(hr))+'/hr.'+(cash?' Cash OK.':' Benefits after 90 days.')+(f.sec===3||f.sec===8?' Spanish a plus.':'')});}
  const left=P.length?M.hh.filter(h=>(h.story||[]).some(s=>s.t===t&&/^(Priced out|Evicted|Moved from|Left )/.test(s.txt))&&zs.has(h.zone)).length:0;
  if(left||ldH(t,6)<0.3)ads.push({k:'Moving sale',txt:'Saturday 8 to 2, '+nbAt(7)+'. Kids’ beds, a couch, dishes. Everything must go.'});
  const mo=(t-1)%12;if(C.role==='hall'&&mo>=2&&mo<=4)ads.push({k:'Public notice',txt:'The City Council will hold a public hearing on next year’s budget. All residents may speak. Interpretation available on request.'});
  if(C.role==='hall'&&X.F&&X.F.city&&Math.floor((t-1)/12)%2===0&&mo>=8&&mo<=9)ads.push({k:'Public notice',txt:'City election in November. Register to vote by the deadline; ask the City Clerk.'});
  const svc=['Tax returns prepared in Spanish and Portuguese. Walk-ins welcome.','English classes, evenings, free. Sign up at the library.','Rides to Logan, flat rate. Call or text.','Citizenship classes Saturdays. Bring your green card.','Childcare in my home, licensed, near the bus.'];
  ads.push({k:'Services',txt:svc[Math.floor(ldH(t,8)*svc.length)]});return ads.slice(0,7);}

// ---- the opinion page: an editorial on the last big decision, and letters signed by the households ----
function ldEditorial(M,C,X,t,num){const r=C.role,since=t-3;
  if(r==='hall'){const H=X,a=H.adoptedLast;
    if(a&&a.t>=since&&a.pr&&a.pr.need){const cut=DEPTS.filter(d=>a.pr.spend[d.k]/a.pr.need[d.k]<0.97).map(d=>d.name.toLowerCase());
      if(cut.length)return{head:'The cuts will land on people who can least absorb them',body:['This year’s budget funds '+cut.join(' and ')+' below what it takes to keep services where they are. City Hall calls that discipline. On '+C.place+'’s streets it means longer waits and fewer people to call.','About '+Math.round((num.share||0)*100)+'% of households here already share an apartment with another family, and many can’t use federal programs when work dries up. For them, city services are the safety net. We’d ask the '+(H.role.who==='mayor'?'mayor':'manager')+' to say plainly which ones will thin out.']};
      if((a.p.levy||0)>2.5||(H.lastVote&&H.lastVote.ballot&&H.lastVote.ballot.pass))return{head:'A bigger tax bill, and what it buys',body:['The levy goes up '+(a.p.levy||0).toFixed(1)+'% this year. That is real money for homeowners on fixed incomes, and landlords will pass some of it to tenants.','In return, services hold. We think that trade is defensible, but only if City Hall shows its work: what each department does with the money, in numbers residents can check.']};
      return{head:'A careful budget for an uneasy year',body:['No deep cuts and no big new taxes. The budget mostly holds the line.','Holding the line is not a plan. Rents are '+(num.rent?'about '+ldD(num.rent)+' a month for a typical apartment':'still climbing')+', and the next budget will be harder. We’d like to hear the plan before the spring.']};}
    const c=H.lastChoice;if(c&&c.t>=since&&c.title&&c.id!=='press'){{const title=c.title,l=c.l||'';
      return{head:'On “'+title+'”',body:['City Hall chose to '+l.replace(/^“|”$/g,'').replace(/^./,x=>x.toLowerCase()).replace(/\.$/,'')+'. '+(c.i===0?'It is the choice that spends money now to spare residents later.':'It is the cheaper choice today, and cheaper choices have a way of coming back.'),'We will be watching who pays for it, in which neighborhoods, and whether City Hall says so out loud.']};}}}
  if(r==='gov'&&X.adopted&&X.adopted.t>=since)return{head:'The state budget, read from the kitchen table',body:['Beacon Hill measures a budget in billions. Families measure it in bus waits, class sizes and whether a MassHealth renewal letter arrives.','The Governor’s budget is now law, after the Legislature’s rewrite. We’ll follow the five households we’ve been writing about to see what it changes.']};
  const P=C.pool,lf=P.filter(h=>!h.ret),u=lf.length?lf.filter(h=>h.emp===null).length/lf.length:0,prev=X.issues&&X.issues[0]?X.issues[0].ed.head:'',C2=[];
  if(r==='school'){C2.push({head:'Class sizes are the budget',body:['Every line in the school budget comes back to one question: how many children in a room with one teacher. '+Math.round(X.ach)+'% of students are meeting expectations on state tests.','When the committee trims, ask which rooms get fuller. When it adds, ask which rooms get smaller.']});
    if(X.absent>25)C2.push({head:'Thirty percent of students are missing school',body:['About '+Math.round(X.absent)+'% of students are chronically absent. Many are working, caring for siblings, or waiting for a bus that comes late.','Attendance is not a discipline problem. It is a family-budget problem, and the city and the schools should treat it as one.']});
    if(X.onTime<88)C2.push({head:'The bus is part of the classroom',body:['Buses are on time '+Math.round(X.onTime)+'% of mornings. A late bus is a missed breakfast and a missed first period.','Fixing transportation is the cheapest academic program the committee could buy.']});}
  if(r==='gov'){if(X.fund<1)C2.push({head:'The T is the budget story',body:['The MBTA is funded at '+Math.round(X.fund*100)+'% of what level service costs. On the platform, that number is a longer wait.','Every other promise in the budget depends on people getting to work.']});
    C2.push({head:'The uninsured are a number with names',body:['About '+(X.uninsured*100).toFixed(1)+'% of residents have no health coverage. Most lost it to paperwork, not to choice.','Massachusetts led the country on coverage. Keeping that lead is cheaper than losing it.']});}
  if(r==='rep')C2.push({head:'What the district needs from Beacon Hill',body:['The district sends one vote to the State House and gets back a share of a $60 billion budget. Local aid, school aid and the T decide most of what residents feel.','We’ll judge this session by what comes home, not by what gets said on the floor.']});
  if(num.share>0.08)C2.push({head:'Doubling up is the housing story nobody counts',body:['About '+Math.round(num.share*100)+'% of households here share an apartment with another family. They don’t show up as evictions or as homeless. They show up as two families and one kitchen.','Any housing plan that doesn’t count them is counting the wrong thing.']});
  if(num.cash>0.06)C2.push({head:'The paycheck with no stub',body:['About '+Math.round(num.cash*100)+'% of workers here are paid in cash. When that work ends, there is no unemployment check, and when a boss doesn’t pay, there is nobody to call.','A worker center costs less than one bad winter of it.']});
  C2.push({head:u>0.07?'Jobs first':'Rents first',body:[u>0.07?'One in '+Math.round(1/Math.max(0.02,u))+' working-age adults here is out of work. Everything else waits on that.':'Rents keep rising faster than pay. That is the story under almost every other story in this paper.','We’d like '+C.who+' to tell us, in one sentence, what the plan is.']});
  const fresh=C2.filter(e=>e.head!==prev);return fresh[Math.floor(ldH(t,13)*fresh.length)]||C2[0];
  return num.share>0.08?{head:'Doubling up is the housing story nobody counts',body:['About '+Math.round(num.share*100)+'% of households here share an apartment with another family. They don’t show up as evictions or as homeless. They show up as two families and one kitchen.','Any housing plan that doesn’t count them is counting the wrong thing.']}:
    {head:u>0.07?'Jobs first':'Rents first',body:[u>0.07?'One in '+Math.round(1/Math.max(0.02,u))+' working-age adults here is out of work. Everything else waits on that.':'Rents keep rising faster than pay. That is the story under almost every other story in this paper.','We’d like '+C.who+' to tell us, in one sentence, what the plan is.']};}
function ldLetters(M,C,X,t){const L=[];
  const LT=[[/property tax bill goes up about (\$[\d,]+)/,m=>'Our tax bill goes up about '+m[1]+' again this year. I’m on a fixed income, like a lot of my neighbors. Does anyone at '+C.office+' do this math before voting?'],
    [/rent went up (\$[\d,]+)/,m=>'Our rent went up '+m[1]+' a month. We haven’t had a raise that big in years. What is '+C.office+' doing about rents?'],
    [/311 call they made got fixed: ([^.]+)/,m=>'Credit where it’s due: we called 311 about '+m[1]+', and crews came. Please keep it up.'],
    [/school is losing an aide|classes will be bigger/,()=>'Our kids’ school is losing staff next year. The kids notice before anyone else does.'],[/school is (adding|hiring)|is hiring teachers/,()=>'Our kids’ school is hiring. Thank you. Please keep it that way.'],
    [/wasn’t plowed/,()=>'Our street wasn’t plowed for three days. My neighbor is in a wheelchair. Main streets first can’t mean side streets never.'],
    [/payment plan|Evicted|behind on rent/,()=>'We fell behind on rent this year. We’re working, and it still isn’t enough. I’m writing because I know we’re not the only ones.'],
    [/new councillor/,()=>'We have a new councillor. We’ll be at the next meeting, and so will our neighbors.'],[/turned down/,()=>'Our councillor asked the city for something small for our street. The answer was no. We noticed.'],
    [/is going in down the street/,()=>'Thank you for the improvements on our street. People stop and talk there now.'],[/The train is running less often/,()=>'The train comes less often now and my commute is an hour each way. The state budget has a face, and it’s waiting on the platform.'],
    [/MassHealth/,()=>'A neighbor lost her MassHealth over a missing form. She’s afraid to go to the doctor now. Please make the paperwork easier.'],[/override/,()=>'The town is talking about an override. Before anyone asks us for more, tell us where the state’s share went.']];
  for(const r of C.res){if(L.length>=2)break;const d=(r.diary||[]).find(e=>t-e.t<=1);if(!d)continue;const f=LT.find(x=>x[0].test(d.txt));if(!f)continue;const m=d.txt.match(f[0]);
    L.push({from:r.name.split(' ')[0]+' '+r.name.split(' ').slice(-1)[0][0]+'., '+r.nb,body:f[1](m)});}
  if(C.role==='hall'&&X.orgs){X.ldOrgT=X.ldOrgT||{};const o=X.orgs.filter(x=>t-(X.ldOrgT[x.id]||-99)>=6).sort((a,b)=>Math.abs(b.rel-0.5)-Math.abs(a.rel-0.5))[0];if(o&&Math.abs(o.rel-0.5)>0.15){X.ldOrgT[o.id]=t;const d=orgDef(X,o.id);
    const SP={biz:'the Broadway business owners',devs:'Chelsea’s developers',industry:'the waterfront industries',unions:'the city and school unions'};L.push({from:'A spokesperson for '+(SP[d.role]||d.name),body:o.rel>0.5?'The city has listened to our members this year, and it shows. We hope it keeps listening.':'We have asked: '+(o.ask||'a seat at the table').replace(/^./,c=>c.toLowerCase())+'. We are still waiting. Our members vote.'});}}
  if(C.role==='hall'&&X.board){const b=X.board.find(x=>(x.mem||[]).some(m=>m.kind==='grudge'&&t-m.t<=2));if(b){const m=b.mem.find(x=>x.kind==='grudge');L.push({from:(typeof cTitle==='function'?cTitle(X):'Councillor')+' '+b.name+', '+b.seat,body:'My constituents remember. '+m.txt.replace(/^You /,'The administration ')+'.'});}}
  return L.slice(0,3);}

// ---- the Thousand Households: one household's life, every issue ----
function ldFeature(M,C,X,t){const seen=X.ldFeat=X.ldFeat||[];const cand=C.pool.filter(h=>(h.story||[]).length>=2&&!seen.includes(h.uid));if(!cand.length)return null;
  const h=cand.sort((a,b)=>ldH(a.uid,t*3)-ldH(b.uid,t*3))[0];seen.push(h.uid);if(seen.length>200)seen.shift();
  const s=[];for(const e of h.story.slice().reverse()){if(!s.some(x=>x.txt===e.txt))s.unshift(e);if(s.length>=3)break;}const nm=resName(h.uid),first=nm.split(' ')[0],tags=[];
  if(h.dbl)tags.push('They live with another family and split the rent.');if(h.guests>0)tags.push('Another family lives with them now, to share the rent.');if(h.cash)tags.push('The work is paid in cash: no pay stub, no unemployment insurance if it ends.');
  if(h.inel)tags.push('They can’t use federal programs like unemployment insurance.');if(h.lep)tags.push('At City Hall, they need an interpreter.');if((h.arr||0)>=1)tags.push('They are '+ldNum(h.arr)+' month'+(h.arr>1?'s':'')+' behind on rent.');
  const job=h.emp!==null?(h.firm?'works at '+firmLabel(h.firm):'works'):h.ret?'is retired':'is looking for work',home=h.renter?(h.sub?'rents a subsidized apartment':'rents, for about '+ldD(rentOf(M,h)*(M.money||1))+' a month'):'owns the home';
  const kids=h.kids&&h.kids.length?ldCap(ldNum(h.kids.length))+' kid'+(h.kids.length>1?'s':'')+' at home. ':'';
  return{uid:h.uid,name:nm,head:nm+', '+C.nb(h),body:[first+' '+job+' and '+home+'. '+kids+tags.join(' '),'The last few things that happened to this household, from its own record: '+s.map(e=>e.txt.replace(/\.$/,'')).join('; ')+'.'],
    close:'Of the thousand households this paper follows, '+first+'’s is one. Next issue, another.'};}

// ---- the lead story: this month's headline, then the people in it ----
function ldLead(M,C,X,t,num,voices){const pr=X.press&&X.press.t===t-1&&X.press.story?X.press:null;
  let p=(X.paper||[]).find(x=>x.t===t)||(X.paper||[])[0];if(pr){const nh=typeof noteHead==='function'?noteHead(pr.story):null;p={head:nh?nh.head:pr.story.split(/[.:;]/)[0],sub:''};}if(!p)return null;
  const notes=(X.inbox||[]).filter(n=>t-n.t<=2).map(n=>n.txt.replace(/^1 311 request/,'One 311 request')),body=[];
  // a quiet month at City Hall is a good month to lead with the households
  if(/quiet month|Little news|No big votes|between fights|^At City Hall|^Schools: \d|: \d+% approve|^A quiet|^Quiet/i.test(p.head)&&voices[0]){const v=voices[0],nb=v.who.split(' from ').slice(-1)[0],fn=v.who.split(' ')[0],x=v.txt;
    const hd=/baby/.test(x)?'A new baby in '+nb:/^Hired|^Started work/.test(x)?fn+' of '+nb+' is back at work':/^Laid off|lost .*job/i.test(x)?'Layoffs reach '+nb:/Evicted/.test(x)?'An eviction in '+nb:/another family/.test(x)?'Two families, one apartment, in '+nb:/rent went up/i.test(x)?'Another rent increase in '+nb:/311/.test(x)?'Fixed on '+nb+'’s streets':/tax bill/.test(x)?'Tax bills arrive in '+nb:/payment plan/.test(x)?'Housing court, and a payment plan, in '+nb:/Retired/.test(x)?'A retirement in '+nb+', and a question about staying':/cash job|didn’t pay/.test(x)?'Cash work, and what it costs, in '+nb:'Voices from '+nb;
    if(hd){p={head:hd,sub:''};voices.push(voices.shift());}}
  if(/^[A-Z][^\s:]+ [^:]+ of [^:]+$/.test(p.head)){const n=notes.find(x=>x.indexOf(p.head+':')===0);if(n){const what=n.slice(p.head.length+1).trim().replace(/\.$/,''),nb=p.head.split(' of ').slice(1).join(' of ');p={head:ldCap(what)+' in '+nb,sub:p.sub};}}
  const fact=pr?pr.story:notes.find(n=>{const h=typeof noteHead==='function'?noteHead(n):null;return h&&h.head===p.head||n.indexOf(p.head.slice(0,24))===0||p.sub&&n.indexOf(p.sub.slice(0,30))>=0;})||null;if(fact)body.push(ldThird(C,fact.replace(/^./,c=>c.toUpperCase())));
  const sq=q=>q.replace(/[.!?]”$/,',”');const v=voices[0];if(v)body.push(sq(v.q)+' said '+v.who+'.'+(v.why?' '+v.why:''));
  if(pr)body.push(pr.choice===0?'Asked about it, '+C.who+' said: “'+pr.quote+'”':pr.choice===1?ldCap(C.who)+' declined to comment.':ldCap(C.who)+'’s office called it “'+pr.quote+'.” '+(pr.checked?'The Ledger checked: '+pr.check:''));
  if(voices[1])body.push('Elsewhere in '+C.place+', '+voices[1].who.split(',')[0]+' put it this way: '+voices[1].q);
  if(num.n>=80)body.push('Unemployment here is '+(num.u*100).toFixed(1)+'%, and a typical apartment rents for about '+ldD(num.rent)+' a month.');
  return{head:ldThird(C,p.head),deck:p.sub&&p.sub!==fact&&!/^Unemployment .* approval/.test(p.sub)?ldThird(C,p.sub):'',body,fact:fact||''};}
function ldBriefs(C,X,t,lead){const seen=new Set([lead&&lead.head]);const out=[];
  for(const n of (X.inbox||[]).filter(n=>t-n.t<=1&&n.txt!==(lead&&lead.fact))){const h=typeof noteHead==='function'?noteHead(n.txt):null;const head=h?h.head:n.txt.split(/[.:;]/)[0];if(seen.has(head)||head.length>90)continue;seen.add(head);out.push({head:ldThird(C,head),body:ldThird(C,n.txt)});if(out.length>=3)break;}
  return out;}
function ldCartoon(lead,num){const h=(lead&&lead.head||'').toLowerCase();return /\b(cuts?|trims?|layoffs?)\b|budget/.test(h)?'knife':/\brent|evict|priced out|housing|apartment/.test(h)?'ladder':/elect|\bvotes?\b|\bseats?\b|council/.test(h)?'ballot':/\bbus(es)?\b|mbta|\btrains?\b|transit|\bthe t\b/.test(h)?'bus':/strike|picket|protest|crowd/.test(h)?'picket':num.share>0.12?'ladder':null;}

// ---- an issue a month ----
function ledgerMonth(M,X,role,t){if(!X||X.over||!X.paper)return;X.issues=X.issues||[];if(X.issues.some(i=>i.t===t))return;
  const C=ldCtx(M,X,role);if(!C.pool.length)return;const num=ldNumbers(M,C,X,t),voices=ldVoices(M,C,t,2),lead=ldLead(M,C,X,t,num,voices);if(!lead)return;
  const iss={t,no:X.issues.length+1,name:C.name,place:C.place,lead,briefs:ldBriefs(C,X,t,lead),num,feature:ldFeature(M,C,X,t),ads:ldAds(M,C,X,t),ed:ldEditorial(M,C,X,t,num),letters:ldLetters(M,C,X,t),cartoon:ldCartoon(lead,num),
    feed:role==='hall'&&typeof onlineFeed==='function'?onlineFeed(M,X).slice(0,3):[]};
  X.issues.unshift(iss);if(X.issues.length>60)X.issues.length=60;}

// ---- the commemorative issue at the end of a term ----
function ledgerFinal(M,X,role){const C=ldCtx(M,X,role),I=X.issues||[];if(!I.length)return null;const first=I[I.length-1],last=I[0];
  const heads=I.slice().reverse().filter((x,i)=>i%Math.max(1,Math.floor(I.length/5))===0).slice(0,5).map(x=>({t:x.t,head:x.lead.head}));
  const fol=(C.res||[]).map(r=>r.name+' of '+r.nb+': '+(r.here?((r.diary||[])[0]?(r.diary[0].txt):'still here'):'moved away'));
  const P=C.pool,gone=(X.res||[]).filter(r=>!r.here).length;
  return{t:M.t,name:C.name,head:'The term in review: '+C.place+', '+I.length+' issues later',then:first.num,now:last.num,heads,fol,gone,place:C.place};}

// ---- the reporter calls before a big story runs (City Hall and the Governor) ----
function pressDue(M,X,t){const mo=(t-1)%12;if(X.tax&&(mo===11||mo===0))return null;if(X.board&&mo>=2&&mo<=5)return null;// never in the way of a budget
  const n=(X.inbox||[]).filter(x=>x.t===t&&(x.kind==='bad'||x.kind==='warn'));return n.length&&M.t-(X.pressT||X.t0)>=4&&!X.pending?n[0]:null;}
function pressQuote(txt,choice){return choice===0?'We know this is hard on families. Here is what we are doing about it, and we’ll report back in a month.':'a temporary adjustment that residents will barely notice';}
function pressPick(M,X,t){const n=pressDue(M,X,t);if(!n)return false;X.pressT=t;X.pressStory=n.txt;return true;}
function pressChoose(M,X,i){const txt=X.pressStory||'';X.press={t:M.t,choice:i,quote:pressQuote(txt,i),story:txt};
  if(i===0)X.buzz=(X.buzz||0)+(X.approval>=0.45?0.01:0.004);else if(i===1)X.buzz=(X.buzz||0)-0.008;else{X.buzz=(X.buzz||0)+0.015;if(ldH(M.t,77)<0.4){X.press.checked=true;X.press.check='residents describe something bigger than that. The full story is below.';X.buzz-=0.035;}}}
if(typeof EVENTS!=='undefined')EVENTS.push({id:'press',rep:true,when:()=>false,title:(M,H)=>'The Ledger is on the phone',
  txt:(M,H)=>'A reporter from '+ldCtx(M,H,'hall').name+' is writing about this for the next issue: “'+(H.pressStory||'')+'” They want a comment from '+ldCtx(M,H,'hall').who+' by tonight.',
  ch:[{l:'Answer on the record',n:'Own it; say what you’ll do',fx:(M,H)=>pressChoose(M,H,0)},{l:'Decline to comment',n:'Safe today; it reads badly',fx:(M,H)=>pressChoose(M,H,1)},{l:'Put it in the best light',n:'Helps now, unless they check',fx:(M,H)=>pressChoose(M,H,2)}]});
if(typeof GEVENTS!=='undefined')GEVENTS.push({id:'gpress',when:()=>false,title:'The Beacon Hill Ledger is on the phone',
  txt:(M,G)=>'A State House reporter is writing about this for the next issue: “'+(G.pressStory||'')+'” They want a comment from the Governor’s office by tonight.',
  ch:[{l:'Answer on the record',n:'Own it; say what you’ll do',fx:(M,G)=>pressChoose(M,G,0)},{l:'Decline to comment',n:'Safe today; it reads badly',fx:(M,G)=>pressChoose(M,G,1)},{l:'Put it in the best light',n:'Helps now, unless they check',fx:(M,G)=>pressChoose(M,G,2)}]});

// ---- households organize: a petition from an unhappy district ----
const LD_ASK={tax:['to freeze property taxes for seniors',(M,H)=>{H.buzz=(H.buzz||0)+0.01;}],schools:['for more aides in their school',(M,H)=>{H.q.schools=Math.min(98,H.q.schools+1);}],safety:['for a walking beat and better lighting',(M,H)=>{H.q.safety=Math.min(98,H.q.safety+1);}],
  roads:['to fix the worst streets and sidewalks',(M,H)=>{H.q.works=Math.min(98,H.q.works+1);}],housing:['for rental help and a stop to evictions',(M,H)=>{const z=M.zones[H.z];z.evictHelp=Math.max(0.5,(z.evictHelp||1)*0.92);}],
  jobs:['for a job training program in the neighborhood',(M,H)=>{M.zones[H.z].workerCtr=1;}],env:['to cut truck traffic and plant trees',(M,H)=>{H.env=(H.env||50)+1.5;}]};
function petitionPrep(M,H){if(!H.nd||!H.board)return false;const b=H.board.filter(x=>/^District/.test(x.seat)&&x.mood<-0.08).sort((a,c)=>a.mood-c.mood)[0];if(!b)return false;
  const k=typeof worst==='function'?worst(M,H,b):'housing',d=M.hh.filter(h=>h.zone===H.z&&typeof distOf==='function'&&distOf(H,h)===b.i).length;
  H.petition={i:b.i,k,cl:b.name,n:Math.max(40,Math.round(d*(H.scale||20)*0.12/10)*10),where:typeof distWhere==='function'?distWhere(H,b)||b.seat:b.seat};return true;}
if(typeof EVENTS!=='undefined')EVENTS.push({id:'petition',rep:true,when:()=>false,// scheduled after the paper goes out (govern.js)
  title:(M,H)=>H.petition?H.petition.n.toLocaleString('en-US')+' signatures from '+H.petition.where:'A petition',
  txt:(M,H)=>{const p=H.petition;return p?'Residents of '+p.where+' delivered a petition with '+p.n.toLocaleString('en-US')+' signatures, asking the city '+(LD_ASK[p.k]||LD_ASK.housing)[0]+'. Their councillor, '+p.cl+', is standing with them on the City Hall steps. Neighbors you’ve never met know each other now.':'';},
  ch:[{l:'Meet them and commit to it',n:'Some money; the district notices',fx:(M,H)=>{const p=H.petition;(LD_ASK[p.k]||LD_ASK.housing)[1](M,H);fxRes(H,S$(H,0.15));const b=H.board.find(x=>x.name===p.cl);if(b){b.trust=Math.min(1,b.trust+0.08);if(typeof remember==='function')remember(b,M.t,'favor','You answered the '+p.where+' petition');}(H.dBoost=H.dBoost||[]).push({i:p.i,t:M.t,what:'what the petition asked for',name:p.cl});}},
    {l:'Meet them; promise to study it',n:'No money yet; a little goodwill',fx:(M,H)=>{H.buzz=(H.buzz||0)+0.004;}},
    {l:'Send a staff member to take the petition',n:'No cost; the district takes it personally',fx:(M,H)=>{const p=H.petition,b=H.board.find(x=>x.name===p.cl);if(b){b.trust=Math.max(0,b.trust-0.06);if(typeof remember==='function')remember(b,M.t,'grudge','You sent staff to take the '+p.where+' petition');}H.buzz=(H.buzz||0)-0.008;}}]});

if(typeof module!=='undefined'&&module.exports)Object.assign(module.exports,{ledgerMonth,ledgerFinal,ldCtx,pressPick,pressChoose,petitionPrep});
