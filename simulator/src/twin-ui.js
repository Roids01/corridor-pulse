// ===== "Your streets": the Chelsea Twin inside City Hall =====
// The card on the Desk, and the full-screen sheet that holds the twin in a frame. The frame lives outside the Desk because
// the Desk is redrawn often. Shown only where the twin's files are on the same website, so not in the one-file copies.
const TWIN={here:null,frame:null,ready:false,plan:null,sent:'',res:null,resFor:'',when:'',back:null};
function twinBase(){try{if(!/^https?:$/.test(location.protocol)||/claude|anthropic/.test(location.hostname))return null;
  return/^\/(simulator|game)\//.test(location.pathname)?'/game/twin/':new URL('twin/',location.href).pathname;}catch(e){return null;}}
function twinCheck(){if(TWIN.here!==null)return;TWIN.here=false;const b=twinBase();if(!b)return;
  fetch(b+'version.json').then(r=>r.ok?r.json():null).then(v=>{if(v&&v.commit){TWIN.here=true;renderHall();}}).catch(()=>{});}
const twinWho=H=>H.seed+'/'+H.t0;
function twinCard(M,H){twinCheck();if(!TWIN.here||H.over)return'';const p=twinPlan(M,H);if(!p)return'';
  const res=TWIN.res&&TWIN.resFor===twinWho(H)?TWIN.res:null;
  return'<section class="twin-card"><h3>Your streets</h3>'+(p.notes.length?'<p>Your decisions that show up on a map of the real Chelsea:</p><ul>'+p.notes.map(n=>'<li>'+esc(n)+'</li>').join('')+'</ul>':'<p>Bus lanes, bus service, new buildings and road repairs show up on a map of the real Chelsea. You haven’t changed a bus route or opened a building yet.</p>')+
    (res?'<p class="twin-res"><b>'+esc(TWIN.when)+':</b> '+esc(twinSays(res).join(' '))+'</p>':'')+
    '<button type="button" class="primary" data-twin-open>'+(p.notes.length?'See it on the real map':'Open the map')+'</button></section>';}
function twinSend(){const f=TWIN.frame;if(!f||!TWIN.ready||!TWIN.plan)return;const key=JSON.stringify(TWIN.plan);if(key===TWIN.sent)return;TWIN.sent=key;
  f.contentWindow.postMessage({type:'city-plan',plan:TWIN.plan},location.origin);}
function twinOpen(){const M=A.M,H=M.hall,p=H&&twinPlan(M,H);if(!p)return;if(playing)$('b-play').click();
  p.when=hwhen(H,M.t);TWIN.plan=p;TWIN.back=document.activeElement;
  let el=document.getElementById('twin-sheet');
  if(!el){el=document.createElement('div');el.id='twin-sheet';el.className='twin-sheet';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','Your streets, on the real map');
    el.innerHTML='<div class="twin-bar"><b></b><button type="button" data-twin-close>Back to City Hall</button></div>';
    const f=document.createElement('iframe');f.title='Chelsea Twin: your streets on a map of the real Chelsea';f.src=twinBase();el.appendChild(f);TWIN.frame=f;TWIN.ready=false;TWIN.sent='';document.body.appendChild(el);}
  el.querySelector('b').textContent='Your Chelsea, '+p.when;el.hidden=false;document.body.classList.add('twin-open');el.querySelector('[data-twin-close]').focus();twinSend();}
function twinClose(){const el=document.getElementById('twin-sheet');if(!el||el.hidden)return;el.hidden=true;document.body.classList.remove('twin-open');renderHall();
  const b=document.querySelector('[data-twin-open]');if(b)b.focus();}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-twin-open],[data-twin-close]');if(!t)return;if(t.dataset.twinOpen!==undefined)twinOpen();else twinClose();});
document.addEventListener('keydown',e=>{const el=document.getElementById('twin-sheet');if(!el||el.hidden)return;if(e.key==='Escape')twinClose();if(e.key==='Escape'||e.key===' '&&e.target===document.body)e.stopImmediatePropagation();},true);
window.addEventListener('message',e=>{if(!TWIN.frame||e.source!==TWIN.frame.contentWindow||e.origin!==location.origin||!e.data||e.data.from!=='chelsea-twin')return;
  if(e.data.type==='ready'){TWIN.ready=true;twinSend();}
  if(e.data.type==='result'){const H=A.M.hall;TWIN.res=twinResult(e.data.result);TWIN.resFor=H?twinWho(H):'';TWIN.when=TWIN.plan?TWIN.plan.when:'';}});
