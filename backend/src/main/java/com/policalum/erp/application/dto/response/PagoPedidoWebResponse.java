package com.policalum.erp.application.dto.response;

import com.policalum.erp.domain.model.PagoPedidoWeb;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

public record PagoPedidoWebResponse(
        UUID id, UUID pedidoId, String proveedor, String transactionId, String referenciaProveedor,
        BigDecimal monto, String estado, BigDecimal montoLiquidado, BigDecimal comision,
        String estadoConciliacion, String referenciaLiquidacion, LocalDateTime liquidadoAt
) {
    public static PagoPedidoWebResponse from(PagoPedidoWeb pago) {
        return new PagoPedidoWebResponse(pago.getId(), pago.getPedido().getId(), pago.getProveedor(),
                pago.getTransactionId(), pago.getReferenciaProveedor(), pago.getMonto(), pago.getEstado().name(),
                pago.getMontoLiquidado(), pago.getComision(), pago.getEstadoConciliacion(),
                pago.getReferenciaLiquidacion(), pago.getLiquidadoAt());
    }
}
