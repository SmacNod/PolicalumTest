package com.policalum.erp.application.service.serviceImpl;

import com.policalum.erp.application.service.support.AccesoSede;

import com.policalum.erp.application.dto.request.*;
import com.policalum.erp.application.dto.response.CompraListadoDTO;
import com.policalum.erp.application.dto.response.CompraResponseDTO;
import com.policalum.erp.application.mapper.CompraMapper;
import com.policalum.erp.application.service.AuditService;
import com.policalum.erp.application.service.CompraService;
import com.policalum.erp.application.service.KardexService;
import com.policalum.erp.application.service.support.RangosConsulta;
import com.policalum.erp.domain.enums.*;
import com.policalum.erp.domain.model.*;
import com.policalum.erp.exception.ResourceNotFoundException;
import com.policalum.erp.infrastructure.repository.*;
import jakarta.validation.ValidationException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional(rollbackFor = Exception.class)
public class CompraServiceImpl implements CompraService {

    private static final BigDecimal IGV_DIVISOR = new BigDecimal("1.18");
    private static final BigDecimal IGV_PORCENTAJE = new BigDecimal("18.00");

    private final CompraRepository compraRepository;
    private final DetalleCompraRepository detalleCompraRepository;
    private final FinanzasCuentaPorPagarRepository cuentaPorPagarRepository;
    private final ProveedorRepository proveedorRepository;
    private final SedeRepository sedeRepository;
    private final AlmacenRepository almacenRepository;
    private final ProductoRepository productoRepository;
    private final CatalogoFraccionRepository catalogoFraccionRepository;
    private final StockRepository stockRepository;
    private final UserRepository userRepository;
    private final KardexService kardexService;
    private final AuditService auditService;
    private final CompraMapper compraMapper;

    // ==================================================================
    // CREAR
    // ==================================================================
    @Override
    public CompraResponseDTO crear(CompraRequestDTO dto) {
        User user = usuarioActual();
        AccesoSede.filtro(user, dto.sedeId());

        Proveedor proveedor = proveedorRepository.findById(dto.proveedorId())
                .orElseThrow(() -> new ResourceNotFoundException("Proveedor no encontrado"));
        if (!Boolean.TRUE.equals(proveedor.getActivo())) {
            throw new ValidationException("El proveedor está inactivo");
        }

        Sede sede = sedeRepository.findById(dto.sedeId())
                .orElseThrow(() -> new ResourceNotFoundException("Sede no encontrada"));

        if (dto.fechaEmision() != null && dto.fechaEmision().isAfter(LocalDate.now())) {
            throw new ValidationException("La fecha de emisión no puede ser futura");
        }

        Compra compra = Compra.builder()
                .numeroOrdenCompra(generarNumeroOrdenCompra())
                .proveedor(proveedor)
                .sede(sede)
                .user(user)
                .numeroFacturaProveedor(dto.numeroFacturaProveedor())
                .fechaEmision(dto.fechaEmision())
                .moneda(dto.moneda() != null ? dto.moneda() : Moneda.PEN)
                .observaciones(dto.observaciones())
                .estadoCompra(EstadoCompra.BORRADOR)
                .estadoRecepcion(EstadoRecepcion.PENDIENTE)
                .estadoPago(EstadoPago.PENDIENTE)
                .subtotalNeto(BigDecimal.ZERO)
                .totalIgv(BigDecimal.ZERO)
                .total(BigDecimal.ZERO)
                .build();

        // Procesar líneas
        BigDecimal[] acumulados = procesarLineas(compra, dto.detalles(), sede);
        compra.setSubtotalNeto(acumulados[0]);
        compra.setTotalIgv(acumulados[1]);
        compra.setTotal(acumulados[2]);

        // Fecha de vencimiento según condiciones del proveedor
        if (proveedor.getDiasCredito() != null && proveedor.getDiasCredito() > 0) {
            compra.setFechaVencimientoPago(dto.fechaEmision().plusDays(proveedor.getDiasCredito()));
        }

        Compra guardada = compraRepository.save(compra);

        auditService.registrar("compras", guardada.getId(), AccionAudit.INSERT,
                Map.of("numeroOrdenCompra", guardada.getNumeroOrdenCompra(),
                        "total", guardada.getTotal(),
                        "proveedorId", proveedor.getId().toString()));

        // Misma transacción: si el kardex, el stock o la cuenta por pagar fallan, la compra no queda grabada.
        ingresar(guardada, user, null);

        log.info("Compra registrada: {} - Total: {}", guardada.getNumeroOrdenCompra(), guardada.getTotal());
        return compraMapper.toResponseDto(guardada);
    }

