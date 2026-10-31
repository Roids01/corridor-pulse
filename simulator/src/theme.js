// ---- light or dark, by the player's choice: "system" follows the device; the choice is remembered on this browser ----
const TH_KEY='th-theme';
function thGet(){try{const v=localStorage.getItem(TH_KEY);return v==='light'||v==='dark'?v:'system';}catch(e){return'system';}}
function thIsDark(){const v=thGet();if(v!=='system')return v==='dark';try{return matchMedia('(prefers-color-scheme: dark)').matches;}catch(e){return false;}}
function thApply(v){const r=document.documentElement;if(v==='light'||v==='dark')r.setAttribute('data-theme',v);else r.removeAttribute('data-theme');
  try{if(v==='system')localStorage.removeItem(TH_KEY);else localStorage.setItem(TH_KEY,v);}catch(e){}
  for(const b of document.querySelectorAll('[data-th]'))b.setAttribute('aria-pressed',String(b.dataset.th===v));
  for(const b of document.querySelectorAll('[data-th-toggle]')){b.textContent=thIsDark()?'Light mode':'Dark mode';b.setAttribute('aria-label','Switch to '+(thIsDark()?'light':'dark')+' mode');}
  try{if(typeof renderAll==='function')renderAll();}catch(e){}}
function thLobbyHTML(){const v=thGet();return'<div class="th-pick" role="group" aria-label="Appearance"><span>Appearance</span>'+[['system','Match my device'],['light','Light'],['dark','Dark']].map(([k,l])=>'<button type="button" data-th="'+k+'" aria-pressed="'+(v===k)+'">'+l+'</button>').join('')+'</div>';}
function thBtnHTML(){const d=thIsDark();return'<button type="button" data-th-toggle aria-label="Switch to '+(d?'light':'dark')+' mode">'+(d?'Light mode':'Dark mode')+'</button>';}
if(typeof document!=='undefined'){const v0=thGet();if(v0!=='system')document.documentElement.setAttribute('data-theme',v0);
  document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-th],[data-th-toggle]');if(!t)return;thApply(t.dataset.th||(thIsDark()?'light':'dark'));});}
