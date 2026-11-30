(function(){
/* interactive-html-doc doc.js. VERSION must match the package version (checked at release). */
const VERSION='1.5.0';
if(window.docjs)return;               // already running: a late CDN copy after the built-in copy took over
const SRC=(document.currentScript&&document.currentScript.src)||'';  // empty when the built-in copy runs
window.docjs={version:VERSION,badge:()=>{}};
/* Sticky section bar + active highlight + collapsible sections/cards + bulk toggles. Markup contract:
   main > section[id] > h2                     -> a major section (auto-listed in the bar; data-nav="Short name" overrides the label)
   section[data-noun="tiers"]                  -> noun for that section's bulk toggle ("Collapse 5 tiers")
   [data-collapse="unique-key"] > h3|header    -> a collapsible card; the heading (or header) stays visible
   .keep on any direct child                   -> also stays visible when the card is folded */
const KEY='doc-ui-'+(document.title||'page').toLowerCase().replace(/[^a-z0-9]+/g,'-');
let ST={sec:{},item:{}};
try{const v=JSON.parse(localStorage.getItem(KEY)||'null');if(v&&typeof v==='object')ST={sec:v.sec||{},item:v.item||{}};}catch(e){}
const BULK=[];const refresh=()=>BULK.forEach(f=>f());
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(ST));}catch(e){}refresh();};
const isC=el=>el.classList.contains('collapsed');
const nav=document.getElementById('toc'),lbox=nav.querySelector('.links');
const secs=[...document.querySelectorAll('main > section[id]')].filter(s=>s.querySelector(':scope>h2'));
secs.forEach(s=>{const a=document.createElement('a');a.href='#'+s.id;a.textContent=s.dataset.nav||s.querySelector(':scope>h2').textContent.trim();lbox.appendChild(a);});
const links=[...lbox.querySelectorAll('a')];
function wrapHead(h){const b=document.createElement('button');b.type='button';b.className='stog';b.setAttribute('aria-expanded','true');
  while(h.firstChild)b.appendChild(h.firstChild);const c=document.createElement('span');c.className='chev';c.setAttribute('aria-hidden','true');b.prepend(c);h.appendChild(b);return b;}
function setSec(sec,open,rem){sec.classList.toggle('collapsed',!open);const b=sec.querySelector(':scope>h2>.stog');if(b)b.setAttribute('aria-expanded',String(open));if(rem){ST.sec[sec.id]=!open;save();}}
secs.forEach(sec=>{const b=wrapHead(sec.querySelector(':scope>h2'));b.addEventListener('click',()=>setSec(sec,isC(sec),true));if(ST.sec[sec.id])setSec(sec,false,false);});
const items=[];
document.querySelectorAll('main [data-collapse]').forEach((box,i)=>{
  const head=box.querySelector(':scope>h3,:scope>h4,:scope>header');if(!head)return;
  const key=box.dataset.collapse||('i'+i);
  const b=wrapHead(head.matches('header')?(head.querySelector('h3,h4')||head):head);head.classList.add('keep');
  if(head.matches('header'))head.addEventListener('click',()=>b.click());
  const set=(open,rem)=>{box.classList.toggle('collapsed',!open);b.setAttribute('aria-expanded',String(open));if(rem){ST.item[key]=!open;save();}};
  b.addEventListener('click',e=>{e.stopPropagation();set(isC(box),true);});
  set.box=box;set.sec=box.closest('section');items.push(set);if(ST.item[key])set(false,false);});
