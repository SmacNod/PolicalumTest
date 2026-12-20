const base = (process.env.POLICALUM_API_URL || 'https://policalumtest.onrender.com').replace(/\/$/, '');

const failures = [];

async function read(path, options) {
  const response = await fetch(`${base}${path}`, { ...options, signal: AbortSignal.timeout(20_000) });
  if (!response.ok) failures.push(`${path}: HTTP ${response.status}`);
  return { response, body: response.ok ? await response.text() : '' };
}

const integration = await read('/api/v1/public/integracion');
if (!failures.length) {
  const data = JSON.parse(integration.body);
  if (data.contratoCms !== 2) failures.push('/integracion: contratoCms no es 2');
  if (data.portafolioMediosDedicados !== true) failures.push('/integracion: uploader de portafolio no dedicado');
  if (data.uploadsPersistentes !== true) failures.push('/integracion: uploads no persistentes');
  if (data.esquemaCms !== true) failures.push('/integracion: esquema CMS incompleto');
  if (data.esquemaPortafolio !== true) failures.push('/integracion: esquema portafolio incompleto');
}

const cms = await read('/api/v1/public/cms');
if (cms.body) {
  const data = JSON.parse(cms.body);
  if (!cms.response.headers.get('etag')) failures.push('/cms: falta ETag');
  for (const field of ['revision', 'heroImagen', 'navegacion', 'footerGrupos', 'seoTitulo']) {
    if (!(field in data)) failures.push(`/cms: falta ${field}`);
  }
}

await read('/api/v1/public/empresa');
await read('/api/v1/public/sedes');
await read('/api/v1/public/catalogo/categorias');
await read('/api/v1/public/catalogo/productos?page=0&size=1');
await read('/api/v1/public/servicios');
await read('/api/v1/public/portafolio');

try {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5_000);
  const response = await fetch(`${base}/api/v1/public/cms/eventos`, {
    headers: { Accept: 'text/event-stream' }, signal: controller.signal,
  });
  if (!response.ok || !response.headers.get('content-type')?.includes('text/event-stream')) {
    failures.push('/cms/eventos: no responde como SSE');
  } else {
    const reader = response.body.getReader();
    const { value } = await reader.read();
    if (!value || !new TextDecoder().decode(value).includes('event:listo')) {
      failures.push('/cms/eventos: no emitió el evento inicial listo');
    }
    await reader.cancel();
  }
  clearTimeout(timeout);
} catch (error) {
  if (error?.name !== 'AbortError') failures.push(`/cms/eventos: ${error?.message || 'sin respuesta'}`);
}

if (failures.length) {
  console.error('FAIL: integración de producción incompleta\n');
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}

console.log('PASS: contrato CMS, persistencia declarada y endpoints públicos sincronizados');
