// ===== The Ledger, on paper: a front page on the desk, the full broadsheet in a reader, back issues, cartoons, print and save =====
const LD_ROLE={hall:()=>A.M.hall,gov:()=>A.M.gov2,school:()=>A.M.school,rep:()=>A.M.rep};
function ldDate(role,X,t){return role==='hall'?hwhen(X,t):role==='gov'?govDate(X,t):role==='rep'?repDate(X,t):scWhen(A.M,t);}
function ldDateLong(role,X,t){const s=ldDate(role,X,t);const m={Jan:'January',Feb:'February',Mar:'March',Apr:'April',May:'May',Jun:'June',Jul:'July',Aug:'August',Sep:'September',Oct:'October',Nov:'November',Dec:'December'};return s.replace(/^(\w{3})\b/,x=>m[x]||x);}
const ldPct=v=>(v*100).toFixed(1)+'%';
const ldMoney=v=>'$'+(Math.round(v/50)*50).toLocaleString('en-US');

// ---- ink cartoons: a few simple drawings for the opinion page ----
const LD_CART={
  knife:{cap:'“Just a trim,” said the budget.',d:'<path d="M40 110h120M60 110V70l40-26 40 26v40M88 110V88h24v22"/><path d="M76 74h48"/><path d="M150 30l-46 46M162 42l-46 46" class="acc"/><circle cx="166" cy="26" r="9" class="acc"/><circle cx="178" cy="38" r="9" class="acc"/><path d="M100 44V30M94 30h12"/>'},
  ladder:{cap:'Every year, one more rung.',d:'<path d="M70 120V20M110 120V20"/>'+[0,1,2,3,4].map(i=>'<path d="M70 '+(110-i*20)+'h40"/><text x="118" y="'+(114-i*20)+'" class="cap-t">$'+(2+i*0.2).toFixed(1)+'k</text>').join('')+'<circle cx="62" cy="82" r="5"/><path d="M62 87v16M54 93h16M62 103l-6 12M62 103l6 12"/><circle cx="48" cy="100" r="3.5"/><path d="M48 104v9"/>'},
  ballot:{cap:'Somebody is always counting.',d:'<path d="M60 70h80v50H60zM60 70l10-12h60l10 12M84 70V62h32v8" /><path d="M100 30v26" class="acc"/><path d="M92 22h16v10H92z" class="acc"/><path d="M40 120h120"/>'},
  bus:{cap:'Any minute now.',d:'<path d="M150 120V50h12M156 50v-8"/><rect x="146" y="40" width="20" height="10" class="acc"/>'+[60,80,100,120].map((x,i)=>'<circle cx="'+x+'" cy="'+(78+(i%2)*3)+'" r="5"/><path d="M'+x+' '+(83+(i%2)*3)+'v18M'+(x-6)+' '+(90+(i%2)*3)+'h12M'+x+' '+(101+(i%2)*3)+'l-5 16M'+x+' '+(101+(i%2)*3)+'l5 16"/>').join('')+'<circle cx="40" cy="40" r="12"/><path d="M40 32v8l6 4"/>'},
  picket:{cap:'Cuts have names.',d:[50,90,130].map(x=>'<path d="M'+x+' 120V60"/><rect x="'+(x-18)+'" y="36" width="36" height="24" class="acc"/><circle cx="'+(x+10)+'" cy="86" r="5"/><path d="M'+(x+10)+' 91v14M'+(x+10)+' 105l-5 14M'+(x+10)+' 105l5 14M'+(x+10)+' 96l-10-8"/>').join('')}};
function ldCartoonSVG(k){const c=LD_CART[k];if(!c)return'';return'<figure class="ld-cart"><svg viewBox="0 0 200 130" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">'+c.d+'</svg><figcaption>'+esc(c.cap)+'</figcaption></figure>';}

// ---- the front page on the desk ----
function ledgerFront(M,X,role){const I=X.issues||[];if(!I.length)return'';const iss=I[0],L=iss.lead;
  return'<div class="hall-paper ld-front"><div class="hp-mast">'+esc(iss.name)+'<span>'+esc(ldDateLong(role,X,iss.t))+' · No. '+iss.no+'</span></div>'+
    '<div class="ldf-lead"><h4>'+esc(L.head)+'</h4>'+(L.deck?'<p class="ldf-deck">'+esc(L.deck)+'</p>':'')+(L.body[0]?'<p>'+esc(L.body[0])+'</p>':'')+(L.body[1]?'<p class="ldf-q">'+esc(L.body[1])+'</p>':'')+'</div>'+
    (iss.feature?'<div class="ldf-feat"><span class="ldf-k">The Thousand Households</span> '+esc(iss.feature.head)+'</div>':'')+
    (iss.briefs.length?'<ul class="ldf-briefs">'+iss.briefs.slice(0,2).map(b=>'<li>'+esc(b.head)+'</li>').join('')+'</ul>':'')+
    '<div class="row ldf-row"><button type="button" class="primary" data-ledger-open="'+role+'" data-i="0">Read the full paper</button>'+(I.length>1?'<button type="button" data-ledger-open="'+role+'" data-i="1">Back issues ('+(I.length-1)+')</button>':'')+(X.ldFinal?'<button type="button" data-ledger-final="'+role+'">The commemorative issue</button>':'')+'</div></div>';}

