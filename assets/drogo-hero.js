/**
 * Drogo Hero — dependency-free, accessible carousel controller.
 * Uses the theme's existing section and supports Theme Editor reloads.
 */
(() => {
  const selector = '.drogo-hero';

  class DrogoHero {
    constructor(section) {
      if (section.dataset.drogoHeroReady === 'true') return;
      section.dataset.drogoHeroReady = 'true';
      section.drogoHeroInstance = this;
      this.section = section;
      this.track = section.querySelector('.drogo-hero__track');
      this.slides = Array.from(section.querySelectorAll('.drogo-hero__slide'));
      this.dots = Array.from(section.querySelectorAll('.drogo-hero__dot'));
      this.prevBtn = section.querySelector('.drogo-hero__arrow--prev');
      this.nextBtn = section.querySelector('.drogo-hero__arrow--next');
      this.total = this.slides.length;
      this.current = Math.max(0, this.slides.findIndex((slide) => slide.classList.contains('is-active')));
      this.timer = null;
      this.startX = null;
      this.pointerId = null;
      this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      this.autoplay = this.track?.dataset.autoplay === 'true' && !this.reducedMotion;
      this.loop = this.track?.dataset.loop === 'true';
      this.speed = Math.max(2500, Number.parseInt(this.track?.dataset.speed, 10) || 5000);
      this.bind();
      this.update(this.current);
      if (this.autoplay && this.total > 1) this.startTimer();

      if ('IntersectionObserver' in window) {
        this.observer = new IntersectionObserver(([entry]) => {
          if (!entry.isIntersecting) this.stopTimer();
          else if (this.autoplay && !this.isPaused) this.startTimer();
        }, { threshold: 0.15 });
        this.observer.observe(section);
      }
    }

    update(index) {
      if (!this.total) return;
      if (this.loop) index = (index + this.total) % this.total;
      else index = Math.max(0, Math.min(index, this.total - 1));
      this.current = index;
      this.slides.forEach((slide, i) => {
        const active = i === index;
        slide.classList.toggle('is-active', active);
        slide.setAttribute('aria-hidden', String(!active));
      });
      this.dots.forEach((dot, i) => {
        const active = i === index;
        dot.classList.toggle('is-active', active);
        dot.setAttribute('aria-pressed', String(active));
        dot.removeAttribute('tabindex');
      });
    }

    next() {
      if (!this.loop && this.current >= this.total - 1) return;
      this.update(this.current + 1);
    }

    previous() {
      if (!this.loop && this.current <= 0) return;
      this.update(this.current - 1);
    }

    startTimer() {
      this.stopTimer();
      if (!this.autoplay || this.total < 2 || this.isPaused) return;
      this.timer = window.setInterval(() => this.next(), this.speed);
    }

    stopTimer() {
      if (this.timer) window.clearInterval(this.timer);
      this.timer = null;
    }

    restartTimer() {
      if (this.autoplay) this.startTimer();
    }

    bind() {
      this.prevBtn?.addEventListener('click', () => { this.previous(); this.restartTimer(); });
      this.nextBtn?.addEventListener('click', () => { this.next(); this.restartTimer(); });
      this.dots.forEach((dot, index) => {
        dot.addEventListener('click', () => { this.update(index); this.restartTimer(); });
      });

      this.section.addEventListener('mouseenter', () => {
        this.isPaused = true;
        this.stopTimer();
      });
      this.section.addEventListener('mouseleave', () => {
        this.isPaused = false;
        this.restartTimer();
      });
      this.section.addEventListener('focusin', () => {
        this.isPaused = true;
        this.stopTimer();
      });
      this.section.addEventListener('focusout', (event) => {
        if (!this.section.contains(event.relatedTarget)) {
          this.isPaused = false;
          this.restartTimer();
        }
      });

      this.track?.addEventListener('pointerdown', (event) => {
        if (event.pointerType === 'mouse' && event.button !== 0) return;
        this.startX = event.clientX;
        this.pointerId = event.pointerId;
      }, { passive: true });
      this.track?.addEventListener('pointerup', (event) => {
        if (this.startX === null || event.pointerId !== this.pointerId) return;
        const delta = event.clientX - this.startX;
        this.startX = null;
        this.pointerId = null;
        if (Math.abs(delta) > 45) delta < 0 ? this.next() : this.previous();
        this.restartTimer();
      }, { passive: true });
      this.track?.addEventListener('pointercancel', () => {
        this.startX = null;
        this.pointerId = null;
      }, { passive: true });

      this.section.addEventListener('keydown', (event) => {
        if (event.key === 'ArrowLeft') { this.previous(); this.restartTimer(); }
        if (event.key === 'ArrowRight') { this.next(); this.restartTimer(); }
      });
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) this.stopTimer();
        else this.restartTimer();
      });
    }

    destroy() {
      this.stopTimer();
      this.observer?.disconnect();
      delete this.section.dataset.drogoHeroReady;
      delete this.section.drogoHeroInstance;
    }
  }

  const init = (root = document) => {
    root.querySelectorAll(selector).forEach((section) => new DrogoHero(section));
  };

  init();
  document.addEventListener('shopify:section:load', (event) => init(event.target));
  document.addEventListener('shopify:section:unload', (event) => {
    const section = event.target.querySelector(selector);
    if (section && section.drogoHeroInstance) section.drogoHeroInstance.destroy();
  });
})();