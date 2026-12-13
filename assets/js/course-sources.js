(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const all = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));
  const search = $('#resource-search'), kind = $('#resource-kind'), stage = $('#source-stage');
  const subject = $('#source-subject'), expand = $('#source-expand');
  const categories = all('[data-source-group]');
  const groups = all('[data-library-group]');
  const stages = all('[data-library-stage]');
  const options = all('optgroup', subject).map(group => group.cloneNode(true));
  const normalize = value => value.normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const cards = all('[data-source-subject]').map(el => ({
    el, group: el.closest('[data-library-group]').dataset.libraryGroup,
    stage: el.closest('[data-library-stage]').dataset.libraryStage,
    keywords: normalize(el.dataset.keywords),
    extra: el.querySelector('details'),
    items: all('[data-source-key]', el).map(node => ({
      node, text: normalize(Array.from(node.children, el => el.textContent).join(' ')), url: node.querySelector('.reading-link').href
    }))
  }));
  let group = '';
  // Rebuild the options so mobile browsers also omit subjects outside the chosen scope.
  function subjects(wanted) {
    subject.replaceChildren(subject.options[0]);
    for (const original of options) {
      if (group && original.dataset.group !== group) continue;
      const section = original.cloneNode(true);
      for (const option of all('option', section)) {
        if (stage.value && option.dataset.stage !== stage.value) option.remove();
      }
      if (section.children.length) subject.append(section);
    }
    subject.value = wanted;
    if (!subject.value) subject.value = '';
  }

  function syncExpand() {
    const shown = cards.filter(c => !c.el.hidden && c.extra && !c.extra.hidden);
    expand.hidden = !shown.length;
    expand.textContent = shown.every(c => c.extra.open) ? 'Collapse sources' : 'Expand all sources';
    return shown;
  }
  function filter(save = true) {
    const terms = normalize(search.value).split(' ').filter(Boolean);
    const urls = new Set();
    let total = 0;
    for (const button of categories) button.setAttribute('aria-pressed', String(button.dataset.sourceGroup === group));
    for (const c of cards) {
      const inScope = (!group || c.group === group) && (!stage.value || c.stage === stage.value) &&
        (!subject.value || c.el.dataset.sourceSubject === subject.value);
      const remaining = terms.filter(term => !c.keywords.includes(term));
      let more = 0;
      c.items.forEach(({node, url, text}, i) => {
        node.hidden = !inScope || (kind.value && kind.value !== node.dataset.sourceKind) ||
          !remaining.every(term => text.includes(term));
        if (!node.hidden) {
          urls.add(url);
          if (i) more++;
        }
      });
      const first = !c.items[0].node.hidden;
      c.el.hidden = !first && !more;
      if (!c.el.hidden) total++;
      if (c.extra) {
        c.extra.hidden = !more;
        c.extra.querySelector('summary span').textContent =
          more + (first ? ' more' : ' matching') + (more === 1 ? ' source' : ' sources');
        c.extra.open = Boolean(more && (terms.length || !first || subject.value));
      }
    }
    for (const section of stages) section.hidden = !section.querySelector('.source-card:not([hidden])');
    for (const section of groups) section.hidden = !section.querySelector('[data-library-stage]:not([hidden])');
    $('#resource-count').textContent = urls.size + (urls.size === 1 ? ' source' : ' sources') +
      ' across ' + total + (total === 1 ? ' subject' : ' subjects');
    $('#resource-empty').hidden = total !== 0;
    syncExpand();
    if (save) {
      const url = new URL(location.href);
      url.search = url.hash = '';
      for (const [key, value] of Object.entries({group, stage:stage.value, subject:subject.value, kind:kind.value, search:search.value.trim()})) {
        if (value) url.searchParams.set(key, value);
      }
      history.replaceState(null, '', url);
    }
  }

  function restore(q) {
    group = groups.some(el => el.dataset.libraryGroup === q.get('group')) ? q.get('group') : '';
    search.value = q.get('search') || '';
    for (const [key, control] of [['stage',stage], ['kind',kind]]) {
      control.value = q.get(key) || '';
      if (!control.value) control.value = '';
    }
    subjects(q.get('subject') || '');
  }
  function fromURL() {
    restore(new URLSearchParams(location.search));
    const anchor = document.getElementById(location.hash.slice(1));
    const target = anchor?.closest('[data-source-subject], [data-library-group]');
    filter(false);
    if (target) {
      // Keep compatible filters. An old reference bookmark still takes priority if it was hidden.
      if (anchor.closest('[hidden]')) {
        restore(new URLSearchParams());
        filter(false);
        history.replaceState(null, '', location.pathname + location.hash);
      }
      const details = anchor.closest('details');
      if (details) details.open = true;
      anchor.scrollIntoView({block:'start'});
    }
  }
  for (const button of categories) button.addEventListener('click', () => {
    group = button.dataset.sourceGroup;
    subjects('');
    filter();
  });
  stage.addEventListener('change', () => { subjects(subject.value); filter(); });
  for (const control of [subject, kind]) control.addEventListener('change', () => filter());
  search.addEventListener('input', () => filter());
  $('#resource-reset').addEventListener('click', () => { restore(new URLSearchParams()); filter(); search.focus(); });
  expand.addEventListener('click', () => {
    const visible = syncExpand();
    const open = visible.some(c => !c.extra.open);
    for (const c of visible) c.extra.open = open;
    syncExpand();
  });
  for (const c of cards) c.extra?.addEventListener('toggle', syncExpand);
  window.addEventListener('popstate', fromURL);
  window.addEventListener('hashchange', fromURL);
  $('#source-filters').hidden = false;
  all('.source-back').forEach(el => el.hidden = false);
  fromURL();
})();
