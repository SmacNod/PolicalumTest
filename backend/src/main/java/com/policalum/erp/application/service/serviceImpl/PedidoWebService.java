package com.policalum.erp.application.service.serviceImpl;

import com.policalum.erp.application.dto.request.PedidoWebRequest;
import com.policalum.erp.application.dto.request.PedidoDesdeCotizacionRequest;
import com.policalum.erp.application.dto.response.PedidoWebResponse;
import com.policalum.erp.application.service.AuditService;
import com.policalum.erp.application.service.CotizacionService;
import com.policalum.erp.domain.enums.*;
import com.policalum.erp.domain.model.*;
import com.policalum.erp.exception.ResourceNotFoundException;
import com.policalum.erp.infrastructure.repository.*;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class PedidoWebService {
    private static final BigDecimal IGV = new BigDecimal("0.18");
    private final PedidoWebRepository pedidos;
    private final DetallePedidoWebRepository detalles;
    private final ReservaPedidoRepository reservas;
    private final ProductoRepository productos;
    private final StockRepository stock;
    private final SedeRepository sedes;
    private final CatalogoFraccionRepository fracciones;
    private final CotizacionService cotizaciones;
    private final AuditService auditoria;
    private final EventoNegocioService eventos;
    private final CorreoTransaccionalService correo;
    private final CotizacionRepository cotizacionesRepository;
    private final DetalleCotizacionRepository detallesCotizacion;

    @Transactional
    public PedidoWebResponse crear(CuentaCliente cuenta, PedidoWebRequest request) {
        Sede sede = sedes.findById(request.sedeId())
                .orElseThrow(() -> new ResourceNotFoundException("Sede no encontrada"));
        if (!Boolean.TRUE.equals(sede.getActiva())) throw new IllegalArgumentException("La sede no está disponible para pedidos web");
        validarEntrega(request);
        LocalDateTime expira = LocalDateTime.now().plusDays(3);
        PedidoWeb pedido = pedidos.save(PedidoWeb.builder()
                .numero(numero())
                .cliente(cuenta.getCliente())
                .sede(sede)
                .estadoPedido(EstadoPedidoWeb.PENDIENTE_PAGO)
                .estadoPago(EstadoPagoPedido.PENDIENTE)
                .estadoInventario(EstadoInventarioPedido.RESERVADO)
                .estadoDespacho(EstadoDespachoPedido.PENDIENTE)
                .estadoComprobante(EstadoComprobantePedido.PENDIENTE)
                .subtotal(BigDecimal.ZERO).igv(BigDecimal.ZERO).despacho(BigDecimal.ZERO).total(BigDecimal.ZERO)
                .modalidadEntrega(request.modalidadEntrega())
                .direccionEntrega(request.direccionEntrega() == null ? null : request.direccionEntrega().trim())
                .distrito(request.distrito() == null ? null : request.distrito().trim())
                .observaciones(request.observaciones())
                .reservaExpira(expira).createdAt(LocalDateTime.now()).build());

        BigDecimal subtotal = BigDecimal.ZERO;
        List<DetallePedidoWeb> guardados = new ArrayList<>();
        for (PedidoWebRequest.LineaPedidoWeb linea : request.lineas()) {
            Producto producto = productos.findById(linea.productoId())
                    .orElseThrow(() -> new ResourceNotFoundException("Producto no encontrado"));
            exigirPublicable(producto);
            CatalogoFraccion fraccion = linea.fraccionId() == null ? null : fracciones.findById(linea.fraccionId())
                    .filter(item -> item.getProducto().getId().equals(producto.getId()) && Boolean.TRUE.equals(item.getActivo()))
                    .orElseThrow(() -> new IllegalArgumentException("La fracción seleccionada no es válida"));
            BigDecimal cantidadStock = linea.cantidad().multiply(fraccion == null ? BigDecimal.ONE : fraccion.getFactorDescuentoKardex());
            BigDecimal precio = precio(fraccion, producto);
            DetallePedidoWeb detalle = detalles.save(DetallePedidoWeb.builder()
                    .pedido(pedido).productoId(producto.getId()).fraccionId(fraccion == null ? null : fraccion.getId())
                    .productoNombre(producto.getNombre())
                    .fraccionNombre(fraccion == null ? null : fraccion.getNombreFraccion())
                    .unidad(producto.getUnidad()).cantidad(linea.cantidad()).cantidadStock(cantidadStock)
                    .precioUnitario(precio).subtotal(precio.multiply(linea.cantidad()).setScale(2, RoundingMode.HALF_UP))
                    .build());
            reservar(pedido, detalle, sede.getId(), producto.getId(), cantidadStock, expira);
            subtotal = subtotal.add(detalle.getSubtotal());
            guardados.add(detalle);
        }
        subtotal = subtotal.setScale(2, RoundingMode.HALF_UP);
        BigDecimal envio = costoDespacho(request, subtotal);
        BigDecimal igv = subtotal.divide(BigDecimal.ONE.add(IGV), 2, RoundingMode.HALF_UP)
                .multiply(IGV).setScale(2, RoundingMode.HALF_UP);
        pedido.setSubtotal(subtotal.subtract(igv));
        pedido.setIgv(igv);
        pedido.setDespacho(envio);
        pedido.setTotal(subtotal.add(envio));
        pedidos.save(pedido);
        auditoria.registrar("pedidos_web", pedido.getId(), AccionAudit.INSERT,
                Map.of("estadoPedido", pedido.getEstadoPedido().name(),
                        "estadoPago", pedido.getEstadoPago().name(), "total", pedido.getTotal()));
        eventos.registrar("ORDER_CREATED", pedido.getId(), pedido.getNumero(), sede.getId(), "COMERCIAL",
                Map.of("total", pedido.getTotal(), "estadoPago", pedido.getEstadoPago().name()));
        notificarTrasCommit(() -> correo.enviar(cuenta.getEmail(),
                "Pedido " + pedido.getNumero() + " recibido",
                "Hemos registrado tu pedido " + pedido.getNumero() + " por " + pedido.getTotal()
                        + ". El stock está reservado temporalmente. Paga para confirmar la operación."));
        return respuesta(pedido, guardados);
    }

    @Transactional(readOnly = true)
    public List<PedidoWebResponse> listar(CuentaCliente cuenta) {
        return pedidos.findByClienteIdOrderByCreatedAtDesc(cuenta.getCliente().getId()).stream()
                .map(pedido -> respuesta(pedido, detalles.findByPedidoId(pedido.getId()))).toList();
    }

    @Transactional
    public PedidoWebResponse crearDesdeCotizacion(CuentaCliente cuenta, UUID cotizacionId,
                                                  PedidoDesdeCotizacionRequest request) {
        Cotizacion cotizacion = cotizacionesRepository.findById(cotizacionId)
                .orElseThrow(() -> new ResourceNotFoundException("Cotización no encontrada"));
        if (cotizacion.getCliente() == null || !cotizacion.getCliente().getId().equals(cuenta.getCliente().getId())) {
            throw new AccessDeniedException("Cotización no autorizada");
        }
        if (cotizacion.getEstado() != EstadoCotizacion.ACEPTADA ||
                cotizacion.getFechaVigencia().isBefore(java.time.LocalDate.now())) {
            throw new IllegalStateException("La cotización debe estar aceptada y vigente");
        }
        if (!Boolean.TRUE.equals(cotizacion.getSede().getActiva())) throw new IllegalArgumentException("La sede no está disponible para pedidos web");
        var solicitud = new PedidoWebRequest(cotizacion.getSede().getId(), request.modalidadEntrega(),
                request.distrito(), request.direccionEntrega(), request.observaciones(), List.of());
        validarEntrega(solicitud);
        LocalDateTime expira = LocalDateTime.now().plusDays(3);
        PedidoWeb pedido = pedidos.save(PedidoWeb.builder().numero(numero()).cliente(cuenta.getCliente())
                .sede(cotizacion.getSede()).estadoPedido(EstadoPedidoWeb.PENDIENTE_PAGO)
                .estadoPago(EstadoPagoPedido.PENDIENTE).estadoInventario(EstadoInventarioPedido.RESERVADO)
                .estadoDespacho(EstadoDespachoPedido.PENDIENTE).estadoComprobante(EstadoComprobantePedido.PENDIENTE)
                .subtotal(BigDecimal.ZERO).igv(BigDecimal.ZERO).despacho(BigDecimal.ZERO).total(cotizacion.getTotal())
                .modalidadEntrega(request.modalidadEntrega()).direccionEntrega(request.direccionEntrega())
                .distrito(request.distrito()).observaciones(request.observaciones()).reservaExpira(expira)
                .createdAt(LocalDateTime.now()).build());
        List<DetallePedidoWeb> guardados = new ArrayList<>();
        for (DetalleCotizacion original : detallesCotizacion.findByCotizacion_Id(cotizacionId)) {
            if (original.getProducto() == null) throw new IllegalStateException("La cotización incluye conceptos que aún no permiten checkout");
            BigDecimal factor = original.getFraccion() == null ? BigDecimal.ONE : original.getFraccion().getFactorDescuentoKardex();
            BigDecimal cantidadStock = original.getCantidad().multiply(factor);
            DetallePedidoWeb detalle = detalles.save(DetallePedidoWeb.builder().pedido(pedido)
                    .productoId(original.getProducto().getId())
                    .fraccionId(original.getFraccion() == null ? null : original.getFraccion().getId())
                    .productoNombre(original.getProducto().getNombre())
                    .fraccionNombre(original.getFraccion() == null ? null : original.getFraccion().getNombreFraccion())
                    .unidad(original.getProducto().getUnidad()).cantidad(original.getCantidad())
                    .cantidadStock(cantidadStock).precioUnitario(original.getPrecioUnitarioConIgv())
                    .subtotal(original.getSubtotal()).build());
            reservar(pedido, detalle, cotizacion.getSede().getId(), original.getProducto().getId(), cantidadStock, expira);
            guardados.add(detalle);
        }
        BigDecimal igv = guardados.stream().map(linea -> linea.getSubtotal().multiply(IGV)
                .divide(BigDecimal.ONE.add(IGV), 2, RoundingMode.HALF_UP))
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal despacho = cotizacion.getMovilidadMonto() == null ? BigDecimal.ZERO : cotizacion.getMovilidadMonto();
        pedido.setIgv(igv);
        pedido.setDespacho(despacho);
        pedido.setSubtotal(cotizacion.getTotal().subtract(igv).subtract(despacho).max(BigDecimal.ZERO));
        pedidos.save(pedido);
        eventos.registrar("ORDER_CREATED", pedido.getId(), pedido.getNumero(), cotizacion.getSede().getId(),
                "COMERCIAL", Map.of("total", pedido.getTotal(), "cotizacionId", cotizacion.getId().toString()));
        return respuesta(pedido, guardados);
    }

    @Transactional(readOnly = true)
    public PedidoWebResponse obtener(CuentaCliente cuenta, UUID id) {
        PedidoWeb pedido = pedidos.findById(id).orElseThrow(() -> new ResourceNotFoundException("Pedido no encontrado"));
        if (!pedido.getCliente().getId().equals(cuenta.getCliente().getId())) throw new AccessDeniedException("Pedido no autorizado");
        return respuesta(pedido, detalles.findByPedidoId(id));
    }

    private void reservar(PedidoWeb pedido, DetallePedidoWeb detalle, UUID sedeId, UUID productoId,
                          BigDecimal pendiente, LocalDateTime expira) {
        for (Stock fila : stock.findByProducto_IdAndAlmacen_Sede_Id(productoId, sedeId)) {
            if (!Boolean.TRUE.equals(fila.getAlmacen().getActivo())) continue;
            Stock bloqueada = stock.findParaActualizar(fila.getAlmacen().getId(), productoId)
                    .orElseThrow(() -> new IllegalStateException("La fila de stock cambió durante la reserva"));
            BigDecimal reservado = reservas.reservado(bloqueada.getId(), LocalDateTime.now());
            BigDecimal libre = bloqueada.getCantidad().subtract(reservado);
            if (libre.signum() <= 0) continue;
            BigDecimal tomar = libre.min(pendiente);
            reservas.save(ReservaPedido.builder().pedido(pedido).detalle(detalle).stock(bloqueada)
                    .cantidad(tomar).estado("ACTIVA").expiresAt(expira).createdAt(LocalDateTime.now()).build());
            pendiente = pendiente.subtract(tomar);
            if (pendiente.signum() == 0) return;
        }
        throw new IllegalArgumentException("No hay stock disponible en la sede para " + detalle.getProductoNombre());
    }

    private BigDecimal costoDespacho(PedidoWebRequest request, BigDecimal subtotal) {
        if ("RECOJO".equals(request.modalidadEntrega())) return BigDecimal.ZERO;
        String distrito = request.distrito() == null ? "" : request.distrito().toLowerCase(Locale.ROOT);
        if (distrito.contains("trujillo")) return BigDecimal.ZERO;
        var formato = cotizaciones.formatoPublico();
        var tarifa = formato.distritos().stream()
                .filter(item -> Boolean.TRUE.equals(item.activo()))
                .filter(item -> item.distrito().equalsIgnoreCase(request.distrito()))
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException("No hay tarifa de envío para el distrito indicado"));
        BigDecimal cantidad = request.lineas().stream().map(PedidoWebRequest.LineaPedidoWeb::cantidad)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal incluidas = BigDecimal.valueOf(tarifa.unidadesIncluidas() == null ? 0 : tarifa.unidadesIncluidas());
        BigDecimal extra = cantidad.subtract(incluidas).max(BigDecimal.ZERO);
        return tarifa.precioBase().add(extra.multiply(tarifa.precioUnidadExtra()));
    }

    private void validarEntrega(PedidoWebRequest request) {
        if (!"RECOJO".equals(request.modalidadEntrega())
                && (request.direccionEntrega() == null || request.direccionEntrega().isBlank())) {
            throw new IllegalArgumentException("La dirección de entrega es obligatoria");
        }
    }

    private void exigirPublicable(Producto producto) {
        if (!Boolean.TRUE.equals(producto.getActivo()) || !Boolean.TRUE.equals(producto.getVisibleCatalogo())
                || !Boolean.TRUE.equals(producto.getDisponibleVenta())) {
            throw new IllegalArgumentException("El producto no está publicado para compra");
        }
    }

    private BigDecimal precio(CatalogoFraccion fraccion, Producto producto) {
        if (fraccion != null) {
            if (fraccion.getPrecioOferta() != null) return fraccion.getPrecioOferta();
            return fraccion.getPrecioVenta();
        }
        return producto.getPrecioOferta() != null ? producto.getPrecioOferta() : producto.getPrecioVentaBase();
    }

    private PedidoWebResponse respuesta(PedidoWeb pedido, List<DetallePedidoWeb> lineas) {
        return new PedidoWebResponse(pedido.getId(), pedido.getNumero(), pedido.getSede().getId(),
                pedido.getEstadoPedido().name(), pedido.getEstadoPago().name(), pedido.getEstadoInventario().name(),
                pedido.getEstadoDespacho().name(), pedido.getEstadoComprobante().name(), pedido.getSubtotal(),
                pedido.getIgv(), pedido.getDespacho(), pedido.getTotal(), pedido.getReservaExpira(), pedido.getCreatedAt(),
                lineas.stream().map(linea -> new PedidoWebResponse.Linea(linea.getProductoId(), linea.getFraccionId(),
                        linea.getProductoNombre(), linea.getFraccionNombre(), linea.getUnidad(), linea.getCantidad(),
                        linea.getPrecioUnitario(), linea.getSubtotal())).toList());
    }

    private static String numero() {
        return "PC-" + java.time.LocalDate.now().getYear() + "-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
    }

    private static void notificarTrasCommit(Runnable accion) {
        if (!org.springframework.transaction.support.TransactionSynchronizationManager.isSynchronizationActive()) {
            accion.run();
            return;
        }
        org.springframework.transaction.support.TransactionSynchronizationManager.registerSynchronization(
                new org.springframework.transaction.support.TransactionSynchronization() {
                    @Override public void afterCommit() { accion.run(); }
                });
    }
}