// ---- the full paper ----
let LEDGER=null;
function ledgerSheet(){let el=document.getElementById('ledger-sheet');if(!LEDGER){if(el)el.remove();document.body.classList.remove('ledger-open');return;}
  const X=LD_ROLE[LEDGER.role]&&LD_ROLE[LEDGER.role]();if(!X){LEDGER=null;return ledgerSheet();}const I=X.issues||[];
  if(!el){el=document.createElement('div');el.id='ledger-sheet';el.className='ledger-sheet';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','The paper');document.body.appendChild(el);}
  document.body.classList.add('ledger-open');
  const M=A.M,role=LEDGER.role;let body;
  if(LEDGER.final&&X.ldFinal)body=ldFinalPage(M,X,role);else{const i=Math.max(0,Math.min(I.length-1,LEDGER.i)),iss=I[i];LEDGER.i=i;body=iss?ldPage(M,X,role,iss):'<p>No issues yet.</p>';}
  const nav='<div class="ld-bar"><button type="button" data-ledger-close aria-label="Close the paper">Close</button><div class="ld-nav">'+(LEDGER.final?'':'<button type="button" data-ledger-step="1"'+(LEDGER.i>=I.length-1?' disabled':'')+'>← Older</button><select data-ledger-pick aria-label="Back issues">'+I.map((x,k)=>'<option value="'+k+'"'+(k===LEDGER.i?' selected':'')+'>No. '+x.no+' · '+esc(ldDate(role,X,x.t))+'</option>').join('')+'</select><button type="button" data-ledger-step="-1"'+(LEDGER.i<=0?' disabled':'')+'>Newer →</button>')+'</div><div class="ld-acts"><button type="button" data-ledger-print>Print</button><button type="button" data-ledger-save>Save as image</button></div></div><p class="ld-msg" id="ld-msg" role="status"></p>';
  el.innerHTML='<div class="ld-paper">'+nav+body+'</div>';const f=el.querySelector('[data-ledger-close]');if(f&&!LEDGER.focused){f.focus();LEDGER.focused=true;}}
function ldPage(M,X,role,iss){const L=iss.lead,N=iss.num,fh=iss.feature&&M.hh.find(h=>h.uid===iss.feature.uid);
  const mast='<div class="ld-mast"><div class="ld-ear">'+(role==='gov'||role==='rep'?'Covering Beacon Hill and the Commonwealth':'Covering City Hall and the neighborhoods')+'</div><h2>'+esc(iss.name)+'</h2><div class="ld-line"><span>No. '+iss.no+'</span><span>'+esc(ldDateLong(role,X,iss.t))+'</span><span>One dollar</span></div></div>';
  const lead='<article class="ld-lead"><h3>'+esc(L.head)+'</h3>'+(L.deck?'<p class="ld-deck">'+esc(L.deck)+'</p>':'')+'<div class="ld-cols">'+L.body.map(p=>'<p>'+esc(p)+'</p>').join('')+'</div></article>';
  const feat=iss.feature?'<article class="ld-feat"><div class="ld-kick">The Thousand Households</div><div class="ld-feat-b">'+(fh&&typeof portraitSVG==='function'?portraitSVG(fh):'')+'<div><h4>'+esc(iss.feature.head)+'</h4>'+iss.feature.body.map(p=>'<p>'+esc(p)+'</p>').join('')+'<p class="ld-close">'+esc(iss.feature.close)+'</p></div></div></article>':'';
  const nums='<aside class="ld-nums"><div class="ld-kick">By the numbers</div><dl><div><dt>Out of work</dt><dd>'+ldPct(N.u)+'</dd></div><div><dt>Typical rent</dt><dd>'+ldMoney(N.rent)+'</dd></div><div><dt>Approve of '+esc(role==='hall'?'City Hall':role==='gov'?'the Governor':role==='rep'?'their legislator':'the committee')+'</dt><dd>'+Math.round(N.ap*100)+'%</dd></div><div><dt>Evictions this month</dt><dd>'+N.ev+'</dd></div><div><dt>Households sharing an apartment</dt><dd>'+Math.round(N.share*100)+'%</dd></div><div><dt>Workers paid in cash</dt><dd>'+Math.round(N.cash*100)+'%</dd></div></dl><p class="ld-src">From the simulation’s '+N.n.toLocaleString('en-US')+' households here.</p></aside>';
  const briefs=iss.briefs.length?'<section class="ld-briefs"><div class="ld-kick">In brief</div>'+iss.briefs.map(b=>'<p><b>'+esc(b.head)+(/[.?!”]$/.test(b.head)?'':'.')+'</b> '+(b.body&&b.body!==b.head?esc(b.body):'')+'</p>').join('')+'</section>':'';
  const feed=iss.feed&&iss.feed.length?'<section class="ld-feed"><div class="ld-kick">Overheard online</div>'+iss.feed.map(([k,t])=>'<p>“'+esc(t)+'”</p>').join('')+'</section>':'';
  const edA=iss.ed?'<article><h4>'+esc(iss.ed.head)+'</h4>'+iss.ed.body.map(p=>'<p>'+esc(p)+'</p>').join('')+'<p class="ld-sig">The editorial board</p></article>':'';
  const op='<section class="ld-op"><div class="ld-kick">Opinion</div><div class="ld-op-g">'+edA+
    '<div>'+ldCartoonSVG(iss.cartoon)+(iss.letters.length?'<div class="ld-letters"><h5>Letters</h5>'+iss.letters.map(l=>'<blockquote><p>'+esc(l.body)+'</p><footer>— '+esc(l.from)+'</footer></blockquote>').join('')+'</div>':'')+'</div></div></section>';
  const ads=iss.ads.length?'<section class="ld-ads"><div class="ld-kick">Classifieds</div><div class="ld-ads-g">'+iss.ads.map(a=>'<div class="ld-ad"><b>'+esc(a.k)+'</b> '+esc(a.txt)+'</div>').join('')+'</div><p class="ld-src">Rents and openings come from the simulation’s own apartments and employers.</p></section>':'';
  return'<div class="ld-issue">'+mast+'<div class="ld-top">'+lead+'<div class="ld-side">'+nums+briefs+feed+'</div></div>'+feat+op+ads+'<p class="ld-foot">An invented paper. Every story is written from what happened in the game; the people are invented, the patterns are real.</p></div>';}
function ldFinalPage(M,X,role){const F=X.ldFinal,a=F.then,b=F.now,row=(n,x,y)=>'<tr><th>'+esc(n)+'</th><td>'+x+'</td><td>'+y+'</td></tr>';
  return'<div class="ld-issue ld-final"><div class="ld-mast"><div class="ld-ear">Commemorative issue</div><h2>'+esc(F.name)+'</h2><div class="ld-line"><span>'+esc(ldDateLong(role,X,F.t))+'</span></div></div>'+
    '<article class="ld-lead"><h3>'+esc(F.head)+'</h3></article><table class="ld-tbl"><thead><tr><th></th><th>When it began</th><th>Now</th></tr></thead><tbody>'+row('Out of work',ldPct(a.u),ldPct(b.u))+row('Typical rent',ldMoney(a.rent),ldMoney(b.rent))+row('Approval',Math.round(a.ap*100)+'%',Math.round(b.ap*100)+'%')+row('Households sharing an apartment',Math.round(a.share*100)+'%',Math.round(b.share*100)+'%')+'</tbody></table>'+
    '<section class="ld-briefs"><div class="ld-kick">The headlines</div>'+F.heads.map(h=>'<p><b>'+esc(ldDate(role,X,h.t))+'.</b> '+esc(h.head)+'</p>').join('')+'</section>'+
    (F.fol.length?'<section class="ld-briefs"><div class="ld-kick">The five households we followed</div>'+F.fol.map(x=>'<p>'+esc(x)+'</p>').join('')+'</section>':'')+'<p class="ld-foot">An invented paper, written from what happened in your game.</p></div>';}

// ---- save the front page as an image (a keepsake to share) ----
function ldImage(M,X,role){const c=document.createElement('canvas');c.width=1200;c.height=1500;const x=c.getContext('2d'),F=LEDGER.final&&X.ldFinal?X.ldFinal:null,iss=F?null:(X.issues||[])[LEDGER.i];
  const paper='#f6f1e4',ink='#2b241a',mut='#6b6252',red='#a63d2f';x.fillStyle=paper;x.fillRect(0,0,1200,1500);x.fillStyle=ink;x.textAlign='center';
  const wrap=(t,X0,Y,W,lh,font,col,max)=>{x.font=font;x.fillStyle=col||ink;x.textAlign='left';const w=String(t).split(' ');let line='',y=Y,n=0;for(const s of w){const tt=line?line+' '+s:s;if(x.measureText(tt).width>W){x.fillText(line,X0,y);y+=lh;line=s;if(++n>=(max||99))return y;}else line=tt;}if(line){x.fillText(line,X0,y);y+=lh;}return y;};
  x.font='72px Georgia, serif';x.fillText(F?F.name:iss.name,600,110);x.fillRect(80,140,1040,3);x.fillRect(80,148,1040,1);
  x.font='22px "IBM Plex Mono", monospace';x.fillStyle=mut;x.fillText((F?'Commemorative issue · ':'No. '+iss.no+' · ')+ldDateLong(role,X,F?F.t:iss.t),600,185);
  let y=260;if(F){y=wrap(F.head,80,y,1040,64,'bold 54px Georgia, serif',ink,4)+20;for(const h of F.heads)y=wrap(ldDate(role,X,h.t)+'. '+h.head,80,y,1040,38,'28px Georgia, serif',ink,2)+8;y+=20;for(const f of F.fol.slice(0,5))y=wrap(f,80,y,1040,34,'24px Georgia, serif',mut,2)+6;}
  else{const L=iss.lead;y=wrap(L.head,80,y,1040,64,'bold 56px Georgia, serif',ink,4)+10;if(L.deck)y=wrap(L.deck,80,y,1040,40,'italic 30px Georgia, serif',mut,2)+10;for(const p of L.body.slice(0,3))y=wrap(p,80,y,1040,38,'28px Georgia, serif',ink,4)+14;
    if(iss.feature){y+=20;x.fillStyle=red;x.font='bold 22px "IBM Plex Mono", monospace';x.textAlign='left';x.fillText('THE THOUSAND HOUSEHOLDS',80,y);y+=40;y=wrap(iss.feature.head,80,y,1040,44,'bold 36px Georgia, serif',ink,2)+6;y=wrap(iss.feature.body[0],80,y,1040,36,'26px Georgia, serif',ink,4);}
    const N=iss.num;x.fillStyle=ink;x.fillRect(80,1300,1040,2);x.font='26px Georgia, serif';x.textAlign='left';x.fillText('Out of work '+ldPct(N.u)+'   ·   Typical rent '+ldMoney(N.rent)+'   ·   Approval '+Math.round(N.ap*100)+'%',80,1350);}
  x.textAlign='center';x.font='20px "IBM Plex Sans", sans-serif';x.fillStyle=mut;x.fillText('An invented paper from A Thousand Households: written from what happened in the game.',600,1450);return c;}

// ---- the commemorative issue appears when a term ends ----
function ldFinalize(){for(const role in LD_ROLE){const X=LD_ROLE[role]();if(!X||!X.issues||!X.issues.length||X.ldFinal)continue;if((X.pending&&X.pending.kind==='term')||X.over||X.report){X.ldFinal=typeof ledgerFinal==='function'?ledgerFinal(A.M,X,role):null;}}}

document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-ledger-open],[data-ledger-final],[data-ledger-close],[data-ledger-step],[data-ledger-print],[data-ledger-save]');if(!t)return;
  if(t.dataset.ledgerOpen){LEDGER={role:t.dataset.ledgerOpen,i:+t.dataset.i||0};return ledgerSheet();}
  if(t.dataset.ledgerFinal){LEDGER={role:t.dataset.ledgerFinal,i:0,final:true};return ledgerSheet();}
  if(t.dataset.ledgerClose!==undefined){LEDGER=null;return ledgerSheet();}
  if(t.dataset.ledgerStep&&LEDGER){LEDGER.i+=+t.dataset.ledgerStep;const el=document.getElementById('ledger-sheet');ledgerSheet();if(el)el.scrollTop=0;return;}
  if(t.dataset.ledgerPrint!==undefined){document.body.classList.add('ledger-printing');setTimeout(()=>{window.print();setTimeout(()=>document.body.classList.remove('ledger-printing'),500);},50);return;}
  if(t.dataset.ledgerSave!==undefined&&LEDGER){const X=LD_ROLE[LEDGER.role](),msg=s=>{const m=document.getElementById('ld-msg');if(m)m.textContent=s;};let c;try{c=ldImage(A.M,X,LEDGER.role);}catch(err){msg('Couldn’t draw the page here.');return;}
    c.toBlob(async bl=>{const name='the-ledger-'+(LEDGER.final?'commemorative':'no-'+((X.issues||[])[LEDGER.i]||{}).no)+'.png';const dl=window.claude&&typeof window.claude.use==='function'?await window.claude.use('downloads'):null;
      if(dl){try{await dl.save({filename:name,data:bl});msg('Saved the page as an image.');}catch(err){msg(err&&err.code==='declined'?'Not saved.':'Couldn’t save it here; try Print instead.');}return;}
      const a=document.createElement('a');a.href=URL.createObjectURL(bl);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);msg('Saved the page as an image.');},'image/png');}});
document.addEventListener('change',e=>{const t=e.target.closest&&e.target.closest('[data-ledger-pick]');if(!t||!LEDGER)return;LEDGER.i=+t.value;ledgerSheet();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&LEDGER){LEDGER=null;ledgerSheet();}});
