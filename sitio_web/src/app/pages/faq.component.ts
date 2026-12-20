import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CmsStore } from '../core/cms.store';

type Pregunta = { categoria: string; pregunta: string; respuesta: string };

@Component({
  selector: 'app-faq',
  imports: [RouterLink],
  templateUrl: './faq.component.html',
  styleUrl: './faq.component.css',
})
export class FaqComponent {
  readonly cms = inject(CmsStore);
  readonly busqueda = signal('');
  readonly categoria = signal('Todas');
  readonly abierta = signal<number | null>(0);

  private readonly base: Pregunta[] = [
    { categoria: 'Compra', pregunta: '¿El precio de la ficha es el precio final?', respuesta: 'Es el precio publicado desde el almacén. La cotización confirma cantidades, utilidad, movilidad y cualquier cargo vigente antes de cerrar la compra.' },
    { categoria: 'Compra', pregunta: '¿Agregar al carrito aparta el stock?', respuesta: 'No. El carrito conserva tu selección en el navegador. El stock se confirma cuando ventas revisa la cotización o convierte la operación aceptada en venta.' },
    { categoria: 'Compra', pregunta: '¿Puedo cotizar sin pagar en línea?', respuesta: 'Sí. Puedes enviar una cotización conectada al ERP y coordinar la atención por WhatsApp, chat o directamente con ventas.' },
    { categoria: 'Compra', pregunta: '¿Cómo recupero mi selección si cierro la página?', respuesta: 'El carrito se guarda localmente en el navegador mientras no borres sus datos. También puedes iniciar sesión para tener acceso a tu cuenta y seguimiento.' },
    { categoria: 'Materiales', pregunta: '¿Qué diferencia hay entre policarbonato alveolar y compacto?', respuesta: 'El alveolar es liviano, permite distintas estructuras internas y ayuda con el aislamiento. El compacto ofrece una placa maciza con apariencia más transparente. La selección depende del uso, el soporte y el acabado.' },
    { categoria: 'Materiales', pregunta: '¿Cómo elijo el espesor de una plancha?', respuesta: 'Se consideran la separación de apoyos, pendiente, viento, lluvia, carga y uso. Revisa la calculadora o solicita orientación técnica antes de definirlo.' },
    { categoria: 'Materiales', pregunta: '¿Puedo comprar una plancha por fracciones?', respuesta: 'Sí, cuando el producto tenga cortes publicados. Cada fracción y su precio se muestran en la ficha y se vuelven a validar en la cotización.' },
    { categoria: 'Materiales', pregunta: '¿Puedo solicitar corte a medida?', respuesta: 'Puedes indicar las dimensiones requeridas. Ventas revisa viabilidad, tolerancia, merma, orientación del canal y disponibilidad del material.' },
    { categoria: 'Instalación', pregunta: '¿Qué necesito para instalar una cubierta?', respuesta: 'Normalmente intervienen planchas, estructura, perfiles H y U, cintas, fijaciones, arandelas y sellos compatibles. La combinación concreta depende del proyecto.' },
    { categoria: 'Instalación', pregunta: '¿La plancha se puede perforar de cualquier forma?', respuesta: 'No. La perforación, separación al borde y fijación deben respetar tolerancias para la dilatación. La recomendación se confirma según la ficha técnica del material.' },
    { categoria: 'Instalación', pregunta: '¿Cómo evito filtraciones o condensación?', respuesta: 'La pendiente, el sentido de los canales, las cintas de ventilación y cierre, los encuentros y las fijaciones deben formar una secuencia completa.' },
    { categoria: 'Envíos', pregunta: '¿Realizan envíos fuera de Trujillo?', respuesta: 'Sí. Destino, cantidad, volumen, costo y agencia se coordinan con ventas antes de aprobar el despacho.' },
    { categoria: 'Envíos', pregunta: '¿Qué ocurre si mi producto llega dañado?', respuesta: 'Guarda el comprobante, registra fotos y el número de cotización o pedido, y comunícate mediante el libro de reclamaciones o el canal de atención.' },
    { categoria: 'Sistema', pregunta: '¿Los precios y el stock están conectados al ERP?', respuesta: 'El catálogo muestra información publicada por el ERP. La cotización realiza una nueva verificación para confirmar condiciones vigentes.' },
    { categoria: 'Sistema', pregunta: '¿Qué pasa si el sitio no carga el catálogo?', respuesta: 'Si ya lo habías abierto, el navegador puede mostrar el último catálogo guardado e indicar que está trabajando sin conexión. Compra y cotización requieren internet.' },
    { categoria: 'Sistema', pregunta: '¿Cómo actualizo mi sesión o mis datos de contacto?', respuesta: 'Ingresa a Mi cuenta. La información necesaria para cotizar y recibir seguimiento se valida antes de enviar la solicitud.' },
    { categoria: 'Proyecto', pregunta: '¿Puedo cotizar con una medida aproximada?', respuesta: 'Sí. Describe largo, ancho, ubicación y uso. La orientación puede ayudarte a definir una propuesta inicial, sujeta a medición y validación técnica.' },
    { categoria: 'Proyecto', pregunta: '¿Puedo usar una aplicación como referencia para mi obra?', respuesta: 'Sí. Las aplicaciones explican el sistema y las etapas constructivas. Las imágenes son orientativas; cada obra requiere revisar medidas, material, soporte y entorno.' },
  ];

  readonly categorias = ['Todas', 'Compra', 'Materiales', 'Instalación', 'Envíos', 'Sistema', 'Proyecto'];
  readonly preguntas = computed<Pregunta[]>(() => {
    const cms = (this.cms.paquete()?.textoFaq ?? '')
      .split(/\n+/)
      .map((linea) => linea.trim())
      .filter(Boolean)
      .map((linea) => {
        const [pregunta, ...respuesta] = linea.split('|');
        return respuesta.length ? { categoria: 'Publicadas', pregunta: pregunta.trim(), respuesta: respuesta.join('|').trim() } : null;
      })
      .filter((item): item is Pregunta => !!item);
    return cms.length ? [...cms, ...this.base] : this.base;
  });
  readonly filtradas = computed(() => {
    const texto = this.busqueda().trim().toLocaleLowerCase();
    const categoria = this.categoria();
    return this.preguntas().filter((item) =>
      (categoria === 'Todas' || item.categoria === categoria) &&
      (!texto || `${item.categoria} ${item.pregunta} ${item.respuesta}`.toLocaleLowerCase().includes(texto)),
    );
  });

  elegirCategoria(categoria: string): void {
    this.categoria.set(categoria);
    this.abierta.set(null);
  }

  limpiar(): void {
    this.busqueda.set('');
    this.categoria.set('Todas');
    this.abierta.set(0);
  }
}
