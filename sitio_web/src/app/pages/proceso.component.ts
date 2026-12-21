import { Component, DestroyRef, ElementRef, Injector, OnInit, afterNextRender, effect, inject, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import type * as Three from 'three';

const PASOS = [
  {
    titulo: 'Estructura de soporte',
    descripcion: 'Las vigas y los apoyos forman la base que recibe las planchas y distribuye el peso de la cubierta.',
    material: 'Vigas y puntos de apoyo',
    imagen: '/images/premium/estructura-conceptual-small.webp',
    ancho: 605,
    alto: 580,
    alt: 'Detalle de vigas metálicas y sus uniones',
  },
  {
    titulo: 'Planchas de policarbonato',
    descripcion: 'Las planchas cubren la estructura y dejan pasar la luz. El espesor y el acabado se eligen según el proyecto.',
    material: 'Policarbonato alveolar o sólido',
    imagen: '/images/premium/hero-policarbonato-small.webp',
    ancho: 635,
    alto: 620,
    alt: 'Detalle de los canales de una plancha alveolar translúcida',
  },
  {
    titulo: 'Perfiles de unión y cierre',
    descripcion: 'Los perfiles H unen planchas contiguas y los perfiles U rematan los bordes del sistema.',
    material: 'Perfiles H, U y cierres',
    imagen: '/images/premium/conector-aluminio-small.webp',
    ancho: 467,
    alto: 418,
    alt: 'Perfil de aluminio visto desde su extremo',
  },
  {
    titulo: 'Fijaciones y terminación',
    descripcion: 'La tornillería y las arandelas sujetan los componentes, y los sellos completan el acabado de las uniones.',
    material: 'Fijaciones, sellos y accesorios',
    imagen: '/images/premium/accesorios-fijacion-small.webp',
    ancho: 469,
    alto: 418,
    alt: 'Tornillos, arandelas y accesorios para la cubierta',
  },
] as const;

@Component({
  selector: 'app-proceso',
  imports: [RouterLink],
  templateUrl: './proceso.component.html',
  styleUrl: './proceso.component.css',
})
export class ProcesoComponent implements OnInit {
  readonly paso = signal(0);
  readonly pasos = PASOS;
  readonly luces = [
    { valor: 'dia', nombre: 'Día' },
    { valor: 'calida', nombre: 'Cálida' },
    { valor: 'noche', nombre: 'Noche' },
  ] as const;
  readonly despiece = signal(false);
  readonly iluminacion = signal<'dia' | 'noche' | 'calida'>('dia');
  readonly puedeVerModelo = signal(false);
  readonly modeloAbierto = signal(false);
  readonly modeloListo = signal(false);
  readonly modeloNoDisponible = signal(false);
  private readonly orientacion = signal(0);
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);
  private readonly canvas = viewChild<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly abrirModelo = viewChild<ElementRef<HTMLButtonElement>>('abrirModelo');
  private readonly tituloModelo = viewChild<ElementRef<HTMLElement>>('tituloModelo');
  private readonly etapasIlustradas = viewChild<ElementRef<HTMLElement>>('etapasIlustradas');
  private renderer?: Three.WebGLRenderer;
  private scene?: Three.Scene;
  private camera?: Three.PerspectiveCamera;
  private assembly?: Three.Group;
  private luzPrincipal?: Three.DirectionalLight;
  private layers: Three.Group[] = [];
  private frame = 0;
  private resizeObserver?: ResizeObserver;

  constructor() {
    effect((onCleanup) => {
      const canvas = this.canvas()?.nativeElement;
      if (!canvas) return;
      let activo = true;
      const alPerderContexto = () => this.mostrarIlustraciones();
      canvas.addEventListener('webglcontextlost', alPerderContexto, { once: true });
      onCleanup(() => {
        activo = false;
        canvas.removeEventListener('webglcontextlost', alPerderContexto);
        this.liberarModelo();
      });
      void import('three').then((three) => {
        if (!activo || !canvas.isConnected) return;
        this.iniciarModelo(canvas, three);
        this.modeloListo.set(true);
      }).catch(() => {
        if (!activo) return;
        this.mostrarIlustraciones();
      });
    });
    effect(() => {
      this.paso();
      this.despiece();
      this.orientacion();
      this.iluminacion();
      this.solicitarRender();
    });
  }

  ngOnInit(): void {
    const consulta = window.matchMedia('(min-width: 1024px) and (min-height: 640px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
    const actualizar = () => {
      const disponible = consulta.matches && document.documentElement.dataset['connection'] !== 'constrained';
      this.puedeVerModelo.set(disponible);
      if (!disponible) this.modeloAbierto.set(false);
    };
    actualizar();
    consulta.addEventListener('change', actualizar);
    this.destroyRef.onDestroy(() => consulta.removeEventListener('change', actualizar));
  }

  alternarModelo(): void {
    const abre = !this.modeloAbierto();
    if (abre && !this.puedeVerModelo()) return;
    this.modeloNoDisponible.set(false);
    this.modeloListo.set(false);
    this.modeloAbierto.set(abre);
    afterNextRender(() => {
      if (this.modeloAbierto() !== abre) return;
      (abre ? this.tituloModelo() : this.abrirModelo())?.nativeElement.focus();
    }, { injector: this.injector });
  }

  girar(sentido: -1 | 1): void {
    this.orientacion.update(angulo => Math.max(-Math.PI / 2, Math.min(Math.PI / 2, angulo + sentido * Math.PI / 6)));
  }

  restablecerVista(): void {
    this.orientacion.set(0);
    this.despiece.set(false);
    this.iluminacion.set('dia');
  }

  private mostrarIlustraciones(): void {
    this.modeloNoDisponible.set(true);
    this.modeloListo.set(false);
    this.modeloAbierto.set(false);
    afterNextRender(() => this.etapasIlustradas()?.nativeElement.focus(), { injector: this.injector });
  }

  private liberarModelo(): void {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.resizeObserver?.disconnect();
    this.resizeObserver = undefined;
    const geometrias = new Set<Three.BufferGeometry>();
    const materiales = new Set<Three.Material>();
    this.scene?.traverse((object) => {
      const mesh = object as Three.Mesh;
      if (!mesh.isMesh) return;
      geometrias.add(mesh.geometry);
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      materials.forEach(material => materiales.add(material));
    });
    geometrias.forEach(geometria => geometria.dispose());
    materiales.forEach(material => material.dispose());
    this.renderer?.dispose();
    this.renderer?.forceContextLoss();
    this.renderer = undefined;
    this.scene = undefined;
    this.camera = undefined;
    this.assembly = undefined;
    this.luzPrincipal = undefined;
    this.layers = [];
  }

  private iniciarModelo(canvas: HTMLCanvasElement, THREE: typeof Three): void {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(34, 1, .1, 50);
    this.camera.position.set(6.8, 5.7, 8.6);
    this.camera.lookAt(0, .55, 0);
    this.scene.add(new THREE.HemisphereLight(0xdff6ff, 0x102334, 2.2));
    const key = new THREE.DirectionalLight(0xffffff, 3.2);
    this.luzPrincipal = key;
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
    const canal = new THREE.MeshBasicMaterial({ color: 0xc8f4ff, transparent: true, opacity: .5 });
    const box = (x: number, y: number, z: number, material: Three.Material) => new THREE.Mesh(new THREE.BoxGeometry(x, y, z), material);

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
        const cell = box(2.25, .018, .015, canal);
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
    const area = canvas.parentElement ?? canvas;
    this.resizeObserver = new ResizeObserver(() => this.redimensionar(area));
    this.resizeObserver.observe(area);
    this.redimensionar(area);
  }

  private redimensionar(area: HTMLElement): void {
    if (!this.renderer || !this.camera) return;
    const width = Math.max(1, area.clientWidth);
    const height = Math.max(1, area.clientHeight);
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.solicitarRender();
  }

  private solicitarRender(): void {
    if (!this.renderer || this.frame) return;
    this.frame = requestAnimationFrame(() => this.render());
  }

  private render(): void {
    this.frame = 0;
    if (!this.renderer || !this.scene || !this.camera || !this.assembly) return;
    const step = this.paso();
    let enMovimiento = false;
    const acercar = (actual: number, objetivo: number): number => {
      if (Math.abs(actual - objetivo) < .006) return objetivo;
      enMovimiento = true;
      return actual + (objetivo - actual) * .17;
    };
    this.assembly.rotation.y = acercar(this.assembly.rotation.y, -.38 + this.orientacion());
    this.layers.forEach((layer, index) => {
      const visible = index <= step;
      const targetY = this.despiece() ? index * .69 : 0;
      if (!layer.visible && visible) layer.position.y = targetY + .46;
      layer.visible = visible;
      layer.position.y = visible ? acercar(layer.position.y, targetY) : targetY;
    });
    const light = this.iluminacion();
    const exposure = light === 'noche' ? .58 : light === 'calida' ? .93 : 1.08;
    this.luzPrincipal?.color.setHex(light === 'calida' ? 0xffc698 : light === 'noche' ? 0xa4c8ff : 0xffffff);
    this.renderer.toneMappingExposure = acercar(this.renderer.toneMappingExposure, exposure);
    this.renderer.render(this.scene, this.camera);
    if (enMovimiento) this.solicitarRender();
  }
}
