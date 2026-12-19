import { HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { of } from 'rxjs';
import { CategoriaPublica, ContactoCreado, EmpresaPublica, FormatoCotizacion, PaginaPublica, ProductoPublico, ProyectoPublico, SedePublica, ServicioPublico, VistaCotizacion } from './models';

const categorias: CategoriaPublica[] = [
  { id: 'cat-alveolar', nombre: 'Policarbonato alveolar', slug: 'policarbonato-alveolar' },
  { id: 'cat-solido', nombre: 'Policarbonato sólido', slug: 'policarbonato-solido' },
  { id: 'cat-perfiles', nombre: 'Perfiles de aluminio', slug: 'perfiles-aluminio' },
  { id: 'cat-accesorios', nombre: 'Accesorios', slug: 'accesorios' },
];

const productos: ProductoPublico[] = [
  { id: 'mock-alv-06', nombre: 'Policarbonato alveolar 6 mm', descripcion: 'Plancha translúcida para cubiertas ligeras.', codigoSku: 'MOCK-ALV-06', unidad: 'plancha', precioPublico: 189, disponible: true, destacado: true, esFraccionable: true, categoriaId: 'cat-alveolar', categoriaNombre: 'Policarbonato alveolar', oferta: false, stock: 18, fracciones: [{ id: 'frac-alv-06-1', nombre: 'Fracción 1 m²', factor: 1, precio: 42 }] },
  { id: 'mock-sol-04', nombre: 'Policarbonato sólido 4 mm', descripcion: 'Superficie compacta para cerramientos y protección.', codigoSku: 'MOCK-SOL-04', unidad: 'plancha', precioPublico: 265, disponible: true, destacado: true, esFraccionable: false, categoriaId: 'cat-solido', categoriaNombre: 'Policarbonato sólido', oferta: false, stock: 9, fracciones: [] },
  { id: 'mock-per-h', nombre: 'Perfil H de aluminio', descripcion: 'Unión y acabado para planchas de policarbonato.', codigoSku: 'MOCK-PER-H', unidad: 'tira', precioPublico: 38, disponible: true, destacado: false, esFraccionable: true, categoriaId: 'cat-perfiles', categoriaNombre: 'Perfiles de aluminio', oferta: true, stock: 26, fracciones: [{ id: 'frac-per-h-1', nombre: 'Corte a medida', factor: 1, precio: 9 }] },
  { id: 'mock-neo', nombre: 'Arandela de neopreno', descripcion: 'Fijación con sello para instalación de cubiertas.', codigoSku: 'MOCK-NEO', unidad: 'unidad', precioPublico: 1.8, disponible: true, destacado: false, esFraccionable: false, categoriaId: 'cat-accesorios', categoriaNombre: 'Accesorios', oferta: false, stock: 140, fracciones: [] },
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
    const filtrados = productos.filter((item) => (!query || item.nombre.toLowerCase().includes(query)) && (!categoriaId || item.categoriaId === categoriaId));
    return jsonResponse(pagina(filtrados));
  }
  if (req.method === 'GET' && /^\/api\/v1\/public\/catalogo\/productos\/[^/]+$/.test(path)) {
    const item = productos.find((candidate) => candidate.id === path.split('/').pop());
    return item ? jsonResponse(item) : jsonResponse(productos[0]);
  }
  if (req.method === 'GET' && path === '/api/v1/public/servicios') return jsonResponse(servicios);
  if (req.method === 'GET' && path === '/api/v1/public/portafolio') return jsonResponse([] as ProyectoPublico[]);
  if (req.method === 'GET' && path === '/api/v1/public/cotizaciones/formato') return jsonResponse(formato);
  if (req.method === 'POST' && path === '/api/v1/public/cotizaciones/vista') return jsonResponse<VistaCotizacion>({ total: 0, cargos: {}, lineas: [] });
  if (req.method === 'POST' && path === '/api/v1/public/cotizaciones') return jsonResponse({ id: 'mock-cotizacion-001', estado: 'RECIBIDA', origen: 'WEB', total: 0, lineas: [] });
  if (req.method === 'POST' && path === '/api/v1/public/contacto') return jsonResponse<ContactoCreado>({ id: 'mock-contacto-001', estado: 'RECIBIDO' });
  if (req.method === 'POST' && path === '/api/v1/public/pedidos-whatsapp') return jsonResponse('mock-pedido-001');
  if (req.method === 'GET' && path === '/api/v1/public/cms') return jsonResponse({ primaryColor: '#7FD6E8', secondaryColor: '#F2A93B', baseFontSize: 16, themeMode: 'noche', aviso: '', avisoActivo: false });
  return next(req);
};
