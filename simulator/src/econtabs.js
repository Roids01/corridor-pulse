// ===== Finding your way around the economy: one view at a time, each with a line on what it's for =====
const ETABS=[
  {k:'map',l:'Map',ids:['mapcard'],note:'Where things are happening. Color the places by any measure, follow the dots (one per household), and click a place for its numbers.',need:()=>!!(A.M&&A.M.zones)},
  {k:'trends',l:'Trends',ids:['charts'],note:'The big numbers month by month: output, prices, jobs, interest rates, inequality, rents, home prices, people and debt. Hover a chart to read any month; “Why?” explains what moves it.'},
  {k:'real',l:'Real life check',ids:['real-card'],note:'How this simulated economy compares with real figures for Chelsea, Boston and Massachusetts, with the source for each.'},
  {k:'win',l:'Who’s better off',ids:['win-card'],note:'Which households gained or lost since the start, your last policy change or the last shock. The best place to see what a policy did.'},
  {k:'duel',l:'Compare policies',ids:['duel-card'],note:'Run the economy forward twice from today, without and with one policy, and see the difference in jobs, rents, evictions and who comes out ahead.'},
  {k:'money',l:'Where the money goes',ids:['flow-card','ind-card'],note:'This month’s money flows between households, businesses and government, and how jobs split across industries.'},
  {k:'people',l:'People and businesses',ids:['fam-card','fam-me','hh-card','firm-card'],note:'Follow one family through the years, or look up any household or business to see its pay, rent, savings and story.'},
  {k:'places',l:'Places',ids:['place-card','zone-card','col-card'],note:'About the place you’re simulating: where the data comes from, the neighborhood you clicked on the map, and the colleges.'},
  {k:'log',l:'History and saves',ids:['log-card','hist-card','saved-card'],note:'What happened and when, plus saved economies you can return to, share or reopen from a code.'},
  {k:'all',l:'Everything',ids:[],note:'Every view at once, one after another.'}];
let ETAB=(()=>{try{return localStorage.getItem('etab')||'map';}catch(e){return'map';}})();
function etabsInit(){if($('etabs'))return;const k=$('kpis'),ch=$('charts');if(!k||!ch)return;
  const lg=$('log');if(lg&&lg.parentElement&&!lg.parentElement.id)lg.parentElement.id='log-card';
  const sec=document.querySelector('.section');if(sec)ch.insertAdjacentElement('afterend',sec);// the detail cards sit right under the tabs, not below the policy panel
  const bar=document.createElement('nav');bar.id='etabs';bar.className='etabs';bar.setAttribute('aria-label','Views of the economy');k.insertAdjacentElement('afterend',bar);
  const note=document.createElement('p');note.id='etab-note';note.className='note etab-note';bar.insertAdjacentElement('afterend',note);
  const edge=()=>{bar.classList.toggle('more-r',bar.scrollLeft+bar.clientWidth<bar.scrollWidth-4);bar.classList.toggle('more-l',bar.scrollLeft>4);};bar.addEventListener('scroll',edge,{passive:true});window.addEventListener('resize',edge);bar._edge=edge;
  bar.addEventListener('click',e=>{const b=e.target.closest('[data-etab]');if(!b)return;ETAB=b.dataset.etab;try{localStorage.setItem('etab',ETAB);}catch(e){}etabsApply();window.dispatchEvent(new Event('resize'));});}