    // ==================================================================
    // ACTUALIZAR (solo BORRADOR)
    // ==================================================================
    @Override
    public CompraResponseDTO actualizar(UUID id, CompraRequestDTO dto) {
        Compra compra = findCompra(id);
        AccesoSede.filtro(usuarioActual(), dto.sedeId());

        if (compra.getEstadoCompra() != EstadoCompra.BORRADOR) {
            throw new IllegalStateException("Solo se pueden editar compras en estado BORRADOR");
        }

        Proveedor proveedor = proveedorRepository.findById(dto.proveedorId())
                .orElseThrow(() -> new ResourceNotFoundException("Proveedor no encontrado"));
        if (!Boolean.TRUE.equals(proveedor.getActivo())) {
            throw new ValidationException("El proveedor está inactivo");
        }

        Sede sede = sedeRepository.findById(dto.sedeId())
                .orElseThrow(() -> new ResourceNotFoundException("Sede no encontrada"));

        if (dto.fechaEmision() != null && dto.fechaEmision().isAfter(LocalDate.now())) {
            throw new ValidationException("La fecha de emisión no puede ser futura");
        }

        // Limpiar detalles viejos (orphanRemoval se encarga en flush)
        compra.getDetalles().clear();
        compraRepository.flush();

        compra.setProveedor(proveedor);
        compra.setSede(sede);
        compra.setNumeroFacturaProveedor(dto.numeroFacturaProveedor());
        compra.setFechaEmision(dto.fechaEmision());
        compra.setObservaciones(dto.observaciones());
        if (dto.moneda() != null) compra.setMoneda(dto.moneda());
        compra.setUpdatedAt(LocalDateTime.now());

        BigDecimal[] acumulados = procesarLineas(compra, dto.detalles(), sede);
        compra.setSubtotalNeto(acumulados[0]);
        compra.setTotalIgv(acumulados[1]);
        compra.setTotal(acumulados[2]);

        if (proveedor.getDiasCredito() != null && proveedor.getDiasCredito() > 0) {
            compra.setFechaVencimientoPago(dto.fechaEmision().plusDays(proveedor.getDiasCredito()));
        } else {
            compra.setFechaVencimientoPago(null);
        }

        Compra guardada = compraRepository.save(compra);

        auditService.registrar("compras", guardada.getId(), AccionAudit.UPDATE,
                Map.of("numeroOrdenCompra", guardada.getNumeroOrdenCompra(),
                        "total", guardada.getTotal()));

        return compraMapper.toResponseDto(guardada);
    }

    // ==================================================================
    // OBTENER
    // ==================================================================
    @Override
    @Transactional(readOnly = true)
    public CompraResponseDTO obtener(UUID id) {
        Compra compra = findCompra(id);
        return compraMapper.toResponseDto(compra);
    }

    // ==================================================================
    // BUSCAR
    // ==================================================================
    @Override
    @Transactional(readOnly = true)
    public Page<CompraListadoDTO> buscar(UUID proveedorId, UUID sedeId, EstadoCompra estado,
                                         LocalDate desde, LocalDate hasta, Pageable pageable) {
        return compraRepository.search(proveedorId, AccesoSede.filtro(usuarioActual(), sedeId), estado, RangosConsulta.desde(desde), RangosConsulta.hasta(hasta), pageable)
                .map(compraMapper::toListadoDto);
    }

    // ==================================================================
    // RECIBIR (dispara Kardex + Stock + Costo Promedio + CxP)
    // ==================================================================
    @Override
    public CompraResponseDTO recibir(UUID id, RecepcionCompraRequestDTO dto) {
        compraRepository.bloquearRecepcion(id);
        Compra compra = findCompra(id);

        if (compra.getEstadoCompra() != EstadoCompra.BORRADOR) {
            throw new IllegalStateException("Solo se pueden recibir compras en estado BORRADOR");
        }
        if (compra.getDetalles().isEmpty()) {
            throw new IllegalStateException("La compra no tiene detalles");
        }

        ingresar(compra, usuarioActual(), dto);
        return compraMapper.toResponseDto(compra);
    }

