(() => {
  const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const scrollBehavior = () => prefersReducedMotion() ? 'auto' : 'smooth';

  function init(root) {
    if (!root || root.dataset.dpsInitialized === 'true') return;
    root.dataset.dpsInitialized = 'true';

    const tabs = Array.from(root.querySelectorAll('[data-dps-tab]'));
    const panels = Array.from(root.querySelectorAll('[data-dps-panel]'));
    const viewAll = root.querySelector('[data-dps-view-all]');

    // Recover from an invalid/expired Shopify metafield image URL. The card
    // Liquid supplies data-dps-fallback-src from product.images.first.
    root.querySelectorAll('.dps-card-image[data-dps-transparent-image="true"]').forEach(image => {
      if (image.dataset.dpsFallbackBound === 'true') return;
      image.dataset.dpsFallbackBound = 'true';
      image.addEventListener('error', () => {
        const fallback = image.dataset.dpsFallbackSrc;
        if (fallback && image.dataset.dpsFallbackTried !== 'true') {
          image.dataset.dpsFallbackTried = 'true';
          image.src = fallback;
          image.removeAttribute('srcset');
          image.removeAttribute('sizes');
          image.dataset.dpsTransparentImage = 'false';
        }
      });
    });

    // Hover image carousel: use two absolutely layered images inside the
    // clipped media frame. This prevents the outgoing image from participating
    // in flex layout and overlapping/expanding the product card during motion.
    if (root.dataset.dpsHoverGallery !== 'false') {
      root.querySelectorAll('[data-dps-card]').forEach(card => {
        const media = card.querySelector('.dps-card-media');
        const link = card.querySelector('.dps-card-image-link');
        const image = card.querySelector('.dps-card-image');
        const sources = Array.from(card.querySelectorAll('[data-dps-gallery-image]'))
          .map(node => ({ src: node.dataset.dpsGalleryImage, alt: node.dataset.dpsGalleryAlt || image?.alt || '' }))
          .filter(item => item.src);

        if (!media || !link || !image || sources.length < 2 || media.dataset.dpsHoverInitialized === 'true') return;
        media.dataset.dpsHoverInitialized = 'true';

        const originalSrc = image.getAttribute('src');
        const originalSrcset = image.getAttribute('srcset');
        const originalSizes = image.getAttribute('sizes');
        const originalAlt = image.alt;
        let startTimer = null;
        let slideTimer = null;
        let current = -1;
        let animating = false;

        const delay = Math.max(0, Number(root.dataset.dpsHoverDelay) || 0);
        const interval = Math.max(500, Number(root.dataset.dpsHoverInterval) || 1500);

        const slideToNext = () => {
          if (animating || !media.matches(':hover')) return;
          const next = (current + 1) % sources.length;
          const incoming = document.createElement('img');
          incoming.className = 'dps-card-image dps-hover-slide dps-hover-slide--incoming';
          incoming.alt = sources[next].alt;
          incoming.src = sources[next].src;
          incoming.setAttribute('aria-hidden', 'true');
          incoming.draggable = false;

          incoming.style.transform = 'translateX(100%)';
          incoming.addEventListener('load', () => {
            if (animating || !incoming.isConnected) return;
            animating = true;
            current = next;
            image.classList.add('dps-image-transitioning');
            // Commit the off-canvas position before starting the transition.
            void incoming.offsetWidth;
            requestAnimationFrame(() => {
              image.style.transform = 'translateX(-100%)';
              incoming.style.transform = 'translateX(0)';
            });

            let finished = false;
            const finish = () => {
              if (finished) return;
              finished = true;
              image.src = sources[next].src;
              image.alt = sources[next].alt;
              image.removeAttribute('srcset');
              image.removeAttribute('sizes');
              image.style.transform = '';
              image.classList.remove('dps-image-transitioning');
              incoming.remove();
              animating = false;
            };
            incoming.addEventListener('transitionend', finish, { once: true });
            window.setTimeout(finish, 500);
          }, { once: true });

          incoming.addEventListener('error', () => {
            incoming.remove();
            animating = false;
          }, { once: true });

          // Keep the incoming slide in the clipped media frame while loading.
          // It is translated off-canvas, so it never changes the card's layout.
          link.appendChild(incoming);
          if (incoming.complete && incoming.naturalWidth) {
            incoming.dispatchEvent(new Event('load'));
          }
        };

        const restore = () => {
          window.clearTimeout(startTimer);
          window.clearInterval(slideTimer);
          startTimer = null;
          slideTimer = null;
          current = -1;
          const transient = link.querySelector('.dps-hover-slide');
          if (transient) transient.remove();
          image.classList.remove('dps-image-transitioning');
          image.style.transform = '';
          image.src = originalSrc;
          if (originalSrcset) image.setAttribute('srcset', originalSrcset);
          else image.removeAttribute('srcset');
          if (originalSizes) image.setAttribute('sizes', originalSizes);
          else image.removeAttribute('sizes');
          image.alt = originalAlt;
          animating = false;
        };

        media.addEventListener('pointerenter', () => {
          if (window.matchMedia('(hover: none)').matches || startTimer || slideTimer) return;
          startTimer = window.setTimeout(() => {
            startTimer = null;
            slideToNext();
            slideTimer = window.setInterval(slideToNext, interval);
          }, delay);
        });
        media.addEventListener('pointerleave', restore);
        media.addEventListener('focusout', event => {
          if (!media.contains(event.relatedTarget)) restore();
        });
      });
    }

    // Product variant swatches update card media and purchase details in place.
    root.addEventListener('click', event => {
      const swatch = event.target.closest('[data-dps-variant-swatch]');
      if (!swatch || !root.contains(swatch)) return;
      const card = swatch.closest('[data-dps-card]');
      if (!card) return;

      card.querySelectorAll('[data-dps-variant-swatch]').forEach(button => {
        const selected = button === swatch;
        button.classList.toggle('is-selected', selected);
        button.setAttribute('aria-pressed', selected ? 'true' : 'false');
      });

      const image = card.querySelector('.dps-card-image');
      const imageLink = card.querySelector('.dps-card-image-link');

      // When the card starts with custom.transparent_image, keep that cut-out
      // image for the first swatch interaction. Later variant changes use the
      // selected variant's own image. The marker is emitted by the card Liquid.
      const hasTransparentImage = image?.dataset.dpsTransparentImage === 'true'
        || card.dataset.dpsTransparentImage === 'true';
      const firstSwatchInteraction = card.dataset.dpsFirstSwatchHandled !== 'true';
      if (firstSwatchInteraction) card.dataset.dpsFirstSwatchHandled = 'true';

      if (image && swatch.dataset.variantImage
          && !(hasTransparentImage && firstSwatchInteraction)) {
        image.src = swatch.dataset.variantImage;
        image.removeAttribute('srcset');
        image.removeAttribute('sizes');
        image.alt = swatch.dataset.variantImageAlt || image.alt;
        image.dataset.dpsTransparentImage = 'false';
      }
      if (imageLink && swatch.dataset.variantUrl) imageLink.href = swatch.dataset.variantUrl;

      const price = card.querySelector('[data-dps-variant-price]');
      if (price) price.textContent = swatch.dataset.variantPrice || '';

      const compare = card.querySelector('[data-dps-variant-compare]');
      if (compare) {
        const value = swatch.dataset.variantComparePrice || '';
        compare.textContent = value;
        compare.hidden = !value;
      }

      const discount = card.querySelector('[data-dps-variant-discount]');
      if (discount) {
        const value = swatch.dataset.variantDiscount || '';
        discount.textContent = value ? `${value}% ${discount.dataset.discountLabel || 'OFF'}` : '';
        discount.hidden = !value;
      }

      const form = card.querySelector('[data-dps-card-form]');
      const variantInput = card.querySelector('[data-dps-cart-variant-id]');
      const soldOut = card.querySelector('[data-dps-soldout]');
      const available = swatch.dataset.variantAvailable === 'true';
      if (variantInput) variantInput.value = swatch.dataset.variantId || '';
      if (form) form.hidden = !available;
      if (soldOut) soldOut.hidden = available;
    });

    function setupPanel(panel) {
      const track = panel?.querySelector('[data-dps-track]');
      if (!track || track.dataset.dpsReady === 'true') return;
      track.dataset.dpsReady = 'true';

      const pagination = panel.querySelector('[data-dps-pagination]');
      const prev = panel.querySelector('[data-dps-prev]');
      const next = panel.querySelector('[data-dps-next]');

      function createDots() {
        if (!pagination) return;
        pagination.replaceChildren();
        const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
        const card = track.querySelector('[data-dps-card]');
        const gap = parseFloat(getComputedStyle(track).gap || 0) || 0;
        const step = card ? card.getBoundingClientRect().width + gap : track.clientWidth;
        const count = maxScroll < 4 ? 1 : Math.ceil(maxScroll / Math.max(1, step)) + 1;

        for (let index = 0; index < count; index++) {
          const dot = document.createElement('button');
          dot.type = 'button';
          dot.setAttribute('aria-label', `Show product group ${index + 1}`);
          dot.classList.toggle('is-active', index === 0);
          dot.addEventListener('click', () => {
            track.scrollTo({ left: Math.min(maxScroll, index * step), behavior: scrollBehavior() });
          });
          pagination.appendChild(dot);
        }
      }

      function update() {
        const dots = pagination ? Array.from(pagination.querySelectorAll('button')) : [];
        if (dots.length) {
          const maxScroll = Math.max(1, track.scrollWidth - track.clientWidth);
          const active = Math.round(track.scrollLeft / maxScroll * (dots.length - 1));
          dots.forEach((dot, index) => dot.classList.toggle('is-active', index === active));
        }
        const canScroll = track.scrollWidth > track.clientWidth + 2;
        if (prev) prev.disabled = !canScroll || track.scrollLeft <= 2;
        if (next) next.disabled = !canScroll || track.scrollLeft >= track.scrollWidth - track.clientWidth - 2;
      }

      prev?.addEventListener('click', () => track.scrollBy({ left: -track.clientWidth * .82, behavior: scrollBehavior() }));
      next?.addEventListener('click', () => track.scrollBy({ left: track.clientWidth * .82, behavior: scrollBehavior() }));
      track.addEventListener('scroll', update, { passive: true });
      createDots();
      update();

      if ('ResizeObserver' in window) {
        const observer = new ResizeObserver(() => { createDots(); update(); });
        observer.observe(track);
      }
    }

    function activate(index, focusTab = false, animate = true) {
      tabs.forEach((tab, tabIndex) => {
        const selected = tabIndex === index;
        tab.classList.toggle('is-active', selected);
        tab.setAttribute('aria-selected', selected ? 'true' : 'false');
        tab.tabIndex = selected ? 0 : -1;
        if (selected && focusTab) tab.focus();
      });
      panels.forEach((panel, panelIndex) => {
        const selected = panelIndex === index;
        panel.classList.toggle('is-active', selected);
        panel.hidden = !selected;
        if (selected) {
          setupPanel(panel);
          if (animate && !prefersReducedMotion()) {
            panel.classList.remove('dps-panel-enter');
            void panel.offsetWidth;
            panel.classList.add('dps-panel-enter');
            const cards = panel.querySelectorAll('[data-dps-card]');
            cards.forEach((card, cardIndex) => {
              card.classList.remove('dps-card-bounce');
              card.style.setProperty('--dps-card-stagger', `${Math.min(cardIndex, 8) * 65}ms`);
            });
            requestAnimationFrame(() => {
              cards.forEach((card) => card.classList.add('dps-card-bounce'));
            });
          }
        }
      });
      const selectedTab = tabs[index];
      if (viewAll && selectedTab?.dataset.collectionUrl) {
        viewAll.href = selectedTab.dataset.collectionUrl;
        viewAll.hidden = false;
      } else if (viewAll) {
        viewAll.hidden = true;
      }
    }

    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => activate(index, false, true));
      tab.addEventListener('keydown', event => {
        let nextIndex = index;
        if (event.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length;
        else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + tabs.length) % tabs.length;
        else if (event.key === 'Home') nextIndex = 0;
        else if (event.key === 'End') nextIndex = tabs.length - 1;
        else return;
        event.preventDefault();
        activate(nextIndex, true, true);
      });
    });

    if (tabs.length) {
      const firstActive = Math.max(0, panels.findIndex(panel => panel.classList.contains('is-active')));
      activate(firstActive, false, false);
    } else {
      panels.forEach(panel => {
        panel.hidden = false;
        setupPanel(panel);
      });
    }
  }

  function boot() {
    document.querySelectorAll('[data-drogo-product-series]').forEach(init);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  document.addEventListener('shopify:section:load', event => {
    init(event.target.matches?.('[data-drogo-product-series]') ? event.target : event.target.querySelector?.('[data-drogo-product-series]'));
  });
})();