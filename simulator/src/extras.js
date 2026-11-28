// ===== Reading aids and rewards: tap a term to see what it means; awards you collect across playthroughs =====

// ---- the glossary: the words that make government hard to follow ----
const GLOSSARY=[
  ['Proposition 2½','A 1980 Massachusetts law. A city’s property tax levy can grow only 2.5% a year plus “new growth”, and can never pass 2.5% of the value of all property. Voters can approve more with an override.'],
  ['new growth','Taxes from new buildings and renovations. It is the only way the levy limit rises faster than 2.5% a year without a vote.'],
  ['levy limit','The most a city may raise in property taxes this year under Proposition 2½.'],
  ['levy','The total a city raises from property taxes in a year.'],
  ['override','A vote of the people to let the city raise its property tax past the Proposition 2½ limit, for good.'],
  ['debt exclusion','A vote of the people to raise taxes only until a specific project (a school, a fire station) is paid off.'],
  ['Chapter 70','The state’s school aid formula. It sets what each district must spend and pays most of it in cities like Chelsea. It follows students, so falling enrollment means less aid.'],
  ['net school spending','The minimum a district must spend on its schools under Chapter 70. Spend less and the state can withhold aid.'],
  ['cherry sheet','The state’s list of the aid each city and town will get and the charges it will pay. It was once printed on cherry-colored paper.'],
  ['free cash','Money left over when a year ends: revenue above the estimates and money departments didn’t spend. The state certifies it, and cities use it as reserves.'],
  ['reserves','Money a city keeps for emergencies and bad years. Rating agencies and the state watch how much is left.'],
  ['fixed costs','Costs the budget can’t skip: health insurance, pensions, debt, and assessments like charter school tuition.'],
  ['tax classification','Cities may make commercial property pay up to 175% of its share of the levy, so homes pay less.'],
  ['GIC','The Group Insurance Commission: the state’s health plan. Cities can join it to lower premiums, with their unions’ agreement.'],
  ['home-rule petition','A request from a city or town for the Legislature to pass a law just for it, like a liquor license or a local rule the state doesn’t allow.'],
  ['study order','How most bills die on Beacon Hill: the committee sends the bill to be “studied”, and it is never heard of again.'],
  ['consolidated amendment','During budget debate, leadership bundles hundreds of members’ amendments into a few packages, drafted out of public view.'],
  ['Ways and Means','The committee that writes the budget in each chamber. Its members have more say than anyone but leadership.'],
  ['9C','Section 9C of state finance law lets the governor cut spending mid-year when revenue falls short.'],
  ['RAFT','Residential Assistance for Families in Transition: the state’s emergency help with back rent.'],
  ['SAFER grant','A federal grant that pays for new firefighters for three years. After that, the city pays.'],
  ['MBTA Communities','A 2021 state law requiring cities and towns near transit to zone for multifamily housing.'],
  ['receivership','When the state takes over a city’s finances. Chelsea was in receivership from 1991 to 1995.'],
  ['MCAS','The Massachusetts Comprehensive Assessment System: the state’s tests in grades 3 to 8 and 10. Since a 2024 ballot question, passing it is no longer required to graduate.'],
  ['IEP','Individualized Education Program: the written plan, required by federal law, for each student in special education.'],
  ['chronic absenteeism','Missing 10% or more of school days, about 18 a year, for any reason.'],
  ['charter schools','A public school run independently of the district under a state charter. Tuition for each student who goes follows them out of the district’s budget; the state reimburses part of it for a few years.'],['charter school','A public school run independently of the district under a state charter. Tuition for each student who goes follows them out of the district’s budget; the state reimburses part of it for a few years.'],
  ['out-of-district','A special education placement outside the district’s own schools, when they can’t meet a student’s needs. The district pays the tuition and the transportation.'],
  ['instructional coach','A veteran teacher whose whole job is helping other teachers improve: watching lessons, modeling them, planning with new teachers.'],
  ['surtax','The 4% tax on yearly income above about $1 million (adjusted each year) that voters approved in 2022. The money goes to education and transportation.'],
  ['local aid','Money the state sends cities and towns each year, mostly Chapter 70 school aid and unrestricted general government aid.']];
const GLOSS_RE=new RegExp('\\b('+GLOSSARY.map(g=>g[0].replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).sort((a,b)=>b.length-a.length).join('|')+')\\b','i');
// mark the first appearance of each term in already-escaped text; one popover explains it
function gloss(html,seen){seen=seen||new Set();return html.replace(new RegExp(GLOSS_RE.source,'gi'),m=>{const g=GLOSSARY.find(x=>x[0].toLowerCase()===m.toLowerCase());if(!g||seen.has(g[0]))return m;seen.add(g[0]);return'<button type="button" class="term" data-term="'+g[0]+'">'+m+'</button>';});}
function glossShow(t){let pop=document.getElementById('gloss-pop');if(!pop){pop=document.createElement('div');pop.id='gloss-pop';pop.setAttribute('role','dialog');document.body.appendChild(pop);}
  const g=GLOSSARY.find(x=>x[0]===t.dataset.term);if(!g)return;pop.innerHTML='<b>'+esc(g[0])+'</b><p>'+esc(g[1])+'</p><button type="button" data-gloss-close>Got it</button>';pop.hidden=false;
  const r=t.getBoundingClientRect(),w=Math.min(320,window.innerWidth-24);pop.style.width=w+'px';pop.style.left=Math.max(12,Math.min(window.innerWidth-w-12,r.left))+'px';const below=r.bottom+8+160<window.innerHeight;pop.style.top=(below?r.bottom+8:Math.max(12,r.top-8-pop.offsetHeight))+'px';}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('.term');if(t){e.preventDefault();e.stopPropagation();glossShow(t);return;}
  const pop=document.getElementById('gloss-pop');if(pop&&!pop.hidden&&(e.target.closest('[data-gloss-close]')||!e.target.closest('#gloss-pop')))pop.hidden=true;},true);

