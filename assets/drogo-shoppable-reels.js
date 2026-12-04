(() => {
  if (window.DrogoShoppableReels) return;

  const initialized = new WeakSet();
  const observedSections = new WeakSet();
  const autoplayObserver = 'IntersectionObserver' in window
    ? new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          const video = entry.target.querySelector('[data-reel-video]');
          const poster = entry.target.querySelector('[data-reel-poster]');
          const playButton = entry.target.querySelector('[data-reel-play]');
          const playbackUrl = entry.target.dataset.playbackUrl;
          if (!video || !playbackUrl) return;

          if (entry.isIntersecting && entry.intersectionRatio >= 0.5) {
            if (!video.src) {
              video.src = playbackUrl;
              video.preload = 'metadata';
            }
            video.muted = true;
            video.playsInline = true;
            video.hidden = false;
            const playback = video.play();
            if (playback && typeof playback.catch === 'function') {
              playback.catch(() => {
                if (poster) poster.hidden = false;
                if (playButton) playButton.style.opacity = '1';
              });
            }
          } else if (video.src) {
            video.pause();
          }
        });
      }, { threshold: [0, 0.25, 0.5, 0.85] })
    : null;

  const safeUrl = (value) => {
    try {
      const parsed = new URL(value, window.location.href);
      return ['http:', 'https:'].includes(parsed.protocol) ? parsed.href : '';
    } catch (_) {
      return '';
    }
  };

  const firstValue = (...values) => values.find((value) => value !== undefined && value !== null && value !== '');

  const imageValue = (value) => {
    if (!value) return '';
    if (typeof value === 'string') return value;
    if (typeof value === 'object') return firstValue(value.url, value.src, value.originalSrc, value.original_src, value.preview_image?.url, '');
    return '';
  };

  const brandLogoValue = (payload, root) => imageValue(firstValue(
    payload.brand_logo_url, payload.brandLogoUrl, payload.logo_url, payload.logoUrl,
    payload.store?.brand_logo_url, payload.store?.logo_url, payload.store?.logo,
    payload.brand?.logo_url, payload.brand?.logo, root.dataset.brandLogo
  ));

  const productMetafieldImage = (product) => {
    const metafields = product?.metafields || {};
    return imageValue(firstValue(
      product?.metafield_image_url, product?.metafieldImageUrl,
      product?.product_metafield_image, product?.productMetafieldImage,
      product?.custom_image_url, product?.customImageUrl,
      product?.card_image, product?.cardImage,
      product?.image_url, product?.imageUrl,
      product?.featured_image, product?.featuredImage,
      metafields?.custom?.card_image, metafields?.custom?.product_image,
      metafields?.custom?.image, metafields?.card_image,
      ''
    ));
  };

    const firstProductImage = async (shopUrl, product) => {
    // Prefer an image already included in the API payload.
    const apiImage = imageValue(firstValue(
      product?.image, product?.featured_image, product?.featuredImage,
      product?.images?.[0], product?.image_url, product?.imageUrl
    ));
    if (apiImage) return safeUrl(apiImage);

    // Shopify's public product.js endpoint exposes images in their original order.
    if (!product?.handle) return '';
    try {
      const url = `${shopUrl}/products/${encodeURIComponent(String(product.handle).trim())}.js`;
      const response = await fetch(url, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        credentials: 'same-origin'
      });
      if (!response.ok) return '';
      const productData = await response.json();
      const firstImage = Array.isArray(productData.images) ? productData.images[0] : productData.image;
      return safeUrl(imageValue(firstImage));
    } catch (error) {
      console.warn('[Drogo Shoppable Reels] Could not load first product image:', error);
      return '';
    }
  };

  const formatDuration = (value) => {
    const seconds = Math.max(0, Math.floor(Number(value) || 0));
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  };

  const setStatus = (root, message) => {
    const status = root.querySelector('[data-reels-status]');
    const grid = root.querySelector('[data-reels-grid]');
    if (status) {
      status.textContent = message;
      status.hidden = false;
    }
    if (grid) grid.hidden = true;
  };

  const createCard = (root, item) => {
    const template = root.querySelector('[data-reel-template]');
    const fragment = template.content.cloneNode(true);
    const card = fragment.querySelector('.drogo-shoppable-reels__card');
    const poster = fragment.querySelector('[data-reel-poster]');
    const video = fragment.querySelector('[data-reel-video]');
    const play = fragment.querySelector('[data-reel-play]');
    const duration = fragment.querySelector('[data-reel-duration]');
    const brandNameNode = fragment.querySelector('[data-brand-name]');
    const logoWrap = fragment.querySelector('[data-brand-logo-wrap]');
    const logo = fragment.querySelector('[data-brand-logo]');
    const brandFallback = fragment.querySelector('[data-brand-fallback]');
    const verified = fragment.querySelector('[data-verified]');
    const productLink = fragment.querySelector('[data-product-link]');
    const productTitle = fragment.querySelector('[data-product-title]');
    const productImageWrap = fragment.querySelector('[data-product-image-wrap]');
    const productImage = fragment.querySelector('[data-product-image]');

    const posterUrl = safeUrl(item.thumbnail_url || '');
    const playbackUrl = safeUrl(item.playback_url || item.video_url || '');
    if (posterUrl) poster.src = posterUrl;
    poster.alt = item.title || 'Shoppable video';

    const brandName = root.dataset.brandName || item.brand_name || item.brandName || item.store_name || item.storeName || 'drogoindia';
    brandNameNode.textContent = brandName;
    brandFallback.textContent = (brandName.trim().charAt(0) || 'D').toUpperCase();

    const brandLogo = safeUrl(brandLogoValue(window.__drogoReelsPayload || {}, root));
    if (brandLogo) {
      logo.src = brandLogo;
      logo.onload = () => { logoWrap.hidden = false; brandFallback.hidden = true; };
      logo.onerror = () => { logoWrap.hidden = true; brandFallback.hidden = false; };
      logoWrap.hidden = false;
      brandFallback.hidden = true;
    } else {
      logoWrap.hidden = true;
      brandFallback.hidden = false;
    }

    verified.hidden = root.dataset.showVerified !== 'true';

    if (root.dataset.showDuration === 'true' && Number(item.duration_seconds) > 0) {
      duration.textContent = formatDuration(item.duration_seconds);
      duration.hidden = false;
    }

    const products = Array.isArray(item.products) ? item.products : [];
    const product = products[0];
    if (root.dataset.showProduct === 'true' && product && product.handle) {
      const shopUrl = (root.dataset.shopUrl || '').replace(/\/$/, '');
      productLink.href = `${shopUrl}/products/${encodeURIComponent(String(product.handle).trim())}`;
      productTitle.textContent = product.title || item.title || 'View product';

      const fallbackImage = safeUrl(root.dataset.productFallbackImage || '');
      const apiMetafieldImage = safeUrl(productMetafieldImage(product));

      // Show an image immediately if the API supplied one, then resolve Shopify's
      // first product image before using the Theme Editor fallback.
      if (apiMetafieldImage) {
        productImage.src = apiMetafieldImage;
        productImage.alt = product.title || '';
        productImageWrap.hidden = false;
      } else {
        productImageWrap.hidden = true;
      }

      firstProductImage(shopUrl, product).then((firstImageUrl) => {
        const resolvedImage = firstImageUrl || apiMetafieldImage || fallbackImage;
        if (!resolvedImage) {
          productImageWrap.hidden = true;
          return;
        }
        productImage.onload = () => { productImageWrap.hidden = false; };
        productImage.onerror = () => { productImageWrap.hidden = true; };
        productImage.src = resolvedImage;
        productImage.alt = product.title || '';
      });

      productLink.hidden = false;
    }

    const media = fragment.querySelector('.drogo-shoppable-reels__media');

    const startPlayback = () => {
      if (!playbackUrl) return;
      if (!video.src) video.src = playbackUrl;
      video.muted = true;
      video.playsInline = true;
      video.loop = true;
      video.autoplay = true;
      video.controls = false;
      video.hidden = false;
      poster.hidden = true;

      const attempt = video.play();
      if (attempt && typeof attempt.catch === 'function') {
        attempt.catch((error) => {
          console.warn('[Drogo Shoppable Reels] Playback failed:', error);
          play.style.opacity = '1';
          play.style.pointerEvents = 'auto';
        });
      }
      card.classList.add('is-playing');
      play.setAttribute('aria-label', 'Video playing');
    };

    // Defer attaching video stream URL until the card nears the viewport so
    // initial page load never downloads 6 video headers prematurely.
    if (playbackUrl) {
      card.dataset.playbackUrl = playbackUrl;
      if (autoplayObserver) autoplayObserver.observe(card);
      else startPlayback();
    }

    play.addEventListener('click', (event) => {
      event.stopPropagation();
      if (!playbackUrl) return;
      if (!video.paused) {
        video.pause();
      } else {
        startPlayback();
      }
    });

    const productDestination = () => {
      if (productLink && !productLink.hidden && productLink.href) {
        return productLink.href;
      }
      return '';
    };

    // Clicking the card media navigates to the tagged product without nesting
    // interactive ARIA roles around the <button> and <a> inside it.
    media.addEventListener('click', (event) => {
      if (event.target.closest('[data-product-link], [data-reel-play]')) return;
      const destination = productDestination();
      if (destination) window.location.assign(destination);
    });

    video.addEventListener('playing', () => {
      poster.hidden = true;
      video.hidden = false;
      card.classList.add('is-playing');
      play.setAttribute('aria-label', 'Pause video');
    });
    video.addEventListener('pause', () => {
      card.classList.remove('is-playing');
      play.setAttribute('aria-label', 'Play video');
      play.style.opacity = '';
      play.style.pointerEvents = '';
    });

    if (!playbackUrl) {
      play.disabled = true;
      play.setAttribute('aria-label', 'Video unavailable');
    }

    return fragment;
  };

  const initialize = async (root) => {
    if (!root || initialized.has(root)) return;
    initialized.add(root);

    const apiBaseInput = (root.dataset.apiBase || '').trim().replace(/\/+$/, '');
    const apiBase = apiBaseInput.replace(/\/api\/storefront\/videos$/i, '');
    const storeKey = (root.dataset.storeKey || '').trim();
    const limit = Math.max(1, Math.min(100, Number(root.dataset.limit) || 12));
    const grid = root.querySelector('[data-reels-grid]');
    const status = root.querySelector('[data-reels-status]');
    const template = root.querySelector('[data-reel-template]');

    if (!grid || !status || !template) return;

    if (!apiBase || !storeKey) {
      setStatus(root, 'API connection missing: enter the backend API base URL and public store key in this section’s settings.');
      return;
    }

    try {
      const endpoint = new URL(`${apiBase}/api/storefront/videos`);
      endpoint.searchParams.set('store', storeKey);
      endpoint.searchParams.set('placement', 'homepage');
      endpoint.searchParams.set('limit', String(limit));

      const response = await fetch(endpoint.toString(), {
        method: 'GET',
        headers: { Accept: 'application/json' },
        credentials: 'omit'
      });

      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        const message = payload && payload.error ? payload.error : `Request failed with HTTP ${response.status}`;
        throw new Error(message);
      }

      // The Worker response contract is { store_domain, placement, videos: [...] }.
      window.__drogoReelsPayload = payload;
      const videos = Array.isArray(payload.videos) ? payload.videos : [];
      if (!videos.length) {
        setStatus(root, root.dataset.emptyText || 'No published homepage reels were returned.');
        console.info('[Drogo Shoppable Reels] API returned zero homepage videos. Check published status and the Show on homepage setting.');
        return;
      }

      const cards = document.createDocumentFragment();
      videos.forEach((item) => cards.appendChild(createCard(root, item)));
      grid.replaceChildren(cards);
      grid.hidden = false;
      status.hidden = true;
    } catch (error) {
      console.error('[Drogo Shoppable Reels] Feed request failed:', error);
      setStatus(root, `${root.dataset.errorText || 'Reels could not be loaded.'} (${error.message})`);
    }
  };

  const sectionObserver = 'IntersectionObserver' in window
    ? new IntersectionObserver((entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            observer.unobserve(entry.target);
            initialize(entry.target);
          }
        });
      }, { rootMargin: '600px 0px' })
    : null;

  const scheduleInitialize = (root) => {
    if (!root || initialized.has(root) || observedSections.has(root)) return;
    if (sectionObserver) {
      observedSections.add(root);
      sectionObserver.observe(root);
    } else {
      initialize(root);
    }
  };

  const initializeWithin = (scope) => {
    if (!scope) return;
    if (scope.matches && scope.matches('[data-drogo-shoppable-reels]')) scheduleInitialize(scope);
    scope.querySelectorAll?.('[data-drogo-shoppable-reels]').forEach(scheduleInitialize);
  };

  window.DrogoShoppableReels = { initialize, initializeWithin };

  const boot = () => initializeWithin(document);
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }

  // Shopify Theme Editor replaces section markup without reliably re-running inline scripts.
  document.addEventListener('shopify:section:load', (event) => initializeWithin(event.target));
  document.addEventListener('shopify:section:select', (event) => initializeWithin(event.target));
})();