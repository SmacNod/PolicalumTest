package com.policalum.erp.application.dto.response;

import com.policalum.erp.domain.model.PedidoWeb;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

public record PedidoWebAdminResponse(
        UUID id, String numero, UUID clienteId, String clienteNombre, UUID sedeId,
        String estadoPedido, String estadoPago, String estadoInventario, String estadoDespacho,
        String estadoComprobante, BigDecimal total, String modalidadEntrega,
        String direccionEntrega, LocalDateTime reservaExpira, LocalDateTime createdAt,
        BigDecimal despacho, UUID ventaId, String tipoComprobante
) {
    public static PedidoWebAdminResponse from(PedidoWeb pedido) {
        return from(pedido, null);
    }
    public static PedidoWebAdminResponse from(PedidoWeb pedido, com.policalum.erp.domain.model.Venta venta) {
        return new PedidoWebAdminResponse(pedido.getId(), pedido.getNumero(), pedido.getCliente().getId(),
                pedido.getCliente().getNombre(), pedido.getSede().getId(), pedido.getEstadoPedido().name(),
                pedido.getEstadoPago().name(), pedido.getEstadoInventario().name(),
                pedido.getEstadoDespacho().name(), pedido.getEstadoComprobante().name(), pedido.getTotal(),
                pedido.getModalidadEntrega(), pedido.getDireccionEntrega(), pedido.getReservaExpira(),
                pedido.getCreatedAt(), pedido.getDespacho(), venta == null ? null : venta.getId(),
                venta == null ? null : venta.getTipoComprobante().name());
    }
}
