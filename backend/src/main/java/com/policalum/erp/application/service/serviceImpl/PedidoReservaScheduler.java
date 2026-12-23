package com.policalum.erp.application.service.serviceImpl;

import com.policalum.erp.domain.enums.EstadoInventarioPedido;
import com.policalum.erp.domain.enums.EstadoPagoPedido;
import com.policalum.erp.domain.enums.EstadoPedidoWeb;
import com.policalum.erp.infrastructure.repository.PedidoWebRepository;
import com.policalum.erp.infrastructure.repository.ReservaPedidoRepository;
import java.time.LocalDateTime;
import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
@RequiredArgsConstructor
public class PedidoReservaScheduler {
    private final PedidoWebRepository pedidos;
    private final ReservaPedidoRepository reservas;

    @Scheduled(fixedDelay = 300_000, initialDelay = 60_000)
    @Transactional
    public void liberarVencidas() {
        var ahora = LocalDateTime.now();
        for (var pedido : pedidos.findByEstadoPedidoAndReservaExpiraBefore(EstadoPedidoWeb.PENDIENTE_PAGO, ahora)) {
            if (pedido.getEstadoPago() == EstadoPagoPedido.APROBADO) continue;
            reservas.findByPedidoIdAndEstado(pedido.getId(), "ACTIVA").forEach(reserva -> reserva.setEstado("EXPIRADA"));
            pedido.setEstadoPedido(EstadoPedidoWeb.CANCELADO);
            pedido.setEstadoPago(EstadoPagoPedido.EXPIRADO);
            pedido.setEstadoInventario(EstadoInventarioPedido.LIBERADO);
        }
    }
}