// ---- awards: what you achieved, kept in this browser across playthroughs ----
const AWARDS=[
  ['city','three','Three stars','A city manager term with every goal met'],['city','promises','Promise keeper','Every promise the reporter checked was kept'],['city','neighbors','No one left behind','All five neighbors still live in Chelsea at the end'],
  ['city','override','The first since 1991','Voters passed an override'],['city','second','Four more years','Renewed for a second term'],['city','platform','Kept the platform','Delivered every plank of a small-government or democratic socialist platform'],['city','legacy','A legacy','Finished a second term with a legacy project'],
  ['rep','law','Signed into law','Your signature bill became law'],['rep','chair','The gavel','Chaired a committee'],['rep','primary','Survived a primary','Beat a challenger'],['rep','senate','Senator','Won the open Senate seat'],
  ['rep','clean','No steak dinner','Turned down the lobbyist'],['rep','fixer','The fixer','Solved 15 constituent cases'],
  ['gov','reelect','Re-elected','Won a second term as governor'],['gov','rainy','Rainy day','Left a rainy day fund of at least 10% of the budget'],['gov','housing','Built homes','Your housing production act became law']];
function awardsGet(){try{return JSON.parse(localStorage.getItem('ath-awards')||'{}');}catch(e){return{};}}
function awardsAdd(ids){const a=awardsGet();let fresh=[];for(const id of ids)if(!a[id]){a[id]=Date.now();fresh.push(id);}if(fresh.length)try{localStorage.setItem('ath-awards',JSON.stringify(a));}catch(e){}return fresh;}
function cityAwards(M,H){const r=H.report||{},out=[];if(r.stars===3)out.push('three');const pr=(H.promises||[]).filter(p=>p.checked);if(pr.length>=2&&pr.every(p=>p.kept))out.push('promises');
  if(H.res&&H.res.length&&H.res.every(x=>x.here))out.push('neighbors');if(H.overridePassed)out.push('override');if((H.terms||1)>=2)out.push('second');const pc=typeof platformCard==='function'?platformCard(M,H):null;if(pc&&pc.ok===pc.g.length)out.push('platform');if(H.flags&&H.flags.legacy&&(H.terms||1)>=2)out.push('legacy');return out;}
function repAwards(M,R){const out=[];if(R.sig&&R.sig.result==='law')out.push('law');if(R.chair||(R.flags&&R.flags.lad2==='chair'))out.push('chair');if(R.primaryWon)out.push('primary');if(R.chamber==='Senate'&&R.flags&&R.flags.sen==='run')out.push('senate');if(R.flags&&R.flags.lob==='no')out.push('clean');if(R.helped>=15)out.push('fixer');return out;}
function govAwards(M,G){const out=[];if(G.vote>=0.5&&!G.over)out.push('reelect');const tot=typeof gTot==='function'?gTot(G):1;if(G.rainy>=0.1*tot)out.push('rainy');if(G.bills&&G.bills.some(b=>b.id==='housing'&&(b.status==='passed'||b.status==='law')))out.push('housing');return out;}
function awardsLine(kind,ids){const fresh=awardsAdd(ids.map(i=>kind+':'+i));if(!ids.length)return'';const got=AWARDS.filter(a=>a[0]===kind&&ids.includes(a[1]));
  return'<div class="awards-now"><b>Awards</b>'+got.map(a=>'<span class="award'+(fresh.includes(kind+':'+a[1])?' new':'')+'" title="'+esc(a[3])+'">'+esc(a[2])+(fresh.includes(kind+':'+a[1])?' · new':'')+'</span>').join('')+'</div>';}
function awardsShelf(){const a=awardsGet(),n=AWARDS.filter(x=>a[x[0]+':'+x[1]]).length;if(!n)return'';const lab={city:'City Hall',rep:'State House',gov:'Corner Office'};
  return'<div class="shelf"><div class="shelf-h"><b>Your awards</b> <span class="chal-meta">'+n+' of '+AWARDS.length+' · kept in this browser</span></div>'+['city','rep','gov'].map(k=>'<div class="shelf-row"><span class="chal-meta">'+lab[k]+'</span>'+AWARDS.filter(x=>x[0]===k).map(x=>'<span class="award'+(a[k+':'+x[1]]?' got':'')+'" title="'+esc(x[3])+'">'+(a[k+':'+x[1]]?esc(x[2]):'?')+'</span>').join('')+'</div>').join('')+'</div>';}

// a term's goals as a list; ideological terms come in sections: keep your job, your platform, your base, your weak spot
function goalsList(g){let prev=null;return'<ul class="chal-goals">'+g.map(x=>{const head=x.sec&&x.sec!==prev?'<li class="goal-sec">'+esc(x.sec)+'</li>':'';prev=x.sec||prev;return head+'<li class="'+(x.ok?'ok':'no')+'"><span>'+(x.ok?'✓':'✗')+'</span> '+esc(x.txt)+(x.val?' <b>'+esc(x.val)+'</b>':'')+'</li>';}).join('')+'</ul>';}
function winRule(){return'<p class="note">A win on your own terms. One star: you kept your job. Two: you also delivered all but one of your platform’s goals and kept your base. Three: all of it, and you survived the weakness your philosophy is known for.</p>';}
