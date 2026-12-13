(() => {
  'use strict';
  const menuButton = document.querySelector('.menu-toggle');
  const menu = document.querySelector('.main-nav');
  function closeMenu() {
    menu?.classList.remove('open');
    menuButton?.setAttribute('aria-expanded', 'false');
    if (menuButton) menuButton.textContent = 'Menu';
  }
  menuButton?.addEventListener('click', () => {
    const open = menuButton.getAttribute('aria-expanded') !== 'true';
    menuButton.setAttribute('aria-expanded', String(open));
    menuButton.textContent = open ? 'Close' : 'Menu';
    menu?.classList.toggle('open', open);
  });
  menu?.querySelectorAll('a').forEach((link) => link.addEventListener('click', closeMenu));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !document.querySelector('.academy-category-dropdown[open]') && menuButton?.getAttribute('aria-expanded') === 'true') {
      closeMenu();
      menuButton.focus();
    }
  });
  window.matchMedia('(min-width: 1051px)').addEventListener('change', (event) => {
    if (event.matches) closeMenu();
  });

  const normalize = (text) =>
    String(text || '')
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
  function matches(course, filters) {
    const terms = normalize(filters.search).split(/\s+/).filter(Boolean);
    return (
      (!filters.category || course.category === filters.category) &&
      (!filters.level || course.level === filters.level) &&
      (!filters.availability || (filters.availability === 'sample' && course.sample === 'true')) &&
      terms.every((term) => normalize(course.search).includes(term))
    );
  }
  window.AcademyCatalogue = Object.freeze({ matches });
  const catalogue = document.querySelector('[data-course-catalogue]');
  if (catalogue) {
    const controls = Object.fromEntries(
      ['search', 'category', 'level', 'availability'].map((key) => [
        key,
        document.getElementById('course-' + key),
      ])
    );
    const cards = Array.from(catalogue.querySelectorAll('[data-course-card]'));
    const groups = Array.from(catalogue.querySelectorAll('[data-course-group]'));
    const count = document.getElementById('course-count');
    const empty = document.getElementById('course-empty');
    const query = new URLSearchParams(location.search);
    for (const [key, input] of Object.entries(controls)) {
      const value =
        key === 'category' && query.get(key) === 'Shared foundations'
          ? 'Fundamentals'
          : query.get(key);
      if (
        value &&
        (key === 'search' || Array.from(input.options).some((option) => option.value === value))
      )
        input.value = value;
    }
    function filter() {
      const values = Object.fromEntries(
        Object.entries(controls).map(([key, input]) => [key, input.value])
      );
      let visible = 0;
      cards.forEach((card) => {
        const show = matches(card.dataset, values);
        card.hidden = !show;
        if (show) visible++;
      });
      groups.forEach((group) => {
        group.hidden = !Array.from(group.querySelectorAll('[data-course-card]')).some(
          (card) => !card.hidden
        );
      });
      count.textContent = `${visible} ${visible === 1 ? 'course outline' : 'course outlines'}${visible === cards.length ? '' : ' match your filters'}`;
      empty.hidden = visible !== 0;
    }
    Object.values(controls).forEach((input) =>
      input.addEventListener(input.tagName === 'INPUT' ? 'input' : 'change', filter)
    );
    document.querySelectorAll('[data-clear-filters]').forEach((button) =>
      button.addEventListener('click', () => {
        Object.values(controls).forEach((input) => {
          input.value = '';
        });
        filter();
        controls.search.focus();
      })
    );
    document.querySelector('[data-filter-panel]').hidden = false;
    filter();
  }

  const chooser = document.querySelector('[data-prerequisite-chooser]');
  if (chooser) {
    const choices = chooser.querySelectorAll('[data-background]');
    const answers = chooser.querySelectorAll('[data-route]');
    choices.forEach((button) =>
      button.addEventListener('click', () => {
        choices.forEach((other) => other.setAttribute('aria-pressed', String(other === button)));
        answers.forEach((answer) => {
          answer.hidden = answer.dataset.route !== button.dataset.background;
        });
      })
    );
  }
  document.querySelectorAll('[data-copy-code]').forEach((button) => {
    button.hidden = !navigator.clipboard?.writeText;
    button.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(
          document.getElementById(button.dataset.copyCode).textContent
        );
        button.textContent = 'Copied';
      } catch {
        button.textContent = 'Select and copy the code below';
      }
    });
  });

  const form = document.getElementById('academy-inquiry');
  if (form) {
    const ready = window.MindverseContactService?.configured === true;
    const fields = form.querySelector('fieldset');
    const submit = form.querySelector('button[type="submit"]');
    const status = document.getElementById('contact-status');
    const copy = document.getElementById('copy-inquiry');
    const named = (name) => form.elements.namedItem(name);
    const query = new URLSearchParams(location.search);
    for (const key of ['course', 'domain', 'intent']) {
      const input = named(key),
        value = query.get(key);
      if (value && Array.from(input.options).some((option) => option.value === value))
        input.value = value;
    }
    function alignDomain() {
      const option = named('course').selectedOptions[0];
      if (option?.dataset.domain) named('domain').value = option.dataset.domain;
    }
    alignDomain();
    named('course').addEventListener('change', alignDomain);
    named('domain').addEventListener('change', () => {
      const course = named('course').selectedOptions[0];
      if (course?.dataset.domain && course.dataset.domain !== named('domain').value) {
        named('course').value = '';
      }
    });
    fields.disabled = !ready;
    submit.disabled = !ready;
    if (!ready)
      status.textContent =
        'The inquiry service is unavailable. You can still browse course overviews and available outlines.';
    let pending = false,
      preserved = '';
    form.addEventListener('input', () => {
      if (!pending && ready) status.textContent = '';
    });
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (!ready || pending || !form.reportValidity()) return;
      const data = new FormData(form);
      const value = (key) => String(data.get(key) || '').trim();
      const selected = (key) =>
        named(key).selectedOptions[0]?.textContent.trim() || 'General inquiry';
      const topic = named('course').value ? selected('course') : selected('domain');
      const subject = `Mindverse Training — ${selected('intent')} — ${topic}`;
      const message = `Training inquiry\nTopic: ${selected('domain')}\nCourse: ${selected('course')}\nOrganization: ${value('organization') || 'Not provided'}\n\n${value('message')}`;
      const payload = { name: value('name'), email: value('email'), subject, message };
      preserved = `Name: ${payload.name}\nEmail: ${payload.email}\nSubject: ${subject}\n\n${message}`;
      pending = true;
      fields.disabled = true;
      submit.disabled = true;
      form.setAttribute('aria-busy', 'true');
      submit.textContent = 'Sending…';
      status.textContent = 'Sending your training inquiry…';
      copy.hidden = true;
      try {
        await window.MindverseContactService.send(payload);
        window.MindverseAnalytics?.track('generate_lead', { lead_type: 'academy_inquiry' });
        status.textContent =
          'Thank you. Your training inquiry has been sent to the Mindverse team.';
        form.reset();
        preserved = '';
      } catch {
        status.textContent =
          'We could not confirm delivery. Your message remains in the form. Try again later, or copy it for your records.';
        copy.hidden = false;
      } finally {
        pending = false;
        fields.disabled = false;
        submit.disabled = false;
        form.removeAttribute('aria-busy');
        submit.textContent = 'Send inquiry';
        status.focus();
      }
    });
    copy.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(preserved);
        copy.textContent = 'Copied';
      } catch {
        copy.textContent = 'Your message remains in the form';
      }
    });
  }

  const newsletter = document.getElementById('footer-subscribe-form');
  if (newsletter) {
    const ready = window.MindverseSubscriptionService?.configured === true;
    const fields = newsletter.querySelector('fieldset');
    const submit = newsletter.querySelector('button[type="submit"]');
    const status = document.getElementById('subscribe-message');
    fields.disabled = !ready;
    submit.disabled = !ready;
    if (!ready) status.textContent = 'Subscriptions are temporarily unavailable.';
    let pending = false;
    newsletter.addEventListener('input', () => {
      if (!pending && ready) status.textContent = '';
    });
    newsletter.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (!ready || pending || !newsletter.reportValidity()) return;
      const email = newsletter.elements.namedItem('email').value.trim();
      pending = true;
      fields.disabled = true;
      submit.disabled = true;
      newsletter.setAttribute('aria-busy', 'true');
      submit.textContent = 'Submitting…';
      status.textContent = 'Submitting your request…';
      try {
        await window.MindverseSubscriptionService.send(email);
        window.MindverseAnalytics?.track('generate_lead', { lead_type: 'newsletter' });
        status.textContent = 'Thank you. Your subscription request has been submitted.';
        newsletter.reset();
      } catch {
        status.textContent =
          'We could not confirm your subscription. Your email has been kept; please try again later.';
      } finally {
        pending = false;
        fields.disabled = false;
        submit.disabled = false;
        newsletter.removeAttribute('aria-busy');
        submit.textContent = 'Subscribe';
      }
    });
  }
})();
