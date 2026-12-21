package com.policalum.erp.application.service.serviceImpl;

import com.policalum.erp.application.dto.request.KardexMovimientoRequestDTO;
import com.policalum.erp.application.service.Equivalencia;
import com.policalum.erp.application.service.KardexService;
import com.policalum.erp.domain.enums.*;
import com.policalum.erp.domain.model.PedidoWeb;
import com.policalum.erp.infrastructure.repository.*;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.Map;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class PedidoWebOperacionService {
    private final PedidoWebRepository pedidos;
    private final ReservaPedidoRepository reservas;
    private final CatalogoFraccionRepository fracciones;
    private final KardexService kardex;
    private final EventoNegocioService eventos;

    @Transactional
    public PedidoWeb iniciarPreparacion(UUID id) {
        PedidoWeb pedido = pedidos.findById(id).orElseThrow(() -> new IllegalArgumentException("Pedido no encontrado"));
        if (pedido.getEstadoPago() != EstadoPagoPedido.APROBADO) {
            throw new IllegalStateException("Sólo se preparan pedidos con pago aprobado");
        }
        if (pedido.getEstadoPedido() != EstadoPedidoWeb.CONFIRMADO) {
            throw new IllegalStateException("El pedido no está confirmado para preparación");
        }
        for (var reserva : reservas.findByPedidoIdAndEstado(id, "ACTIVA")) {
            var detalle = reserva.getDetalle();
            var fraccion = detalle.getFraccionId() == null ? null : fracciones.findById(detalle.getFraccionId()).orElse(null);
            BigDecimal factor = fraccion == null ? BigDecimal.ONE : fraccion.getFactorDescuentoKardex();
            BigDecimal comercial = reserva.getCantidad().divide(factor, 4, RoundingMode.HALF_UP);
            kardex.registrarMovimiento(new KardexMovimientoRequestDTO(
                    detalle.getProductoId(), reserva.getStock().getAlmacen().getId(), id,
                    TipoReferencia.VENTA, TipoMovimiento.SALIDA, reserva.getCantidad(),
                    "Pedido web " + pedido.getNumero(),
                    new Equivalencia(detalle.getId(), detalle.getFraccionId(), detalle.getFraccionNombre(),
                            comercial, factor)));
            reserva.setEstado("CONSUMIDA");
        }
        pedido.setEstadoPedido(EstadoPedidoWeb.EN_PREPARACION);
        pedido.setEstadoInventario(EstadoInventarioPedido.COMPROMETIDO);
        eventos.registrar("ORDER_PREPARATION_STARTED", pedido.getId(), pedido.getNumero(), pedido.getSede().getId(),
                "OPERACIONES", Map.of("estado", pedido.getEstadoPedido().name()));
        return pedidos.save(pedido);
    }

    @Transactional
    public PedidoWeb cambiarEstado(UUID id, EstadoPedidoWeb destino) {
        PedidoWeb pedido = pedidos.findById(id).orElseThrow(() -> new IllegalArgumentException("Pedido no encontrado"));
        switch (destino) {
            case LISTO -> exigir(pedido, EstadoPedidoWeb.EN_PREPARACION);
            case EN_ENTREGA -> exigir(pedido, EstadoPedidoWeb.LISTO);
            case ENTREGADO -> exigir(pedido, EstadoPedidoWeb.EN_ENTREGA, EstadoPedidoWeb.LISTO);
            case CANCELADO -> {
                if (pedido.getEstadoPedido() != EstadoPedidoWeb.PENDIENTE_PAGO)
                    throw new IllegalStateException("Sólo se cancelan pedidos pendientes de pago");
                liberarReservas(id);
                pedido.setEstadoInventario(EstadoInventarioPedido.LIBERADO);
            }
            default -> throw new IllegalStateException("Usa el flujo específico para ese estado");
        }
        pedido.setEstadoPedido(destino);
        if (destino == EstadoPedidoWeb.LISTO) pedido.setEstadoInventario(EstadoInventarioPedido.PREPARADO);
        if (destino == EstadoPedidoWeb.EN_ENTREGA) {
            pedido.setEstadoDespacho(EstadoDespachoPedido.EN_TRANSITO);
            pedido.setEstadoInventario(EstadoInventarioPedido.DESPACHADO);
        }
        if (destino == EstadoPedidoWeb.ENTREGADO) pedido.setEstadoDespacho(EstadoDespachoPedido.ENTREGADO);
        String evento = switch (destino) {
            case LISTO -> "ORDER_READY";
            case EN_ENTREGA -> "DELIVERY_IN_TRANSIT";
            case ENTREGADO -> "DELIVERY_COMPLETED";
            default -> "ORDER_CANCELLED";
        };
        eventos.registrar(evento, pedido.getId(), pedido.getNumero(), pedido.getSede().getId(),
                "OPERACIONES", Map.of("estado", destino.name(), "fecha", LocalDateTime.now().toString()));
        return pedidos.save(pedido);
    }

    private void liberarReservas(UUID id) {
        reservas.findByPedidoIdAndEstado(id, "ACTIVA").forEach(reserva -> reserva.setEstado("LIBERADA"));
    }

    private static void exigir(PedidoWeb pedido, EstadoPedidoWeb... estados) {
        for (EstadoPedidoWeb permitido : estados) if (pedido.getEstadoPedido() == permitido) return;
        throw new IllegalStateException("Transición de estado no permitida desde " + pedido.getEstadoPedido());
    }
}
