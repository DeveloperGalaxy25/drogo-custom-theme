(() => {
  if (window.__drogoOffersModalControllerInstalled) return;
  window.__drogoOffersModalControllerInstalled = true;

  const modalSelector = '[data-drogo-offers-modal]';
  const dragDismissDistance = 105;
  const fastSwipeDistance = 38;
  const fastSwipeVelocity = 0.62;

  let restoreFocusTo = null;
  let previousBodyOverflow = '';
  let activeDrag = null;
  let dismissTimer = null;

  const findDialog = () => document.querySelector(modalSelector);
  const breakpointFor = dialog => Number(dialog?.dataset.desktopBreakpoint || 990);
  const isDesktop = dialog => window.matchMedia(`(min-width: ${breakpointFor(dialog)}px)`).matches;
  const isBottomSheet = dialog => dialog?.dataset.presentation !== 'floating';

  function restorePageState(dialog) {
    if (!dialog) return;
    document.body.style.overflow = previousBodyOverflow;
    dialog.classList.remove('is-open', 'is-dragging', 'is-dismissing');
    dialog.querySelector('.drogo-offers-modal__panel')?.style.removeProperty('--offers-drag-y');
    if (dismissTimer) {
      window.clearTimeout(dismissTimer);
      dismissTimer = null;
    }
    activeDrag = null;
    if (restoreFocusTo && restoreFocusTo.isConnected && typeof restoreFocusTo.focus === 'function') {
      restoreFocusTo.focus({ preventScroll: true });
    }
    restoreFocusTo = null;
  }

  function openOffers(trigger) {
    const dialog = findDialog();

    if (!dialog) {
      console.warn('[Drogo Offers] Modal element not found. Check overlay-group.json and layout/theme.liquid.');
      return;
    }
    if (isDesktop(dialog) || dialog.open) return;

    if (!(dialog instanceof HTMLDialogElement) || typeof dialog.showModal !== 'function') {
      console.error('[Drogo Offers] Offers modal must use a native <dialog> element.');
      return;
    }

    restoreFocusTo = trigger || document.activeElement;
    previousBodyOverflow = document.body.style.overflow;
    dialog.classList.remove('is-dismissing', 'is-dragging');
    dialog.showModal();
    document.body.style.overflow = 'hidden';

    requestAnimationFrame(() => {
      dialog.classList.add('is-open');
      dialog.querySelector('.drogo-offers-modal__panel')?.focus({ preventScroll: true });
    });
  }

  function closeOffers(dialog, animate = false) {
    if (!dialog?.open) return;

    if (animate && isBottomSheet(dialog)) {
      if (dialog.classList.contains('is-dismissing')) return;
      dialog.classList.remove('is-dragging');
      dialog.querySelector('.drogo-offers-modal__panel')?.style.removeProperty('--offers-drag-y');
      dialog.classList.add('is-dismissing');

      const finish = () => {
        if (!dialog.open) return;
        dialog.close();
        restorePageState(dialog);
      };
      const panel = dialog.querySelector('.drogo-offers-modal__panel');
      panel?.addEventListener('transitionend', event => {
        if (event.target === panel && event.propertyName === 'transform') finish();
      }, { once: true });
      dismissTimer = window.setTimeout(finish, Math.max(180, Number(dialog.dataset.animationDuration || 300) + 80));
      return;
    }

    dialog.close();
    restorePageState(dialog);
  }

  function startDrag(event, handle) {
    const dialog = handle.closest(modalSelector);
    if (!dialog?.open || !isBottomSheet(dialog) || dialog.classList.contains('is-dismissing')) return;
    if (event.button !== undefined && event.button !== 0) return;

    const panel = dialog.querySelector('.drogo-offers-modal__panel');
    if (!panel) return;

    event.preventDefault();
    activeDrag = {
      dialog, panel, handle, pointerId: event.pointerId,
      startY: event.clientY, lastY: event.clientY,
      startTime: performance.now(), lastTime: performance.now(),
      delta: 0, velocity: 0
    };
    dialog.classList.add('is-dragging');
    try { handle.setPointerCapture(event.pointerId); } catch (_) {}
  }

  function moveDrag(event) {
    if (!activeDrag || event.pointerId !== activeDrag.pointerId) return;
    const now = performance.now();
    const delta = Math.max(0, event.clientY - activeDrag.startY);
    const elapsed = Math.max(1, now - activeDrag.lastTime);
    activeDrag.velocity = (event.clientY - activeDrag.lastY) / elapsed;
    activeDrag.lastY = event.clientY;
    activeDrag.lastTime = now;
    activeDrag.delta = delta;
    activeDrag.panel.style.setProperty('--offers-drag-y', `${delta}px`);
  }

  function endDrag(event, cancelled = false) {
    if (!activeDrag || (event && event.pointerId !== activeDrag.pointerId)) return;
    const drag = activeDrag;
    activeDrag = null;

    try {
      if (drag.handle.hasPointerCapture(drag.pointerId)) drag.handle.releasePointerCapture(drag.pointerId);
    } catch (_) {}

    const shouldDismiss = !cancelled && (
      drag.delta >= dragDismissDistance ||
      (drag.delta >= fastSwipeDistance && drag.velocity >= fastSwipeVelocity)
    );

    if (shouldDismiss) {
      closeOffers(drag.dialog, true);
    } else {
      drag.dialog.classList.remove('is-dragging');
      drag.panel.style.removeProperty('--offers-drag-y');
    }
  }

  document.addEventListener('pointerdown', event => {
    const target = event.target instanceof Element ? event.target : event.target?.parentElement;
    const handle = target?.closest('[data-offers-drag-handle]');
    if (handle) startDrag(event, handle);
  }, { passive: false });

  document.addEventListener('pointermove', moveDrag, { passive: true });
  document.addEventListener('pointerup', event => endDrag(event), { passive: true });
  document.addEventListener('pointercancel', event => endDrag(event, true), { passive: true });

  document.addEventListener('click', event => {
    const target = event.target instanceof Element ? event.target : event.target?.parentElement;
    if (!target) return;

    const trigger = target.closest('[data-drogo-offers-open]');
    if (trigger) {
      event.preventDefault();
      openOffers(trigger);
      return;
    }

    const dialog = findDialog();
    if (!dialog?.open) return;

    const closeButton = target.closest('[data-offers-close]');
    if (closeButton && dialog.contains(closeButton)) {
      event.preventDefault();
      closeOffers(dialog);
      return;
    }

    if (target === dialog) closeOffers(dialog);
  });

  document.addEventListener('close', event => {
    if (event.target?.matches?.(modalSelector)) restorePageState(event.target);
  }, true);

  window.addEventListener('resize', () => {
    const dialog = findDialog();
    if (dialog?.open && isDesktop(dialog)) closeOffers(dialog);
  });
})();