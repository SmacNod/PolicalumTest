package com.policalum.erp.application.service.serviceImpl;

import com.policalum.erp.application.dto.response.CoberturaResponse;
import com.policalum.erp.domain.model.Producto;
import com.policalum.erp.domain.model.ProductoCobertura;
import com.policalum.erp.exception.ResourceNotFoundException;
import com.policalum.erp.infrastructure.repository.ProductoCoberturaRepository;
import com.policalum.erp.infrastructure.repository.ProductoRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class CalculadoraCoberturaService {
    private static final BigDecimal MILLON = new BigDecimal("1000000");
    private final ProductoRepository productos;
    private final ProductoCoberturaRepository reglas;

    public CoberturaResponse calcular(UUID productoId, int largoMm, int anchoMm, int areas) {
        if (largoMm <= 0 || anchoMm <= 0 || areas <= 0) {
            throw new IllegalArgumentException("Dimensiones y número de áreas deben ser positivos");
        }
        Producto producto = productos.findById(productoId)
                .filter(item -> Boolean.TRUE.equals(item.getActivo()) && Boolean.TRUE.equals(item.getVisibleCatalogo()))
                .orElseThrow(() -> new ResourceNotFoundException("Producto no publicado"));
        ProductoCobertura regla = reglas.findByProductoIdAndActivoTrue(productoId)
                .orElseThrow(() -> new IllegalArgumentException("El producto no tiene una regla de cobertura configurada"));
        CoberturaResponse base = calcular(largoMm, anchoMm, regla);
        int planchas = base.planchas() * areas;
        BigDecimal area = base.areaSolicitadaMetros().multiply(BigDecimal.valueOf(areas));
        BigDecimal cubierta = base.areaCubiertaMetros().multiply(BigDecimal.valueOf(areas));
        BigDecimal precio = producto.getPrecioOferta() != null ? producto.getPrecioOferta() : producto.getPrecioVentaBase();
        return new CoberturaResponse(productoId, producto.getNombre(), planchas, base.filas(), base.columnas(),
                base.orientacion(), area, cubierta, base.mermaEstimadaPorcentaje(),
                precio.multiply(BigDecimal.valueOf(planchas)).setScale(2, RoundingMode.HALF_UP), true);
    }

    public static CoberturaResponse calcular(int largoMm, int anchoMm, ProductoCobertura regla) {
        int longitud = regla.getLargoMm();
        int anchoEfectivo = regla.getAnchoMm() - regla.getTraslapeMm();
        if (anchoEfectivo <= 0) throw new IllegalArgumentException("El traslape elimina el ancho efectivo");
        Opcion longitudinal = opcion(longitud, anchoEfectivo, largoMm, anchoMm, "LONGITUDINAL");
        Opcion transversal = opcion(longitud, anchoEfectivo, anchoMm, largoMm, "TRANSVERSAL");
        Opcion elegida = longitudinal.planchas <= transversal.planchas ? longitudinal : transversal;
        BigDecimal area = BigDecimal.valueOf((long) largoMm * anchoMm).divide(MILLON, 4, RoundingMode.HALF_UP);
        BigDecimal cubierta = BigDecimal.valueOf((long) regla.getLargoMm() * regla.getAnchoMm())
                .multiply(BigDecimal.valueOf(elegida.planchas)).divide(MILLON, 4, RoundingMode.HALF_UP);
        BigDecimal merma = cubierta.subtract(area).max(BigDecimal.ZERO)
                .divide(area, 6, RoundingMode.HALF_UP).multiply(BigDecimal.valueOf(100));
        merma = merma.add(regla.getMermaPorcentaje() == null ? BigDecimal.ZERO : regla.getMermaPorcentaje());
        return new CoberturaResponse(null, null, elegida.planchas, elegida.filas, elegida.columnas,
                elegida.nombre, area, cubierta, merma.setScale(2, RoundingMode.HALF_UP), BigDecimal.ZERO, true);
    }

    private static Opcion opcion(int longitudPlancha, int anchoEfectivo, int largoArea, int anchoArea, String nombre) {
        int filas = ceiling(largoArea, longitudPlancha);
        int columnas = ceiling(anchoArea, anchoEfectivo);
        return new Opcion(filas, columnas, filas * columnas, nombre);
    }

    private static int ceiling(int dividendo, int divisor) {
        return (dividendo + divisor - 1) / divisor;
    }

    private record Opcion(int filas, int columnas, int planchas, String nombre) {}
}