function etabGo(k){const ch=ETAB!==k;ETAB=k;try{localStorage.setItem('etab',k);}catch(e){}etabsApply();if(ch)setTimeout(()=>window.dispatchEvent(new Event('resize')),0);}
function etabsApply(){etabsInit();const bar=$('etabs');if(!bar)return;const T=ETABS.filter(t=>!t.need||t.need()),cur0=T.some(t=>t.k===ETAB)?ETAB:T[0].k;// the remembered view comes back when it applies again (the map, say)
  const html=T.map(t=>'<button type="button" data-etab="'+t.k+'" class="'+(t.k===cur0?'on':'')+'" aria-pressed="'+(t.k===cur0)+'">'+esc(t.l)+'</button>').join('');if(bar.dataset.h!==html){bar.dataset.h=html;bar.innerHTML=html;}
  if(bar._edge)requestAnimationFrame(bar._edge);
  const cur=ETABS.find(t=>t.k===cur0);$('etab-note').textContent=cur.note;
  for(const el of document.querySelectorAll('.legendline'))el.classList.toggle('etab-off',cur0!=='all'&&cur0!=='trends');
  for(const t of ETABS)for(const id of t.ids){const el=$(id);if(el){el.classList.toggle('etab-off',cur0!=='all'&&t.k!==cur0);el.classList.toggle('etab-solo',t.ids.length===1&&t.k===cur0);}}
  if(typeof uiCatchUp==='function')setTimeout(uiCatchUp,0);}

// ===== The policy panel: what you've changed, where, and a way back =====
function polChanges(P){const D=DEFAULTS,out=[];
  for(const k in LABEL)if(P[k]!==D[k])out.push({k,txt:LABEL[k].charAt(0).toUpperCase()+LABEL[k].slice(1)+' '+P[k]+'% (normally '+D[k]+'%)'});
  for(const[k,n]of POL_BOOL)if(!!P[k]!==!!D[k])out.push({k,txt:n.charAt(0).toUpperCase()+n.slice(1)+(P[k]?': on':': off')});
  if((P.arrivals??1)!==(D.arrivals??1))out.push({k:'arrivals',txt:'Newcomers from abroad: '+['few','typical','many'][P.arrivals??1]});
  if(!P.auto)out.push({k:'rate',txt:'Interest rate set by you at '+P.rate+'%'});
  return out;}
function polKeysIn(c){const ks=new Set();for(const el of c.querySelectorAll('[id^="c-"]'))ks.add(el.id.slice(2));if(c.querySelector('[data-arr]'))ks.add('arrivals');if(c.querySelector('#cb-auto'))ks.add('rate');return ks;}
function polPanelRender(){const aside=document.querySelector('aside.panel');if(!aside||typeof cur!=='function')return;const P=cur().P,ch=polChanges(P),keys=new Set(ch.map(x=>x.k));
  let el=$('pol-changes');if(!el){el=document.createElement('div');el.id='pol-changes';el.className='polchg';const h=aside.querySelector('h2');if(h)h.insertAdjacentElement('afterend',el);else aside.prepend(el);}
  const html=ch.length?'<b>Changed from the usual</b><ul>'+ch.map(x=>'<li><span>'+esc(x.txt)+'</span><button type="button" class="linkish" data-pol-undo="'+x.k+'">Undo</button></li>').join('')+'</ul><p class="note">To see what your last change did, open <button type="button" class="linkish" data-etab-go="win">Who’s better off</button>: it counts from your last change.</p>'
    :'<p class="note">Every lever is at its usual setting. Change one and the economy responds from the next month; changed levers are listed here.</p>';
  if(el.dataset.h!==html){el.dataset.h=html;el.innerHTML=html;}
  for(const b of aside.querySelectorAll('button.fold[data-fold]')){const c=b.parentElement,n=[...polKeysIn(c)].filter(k=>keys.has(k)).length,t=b.dataset.fold+(n?' · '+n+' changed':'');if(b.textContent!==t){b.textContent=t;b.classList.toggle('chg',n>0);}}}
document.addEventListener('click',e=>{const u=e.target.closest&&e.target.closest('[data-pol-undo]');if(u){const P=cur().P,k=u.dataset.polUndo;if(k==='rate'){P.auto=true;}else P[k]=DEFAULTS[k];if(typeof syncControls==='function')syncControls();if(typeof updateCompareUI==='function')updateCompareUI();dirty=true;polPanelRender();return;}
  const g=e.target.closest&&e.target.closest('[data-etab-go]');if(g){ETAB=g.dataset.etabGo;try{localStorage.setItem('etab',ETAB);}catch(x){}etabsApply();const bar=$('etabs');if(bar)bar.scrollIntoView({behavior:'smooth',block:'start'});}});
