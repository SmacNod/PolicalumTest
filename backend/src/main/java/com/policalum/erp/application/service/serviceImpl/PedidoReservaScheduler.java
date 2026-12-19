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
        for (var reserva : reservas.findByEstadoAndExpiresAtBefore("ACTIVA", ahora)) {
            reserva.setEstado("EXPIRADA");
        }
        for (var pedido : pedidos.findByEstadoPedidoAndReservaExpiraBefore(EstadoPedidoWeb.PENDIENTE_PAGO, ahora)) {
            pedido.setEstadoPedido(EstadoPedidoWeb.CANCELADO);
            pedido.setEstadoPago(EstadoPagoPedido.EXPIRADO);
            pedido.setEstadoInventario(EstadoInventarioPedido.LIBERADO);
        }
    }
}
