import { Component } from '@theme/component';

/**
 * Announcement bar with vertical, bottom-to-top rotating messages.
 *
 * @typedef {object} Refs
 * @property {HTMLElement[]} [slides]
 * @extends {Component<Refs>}
 */
export class AnnouncementBar extends Component {
  #current = 0;
  #interval;
  #exitTimer;

  connectedCallback() {
    super.connectedCallback();

    this.#slides = this.refs.slides ?? [];
    if (!this.#slides.length) return;

    const initiallyActive = this.#slides.findIndex((slide) => slide.classList.contains('is-active'));
    this.#current = initiallyActive >= 0 ? initiallyActive : 0;
    this.#slides.forEach((slide, index) => {
      slide.classList.toggle('is-active', index === this.#current);
      slide.setAttribute('aria-hidden', String(index !== this.#current));
    });

    this.addEventListener('mouseenter', this.#handleMouseEnter);
    this.addEventListener('mouseleave', this.#handleMouseLeave);
    document.addEventListener('visibilitychange', this.#handleVisibilityChange);
    this.play();
  }

  disconnectedCallback() {
    super.disconnectedCallback?.();
    this.suspend();
    clearTimeout(this.#exitTimer);
    this.removeEventListener('mouseenter', this.#handleMouseEnter);
    this.removeEventListener('mouseleave', this.#handleMouseLeave);
    document.removeEventListener('visibilitychange', this.#handleVisibilityChange);
  }

  get #slides() {
    return this.__announcementSlides ?? [];
  }

  set #slides(value) {
    this.__announcementSlides = value;
  }

  get autoplayInterval() {
    const seconds = Number.parseFloat(this.getAttribute('autoplay'));
    return Number.isFinite(seconds) && seconds > 0 ? seconds * 1000 : 0;
  }

  get autoplay() {
    return this.autoplayInterval > 0 && this.#slides.length > 1;
  }

  next() {
    this.#goTo(this.#current + 1);
  }

  previous() {
    this.#goTo(this.#current - 1);
  }

  #goTo(index) {
    const total = this.#slides.length;
    if (total < 2) return;

    const nextIndex = (index + total) % total;
    if (nextIndex === this.#current) return;

    const currentSlide = this.#slides[this.#current];
    const nextSlide = this.#slides[nextIndex];

    clearTimeout(this.#exitTimer);
    this.#slides.forEach((slide) => slide.classList.remove('is-exiting'));
    currentSlide.classList.remove('is-active');
    currentSlide.classList.add('is-exiting');
    currentSlide.setAttribute('aria-hidden', 'true');

    nextSlide.classList.add('is-active');
    nextSlide.setAttribute('aria-hidden', 'false');
    this.#current = nextIndex;

    const duration = Number.parseInt(
      getComputedStyle(this).getPropertyValue('--announcement-duration'),
      10
    ) || 500;

    this.#exitTimer = window.setTimeout(() => {
      currentSlide.classList.remove('is-exiting');
    }, duration + 30);
  }

  play() {
    this.suspend();
    if (!this.autoplay || document.hidden) return;

    this.#interval = window.setInterval(() => {
      this.next();
    }, this.autoplayInterval);
  }

  suspend() {
    if (this.#interval) window.clearInterval(this.#interval);
    this.#interval = undefined;
  }

  #handleMouseEnter = () => {
    if (this.dataset.pauseOnHover === 'true') this.suspend();
  };

  #handleMouseLeave = () => {
    if (this.dataset.pauseOnHover === 'true') this.play();
  };

  #handleVisibilityChange = () => {
    if (document.hidden) this.suspend();
    else this.play();
  };
}

if (!customElements.get('announcement-bar-component')) {
  customElements.define('announcement-bar-component', AnnouncementBar);
}
