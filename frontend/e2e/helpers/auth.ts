import { Page } from '@playwright/test';

export type TestRole = 'ROLE_ADMIN' | 'ROLE_MULTIFUNCIONAL';

export async function loginAs(page: Page, role: TestRole): Promise<void> {
  if (process.env['E2E_REAL_BACKEND'] === 'true') {
    const apiUrl = process.env['E2E_API_URL'];
    const prefix = role === 'ROLE_ADMIN' ? 'E2E_ADMIN' : 'E2E_OPERATOR';
    const email = process.env[`${prefix}_EMAIL`];
    const password = process.env[`${prefix}_PASSWORD`];
    if (!apiUrl || !email || !password) {
      throw new Error(`Faltan E2E_API_URL, ${prefix}_EMAIL o ${prefix}_PASSWORD para probar staging.`);
    }
    const response = await page.request.post(`${apiUrl}/api/v1/auth/login`, { data: { email, password } });
    if (!response.ok()) throw new Error(`Login E2E falló para ${role}: ${response.status()}`);
    const data = await response.json() as {
      token: string;
      refreshToken?: string;
      usuarioId: string;
      nombre: string;
      email: string;
      rol: TestRole;
      sedeId?: string;
      sedeNombre?: string;
    };
    if (data.rol !== role) throw new Error(`La cuenta ${role} devolvió el rol ${data.rol}.`);
    await page.addInitScript((session) => {
      localStorage.setItem('auth_token', session.token);
      if (session.refreshToken) localStorage.setItem('auth_refresh', session.refreshToken);
      localStorage.setItem('user_data', JSON.stringify({
        id: session.usuarioId,
        nombre: session.nombre,
        email: session.email,
        rol: session.rol,
        sedeId: session.sedeId,
        sedeNombre: session.sedeNombre,
      }));
    }, data);
    return;
  }

  await page.addInitScript((currentRole) => {
    localStorage.setItem('auth_token', 'e2e-only-token');
    localStorage.setItem('user_data', JSON.stringify({
      id: `e2e-${currentRole}`,
      nombre: currentRole === 'ROLE_ADMIN' ? 'Admin E2E' : 'Operador E2E',
      email: `${currentRole.toLowerCase()}@local.test`,
      rol: currentRole,
      sedeId: 'sede-e2e',
      sedeNombre: 'Sede E2E',
    }));
  }, role);
}

export async function mockBackend(page: Page): Promise<void> {
  if (process.env['E2E_REAL_BACKEND'] === 'true') return;
  await page.route('https://policalumtest.onrender.com/**', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    let body: unknown = [];

    if (url.pathname.includes('/api/v1/permisos/mis-permisos')) {
      body = {
        ventas: ['leer', 'crear'],
        clientes: ['leer'],
        productos: ['leer'],
        inventario: ['leer'],
        compras: ['leer'],
        proveedores: ['leer'],
        cotizaciones: ['leer'],
        devoluciones: ['leer'],
        preformas: ['leer'],
        reportes: ['leer'],
        asistencia: ['ver_mis_marcaciones'],
      };
    } else if (url.pathname.endsWith('/api/v1/rrhh/asistencias/qr-publico')) {
      body = { payload: 'e2e-qr-payload', segundosRestantes: 60 };
    } else if (
      request.method() === 'GET'
      && (
        url.pathname.endsWith('/api/v1/productos')
        || url.pathname.endsWith('/api/v1/servicios')
        || url.pathname.endsWith('/api/v1/clientes')
        || url.pathname.endsWith('/api/v1/sedes')
        || url.pathname.includes('/api/v1/stock/almacen/')
        || url.pathname.includes('/api/v1/kardex/saldos/almacen/')
      )
    ) {
      body = { content: [], totalElements: 0, totalPages: 0, number: 0, size: 100 };
    } else if (request.method() !== 'GET') {
      body = {};
    }

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(body),
    });
  });
}
