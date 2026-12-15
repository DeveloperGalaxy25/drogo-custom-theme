/**
 * Keeps the custom Drogo header cart bubbles in sync with Shopify's cart.
 * The custom header renders its own bubble markup (not Horizon's <cart-icon>
 * component), so it must subscribe to the theme cart update event itself.
 */
(() => {
  if (window.__drogoCartBadgeSyncInitialized) return;
  window.__drogoCartBadgeSyncInitialized = true;

  let refreshRevision = 0;
  let refreshTimer = null;

  const renderCount = (itemCount) => {
    if (!Number.isInteger(itemCount) || itemCount < 0) return;
    document.querySelectorAll('.dch-cart').forEach((cartControl) => {
      const bubble = cartControl.querySelector('.cart-bubble');
      const count = cartControl.querySelector('[data-testid="cart-bubble"]');
      if (!bubble || !count) return;
      count.textContent = itemCount > 0 && itemCount < 100 ? String(itemCount) : '';
      count.classList.toggle('hidden', itemCount === 0);
      bubble.classList.toggle('visually-hidden', itemCount === 0);
      cartControl.classList.toggle('header-actions__cart-icon--has-cart', itemCount > 0);
      cartControl.setAttribute('aria-label', itemCount > 0 ? `Cart, ${itemCount} items` : 'Cart');
    });
  };

  const refreshCount = async () => {
    const revision = ++refreshRevision;
    try {
      const root = window.Shopify?.routes?.root || '/';
      const response = await fetch(`${root}cart.js`, {
        method: 'GET', credentials: 'same-origin', cache: 'no-store',
        headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' }
      });
      if (!response.ok) throw new Error(`Cart request failed (${response.status})`);
      const cart = await response.json();
      if (revision !== refreshRevision) return;
      renderCount(Number(cart.item_count));
    } catch (error) {
      console.warn('[drogo-cart-badge] Could not sync cart count:', error);
    }
  };

  document.addEventListener('shopify:cart:lines-update', (event) => {
    const waitForUpdate = event?.promise && typeof event.promise.then === 'function'
      ? Promise.resolve(event.promise).catch(() => undefined)
      : Promise.resolve();
    waitForUpdate.finally(() => {
      window.clearTimeout(refreshTimer);
      refreshTimer = window.setTimeout(refreshCount, 60);
    });
  });
  document.addEventListener('cart:updated', refreshCount);
  document.addEventListener('cart:refresh', refreshCount);

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', refreshCount, { once: true });
  } else {
    refreshCount();
  }
})();
