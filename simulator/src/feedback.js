// ===== Playtest feedback, and an anonymous record of how each term went =====
// Saved privately for the game's owner where the viewer may save (feedback/<viewer>/…; only the owner reads it). Visitors who can't
// save (anyone from outside the owner's organization opening the public link) can copy their answers or save them as a file to send.
const FB_VERSION='2026-10-30';
let FB=null;// the open form
function fbSummary(){const M=A&&A.M;if(!M)return{};const r=typeof rcRole==='function'?rcRole(M):null,X=r&&r.X;
  const s={role:r?r.k:'none',place:M.hall?M.hall.name:M.rep?'State House':M.gov2?'Massachusetts':'',era:M.hall&&M.hall.era||'',ideo:(M.hall&&M.hall.ideo)||(M.school&&M.school.ideo)||(M.gov2&&M.gov2.party)||(M.rep&&M.rep.party)||'',
    months:X?Math.max(0,M.t-X.t0):0,approval:X&&X.approval!==undefined?Math.round(X.approval*100):null,over:X&&X.over?String(X.over.why||'').slice(0,160):'',households:M.hh?M.hh.length:0,
    screen:window.innerWidth<761?'phone':'desktop',guided:!(typeof guideOff==='function'&&guideOff()),v:FB_VERSION};
  if(M.hall&&M.hall.s311)s.c311=Math.round((M.hall.s311.ot||0)*100);
  // the story so far: recent decisions, and where your people stand
  try{const inb=(X&&X.inbox)||[];s.choices=inb.filter(n=>/asked\. You chose|asked; you decided|: you said,|you never answered/.test(n.txt)).slice(0,8).map(n=>String(n.txt).slice(0,180));
    if(X&&X.staff&&typeof staffFates==='function')s.staff=staffFates(M,X).slice(0,4);}catch(e){}
  return s;}
function fbText(f,s){return['A Thousand Households: playtest feedback ('+new Date().toISOString().slice(0,10)+')','',
  'How much fun: '+(f.fun||'–')+' of 5','Clear what to do: '+(f.clear||'–'),'What confused you or felt off: '+(f.confused||'–'),'What would make it better: '+(f.better||'–'),'',
  'Game: '+(s.role==='none'?'no role yet':[s.role,s.place,s.era,s.ideo].filter(Boolean).join(' · ')+'; '+s.months+' months in')+(s.approval!=null?'; approval '+s.approval+'%':'')+(s.over?'; ended: '+s.over:'')+'; '+s.screen+', '+s.households+' households'].concat(s.choices&&s.choices.length?['','Recent decisions:'].concat(s.choices.map(x=>'- '+x)):[]).concat(s.staff&&s.staff.length?['','Your people:'].concat(s.staff.map(x=>'- '+x)):[]).join('\n');}
function fbCfg(){return(typeof window!=='undefined'&&window.TH_CONFIG)||{};}
// on the game's own website, Netlify Forms takes the answers (the hidden form in the page registers them at deploy)
function fbCanNet(){try{return/^https?:$/.test(location.protocol)&&!/claude\.ai|claudeusercontent|anthropic|localhost|127\.0\.0\.1/.test(location.hostname)&&fbCfg().netlifyForms!==false;}catch(e){return false;}}
function fbCanSave(){return typeof Store!=='undefined'&&Store.mode==='db'&&Store.db&&Store.uid;}
async function fbSave(rec,kind){if(!fbCanSave())return false;try{const ts=Date.now()+'-'+Math.floor(Math.random()*1e4);
    await Store.db.doc('feedback/'+Store.uid+'/'+kind+'/'+ts).set(rec);const head=Store.db.doc('feedback/'+Store.uid);const h=await head.get();const d=h.exists?h.data()||{}:{};
    await head.set({last:Date.now(),feedback:(d.feedback||0)+(kind==='items'?1:0),plays:(d.plays||0)+(kind==='plays'?1:0)});return true;}catch(e){FB_NOSAVE=true;return false;}}
