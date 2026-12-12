/* Native SVG links retain browser navigation; JavaScript supplies the glow and explorer. */
(() => {
  document.querySelectorAll('[data-mindverse-map]').forEach(root => {
    const branches = [...root.querySelectorAll('[data-mv-group]')];
    const categoryLinks = [...root.querySelectorAll('[data-mv-label]')];
    function paint(id, sid=null) {
      branches.forEach(b=>b.classList.toggle('mv-active',b.dataset.mvGroup===id));
      categoryLinks.forEach(a=>a.classList.toggle('mv-active',a.dataset.mvLabel===id));
      root.querySelectorAll('[data-mv-subject]').forEach(a=>a.classList.toggle('mv-leaf-active',a.dataset.mvSubject===sid));
    }
    function target(element) {
      if(!element?.closest || !root.contains(element))return null;
      const category=element.closest('[data-mv-label]');
      if(category)return {id:category.dataset.mvLabel,sid:null};
      const branch=element.closest('[data-mv-group]');
      return branch ? {id:branch.dataset.mvGroup,sid:element.closest('[data-mv-subject]')?.dataset.mvSubject||null} : null;
    }
    if(root.hasAttribute('data-mv-compact')){
      function illuminate(element){const choice=target(element);paint(choice?.id,choice?.sid);}
      branches.forEach(branch=>{
        branch.addEventListener('pointerover',e=>illuminate(e.target));
        branch.addEventListener('pointerleave',()=>illuminate(document.activeElement));
      });
      categoryLinks.forEach(a=>{
        a.addEventListener('pointerenter',()=>illuminate(a));
        a.addEventListener('pointerleave',()=>illuminate(document.activeElement));
      });
      root.addEventListener('focusin',e=>illuminate(e.target));
      root.addEventListener('focusout',e=>illuminate(e.relatedTarget));
      root.addEventListener('keydown',e=>{if(e.key==='Escape'){document.activeElement?.blur();paint(null);}});
      return;
    }
    const groups = JSON.parse(root.querySelector('.mv-map-data').textContent);
    const buttons = [...root.querySelectorAll('[data-mv-select]')];
    const list = root.querySelector('.mv-subject-list');
    const heading = root.querySelector('.mv-inspector-title');
    const description = root.querySelector('.mv-inspector-description');
    const categoryLink = root.querySelector('.mv-category-link');
    const initial = {heading:heading.textContent, description:description.textContent};
    let pinned = null, current = '', subject = null, zoom = 100;
    const svg=root.querySelector('.mv-orbit');
    function setZoom(value){zoom=Math.max(100,Math.min(300,value));svg.style.width=zoom+'%';root.querySelector('.mv-zoom-level').textContent=zoom+'%';root.querySelector('.mv-zoom-out').disabled=zoom===100;root.querySelector('.mv-zoom-in').disabled=zoom===300;}
    root.querySelector('.mv-zoom-in').addEventListener('click',()=>setZoom(zoom+50));
    root.querySelector('.mv-zoom-out').addEventListener('click',()=>setZoom(zoom-50));
    setZoom(100);
    const node = (tag,text,cls) => {const el=document.createElement(tag);if(text)el.textContent=text;if(cls)el.className=cls;return el;};
    function show(id, sid=null) {
      const key=(id||'')+':'+(sid||''); if(key===current)return; current=key;
      const group=groups.find(g=>g.id===id);
      root.classList.toggle('mv-has-active',Boolean(group));
      paint(id,sid);
      buttons.forEach(b=>{b.classList.toggle('mv-active',b.dataset.mvSelect===id);b.setAttribute('aria-pressed',String(b.dataset.mvSelect===pinned));});
      list.replaceChildren();categoryLink.hidden=!group;
      if(!group){heading.textContent=initial.heading;heading.style.color='';description.textContent=initial.description;return;}
      heading.textContent=group.title;heading.style.color=group.color;
      description.textContent=sid ? group.subjects.find(s=>s.id===sid).summary : `${group.subjects.length} subjects connected by a common way of thinking. Follow a subject link to explore its course plans.`;
      categoryLink.href=group.url;categoryLink.textContent='Explore '+group.title;
      for(const s of group.subjects){
        const li=node('li',null,s.id===sid?'mv-selected-subject':'');
        const a=node('a',s.title);a.href=s.url;li.append(a);
        li.append(node('span',s.planned?'In progress':s.stage==='foundation'?'Introductory · In progress':'Course levels · In progress','mv-status'));
        if((s.id===sid || root.classList.contains('mv-expanded')) && !s.planned){const links=node('div',null,'mv-course-links');for(const c of s.courses){const a=node('a',c.level);a.href=c.url;a.title=c.title;links.append(a);}li.append(links);}
        list.append(li);
      }
    }
    function restore(){const focus=target(document.activeElement);show(focus?.id||pinned,focus?.sid||subject);}
    function pin(id){pinned=pinned===id?null:id;subject=null;current='';show(pinned);root.querySelector('.mv-announcement').textContent=pinned?groups.find(g=>g.id===pinned).title+' selected. Subject links are below the diagram.':'Mindverse view reset.';}
    branches.forEach(branch=>{
      branch.addEventListener('pointerover',e=>{const choice=target(e.target);show(choice?.id,choice?.sid);});
      branch.addEventListener('pointerleave',restore);
      // Named links navigate natively; empty bundle space can still select a category.
      branch.addEventListener('click',e=>{if(!e.target.closest('a[href]'))pin(branch.dataset.mvGroup);});
    });
    categoryLinks.forEach(a=>{a.addEventListener('pointerenter',()=>show(a.dataset.mvLabel));a.addEventListener('pointerleave',restore);});
    root.addEventListener('focusin',e=>{const choice=target(e.target);if(choice)show(choice.id,choice.sid);});
    root.addEventListener('focusout',e=>{const choice=target(e.relatedTarget);show(choice?.id||pinned,choice?.sid||subject);});
    buttons.forEach(button=>{const id=button.dataset.mvSelect;button.addEventListener('click',()=>pin(id));button.addEventListener('pointerenter',()=>show(id));button.addEventListener('pointerleave',restore);button.addEventListener('focus',()=>show(id));button.addEventListener('blur',restore);});
    function reset(){setZoom(100);pinned=null;subject=null;current='';show(null);}
    root.querySelector('.mv-reset').addEventListener('click',reset);
    root.addEventListener('keydown',e=>{if(e.key==='Escape')reset();});
  });
})();
