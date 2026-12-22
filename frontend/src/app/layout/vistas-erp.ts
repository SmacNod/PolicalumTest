type TipoVista = 'trabajo' | 'historial' | 'indicadores' | 'edicion' | 'revision';
type Vista = readonly [TipoVista, string, string];

export const VISTAS_ERP: Record<string, Record<string, Vista>> = {
  cotizaciones: {
    lista: ['trabajo', 'clipboard', 'Consulta cotizaciones y continúa las operaciones abiertas.'],
    vencidas: ['revision', 'clock', 'Revisa las cotizaciones que superaron su fecha de vigencia.'],
  },
  preformas: {
    abiertas: ['trabajo', 'file', 'Retoma los borradores antes de confirmar una venta.'],
    vencidas: ['revision', 'clock', 'Consulta borradores que superaron su vigencia.'],
    resumen: ['indicadores', 'chart', 'Revisa el volumen y estado de los borradores.'],
  },
  devoluciones: {
    lista: ['historial', 'receipt', 'Consulta devoluciones y revisa el comprobante de cada operación.'],
    resumen: ['indicadores', 'chart', 'Consulta los totales de devoluciones del periodo.'],
  },
  stock: {
    consolidado: ['indicadores', 'layers', 'Consulta existencias por producto y almacén.'],
    bajo: ['revision', 'alert', 'Identifica los productos cuyo saldo está por debajo del mínimo.'],
    ajustes: ['historial', 'sliders', 'Revisa los ajustes de inventario registrados.'],
    transferencias: ['trabajo', 'truck', 'Consulta movimientos de existencias entre almacenes.'],
  },
  kardex: {
    movimientos: ['historial', 'clock', 'Sigue las entradas y salidas en el orden en que se registraron.'],
    saldos: ['trabajo', 'layers', 'Consulta el saldo disponible por producto y almacén.'],
    valorizacion: ['indicadores', 'chart', 'Compara existencias y costos registrados.'],
    mermas: ['revision', 'alert', 'Revisa las salidas registradas como merma.'],
  },
  finanzas: {
    resumen: ['indicadores', 'trendingUp', 'Consulta ingresos, egresos y su efecto en el flujo.'],
    gastos: ['historial', 'receipt', 'Consulta los gastos registrados de la empresa.'],
    cuentas: ['trabajo', 'wallet', 'Consulta las cuentas disponibles para operar.'],
    retiros: ['revision', 'cash', 'Revisa retiros registrados a nombre de los socios.'],
  },
  rrhh: {
    legajos: ['edicion', 'folder', 'Consulta y actualiza los expedientes del personal.'],
    asistencias: ['historial', 'clock', 'Revisa las marcaciones y sus incidencias.'],
    turnos: ['trabajo', 'calendar', 'Organiza horarios y turnos del personal.'],
    nominas: ['indicadores', 'receipt', 'Consulta nóminas por periodo.'],
    comisiones: ['revision', 'chart', 'Revisa los importes de comisiones registrados.'],
    'mi-regimen': ['edicion', 'user', 'Consulta las condiciones laborales de tu cuenta.'],
  },
  configuracion: {
    empresa: ['edicion', 'building', 'Edita la identidad y los datos de la empresa.'],
    parametros: ['edicion', 'sliders', 'Revisa valores de uso general en el ERP.'],
    series: ['trabajo', 'receipt', 'Gestiona las series utilizadas en documentos.'],
    cotizacion: ['edicion', 'clipboard', 'Ajusta las opciones aplicadas al emitir cotizaciones.'],
  },
  'gestor-web': {
    datos: ['edicion', 'building', 'Actualiza la información principal que aparece en el sitio público.'],
    portada: ['edicion', 'image', 'Edita las piezas visibles en Inicio y el pie de página.'],
    estructura: ['trabajo', 'map', 'Organiza los enlaces y la información para buscadores.'],
    reels: ['edicion', 'image', 'Administra los videos que se muestran en el sitio.'],
    horario: ['trabajo', 'calendar', 'Configura los días y horas de atención publicados.'],
    redes: ['edicion', 'phone', 'Edita canales de contacto y enlaces a redes.'],
    legales: ['revision', 'shield', 'Revisa y actualiza los textos legales publicados.'],
    aviso: ['edicion', 'bell', 'Configura el aviso público y sus colores.'],
    cobertura: ['trabajo', 'grid', 'Administra los datos usados por la calculadora de cobertura.'],
    ofertas: ['revision', 'tag', 'Revisa las ofertas y sus parámetros de margen.'],
  },
};