    // ==================================================================
    // ANULAR
    // ==================================================================
    @Override
    public CompraResponseDTO anular(UUID id, AnularCompraRequestDTO dto) {
        Compra compra = findCompra(id);

        if (compra.getEstadoCompra() == EstadoCompra.ANULADA) {
            throw new IllegalStateException("La compra ya está anulada");
        }
        if (compra.getEstadoCompra() == EstadoCompra.RECIBIDA) {
            throw new IllegalStateException(
                    "No se puede anular una compra ya recibida. Genere una devolución al proveedor.");
        }

        User user = usuarioActual();
        compra.setEstadoCompra(EstadoCompra.ANULADA);
        compra.setAnuladoPor(user);
        compra.setFechaAnulacion(LocalDateTime.now());
        compra.setMotivoAnulacion(dto.motivo());
        compra.setUpdatedAt(LocalDateTime.now());

        Compra guardada = compraRepository.save(compra);

        auditService.registrar("compras", guardada.getId(), AccionAudit.UPDATE,
                Map.of("accion", "ANULACION",
                        "numeroOrdenCompra", guardada.getNumeroOrdenCompra(),
                        "motivo", dto.motivo()));

        return compraMapper.toResponseDto(guardada);
    }

    // ==================================================================
    // ELIMINAR (solo BORRADOR)
    // ==================================================================
    @Override
    public void eliminar(UUID id) {
        Compra compra = findCompra(id);
        if (compra.getEstadoCompra() != EstadoCompra.BORRADOR) {
            throw new IllegalStateException("Solo se pueden eliminar compras en estado BORRADOR");
        }
        compraRepository.delete(compra);
        auditService.registrar("compras", id, AccionAudit.DELETE,
                Map.of("numeroOrdenCompra", compra.getNumeroOrdenCompra()));
    }

    // ==================================================================
    // DASHBOARD
    // ==================================================================
    @Override
    @Transactional(readOnly = true)
    public Map<String, Object> dashboard() {
        UUID sede = AccesoSede.filtro(usuarioActual(), null);
        Map<String, Object> stats = new HashMap<>();
        stats.put("totalCompras", sede == null ? compraRepository.count() : compraRepository.countBySede_Id(sede));
        stats.put("comprasBorrador", sede == null ? compraRepository.countByEstadoCompra(EstadoCompra.BORRADOR) : compraRepository.countBySede_IdAndEstadoCompra(sede, EstadoCompra.BORRADOR));
        stats.put("comprasRecibidas", sede == null ? compraRepository.countByEstadoCompra(EstadoCompra.RECIBIDA) : compraRepository.countBySede_IdAndEstadoCompra(sede, EstadoCompra.RECIBIDA));
        stats.put("comprasAnuladas", sede == null ? compraRepository.countByEstadoCompra(EstadoCompra.ANULADA) : compraRepository.countBySede_IdAndEstadoCompra(sede, EstadoCompra.ANULADA));
        stats.put("cxpPendientes", sede == null ? cuentaPorPagarRepository.countByEstado(EstadoCxP.PENDIENTE) : cuentaPorPagarRepository.countBySede_IdAndEstado(sede, EstadoCxP.PENDIENTE));
        stats.put("cxpPagadas", sede == null ? cuentaPorPagarRepository.countByEstado(EstadoCxP.PAGADO) : cuentaPorPagarRepository.countBySede_IdAndEstado(sede, EstadoCxP.PAGADO));
        return stats;
    }

    // ==================================================================
    // MÉTODOS PRIVADOS
    // ==================================================================

