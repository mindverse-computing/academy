(() => {
  'use strict';
  const bootstrap = document.getElementById('site-tag-bootstrap');
  const production =
    ['mindversecomputing.com', 'www.mindversecomputing.com'].includes(location.hostname) &&
    (location.pathname === '/academy' || location.pathname.startsWith('/academy/'));
  const courseIds = new Set([
    'dsa-101',
    'sci-python-101',
    'physics-ai-102',
    'phy-fluid-201',
    'phy-plasma-201',
    'phy-electro-201',
    'phy-thermo-201',
    'qai-chemistry-301',
    'qai-matter-301',
    'qai-cell-201',
    'qai-bci-201',
    'qf-finance-301',
    'qf-pricing-301',
    'qf-portfolio-301',
  ]);
  function track(event, details = {}) {
    if (!production || !bootstrap || typeof window.gtag !== 'function') return;
    const parameters = { send_to: bootstrap.dataset.googleTag, site_area: 'academy' };
    if (event === 'generate_lead') {
      if (!['academy_inquiry', 'newsletter'].includes(details.lead_type)) return;
      parameters.lead_type = details.lead_type;
    } else if (event === 'select_content') {
      if (!courseIds.has(details.item_id)) return;
      parameters.item_id = details.item_id;
      parameters.content_type = 'course_syllabus';
    } else if (event === 'sample_lesson') {
      parameters.item_id = 'thermal-reference';
    } else if (event === 'file_download') {
      if (!['thermal-reference-lab.py', 'thermal-reference-lab.ipynb'].includes(details.file_name))
        return;
      parameters.file_name = details.file_name;
    } else if (event === 'social_click') {
      if (!['x', 'linkedin', 'youtube', 'facebook'].includes(details.network)) return;
      parameters.network = details.network;
    } else return;
    try {
      window.gtag('event', event, parameters);
    } catch {}
  }
  window.MindverseAnalytics = Object.freeze({ track });
  document
    .querySelectorAll('[data-course-link]')
    .forEach((link) =>
      link.addEventListener('click', () =>
        track('select_content', { item_id: link.dataset.courseLink })
      )
    );
  document
    .querySelectorAll('[data-sample-link]')
    .forEach((link) => link.addEventListener('click', () => track('sample_lesson')));
  document
    .querySelectorAll('[data-download]')
    .forEach((link) =>
      link.addEventListener('click', () =>
        track('file_download', { file_name: link.dataset.download })
      )
    );
  document
    .querySelectorAll('[data-social]')
    .forEach((link) =>
      link.addEventListener('click', () => track('social_click', { network: link.dataset.social }))
    );
})();
