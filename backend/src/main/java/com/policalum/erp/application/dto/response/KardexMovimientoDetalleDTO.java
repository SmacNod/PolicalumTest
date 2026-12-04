package com.policalum.erp.application.dto.response;

import com.policalum.erp.domain.enums.TipoMovimiento;
import com.policalum.erp.domain.enums.TipoReferencia;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

/**
 * Un movimiento del Kardex sin entidades anidadas.
 * stockAnterior = stockResultante ∓ cantidadMovida. createdAt null = movimiento antiguo sin fecha.
 */
public record KardexMovimientoDetalleDTO(
        UUID id,
        LocalDateTime createdAt,
        TipoMovimiento tipoMovimiento,
        TipoReferencia tipoReferencia,
        UUID referenciaId,
        UUID productoId,
        String productoNombre,
        String codigoSku,
        String unidad,
        UUID almacenId,
        String almacenNombre,
        UUID sedeId,
        String sedeNombre,
        BigDecimal cantidadMovida,
        BigDecimal stockAnterior,
        BigDecimal stockResultante,
        UUID userId,
        String userNombre,
        String observacion,
        BigDecimal costoUnitario,
        BigDecimal precioVenta,
        BigDecimal margenUnitario, UUID detalleOrigenId, UUID fraccionHistoricaId,
        String presentacionHistorica, BigDecimal cantidadComercial, BigDecimal factorHistorico) {
    public KardexMovimientoDetalleDTO sinCostos() {
        return new KardexMovimientoDetalleDTO(id,createdAt,tipoMovimiento,tipoReferencia,referenciaId,productoId,
                productoNombre,codigoSku,unidad,almacenId,almacenNombre,sedeId,sedeNombre,cantidadMovida,
                stockAnterior,stockResultante,userId,userNombre,observacion,null,precioVenta,null,detalleOrigenId,
                fraccionHistoricaId,presentacionHistorica,cantidadComercial,factorHistorico);
    }
}
