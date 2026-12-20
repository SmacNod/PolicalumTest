import { Injectable } from '@angular/core';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

export const MOTION = {
  duration: { fast: .24, base: .48, slow: .78 },
  ease: { out: 'power3.out', inOut: 'power2.inOut' },
} as const;

@Injectable({ providedIn: 'root' })
export class MotionService {
  private root?: HTMLElement;
  private context?: gsap.Context;
  private media?: gsap.MatchMedia;
  private observer?: MutationObserver;
  private scheduled = 0;
  private readonly revealed = new WeakSet<Element>();
  private readonly imaged = new WeakSet<Element>();
  private readonly counted = new WeakSet<Element>();
  private readonly horizontalized = new WeakSet<Element>();
  private readonly progressed = new WeakSet<Element>();
  private readonly triggers = new Set<ScrollTrigger>();

  start(root: HTMLElement, route: string): void {
    this.dispose();
    gsap.registerPlugin(ScrollTrigger);
    this.root = root;
    document.documentElement.dataset['motionRoute'] = route || '/';
    if (this.esCompacto()) {
      root.dataset['motionTriggers'] = '0';
      return;
    }
    this.context = gsap.context(() => this.routeEntrance(), root);
    this.observer = new MutationObserver(() => this.schedule());
    this.observer.observe(root, { childList: true, subtree: true });
    this.media = gsap.matchMedia();
    this.media.add({
      reduce: '(prefers-reduced-motion: reduce)',
      compact: '(max-width: 767px)',
      tablet: '(min-width: 768px) and (max-width: 1199px)',
      desktop: '(min-width: 1200px) and (prefers-reduced-motion: no-preference)',
    }, (context) => {
      if (context.conditions?.['reduce']) {
        const elements = this.selectable();
        if (elements.length) gsap.set(elements, { clearProps: 'all' });
        return;
      }
      this.scan(Boolean(context.conditions?.['desktop']), route);
      return () => this.killTriggers();
    }, root);
    if (document.fonts?.ready) void document.fonts.ready.then(() => ScrollTrigger.refresh());
  }

  dispose(): void {
    if (this.scheduled) cancelAnimationFrame(this.scheduled);
    this.scheduled = 0;
    this.observer?.disconnect();
    this.media?.revert();
    this.context?.revert();
    this.killTriggers();
    if (this.root) this.root.dataset['motionTriggers'] = '0';
    this.media = undefined;
    this.context = undefined;
    this.observer = undefined;
    this.root = undefined;
  }

  private routeEntrance(): void {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const compacto = ['mobile', 'tablet'].includes(document.documentElement.dataset['experience'] ?? '');
    const page = this.root?.querySelector<HTMLElement>(':scope > :not(router-outlet)') ?? null;
    if (!page) return;
    const title = Array.from(page.querySelectorAll<HTMLElement>(':scope > .wrap h1, .mvp-page-hero h1, .page-intro h1, .shop-head h1, .hero h1'));
    const support = Array.from(page.querySelectorAll<HTMLElement>('.hero-kicker, .hero-lead, .eyebrow, .page-intro .lead, .shop-sub'));
    const actions = Array.from(page.querySelectorAll<HTMLElement>('.hero-actions > *'));
    gsap.set(page, { transformOrigin: '50% 0%' });
    gsap.fromTo(page, { autoAlpha: .55, clipPath: 'inset(0 0 12% 0)' }, {
      autoAlpha: 1, clipPath: 'inset(0 0 0 0)', duration: MOTION.duration.base, ease: MOTION.ease.inOut,
      clearProps: 'clipPath,opacity,visibility',
    });
    if (title.length) gsap.from(title, {
      y: compacto ? 10 : 28,
      duration: compacto ? MOTION.duration.fast : MOTION.duration.slow,
      delay: compacto ? 0 : .08,
      ease: MOTION.ease.out,
    });
    if (support.length) gsap.from(support, { y: 14, autoAlpha: 0, duration: MOTION.duration.base, stagger: .05, delay: .14, ease: MOTION.ease.out });
    if (actions.length) gsap.from(actions, { y: 10, autoAlpha: 0, duration: MOTION.duration.base, stagger: .05, delay: .22, ease: MOTION.ease.out });
  }

  private schedule(): void {
    if (this.scheduled || !this.root) return;
    this.scheduled = requestAnimationFrame(() => {
      this.scheduled = 0;
      this.scan(window.innerWidth >= 1200, document.documentElement.dataset['motionRoute'] || '/');
    });
  }

