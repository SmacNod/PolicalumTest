import { Component, OnInit, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { GaleriaMaterialesComponent } from '../components/galeria-materiales.component';
import { CmsStore } from '../core/cms.store';
import { EmpresaStore } from '../core/empresa.store';
import { ProyectoPublico } from '../core/models';
import { PortalApi, mensajeError } from '../core/portal.api';
import { LegalDocumentComponent } from '../components/legal-document.component';

@Component({
  selector: 'app-privacidad',
  imports: [LegalDocumentComponent],
  template: `<app-legal-document tipo="privacidad" titulo="Privacidad explicada con claridad." introduccion="Conoce qué información se usa para atender tu solicitud y cómo puedes ejercer control sobre ella." [texto]="cms.paquete()?.textoPrivacidad || ''" [fallback]="fallback()" />`,
})
export class PrivacidadComponent {
  readonly cms = inject(CmsStore);
  readonly marca = inject(EmpresaStore);
  fallback(): string[] {
    const nombre = this.marca.empresa().nombreComercial || 'POLICALUM';
    return [
      `${nombre} trata los datos que ingresas en catálogo, cotización y contacto para responder tu solicitud y llevar su seguimiento comercial.`,
      'Podemos solicitar nombre, documento, razón social, correo, teléfono, distrito de entrega y detalle de productos. El procesamiento debe limitarse a estos fines operativos.',
      'La información se utiliza para preparar cotizaciones, comunicar disponibilidad, coordinar entregas y atender reclamos. No se publica ni se vende.',
      'El carrito se conserva en tu navegador. Las operaciones que requieren confirmación del servidor no se presentan como completadas sin respuesta del ERP.',
      'Puedes pedir acceso, actualización o retiro de tus datos mediante el correo y los canales publicados en Contacto, sujeto a obligaciones contables o legales aplicables.',
    ];
  }
}

@Component({
  selector: 'app-terminos',
  imports: [LegalDocumentComponent],
  template: `<app-legal-document tipo="terminos" titulo="Condiciones sin letra pequeña." introduccion="Consulta cómo funcionan catálogo, stock, cotización, medidas, entrega y confirmación de pedidos." [texto]="cms.paquete()?.textoTerminos || ''" [fallback]="fallback()" />`,
})
export class TerminosComponent {
  readonly cms = inject(CmsStore);
  readonly marca = inject(EmpresaStore);
  fallback(): string[] {
    return [
      `El catálogo muestra precios y disponibilidad publicados por ${this.marca.empresa().nombreComercial || 'POLICALUM'}. Una ficha o un carrito no reserva stock ni cierra una venta.`,
      'La cotización confirma cantidades, fracciones, precios, movilidad, impuestos y demás cargos vigentes. Su aceptación requiere respuesta válida del sistema.',
      'El stock puede variar. La disponibilidad final se valida antes de confirmar la operación y no debe interpretarse como reserva anticipada.',
      'Las imágenes orientan la selección. Medida, corte, espesor, color, fijaciones, tolerancias y entrega se confirman en la atención técnica o comercial.',
      'El despacho o recojo se coordina según destino, disponibilidad y condiciones aprobadas. Las modificaciones o reclamos se tramitan por los canales publicados.',
    ];
  }
}

function lineasDe(texto?: string): string[] {
  return (texto ?? '').split(/\n+/).map((linea) => linea.trim()).filter(Boolean);
}

@Component({
  selector: 'app-envios',
  imports: [RouterLink],
  styleUrl: './legal.component.css',
  template: `
    <main class="editorial-policy editorial-policy--envios">
      <header class="editorial-policy-hero"><div class="wrap">
        <p class="eyebrow">Entrega y coordinación</p><h1>Envíos y cambios</h1>
        <p class="lead">Conoce cómo coordinamos despacho, recojo y revisión de materiales.</p>
        <div class="editorial-policy-mark" aria-hidden="true"><span>POLI</span><i></i><b>CALUM</b></div>
      </div></header>
      <section class="editorial-policy-content"><div class="wrap">
        <div class="editorial-policy-list">
          <article class="editorial-policy-item"><span>01</span><div><h2>Coordinación de entrega</h2><p>Este sitio no cobra en línea. El despacho, el recojo en sede y cualquier cambio de medida se confirman con ventas por WhatsApp, por el formulario de contacto o al aceptar la cotización.</p></div></article>
          <article class="editorial-policy-item"><span>02</span><div><h2>Disponibilidad</h2><p>El stock publicado es el del almacén al momento de consultar. Una ficha no aparta el material.</p></div></article>
          <article class="editorial-policy-item"><span>03</span><div><h2>Revisión de producto</h2><p>Si el producto llega con un daño de origen, escríbenos con tus datos y el número de cotización o de pedido para revisarlo.</p></div></article>
        </div>
        <aside class="editorial-policy-contact"><span class="eyebrow">¿Necesitas coordinar?</span><h2>Hablemos de tu entrega.</h2><a class="btn btn-primary" routerLink="/contacto">Ver contacto y sedes</a></aside>
      </div></section>
    </main>
  `,
})
export class EnviosComponent {}

@Component({
  selector: 'app-nosotros',
  template: `
    <article class="legal section">
      <p class="kicker">Empresa</p>
      <h1>{{ marca.empresa().nombreComercial }}</h1>
      <p>{{ marca.empresa().razonSocial || marca.empresa().nombreComercial }} atiende obras e industria con policarbonato y accesorios. Te acompañamos en la selección de materiales, desde la primera idea hasta la coordinación de tu pedido.</p>
      @if (marca.empresa().direccion) { <p>Dirección: {{ marca.empresa().direccion }}</p> }
      @if (marca.empresa().telefono) { <p>Teléfono: {{ marca.empresa().telefono }}</p> }
      @if (marca.empresa().email) { <p>Correo: {{ marca.empresa().email }}</p> }
      <p><a routerLink="/reclamaciones">Libro de reclamaciones</a></p>
    </article>
    <app-galeria-materiales />
  `,
  imports: [RouterLink, GaleriaMaterialesComponent],
})
export class NosotrosComponent {
  readonly marca = inject(EmpresaStore);
}

@Component({
  selector: 'app-garantia',
  styleUrl: './legal.component.css',
  template: `
    <main class="editorial-policy editorial-policy--garantia">
      <header class="editorial-policy-hero"><div class="wrap"><p class="eyebrow">Material y respaldo</p><h1>Garantía de fábrica</h1><p class="lead">Una revisión ordenada ayuda a evaluar cada caso con la información necesaria.</p><div class="editorial-policy-mark" aria-hidden="true"><span>POLI</span><i></i><b>CALUM</b></div></div></header>
      <section class="editorial-policy-content"><div class="wrap">
        <div class="editorial-policy-list">
          @if (partes().length) { @for (parrafo of partes(); track $index) { <article class="editorial-policy-item"><span>0{{ $index + 1 }}</span><div><h2>Información de garantía</h2><p>{{ parrafo }}</p></div></article> } }
          @else {
            <article class="editorial-policy-item"><span>01</span><div><h2>Alcance de revisión</h2><p>La garantía cubre defectos de fabricación del material, no el daño por un corte, una fijación o un almacenaje distintos a la recomendación de ventas.</p></div></article>
            <article class="editorial-policy-item"><span>02</span><div><h2>Datos para evaluar el caso</h2><p>Para revisarla necesitamos la cotización o el pedido, fotos del material y la fecha de entrega. El aviso entra por el libro de reclamaciones y queda en Mensajes web.</p></div></article>
            <article class="editorial-policy-item"><span>03</span><div><h2>Resolución</h2><p>El cambio o la reposición se confirma después de esa revisión. Este sitio no reemplaza el comprobante de venta.</p></div></article>
          }
        </div><aside class="editorial-policy-contact"><span class="eyebrow">Atención comercial</span><h2>Comparte los datos de tu caso.</h2><a class="btn btn-primary" routerLink="/reclamaciones">Ir al libro de reclamaciones</a></aside>
      </div></section>
    </main>
  `,
})
export class GarantiaComponent {
  readonly cms = inject(CmsStore);
  partes(): string[] { return lineasDe(this.cms.paquete()?.textoGarantia); }
}

@Component({
  selector: 'app-faq',
  template: `
    <article class="legal section">
      <h1>Preguntas frecuentes</h1>
      @if (partes().length) {
        @for (parrafo of partes(); track $index) { <p>{{ parrafo }}</p> }
      } @else {
        <details class="faq-item"><summary>¿El precio de la ficha es el final?</summary><p>Es el precio de venta del almacén. La cotización suma la utilidad, la movilidad del distrito y los otros cargos que estén publicados en el ERP.</p></details>
        <details class="faq-item"><summary>¿Agregar al carrito aparta el stock?</summary><p>No. El carrito queda en este navegador. El stock se mueve cuando ventas convierte la cotización aceptada en una venta.</p></details>
        <details class="faq-item"><summary>¿Puedo cotizar sin pagar en línea?</summary><p>Sí. Envías la cotización y el equipo la ve en el ERP, con un aviso. Puedes escribir por WhatsApp desde el mismo resultado.</p></details>
        <details class="faq-item"><summary>¿Qué pasa si el sitio no carga el catálogo?</summary><p>Si ya lo habías abierto, se muestra el último catálogo guardado en el navegador y un aviso de que no hay conexión con el servidor.</p></details>
      }
    </article>
  `,
})
export class FaqComponent {
  readonly cms = inject(CmsStore);
  partes(): string[] { return lineasDe(this.cms.paquete()?.textoFaq); }
}

@Component({
  selector: 'app-cookies',
  styleUrl: './legal.component.css',
  template: `
    <main class="editorial-policy editorial-policy--cookies"><header class="editorial-policy-hero"><div class="wrap"><p class="eyebrow">Preferencias del sitio</p><h1>Política de cookies</h1><p class="lead">Información sobre el almacenamiento local esencial para el funcionamiento del sitio.</p><div class="editorial-policy-mark" aria-hidden="true"><span>POLI</span><i></i><b>CALUM</b></div></div></header>
      <section class="editorial-policy-content"><div class="wrap"><div class="editorial-policy-list">
        <article class="editorial-policy-item"><span>01</span><div><h2>Almacenamiento esencial</h2><p>Este sitio usa únicamente almacenamiento local esencial para recordar el tema visual, el carrito y el consentimiento de cookies.</p></div></article>
        <article class="editorial-policy-item"><span>02</span><div><h2>Tu consentimiento</h2><p>No activamos analítica ni publicidad antes de tu consentimiento. Puedes retirar el consentimiento eliminando los datos de este sitio desde tu navegador.</p></div></article>
        <article class="editorial-policy-item editorial-policy-note"><span>!</span><div><h2>Estado del documento</h2><p>Borrador sujeto a revisión legal.</p></div></article>
      </div><aside class="editorial-policy-contact"><span class="eyebrow">Control de preferencias</span><h2>Tu navegación queda en tus manos.</h2><a class="btn btn-primary" routerLink="/contacto">Consultar con Policalum</a></aside></div></section>
    </main>
  `,
  imports: [RouterLink],
})
export class CookiesComponent {}

@Component({
  selector: 'app-seguridad',
  styleUrl: './legal.component.css',
  template: `
    <main class="editorial-policy editorial-policy--seguridad"><header class="editorial-policy-hero"><div class="wrap"><p class="eyebrow">Cuenta y pagos</p><h1>Seguridad de pagos y cuentas</h1><p class="lead">Consulta las consideraciones de seguridad asociadas a las operaciones digitales.</p><div class="editorial-policy-mark" aria-hidden="true"><span>POLI</span><i></i><b>CALUM</b></div></div></header>
      <section class="editorial-policy-content"><div class="wrap"><div class="editorial-policy-list">
        <article class="editorial-policy-item"><span>01</span><div><h2>Datos de pago</h2><p>Las operaciones de pago se realizan o se habilitarán mediante un proveedor externo. Los datos de tarjeta no deben enviarse a POLICALUM ni almacenarse en este sitio.</p></div></article>
        <article class="editorial-policy-item"><span>02</span><div><h2>Acceso y notificaciones</h2><p>Las notificaciones deben verificar su firma en el servidor. Las sesiones y credenciales se protegerán con control de acceso, registro de auditoría y límites de intento.</p></div></article>
        <article class="editorial-policy-item editorial-policy-note"><span>!</span><div><h2>Estado del documento</h2><p>Borrador sujeto a revisión técnica y legal.</p></div></article>
      </div><aside class="editorial-policy-contact"><span class="eyebrow">Atención Policalum</span><h2>¿Tienes una consulta sobre tu cuenta?</h2><a class="btn btn-primary" routerLink="/contacto">Ver contacto y sedes</a></aside></div></section>
    </main>
  `,
  imports: [RouterLink],
})
export class SeguridadComponent {}

@Component({
  selector: 'app-cambios',
  styleUrl: './legal.component.css',
  template: `
    <main class="editorial-policy editorial-policy--cambios"><header class="editorial-policy-hero"><div class="wrap"><p class="eyebrow">Atención posventa</p><h1>Cambios, devoluciones y garantía</h1><p class="lead">Revisa qué información se considera al solicitar la evaluación de un material.</p><div class="editorial-policy-mark" aria-hidden="true"><span>POLI</span><i></i><b>CALUM</b></div></div></header>
      <section class="editorial-policy-content"><div class="wrap"><div class="editorial-policy-list">
        <article class="editorial-policy-item"><span>01</span><div><h2>Material a medida</h2><p>Los materiales cortados a medida requieren revisión previa antes de aceptar un cambio o devolución. El producto debe conservar embalaje, medidas y estado de recepción.</p></div></article>
        <article class="editorial-policy-item"><span>02</span><div><h2>Registro de incidencia</h2><p>Si una plancha o accesorio llega defectuoso, registra la incidencia con fotos, número de pedido o cotización y fecha de entrega.</p></div></article>
        <article class="editorial-policy-item"><span>03</span><div><h2>Verificación</h2><p>Los cambios se aprueban después de verificar el producto y quedan sujetos a los términos acordados con ventas.</p></div></article>
        <article class="editorial-policy-item editorial-policy-note"><span>!</span><div><h2>Estado del documento</h2><p>Borrador sujeto a revisión legal.</p></div></article>
      </div><aside class="editorial-policy-contact"><span class="eyebrow">¿Necesitas ayuda?</span><h2>Comparte el detalle de tu solicitud.</h2><a class="btn btn-primary" routerLink="/reclamaciones">Ir al libro de reclamaciones</a></aside></div></section>
    </main>
  `,
  imports: [RouterLink],
})
export class CambiosComponent {}

@Component({
  selector: 'app-seguimiento',
  template: `
    <article class="legal section seguimiento">
      <p class="kicker">Seguimiento</p>
      <h1>Consulta tu pedido</h1>
      <p>Ingresa el código publicado en tu confirmación para consultar el estado real del ERP.</p>
      <form class="panel" (submit)="$event.preventDefault()">
        <label class="field"><span>Código de pedido</span><input class="input" name="codigo" placeholder="Ej. PED-000123" /></label>
        <button type="submit" class="btn btn-primary">Consultar estado</button>
      </form>
      <p class="muted">La consulta segura requiere habilitar el servicio público de seguimiento en el ERP.</p>
    </article>
  `,
})
export class SeguimientoComponent {}

@Component({
  selector: 'app-cuenta',
  template: `
    <article class="legal section">
      <p class="kicker">Cuenta</p>
      <h1>Mi cuenta</h1>
      <p>Desde esta sección podrás consultar pedidos, cotizaciones, comprobantes, direcciones y datos de facturación.</p>
      <div class="hero-actions">
        <a class="btn btn-primary" routerLink="/seguimiento">Consultar pedido</a>
        <a class="btn btn-line" routerLink="/cotizar">Ver cotizaciones</a>
      </div>
      <p class="muted">El inicio de sesión, registro y descarga de comprobantes se habilitarán al conectar los servicios de identidad del ERP.</p>
    </article>
  `,
  imports: [RouterLink],
})
export class CuentaComponent {}

@Component({
  selector: 'app-not-found',
  template: `
    <article class="empty-state">
      <p class="kicker">Error 404</p>
      <h1>Esta medida no encaja con la ruta.</h1>
      <p>La página que buscas no existe o cambió de dirección.</p>
      <a class="btn btn-primary" routerLink="/">Volver al inicio</a>
    </article>
  `,
  imports: [RouterLink],
})
export class NotFoundComponent {}

@Component({
  selector: 'app-error-500',
  template: `
    <article class="empty-state">
      <p class="kicker">Error 500</p>
      <h1>El servicio está tomando un descanso.</h1>
      <p>No pudimos completar la operación. Inténtalo nuevamente; tu carrito y tus datos se conservan en este navegador.</p>
      <a class="btn btn-primary" routerLink="/">Volver al inicio</a>
    </article>
  `,
  imports: [RouterLink],
})
export class Error500Component {}

@Component({
  selector: 'app-blog',
  imports: [RouterLink],
  styleUrl: './legal.component.css',
  template: `
    <main class="journal-experience"><header class="journal-hero"><div class="wrap"><span class="eyebrow">Ideas en material</span><h1>Blog y obras</h1><p class="lead">Ideas, aplicaciones y detalles de nuestros proyectos para inspirar tu próximo espacio.</p><a class="btn btn-primary" routerLink="/portafolio">Explorar proyectos</a><span class="journal-hero-index" aria-hidden="true">POLICALUM / CUADERNO DE OBRA</span></div></header>
    <section class="journal-content section"><div class="wrap"><div class="journal-content-heading"><div><span class="eyebrow">Cuaderno de obra</span><h2>Ideas y proyectos</h2></div><span class="journal-rule" aria-hidden="true"></span></div>
      @if (cargando()) { <p class="muted journal-state" role="status">Cargando proyectos…</p> }
      @if (error()) { <p class="alert journal-state" role="alert">{{ error() }}</p> }
      @if (!cargando() && !obras().length && !error()) { <div class="journal-empty"><span aria-hidden="true">01 / CAMPO</span><h3>Todavía no hay proyectos publicados.</h3><p>Mientras se publican nuevas obras, puedes explorar las aplicaciones y materiales disponibles.</p><a class="text-link" routerLink="/aplicaciones">Ver aplicaciones →</a></div> }
      <div class="product-grid journal-grid">
        @for (obra of obras(); track obra.id) {
          <article class="tile">
            <h3>{{ obra.titulo }}</h3>
            <p class="muted">{{ obra.descripcion }}</p>
          </article>
        }
      </div>
    </div></section></main>
  `,
})
export class BlogComponent implements OnInit {
  private readonly api = inject(PortalApi);
  private readonly cms = inject(CmsStore);
  readonly obras = signal<ProyectoPublico[]>([]);
  readonly error = signal('');
  readonly cargando = signal(true);

  constructor() {
    effect(() => {
      if (this.cms.cambiosPublicos() > 0) this.cargar();
    });
  }

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    this.error.set('');
    this.api.portafolio().subscribe({
      next: (lista) => {
        this.obras.set(lista ?? []);
        this.cargando.set(false);
      },
      error: (error: unknown) => {
        this.obras.set([]);
        this.error.set(mensajeError(error));
        this.cargando.set(false);
      },
    });
  }
}
