package com.policalum.erp.application.service;

import com.policalum.erp.domain.model.*;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.UUID;

/** Conversión comercial a unidades base representables sin redondear el saldo. */
public record Equivalencia(UUID detalleId, UUID fraccionId, String nombre, BigDecimal comercial, BigDecimal factor) {
    public Equivalencia {
        if (factor == null || factor.signum() <= 0 || factor.compareTo(BigDecimal.ONE) > 0
                || comercial == null || comercial.signum() <= 0)
            throw new IllegalArgumentException("Cantidad o factor inválido");
        exacto(comercial);
        exacto(factor);
        exacto(comercial.multiply(factor));
    }

    public static BigDecimal exacto(BigDecimal valor) {
        try {
            var n = valor.setScale(4, RoundingMode.UNNECESSARY);
            if (n.precision() <= 12) return n;
        } catch (ArithmeticException ignored) {}
        throw new IllegalArgumentException("El saldo admite 8 enteros y 4 decimales, sin redondeo");
    }

    public BigDecimal base() { return comercial.multiply(factor); }

    public static Equivalencia actual(Producto p, CatalogoFraccion f, BigDecimal cantidad, UUID detalle) {
        if (f != null && (f.getProducto() == null || !p.getId().equals(f.getProducto().getId())))
            throw new IllegalArgumentException("La fracción no corresponde al producto");
        return historica(detalle, f, cantidad, f == null ? BigDecimal.ONE : f.getFactorDescuentoKardex(),
                f == null ? null : f.getNombreFraccion());
    }

    public static Equivalencia historica(UUID detalle, CatalogoFraccion f, BigDecimal cantidad, BigDecimal factor, String nombre) {
        if (factor == null && f != null)
            throw new IllegalStateException("Verifica la equivalencia histórica de la línea antes de continuar");
        return new Equivalencia(detalle, f == null ? null : f.getId(), nombre, cantidad, factor == null ? BigDecimal.ONE : factor);
    }

    public static Equivalencia original(KardexMovimiento m) {
        return m.getFactorHistorico() == null ? null : new Equivalencia(m.getDetalleOrigenId(), m.getFraccionHistoricaId(),
                m.getPresentacionHistorica(), m.getCantidadComercial(), m.getFactorHistorico());
    }
}
