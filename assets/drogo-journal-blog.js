(() => {
  if (window.DrogoJournalBlog) return;
  const initialized = new WeakSet();

  function init(root) {
    if (!root || initialized.has(root)) return;
    initialized.add(root);
    const track = root.querySelector('[data-djb-track]');
    const controls = root.querySelector('[data-djb-controls]');
    const dotsWrap = root.querySelector('[data-djb-dots]');
    const prev = root.querySelector('[data-djb-prev]');
    const next = root.querySelector('[data-djb-next]');
    const items = Array.from(root.querySelectorAll('[data-djb-item]'));
    if (!track || !items.length || !controls) return;

    const mobileCarousel = () => matchMedia('(max-width: 749px)').matches && root.dataset.mobileLayout === 'carousel';
    const desktopCarousel = () => matchMedia('(min-width: 750px)').matches && root.dataset.desktopScroll === 'true';
    const navigable = () => mobileCarousel() || desktopCarousel();
    let dots = [];

    const activeIndex = () => {
      let best = 0, distance = Infinity;
      items.forEach((item, index) => {
        const d = Math.abs(item.offsetLeft - track.offsetLeft - track.scrollLeft);
        if (d < distance) { distance = d; best = index; }
      });
      return best;
    };
    const goTo = (index) => {
      const target = items[Math.max(0, Math.min(items.length - 1, index))];
      if (target) track.scrollTo({ left: target.offsetLeft - track.offsetLeft, behavior: 'smooth' });
    };
    const update = () => {
      if (!navigable()) return;
      const index = activeIndex();
      const max = Math.max(0, track.scrollWidth - track.clientWidth);
      dots.forEach((dot, i) => {
        dot.classList.toggle('is-active', i === index);
        dot.setAttribute('aria-current', i === index ? 'true' : 'false');
      });
      if (prev) prev.disabled = track.scrollLeft <= 2;
      if (next) next.disabled = track.scrollLeft >= max - 2;
    };

    if (dotsWrap && mobileCarousel()) {
      dotsWrap.replaceChildren();
      dots = items.map((_, index) => {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.className = 'djb__dot';
        dot.setAttribute('aria-label', `Go to article ${index + 1}`);
        dot.addEventListener('click', () => goTo(index));
        dotsWrap.appendChild(dot);
        return dot;
      });
    }
    prev?.addEventListener('click', () => goTo(activeIndex() - 1));
    next?.addEventListener('click', () => goTo(activeIndex() + 1));
    track.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
  }

  function initWithin(scope) {
    if (!scope) return;
    if (scope.matches?.('[data-drogo-journal-blog]')) init(scope);
    scope.querySelectorAll?.('[data-drogo-journal-blog]').forEach(init);
  }
  window.DrogoJournalBlog = { init, initWithin };
  const boot = () => initWithin(document);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
  else boot();
  document.addEventListener('shopify:section:load', event => initWithin(event.target));
  document.addEventListener('shopify:section:select', event => initWithin(event.target));
})();