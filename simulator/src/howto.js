// ===== How to play: four short screens on a first visit, and a link to see them again =====
const HOWTO=[
  {t:'You decide. They live with it.',x:['Pick a job: Chelsea’s city manager, Boston’s mayor, chair of the School Committee, a state representative or the Governor.','Thousands of simulated households live here. They work, pay rent, ride the bus and vote. Your budgets and choices change their lives, and they notice.']},
  {t:'A month at a time.',x:['Press Play and the months go by. The game pauses whenever something needs you: someone in your office, a budget due in the spring, a storm, a vote.','Each choice shows what it will cost and who will like it. Tap any underlined word for a plain explanation.']},
  {t:'Look at the people.',x:['Every window on the street is a household. Lit means home; a slash means nobody is working; a red tag means behind on rent; dashes mean for rent. Tap a window to meet who lives there.','The district map shows who’s pleased and who isn’t, and why. Five neighbors keep a diary that says what changed in their lives and the reason. Councillors want things for their districts, and they remember what you did.']},
  {t:'How you keep the job.',x:['Keep residents, and whoever you answer to (the council, the voters, the Legislature), on your side. Each role has its own goals, shown on its first screen.','At the end of a term you get a review and up to three stars. Lose the vote or the job, and it’s over. You can always try again, or try another job.']}];
let HT=null;
function howtoSeen(){try{return localStorage.getItem('th-howto')==='seen';}catch(e){return false;}}
function openHowto(){HT={i:0};renderHowto();}
function closeHowto(){HT=null;try{localStorage.setItem('th-howto','seen');}catch(e){}const el=document.getElementById('ht-sheet');if(el)el.remove();}
function renderHowto(){let el=document.getElementById('ht-sheet');if(!HT){if(el)el.remove();return;}
  if(!el){el=document.createElement('div');el.id='ht-sheet';el.className='ht-sheet';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','How to play');document.body.appendChild(el);}
  const S=HOWTO[HT.i],last=HT.i===HOWTO.length-1;
  el.innerHTML='<div class="fb-card ht-card"><div class="ht-k">How to play · '+(HT.i+1)+' of '+HOWTO.length+'</div><h2>'+esc(S.t)+'</h2>'+S.x.map(p=>'<p>'+esc(p)+'</p>').join('')+
    '<div class="ht-dots">'+HOWTO.map((_,j)=>'<i class="'+(j===HT.i?'on':'')+'"></i>').join('')+'</div>'+
    '<div class="row">'+(HT.i>0?'<button data-ht-go="'+(HT.i-1)+'">Back</button>':'<button data-ht-close>Skip</button>')+'<button class="primary" '+(last?'data-ht-close':'data-ht-go="'+(HT.i+1)+'"')+'>'+(last?'Pick a job':'Next')+'</button></div></div>';
  const b=el.querySelector('.primary');if(b)b.focus();}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-ht-open],[data-ht-go],[data-ht-close]');if(!t)return;
  if(t.dataset.htOpen!==undefined){openHowto();return;}if(!HT)return;if(t.dataset.htClose!==undefined){closeHowto();return;}HT.i=+t.dataset.htGo;renderHowto();});
document.addEventListener('keydown',e=>{if(HT&&e.key==='Escape')closeHowto();});
// first visit: show it once the page has settled, unless the visitor is already in a role
setTimeout(()=>{try{if(!howtoSeen()&&typeof MODE!=='undefined'&&!MODE&&!(typeof FB!=='undefined'&&FB))openHowto();}catch(e){}},900);
// ===== on a phone, the economist's policy levers open as a sheet from a button that stays in reach =====
(function(){if(typeof document==='undefined')return;const ap=document.querySelector('aside.panel');if(!ap)return;
  const fab=document.createElement('button');fab.id='pol-fab';fab.type='button';fab.textContent='Policy levers';fab.setAttribute('aria-controls','pol-sheet');fab.setAttribute('aria-expanded','false');document.body.appendChild(fab);
  ap.id=ap.id||'pol-sheet';const x=document.createElement('button');x.type='button';x.className='pol-close';x.textContent='Done';x.setAttribute('aria-label','Close policy levers');ap.insertBefore(x,ap.firstChild);
  const set=on=>{document.body.classList.toggle('policy-open',on);fab.setAttribute('aria-expanded',String(on));if(on){const f=ap.querySelector('input,button:not(.pol-close)');if(f)f.focus({preventScroll:true});}};
  fab.addEventListener('click',()=>set(!document.body.classList.contains('policy-open')));x.addEventListener('click',()=>{set(false);fab.focus();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('policy-open'))set(false);});})();
