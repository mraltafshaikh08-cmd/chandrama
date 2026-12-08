/* ============================================================
   CHANDRAMA — interaction layer
   GSAP + ScrollTrigger choreography, Lenis smooth scroll,
   preloader, laptop dive, horizontal gallery, counters, form.
   ============================================================ */

import './style.css';
import './styles/base.css';
import './styles/hero.css';
import './styles/sections.css';
import './styles/responsive.css';

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

const root = document.documentElement;
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (selector, context = document) => context.querySelector(selector);
const $$ = (selector, context = document) => Array.from(context.querySelectorAll(selector));

// Always open on the cinematic first frame. Without this, a browser-restored
// scroll position fights Lenis and the page drifts after reload.
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
if (!window.location.hash) window.scrollTo(0, 0);

const state = {
  lenis: null,
  closeMenu: null,
};

let preloaderWatchdog = 0;
let siteRevealed = false;

gsap.registerPlugin(ScrollTrigger);

/* ------------------------------------------------------------
   Small helpers
   ------------------------------------------------------------ */
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function markPreloaderDone() {
  if (preloaderWatchdog) {
    window.clearTimeout(preloaderWatchdog);
    preloaderWatchdog = 0;
  }
  const pre = $('#preloader');
  if (pre) {
    pre.dataset.done = 'true';
    pre.style.display = 'none';
  }
}

function activateHeader() {
  $('#siteHeader')?.classList.add('is-active');
}

function setYear() {
  const year = $('#year');
  if (year) year.textContent = String(new Date().getFullYear());
}

/* ------------------------------------------------------------
   Header state
   ------------------------------------------------------------ */
function initHeader() {
  const header = $('#siteHeader');
  if (!header) return;

  const update = () => {
    header.classList.toggle('is-solid', window.scrollY > 28);
  };

  window.addEventListener('scroll', update, { passive: true });
  update();
}

/* ------------------------------------------------------------
   Navigation overlay
   ------------------------------------------------------------ */
function initMenu() {
  const overlay = $('#menuOverlay');
  const toggle = $('#menuToggle');
  const closeBtn = $('#menuClose');
  if (!overlay || !toggle) return;

  let isOpen = false;
  let lastFocused = null;
  overlay.inert = true;

  const focusables = () =>
    $$('a[href], button:not([disabled])', overlay).filter((el) => el.offsetParent !== null);

  function openMenu() {
    if (isOpen) return;
    isOpen = true;
    lastFocused = document.activeElement;
    overlay.inert = false;
    overlay.setAttribute('aria-hidden', 'false');
    overlay.classList.add('is-open');
    toggle.setAttribute('aria-expanded', 'true');
    document.body.classList.add('is-locked');
    state.lenis?.stop();
    window.setTimeout(() => closeBtn?.focus({ preventScroll: true }), 80);
  }

  function closeMenu({ restoreFocus = true } = {}) {
    if (!isOpen) return;
    isOpen = false;
    overlay.classList.remove('is-open');
    overlay.setAttribute('aria-hidden', 'true');
    overlay.inert = true;
    toggle.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('is-locked');
    state.lenis?.start();
    if (restoreFocus && lastFocused instanceof HTMLElement) {
      lastFocused.focus({ preventScroll: true });
    }
  }

  toggle.addEventListener('click', openMenu);
  closeBtn?.addEventListener('click', () => closeMenu());

  overlay.addEventListener('click', (event) => {
    if (event.target === overlay || event.target.classList.contains('menu-overlay__veil')) {
      closeMenu();
    }
  });

  document.addEventListener('keydown', (event) => {
    if (!isOpen) return;

    if (event.key === 'Escape') {
      event.preventDefault();
      closeMenu();
      return;
    }

    if (event.key !== 'Tab') return;
    const items = focusables();
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  state.closeMenu = () => closeMenu({ restoreFocus: false });
}

/* ------------------------------------------------------------
   Anchor navigation (Lenis aware)
   ------------------------------------------------------------ */
function initAnchors() {
  $$('a[href^="#"]').forEach((link) => {
    const href = link.getAttribute('href');
    if (!href || href === '#') return;

    link.addEventListener('click', (event) => {
      const target = document.querySelector(href);
      if (!target) return;
      event.preventDefault();

      state.closeMenu?.();

      if (state.lenis) {
        state.lenis.scrollTo(target, {
          offset: href === '#top' ? 0 : -Math.min(78, window.innerHeight * 0.09),
          duration: 1.25,
        });
      } else {
        target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      }

      if (href !== '#top') {
        target.setAttribute('tabindex', '-1');
        target.focus({ preventScroll: true });
      }
    });
  });
}

/* ------------------------------------------------------------
   Active section spy
   ------------------------------------------------------------ */
function initNavSpy() {
  const links = $$('[data-nav-link]');
  if (!links.length || !('IntersectionObserver' in window)) return;

  const map = new Map();
  links.forEach((link) => map.set(link.getAttribute('href'), link));

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const id = `#${entry.target.id}`;
        links.forEach((link) => link.classList.toggle('is-active', link.getAttribute('href') === id));
      });
    },
    { rootMargin: '-42% 0px -52% 0px', threshold: 0 }
  );

  ['about', 'projects', 'numbers', 'contact'].forEach((id) => {
    const section = document.getElementById(id);
    if (section) observer.observe(section);
  });

  // Clear when back at the very top.
  window.addEventListener(
    'scroll',
    () => {
      if (window.scrollY < 60) links.forEach((link) => link.classList.remove('is-active'));
    },
    { passive: true }
  );
}

