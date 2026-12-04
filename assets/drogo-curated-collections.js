(() => {
  if (window.DrogoCuratedCollections) return;

  const initialized = new WeakSet();

  const init = (root) => {
    if (!root || initialized.has(root)) return;
    initialized.add(root);

    const track = root.querySelector('[data-dcc-track]');
    const controls = root.querySelector('[data-dcc-controls]');
    const dotsWrap = root.querySelector('[data-dcc-dots]');
    const prev = root.querySelector('[data-dcc-prev]');
    const next = root.querySelector('[data-dcc-next]');
    const items = Array.from(root.querySelectorAll('[data-dcc-item]'));
    if (!track || !items.length) return;

    const isMobileCarousel = () =>
      window.matchMedia('(max-width: 749px)').matches &&
      root.dataset.mobileLayout === 'carousel';

    const hasDesktopScroll = () =>
      window.matchMedia('(min-width: 750px)').matches &&
      root.dataset.desktopScroll === 'true';

    const canScroll = () => isMobileCarousel() || hasDesktopScroll();
    let dots = [];

    const currentIndex = () => {
      const left = track.scrollLeft;
      let bestIndex = 0;
      let bestDistance = Infinity;
      items.forEach((item, index) => {
        const distance = Math.abs(item.offsetLeft - track.offsetLeft - left);
        if (distance < bestDistance) {
          bestDistance = distance;
          bestIndex = index;
        }
      });
      return bestIndex;
    };

    const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const goTo = (index) => {
      const target = items[Math.max(0, Math.min(items.length - 1, index))];
      if (!target) return;
      track.scrollTo({
        left: target.offsetLeft - track.offsetLeft,
        behavior: prefersReducedMotion() ? 'auto' : 'smooth'
      });
    };

    const update = () => {
      if (!canScroll()) return;

      const index = currentIndex();
      const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
      const atStart = track.scrollLeft <= 2;
      const atEnd = track.scrollLeft >= maxScroll - 2;

      dots.forEach((dot, i) => {
        dot.classList.toggle('is-active', i === index);
        dot.setAttribute('aria-current', i === index ? 'true' : 'false');
      });

      if (prev) prev.disabled = atStart;
      if (next) next.disabled = atEnd;
    };

    if (controls) {
      if (dotsWrap && isMobileCarousel()) {
        dotsWrap.replaceChildren();
        dots = items.map((item, index) => {
          const dot = document.createElement('button');
          dot.type = 'button';
          dot.className = 'dcc__dot';
          dot.setAttribute('aria-label', `Go to collection ${index + 1}`);
          dot.addEventListener('click', () => goTo(index));
          dotsWrap.appendChild(dot);
          return dot;
        });
      }

      prev?.addEventListener('click', () => goTo(currentIndex() - 1));
      next?.addEventListener('click', () => goTo(currentIndex() + 1));
      track.addEventListener('scroll', update, { passive: true });
      window.addEventListener('resize', update, { passive: true });
      update();
    }
  };

  const initWithin = (scope) => {
    if (!scope) return;
    if (scope.matches?.('[data-drogo-curated-collections]')) init(scope);
    scope.querySelectorAll?.('[data-drogo-curated-collections]').forEach(init);
  };

  window.DrogoCuratedCollections = { init, initWithin };
  const boot = () => initWithin(document);
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
  document.addEventListener('shopify:section:load', (event) => initWithin(event.target));
  document.addEventListener('shopify:section:select', (event) => initWithin(event.target));
})();