(() => {
  const SELECTOR = '[data-drogo-generic-page]';
  const initSection = (section) => {
    if (!section || section.dataset.dgpInitialized === 'true') return;
    const content = section.querySelector('[data-dgp-content]');
    const nav = section.querySelector('[data-dgp-toc]');
    if (!content || !nav) return;
    section.dataset.dgpInitialized = 'true';

    const headings = Array.from(content.querySelectorAll('h2, h3')).filter((heading) => heading.textContent.trim());
    nav.replaceChildren();
    if (!headings.length) {
      const empty = document.createElement('p');
      empty.className = 'drogo-generic-page__toc-placeholder';
      empty.textContent = 'No section headings found on this page.';
      nav.appendChild(empty);
      return;
    }

    const used = new Set();
    const slugify = (value) => value.toLowerCase().trim()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'section';

    headings.forEach((heading) => {
      let id = heading.id || slugify(heading.textContent);
      const base = id;
      let suffix = 2;
      while (used.has(id) || (document.getElementById(id) && document.getElementById(id) !== heading)) {
        id = `${base}-${suffix++}`;
      }
      used.add(id);
      heading.id = id;

      const link = document.createElement('a');
      link.href = `#${id}`;
      link.textContent = heading.textContent.trim();
      if (heading.tagName === 'H3') link.classList.add('is-subsection');
      link.addEventListener('click', (event) => {
        event.preventDefault();
        if (window.history && window.history.replaceState) window.history.replaceState(null, '', `#${id}`);
        heading.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
        const details = link.closest('details');
        if (details && window.matchMedia('(max-width: 749px)').matches) details.open = false;
      });
      nav.appendChild(link);
    });

    const links = Array.from(nav.querySelectorAll('a'));
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          links.forEach((link) => {
            const active = link.hash === `#${entry.target.id}`;
            link.classList.toggle('is-active', active);
            if (active) link.setAttribute('aria-current', 'location');
            else link.removeAttribute('aria-current');
          });
        });
      }, { rootMargin: '-15% 0px -72% 0px', threshold: 0 });
      headings.forEach((heading) => observer.observe(heading));
    }

    if (window.location.hash) {
      let targetId = window.location.hash.slice(1);
      try { targetId = decodeURIComponent(targetId); } catch (error) { /* Keep raw hash when malformed. */ }
      const target = headings.find((heading) => heading.id === targetId);
      if (target) requestAnimationFrame(() => target.scrollIntoView({ block: 'start' }));
    }
  };

  const initAll = (root = document) => {
    if (root.matches && root.matches(SELECTOR)) initSection(root);
    if (root.querySelectorAll) root.querySelectorAll(SELECTOR).forEach(initSection);
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => initAll());
  else initAll();
  document.addEventListener('shopify:section:load', (event) => initAll(event.target));
})();
