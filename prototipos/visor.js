const { entries, styles, assets } = JSON.parse(document.querySelector('#data').textContent);
const frame = document.querySelector('iframe');
const index = document.querySelector('details');
const modes = [...new Set(entries.map(entry => entry.mode))];
let mode = modes[0];
let current;
const assetPattern = /(?:https?:\/\/127\.0\.0\.1:\d+)?\/(?:fonts|images|icons|marca|mascota|videos|media|assets)\/[^"'\s<>,)]+|\/(?:libro-reclamaciones\.png|mascota-policalum\.svg|favicon\.svg)/g;
const blobUrls = new Map();

function embedAsset(raw) {
  const path = new URL(raw, 'http://localhost').pathname;
  if (!assets[path]) return raw;
  if (!blobUrls.has(path)) {
    const [header, payload] = assets[path].split(',');
    const bytes = Uint8Array.from(atob(payload), character => character.charCodeAt(0));
    blobUrls.set(path, URL.createObjectURL(new Blob([bytes], { type: header.slice(5, -7) })));
  }
  return blobUrls.get(path);
}

function render() {
  document.documentElement.dataset.viewerTheme = mode;
  const id = decodeURIComponent(location.hash.slice(1)) || entries[0].id;
  const compact = matchMedia('(max-width: 767px), (max-width: 1023px) and (max-height: 500px)').matches;
  const alternate = compact && ['/materiales', '/catalogo'].includes(id) ? id + '-movil' : id;
  current = entries.find(entry => entry.id === alternate && entry.mode === mode)
    || entries.find(entry => entry.id === id && entry.mode === mode)
    || entries.find(entry => entry.id === id) || entries[0];
  const css = current.styles.map(position => styles[position]).join('\n').replace(assetPattern, embedAsset);
  frame.srcdoc = '<!doctype html>' + current.html
    .replace(assetPattern, embedAsset)
    .replace('</head>', '<style>' + css + '</style></head>');
  index.open = false;
}

function go(id) {
  location.hash = encodeURI(id);
}

const enlaces = [...new Map(entries.map(entry => [entry.id, entry])).values()].map(entry => {
  const link = document.createElement('a');
  link.href = '#' + encodeURI(entry.id);
  const titulo = entry.title.split(/\s+[|·]\s+/)[0].trim();
  link.textContent = [titulo, entry.tab, entry.internas?.marcacion, entry.dialogo?.[1]].filter(Boolean).join(' · ');
  return { link, busqueda: (link.textContent + ' ' + entry.id).toLocaleLowerCase() };
});
const buscarVista = document.querySelector('#route-search');
const listaVistas = document.querySelector('#routes');
function mostrarEnlaces() {
  const consulta = buscarVista?.value.trim().toLocaleLowerCase() || '';
  listaVistas.replaceChildren(...enlaces.filter(item => item.busqueda.includes(consulta)).map(item => item.link));
}
buscarVista?.addEventListener('input', mostrarEnlaces);
mostrarEnlaces();

function toggleTheme() {
  mode = modes[(modes.indexOf(mode) + 1) % modes.length];
  render();
}

function applyViewport() {
  const root = frame.contentDocument?.documentElement;
  if (!root?.hasAttribute('data-tema')) return;
  const width = frame.clientWidth;
  const height = frame.clientHeight;
  const experience = width <= 280 ? 'wearable' : width <= 767 ? 'mobile'
    : width <= 1279 ? 'tablet' : width < 1920 ? 'desktop'
      : width / Math.max(height, 1) >= 1.7 ? 'tv' : 'wide';
  root.dataset.experience = experience;
  root.dataset.input = matchMedia('(any-pointer: coarse)').matches ? 'touch'
    : experience === 'tv' ? 'remote' : 'pointer';
  root.style.setProperty('--viewport-height', height + 'px');
}

document.querySelector('#theme').addEventListener('click', toggleTheme);
window.addEventListener('resize', applyViewport);
matchMedia('(max-width: 767px), (max-width: 1023px) and (max-height: 500px)')
  .addEventListener('change', () => {
    if (['/materiales', '/catalogo'].includes(current?.path)) render();
  });
frame.addEventListener('load', () => {
  const doc = frame.contentDocument;
  if (!doc) return;
  applyViewport();
  doc.addEventListener('submit', event => event.preventDefault());
  doc.addEventListener('click', event => {
    const erpShell = doc.querySelector('[data-app-shell]');
    const sidebar = doc.querySelector('#erp-primary-sidebar');
    if (event.target.closest('.mobile-sidebar-trigger, .sidebar-menu-trigger, .sidebar-backdrop') && erpShell && sidebar) {
      const mobile = doc.defaultView.getComputedStyle(doc.querySelector('.mobile-sidebar-trigger')).display !== 'none';
      if (mobile) {
        const open = erpShell.classList.toggle('sidebar-open');
        sidebar.classList.toggle('mobile-overlay-open', open);
        doc.querySelector('.mobile-sidebar-trigger').setAttribute('aria-expanded', String(open));
        doc.querySelector('.sidebar-backdrop')?.remove();
        if (open) sidebar.insertAdjacentHTML('beforebegin', '<div class="sidebar-backdrop" aria-hidden="true"></div>');
      } else {
        erpShell.classList.toggle('sidebar-collapsed');
      }
      return;
    }
    const clicked = event.target.closest('a,button');
    if (!clicked) return;
    if (current.dialogo && clicked.closest('[role="dialog"]') &&
        /^(cancelar|cerrar)(\s|$)/i.test(clicked.getAttribute('aria-label') || clicked.textContent.trim())) {
      go(current.path);
      return;
    }
    const dialogo = entries.find(entry => entry.path === current.path && entry.dialogo?.[0] === clicked.textContent.trim());
    if (!current.dialogo && dialogo) {
      go(dialogo.id);
      return;
    }
    if (clicked.matches('.mobile-toggle')) {
      const menu = doc.querySelector('#mobileMenu');
      if (menu) {
        menu.hidden = !menu.hidden;
        clicked.setAttribute('aria-expanded', String(!menu.hidden));
      }
      return;
    }
    const grupo = clicked.closest('[data-subviews]')?.getAttribute('data-subviews');
    if (grupo || clicked.getAttribute('role') === 'tab') {
      const nombre = clicked.textContent.trim().replace(/\s+/g, ' ');
      const view = entries.find(entry => entry.path === current.path
        && (grupo === 'marcacion' ? entry.internas?.[grupo] === nombre
          : entry.grupo === (grupo ?? 'pestanas') && entry.tab === nombre && !entry.id.includes('/modo-')));
      if (view) go(view.id);
      else if (!grupo && current.tab && clicked.getAttribute('aria-selected') !== 'true') go(current.path);
      return;
    }
    if (clicked.matches('.theme-toggle, .mobile-theme-toggle, [aria-label*="tema" i]')) {
      toggleTheme();
      return;
    }
    if (clicked.matches('.mobile-filter-actions button') && entries.some(entry => entry.id === '/materiales-filtros')) {
      go('/materiales-filtros');
      return;
    }
    if (clicked.matches('.proceso-modelo-boton') && entries.some(entry => entry.id === '/proceso-3d')) {
      go(current.id === '/proceso-3d' ? '/proceso' : '/proceso-3d');
      return;
    }
    const href = clicked.getAttribute('href');
    if (!href || href.startsWith('#')) return;
    event.preventDefault();
    if (!href.startsWith('/') || href.startsWith('//')) return;
    const path = new URL(href, 'http://localhost').pathname;
    if (entries.some(entry => entry.id === path)) go(path);
  });
  doc.addEventListener('keydown', event => {
    if (current.dialogo && event.key === 'Escape') go(current.path);
  });
  if (current.id === '/materiales-filtros') {
    const dialog = doc.querySelector('#catalogo-filtros');
    if (dialog) {
      dialog.removeAttribute('open');
      dialog.showModal();
      dialog.addEventListener('close', () => go('/materiales'));
      dialog.querySelectorAll('header button, footer button').forEach(button => button.onclick = () => dialog.close());
    }
  }
});
window.addEventListener('hashchange', render);
render();
