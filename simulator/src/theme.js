// ---- light or dark, by the player's choice: "system" follows the device; the choice is remembered on this browser ----
const TH_KEY='th-theme';
// on the Corridor Pulse site, a light or dark choice made there carries over until you pick one here
function thGet(){try{const v=localStorage.getItem(TH_KEY);if(v==='light'||v==='dark')return v;const cp=localStorage.getItem('cp-theme');return cp==='light'||cp==='dark'?cp:'system';}catch(e){return'system';}}
function thIsDark(){const v=thGet();if(v!=='system')return v==='dark';try{return matchMedia('(prefers-color-scheme: dark)').matches;}catch(e){return false;}}
function thApply(v){const r=document.documentElement;if(v==='light'||v==='dark')r.setAttribute('data-theme',v);else r.removeAttribute('data-theme');
  try{if(v==='system')localStorage.removeItem(TH_KEY);else localStorage.setItem(TH_KEY,v);}catch(e){}
  for(const b of document.querySelectorAll('[data-th]'))b.setAttribute('aria-pressed',String(b.dataset.th===v));
  for(const b of document.querySelectorAll('[data-th-toggle]')){b.textContent=thIsDark()?'Light mode':'Dark mode';b.setAttribute('aria-label','Switch to '+(thIsDark()?'light':'dark')+' mode');}
  try{if(typeof renderAll==='function')renderAll();}catch(e){}}
function thLobbyHTML(){const v=thGet(),z=tsGet();return'<div class="th-pick" role="group" aria-label="Appearance"><span>Appearance</span>'+[['system','Match my device'],['light','Light'],['dark','Dark']].map(([k,l])=>'<button type="button" data-th="'+k+'" aria-pressed="'+(v===k)+'">'+l+'</button>').join('')+'</div><div class="th-pick" role="group" aria-label="Text size"><span>Text size</span>'+[['normal','Standard'],['large','Larger']].map(([k,l])=>'<button type="button" data-ts="'+k+'" aria-pressed="'+(z===k)+'">'+l+'</button>').join('')+'</div>';}
// larger text, for small phones or tired eyes
const TS_KEY='th-text';function tsGet(){try{return localStorage.getItem(TS_KEY)==='large'?'large':'normal';}catch(e){return'normal';}}
function tsApply(z){document.documentElement.classList.toggle('txt-lg',z==='large');try{if(z==='large')localStorage.setItem(TS_KEY,'large');else localStorage.removeItem(TS_KEY);}catch(e){}for(const b of document.querySelectorAll('[data-ts]'))b.setAttribute('aria-pressed',String(b.dataset.ts===z));}
function thBtnHTML(){const d=thIsDark();return'<button type="button" data-th-toggle aria-label="Switch to '+(d?'light':'dark')+' mode">'+(d?'Light mode':'Dark mode')+'</button>';}
if(typeof document!=='undefined'){const v0=thGet();if(v0!=='system')document.documentElement.setAttribute('data-theme',v0);if(tsGet()==='large')document.documentElement.classList.add('txt-lg');document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-ts]');if(t)tsApply(t.dataset.ts);});
  document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-th],[data-th-toggle]');if(!t)return;thApply(t.dataset.th||(thIsDark()?'light':'dark'));});}