/* ------------------------------------------------------------
   Enquiry form — validated, elegantly optimistic
   NOTE: There is no backend wired up. On success the form
   presents its confirmation state; connect `submitEnquiry`
   to a real endpoint (or mail service) for production.
   ------------------------------------------------------------ */
function initForm() {
  const form = $('#enquiryForm');
  if (!form) return;

  const button = $('#submitBtn');
  const label = $('.btn__label', button);
  const success = $('#formSuccess');
  const successName = $('#successName');
  const sendAnother = $('#sendAnother');

  const fields = {
    name: {
      input: $('#name'),
      error: $('#nameError'),
      validate(value) {
        if (value.trim().length < 2) return 'Please tell us your name.';
        if (value.trim().length > 80) return 'That name is a little long.';
        return '';
      },
    },
    phone: {
      input: $('#phone'),
      error: $('#phoneError'),
      validate(value) {
        const digits = value.replace(/\D/g, '');
        if (digits.length < 10 || digits.length > 15) return 'Enter a valid phone number.';
        if (!/^[+]?[\d\s().-]+$/.test(value.trim())) return 'Use digits, spaces or + only.';
        return '';
      },
    },
    email: {
      input: $('#email'),
      error: $('#emailError'),
      validate(value) {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim())) return 'Enter a valid email address.';
        return '';
      },
    },
  };

  function setError(field, message) {
    const row = field.input.closest('.field');
    field.error.textContent = message;
    row?.classList.toggle('is-invalid', Boolean(message));
    field.input.setAttribute('aria-invalid', message ? 'true' : 'false');
  }

  function validateField(field) {
    const message = field.validate(field.input.value);
    setError(field, message);
    return !message;
  }

  Object.values(fields).forEach((field) => {
    field.input.addEventListener('input', () => {
      if (field.input.closest('.field')?.classList.contains('is-invalid')) validateField(field);
    });
    field.input.addEventListener('blur', () => {
      if (field.input.value.trim()) validateField(field);
    });
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const results = Object.values(fields).map(validateField);
    const firstInvalid = Object.values(fields).find(
      (field) => field.input.getAttribute('aria-invalid') === 'true'
    );

    if (results.includes(false)) {
      firstInvalid?.input.focus();
      return;
    }

    if (button?.disabled) return;
    if (button) {
      button.disabled = true;
      button.setAttribute('aria-busy', 'true');
      if (label) label.textContent = 'Sending';
    }

    // Stand-in for the real submission. Replace with fetch().
    window.setTimeout(() => {
      const firstName = fields.name.input.value.trim().split(/\s+/)[0];
      if (successName) successName.textContent = firstName || 'friend';
      form.hidden = true;
      if (success) {
        success.hidden = false;
        success.setAttribute('tabindex', '-1');
        success.focus({ preventScroll: true });
      }
      if (button) {
        button.disabled = false;
        button.removeAttribute('aria-busy');
        if (label) label.textContent = 'Send enquiry';
      }
    }, 850);
  });

  sendAnother?.addEventListener('click', () => {
    form.reset();
    Object.values(fields).forEach((field) => setError(field, ''));
    if (success) success.hidden = true;
    form.hidden = false;
    fields.name.input.focus({ preventScroll: true });
  });
}

