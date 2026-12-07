(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const normalize = value => String(value || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  const wordsMatch = (text, query) => normalize(query).split(/\s+/).filter(Boolean).every(t => normalize(text).includes(t));
  function saveQuery(values) {
    const url = new URL(location.href);url.search='';
    for (const [k,v] of Object.entries(values)) if(v)url.searchParams.set(k,v);
    history.replaceState(null,'',url);
  }
  const catalog=$('#integrated-catalog');
  if(catalog){
    const controls=Object.fromEntries(['search','group','stage','subject','level'].map(k=>[k,$('#integrated-'+k)]));
    const cards=[...catalog.querySelectorAll('[data-integrated-course]')];
    function fromURL(){const q=new URLSearchParams(location.search);const old=q.get('group');if(['physics','quantum','bci','omics','quantum-finance'].includes(old)){q.set('group',old==='physics'?'physics-ai':old==='quantum-finance'?'finance':['bci','omics'].includes(old)?'bio-neuro-ai':'quantum-ai');if(['bci','omics'].includes(old)&&!q.has('subject'))q.set('subject',old);}for(const[k,e]of Object.entries(controls)){const v=q.get(k)||'';e.value=k==='search'||[...e.options].some(o=>o.value===v)?v:'';}}
    function filter(persist=false){
      const v=Object.fromEntries(Object.entries(controls).map(([k,e])=>[k,e.value]));let count=0;
      cards.forEach(e=>{e.hidden=!(wordsMatch(e.dataset.search,v.search)&&(!v.group||e.dataset.group===v.group)&&(!v.subject||e.dataset.subject===v.subject)&&(!v.level||e.dataset.level===v.level)&&(!v.stage||e.dataset.stage===v.stage));if(!e.hidden)count++;});
      const planned=[...catalog.querySelectorAll('.planned-foundation,.planned-system')];
      planned.forEach(e=>{const group=e.closest('[data-integrated-group]');const category=group.querySelector('h2').textContent;const groupId=e.dataset.group||(category==='Bio & Neuro AI'?'bio-neuro-ai':category==='Physics AI'?'physics-ai':category==='Math AI'?'math-ai':category==='Quantum AI'?'quantum-ai':'finance');e.hidden=!(wordsMatch(e.textContent,v.search)&&(!v.group||v.group===groupId)&&(!v.subject||e.dataset.subject===v.subject)&&!v.level&&(!v.stage||v.stage===(e.dataset.stage||'foundation')));});
      catalog.querySelectorAll('[data-integrated-group],[data-stage-group]').forEach(g=>g.hidden=![...g.querySelectorAll('[data-integrated-course],.planned-foundation,.planned-system')].some(c=>!c.hidden));
      $('#integrated-count').textContent=count+' '+(count===1?'course':'courses')+(count===cards.length?'':' match your filters');$('#integrated-empty').hidden=count!==0||planned.some(e=>!e.hidden);
      if(persist)saveQuery(v);
    }
    Object.entries(controls).forEach(([k,e])=>e.addEventListener(k==='search'?'input':'change',()=>{
      if(k==='group'&&controls.subject.value&&![...cards,...catalog.querySelectorAll('.planned-foundation,.planned-system')].some(c=>c.dataset.subject===controls.subject.value&&(!e.value||c.dataset.group===e.value)))controls.subject.value='';
      if(k==='subject'&&e.value){const match=[...cards,...catalog.querySelectorAll('.planned-foundation,.planned-system')].find(c=>c.dataset.subject===e.value);if(match){controls.group.value=match.dataset.group;if(controls.stage.value&&controls.stage.value!==match.dataset.stage)controls.stage.value='';}}
      filter(true);
    }));
    $('#integrated-reset').addEventListener('click',()=>{Object.values(controls).forEach(e=>e.value='');filter(true);});
    window.addEventListener('popstate',()=>{fromURL();filter();});fromURL();filter();
  }
  const subject=$('#path-subject');
  if(subject){
    const choices=$('#path-course');
    function route(){const option=subject.selectedOptions[0],planned=!choices.value;$('#path-open').href=planned?'paths.html#'+subject.value:choices.value;$('#path-open').textContent=planned?'View planned scope':'Open the course';$('#path-advice').textContent=planned?'Planned subject: courses and lessons are not available yet.':option.dataset.stage==='foundation'?'This Foundation topic has introductory courses only.':'This System subject has Introductory, Intermediate and Advanced courses. Check the chosen level’s prerequisites.';}
    function update(){const option=subject.selectedOptions[0],items=JSON.parse(option.dataset.courses||'[]');choices.replaceChildren();if(!items.length){const e=document.createElement('option');e.value='';e.textContent='Planned — no courses yet';choices.append(e);}items.forEach(x=>{const e=document.createElement('option');e.value=x.url;e.textContent=x.level+' · '+x.title;choices.append(e);});choices.disabled=!items.length;route();}
    subject.addEventListener('change',update);choices.addEventListener('change',route);update();
  }
  const resources=[...document.querySelectorAll('[data-resource-kind]')];
  if(resources.length){
    function fromURL(){const q=new URLSearchParams(location.search);$('#resource-search').value=q.get('search')||'';$('#resource-kind').value=['workspace','primary'].includes(q.get('kind'))?q.get('kind'):'';}
    function filter(persist=false){let count=0;const search=$('#resource-search').value,kind=$('#resource-kind').value;resources.forEach(e=>{e.hidden=!(wordsMatch(e.dataset.resourceSearch,search)&&(!kind||e.dataset.resourceKind===kind));if(!e.hidden)count++;});$('#resource-count').textContent=count+' '+(count===1?'source':'sources');$('#resource-empty').hidden=count!==0;if(persist)saveQuery({search,kind});}
    $('#resource-search').addEventListener('input',()=>filter(true));$('#resource-kind').addEventListener('change',()=>filter(true));$('#resource-reset').addEventListener('click',()=>{$('#resource-search').value='';$('#resource-kind').value='';filter(true);});
    function reveal(){if(location.hash){const target=document.getElementById(decodeURIComponent(location.hash.slice(1)));if(target&&target.matches('[data-resource-kind]')){$('#resource-search').value='';$('#resource-kind').value='';filter();target.scrollIntoView({block:'start'});}}}
    window.addEventListener('popstate',()=>{fromURL();filter();reveal();});window.addEventListener('hashchange',reveal);fromURL();filter();reveal();
  }
  const expandButton=$('#expand-modules');
  if(expandButton){
    expandButton.addEventListener('click',()=>{const expanded=expandButton.getAttribute('aria-expanded')!=='true';document.querySelectorAll('[data-draft-module]').forEach(m=>m.open=expanded);expandButton.setAttribute('aria-expanded',String(expanded));expandButton.textContent=expanded?'Collapse all modules':'Expand all modules';});
    function revealLesson(){let id;try{id=decodeURIComponent(location.hash.slice(1))}catch{return}const target=document.getElementById(id);const module=target?.closest('[data-draft-module]');if(module)module.open=true;}
    window.addEventListener('hashchange',revealLesson);revealLesson();
  }
})();
// Preserve recognized older bookmarks without keeping the old subject taxonomy.
(() => {function forward(){let id;try{id=decodeURIComponent(location.hash.slice(1));}catch{return;}const e=document.getElementById(id);if(e?.dataset.legacyAnchor){const target=document.getElementById(e.dataset.legacyAnchor);if(target){history.replaceState(null,'','#'+target.id);target.scrollIntoView({block:'start'});}}}window.addEventListener('hashchange',forward);forward();})();

