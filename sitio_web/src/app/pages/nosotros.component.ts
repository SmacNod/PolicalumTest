import { AfterViewInit, Component, ElementRef, HostListener, OnDestroy, QueryList, ViewChild, ViewChildren, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { EmpresaStore } from '../core/empresa.store';

@Component({
  selector: 'app-nosotros',
  imports: [RouterLink],
  templateUrl: './nosotros.component.html',
  styleUrl: './nosotros.component.css',
})
export class NosotrosComponent implements AfterViewInit, OnDestroy {
  readonly marca = inject(EmpresaStore);
  @ViewChildren('reel') reels!: QueryList<ElementRef<HTMLVideoElement>>;
  @ViewChild('modalVideo') modalVideo?: ElementRef<HTMLVideoElement>;
  @ViewChild('reelDialog') reelDialog?: ElementRef<HTMLDialogElement>;
  private observer?: IntersectionObserver;
  readonly reelActivo = signal<number | null>(null);

  readonly historias = [
    {
      numero: '01',
      titulo: 'Una idea que empezó escuchando',
      texto: 'La experiencia en obras y espacios muestra problemas repetidos: materiales difíciles de elegir, información fragmentada y poca claridad entre diseño, compra e instalación. POLICALUM nace de la voluntad de acompañar mejor esas decisiones.',
      imagen: '/images/premium-2027/service-precision-large.webp',
      alt: 'Planificación y selección técnica de materiales de construcción',
    },
    {
      numero: '02',
      titulo: 'Mejorar cómo construimos',
      texto: 'La propuesta combina policarbonato, aluminio, accesorios, corte y orientación técnica para que cada solución responda al espacio, al clima y al uso real. El objetivo no es solo vender material: es simplificar el camino del proyecto.',
      imagen: '/images/premium-2027/material-profiles-large.webp',
      alt: 'Perfiles y materiales preparados para construcción',
    },
    {
      numero: '03',
      titulo: 'Desde Trujillo, hacia todo el Perú',
      texto: 'POLICALUM desarrolla su operación desde Trujillo y proyecta ampliar su capacidad de atención a distintas regiones. El crecimiento se plantea paso a paso, sin perder cercanía, trazabilidad ni calidad de servicio.',
      imagen: '/images/premium-2027/hero-architectural-large.webp',
      alt: 'Arquitectura contemporánea iluminada en el Perú',
    },
  ] as const;

  readonly videos = [
    { titulo: 'Espesor que protege', texto: 'Conoce cómo se compara y especifica el material.', src: '/videos/espesor.mp4', poster: '/videos/espesor-poster.jpg' },
    { titulo: 'Color y transparencia', texto: 'La luz cambia la experiencia del espacio.', src: '/videos/colores.mp4', poster: '/videos/colores-poster.jpg' },
    { titulo: 'Encuentros precisos', texto: 'Perfiles que conectan una cubierta completa.', src: '/videos/conectores.mp4', poster: '/videos/conectores-poster.jpg' },
    { titulo: 'Encuéntranos', texto: 'Atención comercial desde Trujillo.', src: '/videos/ubicanos.mp4', poster: '/videos/ubicanos-poster.jpg' },
  ] as const;
  readonly videosLoop = [...this.videos, ...this.videos];

  ngAfterViewInit(): void {
    this.observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const video = entry.target as HTMLVideoElement;
        video.muted = true;
        video.volume = 0;
        if (entry.isIntersecting && entry.intersectionRatio >= .55) {
          if (this.reelActivo() !== null) continue;
          video.play().catch(() => undefined);
        } else {
          video.pause();
        }
      }
    }, { threshold: [.15, .55] });
    this.reels.forEach((item) => this.observer?.observe(item.nativeElement));
  }

  alternar(video: HTMLVideoElement): void {
    video.muted = true;
    video.volume = 0;
    if (video.paused) video.play().catch(() => undefined);
    else video.pause();
  }

  silenciarPreview(video: HTMLVideoElement): void {
    video.muted = true;
    video.volume = 0;
    if (this.reelActivo() === null) video.play().catch(() => undefined);
  }

  abrirReel(indice: number): void {
    this.reelActivo.set(indice);
    this.reels?.forEach((item) => {
      item.nativeElement.pause();
      item.nativeElement.muted = true;
      item.nativeElement.volume = 0;
    });
    setTimeout(() => {
      const dialog = this.reelDialog?.nativeElement;
      if (dialog && !dialog.open) dialog.showModal();
      const video = this.modalVideo?.nativeElement;
      if (video) {
        video.muted = true;
        video.volume = 0;
        video.play().catch(() => undefined);
      }
    });
  }

  cerrarReel(): void {
    const video = this.modalVideo?.nativeElement;
    if (video) {
      video.pause();
      video.muted = true;
    }
    this.reelDialog?.nativeElement.close();
    this.reelActivo.set(null);
    this.reels?.forEach((item) => {
      item.nativeElement.muted = true;
      item.nativeElement.volume = 0;
    });
  }

  siguienteReel(): void {
    const actual = this.reelActivo();
    if (actual === null) return;
    const siguiente = (actual + 1) % this.videos.length;
    this.reelActivo.set(siguiente);
    setTimeout(() => {
      const video = this.modalVideo?.nativeElement;
      if (!video) return;
      video.load();
      video.muted = true;
      video.volume = 0;
      video.play().catch(() => undefined);
    });
  }

  alternarModal(): void {
    const video = this.modalVideo?.nativeElement;
    if (!video) return;
    if (video.paused) video.play().catch(() => undefined);
    else video.pause();
  }

  silenciarModal(): void {
    const video = this.modalVideo?.nativeElement;
    if (!video) return;
    video.muted = !video.muted;
    video.volume = video.muted ? 0 : .75;
  }

  progreso(event: Event): string {
    const video = event.target as HTMLVideoElement;
    return `${video.duration ? (video.currentTime / video.duration) * 100 : 0}%`;
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
    this.reels?.forEach((item) => item.nativeElement.pause());
  }

  @HostListener('document:keydown.escape')
  cerrarConEscape(): void {
    if (this.reelActivo() !== null) this.cerrarReel();
  }
}
