(() => {
  const selector = '#MainContent > .shopify-section, #MainContent > .shopify-section-group, #MainContent > section.shopify-section, #MainContent > [id^="shopify-section-"]';
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let observer;

  function revealAll() {
    document.querySelectorAll(selector).forEach(section => {
      section.classList.remove('drogo-section-reveal-pending');
      section.classList.add('drogo-section-revealed');
    });
  }

  function observeSection(section) {
    if (!(section instanceof Element) || !section.matches(selector) || section.dataset.drogoRevealObserved) return;
    section.dataset.drogoRevealObserved = 'true';
    if (reducedMotion.matches || !('IntersectionObserver' in window)) {
      section.classList.add('drogo-section-revealed');
      return;
    }
    const bounds = section.getBoundingClientRect();
    if (bounds.top < window.innerHeight && bounds.bottom > 0) {
      section.classList.add('drogo-section-revealed');
      return;
    }
    section.classList.add('drogo-section-reveal-pending');
    observer.observe(section);
  }

  function start() {
    if (reducedMotion.matches || !('IntersectionObserver' in window)) {
      revealAll();
      return;
    }
    observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.remove('drogo-section-reveal-pending');
        entry.target.classList.add('drogo-section-revealed');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -3% 0px' });
    document.querySelectorAll(selector).forEach(observeSection);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
  document.addEventListener('shopify:section:load', event => {
    const section = event.target.closest?.('[id^="shopify-section-"]') || event.target;
    observeSection(section);
  });
  document.addEventListener('shopify:section:unload', event => {
    const section = event.target.closest?.('[id^="shopify-section-"]') || event.target;
    observer?.unobserve(section);
    section?.classList.remove('drogo-section-reveal-pending');
  });
  reducedMotion.addEventListener?.('change', event => { if (event.matches) revealAll(); });
})();
