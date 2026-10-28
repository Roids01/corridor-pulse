// ===== Limited actions (optional, like Suzerain): each office gets a yearly budget of actions; most decisions cost one,
// big spending costs two, saying no or waiting is free, and choices that bring in money or a deal give one back =====
const AP_KEY='ath-actions';
let AP_ON=(()=>{try{return localStorage.getItem(AP_KEY)==='1';}catch(e){return false;}})();
const AP_SEL='[data-hall-scene],[data-hall-ev],[data-gov-scene],[data-gov-ev],[data-rep-scene],[data-sc-scene]';
const AP_FREE=/\b(no|not|decline|refuse|wait|later|nothing|leave it|stay out|say no|pass on|ignore|don’t|do not|let (it|them)|keep quiet|stay quiet|hold off|skip|sit (it )?out|no comment|point people to)\b/i,AP_FREEN=/\b(free|no cost|nothing changes|costs nothing)\b/i;
const AP_GAIN=/(for your campaign|money comes back|more revenue|new revenue|raises \$|saves|savings|cheaper|reserves up|one-time boost|brings in|grant money|federal money|state money|pays for itself)/i;
const AP_BIG=/(reserves down|costs reserves|expensive|the treasury pays|costs money|spends money|million|costs a salary|big,|from reserves|out of reserves)/i;
function apCost(btn){const l=(btn.querySelector('b')||btn).textContent,n=(btn.querySelector('span:not(.ap-c)')||{textContent:''}).textContent;
  if(AP_GAIN.test(n))return -1;if(AP_FREEN.test(n)||AP_FREE.test(l))return 0;if(AP_BIG.test(l+' '+n))return 2;return 1;}
function apOffice(btn){const M=A.M,d=btn.dataset;return d.hallScene!==undefined||d.hallEv!==undefined?M.hall:d.govScene!==undefined||d.govEv!==undefined?M.gov2:d.repScene!==undefined?M.rep:d.scScene!==undefined?M.school:null;}
// a fiscal year starts in July: that's when the actions refill (up to two unused ones carry over)
function apState(X){if(!X)return null;const M=A.M,fy=Math.floor((M.t-1-6)/12);if(!X.ap){const d=X.diff||'normal',mx=d==='easy'?6:d==='hard'?4:5;X.ap={max:mx,left:mx,fy};}
  if(X.ap.fy!==fy){X.ap.left=Math.min(X.ap.max+2,X.ap.max+Math.min(2,Math.max(0,X.ap.left)));X.ap.fy=fy;}return X.ap;}
const apWord=c=>c<0?'+1 action':c===0?'Free':c+' action'+(c>1?'s':'');
function apDecorate(){if(!AP_ON||!A||!A.M)return;for(const box of document.querySelectorAll('.hall-choices')){const btns=[...box.querySelectorAll(AP_SEL)];if(!btns.length)continue;const X=apOffice(btns[0]),S=apState(X);if(!S)continue;
    const costs=btns.map(apCost),any=costs.some(c=>c<=S.left);
    btns.forEach((b,i)=>{const c=costs[i];let tag=b.querySelector('.ap-c');if(!tag){tag=document.createElement('span');tag.className='ap-c';b.prepend(tag);}const w=apWord(c),cl='ap-c'+(c<0?' gain':c===0?' free':'');if(tag.textContent!==w)tag.textContent=w;if(tag.className!==cl)tag.className=cl;
      const no=any&&c>S.left;b.classList.toggle('ap-no',no);b.setAttribute('aria-disabled',String(no));const tt=no?'Not enough actions left this year':'';if(b.title!==tt)b.title=tt;});
    const card=box.parentElement;let hd=card.querySelector('.ap-head');if(!hd){hd=document.createElement('div');hd.className='ap-head';box.insertAdjacentElement('beforebegin',hd);}
    const dots=Array.from({length:Math.max(S.max,S.left)},(_,i)=>'<i class="'+(i<S.left?'on':'')+'"></i>').join('');
    const mo=(A.M.t-1)%12,toJul=(6-mo+12)%12||12;
    const html='<span class="ap-dots" aria-hidden="true">'+dots+'</span><b>'+S.left+' of '+S.max+' actions</b> left this year · refills in July'+(toJul<12?' ('+toJul+' month'+(toJul===1?'':'s')+')':'')+(!any?'. <span class="neg">You’re out of actions: whatever you choose costs 5 political capital for each action you don’t have.</span>':'')+' <button type="button" class="linkish" data-ap-off>Turn off</button>';
    if(hd.dataset.h!==html){hd.dataset.h=html;hd.innerHTML=html;}}}
// spend on click (in the capture phase, before the office's own handler runs)
document.addEventListener('click',e=>{if(!AP_ON)return;const b=e.target.closest&&e.target.closest(AP_SEL);if(!b)return;const X=apOffice(b),S=apState(X);if(!S)return;const c=apCost(b);
  const box=b.closest('.hall-choices'),any=box?[...box.querySelectorAll(AP_SEL)].some(x=>apCost(x)<=S.left):true;
  if(c>S.left&&any){e.stopPropagation();e.preventDefault();b.classList.add('ap-shake');setTimeout(()=>b.classList.remove('ap-shake'),400);return;}
  if(c<0)S.left=Math.min(S.max+2,S.left+1);else if(c<=S.left)S.left-=c;else{const miss=c-S.left;S.left=0;if(X.pc!==undefined)X.pc=Math.max(0,X.pc-5*miss);else X.buzz=(X.buzz||0)-0.02*miss;}},true);
// redecorate whenever an office card redraws
if(typeof MutationObserver!=='undefined'){let q=false;new MutationObserver(()=>{if(!AP_ON||q)return;q=true;requestAnimationFrame(()=>{q=false;apDecorate();});}).observe(document.body,{childList:true,subtree:true});}
function apSet(on){AP_ON=!!on;try{localStorage.setItem(AP_KEY,on?'1':'0');}catch(e){}if(!on)for(const el of document.querySelectorAll('.ap-c,.ap-head'))el.remove();for(const b of document.querySelectorAll('.ap-no'))b.classList.remove('ap-no');apDecorate();if(typeof renderLobby==='function')try{renderLobby();}catch(e){}}
document.addEventListener('change',e=>{if(e.target&&e.target.id==='ap-toggle')apSet(e.target.checked);});
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('[data-ap-off]'))apSet(false);});
function apToggleHTML(){return'<label class="chk ap-toggle"><input type="checkbox" id="ap-toggle"'+(AP_ON?' checked':'')+'> <span><b>Limited actions</b>, like Suzerain: each office gets a small budget of actions a year (6 on easy, 5 on normal, 4 on hard). Most decisions cost one, big spending costs two, saying no is free, and choices that bring in money give one back.</span></label>';}
