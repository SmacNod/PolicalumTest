package com.policalum.erp.application.dto.response;

import com.policalum.erp.domain.model.ProductoCobertura;
import java.math.BigDecimal;
import java.util.UUID;

public record ReglaCoberturaResponse(
        UUID productoId, Integer largoMm, Integer anchoMm, Integer traslapeMm,
        BigDecimal mermaPorcentaje, String orientaciones, Boolean activo
) {
    public static ReglaCoberturaResponse from(ProductoCobertura regla) {
        return new ReglaCoberturaResponse(regla.getProducto().getId(), regla.getLargoMm(), regla.getAnchoMm(),
                regla.getTraslapeMm(), regla.getMermaPorcentaje(), regla.getOrientaciones(), regla.getActivo());
    }
}