/* ------------------------------------------------------------
   Video orchestration
   ------------------------------------------------------------ */
const videos = {
  ambience: null,
  screen: null,
  portal: null,
};

function initVideos() {
  videos.ambience = $('#ambienceVideo');
  videos.screen = $('#screenVideo');
  videos.portal = $('#portalVideo');

  [videos.ambience, videos.screen, videos.portal].forEach((video) => {
    if (!video) return;
    video.muted = true;
    video.playsInline = true;
    video.addEventListener('contextmenu', (event) => event.preventDefault());
  });
}

function playVideo(video) {
  if (!video) return;
  const attempt = video.play();
  if (attempt && typeof attempt.catch === 'function') attempt.catch(() => {});
}

function playHeroVideos() {
  playVideo(videos.ambience);
  playVideo(videos.screen);
}

function pauseHeroVideos() {
  videos.ambience?.pause();
  videos.screen?.pause();
  videos.portal?.pause();
}

function ensurePortalPlaying() {
  const portal = videos.portal;
  const screen = videos.screen;
  if (!portal || !screen || portal.readyState < 2) return;

  if (portal.paused) {
    const duration = screen.duration;
    if (duration && Number.isFinite(duration)) {
      portal.currentTime = screen.currentTime % duration;
    }
    playVideo(portal);
  }
}

function pausePortal() {
  if (videos.portal && !videos.portal.paused) videos.portal.pause();
}

function syncPortalTime() {
  const { portal, screen } = videos;
  if (!portal || !screen) return;
  if (portal.paused || screen.paused) return;
  const duration = screen.duration;
  if (!duration || !Number.isFinite(duration)) return;
  const target = screen.currentTime % duration;
  if (Math.abs(portal.currentTime - target) > 0.24) portal.currentTime = target;
}

/* ------------------------------------------------------------
   Hero — open the laptop, dive through the screen
   ------------------------------------------------------------ */
function diveScale() {
  const screen = $('#laptopScreen');
  if (!screen) return 2.2;
  const cover = Math.max(
    window.innerWidth / Math.max(screen.offsetWidth, 1),
    window.innerHeight / Math.max(screen.offsetHeight, 1)
  );
  return cover * 1.24;
}

