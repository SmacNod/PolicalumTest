import { Injectable } from '@angular/core';

const FRAME_MS = 1000 / 60;

function edgeDelta(position: number, start: number, end: number, offset: number, max: number, elapsed: number): number {
  const size = end - start;
  if (size <= 0 || max <= 0) return 0;
  const zone = Math.min(88, Math.max(36, size * 0.06), size / 2);
  const atStart = position - start < zone && offset > 0;
  const atEnd = end - position < zone && offset < max;
  if (!atStart && !atEnd) return 0;

  const distance = Math.max(0, atStart ? position - start : end - position);
  const intensity = Math.max(0, Math.min(1, (zone - distance) / zone));
  const frameScale = Math.max(0, Math.min(2, elapsed / FRAME_MS));
  return (atStart ? -1 : 1) * Math.max(1, 18 * intensity ** 2 * frameScale);
}

@Injectable({ providedIn: 'root' })
export class ScrollEdgeService {
  private targets: HTMLElement[] = [];
  private x = 0;
  private y = 0;
  private frame: number | null = null;
  private previousTime = 0;
  private active = false;

  start(): void {
    if (this.active || typeof window === 'undefined') return;
    this.active = true;
    document.addEventListener('pointermove', this.onMove, { passive: true });
    document.addEventListener('pointerout', this.onOut, { passive: true });
    window.addEventListener('blur', this.reset);
  }

  stop(): void {
    if (!this.active) return;
    document.removeEventListener('pointermove', this.onMove);
    document.removeEventListener('pointerout', this.onOut);
    window.removeEventListener('blur', this.reset);
    this.reset();
    this.active = false;
  }

  private readonly onMove = (raw: Event): void => {
    const event = raw as PointerEvent;
    if (event.pointerType === 'touch') {
      this.reset();
      return;
    }

    this.targets = event.composedPath().filter((target): target is HTMLElement => target instanceof HTMLElement);
    const root = document.scrollingElement as HTMLElement | null;
    if (root && !this.targets.includes(root)) this.targets.push(root);
    this.x = event.clientX;
    this.y = event.clientY;
    if (this.frame !== null) return;

    if (this.advance(FRAME_MS)) {
      this.previousTime = performance.now();
      this.frame = requestAnimationFrame(this.animate);
    }
  };

  private readonly onOut = (raw: Event): void => {
    if ((raw as PointerEvent).relatedTarget === null) this.reset();
  };

  private readonly animate = (time: number): void => {
    this.frame = null;
    const elapsed = this.previousTime ? Math.min(time - this.previousTime, FRAME_MS * 2) : FRAME_MS;
    this.previousTime = time;
    if (this.advance(elapsed)) this.frame = requestAnimationFrame(this.animate);
    else this.previousTime = 0;
  };

  private advance(elapsed = FRAME_MS): boolean {
    let horizontal = false;
    let vertical = false;
    for (const element of this.targets) {
      if (!element.isConnected) continue;
      const rect = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      const isRoot = element === document.scrollingElement;
      if (!horizontal) horizontal = this.scrollAxis(element, rect.left, rect.right, this.x, style.overflowX, isRoot, true, elapsed);
      if (!vertical) vertical = this.scrollAxis(element, rect.top, rect.bottom, this.y, style.overflowY, isRoot, false, elapsed);
      if (horizontal && vertical) break;
    }
    return horizontal || vertical;
  }

  private scrollAxis(
    element: HTMLElement, start: number, end: number, position: number,
    overflow: string, isRoot: boolean, horizontal: boolean, elapsed: number,
  ): boolean {
    const extent = horizontal ? element.scrollWidth - element.clientWidth : element.scrollHeight - element.clientHeight;
    if (extent <= 0 || (!isRoot && overflow !== 'auto' && overflow !== 'scroll' && overflow !== 'overlay')) return false;
    const property = horizontal ? 'scrollLeft' : 'scrollTop';
    const before = element[property];
    const delta = edgeDelta(position, start, end, before, extent, elapsed);
    if (!delta) return false;
    element[property] = Math.max(0, Math.min(extent, before + delta));
    return element[property] !== before;
  }

  private readonly reset = (): void => {
    this.targets = [];
    this.previousTime = 0;
    if (this.frame !== null) cancelAnimationFrame(this.frame);
    this.frame = null;
  };
}
