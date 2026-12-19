import { AfterViewInit, Component, ElementRef, OnDestroy, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

const PASOS = [
  {
    titulo: 'Una cubierta toma forma.',
    descripcion: 'Una solución bien pensada combina soporte, plancha, unión y fijación. Descubre cómo cada componente cumple una función.',
    material: 'Soportes, vigas y puntos de apoyo',
    accion: 'Revisar estructura',
  },
  {
    titulo: 'La plancha deja pasar la luz.',
    descripcion: 'El policarbonato aporta transmisión lumínica, ligereza y protección según espesor, color y configuración.',
    material: 'Alveolar y sólido',
    accion: 'Comparar planchas',
  },
  {
    titulo: 'Los perfiles conectan el sistema.',
    descripcion: 'H y U ordenan juntas, cierres y terminaciones para mantener la secuencia de montaje.',
    material: 'Perfiles H, U y cierres',
    accion: 'Explorar perfiles',
  },
  {
    titulo: 'La fijación completa la obra.',
    descripcion: 'Arandelas, tornillería y terminaciones aseguran la continuidad visual y la estabilidad de cada encuentro.',
    material: 'Fijaciones, sellos y accesorios',
    accion: 'Ver accesorios',
  },
] as const;

@Component({
  selector: 'app-proceso',
  imports: [RouterLink],
  templateUrl: './proceso.component.html',
})
export class ProcesoComponent implements AfterViewInit, OnDestroy {
  readonly paso = signal(0);
  readonly pasos = PASOS;
  private readonly host = inject(ElementRef<HTMLElement>);
  private context?: gsap.Context;
  private scrollTrigger?: ScrollTrigger;

  ngAfterViewInit(): void {
    gsap.registerPlugin(ScrollTrigger);
    const root = (this.host.nativeElement as HTMLElement).querySelector<HTMLElement>('.build-story');
    if (root) {
      this.scrollTrigger = ScrollTrigger.create({
        trigger: root,
        start: 'top top',
        end: 'bottom bottom',
        onUpdate: (self) => this.aplicarProgreso(self.progress),
        onRefresh: (self) => this.aplicarProgreso(self.progress),
      });
    }
    this.aplicarProgreso(0);
    this.animarPaso();
  }

  ngOnDestroy(): void {
    this.scrollTrigger?.kill();
    this.context?.revert();
  }

  seleccionarPaso(index: number): void {
    this.paso.set(index);
    this.animarPaso();
  }

  siguiente(): void {
    this.seleccionarPaso((this.paso() + 1) % this.pasos.length);
  }

  anterior(): void {
    this.seleccionarPaso((this.paso() - 1 + this.pasos.length) % this.pasos.length);
  }

  private aplicarProgreso(progress: number): void {
    const root = (this.host.nativeElement as HTMLElement).querySelector<HTMLElement>('.build-story');
    if (!root) return;
    const siguiente = Math.min(3, Math.floor(progress * 4));
    root.style.setProperty('--build-progress', String(progress));
    if (siguiente !== this.paso()) {
      this.paso.set(siguiente);
      this.animarPaso();
    }
  }

  private animarPaso(): void {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    this.context?.revert();
    this.context = gsap.context(() => {
      const root = this.host.nativeElement as HTMLElement;
      const capas = Array.from(root.querySelectorAll<HTMLElement>('.roof-model .model-plane, .roof-model .model-beam, .roof-model .fixings'));
      const contenido = Array.from(root.querySelectorAll<HTMLElement>('.build-copy > *'));
      if (capas.length) gsap.fromTo(capas, {
        autoAlpha: 0.08,
        y: 34,
        z: -22,
        rotationX: 3,
      }, {
        autoAlpha: 1,
        y: 0,
        z: 0,
        rotationX: 0,
        duration: 0.82,
        stagger: 0.11,
        ease: 'power3.out',
      });
      if (contenido.length) gsap.from(contenido, {
        autoAlpha: 0,
        x: 24,
        duration: 0.55,
        stagger: 0.05,
      });
    }, this.host);
  }
}
