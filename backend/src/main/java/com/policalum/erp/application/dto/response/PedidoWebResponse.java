package com.policalum.erp.application.dto.response;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

public record PedidoWebResponse(
        UUID id, String numero, UUID sedeId, String estadoPedido, String estadoPago,
        String estadoInventario, String estadoDespacho, String estadoComprobante,
        BigDecimal subtotal, BigDecimal igv, BigDecimal despacho, BigDecimal total,
        LocalDateTime reservaExpira, LocalDateTime createdAt, List<Linea> lineas
) {
    public record Linea(UUID productoId, UUID fraccionId, String productoNombre, String fraccionNombre,
                        String unidad, BigDecimal cantidad, BigDecimal precioUnitario, BigDecimal subtotal) {}
}
