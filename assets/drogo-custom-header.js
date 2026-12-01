(() => {
  const init = (root) => {
    if (!root || root.dataset.dchInitialized === 'true') return;
    root.dataset.dchInitialized = 'true';
    const navItems = [...root.querySelectorAll('.dch-nav-item')];

    // Lightweight native-scroll product carousel for the new mobile Combos offer block.
    root.querySelectorAll('[data-dch-combo-carousel]').forEach((carousel) => {
      const track = carousel.querySelector('[data-dch-combo-track]');
      const cards = [...(track?.querySelectorAll('.dch-combo-offer-card') || [])];
      const dots = [...carousel.querySelectorAll('[data-dch-combo-dot]')];
      if (!track || cards.length < 1 || dots.length < 1) return;
      const activateDot = (index) => dots.forEach((dot, dotIndex) => {
        if (dotIndex === index) dot.setAttribute('aria-current', 'true');
        else dot.removeAttribute('aria-current');
      });
      dots.forEach((dot) => {
        dot.addEventListener('click', () => {
          const index = Number(dot.dataset.dchComboDot);
          const card = cards[index];
          if (!card) return;
          track.scrollTo({
            left: card.offsetLeft - track.offsetLeft,
            behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
          });
          activateDot(index);
        });
      });
      if ('IntersectionObserver' in window) {
        const observer = new IntersectionObserver((entries) => {
          const visible = entries
            .filter((entry) => entry.isIntersecting)
            .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
          if (visible) activateDot(cards.indexOf(visible.target));
        }, { root: track, threshold: [0.35, 0.6, 0.85] });
        cards.forEach((card) => observer.observe(card));
        root.addEventListener('shopify:section:unload', () => observer.disconnect(), { once: true });
      }
    });
    const closeMenus = () => navItems.forEach((item) => {
      item.classList.remove('is-open'); item.dataset.hoverOpened = 'false';
      const button = item.querySelector('.dch-nav-trigger');
      const panel = item.querySelector('.dch-mega');
      button?.setAttribute('aria-expanded', 'false');
      if (panel) panel.hidden = true;
    });
    navItems.forEach((item) => {
      const button = item.querySelector('.dch-nav-trigger');
      const panel = item.querySelector('.dch-mega');
      button?.addEventListener('click', () => {
        const open = item.classList.contains('is-open');
        if (item.dataset.hoverOpened === 'true') { item.dataset.hoverOpened = 'false'; return; }
        closeMenus();
        if (!open && panel) {
          item.classList.add('is-open'); panel.hidden = false;
          button.setAttribute('aria-expanded', 'true');
        }
      });
      item.addEventListener('mouseenter', () => {
        if (window.matchMedia('(hover:hover) and (min-width:991px)').matches) {
          closeMenus(); item.classList.add('is-open'); item.dataset.hoverOpened = 'true';
          if (panel) panel.hidden = false;
          button?.setAttribute('aria-expanded', 'true');
        }
      });
    });
    document.addEventListener('click', (event) => {
      if (!root.contains(event.target)) closeMenus();
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') { closeMenus(); closeDrawer(); }
      if (event.key === 'Tab' && drawer?.classList.contains('is-open')) {
        const focusables = [...drawer.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),summary,[tabindex="0"]')].filter((el) => !el.hidden);
        if (!focusables.length) return;
        const first = focusables[0], last = focusables[focusables.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
    });
    const drawer = root.querySelector('[data-dch-drawer]');
    const backdrop = root.querySelector('[data-dch-backdrop]');
    const openButton = root.querySelector('[data-dch-open]');
    const closeButton = root.querySelector('[data-dch-close]');
    let previousFocus = null;
    const openDrawer = () => {
      if (!drawer || !backdrop) return;
      previousFocus = document.activeElement;
      drawer.inert = false; drawer.setAttribute('aria-hidden', 'false');
      drawer.classList.add('is-open'); backdrop.hidden = false;
      document.body.classList.add('dch-drawer-open');
      openButton?.setAttribute('aria-expanded', 'true');
      closeButton?.focus();
    };
    function closeDrawer() {
      if (!drawer || !backdrop) return;
      drawer.classList.remove('is-open'); drawer.setAttribute('aria-hidden', 'true');
      drawer.inert = true; backdrop.hidden = true;
      document.body.classList.remove('dch-drawer-open');
      openButton?.setAttribute('aria-expanded', 'false');
      if (previousFocus && typeof previousFocus.focus === 'function') previousFocus.focus();
    }
    openButton?.addEventListener('click', openDrawer);
    closeButton?.addEventListener('click', closeDrawer);
    backdrop?.addEventListener('click', closeDrawer);
    drawer?.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => {
      if (link.getAttribute('href') && link.getAttribute('href') !== '#') closeDrawer();
    }));
    root.querySelectorAll('[data-dch-search]').forEach((button) => button.addEventListener('click', () => {
      const search = document.querySelector('predictive-search, [data-search-drawer], #SearchDrawer');
      if (search) { search.open?.(); search.classList.add('is-open'); }
      else window.location.href = `${window.Shopify?.routes?.root || '/'}search`;
    }));
    document.addEventListener('shopify:section:unload', (event) => {
      if (event.detail?.sectionId === root.dataset.sectionId) {
        closeMenus(); closeDrawer(); root.dataset.dchInitialized = 'false';
      }
    });
  };
  const run = () => document.querySelectorAll('.drogo-header[data-section-id]').forEach(init);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
  document.addEventListener('shopify:section:load', (event) => init(event.target.querySelector('.drogo-header[data-section-id]')));
})();
