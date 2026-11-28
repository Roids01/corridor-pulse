// ===== Try a policy from a link, and lessons for class =====
// /simulator/#try=rentcap opens Chelsea and compares the next five years without and with that policy (links from
// Chelsea Civic land here). /simulator/#lesson=rent does the same inside a lesson: a question, a prediction first,
// then the result, what to look for and questions to discuss. teach.html lists the lessons for teachers.
const LESSONS=[
  {k:'rent',policy:'rentcap',years:5,key:'burden',title:'Does capping rent increases help Chelsea renters?',
    ask:'Over five years, will the share of renters paying more than 30% of their income go up, stay about the same, or go down?',
    watch:['Typical rent: does it rise more slowly?','New homes built: do builders slow down?','Evictions: fewer, more, or about the same?'],
    discuss:['Who gains most from the cap, and who might lose?','If fewer homes get built, what happens to people looking for a place ten years from now?','Chelsea has debated rent stabilization. What would you want to know before voting?']},
  {k:'evict',policy:'counsel',years:5,key:'evict',title:'Do eviction protections keep families housed?',
    ask:'Over five years, will evictions go up, stay about the same, or go down?',
    watch:['Evictions from now on','Typical rent: do landlords raise rents to cover the risk?','Lowest-income fifth: money left each month'],
    discuss:['Why might protections change what landlords charge?','Is fewer evictions the same as more people housed? What else would you check?']},
  {k:'voucher',policy:'vouchers',years:5,key:'burden',title:'More rental vouchers: help for renters, or higher rents?',
    ask:'Over five years, will the share of renters paying over 30% of income go up, stay about the same, or go down?',
    watch:['Renters paying over 30% of income','Typical rent','Government debt'],
    discuss:['Vouchers help a family pay rent. Can they also push rents up for everyone else? Why?','Who pays for vouchers, and is that fair?']},
  {k:'wage',policy:'minWage',years:5,key:'u',title:'Who gains from a higher minimum wage, and does anyone lose?',
    ask:'Over five years, will unemployment go up, stay about the same, or go down?',
    watch:['Lowest-income fifth: money left each month','Unemployment','Inflation'],
    discuss:['If unemployment rises a little but low-income households have more money, is the policy a success?','Which businesses feel a higher minimum wage most?']},
  {k:'childcare',policy:'childcare',years:5,key:'u',title:'What does affordable childcare do for working families?',
    ask:'Over five years, will unemployment go up, stay about the same, or go down?',
    watch:['Unemployment: do more parents work?','Middle fifth: money left each month','Government debt'],
    discuss:['How can childcare change who is able to take a job?','What would make this policy cost less, or more, than the model shows?']},
  {k:'nurses',policy:'nursing',years:5,key:'mid',title:'What happens when the region trains more nurses?',
    ask:'Over five years, will middle-income households have more money left each month, about the same, or less?',
    watch:['Middle fifth: money left each month','Unemployment','Households in the region'],
    discuss:['Why might training nurses matter for people who never work in a hospital?','What does it take, in a real school, to train more nurses: faculty, clinical placements, labs?']},
  {k:'fares',policy:'freeFares',years:5,key:'low',title:'Fare-free buses: who benefits?',
    ask:'Over five years, will the lowest-income fifth have more money left each month, about the same, or less?',
    watch:['Lowest-income fifth: money left each month','Unemployment','Government debt'],
    discuss:['Who rides the bus in Chelsea, and who pays for it if fares go away?','Could free fares change where people choose to live or work?']},
  {k:'ubi',policy:'ubi',years:5,key:'infl',title:'A basic income: help, or higher prices?',
    ask:'Over five years, will inflation go up, stay about the same, or go down?',
    watch:['Inflation','Lowest-income fifth: money left each month','Unemployment'],
    discuss:['If prices rise, do people still come out ahead? For whom?','What would you change about the design to make it cost less?']}];
