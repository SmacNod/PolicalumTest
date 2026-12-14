import { describe, it, expect, vi } from 'vitest';
import { CotizacionesPageComponent } from './cotizaciones-page.component';

describe('transferencia del asistente a cotizaciones', () => {
  function crear(existe: boolean, cantidad = 2) {
    const c = Object.create(CotizacionesPageComponent.prototype) as CotizacionesPageComponent;
    const seleccion = [{id:'p1',nombre:'Producto',fraccionId:'f1',cantidad}];
    const lineas = {clear:vi.fn(),push:vi.fn()};
    Object.defineProperties(c, {
      conversacion:{value:{actual:()=>({chat:{seleccion:()=>seleccion}})}},
      lookup:{value:{productos:existe?[{id:'p1'}]:[]}},
      toast:{value:{error:vi.fn()}},
      form:{value:{controls:{lineas,sedeId:{setValue:vi.fn()}}}},
      sedeFiltro:{value:{sedeId:()=> 'sede'}},
      tokens:{value:{getUser:()=>({sedeId:'sede'})}}
    });
    c.abrirCrear=vi.fn(); (c as unknown as {linea: (...v:unknown[])=>unknown}).linea=vi.fn((...v)=>v);
    return {c,lineas};
  }
  it('transfiere producto, fracción y cantidad para revisión', () => {
    const {c,lineas}=crear(true); c.usarSeleccionAsistente();
    expect(c.abrirCrear).toHaveBeenCalled(); expect(lineas.push).toHaveBeenCalledWith(['p1','',2,'f1']);
  });
  it('rechaza cantidades inválidas antes de abrir el formulario', () => {
    const {c,lineas}=crear(true, 0); c.usarSeleccionAsistente();
    expect(c.abrirCrear).not.toHaveBeenCalled(); expect(lineas.clear).not.toHaveBeenCalled();
  });
  it('no reemplaza el formulario si el producto ya no existe en el catálogo', () => {
    const {c,lineas}=crear(false); c.usarSeleccionAsistente();
    expect(c.abrirCrear).not.toHaveBeenCalled(); expect(lineas.clear).not.toHaveBeenCalled();
  });
});
