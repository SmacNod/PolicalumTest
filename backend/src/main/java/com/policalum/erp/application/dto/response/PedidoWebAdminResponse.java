package com.policalum.erp.application.dto.response;

import com.policalum.erp.domain.model.PedidoWeb;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

public record PedidoWebAdminResponse(
        UUID id, String numero, UUID clienteId, String clienteNombre, UUID sedeId,
        String estadoPedido, String estadoPago, String estadoInventario, String estadoDespacho,
        String estadoComprobante, BigDecimal total, String modalidadEntrega,
        String direccionEntrega, LocalDateTime reservaExpira, LocalDateTime createdAt
) {
    public static PedidoWebAdminResponse from(PedidoWeb pedido) {
        return new PedidoWebAdminResponse(pedido.getId(), pedido.getNumero(), pedido.getCliente().getId(),
                pedido.getCliente().getNombre(), pedido.getSede().getId(), pedido.getEstadoPedido().name(),
                pedido.getEstadoPago().name(), pedido.getEstadoInventario().name(),
                pedido.getEstadoDespacho().name(), pedido.getEstadoComprobante().name(), pedido.getTotal(),
                pedido.getModalidadEntrega(), pedido.getDireccionEntrega(), pedido.getReservaExpira(),
                pedido.getCreatedAt());
    }
}
