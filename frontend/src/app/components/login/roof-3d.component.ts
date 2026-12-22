import { CommonModule } from '@angular/common';
import { AfterViewInit, ChangeDetectorRef, Component, ElementRef, Input, OnChanges, OnDestroy, SimpleChanges, ViewChild, inject } from '@angular/core';
import type * as Three from 'three';

const FINISHES = {
  alveolar: { color: 0x38bdf8, edge: 0xbae6fd, opacity: 0.44 },
  solido: { color: 0x7dd3fc, edge: 0xe0f2fe, opacity: 0.28 },
  bronce: { color: 0xb45309, edge: 0xfde68a, opacity: 0.56 },
} as const;

type RoofFinish = keyof typeof FINISHES;

@Component({
  selector: 'app-roof-3d',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="roof-stage" [class.has-fallback]="!webglReady">
      <canvas #canvas class="roof-canvas" [attr.tabindex]="webglReady ? 0 : null"
        [attr.aria-hidden]="!webglReady ? 'true' : null" (keydown)="rotarConTeclado($event)"
        aria-label="Cubierta 3D. Usa las flechas para rotar y la tecla Inicio para volver a la vista original."></canvas>
      <div class="roof-fallback" *ngIf="!webglReady" aria-hidden="true">
        <svg viewBox="0 0 460 270" focusable="false">
          <ellipse cx="230" cy="236" rx="168" ry="18" fill="#071524" />
          <g class="fallback-frame">
            <rect x="82" y="138" width="12" height="90" rx="2" fill="#94A3B8" />
            <rect x="192" y="106" width="12" height="122" rx="2" fill="#CBD5E1" />
            <rect x="304" y="138" width="12" height="90" rx="2" fill="#94A3B8" />
            <rect x="368" y="114" width="11" height="114" rx="2" fill="#64748B" />
            <path d="M64 134L340 70L396 102L120 166L64 134Z" stroke="#CBD5E1" stroke-width="5" />
          </g>
          <path
            class="fallback-sheet"
            [class.exploded]="exploded"
            d="M58 124L342 58L404 94L120 160L58 124Z"
            [attr.fill]="fallbackFill"
            [attr.fill-opacity]="finish === 'solido' ? .3 : .52"
            [attr.stroke]="fallbackStroke"
            stroke-width="2" />
        </svg>
      </div>
      <p class="roof-status" *ngIf="!webglReady">Ilustración de la cubierta</p>
    </div>
  `,
  styles: [`
    :host { display: block; width: 100%; min-width: 0; }
    .roof-stage { position: relative; width: 100%; height: clamp(210px, 34vh, 390px); min-height: 210px; cursor: grab; touch-action: none; }
    .roof-canvas:focus-visible { outline: 2px solid #9beadf; outline-offset: -3px; }
    .roof-stage.has-fallback { cursor: default; touch-action: auto; }
    .roof-stage:active { cursor: grabbing; }
    .roof-canvas, .roof-fallback { display: block; width: 100%; height: 100%; }
    .roof-stage.has-fallback .roof-canvas { opacity: 0; }
    .roof-fallback { position: absolute; inset: 0; pointer-events: none; }
    .roof-fallback svg { display: block; width: 100%; height: 100%; }
    .fallback-sheet { transition: transform 400ms ease-out, fill 180ms ease-out, stroke 180ms ease-out; }
    .fallback-sheet.exploded { transform: translateY(-30px); }
    .roof-status { position: absolute; right: 0; bottom: 0; left: 0; margin: 0; color: #94a3b8; font-size:0.6875rem; text-align: center; }
    @media (max-width: 639px) {
      .roof-stage { height: 180px; }
    }
    @media (prefers-reduced-motion: reduce) {
      .fallback-sheet { transition: none; }
    }
  `],
})
export class Roof3dComponent implements AfterViewInit, OnChanges, OnDestroy {
  @Input() finish: RoofFinish = 'alveolar';
  @Input() exploded = false;
  @ViewChild('canvas') private canvas?: ElementRef<HTMLCanvasElement>;

  webglReady = false;
  private three?: typeof import('three');
  private renderer?: Three.WebGLRenderer;
  private scene?: Three.Scene;
  private camera?: Three.PerspectiveCamera;
  private root?: Three.Group;
  private beams?: Three.Group;
  private profiles?: Three.Group;
  private sheets?: Three.Group;
  private sheetMaterial?: Three.MeshPhysicalMaterial;
  private edgeMaterial?: Three.LineBasicMaterial;
  private resizeObserver?: ResizeObserver;
  private frameId = 0;
  private dragging = false;
  private lastX = 0;
  private lastY = 0;
  private targetX = 0.06;
  private targetY = -0.45;
  private explodeCurrent = 0;
  private readonly cambios = inject(ChangeDetectorRef);
  private disposables: Array<{ dispose: () => void }> = [];
  private destroyed = false;
  private initTimer = 0;
  private lastFrameAt = 0;

  get fallbackFill(): string {
    return this.finish === 'alveolar' ? '#38BDF8' : this.finish === 'solido' ? '#7DD3FC' : '#B45309';
  }

  get fallbackStroke(): string {
    return this.finish === 'bronce' ? '#FCD34D' : '#E0F2FE';
  }

  ngAfterViewInit(): void {
    if (typeof window === 'undefined' || window.innerWidth < 820) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    this.initTimer = window.setTimeout(() => void this.init(), 1500);
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['finish']) this.applyFinish();
    this.solicitarCuadro();
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    window.clearTimeout(this.initTimer);
    cancelAnimationFrame(this.frameId);
    this.resizeObserver?.disconnect();
    const canvas = this.canvas?.nativeElement;
    canvas?.removeEventListener('pointerdown', this.onPointerDown);
    canvas?.removeEventListener('pointermove', this.onPointerMove);
    canvas?.removeEventListener('pointerup', this.onPointerUp);
    canvas?.removeEventListener('pointercancel', this.onPointerUp);
    window.removeEventListener('resize', this.resize);
    this.disposables.forEach((item) => item.dispose());
    this.renderer?.dispose();
    this.scene?.clear();
  }

  private async init(): Promise<void> {
    const canvas = this.canvas?.nativeElement;
    if (!canvas) return;

    let THREE: typeof import('three');
    try {
      THREE = this.three = await import('three');
      if (this.destroyed) return;
      this.renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: true,
        powerPreference: 'low-power',
      });
    } catch {
      this.webglReady = false;
      return;
    }

    try {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      this.renderer.setClearColor(0x000000, 0);
      const scene = this.scene = new THREE.Scene();
      const camera = this.camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
      camera.position.set(5.4, 3.3, 6.2);
      camera.lookAt(0, 0.45, 0);

      scene.add(new THREE.AmbientLight(0xdbeafe, 0.85));
      const key = new THREE.DirectionalLight(0xffffff, 1.15);
      key.position.set(6, 9, 5);
      scene.add(key);
      const rim = new THREE.DirectionalLight(0x38bdf8, 0.85);
      rim.position.set(-6, 4, -5);
      scene.add(rim);

      const root = this.root = new THREE.Group();
      scene.add(root);
      this.buildFrame();
      this.buildRoof();
      this.buildGround();
      this.applyFinish();

      canvas.addEventListener('pointerdown', this.onPointerDown);
      canvas.addEventListener('pointermove', this.onPointerMove);
      canvas.addEventListener('pointerup', this.onPointerUp);
      canvas.addEventListener('pointercancel', this.onPointerUp);
      if (typeof ResizeObserver !== 'undefined') {
        this.resizeObserver = new ResizeObserver(() => this.resize());
        this.resizeObserver.observe(canvas);
      } else {
        window.addEventListener('resize', this.resize);
      }
      this.resize();
      this.webglReady = true;
      this.cambios.markForCheck();
      this.solicitarCuadro();
    } catch {
      this.webglReady = false;
      cancelAnimationFrame(this.frameId);
      this.renderer?.dispose();
      this.scene?.clear();
    }
  }

  private buildFrame(): void {
    const THREE = this.three;
    if (!this.root || !THREE) return;
    const aluminum = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.78, roughness: 0.28 });
    const darkAluminum = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.7, roughness: 0.35 });
    this.disposables.push(aluminum, darkAluminum);

    const frame = new THREE.Group();
    const pillarPositions: Array<[number, number, number]> = [
      [-2.35, 1.15, 1.55], [2.35, 1.15, 1.55], [-2.35, -1.15, 2.02], [2.35, -1.15, 2.02],
    ];
    for (const [x, z, height] of pillarPositions) {
      const pillarGeometry = new THREE.BoxGeometry(0.16, height, 0.16);
      const baseGeometry = new THREE.BoxGeometry(0.36, 0.06, 0.36);
      this.disposables.push(pillarGeometry, baseGeometry);
      const pillar = new THREE.Mesh(pillarGeometry, aluminum);
      pillar.position.set(x, -0.9 + height / 2, z);
      frame.add(pillar);
      const base = new THREE.Mesh(baseGeometry, darkAluminum);
      base.position.set(x, -0.9, z);
      frame.add(base);
    }
    this.root.add(frame);

    this.beams = new THREE.Group();
    this.beams.rotation.x = -0.19;
    this.beams.position.y = 0.88;
    const beamGeometry = new THREE.BoxGeometry(5.1, 0.12, 0.12);
    this.disposables.push(beamGeometry);
    for (const z of [-1.12, 0, 1.12]) {
      const beam = new THREE.Mesh(beamGeometry, aluminum);
      beam.position.z = z;
      this.beams.add(beam);
    }
    this.root.add(this.beams);
  }

  private buildRoof(): void {
    const THREE = this.three;
    if (!this.root || !THREE) return;
    const sheetCount = 5;
    const width = 5 / sheetCount;
    const profileMaterial = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.22 });
    this.sheetMaterial = new THREE.MeshPhysicalMaterial({
      color: FINISHES.alveolar.color,
      transparent: true,
      opacity: FINISHES.alveolar.opacity,
      roughness: 0.16,
      metalness: 0.05,
      clearcoat: 0.9,
      clearcoatRoughness: 0.12,
    });
    this.edgeMaterial = new THREE.LineBasicMaterial({ color: FINISHES.alveolar.edge, transparent: true, opacity: 0.8 });
    this.disposables.push(profileMaterial, this.sheetMaterial, this.edgeMaterial);

    this.profiles = new THREE.Group();
    this.profiles.rotation.x = -0.19;
    this.profiles.position.y = 0.96;
    const profileGeometry = new THREE.BoxGeometry(0.065, 0.08, 2.75);
    this.disposables.push(profileGeometry);
    for (let index = 0; index <= sheetCount; index++) {
      const profile = new THREE.Mesh(profileGeometry, profileMaterial);
      profile.position.x = -2.5 + index * width;
      this.profiles.add(profile);
    }
    this.root.add(this.profiles);

    this.sheets = new THREE.Group();
    this.sheets.rotation.x = -0.19;
    this.sheets.position.y = 1.03;
    const sheetGeometry = new THREE.BoxGeometry(width - 0.08, 0.055, 2.72);
    const ribGeometry = new THREE.BoxGeometry(0.018, 0.062, 2.7);
    const edgeGeometry = new THREE.EdgesGeometry(sheetGeometry);
    this.disposables.push(sheetGeometry, ribGeometry, edgeGeometry);
    for (let index = 0; index < sheetCount; index++) {
      const x = -2.5 + width / 2 + index * width;
      const panel = new THREE.Mesh(sheetGeometry, this.sheetMaterial);
      panel.position.x = x;
      this.sheets.add(panel);
      const edges = new THREE.LineSegments(edgeGeometry, this.edgeMaterial);
      edges.position.x = x;
      this.sheets.add(edges);
      for (let ribIndex = -2; ribIndex <= 2; ribIndex++) {
        const rib = new THREE.Mesh(ribGeometry, this.sheetMaterial);
        rib.position.x = x + ribIndex * 0.16;
        this.sheets.add(rib);
      }
    }
    this.root.add(this.sheets);
  }

  private buildGround(): void {
    const THREE = this.three;
    if (!this.root || !THREE) return;
    const geometry = new THREE.PlaneGeometry(6.8, 3.8);
    const material = new THREE.MeshBasicMaterial({ color: 0x06101c, transparent: true, opacity: 0.45 });
    this.disposables.push(geometry, material);
    const ground = new THREE.Mesh(geometry, material);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.94;
    this.root.add(ground);
  }

  private applyFinish(): void {
    const finish = FINISHES[this.finish];
    this.sheetMaterial?.color.setHex(finish.color);
    if (this.sheetMaterial) this.sheetMaterial.opacity = finish.opacity;
    this.edgeMaterial?.color.setHex(finish.edge);
  }

  private resize(): void {
    const canvas = this.canvas?.nativeElement;
    if (!canvas || !this.renderer || !this.camera) return;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (width < 10 || height < 10) return;
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.solicitarCuadro();
  }

  private solicitarCuadro(): void {
    if (this.webglReady && !this.frameId) this.frameId = requestAnimationFrame(this.animate);
  }

  private animate = (now: number): void => {
    this.frameId = 0;
    if (!this.renderer || !this.scene || !this.camera || !this.root) return;
    if (this.lastFrameAt && now - this.lastFrameAt < 25) {
      this.solicitarCuadro();
      return;
    }
    this.lastFrameAt = now;
    const destino = this.exploded ? 1 : 0;
    const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const acercar = (actual: number, objetivo: number) =>
      reducido || Math.abs(objetivo - actual) < .002 ? objetivo : actual + (objetivo - actual) * .16;

    this.root.rotation.y = acercar(this.root.rotation.y, this.targetY);
    this.root.rotation.x = acercar(this.root.rotation.x, this.targetX);
    this.explodeCurrent = acercar(this.explodeCurrent, destino);
    if (this.beams) this.beams.position.y = 0.88 + this.explodeCurrent * 0.25;
    if (this.profiles) this.profiles.position.y = 0.96 + this.explodeCurrent * 0.72;
    if (this.sheets) this.sheets.position.y = 1.03 + this.explodeCurrent * 1.25;
    try {
      this.renderer.render(this.scene, this.camera);
      if (this.root.rotation.y !== this.targetY || this.root.rotation.x !== this.targetX || this.explodeCurrent !== destino) {
        this.solicitarCuadro();
      }
    } catch {
      this.webglReady = false;
      this.renderer.dispose();
      this.cambios.markForCheck();
    }
  };

  rotarConTeclado(evento: KeyboardEvent): void {
    switch (evento.key) {
      case 'ArrowLeft': this.targetY -= .16; break;
      case 'ArrowRight': this.targetY += .16; break;
      case 'ArrowUp': this.targetX = Math.max(-.22, this.targetX - .08); break;
      case 'ArrowDown': this.targetX = Math.min(.42, this.targetX + .08); break;
      case 'Home': this.targetX = .06; this.targetY = -.45; break;
      default: return;
    }
    evento.preventDefault();
    this.solicitarCuadro();
  }

  private onPointerDown = (event: PointerEvent): void => {
    this.dragging = true;
    this.lastX = event.clientX;
    this.lastY = event.clientY;
    this.canvas?.nativeElement.setPointerCapture(event.pointerId);
  };

  private onPointerMove = (event: PointerEvent): void => {
    if (!this.dragging) return;
    this.targetY += (event.clientX - this.lastX) * 0.009;
    this.targetX = Math.max(-0.22, Math.min(0.42, this.targetX + (event.clientY - this.lastY) * 0.006));
    this.lastX = event.clientX;
    this.lastY = event.clientY;
    this.solicitarCuadro();
  };

  private onPointerUp = (event: PointerEvent): void => {
    this.dragging = false;
    if (this.canvas?.nativeElement.hasPointerCapture(event.pointerId)) {
      this.canvas.nativeElement.releasePointerCapture(event.pointerId);
    }
  };
}
