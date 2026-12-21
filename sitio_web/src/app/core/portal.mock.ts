import { HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { HttpErrorResponse } from '@angular/common/http';
import { of, throwError } from 'rxjs';
import { CategoriaPublica, ContactoCreado, EmpresaPublica, FormatoCotizacion, PaginaPublica, ProductoPublico, ProyectoPublico, SedePublica, ServicioPublico, VistaCotizacion } from './models';

const categorias: CategoriaPublica[] = [
  { id: 'cat-alveolar', nombre: 'Policarbonato alveolar', slug: 'policarbonato-alveolar' },
  { id: 'cat-solido', nombre: 'Policarbonato sólido', slug: 'policarbonato-solido' },
  { id: 'cat-perfiles', nombre: 'Perfiles de aluminio', slug: 'perfiles-aluminio' },
  { id: 'cat-accesorios', nombre: 'Accesorios', slug: 'accesorios' },
];

// Familia sintética para validar el configurador en desarrollo.
const familiaSolido = { id: 'mock-familia-solido', nombre: 'Policarbonato sólido' };
const solidoBase: ProductoPublico = {
  id: 'mock-sol-04', nombre: 'Policarbonato sólido 4 mm', descripcion: 'Superficie compacta para cerramientos y protección.',
  codigoSku: 'MOCK-SOL-04', unidad: 'plancha', precioPublico: 265, disponible: true, destacado: true,
  esFraccionable: false, categoriaId: 'cat-solido', categoriaNombre: 'Policarbonato sólido', oferta: false,
  stock: 9, fracciones: [], familia: familiaSolido, modelo: 'Compacto',
  atributos: { Color: 'Cristal', Espesor: '4 mm', Medida: '1.22 × 2.44 m' },
  imagenUrl: '/images/premium/sistema-3d-medium.webp',
  imagenes: ['/images/premium-2027/material-solid-medium.webp'],
};
const solidos: ProductoPublico[] = [
  solidoBase,
  {
    ...solidoBase, id: 'mock-sol-06', nombre: 'Policarbonato sólido 6 mm bronce', codigoSku: 'MOCK-SOL-06',
    precioPublico: 319, destacado: false, stock: 3, imagenes: [],
    imagenUrl: '/images/premium-2027/material-solid-large.webp',
    atributos: { Color: 'Bronce', Espesor: '6 mm', Medida: '2.05 × 3.05 m' },
  },
  {
    ...solidoBase, id: 'mock-sol-opal', nombre: 'Policarbonato sólido 4 mm opal', codigoSku: 'MOCK-SOL-OPAL',
    precioPublico: 290, disponible: false, destacado: false, stock: 0, imagenes: [], modelo: 'Difusor',
    imagenUrl: '/images/premium-2027/material-solid-small.webp',
    atributos: { Color: 'Opal', Espesor: '4 mm', Medida: '1.22 × 2.44 m' },
  },
];
const conVariantes = (producto: ProductoPublico): ProductoPublico =>
  producto.familia ? { ...producto, variantes: solidos } : producto;

const productos: ProductoPublico[] = [
  { id: 'mock-alv-06', nombre: 'Policarbonato alveolar 6 mm', descripcion: 'Plancha translúcida para cubiertas ligeras.', codigoSku: 'MOCK-ALV-06', unidad: 'plancha', precioPublico: 189, disponible: true, destacado: true, esFraccionable: true, categoriaId: 'cat-alveolar', categoriaNombre: 'Policarbonato alveolar', oferta: false, stock: 18, imagenUrl: '/images/premium-2027/material-alveolar-medium.webp', fracciones: [{ id: 'frac-alv-06-1', nombre: 'Fracción 1 m²', factor: 1, precio: 42 }] },
  ...solidos,
  { id: 'mock-per-h', nombre: 'Perfil H de aluminio', descripcion: 'Unión y acabado para planchas de policarbonato.', codigoSku: 'MOCK-PER-H', unidad: 'tira', precioPublico: 38, disponible: true, destacado: false, esFraccionable: true, categoriaId: 'cat-perfiles', categoriaNombre: 'Perfiles de aluminio', oferta: true, stock: 26, imagenUrl: '/images/premium-2027/material-profiles-medium.webp', fracciones: [{ id: 'frac-per-h-1', nombre: 'Corte a medida', factor: 1, precio: 9 }] },
  { id: 'mock-neo', nombre: 'Arandela de neopreno', descripcion: 'Fijación con sello para instalación de cubiertas.', codigoSku: 'MOCK-NEO', unidad: 'unidad', precioPublico: 1.8, disponible: true, destacado: false, esFraccionable: false, categoriaId: 'cat-accesorios', categoriaNombre: 'Accesorios', stock: 140, imagenUrl: '/images/premium-2027/material-fixings-medium.webp', fracciones: [] },
];

const servicios: ServicioPublico[] = [
  { id: 'srv-corte', nombre: 'Corte a medida', descripcion: 'Preparación de piezas según las medidas del proyecto.', precio: 0 },
  { id: 'srv-despacho', nombre: 'Despacho local', descripcion: 'Coordinación de entrega en Trujillo.', precio: 0 },
];

const sedes: SedePublica[] = [
  { id: 'mock-sede-principal', nombre: 'Sede Principal', ciudad: 'Trujillo', direccion: 'Dirección pendiente de confirmación', telefono: '' },
  { id: 'mock-sede-quintanas', nombre: 'Las Quintanas', ciudad: 'Trujillo', direccion: 'Dirección pendiente de confirmación', telefono: '' },
];

const empresa: EmpresaPublica = {
  nombreComercial: 'POLICALUM',
  razonSocial: 'POLICALUM — dato sintético de desarrollo',
  direccion: 'Trujillo, La Libertad',
  email: 'policalum@hotmail.com',
  whatsapp: '',
};

let sesionMock: {
  clienteId: string; nombre: string; email: string; documento: string | null; telefono: string | null; expiresAt: string | null;
} | null = null;
const CLAVE_SESION_MOCK = 'policalum-mock-session';

function leerSesionMock() {
  if (sesionMock) return sesionMock;
  try {
    const guardada = localStorage.getItem(CLAVE_SESION_MOCK);
    sesionMock = guardada ? JSON.parse(guardada) : null;
  } catch {
    sesionMock = null;
  }
  return sesionMock;
}

function guardarSesionMock(sesion: typeof sesionMock): void {
  sesionMock = sesion;
  if (sesion) localStorage.setItem(CLAVE_SESION_MOCK, JSON.stringify(sesion));
  else localStorage.removeItem(CLAVE_SESION_MOCK);
}

const pagina = (content: ProductoPublico[], page = 0): PaginaPublica<ProductoPublico> => ({ content, page, size: content.length, totalElements: content.length, totalPages: 1 });

const formato: FormatoCotizacion = {
  utilidadPorcentaje: 0,
  distritos: [{ distrito: 'Trujillo', precioBase: 0, unidadesIncluidas: 0, precioUnidadExtra: 0, activo: true }],
  conceptos: [],
};

function jsonResponse<T>(body: T) {
  return of(new HttpResponse({ status: 200, body }));
}

export const portalMockInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith('/api/v1/public')) return next(req);
  const path = req.url.split('?')[0];
  if (req.method === 'GET' && path === '/api/v1/public/empresa') return jsonResponse(empresa);
  if (req.method === 'GET' && path === '/api/v1/public/sedes') return jsonResponse(sedes);
  if (req.method === 'GET' && path === '/api/v1/public/catalogo/categorias') return jsonResponse(categorias);
  if (req.method === 'GET' && path === '/api/v1/public/catalogo/ofertas') return jsonResponse(productos.filter((item) => item.oferta));
  if (req.method === 'GET' && path === '/api/v1/public/catalogo/destacados') return jsonResponse(productos.filter((item) => item.destacado));
  if (req.method === 'GET' && path === '/api/v1/public/catalogo/productos/pdf') return jsonResponse(new Blob(['POLICALUM — catálogo sintético de desarrollo'], { type: 'application/pdf' }));
  if (req.method === 'GET' && path === '/api/v1/public/catalogo/productos') {
    const query = req.params.get('q')?.toLowerCase();
    const categoriaId = req.params.get('categoriaId');
    const filtrados = productos.filter((item) =>
      (!categoriaId || item.categoriaId === categoriaId) &&
      (!query || [item.nombre, item.codigoSku, item.descripcion, item.categoriaNombre]
        .some((dato) => dato?.toLowerCase().includes(query))));
    return jsonResponse(pagina(filtrados.map(conVariantes)));
  }
  if (req.method === 'GET' && /^\/api\/v1\/public\/catalogo\/productos\/[^/]+$/.test(path)) {
    const item = productos.find((candidate) => candidate.id === path.split('/').pop());
    return item ? jsonResponse(conVariantes(item)) : throwError(() => new HttpErrorResponse({ status: 404 }));
  }
  if (req.method === 'GET' && path === '/api/v1/public/servicios') return jsonResponse(servicios);
  if (req.method === 'GET' && path === '/api/v1/public/portafolio') return jsonResponse([] as ProyectoPublico[]);
  if (req.method === 'GET' && path === '/api/v1/public/cotizaciones/formato') return jsonResponse(formato);
  if (req.method === 'POST' && path === '/api/v1/public/cotizaciones/vista') return jsonResponse<VistaCotizacion>({ total: 0, cargos: {}, lineas: [] });
  if (req.method === 'POST' && path === '/api/v1/public/cotizaciones') return jsonResponse({ id: 'mock-cotizacion-001', estado: 'RECIBIDA', origen: 'WEB', total: 0, lineas: [] });
  if (req.method === 'POST' && path === '/api/v1/public/contacto') return jsonResponse<ContactoCreado>({ id: 'mock-contacto-001', estado: 'RECIBIDO' });
  if (req.method === 'POST' && path === '/api/v1/public/pedidos-whatsapp') return jsonResponse('mock-pedido-001');
  if (req.method === 'GET' && path === '/api/v1/public/cms') return jsonResponse({ primaryColor: '#7FD6E8', secondaryColor: '#F2A93B', baseFontSize: 16, themeMode: 'noche', aviso: '', avisoActivo: false });
  if (req.method === 'GET' && path === '/api/v1/public/clientes/sesion') {
    const sesion = leerSesionMock();
    return sesion ? jsonResponse(sesion) : throwError(() => new HttpErrorResponse({
      status: 401, statusText: 'Unauthorized', url: req.url, error: { message: 'Sin sesión' },
    }));
  }
  if (req.method === 'POST' && path === '/api/v1/public/clientes/login') {
    const body = req.body as Record<string, unknown> | null;
    guardarSesionMock({ clienteId: 'mock-cliente-1', nombre: 'Cliente de prueba', email: String(body?.['email'] ?? 'cliente@prueba.test'), documento: null, telefono: null, expiresAt: null });
    return jsonResponse(leerSesionMock());
  }
  if (req.method === 'POST' && path === '/api/v1/public/clientes/registro') {
    const body = req.body as Record<string, unknown> | null;
    guardarSesionMock({
      clienteId: 'mock-cliente-1',
      nombre: `${body?.['nombre'] ?? 'Cliente'} ${body?.['apellidos'] ?? 'Prueba'}`.trim(),
      email: String(body?.['email'] ?? 'cliente@prueba.test'),
      documento: null,
      telefono: String(body?.['telefono'] ?? '') || null,
      expiresAt: null,
    });
    return jsonResponse(leerSesionMock());
  }
  if (req.method === 'POST' && path === '/api/v1/public/clientes/logout') {
    guardarSesionMock(null);
    return of(new HttpResponse({ status: 204 }));
  }
  if (req.method === 'PUT' && path === '/api/v1/public/clientes/perfil') {
    const body = req.body as Record<string, unknown> | null;
    guardarSesionMock({ ...(leerSesionMock() ?? { clienteId: 'mock-cliente-1', nombre: 'Cliente de prueba', email: 'cliente@prueba.test', expiresAt: null, telefono: null, documento: null }), documento: String(body?.['numeroDocumento'] ?? ''), telefono: String(body?.['telefono'] ?? '') });
    return jsonResponse(leerSesionMock());
  }
  if (req.method === 'POST' && path === '/api/v1/public/pedidos') {
    const body = req.body as Record<string, unknown> | null;
    return jsonResponse({
      id: 'mock-pedido-1',
      numero: 'PC-MOCK-0001',
      sedeId: String(body?.['sedeId'] ?? 'mock-sede-principal'),
      estadoPedido: 'PENDIENTE_PAGO',
      estadoPago: 'PENDIENTE',
      estadoInventario: 'RESERVADO',
      estadoDespacho: 'PENDIENTE',
      estadoComprobante: 'PENDIENTE',
      subtotal: 189,
      igv: 28.83,
      despacho: 0,
      total: 189,
      reservaExpira: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
      createdAt: new Date().toISOString(),
      lineas: [],
    });
  }
  return next(req);
};