function initHero() {
  const stage = $('#heroStage');
  const lid = $('#laptopLid');
  const tilt = $('.laptop-tilt');
  const laptop = $('#laptop');
  const laptopScene = $('#laptopScene');
  const screenUi = $('#screenUi');
  const glare = $('#screenGlare');
  const media = $('.hero__media');
  const portal = $('#heroPortal');
  const portalVideo = $('#portalVideo');
  const flash = $('#heroFlash');
  const hud = $('#heroHud');
  const cue = $('#heroCue');
  const cueEnd = $('#heroCueEnd');
  const lines = $$('[data-hero-line]');
  const eyebrow = $('.hero__eyebrow');
  const lede = $('.hero__lede');
  const actions = $('.hero__actions');
  const meta = $('.hero__meta');

  if (!stage || !lid || !tilt) return;

  gsap.set(laptopScene, { opacity: 0, y: 48 });
  gsap.set(lid, { rotateX: -97, transformOrigin: '50% 100%' });
  gsap.set(tilt, { rotateX: 9, scale: 1 });
  gsap.set(hud, { opacity: 0 });
  gsap.set(cueEnd, { opacity: 0 });
  gsap.set(glare, { xPercent: -160, x: 0, rotation: 14 });
  gsap.set(portalVideo, { scale: 1.18 });
  gsap.set(lines, { yPercent: 112, y: 0 });
  gsap.set([eyebrow, lede, actions, meta], { opacity: 0, y: 22 });

  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: stage,
      start: 'top top',
      end: () => `+=${Math.round(window.innerHeight * 3)}`,
      scrub: 0.75,
      pin: true,
      pinSpacing: true,
      anticipatePin: 1,
      invalidateOnRefresh: true,
      onUpdate(self) {
        const progress = self.progress;
        if (progress > 0.5) ensurePortalPlaying();
        else if (progress < 0.42) pausePortal();
      },
    },
  });

  tl
    /* Architectural frame fades in, first cue hands over */
    .to(hud, { opacity: 1, duration: 0.05, ease: 'power1.out' }, 0)
    .to(cue, { opacity: 0, duration: 0.05 }, 0.07)

    /* The lid swings open */
    .to(lid, { rotateX: -2, duration: 0.24, ease: 'power2.inOut' }, 0.05)
    .to(tilt, { rotateX: 4, y: -10, duration: 0.24, ease: 'power2.inOut' }, 0.05)
    .to(glare, { xPercent: 235, duration: 0.2, ease: 'power2.inOut' }, 0.1)
    .to(screenUi, { opacity: 0.4, duration: 0.18 }, 0.12)

    /* The dive — camera pushes through the glass */
    .to(tilt, { scale: diveScale, rotateX: 0, y: 0, duration: 0.34, ease: 'power2.inOut' }, 0.3)
    .to(media, { opacity: 0.36, duration: 0.3 }, 0.34)
    .to(screenUi, { opacity: 0, duration: 0.14 }, 0.4)
    .to(glare, { opacity: 0, duration: 0.16 }, 0.4)

    /* Crossfade to the uninterrupted interior */
    .to(flash, { opacity: 0.94, duration: 0.035, ease: 'power2.in' }, 0.62)
    .to(flash, { opacity: 0, duration: 0.1, ease: 'power2.out' }, 0.655)
    .to(portal, { opacity: 1, duration: 0.09, ease: 'power1.out' }, 0.636)
    .to(portalVideo, { scale: 1.03, duration: 0.38, ease: 'none' }, 0.62)
    .to(laptop, { opacity: 0, duration: 0.1, ease: 'power1.out' }, 0.648)
    .to(media, { opacity: 0, duration: 0.08 }, 0.63)
    .to(hud, { opacity: 0, duration: 0.06 }, 0.7)

    /* Arrival */
    .to(lines, { yPercent: 0, y: 0, duration: 0.12, stagger: 0.035, ease: 'expo.out' }, 0.72)
    .to(eyebrow, { opacity: 1, y: 0, duration: 0.07, ease: 'power2.out' }, 0.76)
    .to([lede, actions, meta], { opacity: 1, y: 0, duration: 0.08, stagger: 0.02, ease: 'power2.out' }, 0.78)
    .to(cueEnd, { opacity: 1, duration: 0.05 }, 0.9);

  // Ambient hero videos sleep once the practice section arrives.
  ScrollTrigger.create({
    trigger: '#about',
    start: 'top bottom',
    onEnter: pauseHeroVideos,
    onLeaveBack: playHeroVideos,
  });
}

/* ------------------------------------------------------------
   Reveals, word drift, parallax
   ------------------------------------------------------------ */
function splitWords(element) {
  if (!element || element.dataset.split === 'true') return [];
  const words = [];
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  const textNodes = [];
  while (walker.nextNode()) textNodes.push(walker.currentNode);

  textNodes.forEach((node) => {
    const parts = node.textContent.split(/(\s+)/).filter((part) => part.trim().length || part === ' ');
    if (!parts.length) return;
    const fragment = document.createDocumentFragment();
    parts.forEach((part) => {
      if (!part.trim()) {
        fragment.appendChild(document.createTextNode(part));
        return;
      }
      const span = document.createElement('span');
      span.className = 'word';
      span.textContent = part;
      fragment.appendChild(span);
      words.push(span);
    });
    node.parentNode.replaceChild(fragment, node);
  });

  element.dataset.split = 'true';
  return words;
}