const ICON={more:'<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M4.5 6.5 8 3l3.5 3.5M4.5 9.5 8 13l3.5-3.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  less:'<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M4.5 2.5 8 6l3.5-3.5M4.5 13.5 8 10l3.5 3.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>'};
function bulk(btn,o){const upd=()=>{const c=o.anyClosed();btn.innerHTML=(c?ICON.more:ICON.less)+'<span>'+(c?'Expand ':'Collapse ')+o.what+'</span>';const t=c?o.openTip:o.closeTip;btn.title=t;btn.setAttribute('aria-label',t);};
  btn.addEventListener('click',e=>{e.stopPropagation();if(o.anyClosed())o.open();else o.close();onScroll();refresh();});BULK.push(upd);upd();}
bulk(document.getElementById('allTog'),{what:'all',openTip:'Expand every section and card',closeTip:'Collapse every section to its heading',
  anyClosed:()=>secs.some(isC)||items.some(f=>isC(f.box)),
  open:()=>{secs.forEach(s=>setSec(s,true,true));items.forEach(f=>f(true,true));},close:()=>secs.forEach(s=>setSec(s,false,true))});
secs.forEach(sec=>{const its=items.filter(f=>f.sec===sec);if(its.length<2)return;
  const n=its.length,noun=sec.dataset.noun||'cards',name=sec.querySelector(':scope>h2').textContent.trim();
  const b=document.createElement('button');b.type='button';b.className='bulk';sec.querySelector(':scope>h2').appendChild(b);
  bulk(b,{what:n+' '+noun,openTip:'Open all '+n+' '+noun+' in '+name,closeTip:'Fold all '+n+' '+noun+' in '+name+' down to their headings',
    anyClosed:()=>isC(sec)||its.some(f=>isC(f.box)),
    open:()=>{setSec(sec,true,true);its.forEach(f=>f(true,true));},close:()=>{setSec(sec,true,true);its.forEach(f=>f(false,true));}});});
links.forEach(a=>a.addEventListener('click',()=>{const t=document.getElementById(a.getAttribute('href').slice(1));if(t&&isC(t))setSec(t,true,true);}));
let active=null,tick=false;
function onScroll(){tick=false;const line=nav.offsetHeight+30;
  nav.classList.toggle('stuck',nav.getBoundingClientRect().top<=0.5&&window.scrollY>0);
  let cur=null;for(const s of secs)if(s.getBoundingClientRect().top<=line)cur=s;
  if(window.innerHeight+window.scrollY>=document.documentElement.scrollHeight-4)cur=secs[secs.length-1]||null;
  const id=cur?cur.id:null;if(id===active)return;active=id;
  links.forEach(a=>{const on=a.getAttribute('href')==='#'+id;a.setAttribute('aria-current',on?'true':'false');
    if(on&&lbox.scrollWidth>lbox.clientWidth){const l=a.offsetLeft-lbox.offsetLeft;if(l<lbox.scrollLeft||l+a.offsetWidth>lbox.scrollLeft+lbox.clientWidth)lbox.scrollTo({left:Math.max(0,l-24),behavior:'smooth'});}});}
const setH=()=>document.documentElement.style.setProperty('--navh',nav.offsetHeight+'px');
window.addEventListener('scroll',()=>{if(!tick){tick=true;requestAnimationFrame(onScroll);}},{passive:true});
window.addEventListener('resize',()=>{setH();onScroll();});setH();onScroll();
/* Hover values: any [data-tip] element shows its text in one floating card on pointer hover or focus.
   [data-tipnav] on a chart's svg makes it one tab stop; arrow keys step through its [data-tip] marks. */
const tip=document.createElement('div');tip.className='dtip';tip.setAttribute('role','tooltip');tip.setAttribute('aria-live','polite');tip.hidden=true;document.body.appendChild(tip);
let tipEl=null;
function showTip(el){tipEl=el;tip.textContent=el.dataset.tip;tip.hidden=false;placeTip();}
function placeTip(){const r=tipEl.getBoundingClientRect(),t=tip.getBoundingClientRect();
  if(r.bottom<0||r.top>innerHeight||r.right<0||r.left>innerWidth){hideTip();return;}
  let x=r.left+r.width/2-t.width/2,y=r.top-t.height-8;if(y<4)y=r.bottom+8;x=Math.max(4,Math.min(x,innerWidth-t.width-4));
  tip.style.left=x+'px';tip.style.top=y+'px';}
const hideTip=()=>{tip.hidden=true;tipEl=null;};
const tipOf=e=>e.target&&e.target.closest?e.target.closest('[data-tip]'):null;
/* A card opened from the keyboard stays until the pointer really moves: a scroll under a resting mouse fires pointer events
   at the same spot, and those must not hide it. */
let tipKey=false,lastXY='';
document.addEventListener('pointermove',e=>{lastXY=e.clientX+','+e.clientY;},{passive:true});
document.addEventListener('pointerover',e=>{const xy=e.clientX+','+e.clientY;if(tipKey&&xy===lastXY)return;lastXY=xy;tipKey=false;
  const el=tipOf(e);if(el)showTip(el);else hideTip();});
document.addEventListener('focusin',e=>{if(e.target.closest&&e.target.closest('[data-tipnav]'))return;const el=tipOf(e);if(el){tipKey=true;showTip(el);}else hideTip();});
document.addEventListener('scroll',()=>{if(tipEl)placeTip();},{passive:true,capture:true});
document.querySelectorAll('[data-tipnav]').forEach(box=>{box.setAttribute('tabindex','0');let i=0;const marks=()=>[...box.querySelectorAll('[data-tip]')];
  const go=k=>{const a=marks();if(!a.length)return;i=(k+a.length)%a.length;a.forEach((m,j)=>m.classList.toggle('tip-on',j===i));
    if(a[i].scrollIntoView)a[i].scrollIntoView({block:'nearest',inline:'nearest'});tipKey=true;showTip(a[i]);};
  box.addEventListener('focus',()=>go(i));box.addEventListener('blur',()=>{marks().forEach(m=>m.classList.remove('tip-on'));hideTip();});
  box.addEventListener('keydown',e=>{const d={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.key];if(d){e.preventDefault();go(i+d);}});});

/* Capped tables: table[data-rows="5"] shows that many body rows and adds a "View all N" button. */
document.querySelectorAll('main table[data-rows]').forEach(t=>{const n=+t.dataset.rows,rows=t.tBodies[0]?[...t.tBodies[0].rows]:[];if(!n||rows.length<=n)return;
  const b=document.createElement('button');b.type='button';b.className='viewall';let all=false;
  const set=()=>{rows.forEach((r,j)=>{r.hidden=!all&&j>=n;});b.textContent=all?'Show first '+n:'View all '+rows.length;b.setAttribute('aria-expanded',String(all));};
  b.addEventListener('click',()=>{all=!all;set();});set();
  const box=t.closest('.dtable'),head=box&&box.querySelector(':scope>header');(head||t.parentNode).appendChild(b);});

/* Diagram panels: figure.dpanel > [.dhead] + .dstage > svg + .dlegend. Adds an Expand button at the top right that opens the panel
   as a full-viewport overlay (page dimmed, scroll locked); Collapse, Esc or the dimmed page closes it and focus returns to the button.
   The panel element itself moves, so every listener on the drawing keeps working. Hover cards, drawers and notes that live outside
   the panel carry .dfloat: they sit above the overlay and stay in its focus loop. A page handler that uses Esc itself (closing
   a drawer) calls preventDefault, and the panel stays open. */
const RM=matchMedia('(prefers-reduced-motion: reduce)');
const FOC='a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"]),[contenteditable="true"]';
const PIC={exp:'<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M2.5 6V2.5H6M10 2.5h3.5V6M13.5 10v3.5H10M6 13.5H2.5V10" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  col:'<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M6 2.5V6H2.5M13.5 6H10V2.5M10 13.5V10h3.5M2.5 10H6v3.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>'};
let scrim=null,openP=null;
const box4=r=>({top:r.top+'px',left:r.left+'px',width:r.width+'px',height:r.height+'px'});
function glide(el,frames,done){if(RM.matches){done();return;}const a=el.animate(frames,{duration:300,easing:'cubic-bezier(.2,.8,.2,1)',fill:'forwards'});
  el._fin=()=>{el._fin=null;done();a.cancel();};a.onfinish=()=>{if(el._fin)el._fin();};}
function expandP(p){if(openP)collapseP(true);if(p._fin)p._fin();
  const from=p.getBoundingClientRect(),ph=document.createElement('div');ph.className='dph';ph.setAttribute('aria-hidden','true');ph.style.height=p.offsetHeight+'px';p.before(ph);p._ph=ph;
  if(!scrim){scrim=document.createElement('div');scrim.className='dscrim';scrim.hidden=true;scrim.addEventListener('click',()=>collapseP());document.body.appendChild(scrim);}
  const de=document.documentElement,sw=innerWidth-de.clientWidth;de.classList.add('dlock');if(sw>0)document.body.style.paddingRight=sw+'px';
  scrim.hidden=false;p.classList.add('is-expanded');p.setAttribute('role','dialog');p.setAttribute('aria-modal','true');p.setAttribute('aria-label',p._name);
  openP=p;p._lab(true);hideTip();
  if(!RM.matches)scrim.animate([{opacity:0},{opacity:1}],{duration:300});
  glide(p,[box4(from),box4(p.getBoundingClientRect())],()=>{});p._btn.focus();}
function collapseP(now){const p=openP;if(!p)return;openP=null;const ph=p._ph;p._lab(false);hideTip();
  const fin=()=>{p.classList.remove('is-expanded');['role','aria-modal','aria-label'].forEach(a=>p.removeAttribute(a));ph.remove();
    if(!openP){scrim.hidden=true;document.documentElement.classList.remove('dlock');document.body.style.paddingRight='';}};
  if(p._fin)p._fin();
  if(now||RM.matches)fin();
  else{scrim.animate([{opacity:1},{opacity:0}],{duration:300});glide(p,[box4(p.getBoundingClientRect()),box4(ph.getBoundingClientRect())],fin);}
  p._btn.focus({preventScroll:true});}
document.querySelectorAll('main .dpanel').forEach(p=>{
  let head=p.querySelector(':scope>.dhead');if(!head){head=document.createElement('div');head.className='dhead';p.prepend(head);}
  const svg=p.querySelector('.dstage svg'),vb=svg&&svg.viewBox&&svg.viewBox.baseVal;if(vb&&vb.width)p.style.setProperty('--vbw',vb.width+'px');
  const h=head.querySelector('h2,h3,h4');p._name=(h?h.textContent:'Diagram').trim();
  const b=document.createElement('button');b.type='button';b.className='dexp';head.appendChild(b);p._btn=b;
  p._lab=on=>{b.innerHTML=(on?PIC.col:PIC.exp)+'<span>'+(on?'Collapse':'Expand')+'</span>';b.setAttribute('aria-label',(on?'Collapse ':'Expand ')+p._name);};
  p._lab(false);b.addEventListener('click',()=>{if(openP===p)collapseP();else expandP(p);});});
window.addEventListener('keydown',e=>{if(!openP)return;
  if(e.key==='Escape'){if(!e.defaultPrevented){e.preventDefault();collapseP();}return;}
  if(e.key!=='Tab')return;
  const f=[openP,...document.querySelectorAll('.dfloat')].flatMap(r=>[...r.querySelectorAll(FOC)]).filter(el=>el.getClientRects().length&&!el.closest('[hidden]'));
  if(!f.length)return;e.preventDefault();const i=f.indexOf(document.activeElement);f[(i<0?0:i+(e.shiftKey?f.length-1:1))%f.length].focus();});

/* Footer badge: "interactive-html-doc <version> · pinned|living · online|offline copy". The loader in template.html sets
   data-doc-mode on <html>, and data-doc-css / data-doc-js = "copy" when it fell back to the built-in copy. Pages without the
   loader get the mode from this script's address (an exact version is pinned, @1 is living). */
function badge(){const h=document.documentElement.dataset;
  const mode=h.docMode||(/@\d+\.\d+\.\d+\//.test(SRC)?'pinned':'living');
  const off=!SRC||h.docCss==='copy'||h.docJs==='copy';
  let b=document.getElementById('doc-badge');
  if(!b){b=document.createElement('footer');b.id='doc-badge';b.className='docbadge';(document.querySelector('main')||document.body).appendChild(b);}
  b.textContent='interactive-html-doc '+VERSION+' · '+mode+' · '+(off?'offline copy':'online');
  b.title=(mode==='pinned'?'Pinned: loads exactly this release':'Living: follows the latest 1.x release')+(off?'; running from the copy built into this page':'; loaded from the CDN');}
window.docjs.badge=badge;badge();
})();
