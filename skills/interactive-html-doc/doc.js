(function(){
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
})();