function initReveals() {
  $$('[data-reveal]').forEach((element) => {
    gsap.fromTo(
      element,
      { y: 28, autoAlpha: 0 },
      {
        y: 0,
        autoAlpha: 1,
        duration: 1.05,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: element,
          start: 'top 88%',
          once: true,
        },
      }
    );
  });

  const statement = $('[data-word-reveal]');
  if (statement) {
    const words = splitWords(statement);
    if (words.length) {
      gsap.fromTo(
        words,
        { opacity: 0.14 },
        {
          opacity: 1,
          stagger: 0.055,
          ease: 'none',
          scrollTrigger: {
            trigger: statement,
            start: 'top 82%',
            end: 'bottom 58%',
            scrub: 0.5,
          },
        }
      );
    }
  }

  $$('[data-parallax-img]').forEach((image) => {
    gsap.fromTo(
      image,
      { yPercent: -4 },
      {
        yPercent: 4,
        ease: 'none',
        scrollTrigger: {
          trigger: image.closest('.media-frame') || image,
          start: 'top bottom',
          end: 'bottom top',
          scrub: 0.6,
        },
      }
    );
  });

  const numbersBg = $('[data-numbers-bg]');
  if (numbersBg) {
    gsap.fromTo(
      numbersBg,
      { yPercent: -5, scale: 1.08 },
      {
        yPercent: 5,
        scale: 1.16,
        ease: 'none',
        scrollTrigger: {
          trigger: '.numbers',
          start: 'top bottom',
          end: 'bottom top',
          scrub: 0.7,
        },
      }
    );
  }
}

/* ------------------------------------------------------------
   Counters
   ------------------------------------------------------------ */
function initCounters() {
  $$('[data-count]').forEach((element) => {
    const target = Number.parseFloat(element.dataset.count || '0');
    const decimals = Number.parseInt(element.dataset.decimals || '0', 10);
    const format = (value) =>
      decimals > 0
        ? value.toFixed(decimals)
        : Math.round(value).toLocaleString('en-IN');

    element.textContent = format(0);

    ScrollTrigger.create({
      trigger: element,
      start: 'top 88%',
      once: true,
      onEnter() {
        const counter = { value: 0 };
        gsap.to(counter, {
          value: target,
          duration: 1.9,
          ease: 'power2.out',
          onUpdate: () => {
            element.textContent = format(counter.value);
          },
          onComplete: () => {
            element.textContent = format(target);
          },
        });
      },
    });
  });
}

/* ------------------------------------------------------------
   Projects — pinned horizontal traverse on desktop,
   native snap scrolling on touch / small screens.
   ------------------------------------------------------------ */
