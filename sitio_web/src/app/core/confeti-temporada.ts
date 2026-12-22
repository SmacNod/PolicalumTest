export function soltarConfeti(origen: HTMLElement, cantidad: number, acento: string, secundario: string): () => void {
  const rect = origen.getBoundingClientRect();
  const particulas = Array.from({ length: cantidad }, (_, indice) => {
    const elemento = document.createElement('span');
    elemento.setAttribute('aria-hidden', 'true');
    Object.assign(elemento.style, {
      position: 'fixed', inset: `${rect.top + rect.height / 2}px auto auto ${rect.left + rect.width / 2}px`,
      width: '5px', height: '7px', pointerEvents: 'none', zIndex: '90',
      background: indice % 2 === 0 ? acento : secundario,
    });
    document.body.append(elemento);
    const x = (Math.random() - 0.5) * 145;
    const y = -32 - Math.random() * 83;
    const efecto = elemento.animate([
      { opacity: 1, transform: 'translate(0, 0)' },
      { opacity: .9, transform: `translate(${x * .64}px, ${y}px) rotate(95deg)`, offset: .55 },
      { opacity: 0, transform: `translate(${x}px, ${y + 76}px) rotate(260deg)` },
    ], { duration: 540 + Math.random() * 200, easing: 'ease-out' });
    efecto.onfinish = () => elemento.remove();
    return { elemento, efecto };
  });
  return () => particulas.forEach(({ elemento, efecto }) => { efecto.cancel(); elemento.remove(); });
}
