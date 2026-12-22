export function animarNieve(canvas: HTMLCanvasElement, intensidad: number, color: string): () => void {
  const contexto = canvas.getContext('2d');
  if (!contexto) return () => {};
  const cantidad = Math.min(innerWidth < 768 ? 34 : 120, Math.round(120 * intensidad / 100));
  const copos = Array.from({ length: cantidad }, () => ({
    x: Math.random(), y: Math.random(), radio: 1 + Math.random() * 2, velocidad: 0.016 + Math.random() * 0.046,
    opacidad: 0.2 + Math.random() * 0.6,
  }));
  let visible = false;
  let frame = 0;
  let antes = 0;
  let viento = 0;
  let ancho = 0;
  let alto = 0;

  const ajustar = () => {
    const rect = canvas.getBoundingClientRect();
    ancho = rect.width;
    alto = rect.height;
    const escala = Math.min(devicePixelRatio || 1, innerWidth < 768 ? 1 : 1.5);
    canvas.width = Math.round(ancho * escala);
    canvas.height = Math.round(alto * escala);
    contexto.setTransform(escala, 0, 0, escala, 0, 0);
  };
  const mover = (evento: PointerEvent) => { viento = (evento.clientX / Math.max(1, innerWidth) - 0.5) * 0.07; };
  const dibujar = (ahora: number) => {
    const paso = antes ? Math.min((ahora - antes) / 1000, 0.05) : 0;
    antes = ahora;
    contexto.clearRect(0, 0, ancho, alto);
    contexto.fillStyle = color;
    for (const copo of copos) {
      copo.x = (copo.x + (0.012 + viento) * paso + 1) % 1;
      copo.y = (copo.y + copo.velocidad * paso) % 1;
      contexto.globalAlpha = copo.opacidad;
      contexto.beginPath();
      contexto.arc(copo.x * ancho, copo.y * alto, copo.radio, 0, Math.PI * 2);
      contexto.fill();
    }
    frame = requestAnimationFrame(dibujar);
  };
  const sincronizar = () => {
    cancelAnimationFrame(frame);
    antes = 0;
    if (visible && document.visibilityState === 'visible') frame = requestAnimationFrame(dibujar);
  };
  const interseccion = new IntersectionObserver(([entrada]) => {
    visible = entrada.isIntersecting;
    sincronizar();
  });
  const tamano = new ResizeObserver(ajustar);
  tamano.observe(canvas);
  interseccion.observe(canvas);
  document.addEventListener('visibilitychange', sincronizar);
  const puntero = matchMedia('(pointer: fine)').matches;
  if (puntero) window.addEventListener('pointermove', mover, { passive: true });
  return () => {
    cancelAnimationFrame(frame);
    tamano.disconnect();
    interseccion.disconnect();
    document.removeEventListener('visibilitychange', sincronizar);
    if (puntero) window.removeEventListener('pointermove', mover);
    contexto.clearRect(0, 0, ancho, alto);
  };
}
