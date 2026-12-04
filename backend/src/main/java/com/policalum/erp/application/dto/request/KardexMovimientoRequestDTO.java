package com.policalum.erp.application.dto.request;

import com.policalum.erp.domain.enums.TipoMovimiento;
import com.policalum.erp.domain.enums.TipoReferencia;
import java.math.BigDecimal;
import java.util.UUID;

public record KardexMovimientoRequestDTO(
        UUID productoId,
        UUID almacenId,
        UUID referenciaId,
        TipoReferencia tipoReferencia,
        TipoMovimiento tipoMovimiento,
        BigDecimal cantidadMovida,
        String observacion,
        @com.fasterxml.jackson.annotation.JsonIgnore com.policalum.erp.application.service.Equivalencia equivalencia
) {
    public KardexMovimientoRequestDTO(UUID producto, UUID almacen, UUID referencia, TipoReferencia tipo,
                                      TipoMovimiento movimiento, BigDecimal cantidad, String nota) {
        this(producto, almacen, referencia, tipo, movimiento, cantidad, nota,
                cantidad == null || cantidad.signum() <= 0 ? null :
                new com.policalum.erp.application.service.Equivalencia(null, null, null, cantidad, BigDecimal.ONE));
    }
}