let FB_NOSAVE=false,FB_NONET=false;
function openFeedback(){FB={fun:0,clear:'',confused:'',better:'',sent:false,msg:''};renderFeedback();}
function closeFeedback(){FB=null;const el=document.getElementById('fb-sheet');if(el)el.remove();}
function renderFeedback(){let el=document.getElementById('fb-sheet');if(!FB){if(el)el.remove();return;}
  if(!el){el=document.createElement('div');el.id='fb-sheet';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','Send feedback');document.body.appendChild(el);}
  const s=fbSummary(),can=fbCanSave()&&!FB_NOSAVE||fbCanNet()&&!FB_NONET;
  const faces=[1,2,3,4,5].map(n=>'<button data-fb-fun="'+n+'" class="'+(FB.fun===n?'on':'')+'" aria-pressed="'+(FB.fun===n)+'">'+n+'</button>').join('');
  const clear=['Yes','Mostly','Not really'].map(x=>'<button data-fb-clear="'+x+'" class="'+(FB.clear===x?'on':'')+'" aria-pressed="'+(FB.clear===x)+'">'+x+'</button>').join('');
  el.innerHTML='<div class="fb-card">'+(FB.sent?'<h2>Thank you</h2><p>'+esc(FB.msg)+'</p><div class="row"><button class="primary" data-fb-close>Back to the game</button></div>':
    '<div class="fb-h"><h2>How’s it going?</h2><button class="fb-x" data-fb-close aria-label="Close">✕</button></div><p class="note">Two minutes, all optional. It helps decide what to fix next.</p>'+
    '<label class="fb-l">How much fun is it? <span class="chal-meta">1 not at all · 5 a lot</span></label><div class="fb-seg">'+faces+'</div>'+
    '<label class="fb-l">Was it clear what to do?</label><div class="fb-seg">'+clear+'</div>'+
    '<label class="fb-l" for="fb-c">What confused you or felt off?</label><textarea id="fb-c" rows="3" maxlength="2000">'+esc(FB.confused)+'</textarea>'+
    '<label class="fb-l" for="fb-b">What would make it better?</label><textarea id="fb-b" rows="3" maxlength="2000">'+esc(FB.better)+'</textarea>'+
    '<p class="note">Sent with it: '+esc([s.role!=='none'?s.role:'no role yet',s.place,s.ideo].filter(Boolean).join(' · ')+(s.months?', '+s.months+' months in':'')+(s.approval!=null?', approval '+s.approval+'%':'')+', '+s.screen)+', plus your last few decisions. No names, no account details.</p>'+
    '<div class="row">'+(can?'<button class="primary" data-fb-send>Send</button>':(fbCfg().feedbackEmail?'<button class="primary" data-fb-mail>Email it</button>':'')+(fbCfg().feedbackForm?'<button'+(fbCfg().feedbackEmail?'':' class="primary"')+' data-fb-form>Open the feedback form</button>':''))+'<button data-fb-copy'+(can||fbCfg().feedbackEmail||fbCfg().feedbackForm?'':' class="primary"')+'>Copy it</button><button data-fb-file>Save as a file</button></div>'+
    (can?'':fbCfg().feedbackEmail||fbCfg().feedbackForm?'<p class="note">'+(fbCfg().feedbackForm?'“Open the feedback form” copies your answers first, so you can paste them in.':'“Email it” opens your mail app with your answers filled in.')+'</p>':'<p class="note">This view can’t send directly. Copy it, or save it as a file, and send it to whoever shared the game with you.</p>')+'<p class="note" id="fb-msg">'+esc(FB.msg||'')+'</p>')+'</div>';}
function fbRead(){const c=document.getElementById('fb-c'),b=document.getElementById('fb-b');if(c)FB.confused=c.value;if(b)FB.better=b.value;}
document.addEventListener('click',async e=>{const t=e.target.closest&&e.target.closest('[data-fb-open],[data-fb-close],[data-fb-fun],[data-fb-clear],[data-fb-send],[data-fb-copy],[data-fb-file],[data-fb-mail],[data-fb-form]');if(!t)return;
  if(t.dataset.fbOpen!==undefined){openFeedback();return;}if(!FB)return;
  if(t.dataset.fbClose!==undefined){closeFeedback();return;}fbRead();
  if(t.dataset.fbFun){FB.fun=+t.dataset.fbFun;renderFeedback();return;}
  if(t.dataset.fbClear){FB.clear=t.dataset.fbClear;renderFeedback();return;}
  const s=fbSummary(),txt=fbText(FB,s);
  if(t.dataset.fbSend!==undefined&&!(fbCanSave()&&!FB_NOSAVE)){t.disabled=true;let ok=false;
    try{const body=new URLSearchParams({'form-name':'feedback','bot-field':'',fun:String(FB.fun||''),clear:FB.clear||'',confused:FB.confused.slice(0,2000),better:FB.better.slice(0,2000),context:txt.slice(0,4000)});
      const r=await fetch('/',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:body.toString()});ok=r.ok;}catch(err){ok=false;}
    if(ok){FB.sent=true;FB.msg='Your feedback was sent to the game’s maker.';}else{FB_NONET=true;FB.msg='Couldn’t send from here. Copy it or save it as a file instead.';}renderFeedback();return;}
  if(t.dataset.fbSend!==undefined){t.disabled=true;const ok=await fbSave({fun:FB.fun,clear:FB.clear,confused:FB.confused.slice(0,2000),better:FB.better.slice(0,2000),game:s,at:Date.now()},'items');
    if(ok){FB.sent=true;FB.msg='Your feedback was saved for the game’s maker.';}else{FB.msg='Couldn’t send from this view. Copy it or save it as a file instead.';}renderFeedback();return;}
  if(t.dataset.fbMail!==undefined){const a=document.createElement('a');a.href='mailto:'+encodeURIComponent(fbCfg().feedbackEmail)+'?subject='+encodeURIComponent('A Thousand Households: playtest feedback')+'&body='+encodeURIComponent(txt);a.click();FB.msg='Your mail app should open with your answers. If it doesn’t, use “Copy it”.';renderFeedback();return;}
  if(t.dataset.fbForm!==undefined){try{await navigator.clipboard.writeText(txt);FB.msg='Copied your answers. Paste them into the form.';}catch(err){FB.msg='Opening the form. Use “Copy it” to bring your answers along.';}window.open(fbCfg().feedbackForm,'_blank','noopener');renderFeedback();return;}
  if(t.dataset.fbCopy!==undefined){try{await navigator.clipboard.writeText(txt);FB.msg='Copied. Paste it into a message.';}catch(err){FB.msg='Your browser blocked copying; use “Save as a file”.';}renderFeedback();return;}
  if(t.dataset.fbFile!==undefined){const dl=window.claude&&typeof window.claude.use==='function'?await window.claude.use('downloads'):null;
    try{if(dl){await dl.save({filename:'thousand-households-feedback.txt',data:new Blob([txt],{type:'text/plain'})});}else{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type:'text/plain'}));a.download='thousand-households-feedback.txt';a.click();}FB.msg='Saved.';}catch(err){FB.msg='Not saved.';}renderFeedback();}});
