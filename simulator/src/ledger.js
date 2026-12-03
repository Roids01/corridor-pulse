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
// (only outside quotation marks: what people said to you stays as they said it)
function ldThird(C,s){if(!s)return s;const w=C.who,W=ldCap(w);
  return String(s).split(/(“[^”]*”)/).map((g,i)=>i%2?g:g.replace(/\bYou were\b/g,W+' was').replace(/\bYou are\b/g,W+' is').replace(/\byou were\b/g,w+' was').replace(/\byou are\b/g,w+' is').replace(/\bYou\b/g,W).replace(/\byou\b/g,w).replace(/\bYour\b/g,W+'’s').replace(/\byour\b/g,w+'’s').replace(/\byourself\b/g,w).replace(/\bchair chair\b/g,'chair')).join('');}
// first sentence and the rest, without being fooled by "Dr." or "6 a.m."
const LD_ABBR=/\b(Dr|Mr|Mrs|Ms|Sr|Jr|St|Mt|Ave|No|vs|Gov|Sen|Rep|Lt|Gen|a\.m|p\.m|U\.S)\./g;
function ldFirst(x){const P=String(x).replace(LD_ABBR,m=>m.replace(/\./g,'\u0001')),u=y=>y.replace(/\u0001/g,'.');const i=P.search(/[.!?;](\s|$)/);if(i<0)return[u(P).trim(),''];const keep=P[i]==='?'||P[i]==='!';return[u(P.slice(0,keep?i+1:i)).trim(),u(P.slice(i+1)).trim()];}
const ldLow=x=>String(x).replace(/^(The|A|An|Your) /,m=>m.toLowerCase());
const ldShort=C=>C.role==='school'?'the chair':C.who;
const ldD=v=>'$'+(Math.round(v/50)*50).toLocaleString('en-US');
const ldNum=n=>['no','one','two','three','four','five','six','seven','eight','nine','ten'][n]||String(n);
function ldWho(C,h){return resName(h.uid)+', '+(typeof descOf==='function'?descOf(h):'a resident')+' from '+C.nb(h);}

// ---- what a household says, from what just happened to it ----
const LD_QUOTES=[[/^Evicted/,['“We had a few weeks to find somewhere. There was nothing in {place} we could afford.”','“The kids are sleeping at my sister’s. We’ll figure out the rest.”']],
  [/payment plan/,['“The judge gave us a plan. We’ll make it, if nothing else goes wrong.”','“We pay a little extra every month now. One bad month and we’re back in court.”']],
  [/^Laid off|lost .*job/i,['“They let a bunch of us go on a Friday. I’ve been looking every day since.”','“Twelve years there. Now I’m filling out applications on my phone at night.”','“I didn’t see it coming. Nobody did.”','“They said it was the economy. The rent doesn’t care why.”','“I’ve got maybe two months of savings. Then I don’t know.”','“I keep telling the kids it’s temporary.”']],
  [/without work/i,['“Six months of applications. You start to wonder what they see when they read your name.”','“The unemployment runs out soon. I try not to count the weeks.”','“I take whatever shifts I can find. It isn’t the same as a job.”']],
  [/^The cash job/,['“No notice, no last check. That’s how cash work goes.”','“The boss just stopped calling.”']],
  [/didn’t pay for/,['“Three weeks of work and he never paid. Who do you even call?”','“He said next Friday. That was a month ago.”']],
  [/^Hired by|^Started work/,['“It’s steady work, finally. We can breathe a little.”','“The pay isn’t great, but it’s every week.”','“First interview in months, and they called back the same day.”','“It’s a long trip there, but it’s a job.”','“I start Monday. I already bought the work shoes.”','“My cousin vouched for me. That’s how most jobs happen here.”','“It’s fewer hours than I wanted, but it’s a start.”','“We paid the light bill the day the first check cleared.”','“Night shift. Somebody has to do it, and now it’s me.”','“They train you. That was the part that sold me.”']],
  [/Moved in with another family/,['“Two families, one kitchen. It was that or leave {place}.”','“My cousin had a room. We took it.”']],[/Took in another family/,['“They needed a place, and we needed help with the rent.”','“It’s crowded. It’s also the only way either of us stays.”']],
  [/rent went up/i,['“Every year it’s more. We cut back on everything else first.”','“I opened the renewal letter standing in the kitchen and just sat down.”','“The landlord says taxes went up. Everything went up.”','“We’re looking at places farther out. Lynn, maybe Revere.”']],[/property tax bill/i,['“It goes up every year, and my income doesn’t.”','“I’ve paid this bill for thirty years. It’s never been this hard.”']],
  [/baby was born/,['“We’re out of room, but we’re happy.”','“She’s already the loudest one in the building.”','“Nobody’s sleeping, and nobody minds.”','“Her grandmother flew in from home to meet her.”']],[/^Priced out|^Left .*behind on rent/,['“We loved it here. We just couldn’t pay for it anymore.”','“Twenty years in {place}. Now we’re starting over somewhere we don’t know anyone.”']],
  [/311 call/,['“They came the same week. That never used to happen.”','“I called, and somebody actually came.”']],[/^Moved into an apartment of their own/,['“Our own door again. You don’t know what that means until you’ve shared one.”']],
  [/Retired/,['“Forty years of work. Now we’ll see if we can afford to stay.”','“I’ll finally see my grandkids in the afternoon.”']]];
function ldQuote(C,txt,k){const q=LD_QUOTES.find(x=>x[0].test(txt));if(!q)return null;const a=q[1],recent=C.X&&C.X.ldQ||[],i0=Math.floor(ldH(k||0,txt.length)*a.length);
  for(let j=0;j<a.length;j++){const x=a[(i0+j)%a.length].replace('{place}',C.place);if(!recent.includes(ldQN(x)))return x;}return null;}
