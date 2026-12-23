(() => {
  const ROOT_SELECTOR = '[data-dmc-layout-mode]';

  function initializeRoot(root) {
    if (!root || root.dataset.dmcReady === 'true') return;
    root.dataset.dmcReady = 'true';

    const listenerController = new AbortController();
    const listenerOptions = { signal: listenerController.signal };
    const form = root.querySelector('.dmc-filter-form');
    const drawer = root.querySelector('.dmc-sidebar');
    const toggle = root.querySelector('.dmc-filter-toggle');
    const close = root.querySelector('.dmc-filter-close');
    const backdrop = root.querySelector('.dmc-filter-backdrop');
    const sort = root.querySelector('.dmc-sort');
    const hiddenSort = root.querySelector('[data-dmc-sort-hidden]');

    let drawerHome = null;
    let backdropHome = null;
    let dragHandle = null;
    let observer = null;
    let requestController = null;

    const restoreDrawer = () => {
      if (drawerHome && drawer?.parentNode === document.body) {
        drawerHome.parent.insertBefore(drawer, drawerHome.next && drawerHome.next.parentNode === drawerHome.parent ? drawerHome.next : null);
      }
      if (backdropHome && backdrop?.parentNode === document.body) {
        backdropHome.parent.insertBefore(backdrop, backdropHome.next && backdropHome.next.parentNode === backdropHome.parent ? backdropHome.next : null);
      }
      drawer?.classList.remove('dmc-sidebar-portal');
      backdrop?.classList.remove('dmc-backdrop-portal');
      dragHandle?.remove();
      dragHandle = null;
      document.body.classList.remove('dmc-filter-drawer-active');
      root.classList.remove('filters-open');
      toggle?.setAttribute('aria-expanded', 'false');
    };

    const stopObserver = () => {
      observer?.disconnect();
      observer = null;
    };

    const cleanup = () => {
      stopObserver();
      requestController?.abort();
      listenerController.abort();
      document.documentElement.style.overflow = '';
      restoreDrawer();
      delete root.dataset.dmcReady;
      delete root.dmcCleanup;
    };
    root.dmcCleanup = cleanup;

    const closeDrawer = () => {
      root.classList.remove('filters-open');
      toggle?.setAttribute('aria-expanded', 'false');
      document.documentElement.style.overflow = '';
      restoreDrawer();
      toggle?.focus({ preventScroll: true });
    };

    const openDrawer = () => {
      if (!drawer || !backdrop) return;
      drawerHome = { parent: drawer.parentNode, next: drawer.nextSibling };
      backdropHome = { parent: backdrop.parentNode, next: backdrop.nextSibling };
      document.body.appendChild(backdrop);
      document.body.appendChild(drawer);
      drawer.classList.add('dmc-sidebar-portal');
      backdrop.classList.add('dmc-backdrop-portal');
      document.body.classList.add('dmc-filter-drawer-active');
      root.classList.add('filters-open');
      toggle?.setAttribute('aria-expanded', 'true');
      document.documentElement.style.overflow = 'hidden';

      dragHandle = document.createElement('button');
      dragHandle.type = 'button';
      dragHandle.className = 'dmc-drag-dismiss';
      dragHandle.setAttribute('aria-label', 'Drag left or tap to close filters');
      drawer.appendChild(dragHandle);

      let startX = 0;
      let lastX = 0;
      dragHandle.addEventListener('pointerdown', event => {
        startX = event.clientX;
        lastX = startX;
        dragHandle.setPointerCapture?.(event.pointerId);
      }, listenerOptions);
      dragHandle.addEventListener('pointermove', event => {
        if (!startX) return;
        lastX = event.clientX;
      }, listenerOptions);
      dragHandle.addEventListener('pointerup', () => {
        if (startX - lastX > 35) closeDrawer();
        startX = 0;
      }, listenerOptions);
      dragHandle.addEventListener('click', closeDrawer, listenerOptions);
      close?.focus({ preventScroll: true });
    };

    toggle?.addEventListener('click', openDrawer, listenerOptions);
    close?.addEventListener('click', closeDrawer, listenerOptions);
    backdrop?.addEventListener('click', closeDrawer, listenerOptions);
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && root.classList.contains('filters-open')) closeDrawer();
    }, listenerOptions);

    sort?.addEventListener('change', () => {
      if (hiddenSort) hiddenSort.value = sort.value;
      form?.requestSubmit();
    }, listenerOptions);

    form?.querySelectorAll('input[type="checkbox"]').forEach(input => {
      input.addEventListener('change', () => form.requestSubmit(), listenerOptions);
    });

    form?.querySelectorAll('[data-dmc-filter-search]').forEach(search => {
      search.addEventListener('input', () => {
        const term = search.value.toLocaleLowerCase();
        search.closest('.dmc-filter-options')?.querySelectorAll('.dmc-filter-option').forEach(option => {
          option.hidden = !option.textContent.toLocaleLowerCase().includes(term);
        });
      }, listenerOptions);
    });

    if (root.dataset.dmcInfiniteEnabled !== 'true') return;

    const grid = root.querySelector('[data-dmc-product-grid]');
    const status = root.querySelector('[data-dmc-infinite-status]');
    const statusText = root.querySelector('[data-dmc-status-text]');
    const retryButton = root.querySelector('[data-dmc-infinite-retry]');
    const nextAnchor = root.querySelector('[data-dmc-infinite-next]');
    if (!grid || !status || !nextAnchor) return;

    let nextUrl = nextAnchor.getAttribute('href') || '';
    let loading = false;
    let finished = !nextUrl;
    let appendedCount = 0;

    const loadingText = root.dataset.dmcLoadingText || '';
    const errorText = root.dataset.dmcErrorText || '';
    const endText = root.dataset.dmcEndText || '';

    const setStatus = (message, showSpinner = false) => {
      if (statusText) statusText.textContent = message;
      const spinner = status.querySelector('.dmc-infinite-spinner');
      if (showSpinner && !spinner) {
        const element = document.createElement('span');
        element.className = 'dmc-infinite-spinner';
        element.setAttribute('aria-hidden', 'true');
        status.prepend(element);
      } else if (!showSpinner && spinner) {
        spinner.remove();
      }
    };

    const getProductKey = element => {
      const link = element.querySelector('a[href*="/products/"]');
      if (!link) return '';
      try {
        const url = new URL(link.href, window.location.origin);
        return url.pathname.replace(/\/$/, '');
      } catch (_) {
        return link.getAttribute('href') || '';
      }
    };

    const existingKeys = new Set(
      Array.from(grid.children).map(getProductKey).filter(Boolean)
    );

    const showRetry = () => {
      if (retryButton) retryButton.hidden = false;
    };

    const hideRetry = () => {
      if (retryButton) retryButton.hidden = true;
    };

    const finish = () => {
      finished = true;
      nextUrl = '';
      stopObserver();
      hideRetry();
      setStatus(endText, false);
    };

    const loadNextPage = async () => {
      if (loading || finished || !nextUrl) return;
      loading = true;
      hideRetry();
      setStatus(loadingText, true);

      requestController = new AbortController();
      let pagesScanned = 0;
      const maxPagesPerPass = 5;

      try {
        while (nextUrl && pagesScanned < maxPagesPerPass) {
          const requestedUrl = new URL(nextUrl, window.location.origin);
          const response = await fetch(requestedUrl.href, {
            method: 'GET',
            credentials: 'same-origin',
            headers: {
              Accept: 'text/html',
              'X-Requested-With': 'XMLHttpRequest'
            },
            signal: requestController.signal
          });

          if (!response.ok) throw new Error('Collection page request failed: ' + response.status);

          const html = await response.text();
          const parsed = new DOMParser().parseFromString(html, 'text/html');
          const fetchedRoot = parsed.getElementById(root.id);
          const fetchedGrid = fetchedRoot?.querySelector('[data-dmc-product-grid]');
          const fetchedNext = fetchedRoot?.querySelector('[data-dmc-infinite-next]');
          if (!fetchedGrid) throw new Error('Could not find the next product grid in the response.');

          const fragment = document.createDocumentFragment();
          let addedThisPage = 0;
          Array.from(fetchedGrid.children).forEach(item => {
            const key = getProductKey(item);
            if (key && existingKeys.has(key)) return;
            if (key) existingKeys.add(key);
            const clone = document.importNode(item, true);
            clone.style.setProperty('--dmc-item-index', String(Math.min(appendedCount++, 8)));
            fragment.appendChild(clone);
            addedThisPage += 1;
          });

          if (addedThisPage > 0) grid.appendChild(fragment);
          nextUrl = fetchedNext?.getAttribute('href') || '';
          pagesScanned += 1;

          if (!nextUrl) {
            finish();
            break;
          }
          /* Continue past pages containing only unavailable products. */
          if (addedThisPage > 0) {
            nextAnchor.href = nextUrl;
            setStatus(loadingText, false);
            if (observer && sentinel) observer.observe(sentinel);
            break;
          }
        }

        if (!finished && !nextUrl) finish();
        else if (!finished && pagesScanned >= maxPagesPerPass) {
          nextAnchor.href = nextUrl;
          setStatus(loadingText, false);
          if (observer && sentinel) observer.observe(sentinel);
        }

        if (window.DrogoProductSeries?.init) window.DrogoProductSeries.init(root);
      } catch (error) {
        if (error.name !== 'AbortError') {
          console.error('[Drogo collection] Infinite scroll could not load products:', error);
          setStatus(errorText, false);
          showRetry();
        }
      } finally {
        loading = false;
        requestController = null;
      }
    };

    const sentinel = document.createElement('div');
    sentinel.className = 'dmc-infinite-sentinel';
    sentinel.setAttribute('aria-hidden', 'true');
    sentinel.style.cssText = 'width:100%;height:1px;pointer-events:none;';
    status.before(sentinel);

    retryButton?.addEventListener('click', loadNextPage, listenerOptions);

    if (finished) {
      finish();
    } else if ('IntersectionObserver' in window) {
      observer = new IntersectionObserver(entries => {
        if (entries.some(entry => entry.isIntersecting)) {
          observer?.unobserve(sentinel);
          loadNextPage();
        }
      }, {
        root: null,
        rootMargin: '850px 0px',
        threshold: 0
      });
      observer.observe(sentinel);
    } else {
      setStatus(errorText, false);
      showRetry();
    }
  }

  function initializeWithin(scope) {
    if (!scope) return;
    if (scope.matches?.(ROOT_SELECTOR)) initializeRoot(scope);
    scope.querySelectorAll?.(ROOT_SELECTOR).forEach(initializeRoot);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => initializeWithin(document), { once: true });
  } else {
    initializeWithin(document);
  }

  document.addEventListener('shopify:section:load', event => initializeWithin(event.target));
  document.addEventListener('shopify:section:unload', event => {
    const scope = event.target;
    const root = scope.matches?.(ROOT_SELECTOR) ? scope : scope.querySelector?.(ROOT_SELECTOR);
    root?.dmcCleanup?.();
  });
})();
