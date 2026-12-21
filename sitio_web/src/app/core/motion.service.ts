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
  private layoutObserver?: ResizeObserver;
  private page?: Element;
  private scheduled = 0;
  private layoutScheduled = 0;
  private revealed = new WeakSet<Element>();
  private imaged = new WeakSet<Element>();
  private counted = new WeakSet<Element>();
  private progressed = new WeakSet<Element>();
  private assembled = new WeakSet<Element>();
  private readonly triggers = new Set<ScrollTrigger>();

  start(root: HTMLElement, route: string): void {
    const page = root.querySelector('router-outlet')?.nextElementSibling;
    document.documentElement.dataset['motionRoute'] = route || '/';
    if (this.root === root && this.page === page) return;
    this.dispose();
    gsap.registerPlugin(ScrollTrigger);
    this.root = root;
    this.page = page ?? undefined;
    const acciones = document.querySelectorAll('.mobile-dock, .wearable-actions');
    const medir = () => {
      const inferior = Math.max(0, ...Array.from(acciones, (barra) => {
        const rect = barra.getBoundingClientRect();
        return rect.height > 0 ? window.innerHeight - rect.top : 0;
      }));
      const chrome = Math.round(root.getBoundingClientRect().top + window.scrollY + inferior);
      const alto = Math.max(chrome, 0) + 'px';
      if (root.style.getPropertyValue('--viewport-chrome') !== alto) root.style.setProperty('--viewport-chrome', alto);
    };
    medir();
    const programarMedicion = (): void => {
      if (this.layoutScheduled) return;
      this.layoutScheduled = requestAnimationFrame(() => {
        this.layoutScheduled = 0;
        medir();
      });
    };
    this.layoutObserver = new ResizeObserver(programarMedicion);
    this.layoutObserver.observe(document.body);
    acciones.forEach((barra) => this.layoutObserver?.observe(barra));

    this.media = gsap.matchMedia();
    this.media.add({
      all: 'all',
      reduce: '(prefers-reduced-motion: reduce)',
      desktop: '(min-width: 1200px) and (hover: hover) and (pointer: fine)',
      tablet: '(min-width: 768px)',
      wearable: '(max-width: 280px)',
    }, (context) => {
      root.dataset['motionTriggers'] = '0';
      if (context.conditions?.['reduce'] || context.conditions?.['wearable'] || this.movimientoLimitado()) return;
      this.context = context;
      this.revealed = new WeakSet();
      this.imaged = new WeakSet();
      this.counted = new WeakSet();
      this.progressed = new WeakSet();
      this.assembled = new WeakSet();
      const desktop = Boolean(context.conditions?.['desktop']);
      const recorrido = desktop ? 19 : context.conditions?.['tablet'] ? 12 : 7;
      this.heroParallax(recorrido);
      this.routeEntrance(desktop);
      this.scan(desktop);
      this.observer = new MutationObserver((changes) => {
        if (!changes.some((change) => [...change.addedNodes, ...change.removedNodes].some((node) => node instanceof Element))) return;
        if (this.scheduled) return;
        this.scheduled = requestAnimationFrame(() => {
          this.scheduled = 0;
          context.add(() => {
            this.pruneTriggers();
            this.heroParallax(recorrido);
            this.scan(desktop);
          });
        });
      });
      this.observer.observe(root, { childList: true, subtree: true });
      return () => {
        this.observer?.disconnect();
        if (this.scheduled) cancelAnimationFrame(this.scheduled);
        this.scheduled = 0;
        this.killTriggers();
        this.context = undefined;
        for (const hero of this.page?.querySelectorAll<HTMLElement>('[data-hero-motion]') ?? []) {
          hero.removeAttribute('data-hero-motion');
          hero.style.removeProperty('--hero-overscan');
        }
      };
    }, root);
    void document.fonts?.ready.then(() => {
      if (this.root === root && this.page === page && this.context) ScrollTrigger.refresh();
    });
  }

  dispose(): void {
    if (this.layoutScheduled) cancelAnimationFrame(this.layoutScheduled);
    this.layoutScheduled = 0;
    this.layoutObserver?.disconnect();
    this.media?.revert();
    this.media = undefined;
    this.observer = undefined;
    this.layoutObserver = undefined;
    if (this.root) this.root.dataset['motionTriggers'] = '0';
    this.root = undefined;
    this.page = undefined;
  }

  private routeEntrance(desktop: boolean): void {
    const title = this.page?.querySelector<HTMLElement>('[data-viewport-hero] h1');
    if (!title) return;
    gsap.from(title, { y: desktop ? 22 : 10, duration: desktop ? .66 : .4, ease: MOTION.ease.out, clearProps: 'transform' });
  }

  private heroParallax(recorrido: number): void {
    for (const hero of this.page?.querySelectorAll<HTMLElement>('[data-viewport-hero]') ?? []) {
      if (hero.hasAttribute('data-hero-motion')) continue;
      const image = hero.querySelector<HTMLElement>(':scope > .viewport-hero-media');
      if (!image) continue;
      hero.setAttribute('data-hero-motion', '');
      hero.style.setProperty('--hero-overscan', String(recorrido + 7) + '%');
      const tween = gsap.to(image, {
        yPercent: recorrido,
        ease: 'none',
        scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: .35 },
      });
      if (tween.scrollTrigger) this.triggers.add(tween.scrollTrigger);
    }
  }

  private movimientoLimitado(): boolean {
    return document.documentElement.dataset['connection'] === 'constrained'
      || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  private scan(desktop: boolean): void {
    if (!this.root || this.movimientoLimitado()) return;
    const revealSelector = [
      '[data-motion-reveal]', '[data-reveal]',
      '.section-head:not([data-motion-ignore])',
      '.page-intro:not([data-motion-ignore], [data-viewport-hero])',
      '.shop-head:not([data-motion-ignore], [data-viewport-hero])',
      '.family-card', '.product-card', '.tile', '.service-card',
      '.line', '.obra', '.branch-card', '.faq-item', '.quote-form', '.quote-pane',
      '.sheet', '.quote-confirmation', '.cart-item',
      '.service-list-editorial article', '.project-route li', '.cms-material-card',
      '.footer-grid > *',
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
    this.contactReveal(Array.from(this.root.querySelectorAll<HTMLElement>('[data-contact-clip]')), desktop);
    this.applicationStory(desktop);
    ScrollTrigger.refresh();
    if (this.root) this.root.dataset['motionTriggers'] = String(this.triggers.size);
  }

  private reveal(elements: HTMLElement[], desktop: boolean): void {
    const groups = new Map<Element | Document, HTMLElement[]>();
    for (const element of elements) {
      if (this.revealed.has(element) || element.matches('[data-clip]') ||
        element.closest('[data-motion-skip], [data-motion-ignore]')) continue;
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
        onEnter: (batch) => this.context?.add(() => gsap.fromTo(batch, {
          y: desktop ? 18 : 8,
          scale: desktop ? .985 : 1,
        }, {
          autoAlpha: 1, y: 0, scale: 1, duration: desktop ? MOTION.duration.base : MOTION.duration.fast,
          stagger: { each: desktop ? .055 : .025, from: 'start' },
          ease: MOTION.ease.out, clearProps: 'transform,opacity,visibility',
        })),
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
        onEnter: () => this.context?.add(() => gsap.fromTo(image, { scale: 1.045, clipPath: 'inset(4% 0 4% 0)' }, {
          scale: 1, clipPath: 'inset(0% 0 0% 0)', duration: .58, ease: MOTION.ease.out,
          clearProps: 'transform,clipPath',
        })),
      });
      this.triggers.add(trigger);
    }
  }

  private clipReveal(elements: HTMLElement[], desktop: boolean): void {
    const avance = desktop ? 20 : 8;
    const masks = {
      left: `inset(0 ${avance}% 0 0)`,
      right: `inset(0 0 0 ${avance}%)`,
      top: `inset(0 0 ${avance}% 0)`,
      bottom: `inset(${avance}% 0 0 0)`,
      center: `inset(${avance / 2}%)`,
      diagonal: `polygon(0 0, ${100 - avance}% 0, 100% ${100 - avance}%, 0 100%)`,
    };
    for (const element of elements) {
      if (this.revealed.has(element) || element.closest('[data-motion-skip]')) continue;
      this.revealed.add(element);
      const image = element.querySelector<HTMLElement>('picture, img, .family-visual');
      const direccion = element.dataset['clip'] as keyof typeof masks;
      const from = masks[direccion] ?? masks.bottom;
      const to = direccion === 'diagonal' ? 'polygon(0 0, 100% 0, 100% 100%, 0 100%)' : 'inset(0% 0% 0% 0%)';
      const trigger = ScrollTrigger.create({
        trigger: element,
        start: 'top 90%',
        once: true,
        onEnter: () => this.context?.add(() => {
          const timeline = gsap.timeline();
          if (image) timeline.fromTo(image, { clipPath: from }, {
            clipPath: to,
            duration: desktop ? .64 : .36,
            ease: MOTION.ease.inOut,
            clearProps: 'clipPath',
          });
          const copy = element.querySelectorAll<HTMLElement>('.family-copy > *, h3, p, .collection-link');
          timeline.fromTo(copy, { autoAlpha: .84, y: desktop ? 12 : 6 }, {
            autoAlpha: 1, y: 0, duration: desktop ? .42 : .28,
            stagger: desktop ? .045 : .025, ease: MOTION.ease.out,
            clearProps: 'transform,opacity,visibility',
          }, image ? '-=.18' : 0);
        }),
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
      const value = { current: target >= 10 ? target * .72 : 0 };
      const decimals = String(target).includes('.') ? 2 : 0;
      const format = new Intl.NumberFormat('es-PE', { maximumFractionDigits: decimals });
      const mostrar = (numero: number) => {
        if (Number(element.dataset['count']) !== target) return;
        const label = format.format(numero);
        if (element.textContent !== label) element.textContent = label;
      };
      const trigger = ScrollTrigger.create({
        trigger: element, start: 'top 92%', once: true,
        onEnter: () => this.context?.add(() => {
          gsap.to(value, { current: target, duration: .75, ease: MOTION.ease.out, onUpdate: () => mostrar(value.current) });
          return () => mostrar(target);
        }),
      });
      this.triggers.add(trigger);
    }
  }

  private textReveal(elements: HTMLElement[], desktop: boolean): void {
    this.reveal(elements.filter((element) => !element.closest('[data-viewport-hero]')), desktop);
  }

  private progress(elements: HTMLElement[]): void {
    for (const element of elements) {
      if (this.progressed.has(element)) continue;
      this.progressed.add(element);
      const trigger = ScrollTrigger.create({
        trigger: element,
        start: 'top 88%',
        once: true,
        onEnter: () => this.context?.add(() => gsap.from(element.querySelectorAll('.quote-step, .quote-connector'), {
          opacity: .8, y: 5, duration: MOTION.duration.fast, stagger: .045, ease: MOTION.ease.out,
          clearProps: 'opacity,transform',
        })),
      });
      this.triggers.add(trigger);
    }
  }

  private panorama(desktop: boolean): void {
    if (!this.root || !desktop) return;
    const cards = Array.from(this.root.querySelectorAll<HTMLElement>('.panorama-card'));
    for (const card of cards) {
      const image = card.querySelector<HTMLImageElement>('img');
      if (!image || this.imaged.has(image)) continue;
      this.imaged.add(image);
      const trigger = gsap.to(image, {
        scale: 1.055,
        ease: 'none',
        scrollTrigger: { trigger: card, start: 'top bottom', end: 'bottom top', scrub: .8 },
      });
      this.triggers.add(trigger.scrollTrigger as ScrollTrigger);
    }
  }

  private contactReveal(elements: HTMLElement[], desktop: boolean): void {
    for (const element of elements) {
      if (this.revealed.has(element)) continue;
      this.revealed.add(element);
      const reverse = element.dataset['contactClip'] === 'right';
      const trigger = ScrollTrigger.create({
        trigger: element, start: 'top 88%', once: true,
        onEnter: () => this.context?.add(() => gsap.fromTo(element, {
          autoAlpha: .85, x: (reverse ? 1 : -1) * (desktop ? 22 : 8),
        }, {
          autoAlpha: 1, x: 0, duration: desktop ? .78 : .42, ease: MOTION.ease.out,
          clearProps: 'transform,opacity,visibility',
        })),
      });
      this.triggers.add(trigger);
    }
  }

  private applicationStory(desktop: boolean): void {
    if (!this.root || !desktop) return;
    const visual = this.root.querySelector<HTMLElement>('[data-assembly]');
    if (!visual || this.assembled.has(visual)) return;
    this.assembled.add(visual);
    const layers = visual.querySelectorAll<HTMLElement>('.assembly-layer');
    const trigger = ScrollTrigger.create({
      trigger: visual, start: 'top 82%', once: true,
      onEnter: () => this.context?.add(() => gsap.from(layers, {
        y: (index) => -14 - index * 8,
        opacity: .85,
        stagger: .085,
        duration: .65,
        ease: MOTION.ease.out,
        clearProps: 'transform,opacity',
      })),
    });
    this.triggers.add(trigger);
  }

  private killTriggers(): void {
    for (const trigger of this.triggers) trigger.kill();
    this.triggers.clear();
    if (this.root) this.root.dataset['motionTriggers'] = '0';
  }

  private pruneTriggers(): void {
    const activos = new Set(ScrollTrigger.getAll());
    for (const trigger of this.triggers) {
      if (activos.has(trigger) && trigger.trigger?.isConnected !== false) continue;
      if (activos.has(trigger)) trigger.kill();
      this.triggers.delete(trigger);
    }
  }
}