    /**
     * Entrada de inventario y deuda con el proveedor. Corre dentro de la transacción de quien llama:
     * el alta nueva y la recepción de un borrador previo. El saldo de stock lo escribe el kardex.
     */
    private void ingresar(Compra compra, User user, RecepcionCompraRequestDTO dto) {
        if (dto != null) {
            if (dto.numeroFacturaProveedor() != null) {
                compra.setNumeroFacturaProveedor(dto.numeroFacturaProveedor());
            }
            if (dto.observaciones() != null) {
                compra.setObservaciones(dto.observaciones());
            }
        }

        for (DetalleCompra detalle : compra.getDetalles()) {
            var eq = com.policalum.erp.application.service.Equivalencia.historica(detalle.getId(), detalle.getFraccion(),
                    detalle.getCantidad(), detalle.getFactorHistorico(), detalle.getPresentacionHistorica());
            BigDecimal cantidadKardex = eq.base();

            BigDecimal stockPrevio = stockPrevio(detalle.getProducto().getId());
            kardexService.registrarMovimiento(new KardexMovimientoRequestDTO(
                    detalle.getProducto().getId(),
                    detalle.getAlmacen().getId(),
                    compra.getId(),
                    TipoReferencia.COMPRA,
                    TipoMovimiento.ENTRADA,
                    cantidadKardex,
                    "Entrada por compra " + compra.getNumeroOrdenCompra(), eq
            ));

            detalle.setCantidadRecibida(detalle.getCantidad());
            actualizarCostoPromedioPonderado(detalle, cantidadKardex, stockPrevio);
            detalleCompraRepository.save(detalle);
        }

        FinanzasCuentaPorPagar cxp = FinanzasCuentaPorPagar.builder()
                .sede(compra.getSede())
                .proveedor(compra.getProveedor())
                .compra(compra)
                .referenciaId(compra.getId())
                .tipoReferencia(TipoReferenciaCxP.COMPRA)
                .descripcion("Compra " + compra.getNumeroOrdenCompra()
                        + " - " + compra.getProveedor().getNombreRazon())
                .montoTotal(compra.getTotal())
                .montoPagado(BigDecimal.ZERO)
                .estado(EstadoCxP.PENDIENTE)
                .fechaVencimiento(compra.getFechaVencimientoPago())
                .build();
        cuentaPorPagarRepository.save(cxp);

        compra.setEstadoCompra(EstadoCompra.RECIBIDA);
        compra.setEstadoRecepcion(EstadoRecepcion.RECIBIDO);
        compra.setEstadoPago(EstadoPago.PENDIENTE);
        compra.setUpdatedAt(LocalDateTime.now());
        compraRepository.save(compra);

        auditService.registrar("compras", compra.getId(), AccionAudit.UPDATE,
                Map.of("accion", "RECEPCION",
                        "numeroOrdenCompra", compra.getNumeroOrdenCompra(),
                        "cxpId", cxp.getId().toString()));
        log.info("Compra ingresada: {} - CxP generada: {}", compra.getNumeroOrdenCompra(), cxp.getId());
    }

    private Compra findCompra(UUID id) {
        Compra compra = compraRepository.findWithDetailsById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Compra no encontrada con ID: " + id));
        AccesoSede.exigir(usuarioActual(), compra.getSede());
        return compra;
    }

    private User usuarioActual() {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        return userRepository.findByEmailAndActivoTrue(email)
                .orElseThrow(() -> new IllegalStateException("Usuario autenticado no válido"));
    }

    private String generarNumeroOrdenCompra() {
        int year = LocalDate.now().getYear();
        Integer max = compraRepository.findMaxCorrelativoByYear(year);
        int siguiente = (max == null ? 0 : max) + 1;
        return String.format("OC-%d-%04d", year, siguiente);
    }

