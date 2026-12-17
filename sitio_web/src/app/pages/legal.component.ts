import { Component, OnInit, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { GaleriaMaterialesComponent } from '../components/galeria-materiales.component';
import { CmsStore } from '../core/cms.store';
import { EmpresaStore } from '../core/empresa.store';
import { ProyectoPublico } from '../core/models';
import { PortalApi, mensajeError } from '../core/portal.api';

@Component({
  selector: 'app-privacidad',
  template: `
    <article class="legal section">
      <h1>Política de privacidad</h1>
      @if (partes().length) {
        @for (parrafo of partes(); track $index) { <p>{{ parrafo }}</p> }
      } @else {
        <p>{{ marca.empresa().nombreComercial }} trata los datos que dejas en el catálogo, la cotización y el contacto para responder tu pedido y llevar el seguimiento comercial.</p>
        <p>Pedimos nombre, RUC, razón social, correo, teléfono, distrito de entrega y el detalle de productos. Esos datos se guardan en el ERP, en cotizaciones o en Mensajes web. El teléfono, el correo y el RUC de la empresa que ves en el sitio son los mismos que figuran en la configuración del ERP.</p>
        <p>Usamos esa información para armar la cotización, avisar a ventas, coordinar la entrega y atender un reclamo. No la vendemos ni la publicamos. El acceso lo tiene el equipo de ventas y administración.</p>
        <p>Los precios de costo, los proveedores y el margen interno no se muestran en este sitio. El carrito queda guardado en tu navegador para que puedas retomarlo; no se envía hasta que cotizas o escribes por el chat.</p>
        <p>Puedes pedir la actualización o el retiro de tus datos de contacto escribiendo al correo publicado en Contacto. Conservamos la cotización el tiempo que la operación comercial y la contabilidad lo exijan.</p>
        <p>Este sitio no procesa pagos. Si más adelante se habilita un cobro en línea, esta política se ampliará antes de usarlo.</p>
      }
    </article>
  `,
})
export class PrivacidadComponent {
  readonly cms = inject(CmsStore);
  readonly marca = inject(EmpresaStore);
  partes(): string[] { return lineasDe(this.cms.paquete()?.textoPrivacidad); }
}

@Component({
  selector: 'app-terminos',
  template: `
    <article class="legal section">
      <h1>Términos y condiciones</h1>
      @if (partes().length) {
        @for (parrafo of partes(); track $index) { <p>{{ parrafo }}</p> }
      } @else {
        <p>El catálogo muestra precios de venta y disponibilidad tomados del inventario de {{ marca.empresa().nombreComercial }}. Una ficha en línea no reserva stock ni cierra una venta.</p>
        <p>Agregar un producto al carrito lo guarda en este navegador. La cotización formal recalcula materiales, utilidad, movilidad y otros cargos con el formato publicado en el ERP. Esa propuesta tiene la vigencia que devuelve el sistema.</p>
        <p>Ventas puede corregir utilidad, pasaje u otros cargos. Si lo hace, el documento indica qué cambió. El acuerdo, el comprobante y la entrega se confirman por WhatsApp, por el chat o en sede.</p>
        <p>La movilidad depende del distrito de Trujillo y de la cantidad de piezas, según la tarifa vigente en el ERP. Un distrito sin tarifa no se puede cotizar.</p>
        <p>Las imágenes y descripciones orientan la compra. La medida, el corte y la disponibilidad se confirman en la cotización atendida por ventas. Este sitio no cobra en línea.</p>
        <p>Usar el sitio implica aceptar estas condiciones y la política de privacidad.</p>
      }
    </article>
  `,
})
export class TerminosComponent {
  readonly cms = inject(CmsStore);
  readonly marca = inject(EmpresaStore);
  partes(): string[] { return lineasDe(this.cms.paquete()?.textoTerminos); }
}

function lineasDe(texto?: string): string[] {
  return (texto ?? '').split(/\n+/).map((linea) => linea.trim()).filter(Boolean);
}

@Component({
  selector: 'app-envios',
  template: `
    <article class="legal section">
      <h1>Envíos y cambios</h1>
      <p>Este sitio no cobra en línea. El despacho, el recojo en sede y cualquier cambio de medida se confirman con ventas por WhatsApp, por el formulario de contacto o al aceptar la cotización.</p>
      <p>El stock publicado es el del almacén al momento de consultar. Una ficha no aparta el material.</p>
      <p>Si el producto llega con un daño de origen, escríbenos con tus datos y el número de cotización o de pedido para revisarlo.</p>
    </article>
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
  template: `
    <article class="legal section">
      <h1>Garantía de fábrica</h1>
      @if (partes().length) {
        @for (parrafo of partes(); track $index) { <p>{{ parrafo }}</p> }
      } @else {
        <p>La garantía cubre defectos de fabricación del material, no el daño por un corte, una fijación o un almacenaje distintos a la recomendación de ventas.</p>
        <p>Para revisarla necesitamos la cotización o el pedido, fotos del material y la fecha de entrega. El aviso entra por el libro de reclamaciones y queda en Mensajes web.</p>
        <p>El cambio o la reposición se confirma después de esa revisión. Este sitio no reemplaza el comprobante de venta.</p>
      }
    </article>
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
  template: `
    <article class="legal section">
      <h1>Política de cookies</h1>
      <p>Este sitio usa únicamente almacenamiento local esencial para recordar el tema visual, el carrito y el consentimiento de cookies.</p>
      <p>No activamos analítica ni publicidad antes de tu consentimiento. Puedes retirar el consentimiento eliminando los datos de este sitio desde tu navegador.</p>
      <p><strong>Borrador sujeto a revisión legal.</strong></p>
    </article>
  `,
})
export class CookiesComponent {}

@Component({
  selector: 'app-seguridad',
  template: `
    <article class="legal section">
      <h1>Seguridad de pagos y cuentas</h1>
      <p>Las operaciones de pago se realizan o se habilitarán mediante un proveedor externo. Los datos de tarjeta no deben enviarse a POLICALUM ni almacenarse en este sitio.</p>
      <p>Las notificaciones deben verificar su firma en el servidor. Las sesiones y credenciales se protegerán con control de acceso, registro de auditoría y límites de intento.</p>
      <p><strong>Borrador sujeto a revisión técnica y legal.</strong></p>
    </article>
  `,
})
export class SeguridadComponent {}

@Component({
  selector: 'app-cambios',
  template: `
    <article class="legal section">
      <h1>Cambios, devoluciones y garantía</h1>
      <p>Los materiales cortados a medida requieren revisión previa antes de aceptar un cambio o devolución. El producto debe conservar embalaje, medidas y estado de recepción.</p>
      <p>Si una plancha o accesorio llega defectuoso, registra la incidencia con fotos, número de pedido o cotización y fecha de entrega.</p>
      <p>Los cambios se aprueban después de verificar el producto y quedan sujetos a los términos acordados con ventas.</p>
      <p><strong>Borrador sujeto a revisión legal.</strong></p>
    </article>
  `,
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
  template: `
    <article class="section journal">
      <header class="page-intro">
      <p class="kicker">Noticias</p>
      <h1>Blog y obras</h1>
      <p class="lead">Ideas, aplicaciones y detalles de nuestros proyectos para inspirar tu próximo espacio.</p>
      </header>
      @if (cargando()) { <p class="muted" role="status">Cargando proyectos…</p> }
      @if (error()) { <p class="alert" role="alert">{{ error() }}</p> }
      @if (!cargando() && !obras().length && !error()) { <p class="muted">Todavía no hay proyectos publicados.</p> }
      <div class="product-grid">
        @for (obra of obras(); track obra.id) {
          <article class="tile">
            <h3>{{ obra.titulo }}</h3>
            <p class="muted">{{ obra.descripcion }}</p>
          </article>
        }
      </div>
      <p><a routerLink="/portafolio">Ver proyectos</a></p>
    </article>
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