document.addEventListener('keydown',e=>{if(FB&&e.key==='Escape')closeFeedback();});
// ---- the record of each term: kept only where this viewer may save, and only the outline (no names) ----
let FB_PLAY={};
function playRecordCheck(){const M=A&&A.M;if(!M||!fbCanSave()||FB_NOSAVE)return;const r=typeof rcRole==='function'?rcRole(M):null;if(!r)return;const X=r.X;
  const ended=X.over||(X.pending&&X.pending.kind==='term');if(!ended)return;const key=r.k+':'+X.t0+':'+(X.terms||1)+(X.over?':over':'');if(FB_PLAY[key]||X._rec===key)return;FB_PLAY[key]=1;X._rec=key;
  const s=fbSummary();fbSave({game:s,stars:X.lastStars||null,decisions:(X.seen||[]).length,budgets:X.year||X.budgets||0,ended:X.over?'out':'term',at:Date.now()},'plays');}
// ---- the owner's inbox: everything testers who could save have sent ----
async function fbInbox(){const el=document.getElementById('fb-inbox');if(!el)return;if(typeof Store!=='undefined'&&Store.mode==='pending'){setTimeout(fbInbox,1500);return;}if(!fbCanSave())return;let u=null;try{u=await window.claude.use('user');}catch(e){}if(!u||!u.isOwner||!u.isOwner()){el.hidden=true;return;}
  el.hidden=false;el.innerHTML='<p class="note">Loading playtest feedback…</p>';
  try{const heads=await Store.db.collection('feedback').get();const rows=[];let plays=0;
    for(const d of heads.docs){const items=await Store.db.collection('feedback/'+d.id+'/items').get();for(const it of items.docs)rows.push(it.data());plays+=(d.data()||{}).plays||0;}
    rows.sort((a,b)=>(b.at||0)-(a.at||0));const fun=rows.filter(r=>r.fun).map(r=>r.fun);
    el.innerHTML='<h3>Playtest feedback <span class="chal-meta">only you see this</span></h3><p class="note">'+rows.length+' response'+(rows.length===1?'':'s')+(fun.length?' · average fun '+(fun.reduce((a,b)=>a+b,0)/fun.length).toFixed(1)+' of 5':'')+' · '+plays+' finished terms recorded (from viewers who could save; outside testers send theirs by copy or file).</p>'+
      (rows.length?'<ul class="fb-list">'+rows.slice(0,30).map(r=>'<li><b>'+(r.fun?r.fun+'/5':'–')+(r.clear?' · clear: '+esc(r.clear):'')+'</b><span class="chal-meta">'+esc(new Date(r.at||0).toISOString().slice(0,10)+' · '+[r.game&&r.game.role,r.game&&r.game.place,r.game&&r.game.ideo].filter(Boolean).join(' · ')+(r.game&&r.game.months?', '+r.game.months+' months':''))+'</span>'+(r.confused?'<p>Confused: '+esc(r.confused)+'</p>':'')+(r.better?'<p>Better: '+esc(r.better)+'</p>':'')+'</li>').join('')+'</ul>':'');}
  catch(e){el.innerHTML='<p class="note">Couldn’t load feedback.</p>';}}