    /**
     * Procesa las líneas del DTO, valida y calcula importes.
     * Retorna [subtotalNeto, totalIgv, total].
     */
    private BigDecimal[] procesarLineas(Compra compra, List<DetalleCompraCommandDTO> lineas, Sede sede) {
        BigDecimal subtotalNeto = BigDecimal.ZERO;
        BigDecimal totalIgv = BigDecimal.ZERO;
        BigDecimal total = BigDecimal.ZERO;

        for (DetalleCompraCommandDTO linea : lineas) {
            Producto producto = productoRepository.findById(linea.productoId())
                    .orElseThrow(() -> new ResourceNotFoundException(
                            "Producto no encontrado: " + linea.productoId()));
            if (!Boolean.TRUE.equals(producto.getActivo())) {
                throw new ValidationException("El producto " + producto.getNombre() + " está inactivo");
            }

            Almacen almacen = almacenRepository.findById(linea.almacenId())
                    .orElseThrow(() -> new ResourceNotFoundException(
                            "Almacén no encontrado: " + linea.almacenId()));
            if (!almacen.getSede().getId().equals(sede.getId())) {
                throw new ValidationException(
                        "El almacén " + almacen.getNombre() + " no pertenece a la sede indicada");
            }

            CatalogoFraccion fraccion = null;
            if (linea.fraccionId() != null) {
                fraccion = catalogoFraccionRepository.findWithProductoById(linea.fraccionId())
                        .orElseThrow(() -> new ResourceNotFoundException("Fracción no encontrada"));
                if (!fraccion.getProducto().getId().equals(producto.getId())) {
                    throw new ValidationException(
                            "La fracción no pertenece al producto " + producto.getNombre());
                }
                if (!Boolean.TRUE.equals(fraccion.getActivo())) {
                    throw new ValidationException("La fracción está inactiva");
                }
            }

            BigDecimal precioConIgv = linea.precioUnitarioConIgv();
            BigDecimal cantidad = linea.cantidad();

            BigDecimal valorNetoUnitario = precioConIgv.divide(IGV_DIVISOR, 4, RoundingMode.HALF_UP);
            BigDecimal igvUnitario = precioConIgv.subtract(valorNetoUnitario)
                    .setScale(4, RoundingMode.HALF_UP);
            BigDecimal igvLinea = igvUnitario.multiply(cantidad).setScale(2, RoundingMode.HALF_UP);
            BigDecimal subtotal = precioConIgv.multiply(cantidad).setScale(2, RoundingMode.HALF_UP);
            BigDecimal netoLinea = valorNetoUnitario.multiply(cantidad).setScale(2, RoundingMode.HALF_UP);

            var eq = com.policalum.erp.application.service.Equivalencia.actual(producto, fraccion, cantidad, null);
            DetalleCompra detalle = DetalleCompra.builder()
                    .factorHistorico(eq.factor()).presentacionHistorica(eq.nombre())
                    .producto(producto)
                    .fraccion(fraccion)
                    .almacen(almacen)
                    .cantidad(cantidad)
                    .precioUnitarioConIgv(precioConIgv)
                    .valorUnitarioNeto(valorNetoUnitario)
                    .igvLinea(igvLinea)
                    .porcentajeIgv(IGV_PORCENTAJE)
                    .subtotal(subtotal)
                    .cantidadRecibida(BigDecimal.ZERO)
                    .build();

            compra.addDetalle(detalle);

            subtotalNeto = subtotalNeto.add(netoLinea);
            totalIgv = totalIgv.add(igvLinea);
            total = total.add(subtotal);
        }

        return new BigDecimal[]{
                subtotalNeto.setScale(2, RoundingMode.HALF_UP),
                totalIgv.setScale(2, RoundingMode.HALF_UP),
                total.setScale(2, RoundingMode.HALF_UP)
        };
    }

    /**
     * Actualiza el costo promedio ponderado del producto a nivel global
     * (sumando todos los stocks del producto).
     */
    private BigDecimal stockPrevio(UUID productoId) {
        return stockRepository.findByProducto_Id(productoId).stream()
                .map(stock -> stock.getCantidad() != null ? stock.getCantidad() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    /** stockPrevio es el saldo antes de esta entrada. El kardex ya sumó la cantidad al almacén. */
    private void actualizarCostoPromedioPonderado(DetalleCompra detalle, BigDecimal cantidadKardex, BigDecimal stockPrevio) {
        Producto producto = detalle.getProducto();
        BigDecimal costoActual = producto.getPrecioCompra() != null ? producto.getPrecioCompra() : BigDecimal.ZERO;
        BigDecimal costoNuevo = detalle.getValorUnitarioNeto().multiply(detalle.getCantidad()).divide(cantidadKardex, 8, RoundingMode.HALF_UP);

        BigDecimal costoPromedio;
        if (stockPrevio.compareTo(BigDecimal.ZERO) <= 0) {
            costoPromedio = costoNuevo.setScale(4, RoundingMode.HALF_UP);
        } else {
            BigDecimal valorInventarioActual = stockPrevio.multiply(costoActual);
            BigDecimal valorCompraNueva = cantidadKardex.multiply(costoNuevo);
            BigDecimal stockTotalNuevo = stockPrevio.add(cantidadKardex);
            costoPromedio = valorInventarioActual.add(valorCompraNueva)
                    .divide(stockTotalNuevo, 2, RoundingMode.HALF_UP);
        }

        producto.setPrecioCompra(costoPromedio);
        productoRepository.save(producto);
    }
}
