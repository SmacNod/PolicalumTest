import { AfterViewInit, Component, ElementRef, OnDestroy, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import * as THREE from 'three';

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
  readonly despiece = signal(false);
  readonly iluminacion = signal<'dia' | 'noche' | 'calida'>('dia');
  private readonly host = inject(ElementRef<HTMLElement>);
  private scrollTrigger?: ScrollTrigger;
  private renderer?: THREE.WebGLRenderer;
  private scene?: THREE.Scene;
  private camera?: THREE.PerspectiveCamera;
  private assembly?: THREE.Group;
  private layers: THREE.Group[] = [];
  private targetProgress = 0;
  private renderedProgress = 0;
  private frame = 0;
  private resizeObserver?: ResizeObserver;

  ngAfterViewInit(): void {
    gsap.registerPlugin(ScrollTrigger);
    const root = (this.host.nativeElement as HTMLElement).querySelector<HTMLElement>('.build-story');
    if (root) {
      const usarWebgl = ['desktop', 'wide', 'tv'].includes(document.documentElement.dataset['experience'] ?? '')
        && document.documentElement.dataset['connection'] !== 'constrained';
      root.dataset['renderMode'] = usarWebgl ? 'webgl' : 'css';
      this.scrollTrigger = ScrollTrigger.create({
        trigger: root,
        start: 'top top',
        end: 'bottom bottom',
        onUpdate: (self) => this.aplicarProgreso(self.progress),
        onRefresh: (self) => this.aplicarProgreso(self.progress),
      });
    }
    this.aplicarProgreso(0);
    if (root?.dataset['renderMode'] === 'webgl') this.iniciarModelo();
  }

  ngOnDestroy(): void {
    this.scrollTrigger?.kill();
    cancelAnimationFrame(this.frame);
    this.resizeObserver?.disconnect();
    this.scene?.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      object.geometry.dispose();
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      materials.forEach((material) => material.dispose());
    });
    this.renderer?.dispose();
  }

  seleccionarPaso(index: number): void {
    this.paso.set(index);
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
    this.targetProgress = progress;
    root.style.setProperty('--build-progress', String(progress));
    if (siguiente !== this.paso()) {
      this.paso.set(siguiente);
    }
  }

  private iniciarModelo(): void {
    const canvas = (this.host.nativeElement as HTMLElement).querySelector<HTMLCanvasElement>('#proceso-canvas');
    if (!canvas) return;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(34, 1, .1, 50);
    this.camera.position.set(6.8, 5.2, 8.2);
    this.camera.lookAt(0, 0, 0);
    this.scene.add(new THREE.HemisphereLight(0xdff6ff, 0x102334, 2.2));
    const key = new THREE.DirectionalLight(0xffffff, 3.2);
    key.position.set(5, 8, 5);
    this.scene.add(key);
    const rim = new THREE.DirectionalLight(0x6bd7ef, 1.7);
    rim.position.set(-5, 2, -4);
    this.scene.add(rim);

    this.assembly = new THREE.Group();
    this.assembly.rotation.y = -.38;
    this.scene.add(this.assembly);

    const metal = new THREE.MeshStandardMaterial({ color: 0xb5c5cd, metalness: .82, roughness: .24 });
    const darkMetal = new THREE.MeshStandardMaterial({ color: 0x425b69, metalness: .76, roughness: .3 });
    const sheet = new THREE.MeshPhysicalMaterial({ color: 0x78d8f0, metalness: .02, roughness: .2, transmission: .18, transparent: true, opacity: .72, side: THREE.DoubleSide });
    const box = (x: number, y: number, z: number, material: THREE.Material) => new THREE.Mesh(new THREE.BoxGeometry(x, y, z), material);

    const estructura = new THREE.Group();
    for (let x = -2; x <= 2; x += 1) {
      const beam = box(.16, .22, 4.8, darkMetal);
      beam.position.set(x, -.4, 0);
      estructura.add(beam);
    }
    for (const z of [-2.15, 0, 2.15]) {
      const purlin = box(5.2, .14, .16, metal);
      purlin.position.set(0, -.18, z);
      estructura.add(purlin);
    }

    const planchas = new THREE.Group();
    for (const x of [-1.25, 1.25]) {
      const plane = box(2.38, .08, 4.5, sheet);
      plane.position.set(x, .04, 0);
      planchas.add(plane);
      for (let z = -2.1; z <= 2.1; z += .18) {
        const cell = box(2.25, .018, .015, new THREE.MeshBasicMaterial({ color: 0xc8f4ff, transparent: true, opacity: .5 }));
        cell.position.set(x, .09, z);
        planchas.add(cell);
      }
    }

    const perfiles = new THREE.Group();
    const perfilH = box(.16, .22, 4.6, metal);
    perfilH.position.set(0, .12, 0);
    perfiles.add(perfilH);
    for (const z of [-2.28, 2.28]) {
      const perfilU = box(5.25, .2, .13, metal);
      perfilU.position.set(0, .12, z);
      perfiles.add(perfilU);
    }

    const fijaciones = new THREE.Group();
    const screwMaterial = new THREE.MeshStandardMaterial({ color: 0xe8f0f4, metalness: .94, roughness: .16 });
    for (const x of [-2, -1, 0, 1, 2]) for (const z of [-1.9, 0, 1.9]) {
      const screw = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, .28, 18), screwMaterial);
      screw.position.set(x, .25, z);
      fijaciones.add(screw);
    }

    this.layers = [estructura, planchas, perfiles, fijaciones];
    this.layers.forEach((layer) => this.assembly?.add(layer));
    this.resizeObserver = new ResizeObserver(() => this.redimensionar());
    this.resizeObserver.observe(canvas.parentElement ?? canvas);
    this.redimensionar();
    this.renderLoop();
  }

  private redimensionar(): void {
    const canvas = (this.host.nativeElement as HTMLElement).querySelector<HTMLCanvasElement>('#proceso-canvas');
    const parent = canvas?.parentElement;
    if (!canvas || !parent || !this.renderer || !this.camera) return;
    const width = Math.max(1, parent.clientWidth);
    const height = Math.max(1, parent.clientHeight);
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }

  private renderLoop(): void {
    this.frame = requestAnimationFrame(() => this.renderLoop());
    if (!this.renderer || !this.scene || !this.camera || !this.assembly) return;
    if (document.hidden) return;
    this.renderedProgress += (this.targetProgress - this.renderedProgress) * .085;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const step = this.paso();
    const explode = this.despiece() ? 1 : 0;
    const reveal = Math.max(.015, 1 - Math.abs(this.renderedProgress - step / 3) * 2);
    this.assembly.rotation.y = -.38 + Math.sin(this.renderedProgress * Math.PI * 2) * .055;
    this.layers.forEach((layer, index) => {
      const visible = index <= step;
      layer.visible = visible;
      const targetY = explode * (index - 1.25) * .55;
      layer.position.y += (targetY - layer.position.y) * (reduce ? 1 : .12);
    });
    const light = this.iluminacion();
    const exposure = light === 'noche' ? .58 : light === 'calida' ? .93 : 1.08;
    this.renderer.toneMappingExposure += (exposure - this.renderer.toneMappingExposure) * .08;
    this.assembly.scale.setScalar(.94 + reveal * .04);
    this.renderer.render(this.scene, this.camera);
  }
}