const LES={cur:null,pred:null,shown:null,tally:null};
// class codes: students who join a teacher's class send their prediction (anonymously) to the class tally
const ATH_API=(typeof window!=='undefined'&&window.ATH_API)||(/(^|\.)roidswarroom\.netlify\.app$|^localhost$|^local$/.test(location.hostname)?'':'https://roidswarroom.netlify.app');
let CLASS=(()=>{let c='';try{const m=/[?&#]class=([A-Za-z0-9]{6})\b/.exec(location.search+location.hash);c=m?m[1].toUpperCase():(sessionStorage.getItem('ath-class')||'');if(c)sessionStorage.setItem('ath-class',c);}catch(e){}return /^[A-HJKMNP-Z2-9]{6}$/.test(c)?c:'';})();
const DEV=(()=>{try{let d=localStorage.getItem('ath-dev');if(!d){d=Math.random().toString(36).slice(2)+Math.random().toString(36).slice(2);localStorage.setItem('ath-dev',d);}return d.slice(0,32);}catch(e){return Math.random().toString(36).slice(2,14);}})();
function classPost(o){return fetch(ATH_API+'/api/class',{method:'POST',headers:{'Content-Type':'text/plain'},body:JSON.stringify(o)}).then(r=>r.json()).catch(()=>null);}
function classPull(){if(!CLASS||!LES.cur)return;fetch(ATH_API+'/api/class?code='+CLASS).then(r=>r.json()).then(j=>{if(j&&j.lessons){LES.tally=j.lessons[LES.cur.k]||{up:0,same:0,down:0,n:0};renderLesson();}else if(j&&j.error){LES.classErr=j.error;renderLesson();}}).catch(()=>{});}
function lessonByKey(k){return LESSONS.find(l=>l.k===k);}
function tryOpen(policy,lesson){let tries=0;const go=()=>{
    if(typeof A==='undefined'||!A||!A.M||!A.M.hh){if(++tries<120)setTimeout(go,500);return;}
    try{if(place!=='corridor'){place='corridor';const sp=document.getElementById('s-place');if(sp)sp.value='corridor';reset();if(typeof syncControls==='function')syncControls();}
      if(typeof setMode==='function')setMode('explore');}catch(e){}
    const av=duelAvail(A.M);if(!av.some(p=>p.k===policy)){if(typeof say==='function')say('That policy needs a place with neighborhoods. Pick Chelsea and Boston under Place, then try again.');return;}
    DUEL.k=DUEL.pref=policy;DUEL.years=lesson?lesson.years:5;DUEL.res=null;DUEL.run=null;
    if(typeof etabGo==='function')etabGo('duel');renderDuel();LES.cur=lesson||null;LES.pred=null;LES.shown=null;LES.tally=null;renderLesson();lesWatch();if(CLASS)classPull();
    const card=$('duel-card');if(card)setTimeout(()=>card.scrollIntoView({behavior:'smooth',block:'start'}),300);
    if(!lesson){const go2=$('duel-go');if(go2&&!DUEL.run)go2.click();const pr=DUEL_PRESETS.find(p=>p.k===policy);if(typeof say==='function'&&pr)say('Running Chelsea five years ahead, without and with '+pr.l.toLowerCase()+'. Same people, same luck: the gap is the policy.');}
    try{history.replaceState(null,'',location.pathname+location.search);}catch(e){}};
  setTimeout(go,400);}
const LDIR={up:'go up',same:'stay about the same',down:'go down'};
function renderLesson(){let box=$('lesson-box');const L=LES.cur;const card=$('duel-card');if(!card)return;
  if(!L){if(box)box.remove();return;}
  if(!box){box=document.createElement('div');box.id='lesson-box';box.className='lesson';card.insertAdjacentElement('afterbegin',box);}
  const res=DUEL.res,row=res&&res.rows.find(r=>r.m.k===L.key),done=res&&res.both;
  const actual=row?(row.small?'same':row.d>0?'up':'down'):null;
  if(CLASS&&actual&&done&&LES.sentRes!==L.k+':'+res.id){LES.sentRes=L.k+':'+res.id;classPost({code:CLASS,lesson:L.k,result:actual,dev:DEV});}
  box.innerHTML='<div class="les-k">Lesson · '+(LESSONS.indexOf(L)+1)+' of '+LESSONS.length+'</div><h3>'+esc(L.title)+'</h3><p><b>Predict first.</b> '+esc(L.ask)+'</p>'+
    '<div class="row les-pred" role="group" aria-label="Your prediction">'+['up','same','down'].map(d=>'<button data-les-pred="'+d+'" aria-pressed="'+(LES.pred===d)+'"'+(DUEL.run||res?' disabled':'')+'>'+({up:'Go up',same:'About the same',down:'Go down'})[d]+'</button>').join('')+
    (!DUEL.run&&!res?'<button class="primary" data-les-run'+(LES.pred?'':' disabled')+'>Run both futures</button>':'')+'</div>'+
    (!CLASS&&!res?'<details class="les-join"><summary>In a class? Enter its code</summary><input id="les-code" maxlength="6" placeholder="CODE" aria-label="Class code" autocomplete="off"> <button data-les-join>Join</button></details>':'')+
    (CLASS?'<p class="les-class"><b>Class '+CLASS+'</b> · '+(LES.classErr?esc(LES.classErr):LES.tally?LES.tally.n+' prediction'+(LES.tally.n===1?'':'s')+' so far'+(row?': '+['down','same','up'].map(d=>LES.tally[d]+' '+({up:'go up',same:'about the same',down:'go down'})[d]).join(', '):'')+(row&&LES.tally.n?'. '+Math.round(100*(LES.tally[actual]||0)/LES.tally.n)+'% of the class matched the model.':''):(LES.pred?'sending…':'your prediction goes to your teacher’s screen, with no name attached'))+'</p>':'')+
    (row?'<p class="les-out"><b>The model says it would '+LDIR[actual]+'</b>'+(row.small?'':' ('+esc(row.m.dfmt(row.d))+')')+'. '+(LES.pred?(LES.pred===actual?'That matches your prediction.':'You predicted it would '+LDIR[LES.pred]+'. What did you expect that the model doesn’t do?'):'')+(done?'':' <span class="muted">Checking with different luck…</span>')+'</p>':'')+
    (row?'<div class="les-cols"><div><b>Look at</b><ul>'+L.watch.map(w=>'<li>'+esc(w)+'</li>').join('')+'</ul></div><div><b>Discuss</b><ol>'+L.discuss.map(w=>'<li>'+esc(w)+'</li>').join('')+'</ol></div></div>'+
      '<div class="row"><button data-les-copy>Copy a link to this lesson</button>'+(LESSONS.indexOf(L)<LESSONS.length-1?'<button data-les-next>Next lesson</button>':'')+'<a href="teach.html">All lessons</a></div>':'')+
    '<p class="note">A model, not a forecast: it shows the direction and rough size of an effect under its assumptions. Every run starts from the same households, so the gap between the two futures is the policy.</p>';}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-les-pred],[data-les-run],[data-les-copy],[data-les-next],[data-les-join]');if(!t)return;
  if(t.dataset.lesJoin!==undefined){const c=($('les-code').value||'').trim().toUpperCase();if(/^[A-HJKMNP-Z2-9]{6}$/.test(c)){CLASS=c;try{sessionStorage.setItem('ath-class',c);}catch(e){}classPull();if(LES.pred)classPost({code:CLASS,lesson:LES.cur.k,pred:LES.pred,dev:DEV});renderLesson();}else{$('les-code').value='';$('les-code').placeholder='6 letters';}return;}
  if(t.dataset.lesPred){LES.pred=t.dataset.lesPred;renderLesson();if(CLASS)classPost({code:CLASS,lesson:LES.cur.k,pred:LES.pred,dev:DEV}).then(j=>{if(j&&j.lessons){LES.tally=j.lessons[LES.cur.k];LES.classErr=null;}else if(j&&j.error)LES.classErr=j.error;renderLesson();});return;}
  if(t.dataset.lesRun!==undefined){const g=$('duel-go');if(g&&!DUEL.run)g.click();renderLesson();return;}
  if(t.dataset.lesCopy!==undefined){const u=location.origin+location.pathname+'#lesson='+LES.cur.k+(CLASS?'&class='+CLASS:'');try{navigator.clipboard.writeText(u);t.textContent='Link copied';}catch(err){prompt('Copy this link',u);}return;}
  if(t.dataset.lesNext!==undefined){const n=LESSONS[LESSONS.indexOf(LES.cur)+1];if(n){const r=$('duel-res');if(r){r.innerHTML='';delete r.dataset.shown;delete r.dataset.rid;}tryOpen(n.policy,n);}}});
// keep the lesson box in step with the comparison as it runs
setInterval(()=>{if(CLASS&&LES.cur&&!document.hidden)classPull();},8000);
// watches the duel for a lesson only while one is open; stops itself when the lesson closes
function lesWatch(){if(LES.tm||!LES.cur)return;LES.tm=setInterval(()=>{if(!LES.cur){clearInterval(LES.tm);LES.tm=null;return;}const sig=(DUEL.run?'r'+DUEL.run.pair:'')+(DUEL.res?(DUEL.res.id||'')+(DUEL.res.both?'b':''):'');if(sig!==LES.shown){LES.shown=sig;renderLesson();}},700);}
{let h='';try{h=decodeURIComponent(location.hash||'');}catch(e){}
  const m=/^#try=([A-Za-z0-9]+)$/.exec(h),l=/^#lesson=([a-z]+)(?:&class=[A-Za-z0-9]{6})?$/.exec(h);
  if(m&&DUEL_PRESETS.some(p=>p.k===m[1]))tryOpen(m[1],null);
  else if(l&&lessonByKey(l[1])){const L=lessonByKey(l[1]);tryOpen(L.policy,L);}}