const ldQN=q=>q.replace(/[.,!?]”$/,'”');
// a followed neighbor's description, kept true to their life now: a commuter who loses the job isn't a commuter any more
function ldDesc(r,h){const k=typeof RES_KINDS!=='undefined'&&RES_KINDS.find(x=>x[0]===r.kind);if(!k||!h||h.emp===undefined||k[2](h))return r.desc;return typeof descOf==='function'?descOf(h):r.desc;}
// this month's human angle: a followed neighbor's diary first, then anyone in the place whose life just changed
function ldVoices(M,C,t,n){const out=[],used=new Set();
  for(const r of C.res){const d=(r.diary||[]).find(e=>e.t===t);if(!d)continue;const q=ldQuote(C,d.txt,r.uid);if(!q||out.some(o=>o.q===q))continue;if(!q)continue;const h=M.hh.find(x=>x.uid===r.uid)||{uid:r.uid};used.add(r.uid);out.push({uid:r.uid,who:r.name+', '+ldDesc(r,h)+' from '+r.nb,q,txt:d.txt,why:d.why,kind:d.kind});if(out.length>=n)return out;}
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
// the paper never runs the same editorial twice in six issues; with nothing new to say, it skips the editorial
function ldEditorial(M,C,X,t,num){const recent=new Set((X.issues||[]).slice(0,6).map(i=>i.ed&&i.ed.head).filter(Boolean));
  let e=ldEditorial0(M,C,X,t,num,recent,false);if(e&&recent.has(e.head))e=ldEditorial0(M,C,X,t,num,recent,true);return e&&!recent.has(e.head)?e:null;}
const ldTen=p=>{const n=Math.round(p*10);return n<=1?'One in ten':n>=5?'Half':['','One','Two','Three','Four'][n]+' in ten';};
function ldEditorial0(M,C,X,t,num,recent,noDec){const r=C.role,since=t-3;
  if(r==='hall'&&!noDec){const H=X,a=H.adoptedLast;
    if(a&&a.t>=since&&a.pr&&a.pr.need){const cut=DEPTS.filter(d=>a.pr.spend[d.k]/a.pr.need[d.k]<0.97).map(d=>d.name.toLowerCase());
      if(cut.length)return{head:'The cuts will land on people who can least absorb them',body:['This year’s budget funds '+cut.join(' and ')+' below what it takes to keep services where they are. City Hall calls that discipline. On '+C.place+'’s streets it means longer waits and fewer people to call.','About '+Math.round((num.share||0)*100)+'% of households here already share an apartment with another family, and many can’t use federal programs when work dries up. For them, city services are the safety net. We’d ask the '+(H.role.who==='mayor'?'mayor':'manager')+' to say plainly which ones will thin out.']};
      if((a.p.levy||0)>2.5||(H.lastVote&&H.lastVote.ballot&&H.lastVote.ballot.pass))return{head:'A bigger tax bill, and what it buys',body:['The levy goes up '+(a.p.levy||0).toFixed(1)+'% this year. That is real money for homeowners on fixed incomes, and landlords will pass some of it to tenants.','In return, services hold. We think that trade is defensible, but only if City Hall shows its work: what each department does with the money, in numbers residents can check.']};
      return{head:'A careful budget for an uneasy year',body:['No deep cuts and no big new taxes. The budget mostly holds the line.','Holding the line is not a plan. Rents are '+(num.rent?'about '+ldD(num.rent)+' a month for a typical apartment':'still climbing')+', and the next budget will be harder. We’d like to hear the plan before the spring.']};}
    const c=H.lastChoice;if(c&&c.t>=since&&c.title&&c.id!=='press'){{const title=c.title,l=c.l||'';
      return{head:'On “'+title+'”',body:[ldCap(C.who)+' chose to '+l.replace(/^“|”$/g,'').replace(/^./,x=>x.toLowerCase()).replace(/\.$/,'')+'. '+(c.i===0?'It is the choice that spends money now to spare residents later.':'It is the cheaper choice today, and cheaper choices have a way of coming back.'),'We will be watching who pays for it, in which neighborhoods, and whether City Hall says so out loud.']};}}}
  if(r==='gov'&&!noDec&&X.adopted&&X.adopted.t>=since)return{head:'The state budget, read from the kitchen table',body:['Beacon Hill measures a budget in billions. Families measure it in bus waits, class sizes and whether a MassHealth renewal letter arrives.','The Governor’s budget is now law, after the Legislature’s rewrite. We’ll follow the five households we’ve been writing about to see what it changes.']};
  const P=C.pool,lf=P.filter(h=>!h.ret),u=lf.length?lf.filter(h=>h.emp===null).length/lf.length:0,C2=[];
  if(r==='school'){C2.push({head:'Class sizes are the budget',body:['Every line in the school budget comes back to one question: how many children in a room with one teacher. '+Math.round(X.ach)+'% of students are meeting expectations on state tests.','When the committee trims, ask which rooms get fuller. When it adds, ask which rooms get smaller.']});
    if(X.absent>25)C2.push({head:ldTen(X.absent/100)+' students are missing school',body:['About '+Math.round(X.absent)+'% of students are chronically absent. Many are working, caring for siblings, or waiting for a bus that comes late.','Attendance is not a discipline problem. It is a family-budget problem, and the city and the schools should treat it as one.']});
    if(X.onTime<88)C2.push({head:'The bus is part of the classroom',body:['Buses are on time '+Math.round(X.onTime)+'% of mornings. A late bus is a missed breakfast and a missed first period.','Fixing transportation is the cheapest academic program the committee could buy.']});
    C2.push({head:'Special education is a promise in writing',body:['Every child with a special-education plan has a written promise from this district: the hours, the aide, the therapy. When an aide job sits empty, the promise breaks one school day at a time.','The committee should publish, every month, how many plans are fully staffed. Parents shouldn’t have to hire a lawyer to find out.']});
    C2.push({head:'Newcomers are Chelsea’s students too',body:['Children arriving from other countries enroll all year long, not just in September. Many need English classes before anything else in the school day makes sense.','Waiting for the state to send the money first means a semester lost. The state pays late; the children don’t grow up late.']});
    C2.push({head:'Every move costs a child months',body:['When rent goes up, children change schools. Teachers here can name the students who moved twice this year, and what it cost them.','The committee can’t set rents. It can make sure a child who moves within Chelsea keeps the same school and the same bus.']});}
  if(r==='gov'){if(X.fund<1)C2.push({head:'The T is the budget story',body:['The MBTA is funded at '+Math.round(X.fund*100)+'% of what level service costs. On the platform, that number is a longer wait.','Every other promise in the budget depends on people getting to work.']});
    C2.push({head:'The uninsured are a number with names',body:['About '+(X.uninsured*100).toFixed(1)+'% of residents have no health coverage. Most lost it to paperwork, not to choice.','Massachusetts led the country on coverage. Keeping that lead is cheaper than losing it.']});}
  if(r==='rep')C2.push({head:'What the district needs from Beacon Hill',body:['The district sends one vote to the State House and gets back a share of a $60 billion budget. Local aid, school aid and the T decide most of what residents feel.','We’ll judge this session by what comes home, not by what gets said on the floor.']});
  if(num.share>0.08)C2.push({head:'Doubling up is the housing story nobody counts',body:['About '+Math.round(num.share*100)+'% of households here share an apartment with another family. They don’t show up as evictions or as homeless. They show up as two families and one kitchen.','Any housing plan that doesn’t count them is counting the wrong thing.']});
  if(num.cash>0.06)C2.push({head:'The paycheck with no stub',body:['About '+Math.round(num.cash*100)+'% of workers here are paid in cash. When that work ends, there is no unemployment check, and when a boss doesn’t pay, there is nobody to call.','A worker center costs less than one bad winter of it.']});
  if(r!=='school')C2.push({head:u>0.07?'Jobs first':'Rents first',body:[u>0.07?'One in '+Math.round(1/Math.max(0.02,u))+' working-age adults here is out of work. Everything else waits on that.':'Rents keep rising faster than pay. That is the story under almost every other story in this paper.','We’d like '+C.who+' to tell us, in one sentence, what the plan is.']});
  const fresh=C2.filter(e=>!recent.has(e.head));return fresh.length?fresh[Math.floor(ldH(t,13)*fresh.length)]:null;}
function ldLetters(M,C,X,t){const L=[];
  const LT=[[/property tax bill goes up about (\$[\d,]+)/,m=>'Our tax bill goes up about '+m[1]+' again this year. I’m on a fixed income, like a lot of my neighbors. Does anyone at '+C.office+' do this math before voting?'],
    [/rent went up (\$[\d,]+)/,m=>C.role==='school'?'Our rent went up '+m[1]+' a month. If we have to move again, the kids change schools again. Does the committee know how often that happens?':'Our rent went up '+m[1]+' a month. We haven’t had a raise that big in years. What is '+C.office+' doing about rents?'],
    [/311 call they made got fixed: ([^.]+)/,m=>'Credit where it’s due: we called 311 about '+m[1]+', and crews came. Please keep it up.'],
    [/school is losing an aide|classes will be bigger/,()=>'Our kids’ school is losing staff next year. The kids notice before anyone else does.'],[/school is (adding|hiring)|is hiring teachers/,()=>'Our kids’ school is hiring. Thank you. Please keep it that way.'],
    [/wasn’t plowed/,()=>'Our street wasn’t plowed for three days. My neighbor is in a wheelchair. Main streets first can’t mean side streets never.'],
    [/payment plan|Evicted|behind on rent/,()=>'We fell behind on rent this year. We’re working, and it still isn’t enough. I’m writing because I know we’re not the only ones.'],
    [/new councillor/,()=>'We have a new councillor. We’ll be at the next meeting, and so will our neighbors.'],[/turned down/,()=>'Our councillor asked the city for something small for our street. The answer was no. We noticed.'],
    [/is going in down the street/,()=>'Thank you for the improvements on our street. People stop and talk there now.'],[/The train is running less often/,()=>'The train comes less often now and my commute is an hour each way. The state budget has a face, and it’s waiting on the platform.'],
    [/MassHealth/,()=>'A neighbor lost her MassHealth over a missing form. She’s afraid to go to the doctor now. Please make the paperwork easier.'],[/override/,()=>'The town is talking about an override. Before anyone asks us for more, tell us where the state’s share went.']];
  const usedL=X.ldLetK=X.ldLetK||[],kinds=new Set(),lastT=X.ldLetT=X.ldLetT||{};
  for(const r of C.res){if(L.length>=2)break;const d=(r.diary||[]).find(e=>t-e.t<=1);if(!d)continue;const f=LT.find(x=>x[0].test(d.txt));if(!f||kinds.has(f)||t-(lastT[LT.indexOf(f)]||-99)<=2)continue;lastT[LT.indexOf(f)]=t;const key=r.uid+'|'+d.t+'|'+d.txt.slice(0,30);if(usedL.includes(key))continue;usedL.push(key);if(usedL.length>40)usedL.shift();kinds.add(f);const m=d.txt.match(f[0]);
    L.push({from:r.name.split(' ')[0]+' '+r.name.split(' ').slice(-1)[0][0]+'., '+r.nb,body:f[1](m)});}
  if(C.role==='hall'&&X.orgs){X.ldOrgT=X.ldOrgT||{};const o=X.orgs.filter(x=>t-(X.ldOrgT[x.id]||-99)>=6).sort((a,b)=>Math.abs(b.rel-0.5)-Math.abs(a.rel-0.5))[0];if(o&&Math.abs(o.rel-0.5)>0.15){X.ldOrgT[o.id]=t;const d=orgDef(X,o.id);
    const SP={biz:'the Broadway business owners',devs:'Chelsea’s developers',industry:'the waterfront industries',unions:'the city and school unions'};const k=Math.floor(ldH(t,o.id.length)*3),good=['The city has listened to our members this year, and it shows. We hope it keeps listening.','Our members noticed what City Hall did for them this year. We’ll say so at the next hearing, too.','Credit where it’s due: the door at City Hall has been open to us. Keep it that way.'],bad=['We have asked: '+(o.ask||'a seat at the table').replace(/^./,c=>c.toLowerCase())+'. We are still waiting. Our members vote.','Six months ago we asked City Hall: '+(o.ask||'a seat at the table').replace(/^./,c=>c.toLowerCase())+'. Nobody has called us back.','Our members are patient. They are not endlessly patient. We asked: '+(o.ask||'a seat at the table').replace(/^./,c=>c.toLowerCase())+'.'];
    L.push({from:'A spokesperson for '+(SP[d.role]||d.name),body:(o.rel>0.5?good:bad)[k]});}}
  if(C.role==='hall'&&X.board){const b=X.board.find(x=>(x.mem||[]).some(m=>m.kind==='grudge'&&t-m.t<=2&&!usedL.includes('g|'+x.name+'|'+m.t)));if(b){const m=b.mem.find(x=>x.kind==='grudge'&&!usedL.includes('g|'+b.name+'|'+x.t));usedL.push('g|'+b.name+'|'+m.t);L.push({from:(typeof cTitle==='function'?cTitle(X):'Councillor')+' '+b.name+', '+b.seat,body:'My constituents remember. '+m.txt.replace(/^You /,'The administration ').replace(/\byour\b/g,'its').replace(/\byou\b/g,'it')+'.'});}}
  return L.slice(0,3);}

// ---- the Thousand Households: one household's life, every issue ----
function ldFeature(M,C,X,t){const seen=X.ldFeat=X.ldFeat||[];const cand=C.pool.filter(h=>(h.story||[]).length>=2&&!seen.includes(h.uid));if(!cand.length)return null;
  const h=cand.sort((a,b)=>ldH(a.uid,t*3)-ldH(b.uid,t*3))[0];seen.push(h.uid);if(seen.length>200)seen.shift();
  const s=[];for(const e of h.story.slice().reverse()){if(!s.some(x=>x.txt===e.txt))s.unshift(e);if(s.length>=3)break;}const nm=resName(h.uid),first=nm.split(' ')[0],tags=[];
  if(h.dbl)tags.push('They live with another family and split the rent.');if(h.guests>0)tags.push('Another family lives with them now, to share the rent.');if(h.cash)tags.push('The work is paid in cash: no pay stub, no unemployment insurance if it ends.');
  if(h.inel)tags.push('They can’t use federal programs like unemployment insurance.');if(h.lep)tags.push('At City Hall, they need an interpreter.');if((h.arr||0)>=1)tags.push('They are '+ldNum(h.arr)+' month'+(h.arr>1?'s':'')+' behind on rent.');
  const job=h.emp!==null?(h.firm?'works at '+firmLabel(h.firm):'works'):h.ret?(h.dis?'lives on disability benefits':'is retired'):'is looking for work',home=h.renter?(h.sub?'rents a subsidized apartment':'rents, for about '+ldD(rentOf(M,h)*(M.money||1))+' a month'):'owns the home';
  const kids=h.kids&&h.kids.length?ldCap(ldNum(h.kids.length))+' kid'+(h.kids.length>1?'s':'')+' at home. ':'';
  return{uid:h.uid,name:nm,head:nm+', '+C.nb(h),body:[(first+' '+job+' and '+home+'. '+kids+tags.join(' ')).trim().replace(/'/g,'’'),('The last few things that happened to this household, from its own record: '+s.map(e=>e.txt.replace(/\.$/,'')).join('; ')+'.').replace(/'/g,'’')],
    close:'Of the thousand households this paper follows, '+first+'’s is one. Next issue, another.'};}

// ---- the lead story: this month's headline, then the people in it ----
function ldLead(M,C,X,t,num,voices){const pr=X.press&&X.press.t===t-1&&X.press.story?X.press:null;
  // only this month's or last month's news leads; an old headline never runs twice
  let p=(X.paper||[]).find(x=>x.t===t)||((X.paper||[])[0]&&X.paper[0].t>=t-1?X.paper[0]:null);if(pr){const nh=typeof noteHead==='function'?noteHead(pr.story):null;p={head:pr.head||(nh?nh.head:pr.story.split(/[.:;]/)[0]),sub:''};}const pt=!pr&&X.lastPet&&X.lastPet.t===t-1?X.lastPet:null;if(pt)p={head:['Petitioners from '+pt.where+' get a yes','A petition from '+pt.where+' goes to study','Petitioners from '+pt.where+' get a staffer and a handshake'][pt.choice]||'A petition from '+pt.where,sub:''};
  const prevHead=X.issues&&X.issues[0]?X.issues[0].lead.head:null;
  if(pr&&p&&ldThird(C,p.head)===prevHead)p={head:ldCap(C.who)+(pr.choice===1?' won’t comment: ':' responds: ')+(/^[A-Z][a-z]/.test(p.head)?p.head.replace(/^./,c=>c.toLowerCase()):p.head),sub:''};if(!p||(!pr&&!pt&&ldThird(C,p.head)===prevHead))p={head:'A quiet month',sub:''};
  const notes=(X.inbox||[]).filter(n=>t-n.t<=2).map(n=>n.txt.replace(/^1 311 request/,'One 311 request')),body=[];
  // a quiet month at City Hall is a good month to lead with the households
  let hv=null,big=null;
  if(/^A quiet month$/.test(p.head)){p.head='A quiet month in '+C.place;const used=X.ldUsedN||[];big=(X.inbox||[]).find(n=>t-n.t<=1&&n.kind==='bad'&&n.t>X.t0&&!used.includes(ldKey(n))&&!/asked; you decided|asked\. You chose:|: you said,/.test(n.txt));
    if(big){const b=ldBrief(C,big.txt);p={head:b.head,sub:''};used.push(ldKey(big));X.ldUsedN=used;}}
  if(!big&&/quiet month|Little news|No big votes|between fights|^At City Hall|^Schools: \d|: \d+% approve|^A quiet|^Quiet|^In the .*approve of their/i.test(p.head)&&voices[0]){
    // the household to lead with: not one the paper led with lately, and not another job story right after one
    const rec=X.ldLeadU||[],ok=voices.filter(v=>!rec.includes(v.uid)),pref=ok.filter(v=>!(X.ldLastHire&&/^Hired|^Started work/.test(v.txt)));
    const nh0=C.pool.filter(h=>{const e=(h.story||[])[(h.story||[]).length-1];return e&&e.t===t&&/^Hired|^Started work/.test(e.txt);}).length,pick=pref[0]||(nh0>=3?ok[0]:null);
    if(pick){const v=hv=pick,nb=v.who.split(' from ').slice(-1)[0],fn=v.who.split(' ')[0],x=v.txt;X.ldLeadU=rec.concat([v.uid]).slice(-10);X.ldLastHire=/^Hired|^Started work/.test(x);voices.splice(voices.indexOf(v),1);voices.unshift(v);
    const nh=C.pool.filter(h=>{const e=(h.story||[])[(h.story||[]).length-1];return e&&e.t===t&&/^Hired|^Started work/.test(e.txt);}).length;
    const hd=/baby/.test(x)?'A new baby in '+nb:/^Hired|^Started work/.test(x)?(nh>=3&&ldH(t,31)<0.6?ldCap(ldNum(nh))+' of the households we follow found work this month':fn+' of '+nb+' is back at work'):/^Laid off|lost .*job/i.test(x)?'Layoffs reach '+nb:/Evicted/.test(x)?'An eviction in '+nb:/another family/.test(x)?'Two families, one apartment, in '+nb:/rent went up/i.test(x)?'Another rent increase in '+nb:/311/.test(x)?'Fixed on '+nb+'’s streets':/tax bill/.test(x)?'Tax bills arrive in '+nb:/payment plan/.test(x)?'Housing court, and a payment plan, in '+nb:/Retired/.test(x)?'A retirement in '+nb+', and a question about staying':/cash job|didn’t pay/.test(x)?'Cash work, and what it costs, in '+nb:'Voices from '+nb;
    if(hd)p={head:hd,sub:''};}}
  // a poll line or an empty month: say it's quiet, and point inside
  if(!hv&&!big&&/^In the .*approve of their|^Schools: \d|^At City Hall/.test(p.head))p={head:'A quiet month in '+C.place,sub:''};
  if(/^[A-Z][^\s:]+ [^:]+ of [^:]+$/.test(p.head)){const n=notes.find(x=>x.indexOf(p.head+':')===0);if(n){const what=n.slice(p.head.length+1).trim().replace(/\.$/,'');p={head:(p.head+': '+what).length<=90?p.head+': '+what:ldCap(what),sub:p.sub};}}
  const fact=pr?pr.story:big?big.txt:notes.find(n=>{const h=typeof noteHead==='function'?noteHead(n):null;return h&&h.head===p.head||n.indexOf(p.head.slice(0,24))===0||p.sub&&n.indexOf(p.sub.slice(0,30))>=0;})||null;const H0=ldThird(C,p.head).replace(/[.]$/,'');if(fact){const fx=ldThird(C,fact),[f1,f2]=ldFirst(fx);const ev=fact.match(/^(.+?): you chose (“.+”)\.?$/);if(ev&&H0.indexOf(ldThird(C,ev[1]).slice(0,20))===0)body.push(ldCap(C.who)+' chose '+ev[2].replace(/([^.!?])”$/,'$1.”'));else if(f1.replace(/[.]$/,'')===H0){if(f2)body.push(f2);}else{const dm=fact.match(/^([^:]{8,90}): ([a-z][^.]*)\.?$/);body.push(dm&&ldThird(C,p.head).indexOf(dm[1].slice(0,20))===0?ldThird(C,dm[1])+'. '+ldCap(C.who)+' decided: '+dm[2]+'.':ldThird(C,fact.replace(/^./,c=>c.toUpperCase())));}}if(pt)body.push(pt.n.toLocaleString('en-US')+' residents of '+pt.where+' signed a petition asking '+(C.role==='school'?'the School Committee ':C.role==='gov'?'the Governor ':'their legislator ')+pt.ask+'. '+ldCap(C.who)+' '+(['said yes, and the money is in this year’s budget.','met them and promised to study it before the next budget.','sent staff to take the signatures.'][pt.choice]||'took the petition.')+(pt.choice===2?' The organizers say they’ll be back, with more names.':pt.choice===1?' The organizers say they’ll be counting the days.':' The organizers say they’ll be watching to see that it arrives.'));
  const sq=q=>q.replace(/[.]”$/,',”');
  if(hv)body.push(sq(hv.q)+' said '+hv.who+'.'+(hv.why?' '+ldThird(C,hv.why):''));
  if(pr)body.push(pr.choice===0?'Asked about it, '+C.who+' said: “'+pr.quote+'”':pr.choice===1?ldCap(C.who)+' declined to comment.':ldCap(C.who)+'’s office called it “'+pr.quote+'.”'+(pr.checked?' The Ledger checked: '+pr.check:''));
  // a household's voice from elsewhere in town, introduced as what it is: another story
  // a headline about one of the people we follow: their quote must be about the same thing as the headline, not whatever else happened to them
  // headlines often use the first name only ("Grace of Bellingham Square is back at work"), so that counts as the same person
  const nm0=voices[0]?voices[0].who.split(',')[0]:'',fn0=nm0.split(' ')[0],inHead=!!fn0&&new RegExp('(^|[^A-Za-z])'+fn0.replace(/[^A-Za-z’'-]/g,'')+'([^A-Za-z]|$)').test(String(fact||'')+' '+p.head);
  if(!hv&&voices[0]){const nm=nm0;if(nm&&(inHead||(fact||'').indexOf(nm)>=0||p.head.indexOf(nm)===0)){const src=String(fact||p.head).replace(/^[^:]{3,80}: /,''),q=ldQuote(C,src,voices[0].uid);
    if(q){hv=Object.assign({},voices[0],{q});body.push(sq(hv.q)+' said '+hv.who+'.');}}}
  const v2=hv||inHead?voices[1]:voices[0];// never the headline's own person again under "Elsewhere"if(v2)body.push(hv?'Elsewhere in '+C.place+', '+v2.who.split(',')[0]+' put it this way: '+v2.q:'Elsewhere in '+C.place+', '+v2.who+', had news of a different kind: '+v2.q);
  if(num.n>=30){const U=X.ldU=(X.ldU||[]).concat([num.u]).slice(-6),ua=U.reduce((a,b)=>a+b,0)/U.length,us=ua<0.01?'under 1%':(ua*100).toFixed(1)+'%';
    body.push((C.role==='gov'?'Unemployment in Massachusetts is ':C.role==='rep'?'Unemployment in the district is ':'Unemployment in '+C.place+' is ')+us+', and a typical apartment rents for about '+ldD(num.rent)+' a month.');}
  return{head:ldThird(C,p.head),deck:p.sub&&p.sub!==fact&&(fact||'').toLowerCase().indexOf(p.sub.replace(/^[^:]+: /,'').replace(/[.]$/,'').toLowerCase())<0&&/[a-z]{3}/i.test(p.sub)&&!/^Unemployment .* approval/.test(p.sub)?ldThird(C,p.sub):'',body,fact:fact||''};}
function ldBrief(C,txt){let m;txt=txt.replace(/^1 311 request/,'One 311 request');
  if(/^The (Beacon Hill |Chelsea |\w+ )?(Ledger|Gazette) is on the phone|signatures from /.test(txt))return null;
  if((m=txt.match(/^(.+?) asked(?:; you decided|\. You chose): (.+?)\.?$/))){if(/reporter|Ledger|^Parents from|^Residents of|petition/i.test(m[1]))return null;m[1]=ldThird(C,m[1]);return{head:ldCap(ldShort(C))+' chooses “'+m[2].replace(/^“|”$/g,'').replace(/[.]$/,'')+'”',body:'The question came from '+ldLow(m[1]).replace(/[.]$/,'')+'.',recap:true};}
  if((m=txt.match(/^(.+?): you chose (“.+”)\.?$/)))return{head:ldThird(C,m[1]),body:ldCap(C.who)+' chose '+m[2].replace(/([^.!?])”$/,'$1.”'),recap:true};
  if((m=txt.match(/^(.+?): you said, (“.+”)\.?$/))){if(/reporter|Ledger/i.test(m[1]))return null;m[1]=ldThird(C,m[1]);return{head:ldCap(ldShort(C))+' answers '+ldLow(m[1]),body:m[2],recap:true};}
  const x=ldThird(C,txt),nh=typeof noteHead==='function'?noteHead(x):null,[f,rest]=ldFirst(x),f0=f.replace(/[.]$/,'');
  if(nh&&nh.head&&nh.head!==f0&&!/…$/.test(nh.head)&&x.indexOf(nh.head)!==0)return{head:nh.head,body:x};
  return{head:f0,body:rest};}
const ldKey=n=>n.t+'|'+n.txt.slice(0,48);
function ldBriefs(C,X,t,lead){const seen=new Set([lead&&lead.head]),used=X.ldUsedN=X.ldUsedN||[],out=[],rc=[];
  for(const n of (X.inbox||[]).filter(n=>t-n.t<=1&&n.t>X.t0)){const k=ldKey(n);if(used.includes(k))continue;
    if(lead&&lead.fact&&(n.txt===lead.fact||ldThird(C,n.txt)===lead.fact)){used.push(k);continue;}
    const b=ldBrief(C,n.txt);if(!b||!b.head||b.head.length>110||seen.has(b.head))continue;seen.add(b.head);(b.recap?rc:out).push(Object.assign(b,{k}));}
  const fx=[];for(let i=out.length-1;i>=0;i--){const k2=out[i].head.slice(0,10);if(fx.includes(k2))out.splice(i,1);else fx.push(k2);}/* one "Fixed fast" at a time */
  const pick=out.slice(0,3).reverse().concat(rc.slice(0,1)).slice(0,3);/* oldest first: the offer before the vote */for(const b of pick){used.push(b.k);delete b.k;delete b.recap;}if(used.length>80)used.splice(0,used.length-80);
  return pick;}
function ldCartoon(lead,num){const h=(lead&&lead.head||'').toLowerCase();return /\b(cuts?|trims?|layoffs?)\b|budget/.test(h)?'knife':/\brent|evict|priced out|housing|apartment/.test(h)?'ladder':/elect|\bvotes?\b|\bseats?\b|council/.test(h)?'ballot':/\bbus(es)?\b|mbta|\btrains?\b|transit|\bthe t\b/.test(h)?'bus':/strike|picket|protest|crowd/.test(h)?'picket':num.share>0.12?'ladder':null;}

// ---- an issue a month ----
function ledgerMonth(M,X,role,t){if(!X||X.over||!X.paper)return;X.issues=X.issues||[];if(X.issues.some(i=>i.t===t))return;
  const C=ldCtx(M,X,role);if(!C.pool.length)return;C.X=X;const num=ldNumbers(M,C,X,t),voices=ldVoices(M,C,t,4),lead=ldLead(M,C,X,t,num,voices);if(!lead)return;
  if(lead.fact){const used=X.ldUsedN=X.ldUsedN||[];for(const n of X.inbox||[])if(n.txt.replace(/^1 311 request/,'One 311 request')===lead.fact&&!used.includes(ldKey(n)))used.push(ldKey(n));}
  X.ldQ=(X.ldQ||[]).concat((lead.body.join(' ').match(/“[^”]*”/g)||[]).map(ldQN)).slice(-16);
  const iss={t,no:X.issues.length+1,name:C.name,place:C.place,lead,briefs:ldBriefs(C,X,t,lead),num,feature:ldFeature(M,C,X,t),ads:ldAds(M,C,X,t),ed:ldEditorial(M,C,X,t,num),letters:ldLetters(M,C,X,t),cartoon:ldCartoon(lead,num),
    feed:role==='hall'&&typeof onlineFeed==='function'?(()=>{const seen=new Set((X.issues||[]).slice(0,4).flatMap(i=>(i.feed||[]).map(f=>f[1])));return onlineFeed(M,X).filter(f=>!seen.has(f[1])).slice(0,3);})():[]};
  X.ldRent0=X.ldRent0||num.rent;
  if(/^A quiet month/.test(lead.head)){const q=ldQuiet(C,X,t,num,iss.feature);if(q){lead.head=q.head;lead.body.unshift(q.txt);iss.cartoon=ldCartoon(lead,num);}else if(iss.feature)lead.body.unshift('No big votes and no new fights this month. Inside: '+iss.feature.name+'’s household, one of the thousand this paper follows.');}
  X.issues.unshift(iss);if(X.issues.length>60)X.issues.length=60;}

// ---- a month without big news: a story from the numbers, never the same kind twice in six issues ----
function ldQuiet(C,X,t,num,feat){const rec=X.ldQuietK=X.ldQuietK||[],c=[],pl=C.role==='gov'?'Massachusetts':C.place,since=t-(C.since||t);
  const rc=X.ldRent0?num.rent/X.ldRent0-1:0;
  if(rc>=0.03&&since>=6)c.push(['rent','Rents in '+pl+' are up '+Math.round(rc*100)+'% since '+C.who+' took office','A typical apartment now rents for about '+ldD(num.rent)+' a month. Pay hasn’t kept up for most of the households this paper follows.']);
  if(num.share>0.06)c.push(['dbl','One in '+Math.round(1/num.share)+' households here shares an apartment','They don’t show up in eviction counts or shelter numbers. They show up as two families and one kitchen, and as children doing homework on the stairs.']);
  if(num.cash>0.05)c.push(['cash','One in '+Math.round(1/num.cash)+' workers here is paid in cash','No pay stub means no unemployment check when the work ends, and nobody to call when a boss doesn’t pay.']);
  if(num.open>=3)c.push(['open',ldCap(ldNum(num.open))+' employers here are hiring','Most of the openings are in kitchens, warehouses, cleaning and home care. Most of them pay less than the rent on a two-bedroom.']);
  {const P=C.pool.filter(h=>h.renter&&(h.arr||0)>=1).length,R=C.pool.filter(h=>h.renter).length;if(P>=3&&R)c.push(['arr','One in '+Math.max(2,Math.round(R/P))+' renting households here is behind on rent','Most are working. A layoff, a cut in hours or a rent increase put them a month behind, and a month behind is how housing court starts.']);}
  {const U=X.ldU||[],ua=U.length?U.reduce((a,b)=>a+b,0)/U.length:num.u;if(ua>=0.01)c.push(['jobs',(ua*100).toFixed(1)+'% of adults here are looking for work','Behind the number are the households this paper follows: the ones filling out applications at night, and the ones who stopped looking.']);}
  if(feat)c.push(['feat','How the '+feat.name.split(' ').slice(-1)[0]+' household in '+feat.head.split(', ').slice(-1)[0]+' gets by',feat.name+'’s household is one of the thousand this paper follows. Their story is inside.']);
  const heads=new Set((X.issues||[]).slice(0,6).map(i=>i.lead.head)),ok=c.filter(x=>!rec.slice(-2).includes(x[0])&&!heads.has(x[1]));if(!ok.length)return null;const q=ok[Math.floor(ldH(t,41)*ok.length)];rec.push(q[0]);if(rec.length>5)rec.shift();return{head:q[1],txt:q[2]};}

// ---- the commemorative issue at the end of a term ----
function ledgerFinal(M,X,role){const C=ldCtx(M,X,role),I=X.issues||[];if(!I.length)return null;const first=I[I.length-1],last=I[0];
  const heads=I.slice().reverse().filter((x,i)=>i%Math.max(1,Math.floor(I.length/5))===0).slice(0,5).map(x=>({t:x.t,head:x.lead.head}));
  const fol=(C.res||[]).map(r=>r.name+' of '+r.nb+': '+(r.here?((r.diary||[])[0]?(r.diary[0].txt):'still here'):'moved away'));
  const P=C.pool,gone=(X.res||[]).filter(r=>!r.here).length;
  return{t:M.t,name:C.name,head:'The term in review: '+C.place+', '+I.length+' issues later',then:first.num,now:last.num,heads,fol,gone,place:C.place};}

// ---- the reporter calls before a big story runs (City Hall and the Governor) ----
function pressDue(M,X,t){const mo=(t-1)%12;if(X.tax&&(mo===11||mo===0))return null;if(X.board&&mo>=2&&mo<=5)return null;// never in the way of a budget
  let n=(X.inbox||[]).filter(x=>x.t===t&&(x.kind==='bad'||x.kind==='warn'));
  /* no bad news this month: the other offices' reporter can still write about what worries the unhappiest place */
  if(!n.length&&M.hall!==X&&M.t-(X.pressT||X.t0)>=6&&ldH(t+((M.seed||0)%83)*12,57)<0.3){const st=ldUnitStory(M,X);if(st)n=[st];}
  return n.length&&M.t-(X.pressT||X.t0)>=4&&!X.pending?n[0]:null;}
const LD_WORRY_SAY={'class sizes':'their children’s classes are too crowded to learn in','late buses':'their children can’t get to school on time','old buildings':'their school is falling apart around their children',
  'English learner classes':'newcomer children are waiting months for English classes','special education':'their children aren’t getting the services their plans call for','counselors and aides':'there’s no counselor when a child is in crisis',
  taxes:'they’re being taxed out of their homes','the economy':'the economy is leaving them behind',rents:'rents are pushing families out','the T':'they can’t get to work on time','local services':'their town can’t keep up the basics',
  'health coverage':'people are losing health coverage over paperwork',jobs:'there are no good jobs left','state aid':'the state aid they were promised never came'};
function ldUnitStory(M,X){const role=M.school===X?'school':M.gov2===X?'gov':M.rep===X?'rep':null;if(!role)return null;
  let U=role==='school'?schoolMoodUnits(M,X):role==='gov'?govMoodUnits(M,X):repMoodUnits(M,X);if(role==='gov'){const N=M.hh.length,cnt={};for(const h of M.hh){const c=govCounty(M,h);cnt[c]=(cnt[c]||0)+1;}U=U.filter(x=>(cnt[x.k]||0)>=N*0.025);}const u=ldUnitsWorst(U);if(!u||!LD_WORRY_SAY[u.worry])return null;
  const pl=u.name+(role==='gov'?' County':''),one=/^(the economy|the T|health coverage|state aid|special education)$/.test(u.worry);
  return{txt:(role==='school'?'Parents in ':'Residents of ')+pl+' say '+LD_WORRY_SAY[u.worry]+'.',head:ldCap(u.worry)+(one?' worries ':' worry ')+(role==='school'?'parents in ':'residents of ')+pl};}
function pressQuote(txt,choice){return choice===0?'We know this is hard on families. Here is what we are doing about it, and we’ll report back in a month.':'a temporary adjustment that residents will barely notice';}
function pressPick(M,X,t){const n=pressDue(M,X,t);if(!n)return false;X.pressT=t;X.pressStory=n.txt;X.pressHead=n.head||null;return true;}
/* goodwill: the State House member keeps a lasting reputation instead of a fading buzz, so it moves less */
function ldBuzz(M,X,d){if(M.rep===X&&typeof rApp==='function')rApp(X,d*0.6);else X.buzz=(X.buzz||0)+d;}
function pressChoose(M,X,i){const txt=X.pressStory||'';X.press={t:M.t,choice:i,quote:pressQuote(txt,i),story:txt,head:X.pressHead||null};
  if(i===0)ldBuzz(M,X,X.approval>=0.45?0.01:0.004);else if(i===1)ldBuzz(M,X,-0.008);else{ldBuzz(M,X,0.015);if(ldH(M.t+((M.seed||0)%97)*12,77)<0.4){X.press.checked=true;X.press.check='residents describe something bigger than that. The full story is below.';ldBuzz(M,X,-0.035);}}}
const PRESS_CH=[{l:'Answer on the record',n:'Own it; say what you’ll do',fx:(M,X)=>pressChoose(M,X,0)},{l:'Decline to comment',n:'Safe today; it reads badly',fx:(M,X)=>pressChoose(M,X,1)},{l:'Put it in the best light',n:'Helps now, unless they check',fx:(M,X)=>pressChoose(M,X,2)}];
if(typeof EVENTS!=='undefined')EVENTS.push({id:'press',rep:true,when:()=>false,title:(M,H)=>'The Ledger is on the phone',
  txt:(M,H)=>'A reporter from '+ldCtx(M,H,'hall').name+' is writing about this for the next issue: “'+(H.pressStory||'')+'” They want a comment from '+ldCtx(M,H,'hall').who+' by tonight.',
  ch:[{l:'Answer on the record',n:'Own it; say what you’ll do',fx:(M,H)=>pressChoose(M,H,0)},{l:'Decline to comment',n:'Safe today; it reads badly',fx:(M,H)=>pressChoose(M,H,1)},{l:'Put it in the best light',n:'Helps now, unless they check',fx:(M,H)=>pressChoose(M,H,2)}]});
if(typeof GEVENTS!=='undefined')GEVENTS.push({id:'gpress',when:()=>false,title:'The Beacon Hill Ledger is on the phone',
  txt:(M,G)=>'A State House reporter is writing about this for the next issue: “'+(G.pressStory||'')+'” They want a comment from the Governor’s office by tonight.',
  ch:PRESS_CH});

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


// ---- the other three offices: the reporter calls, and households organize ----
const ldRound=(x,u)=>Math.max(u*4,Math.round(x/u)*u);
function ldUnitsWorst(u,X){const r=X&&X.petHist||[],f=(u||[]).filter(x=>!r.includes(x.name));return(f.length?f:u||[]).slice().sort((a,b)=>a.v-b.v)[0];}
/* the School Committee: parents from the unhappiest district */
const SC_ASK={'class sizes':['teachers','to keep class sizes down and stop teacher layoffs',0.12],'late buses':['bus','for a late bus and a stop closer to home',0.06],'old buildings':['build','to fix the heat and the bathrooms in their school',0.1],
  'English learner classes':['ell','for more English-learner teachers',0.07],'special education':['sped','for the aides their children’s plans call for',0.08],'counselors and aides':['support','for a counselor and a nurse in every building',0.06]};
function scPetitionPrep(M,SC){const H=M.hall;if(!H||!H.nd||typeof schoolMoodUnits!=='function')return false;const u=ldUnitsWorst(schoolMoodUnits(M,SC),SC);if(!u)return false;
  const a=SC_ASK[u.worry]||SC_ASK['class sizes'];if(SC.lastPet&&SC.lastPet.ask===a[1]&&M.t-SC.lastPet.t<12)return false;/* the same ask doesn't come back within a year */
  const d=M.hh.filter(h=>h.zone===H.z&&h.kids&&h.kids.length&&typeof distOf==='function'&&distOf(H,h)===+u.k-1).length;
  SC.petition={where:u.name,line:a[0],ask:a[1],amt:a[2],worry:u.worry,n:ldRound(d/Math.max(1,M.hh.filter(h=>h.zone===H.z).length)*12500*0.4,10)};return true;}
/* the Governor: the unhappiest county */
const GOV_ASK={rent:['housing','for rental vouchers and help for families in shelter',0.03],transit:['transport','for regional buses and commuter rail that run on time',0.05],health:['masshealth','to stop people losing MassHealth over paperwork',0.12],
  svc:['localaid','for more local aid, so their towns can keep the library and the fire station open',0.03],tax:['localaid','for property tax relief through local aid',0.03],jobs:['other','for a job training center in the county',0.03],econ:['other','for a job training center in the county',0.03]};
function govPetitionPrep(M,G){if(typeof govMoodUnits!=='function')return false;const N=M.hh.length,cnt={};for(const h of M.hh){const c=govCounty(M,h);cnt[c]=(cnt[c]||0)+1;}const u=ldUnitsWorst(govMoodUnits(M,G).filter(x=>(cnt[x.k]||0)>=N*0.025),G);if(!u)return false;
  const key=Object.keys(WORRY).find(k=>WORRY[k]===u.worry&&GOV_ASK[k])||'svc',a=GOV_ASK[key],n=M.hh.filter(h=>govCounty(M,h)===u.k).length;
  G.petition={where:u.name+' County',line:a[0],ask:a[1],amt:a[2],n:ldRound(n/Math.max(1,M.hh.length)*2.75e6*0.004,100)};return true;}
/* the State House member: the unhappiest town in the district */
const REP_ASK={jobs:'for a state grant to train workers at the community college',rents:'for a tenant protection bill and more rental help',
  'local services':'for more local aid, so the town can keep its library and senior center open','state aid':'for the state aid the town was promised'};
function repPetitionPrep(M,R){if(typeof repMoodUnits!=='function')return false;const U=repMoodUnits(M,R);if(U.length<1)return false;const u=ldUnitsWorst(U);if(!u)return false;
  const n=M.hh.filter(h=>h.zone===+u.k&&inDistrict(R,h)).length;const used=(R.petAsk||[]),ks=[u.worry].concat(Object.keys(REP_ASK)).filter(k=>REP_ASK[k]),ak=ks.find(k=>!used.includes(k))||ks[0];R.petAsk=used.concat([ak]).slice(-3);R.petition={where:M.zones[+u.k].name,zi:+u.k,ask:REP_ASK[ak],n:ldRound(n/Math.max(1,R.nhh||1)*17000*0.03,10)};return true;}
const LD_IDS={school:['sc-press','sc-petition'],rep:['r-press','r-petition'],gov:['gpress','gpetition']};
/* called where each office picks its business for the month: the reporter first, then (in the second half of the year, every nine months at most) a petition */
// a reporter or a petition never takes the month of a story beat that can't wait (an election-year endorsement, say)
function ldUrgent(M,X,role){const L=role==='rep'&&typeof RSCENES!=='undefined'?RSCENES:role==='school'&&typeof SC_SCENES!=='undefined'?SC_SCENES:null;if(!L)return false;
  const need=role==='rep'?1:2;// a member's month is short: any story beat that's due comes before the reporter
  try{return L.some(sc=>(sc.pri||0)>=need&&sc.at===undefined&&!(X.seen||[]).includes(sc.id)&&sc.when&&sc.when(M,X));}catch(e){return false;}}
function ldSchedule(M,X,role,t){if(X.pending||X.over||X.ai||ldUrgent(M,X,role))return false;const ids=LD_IDS[role],kind=role==='gov'?'event':'scene',mo=(t-1)%12;
  if(pressPick(M,X,t)){X.pending={kind,id:ids[0],t};return true;}
  const prep=role==='school'?scPetitionPrep:role==='gov'?govPetitionPrep:repPetitionPrep;
  if(M.t-X.t0>=8&&M.t-(X.petT||X.t0)>=9&&mo>=6&&mo<=10&&ldH(t+role.length*7+((M.seed||0)%89)*12,91)<0.35&&prep(M,X)){X.petT=M.t;X.petHist=(X.petHist||[]).concat([X.petition.where.replace(/ County$/,'')]).slice(-2);X.pending={kind,id:ids[1],t};return true;}return false;}
function ldPetDone(M,X,i){const p=X.petition;if(p){p.t=M.t;p.choice=i;X.lastPet=p;}}
const PET_N=p=>p?p.n.toLocaleString('en-US'):'';
if(typeof SC_SCENES!=='undefined')SC_SCENES.push(
  {id:'sc-press',ld:true,when:()=>false,who:(M,SC)=>'A reporter from '+ldCtx(M,SC,'school').name,txt:(M,SC)=>'“I’m writing about this for the next issue: '+(SC.pressStory||'').replace(/\.$/,'')+'. I need a comment from the chair by tonight.”',ch:PRESS_CH},
  {id:'sc-petition',ld:true,when:()=>false,who:(M,SC)=>'Parents from '+(SC.petition?SC.petition.where:'the neighborhood'),txt:(M,SC)=>{const p=SC.petition;return p?'“'+PET_N(p)+' signatures. We’re asking the committee '+p.ask+'. We’ll be at every meeting until we hear an answer, with interpreters if you won’t provide them.”':'';},
    ch:[{l:'Put it in this year’s budget',n:'Costs money mid-year; the families notice',fx:(M,SC)=>{const p=SC.petition;if(p){SC.lines[p.line]+=p.amt;SC.buzz+=0.02;if(typeof polBump==='function')polBump(SC,'dem',2);}ldPetDone(M,SC,0);}},
      {l:'Promise to study it before the next budget',n:'No money yet; a little goodwill',fx:(M,SC)=>{SC.buzz+=0.004;ldPetDone(M,SC,1);}},
      {l:'Thank them and move to the agenda',n:'No cost; they take it personally',fx:(M,SC)=>{SC.buzz-=0.015;ldPetDone(M,SC,2);}}]});
if(typeof RSCENES!=='undefined')RSCENES.push(
  {id:'r-press',ld:true,when:()=>false,who:()=>'A State House reporter from the Beacon Hill Ledger',txt:(M,R)=>'“I’m writing about this for the next issue: '+(R.pressStory||'').replace(/\.$/,'')+'. I need a comment from your office by tonight.”',ch:PRESS_CH},
  {id:'r-petition',ld:true,when:()=>false,who:(M,R)=>'Residents of '+(R.petition?R.petition.where:'your district'),txt:(M,R)=>{const p=R.petition;return p?'“'+PET_N(p)+' signatures from '+p.where+'. We’re asking our '+(R.chamber==='House'?'representative':'senator')+' '+p.ask+'. You come here every election. Come now.”':'';},
    ch:[{l:'File it and fight for the money',n:'Costs you with leadership; the town notices',fx:(M,R)=>{const p=R.petition;if(p){const z=M.zones[p.zi];z.boost=(z.boost||0)+0.03;R.boost=(R.boost||0)+0.015;rApp(R,0.015);R.trust=clampv(R.trust-0.03,0,1);}ldPetDone(M,R,0);}},
      {l:'Hold a town meeting and promise to look into it',n:'An evening of your time; some goodwill',fx:(M,R)=>{rApp(R,0.004);ldPetDone(M,R,1);}},
      {l:'Have staff take it at the district office',n:'No cost; they notice you didn’t come',fx:(M,R)=>{rApp(R,-0.01);ldPetDone(M,R,2);}}]});
if(typeof GEVENTS!=='undefined')GEVENTS.push({id:'gpetition',when:()=>false,title:(M,G)=>G.petition?PET_N(G.petition)+' signatures from '+G.petition.where:'A petition',
  txt:(M,G)=>{const p=G.petition;return p?'Residents of '+p.where+' brought a petition with '+PET_N(p)+' signatures to the State House steps, asking the Governor '+p.ask+'. Their legislators are standing with them, and the cameras are there.':'';},
  ch:[{l:'Meet them and put it in the budget',n:'Costs money; the county notices',fx:(M,G)=>{const p=G.petition;if(p){G.spend[p.line]+=p.amt;G.buzz+=0.015;}ldPetDone(M,G,0);}},
    {l:'Meet them; promise to study it',n:'No money yet; a little goodwill',fx:(M,G)=>{G.buzz+=0.003;ldPetDone(M,G,1);}},
    {l:'Send a deputy chief of staff',n:'No cost; it reads as a snub',fx:(M,G)=>{G.buzz-=0.01;ldPetDone(M,G,2);}}]});

if(typeof module!=='undefined'&&module.exports)Object.assign(module.exports,{ldSchedule,ledgerMonth,ledgerFinal,ldCtx,pressPick,pressChoose,petitionPrep});