function initProjects() {
  const viewport = $('#projectsViewport');
  const track = $('#projectsTrack');
  const bar = $('#projectsBar');
  const current = $('#projectsCurrent');
  const cards = $$('[data-project-card]');
  if (!viewport || !track) return;

  const setUI = (progress) => {
    const p = clamp(progress, 0, 1);
    if (bar) bar.style.transform = `scaleX(${p})`;
    if (current) {
      const index = clamp(Math.ceil(p * 4) || 1, 1, 4);
      current.textContent = String(index).padStart(2, '0');
    }
  };

  const mm = gsap.matchMedia();

  mm.add('(min-width: 1025px)', () => {
    const distance = () => Math.max(0, track.scrollWidth - viewport.clientWidth);
    const tween = gsap.to(track, {
      x: () => -distance(),
      ease: 'none',
      scrollTrigger: {
        trigger: '.projects',
        start: 'top top',
        end: () => `+=${distance()}`,
        pin: '#projectsPin',
        scrub: 0.85,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onRefresh: (self) => setUI(self.progress),
        onUpdate: (self) => setUI(self.progress),
      },
    });

    setUI(0);

    return () => {
      tween.scrollTrigger?.kill();
      tween.kill();
      gsap.set(track, { clearProps: 'transform' });
      if (bar) bar.style.transform = 'scaleX(0)';
    };
  });

  mm.add('(max-width: 1024px)', () => {
    const gap = () => Number.parseFloat(getComputedStyle(track).columnGap || '0') || 0;

    const update = () => {
      const max = viewport.scrollWidth - viewport.clientWidth;
      const progress = max > 0 ? viewport.scrollLeft / max : 0;
      setUI(progress);

      if (current && cards.length) {
        const step = cards[0].offsetWidth + gap();
        const index = clamp(Math.round(viewport.scrollLeft / Math.max(step, 1)) + 1, 1, 4);
        current.textContent = String(index).padStart(2, '0');
      }
    };

    viewport.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    window.setTimeout(update, 250);

    return () => {
      viewport.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  });
}

/* ------------------------------------------------------------
   Lenis smooth scroll
   ------------------------------------------------------------ */
function initLenis() {
  const lenis = new Lenis({
    lerp: 0.09,
    wheelMultiplier: 1,
    touchMultiplier: 1.4,
    smoothWheel: true,
    syncTouch: false,
  });

  state.lenis = lenis;
  lenis.on('scroll', ScrollTrigger.update);

  if (import.meta.env.DEV) {
    window.__chandrama = { lenis, gsap, ScrollTrigger };
  }

  gsap.ticker.add((time) => {
    lenis.raf(time * 1000);
  });
  gsap.ticker.lagSmoothing(0);

  let lastSync = 0;
  gsap.ticker.add((time) => {
    if (time - lastSync < 1.6) return;
    lastSync = time;
    syncPortalTime();
  });
}

/* ------------------------------------------------------------
   Preloader
   ------------------------------------------------------------ */
function runPreloader() {
  const pre = $('#preloader');
  const bar = $('#preBar');
  const pct = $('#prePct');

  if (!pre) {
    revealSite();
    return;
  }

  preloaderWatchdog = window.setTimeout(() => {
    preloaderWatchdog = 0;
    if (pre.dataset.done === 'true') return;
    revealSite();
    markPreloaderDone();
  }, 6000);

  const counter = { value: 0 };
  const render = () => {
    if (bar) bar.style.transform = `scaleX(${counter.value / 100})`;
    if (pct) pct.textContent = String(Math.round(counter.value)).padStart(2, '0');
  };

  render();

  const climb = gsap.to(counter, {
    value: 88,
    duration: 1.55,
    ease: 'power2.out',
    onUpdate: render,
  });

  const fontsReady =
    document.fonts && document.fonts.ready ? document.fonts.ready.catch(() => {}) : Promise.resolve();
  const maxWait = new Promise((resolve) => window.setTimeout(resolve, 2300));

  Promise.race([fontsReady, maxWait])
    .then(() => new Promise((resolve) => window.setTimeout(resolve, 200)))
    .then(() => {
      climb.kill();
      return gsap.to(counter, {
        value: 100,
        duration: 0.5,
        ease: 'power2.out',
        onUpdate: render,
      });
    })
    .then(() => new Promise((resolve) => window.setTimeout(resolve, 180)))
    .then(() => {
      pre.style.pointerEvents = 'none';
      revealSite();

      const exit = gsap.timeline({
        onComplete: markPreloaderDone,
      });

      exit
        .to('.preloader__inner', { y: -28, autoAlpha: 0, duration: 0.55, ease: 'power2.inOut' }, 0)
        .to('.preloader__wash', { opacity: 0, duration: 0.5, ease: 'power2.inOut' }, 0)
        .to(pre, { opacity: 0, duration: 0.5, ease: 'power2.inOut' }, 0.38);
    });
}

function revealSite() {
  document.body.classList.remove('is-locked');
  state.lenis?.start();
  activateHeader();

  if (siteRevealed) return;
  siteRevealed = true;

  gsap.to('#laptopScene', {
    opacity: 1,
    y: 0,
    duration: 1.5,
    ease: 'expo.out',
    delay: 0.12,
  });

  playHeroVideos();
  ScrollTrigger.refresh();
}

/* ------------------------------------------------------------
   Reduced motion / static mode
   ------------------------------------------------------------ */
function staticMode() {
  markPreloaderDone();
  document.body.classList.remove('is-locked');
  root.classList.remove('js-motion');
  activateHeader();

  // The markup already carries the final, readable values.
  $$('[data-reveal]').forEach((element) => element.classList.add('is-static'));
  $$('[data-count]').forEach((element) => {
    const decimals = Number.parseInt(element.dataset.decimals || '0', 10);
    const value = Number.parseFloat(element.dataset.count || '0');
    element.textContent = decimals > 0 ? value.toFixed(decimals) : String(Math.round(value));
  });
}

/* ------------------------------------------------------------
   Boot
   ------------------------------------------------------------ */
setYear();
initHeader();
initMenu();
initAnchors();
initNavSpy();
initForm();
initVideos();

if (reduceMotion) {
  staticMode();
} else {
  root.classList.add('js-motion');
  document.body.classList.add('is-locked');

  initLenis();
  initHero();
  initReveals();
  initCounters();
  initProjects();
  runPreloader();

  // Keep ScrollTrigger honest about late fonts, media and resizes.
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => ScrollTrigger.refresh()).catch(() => {});
  }
  window.addEventListener('load', () => ScrollTrigger.refresh(), { once: true });
}
