// ===== Shareable scenarios: a seed plus every policy change and shock rebuilds exactly the same economy =====
let nextSeed=null; // seed for the next new economy (set when opening a shared code)
function pDiff(P){const o={};for(const k in P)if(P[k]!==DEFAULTS[k])o[k]=P[k];return o;}
function logBranch(br){if(!br||!br.log)return;const j=JSON.stringify(br.P);if(j!==br.lastP){br.lastP=j;br.log.push([br.M.t,'P',pDiff(br.P)]);}}
function logShock(kind){for(const br of[A,B])if(br&&br.log){logBranch(br);br.log.push([br.M.t,'S',kind]);}}
function toCode(br){const o={v:1,p:place,s:br.seed0,t:br.M.t,e:br.log};if(br.size&&br.size!==1)o.n=br.size;if(br.live)o.l=br.live;const b=btoa(unescape(encodeURIComponent(JSON.stringify(o))));return b.replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');}
function fromCode(c){c=(c||'').trim().replace(/^.*#s=/,'');const b=c.replace(/-/g,'+').replace(/_/g,'/');return JSON.parse(decodeURIComponent(escape(atob(b+'==='.slice((b.length+3)%4)))));}
let replaying=false;
async function openCode(code){let o;try{o=fromCode(code);}catch(e){say('That code isn’t a shared economy.');return;}
  if(!o||o.v!==1||!(o.p in PLACES)){say('That code isn’t a shared economy.');return;}
  replaying=true;place=o.p;$('s-place').value=place;nextSeed=o.s;sizeMult=o.n||1;$('s-size').value=String(sizeMult);startMode=o.l?'live':'typical';nextLive=o.l||null;$('s-start').value=startMode;reset();const ev=o.e||[];let k=0;
  while(A.M.t<o.t){while(k<ev.length&&ev[k][0]<=A.M.t){const e=ev[k++];if(e[1]==='P'){A.P=Object.assign({},DEFAULTS,e[2]);}else if(e[1]==='S')applyShock(A.M,e[2]);}
    A.log.push(...ev.slice(A.log.length,k));A.lastP=JSON.stringify(A.P);
    step(A.M,A.P);if(A.M.t%12===0)checkpoint();
    if(A.M.t%6===0){say('Rebuilding the shared economy… '+Math.round(A.M.t/o.t*100)+'%');await new Promise(r=>setTimeout(r,0));}}
  while(k<ev.length){const e=ev[k++];if(e[1]==='P')A.P=Object.assign({},DEFAULTS,e[2]);else if(e[1]==='S')applyShock(A.M,e[2]);}
  A.log=ev.slice();A.lastP=JSON.stringify(A.P);replaying=false;fam=null;syncControls();renderRewind();dirty=true;renderAll();say('Opened a shared economy: '+PLACES[place].name+', '+whenLong(A.M.t)+'.');}
function shareUI(){const el=$('share-box');if(!el)return;const br=cur();
  if(!br.log){el.innerHTML='<p class="note">This economy was loaded from an older save, so it can’t be shared as a code. Start a new economy to share one.</p>';return;}
  const code=toCode(br),site=/^https?:/.test(location.protocol)&&!/claude|anthropic|usercontent/.test(location.hostname);
  el.innerHTML='<p class="note">Anyone who opens this code gets the same economy: same place, same people, the same policies and shocks at the same moments.'+(B?' This shares '+editing+'.':'')+'</p><div class="codebox"><input id="share-code" readonly aria-label="Scenario code" value="'+esc(code)+'"><button id="share-copy">Copy code</button>'+(site?'<button id="share-link">Copy link</button>':'')+'</div>';}
document.addEventListener('click',e=>{const t=e.target;if(!t.closest)return;
  if(t.closest('#b-share')){const el=$('share-box');el.hidden=!el.hidden;if(!el.hidden)shareUI();}
  if(t.closest('#share-copy')){const v=$('share-code').value;try{navigator.clipboard.writeText(v).then(()=>say('Copied the scenario code.'),()=>{$('share-code').select();say('Select the code and copy it.');});}catch(err){$('share-code').select();}}
  if(t.closest('#share-link')){const v=location.origin+location.pathname+'#s='+$('share-code').value;try{navigator.clipboard.writeText(v).then(()=>say('Copied a link to this economy.'),()=>say('Couldn’t copy the link here.'));}catch(err){}}
  if(t.closest('#b-open-code')){const v=$('open-code').value;if(v)openCode(v);}});

