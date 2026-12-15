(() => {
  const root = document.querySelector('[data-drogo-search]');
  if (!root || root.dataset.initialized === 'true') return;
  root.dataset.initialized = 'true';
  const input = root.querySelector('[data-search-input]');
  const clear = root.querySelector('[data-search-clear]');
  const popular = root.querySelector('[data-search-popular]');
  const suggestions = root.querySelector('[data-search-suggestions]');
  const list = root.querySelector('[data-search-suggestion-list]');
  const viewAll = root.querySelector('[data-search-view-all]');
  const noResults = root.querySelector('[data-search-no-results]');
  const carouselTrack = root.querySelector('[data-search-carousel-track]');
  const carouselPrev = root.querySelector('[data-carousel-prev]');
  const carouselNext = root.querySelector('[data-carousel-next]');
  const endpoint = root.dataset.suggestUrl || '/search/suggest';
  const searchUrl = root.dataset.searchUrl || '/search';
  let controller;
  let debounceTimer;
  let activeIndex = -1;
  let currentItems = [];

  // Navigate popular category cards without exposing the native scrollbar.
  if (carouselTrack && carouselPrev && carouselNext) {
    const updateCarouselControls = () => {
      const maxScroll = Math.max(0, carouselTrack.scrollWidth - carouselTrack.clientWidth);
      carouselPrev.disabled = carouselTrack.scrollLeft <= 2;
      carouselNext.disabled = carouselTrack.scrollLeft >= maxScroll - 2;
      const hasOverflow = maxScroll > 2;
      carouselPrev.hidden = !hasOverflow;
      carouselNext.hidden = !hasOverflow;
    };
    const scrollCarousel = (direction) => {
      const firstCard = carouselTrack.querySelector('.drogo-search__popular-tile');
      const gap = firstCard ? parseFloat(getComputedStyle(carouselTrack).columnGap || getComputedStyle(carouselTrack).gap) || 16 : 16;
      const distance = firstCard ? firstCard.getBoundingClientRect().width + gap : carouselTrack.clientWidth * 0.8;
      carouselTrack.scrollBy({ left: direction * distance * 2, behavior: 'smooth' });
    };
    carouselPrev.addEventListener('click', () => scrollCarousel(-1));
    carouselNext.addEventListener('click', () => scrollCarousel(1));
    carouselTrack.addEventListener('scroll', updateCarouselControls, { passive: true });
    window.addEventListener('resize', updateCarouselControls);
    if ('ResizeObserver' in window) new ResizeObserver(updateCarouselControls).observe(carouselTrack);
    requestAnimationFrame(updateCarouselControls);
  }

  const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const highlight = (title, term) => {
    const safeTitle = escapeHtml(title);
    const index = String(title).toLowerCase().indexOf(term.toLowerCase());
    if (index < 0 || !term) return safeTitle;
    return `${escapeHtml(String(title).slice(0,index))}<strong>${escapeHtml(String(title).slice(index,index+term.length))}</strong>${escapeHtml(String(title).slice(index+term.length))}`;
  };
  const setState = (term) => {
    const hasTerm = term.trim().length > 0;
    popular.hidden = hasTerm;
    suggestions.hidden = !hasTerm;
    input.setAttribute('aria-expanded', String(hasTerm));
    clear.hidden = !hasTerm;
    if (!hasTerm) {
      list.innerHTML = '';
      noResults.hidden = true;
      currentItems = [];
      activeIndex = -1;
    }
  };
  const render = (products, term) => {
    currentItems = products;
    activeIndex = -1;
    list.innerHTML = products.map((product, index) => {
      const image = product.image || product.featured_image?.url || product.featured_image || '';
      const title = product.title || '';
      const url = product.url || '#';
      return `<a class="drogo-search__suggestion" href="${escapeHtml(url)}" role="option" aria-selected="false" data-suggestion-index="${index}"><span class="drogo-search__suggestion-image">${image ? `<img src="${escapeHtml(image)}" alt="" loading="lazy">` : ''}</span><span class="drogo-search__suggestion-title">${highlight(title, term)}</span></a>`;
    }).join('');
    noResults.hidden = products.length > 0;
    viewAll.hidden = false;
    viewAll.href = `${searchUrl}?q=${encodeURIComponent(term)}&options%5Bprefix%5D=last`;
  };
  const fetchSuggestions = async (term) => {
    if (controller) controller.abort();
    controller = new AbortController();
    const url = `${endpoint}.json?q=${encodeURIComponent(term)}&resources[type]=product&resources[limit]=4&resources[options][unavailable_products]=last&resources[options][fields]=title,product_type,variants.title`;
    try {
      const response = await fetch(url, { signal: controller.signal, headers: { Accept: 'application/json' } });
      if (!response.ok) throw new Error(`Search request failed: ${response.status}`);
      const data = await response.json();
      const products = data.resources?.results?.products || data.resources?.products || [];
      render(products, term);
    } catch (error) {
      if (error.name !== 'AbortError') {
        list.innerHTML = '';
        noResults.hidden = false;
      }
    }
  };
  const onInput = () => {
    const term = input.value.trim();
    setState(term);
    if (!term) return;
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => fetchSuggestions(term), 180);
  };
  input.addEventListener('input', onInput);
  clear.addEventListener('click', () => { input.value = ''; setState(''); input.focus(); });
  input.addEventListener('keydown', (event) => {
    const options = [...list.querySelectorAll('[data-suggestion-index]')];
    if (event.key === 'ArrowDown' && options.length) { event.preventDefault(); activeIndex = Math.min(activeIndex + 1, options.length - 1); options.forEach((item, i) => { item.setAttribute('aria-selected', String(i === activeIndex)); }); }
    if (event.key === 'ArrowUp' && options.length) { event.preventDefault(); activeIndex = Math.max(activeIndex - 1, 0); options.forEach((item, i) => item.setAttribute('aria-selected', String(i === activeIndex))); }
    if (event.key === 'Enter' && activeIndex >= 0 && options[activeIndex]) { event.preventDefault(); window.location.href = options[activeIndex].href; }
    if (event.key === 'Escape') { input.value = ''; setState(''); }
  });
  const toggles = [...document.querySelectorAll('[data-drogo-search-toggle]')];
  const closeButton = root.querySelector('[data-search-close]');
  const isSearchResultsPage = root.dataset.searchPage === 'true';
  const header = document.querySelector('.drogo-header');

  const updateOverlayTop = () => {
    const headerBottom = header ? Math.max(0, header.getBoundingClientRect().bottom) : 0;
    root.style.setProperty('--drogo-search-overlay-top', `${Math.round(headerBottom)}px`);
  };

  const setOpen = (open, fromHeader = false) => {
    // The search results page keeps its normal in-page search bar until the
    // customer explicitly opens search from the global header.
    const overlay = Boolean(open && fromHeader);
    root.hidden = !open;
    root.classList.toggle('is-open', open);
    root.classList.toggle('is-overlay', overlay);

    if (overlay) {
      updateOverlayTop();
      document.documentElement.classList.add('drogo-search-overlay-open');
      document.body.classList.add('drogo-search-overlay-open');
    } else {
      document.documentElement.classList.remove('drogo-search-overlay-open');
      document.body.classList.remove('drogo-search-overlay-open');
    }

    toggles.forEach((button) => {
      button.setAttribute('aria-expanded', String(overlay));
      button.setAttribute('aria-label', overlay ? 'Close search' : 'Open search');
    });

    if (open) {
      window.requestAnimationFrame(() => {
        if (overlay) updateOverlayTop();
        input.focus({ preventScroll: true });
      });
    }
  };

  toggles.forEach((button) => button.addEventListener('click', () => {
    const currentlyOverlayed = root.classList.contains('is-overlay');
    if (currentlyOverlayed) {
      setOpen(false);
      return;
    }

    // Close desktop mega menus and the mobile navigation drawer before
    // revealing the global search overlay.
    document.dispatchEvent(new CustomEvent('drogo:search:opening', { bubbles: false }));
    setOpen(true, true);
  }));

  closeButton?.addEventListener('click', () => {
    if (isSearchResultsPage) {
      root.classList.remove('is-overlay');
      root.classList.add('is-open');
      document.documentElement.classList.remove('drogo-search-overlay-open');
      document.body.classList.remove('drogo-search-overlay-open');
      toggles.forEach((button) => {
        button.setAttribute('aria-expanded', 'false');
        button.setAttribute('aria-label', 'Open search');
      });
      return;
    }
    setOpen(false);
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && root.classList.contains('is-overlay')) {
      if (isSearchResultsPage) {
        root.classList.remove('is-overlay');
        document.documentElement.classList.remove('drogo-search-overlay-open');
        document.body.classList.remove('drogo-search-overlay-open');
        toggles.forEach((button) => button.setAttribute('aria-expanded', 'false'));
      } else {
        setOpen(false);
      }
    }
  });

  window.addEventListener('resize', () => {
    if (root.classList.contains('is-overlay')) updateOverlayTop();
  }, { passive: true });
  window.addEventListener('scroll', () => {
    if (root.classList.contains('is-overlay')) updateOverlayTop();
  }, { passive: true });

  const initial = input.value.trim();
  setState(initial);
  if (initial) fetchSuggestions(initial);
})();