  private esCompacto(): boolean {
    return document.documentElement.dataset['experience'] === 'wearable'
      || document.documentElement.dataset['connection'] === 'constrained'
      || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  private scan(desktop: boolean, route: string): void {
    if (!this.root || this.esCompacto()) return;
    const revealSelector = [
      '[data-motion-reveal]', '[data-reveal]',
      '.section-head:not([data-motion-ignore])',
      '.page-intro:not([data-motion-ignore])',
      '.shop-head:not([data-motion-ignore])',
      '.family-card', '.product-card', '.tile', '.service-card',
      '.line', '.obra', '.branch-card', '.faq-item', '.quote-form', '.quote-pane',
      '.sheet', '.quote-confirmation', '.cart-item',
      '.service-list-editorial article', '.project-route li', '.cms-material-card',
      '.process-route-footer', '.footer-grid > *',
    ].join(',');
    const footer = document.querySelector<HTMLElement>('.footer');
    this.reveal([
      ...Array.from(this.root.querySelectorAll<HTMLElement>(revealSelector)),
      ...Array.from(footer?.querySelectorAll<HTMLElement>('.footer-grid > *, .footer-bottom > *') ?? []),
    ], desktop);
    this.progress(Array.from(this.root.querySelectorAll<HTMLElement>('.quote-steps')));
    this.count(Array.from(this.root.querySelectorAll<HTMLElement>('[data-motion-count]')));
    this.images(Array.from(this.root.querySelectorAll<HTMLImageElement>('[data-motion-image], .app-photo-panel img, .family-card picture img, .cms-material-card img')));
    this.clipReveal(Array.from(this.root.querySelectorAll<HTMLElement>('[data-clip]')), desktop);
    this.panorama(desktop);
    this.textReveal(Array.from(this.root.querySelectorAll<HTMLElement>('[data-motion-text]')), desktop);
    this.serviceParallax(desktop);
    this.contactReveal(Array.from(this.root.querySelectorAll<HTMLElement>('[data-contact-clip]')), desktop);
    this.applicationStory(desktop);
    this.horizontal(Array.from(this.root.querySelectorAll<HTMLElement>('[data-motion-horizontal]')), desktop);
    if (desktop && !route.startsWith('/cuenta') && !route.startsWith('/checkout')) this.depth();
    ScrollTrigger.refresh();
    if (this.root) this.root.dataset['motionTriggers'] = String(this.triggers.size);
  }

  private reveal(elements: HTMLElement[], desktop: boolean): void {
    const groups = new Map<Element | Document, HTMLElement[]>();
    for (const element of elements) {
      if (this.revealed.has(element) || element.closest('[data-motion-skip], [data-motion-ignore]')) continue;
      this.revealed.add(element);
      const parent = element.parentElement ?? document;
      const list = groups.get(parent) ?? [];
      list.push(element);
      groups.set(parent, list);
    }
    for (const group of groups.values()) {
      const limit = Math.min(group.length, 8);
      const trigger = ScrollTrigger.batch(group, {
        start: 'top 90%',
        once: true,
        interval: .04,
        batchMax: limit,
        onEnter: (batch) => gsap.fromTo(batch, {
          y: desktop ? 26 : 14,
          scale: desktop ? .985 : 1,
        }, {
          autoAlpha: 1, y: 0, scale: 1, duration: desktop ? MOTION.duration.base : MOTION.duration.fast,
          stagger: { each: desktop ? .055 : .025, from: 'start' },
          ease: MOTION.ease.out, clearProps: 'transform,opacity,visibility',
        }),
      });
      for (const item of trigger) this.triggers.add(item);
    }
  }

  private images(images: HTMLImageElement[]): void {
    for (const image of images) {
      if (this.imaged.has(image) || image.closest('[data-motion-skip]')) continue;
      this.imaged.add(image);
      const trigger = ScrollTrigger.create({
        trigger: image,
        start: 'top 92%',
        once: true,
        onEnter: () => gsap.fromTo(image, { scale: 1.08, clipPath: 'inset(12% 0 12% 0)' }, {
          scale: 1, clipPath: 'inset(0% 0 0% 0)', duration: .9, ease: MOTION.ease.out,
          clearProps: 'transform,clipPath',
        }),
      });
      this.triggers.add(trigger);
    }
  }

  private clipReveal(elements: HTMLElement[], desktop: boolean): void {
    const masks = {
      left: 'inset(0 100% 0 0)',
      right: 'inset(0 0 0 100%)',
      top: 'inset(0 0 100% 0)',
      bottom: 'inset(100% 0 0 0)',
      center: 'inset(50% 50% 50% 50%)',
      diagonal: 'polygon(0 0, 0 0, 0 0)',
    };
    for (const element of elements) {
      if (this.revealed.has(element) || element.closest('[data-motion-skip]')) continue;
      this.revealed.add(element);
      const image = element.querySelector<HTMLElement>('picture, img, .family-visual');
      const from = masks[(element.dataset['clip'] || 'bottom') as keyof typeof masks] ?? masks.bottom;
      const trigger = ScrollTrigger.create({
        trigger: element,
        start: 'top 90%',
        once: true,
        onEnter: () => {
          const timeline = gsap.timeline();
          if (image) timeline.fromTo(image, { clipPath: from }, {
            clipPath: 'inset(0 0 0 0)',
            duration: desktop ? .78 : .5,
            ease: MOTION.ease.inOut,
            clearProps: 'clipPath',
          });
          const copy = element.querySelectorAll<HTMLElement>('.family-copy > *, h3, p, .collection-link');
          timeline.fromTo(copy, { autoAlpha: 0, y: desktop ? 16 : 9 }, {
            autoAlpha: 1, y: 0, duration: desktop ? .42 : .28,
            stagger: desktop ? .045 : .025, ease: MOTION.ease.out,
            clearProps: 'transform,opacity,visibility',
          }, image ? '-=.18' : 0);
        },
      });
      this.triggers.add(trigger);
    }
  }

  private count(elements: HTMLElement[]): void {
    for (const element of elements) {
      if (this.counted.has(element)) continue;
      const target = Number(element.dataset['count']);
      if (!Number.isFinite(target) || target <= 0) continue;
      this.counted.add(element);
      const value = { current: 0 };
      const decimals = String(target).includes('.') ? 2 : 0;
      const trigger = ScrollTrigger.create({
        trigger: element, start: 'top 92%', once: true,
        onEnter: () => gsap.to(value, {
          current: target, duration: element.closest('.service-numbers-section') ? 1.55 : .9, ease: 'power3.out',
          onUpdate: () => { element.textContent = new Intl.NumberFormat('es-PE', { maximumFractionDigits: decimals }).format(value.current); },
        }),
      });
      this.triggers.add(trigger);
    }
  }

  private textReveal(elements: HTMLElement[], desktop: boolean): void {
    for (const element of elements) {
      if (this.revealed.has(element) || element.dataset['motionTextReady']) continue;
      const original = element.textContent?.trim() ?? '';
      if (!original) continue;
      element.setAttribute('aria-label', original);
      element.dataset['motionTextReady'] = 'true';
      const words = original.split(/\s+/);
      element.replaceChildren(...words.map((word, index) => {
        const span = document.createElement('span');
        span.className = 'motion-word';
        span.textContent = word + (index < words.length - 1 ? ' ' : '');
        span.setAttribute('aria-hidden', 'true');
        return span;
      }));
      this.revealed.add(element);
      const targets = Array.from(element.querySelectorAll<HTMLElement>('.motion-word'));
      const trigger = ScrollTrigger.create({
        trigger: element, start: 'top 90%', once: true,
        onEnter: () => {
          if (targets.length) gsap.fromTo(targets, {
            yPercent: 105,
          }, {
            yPercent: 0, duration: desktop ? .48 : .3,
            stagger: desktop ? .035 : .02, ease: MOTION.ease.out,
          });
        },
      });
      this.triggers.add(trigger);
    }
  }

  private progress(elements: HTMLElement[]): void {
    for (const element of elements) {
      if (this.progressed.has(element)) continue;
      this.progressed.add(element);
      const trigger = ScrollTrigger.create({
        trigger: element,
        start: 'top 88%',
        once: true,
        onEnter: () => gsap.from(Array.from(element.querySelectorAll<HTMLElement>('.quote-step, .quote-connector')), {
          autoAlpha: 0, y: 8, duration: MOTION.duration.fast, stagger: .045, ease: MOTION.ease.out,
        }),
      });
      this.triggers.add(trigger);
    }
  }

  private horizontal(elements: HTMLElement[], desktop: boolean): void {
    if (!desktop) return;
    for (const element of elements) {
      if (this.horizontalized.has(element)) continue;
      this.horizontalized.add(element);
      const overflow = element.scrollWidth - element.clientWidth;
      if (overflow <= 24) continue;
      const trigger = gsap.to(element, {
        x: () => -Math.min(overflow * .42, 180),
        ease: 'none',
        scrollTrigger: { trigger: element, start: 'top bottom', end: 'bottom top', scrub: .65 },
      });
      this.triggers.add(trigger.scrollTrigger as ScrollTrigger);
    }
  }

  private panorama(desktop: boolean): void {
    if (!this.root || !desktop) return;
    const cards = Array.from(this.root.querySelectorAll<HTMLElement>('.panorama-card'));
    for (const card of cards) {
      const image = card.querySelector<HTMLImageElement>('img');
      if (!image || image.dataset['motionPanorama']) continue;
      image.dataset['motionPanorama'] = 'true';
      const trigger = gsap.fromTo(image, { scale: 1, objectPosition: '50% 50%' }, {
        scale: 1.08,
        objectPosition: '54% 50%',
        ease: 'none',
        scrollTrigger: { trigger: card, start: 'top bottom', end: 'bottom top', scrub: .8 },
      });
      this.triggers.add(trigger.scrollTrigger as ScrollTrigger);
    }
  }

  private serviceParallax(desktop: boolean): void {
    if (!this.root || !desktop) return;
    const image = this.root.querySelector<HTMLElement>('.services-hero-image');
    if (!image || image.dataset['motionService']) return;
    image.dataset['motionService'] = 'true';
    const trigger = gsap.fromTo(image, { yPercent: 0, scale: 1.03 }, {
      yPercent: 9, scale: 1.13, ease: 'none',
      scrollTrigger: { trigger: this.root.querySelector('.services-hero'), start: 'top top', end: 'bottom top', scrub: .85 },
    });
    this.triggers.add(trigger.scrollTrigger as ScrollTrigger);
  }

  private contactReveal(elements: HTMLElement[], desktop: boolean): void {
    for (const element of elements) {
      if (this.revealed.has(element)) continue;
      this.revealed.add(element);
      const reverse = element.dataset['contactClip'] === 'right';
      const trigger = ScrollTrigger.create({
        trigger: element, start: 'top 88%', once: true,
        onEnter: () => gsap.fromTo(element, {
          autoAlpha: 0, x: reverse ? (desktop ? 48 : 18) : (desktop ? -48 : -18),
        }, {
          autoAlpha: 1, x: 0, duration: desktop ? .78 : .42, ease: MOTION.ease.out,
          clearProps: 'transform,opacity,visibility',
        }),
      });
      this.triggers.add(trigger);
    }
  }

  private depth(): void {
    if (!this.root) return;
    const layers = this.root.querySelectorAll<HTMLElement>('.home-premium-hero .hero-bg img, .app-photo-panel img');
    for (const layer of layers) {
      const key = `${layer.className || layer.tagName}-depth`;
      if (layer.dataset['motionDepth'] === key) continue;
      layer.dataset['motionDepth'] = key;
      const trigger = gsap.fromTo(layer, { scale: 1.01, yPercent: 0 }, {
        scale: 1.08, yPercent: 4, ease: 'none',
        scrollTrigger: { trigger: layer.parentElement ?? layer, start: 'top bottom', end: 'bottom top', scrub: .8 },
      });
      this.triggers.add(trigger.scrollTrigger as ScrollTrigger);
    }
  }

  private applicationStory(desktop: boolean): void {
    if (!this.root) return;
    const hero = this.root.querySelector<HTMLElement>('[data-application-hero]');
    const visual = this.root.querySelector<HTMLElement>('[data-assembly]');
    const layers = Array.from(this.root.querySelectorAll<HTMLElement>('[data-assembly] .assembly-layer'));
    if (hero && !hero.dataset['motionApplicationHero']) {
      hero.dataset['motionApplicationHero'] = 'true';
      const trigger = gsap.fromTo(hero, { clipPath: 'inset(0 100% 0 0)' }, {
        clipPath: 'inset(0 0 0 0)', duration: desktop ? .86 : .5, ease: MOTION.ease.inOut,
        clearProps: 'clipPath',
      });
      this.context?.add(() => trigger);
    }
    if (visual && layers.length && !visual.dataset['motionAssembly']) {
      visual.dataset['motionAssembly'] = 'true';
      const timeline = gsap.timeline({
        scrollTrigger: { trigger: visual, start: 'top 82%', end: 'bottom 38%', scrub: desktop ? .7 : false },
      }).fromTo(layers, {
        yPercent: (index) => 45 + index * 18,
        autoAlpha: .25,
        rotationX: 68,
      }, {
        yPercent: 0,
        autoAlpha: 1,
        rotationX: 62,
        stagger: .12,
        ease: MOTION.ease.out,
        clearProps: 'transform,opacity,visibility',
      });
      this.triggers.add(timeline.scrollTrigger as ScrollTrigger);
    }
  }

  private selectable(): HTMLElement[] {
    return this.root
      ? Array.from(this.root.querySelectorAll<HTMLElement>('[data-reveal], [data-motion-reveal], .family-card, .product-card, .app-photo-panel img'))
      : [];
  }

  private killTriggers(): void {
    for (const trigger of this.triggers) trigger.kill();
    this.triggers.clear();
    if (this.root) this.root.dataset['motionTriggers'] = '0';
  }
}
