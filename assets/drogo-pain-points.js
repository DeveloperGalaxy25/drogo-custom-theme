(() => {
  if (window.DrogoPainPointsController) return;
  window.DrogoPainPointsController = true;

  const initSection = (root) => {
    if (!root || root.dataset.dppInitialized === 'true') return;
    root.dataset.dppInitialized = 'true';

    const desktopItems = [...root.querySelectorAll('[data-dpp-item]')];
    const desktopStages = [...root.querySelectorAll('[data-dpp-stage]')];
    const mobileItems = [...root.querySelectorAll('[data-dpp-mobile-item]')];
    let activeIndex = Math.max(0, desktopItems.findIndex(item => item.classList.contains('is-active')));

    const activateDesktop = (index) => {
      if (!desktopItems.length) return;
      activeIndex = (index + desktopItems.length) % desktopItems.length;
      desktopItems.forEach((item, i) => {
        const active = i === activeIndex;
        item.classList.toggle('is-active', active);
        item.querySelector('.drogo-pain-points__trigger')?.setAttribute('aria-expanded', String(active));
        const content = item.querySelector('.drogo-pain-points__content');
        if (content) content.hidden = !active;
      });
      desktopStages.forEach((stage, i) => {
        const active = i === activeIndex;
        stage.classList.toggle('is-active', active);
        stage.setAttribute('aria-hidden', String(!active));
      });
    };

    desktopItems.forEach((item, index) => {
      item.querySelector('.drogo-pain-points__trigger')?.addEventListener('click', () => activateDesktop(index));
    });
    root.querySelector('[data-dpp-prev]')?.addEventListener('click', () => activateDesktop(activeIndex - 1));
    root.querySelector('[data-dpp-next]')?.addEventListener('click', () => activateDesktop(activeIndex + 1));

    mobileItems.forEach((item) => {
      const trigger = item.querySelector('.drogo-pain-points__mobile-trigger');
      const content = item.querySelector('.drogo-pain-points__mobile-content');
      trigger?.addEventListener('click', () => {
        const shouldOpen = !item.classList.contains('is-active');
        mobileItems.forEach((other) => {
          other.classList.remove('is-active');
          other.querySelector('.drogo-pain-points__mobile-trigger')?.setAttribute('aria-expanded', 'false');
          const otherContent = other.querySelector('.drogo-pain-points__mobile-content');
          if (otherContent) otherContent.hidden = true;
        });
        if (shouldOpen) {
          item.classList.add('is-active');
          trigger.setAttribute('aria-expanded', 'true');
          if (content) content.hidden = false;
        }
      });
    });

    activateDesktop(activeIndex);
  };

  const initAll = (scope = document) => {
    scope.querySelectorAll('[data-drogo-pain-points]').forEach(initSection);
    if (scope.matches?.('[data-drogo-pain-points]')) initSection(scope);
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => initAll());
  } else {
    initAll();
  }

  document.addEventListener('shopify:section:load', (event) => initAll(event.target));
  document.addEventListener('shopify:section:unload', (event) => {
    event.target.querySelectorAll?.('[data-drogo-pain-points]').forEach(root => {
      delete root.dataset.dppInitialized;
    });
  });
})();