// Category menus share one open disclosure and retain native keyboard semantics.
(() => {
 const menus=[...document.querySelectorAll('.academy-category-dropdown')];
 const close=(except)=>menus.forEach(menu=>{if(menu!==except)menu.open=false});
 menus.forEach(menu=>menu.addEventListener('toggle',()=>{if(menu.open)close(menu)}));
 document.addEventListener('click',event=>{if(!event.target.closest('.academy-category-dropdown')||event.target.closest('.academy-category-dropdown a'))close();if(!event.target.closest('.site-header')){document.querySelector('.main-nav')?.classList.remove('open');const button=document.querySelector('.menu-toggle');if(button){button.setAttribute('aria-expanded','false');button.textContent='Menu'}}});
 document.addEventListener('focusin',event=>{if(!event.target.closest('.academy-category-dropdown'))close()});
 document.addEventListener('keydown',event=>{if(event.key!=='Escape')return;const menu=menus.find(menu=>menu.open);if(menu){menu.open=false;if(document.querySelector('.main-nav.open')||window.matchMedia('(min-width:1201px)').matches)menu.querySelector('summary').focus()}});
 function current(){const id=location.hash.slice(1);document.querySelectorAll('[data-nav-subject]').forEach(link=>{const active=new URL(link.href).pathname===location.pathname&&link.hash==='#'+id;if(active)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current')})}
 window.addEventListener('hashchange',current);current();
})();

// Compatibility for old course-subject bookmarks on the Learning Paths page.
(() => {
 function forward(){let id;try{id=decodeURIComponent(location.hash.slice(1))}catch{return}const target=document.getElementById(id);if(target?.dataset.categoryDestination)location.replace(new URL(target.dataset.categoryDestination,location.href).href)}
 window.addEventListener('hashchange',forward);forward();
})();
