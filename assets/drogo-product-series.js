(() => {
  const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const scrollBehavior = () => prefersReducedMotion() ? 'auto' : 'smooth';
  const variantImageCache = new Map();
  const variantImageWidths = [240, 280, 320, 400, 640, 960, 1200, 1800];

  function getVariantImageSrcset(url) {
    try {
      const baseUrl = new URL(url, window.location.href);
      return variantImageWidths.map(width => {
        const candidateUrl = new URL(baseUrl.href);
        candidateUrl.searchParams.set('width', String(width));
        return `${candidateUrl.href} ${width}w`;
      }).join(', ');
    } catch (_) {
      return '';
    }
  }

  // Start fetching a swatch image as soon as the shopper shows intent to select it.
  // Reuse the same promise on click so the image is not downloaded twice.
  function preloadVariantImage(url, priority = 'low', sizes = '') {
    if (!url) return Promise.resolve(null);
    const srcset = getVariantImageSrcset(url);
    const cacheKey = srcset ? `${url}|${sizes}|${srcset}` : url;
    if (variantImageCache.has(cacheKey)) return variantImageCache.get(cacheKey);

    const promise = new Promise((resolve, reject) => {
      const preload = new Image();
      preload.decoding = 'async';
      if (srcset) {
        preload.sizes = sizes;
        preload.srcset = srcset;
      }
      if ('fetchPriority' in preload) preload.fetchPriority = priority;
      preload.onload = async () => {
        try {
          if (typeof preload.decode === 'function') await preload.decode();
        } catch (_) { /* The loaded image can still be displayed if decode is unsupported. */ }
        resolve(preload);
      };
      preload.onerror = () => {
        variantImageCache.delete(url);
        reject(new Error('Variant image failed to load'));
      };
      preload.src = url;
      if (preload.complete && preload.naturalWidth) {
        if (typeof preload.decode === 'function') {
          preload.decode().catch(() => {}).finally(() => resolve(preload));
        } else {
          resolve(preload);
        }
      }
    });

    variantImageCache.set(cacheKey, promise);
    // Keep the cache bounded on long collection pages.
    if (variantImageCache.size > 80) variantImageCache.delete(variantImageCache.keys().next().value);
    return promise;
  }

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

    // Hover image carousel: update the existing image element only.
    // A single-layer fade avoids two copies of the same image sliding in
    // opposite directions when the browser resolves responsive srcset URLs.
    if (root.dataset.dpsHoverGallery !== 'false') {
      root.querySelectorAll('[data-dps-card]').forEach(card => {
        const media = card.querySelector('.dps-card-media');
        const image = card.querySelector('.dps-card-image');
        if (!media || !image || media.dataset.dpsHoverInitialized === 'true') return;

        const rawSources = Array.from(card.querySelectorAll('[data-dps-gallery-image]'))
          .map(node => ({
            src: node.dataset.dpsGalleryImage,
            alt: node.dataset.dpsGalleryAlt || image.alt || ''
          }))
          .filter(item => item.src);

        const normalizeImageUrl = value => {
          if (!value) return '';
          try {
            const url = new URL(value, window.location.href);
            return `${url.origin}${url.pathname}`;
          } catch (_) {
            return String(value).split('?')[0];
          }
        };

        // De-duplicate source URLs and remove the card's initial image from
        // the rotation. The first hover frame can therefore never be a replay.
        const initialUrl = normalizeImageUrl(image.currentSrc || image.src || image.getAttribute('src'));
        const seen = new Set();
        const sources = rawSources.filter(item => {
          const key = normalizeImageUrl(item.src);
          if (!key || key === initialUrl || seen.has(key)) return false;
          seen.add(key);
          return true;
        });

        if (!sources.length) return;
        media.dataset.dpsHoverInitialized = 'true';

        const originalSrc = image.getAttribute('src');
        const originalSrcset = image.getAttribute('srcset');
        const originalSizes = image.getAttribute('sizes');
        const originalAlt = image.alt;
        let current = -1;
        let startTimer = null;
        let slideTimer = null;
        let changing = false;
        let sequence = 0;

        const delay = Math.max(0, Number(root.dataset.dpsHoverDelay) || 0);
        const interval = Math.max(500, Number(root.dataset.dpsHoverInterval) || 1500);
        const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        const showNext = () => {
          if (!media.matches(':hover') || changing || !sources.length) return;
          const next = (current + 1) % sources.length;
          const target = sources[next];
          const token = ++sequence;
          const preload = new Image();

          changing = true;
          preload.onload = () => {
            if (token !== sequence || !media.matches(':hover')) {
              changing = false;
              return;
            }

            const commit = () => {
              if (token !== sequence) return;
              image.src = target.src;
              image.removeAttribute('srcset');
              image.removeAttribute('sizes');
              image.alt = target.alt;
              image.style.opacity = '1';
              current = next;
              changing = false;
            };

            if (reducedMotion) {
              commit();
              return;
            }

            image.style.transition = 'opacity 140ms ease';
            image.style.opacity = '0';
            window.setTimeout(commit, 145);
          };
          preload.onerror = () => {
            if (token === sequence) changing = false;
          };
          preload.src = target.src;
          if (preload.complete && preload.naturalWidth) preload.onload();
        };

        const restore = () => {
          window.clearTimeout(startTimer);
          window.clearInterval(slideTimer);
          startTimer = null;
          slideTimer = null;
          sequence++;
          changing = false;
          current = -1;
          image.style.opacity = '1';
          image.style.transition = '';
          image.src = originalSrc;
          if (originalSrcset) image.setAttribute('srcset', originalSrcset);
          else image.removeAttribute('srcset');
          if (originalSizes) image.setAttribute('sizes', originalSizes);
          else image.removeAttribute('sizes');
          image.alt = originalAlt;
        };

        media.addEventListener('pointerenter', () => {
          if (window.matchMedia('(hover: none)').matches || startTimer || slideTimer) return;
          startTimer = window.setTimeout(() => {
            startTimer = null;
            showNext();
            slideTimer = window.setInterval(showNext, interval);
          }, delay);
        });
        media.addEventListener('pointerleave', restore);
        media.addEventListener('focusout', event => {
          if (!media.contains(event.relatedTarget)) restore();
        });
      });
    }

    // Warm the selected variant image on hover/focus, before the click.
    const warmSwatchImage = event => {
      const swatch = event.target.closest('[data-dps-variant-swatch]');
      if (!swatch || !root.contains(swatch)) return;
      const imageUrl = swatch.dataset.variantImage;
      if (imageUrl) {
        const image = swatch.closest('[data-dps-card]')?.querySelector('.dps-card-image');
        preloadVariantImage(imageUrl, 'low', image?.sizes || '').catch(() => {});
      }
    };
    root.addEventListener('pointerover', warmSwatchImage, { passive: true });
    root.addEventListener('focusin', warmSwatchImage);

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

      if (image && swatch.dataset.variantImage) {
        const imageUrl = swatch.dataset.variantImage;
        const loader = card.querySelector('[data-dps-image-loading]');
        const requestId = String((Number(card.dataset.dpsImageRequest || 0) + 1));
        card.dataset.dpsImageRequest = requestId;

        // Keep the current image visible until the new variant image is fully
        // downloaded and decoded, avoiding a blank/flickering image area.
        const currentUrl = image.currentSrc || image.src;
        if (currentUrl !== imageUrl) {
          if (loader) loader.hidden = false;
          image.classList.add('is-loading-variant-image');
          const imageSizes = image.sizes || '';
          preloadVariantImage(imageUrl, 'high', imageSizes)
            .then(preloadedImage => {
              if (card.dataset.dpsImageRequest !== requestId || !preloadedImage) return;
              if (preloadedImage.srcset) {
                image.sizes = preloadedImage.sizes || imageSizes;
                image.srcset = preloadedImage.srcset;
              } else {
                image.removeAttribute('srcset');
                image.removeAttribute('sizes');
              }
              image.src = imageUrl;
              image.alt = swatch.dataset.variantImageAlt || image.alt;
              image.dataset.dpsTransparentImage = 'false';
              image.classList.remove('is-loading-variant-image');
              if (loader) loader.hidden = true;
            })
            .catch(() => {
              if (card.dataset.dpsImageRequest !== requestId) return;
              image.classList.remove('is-loading-variant-image');
              if (loader) loader.hidden = true;
            });
        }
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
