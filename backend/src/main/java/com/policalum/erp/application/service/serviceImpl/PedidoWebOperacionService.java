package com.policalum.erp.application.service.serviceImpl;

import com.policalum.erp.application.dto.request.KardexMovimientoRequestDTO;
import com.policalum.erp.application.dto.response.PedidoWebAdminResponse;
import com.policalum.erp.application.service.Equivalencia;
import com.policalum.erp.application.service.KardexService;
import com.policalum.erp.application.service.support.AccesoSede;
import java.util.List;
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
    private final UserRepository usuarios;
    private final ReservaPedidoRepository reservas;
    private final KardexService kardex;
    private final EventoNegocioService eventos;
    private final com.policalum.erp.application.service.VentaService ventas;
    private final VentaRepository ventaRepository;
    private final DetalleVentaRepository detallesVenta;
    private final DetallePedidoWebRepository detallesPedido;
    private final PagoPedidoWebRepository pagos;

    @Transactional
    public UUID registrarVentaFiscal(UUID id, TipoComprobante tipo, UUID servicioDespachoId) {
        PedidoWeb pedido = pedidos.findParaActualizar(id).orElseThrow(() -> new IllegalArgumentException("Pedido no encontrado"));
        AccesoSede.exigir(AccesoSede.usuarioActual(usuarios), pedido.getSede());
        if (pagos.reembolsoPendiente(id)) throw new IllegalStateException("El pedido tiene un reembolso por verificar.");
        if (pedido.getEstadoPago() != EstadoPagoPedido.APROBADO || pedido.getEstadoPedido() == EstadoPedidoWeb.CANCELADO)
            throw new IllegalStateException("Se requiere un pedido confirmado y pagado");
        var aprobados = pagos.findByPedidoIdAndEstado(id, EstadoPagoPedido.APROBADO);
        if (aprobados.size() != 1) throw new IllegalStateException("El pedido requiere conciliación de sus cobros Izipay");
        UUID ventaId = ventas.registrarPedidoWeb(pedido, detallesPedido.findByPedidoId(id), aprobados.get(0), tipo, servicioDespachoId);
        if (pedido.getEstadoComprobante() == EstadoComprobantePedido.PENDIENTE) pedido.setEstadoComprobante(EstadoComprobantePedido.GENERADO);
        return ventaId;
    }

    @Transactional(readOnly = true)
    public List<PedidoWebAdminResponse> listar() {
        UUID sede = AccesoSede.filtro(AccesoSede.usuarioActual(usuarios), null);
        return (sede == null ? pedidos.findAll() : pedidos.findBySede_Id(sede)).stream()
                .map(pedido -> PedidoWebAdminResponse.from(pedido,
                        ventaRepository.findByReferenciaPedidoOnline("pedido:" + pedido.getId()).orElse(null))).toList();
    }

    @Transactional
    public PedidoWebAdminResponse iniciarPreparacion(UUID id) {
        PedidoWeb pedido = pedidos.findParaActualizar(id).orElseThrow(() -> new IllegalArgumentException("Pedido no encontrado"));
        AccesoSede.exigir(AccesoSede.usuarioActual(usuarios), pedido.getSede());
        if (pagos.reembolsoPendiente(id)) throw new IllegalStateException("El pedido tiene un reembolso por verificar.");
        if (pedido.getEstadoPago() != EstadoPagoPedido.APROBADO) {
            throw new IllegalStateException("Sólo se preparan pedidos con pago aprobado");
        }
        if (pedido.getEstadoPedido() != EstadoPedidoWeb.CONFIRMADO) {
            throw new IllegalStateException("El pedido no está confirmado para preparación");
        }
        var venta = ventaRepository.findByReferenciaPedidoOnline("pedido:" + id)
                .orElseThrow(() -> new IllegalStateException("Registra primero la venta del pedido pagado"));
        var reservadas = reservas.findByPedidoIdAndEstado(id, "ACTIVA");
        if (reservadas.isEmpty()) throw new IllegalStateException("El pedido no tiene reservas activas para preparar");
        for (var reserva : reservadas) {
            var detalle = reserva.getDetalle();
            var detalleFiscal = detallesVenta.findByDetallePedidoWebId(detalle.getId())
                    .filter(linea -> linea.getVenta().getId().equals(venta.getId()))
                    .orElseThrow(() -> new IllegalStateException("No existe el detalle histórico de la venta del pedido"));
            BigDecimal factor = detalleFiscal.getFactorHistorico();
            BigDecimal comercial = reserva.getCantidad().divide(factor, 4, RoundingMode.HALF_UP);
            // La salida consume esta reserva en la misma transacción; las demás continúan protegidas por Kardex.
            reserva.setEstado("CONSUMIDA");
            kardex.registrarMovimiento(new KardexMovimientoRequestDTO(
                    detalle.getProductoId(), reserva.getStock().getAlmacen().getId(), venta.getId(),
                    TipoReferencia.VENTA, TipoMovimiento.SALIDA, reserva.getCantidad(),
                    "Pedido web " + pedido.getNumero(),
                    new Equivalencia(detalleFiscal.getId(), detalle.getFraccionId(), detalle.getFraccionNombre(),
                            comercial, factor)));
        }
        pedido.setEstadoPedido(EstadoPedidoWeb.EN_PREPARACION);
        pedido.setEstadoInventario(EstadoInventarioPedido.COMPROMETIDO);
        eventos.registrar("ORDER_PREPARATION_STARTED", pedido.getId(), pedido.getNumero(), pedido.getSede().getId(),
                "OPERACIONES", Map.of("estado", pedido.getEstadoPedido().name()));
        return PedidoWebAdminResponse.from(pedidos.save(pedido), venta);
    }

    @Transactional
    public PedidoWebAdminResponse cambiarEstado(UUID id, EstadoPedidoWeb destino) {
        PedidoWeb pedido = pedidos.findParaActualizar(id).orElseThrow(() -> new IllegalArgumentException("Pedido no encontrado"));
        AccesoSede.exigir(AccesoSede.usuarioActual(usuarios), pedido.getSede());
        switch (destino) {
            case LISTO -> exigir(pedido, EstadoPedidoWeb.EN_PREPARACION);
            case EN_ENTREGA -> exigir(pedido, EstadoPedidoWeb.LISTO);
            case ENTREGADO -> exigir(pedido, EstadoPedidoWeb.EN_ENTREGA, EstadoPedidoWeb.LISTO);
            case CANCELADO -> {
                if (pedido.getEstadoPedido() != EstadoPedidoWeb.PENDIENTE_PAGO)
                    throw new IllegalStateException("Sólo se cancelan pedidos pendientes de pago");
                if (pedido.getEstadoPago() == EstadoPagoPedido.PROCESANDO)
                    throw new IllegalStateException("El pago debe verificarse antes de cancelar el pedido");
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
        return PedidoWebAdminResponse.from(pedidos.save(pedido),
                ventaRepository.findByReferenciaPedidoOnline("pedido:" + id).orElse(null));
    }

    private void liberarReservas(UUID id) {
        reservas.findByPedidoIdAndEstado(id, "ACTIVA").forEach(reserva -> reserva.setEstado("LIBERADA"));
    }

    private static void exigir(PedidoWeb pedido, EstadoPedidoWeb... estados) {
        for (EstadoPedidoWeb permitido : estados) if (pedido.getEstadoPedido() == permitido) return;
        throw new IllegalStateException("Transición de estado no permitida desde " + pedido.getEstadoPedido());
    }
}
