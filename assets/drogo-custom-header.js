(() => {
  const init = (root) => {
    if (!root || root.dataset.dchInitialized === 'true') return;
    root.dataset.dchInitialized = 'true';
    const navItems = [...root.querySelectorAll('.dch-nav-item')];

    // Open Horizon's native cart drawer directly from the custom header.
    // Avoid relying on delegated `on:click` handling for this custom section.
    root.querySelectorAll('[data-dch-cart-trigger]').forEach((button) => {
      button.addEventListener('click', (event) => {
        event.preventDefault();
        const cartDrawer = document.getElementById('cart-drawer');
        if (cartDrawer && typeof cartDrawer.toggle === 'function') {
          cartDrawer.toggle();
          return;
        }
        const cartUrl = button.getAttribute('data-cart-url');
        if (cartUrl) window.location.assign(cartUrl);
      });
    });

    // Desktop combo-offer carousel controls.
    root.querySelectorAll('[data-dch-combo-desktop-carousel]').forEach((carousel) => {
      const track = carousel.querySelector('[data-dch-combo-track-desktop]');
      const previous = carousel.querySelector('[data-dch-combo-prev]');
      const next = carousel.querySelector('[data-dch-combo-next]');
      if (!track || !previous || !next) return;
      const update = () => {
        const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
        previous.disabled = track.scrollLeft <= 2;
        next.disabled = track.scrollLeft >= maxScroll - 2;
        const overflow = maxScroll > 2;
        previous.hidden = !overflow;
        next.hidden = !overflow;
      };
      const step = () => {
        const card = track.querySelector('.dch-combo-offer-card');
        if (!card) return track.clientWidth * 0.85;
        const styles = window.getComputedStyle(track);
        const gap = parseFloat(styles.columnGap || styles.gap) || 0;
        return card.getBoundingClientRect().width + gap;
      };
      previous.addEventListener('click', () => track.scrollBy({
        left: -step() * 2,
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
      }));
      next.addEventListener('click', () => track.scrollBy({
        left: step() * 2,
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
      }));
      track.addEventListener('scroll', update, { passive: true });
      if ('ResizeObserver' in window) {
        const resizeObserver = new ResizeObserver(update);
        resizeObserver.observe(track);
        root.addEventListener('shopify:section:unload', () => resizeObserver.disconnect(), { once: true });
      } else {
        window.addEventListener('resize', update, { passive: true });
      }
      requestAnimationFrame(update);
    });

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
    // Smoothly fade/slide mega menus closed. The CSS is injected here so this
    // behavior only touches the header and does not require editing theme CSS.
    if (!root.querySelector('[data-dch-mega-motion-style]')) {
      const motionStyle = document.createElement('style');
      motionStyle.setAttribute('data-dch-mega-motion-style', '');
      motionStyle.textContent = `
        #${CSS.escape(root.id || '')} .dch-mega { transition: opacity 170ms ease, transform 170ms ease; }
        #${CSS.escape(root.id || '')} .dch-mega:not([hidden]) { z-index: 60; }
        #${CSS.escape(root.id || '')} .dch-mega.is-closing {
          animation: none !important; opacity: 0 !important; transform: translateY(-6px) !important;
          pointer-events: none !important; z-index: 1 !important;
        }
        @media (prefers-reduced-motion: reduce) {
          #${CSS.escape(root.id || '')} .dch-mega { transition: none !important; }
        }
      `;
      if (root.id) root.appendChild(motionStyle);
      else {
        // Fallback for themes whose header root has no ID.
        motionStyle.textContent = `.dch-mega { transition: opacity 170ms ease, transform 170ms ease; } .dch-mega:not([hidden]) { z-index: 60; } .dch-mega.is-closing { animation: none !important; opacity: 0 !important; transform: translateY(-6px) !important; pointer-events: none !important; z-index: 1 !important; } @media (prefers-reduced-motion: reduce) { .dch-mega { transition: none !important; } }`;
        root.appendChild(motionStyle);
      }
    }
    const menuCloseTimers = new WeakMap();
    let activeMenuItem = null;
    let menuSwitchTimer = null;
    const motionReduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const closeMenus = (immediate = false) => {
      if (menuSwitchTimer) { window.clearTimeout(menuSwitchTimer); menuSwitchTimer = null; }
      activeMenuItem = null;
      navItems.forEach((item) => {
        item.classList.remove('is-open'); item.dataset.hoverOpened = 'false';
        const button = item.querySelector('.dch-nav-trigger');
        const panel = item.querySelector('.dch-mega');
        button?.setAttribute('aria-expanded', 'false');
        if (!panel) return;
        const previousTimer = menuCloseTimers.get(panel);
        if (previousTimer) window.clearTimeout(previousTimer);
        if (panel.hidden) return;
        if (immediate) {
          panel.hidden = true;
          panel.classList.remove('is-closing');
          menuCloseTimers.delete(panel);
          return;
        }
        panel.classList.add('is-closing');
        const delay = motionReduced() ? 0 : 180;
        menuCloseTimers.set(panel, window.setTimeout(() => {
          panel.hidden = true;
          panel.classList.remove('is-closing');
          menuCloseTimers.delete(panel);
        }, delay));
      });
    };
    // The inline search lives beside the header in the header group. When it is
    // opened, explicitly close every mega menu and the mobile drawer first.
    document.addEventListener('drogo:search:opening', () => {
      // Search is an inline panel below the header, so close mega menus
      // synchronously before revealing it. This prevents a one-frame overlap
      // and avoids the outgoing menu's transition sitting above the search.
      closeMenus(true);
      closeDrawer();
    });

    const openMenu = (item, hover = false) => {
      const button = item.querySelector('.dch-nav-trigger');
      const panel = item.querySelector('.dch-mega');
      if (!panel) return;
      const pending = menuCloseTimers.get(panel);
      if (pending) window.clearTimeout(pending);
      menuCloseTimers.delete(panel);
      panel.classList.remove('is-closing');
      panel.hidden = false;
      item.classList.add('is-open');
      item.dataset.hoverOpened = hover ? 'true' : 'false';
      button?.setAttribute('aria-expanded', 'true');
      activeMenuItem = item;
    };
    navItems.forEach((item) => {
      const button = item.querySelector('.dch-nav-trigger');
      button?.addEventListener('click', () => {
        const alreadyOpen = item.classList.contains('is-open');
        if (item.dataset.hoverOpened === 'true') { item.dataset.hoverOpened = 'false'; return; }
        closeMenus();
        if (!alreadyOpen) openMenu(item, false);
      });
      item.addEventListener('mouseenter', () => {
        if (!window.matchMedia('(hover:hover) and (min-width:991px)').matches) return;
        if (activeMenuItem === item && item.classList.contains('is-open')) return;
        const switchingFromOpenMenu = Boolean(activeMenuItem);
        closeMenus();
        // Close the outgoing panel before opening the incoming panel to prevent
        // two different mega-menu contents from occupying the same dropdown area.
        const wait = switchingFromOpenMenu && !motionReduced() ? 185 : 0;
        menuSwitchTimer = window.setTimeout(() => {
          menuSwitchTimer = null;
          if (root.matches(':hover')) openMenu(item, true);
        }, wait);
      });
    });
    root.addEventListener('pointerleave', (event) => {
      if (!window.matchMedia('(hover:hover) and (min-width:991px)').matches) return;
      if (event.relatedTarget && root.contains(event.relatedTarget)) return;
      closeMenus();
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
