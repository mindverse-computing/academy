(() => {
  'use strict';
  const target = document.querySelector('meta[name="academy-redirect"]')?.content;
  const allowed = [
    'paths.html',
    'courses.html',
    'labs.html',
    'resources.html',
    'teams.html',
    'about.html',
    'programme.html',
  ];
  if (!allowed.includes(target)) return;
  let anchor = '',
    routes = {};
  try {
    anchor = decodeURIComponent(location.hash.slice(1));
    routes = JSON.parse(document.getElementById('academy-redirect-map')?.textContent || '{}');
  } catch {}
  const mapped = Object.prototype.hasOwnProperty.call(routes, anchor) ? routes[anchor] : null;
  const route =
    typeof mapped === 'string' && /^[a-z0-9][a-z0-9/-]*\.html(?:#[a-z0-9-]+)?$/.test(mapped)
      ? mapped
      : target;
  const script = document.currentScript;
  if (!script?.src) return;
  const base = new URL('../../', script.src);
  const destination = route.startsWith('pages/') || route.startsWith('courses/') ? route : 'pages/' + route;
  location.replace(new URL(destination, base).href);
})();
