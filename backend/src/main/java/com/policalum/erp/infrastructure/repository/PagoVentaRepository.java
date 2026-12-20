package com.policalum.erp.infrastructure.repository;

import com.policalum.erp.infrastructure.repository.projection.EfectivoPorTurnoProjection;
import com.policalum.erp.infrastructure.repository.projection.PagoPorVentaProjection;
import com.policalum.erp.infrastructure.repository.projection.MontoPorMetodoProjection;
import com.policalum.erp.domain.enums.TipoComprobante;
import com.policalum.erp.domain.enums.CanalVenta;
import com.policalum.erp.infrastructure.repository.projection.MontoPorSedeMetodoProjection;
import com.policalum.erp.domain.enums.MetodoPago;
import com.policalum.erp.domain.model.PagoVenta;
import java.math.BigDecimal;
import java.util.UUID;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PagoVentaRepository extends JpaRepository<PagoVenta, UUID> {
    @Query("select coalesce(sum(p.monto), 0) from PagoVenta p left join p.venta v left join v.turnoCaja tv " +
            "left join p.turnoCobro tc where coalesce(tc.id, tv.id) = :turnoId and p.metodoPago = :metodo")
    BigDecimal sumMontoByTurnoAndMetodo(@Param("turnoId") UUID turnoId, @Param("metodo") MetodoPago metodo);
    List<PagoVenta> findByVenta_Id(UUID ventaId);
    List<PagoVenta> findByPreforma_Id(UUID preformaId);
    java.util.Optional<PagoVenta> findByOperacionId(UUID operacionId);

    // ============ Módulo 6: flujo de caja ============

    /**
     * Cobros efectuados al cerrar ventas en [desde, hasta). Los adelantos se consultan aparte
     * según la fecha en que se percibieron.
     */
    @Query("SELECT v.sede.id AS sedeId, p.metodoPago AS metodo, COALESCE(SUM(p.monto), 0) AS total " +
            "FROM PagoVenta p JOIN p.venta v WHERE p.preforma IS NULL AND v.estado = :estado AND " +
            "v.createdAt >= CAST(:desde AS timestamp) AND v.createdAt < CAST(:hasta AS timestamp) AND " +
            "(CAST(:sedeId AS string) IS NULL OR v.sede.id = :sedeId) GROUP BY v.sede.id, p.metodoPago")
    List<MontoPorSedeMetodoProjection> cobrosPorSedeYMetodo(@Param("estado") com.policalum.erp.domain.enums.EstadoVenta estado,
                                                           @Param("desde") java.time.LocalDateTime desde,
                                                           @Param("hasta") java.time.LocalDateTime hasta,
                                                           @Param("sedeId") UUID sedeId);

    @Query("SELECT f.sede.id AS sedeId, p.metodoPago AS metodo, SUM(p.monto) AS total " +
            "FROM PagoVenta p JOIN p.preforma f WHERE p.createdAt >= CAST(:desde AS timestamp) " +
            "AND p.createdAt < CAST(:hasta AS timestamp) AND (CAST(:sedeId AS string) IS NULL OR f.sede.id = :sedeId) " +
            "AND p.monto > 0 GROUP BY f.sede.id, p.metodoPago")
    List<MontoPorSedeMetodoProjection> adelantosPorSedeYMetodo(@Param("desde") java.time.LocalDateTime desde,
            @Param("hasta") java.time.LocalDateTime hasta, @Param("sedeId") UUID sedeId);

    @Query("SELECT f.sede.id AS sedeId, p.metodoPago AS metodo, SUM(-p.monto) AS total " +
            "FROM PagoVenta p JOIN p.preforma f WHERE p.createdAt >= CAST(:desde AS timestamp) " +
            "AND p.createdAt < CAST(:hasta AS timestamp) AND (CAST(:sedeId AS string) IS NULL OR f.sede.id = :sedeId) " +
            "AND p.monto < 0 GROUP BY f.sede.id, p.metodoPago")
    List<MontoPorSedeMetodoProjection> devolucionesAdelantosPorSedeYMetodo(@Param("desde") java.time.LocalDateTime desde,
            @Param("hasta") java.time.LocalDateTime hasta, @Param("sedeId") UUID sedeId);

    // ============ Módulo 12: reportes ============

    /** Cobros por método de las ventas que cumplen los filtros del reporte de ventas. */
    @Query("SELECT p.metodoPago AS metodo, COUNT(p) AS cantidad, COALESCE(SUM(p.monto), 0) AS total " +
            "FROM PagoVenta p JOIN p.venta v WHERE " +
            "v.estado = :estado AND v.createdAt >= CAST(:desde AS timestamp) AND v.createdAt < CAST(:hasta AS timestamp) AND (CAST(:sedeId AS string) IS NULL OR " +
            "v.sede.id = :sedeId) AND (CAST(:vendedorId AS string) IS NULL OR v.user.id = :vendedorId) AND (CAST(:clienteId AS string) IS NULL OR " +
            "v.cliente.id = :clienteId) AND (CAST(:canal AS string) IS NULL OR v.canalVenta = :canal) AND (CAST(:tipo AS string) IS NULL OR " +
            "v.tipoComprobante = :tipo)" +
            " GROUP BY p.metodoPago")
    List<MontoPorMetodoProjection> pagosPorMetodo(@Param("estado") com.policalum.erp.domain.enums.EstadoVenta estado,
            @Param("desde") java.time.LocalDateTime desde, @Param("hasta") java.time.LocalDateTime hasta,
            @Param("sedeId") UUID sedeId, @Param("vendedorId") UUID vendedorId, @Param("clienteId") UUID clienteId,
            @Param("canal") CanalVenta canal, @Param("tipo") TipoComprobante tipo);

    /** Pagos de un lote de ventas, sumados por venta y método. */
    @Query("SELECT p.venta.id AS ventaId, p.metodoPago AS metodo, COALESCE(SUM(p.monto), 0) AS total " +
            "FROM PagoVenta p WHERE p.venta.id IN :ventaIds GROUP BY p.venta.id, p.metodoPago")
    List<PagoPorVentaProjection> pagosPorVentas(@Param("ventaIds") java.util.Collection<UUID> ventaIds);

    /**
     * Efectivo cobrado por turno para un lote de turnos. Igual que sumMontoByTurnoAndMetodo (que usa el
     * cierre de caja) incluye ventas anuladas y el efectivo neto de adelantos y devoluciones.
     */
    @Query("SELECT coalesce(tc.id, tv.id) AS turnoId, COALESCE(SUM(p.monto), 0) AS total, " +
            "COALESCE(SUM(CASE WHEN v.estado = com.policalum.erp.domain.enums.EstadoVenta.ANULADA THEN p.monto ELSE 0 END), 0) AS anuladas " +
            "FROM PagoVenta p LEFT JOIN p.venta v LEFT JOIN v.turnoCaja tv LEFT JOIN p.turnoCobro tc " +
            "WHERE p.metodoPago = com.policalum.erp.domain.enums.MetodoPago.EFECTIVO " +
            "AND coalesce(tc.id, tv.id) IN :turnoIds GROUP BY coalesce(tc.id, tv.id)")
    List<EfectivoPorTurnoProjection> efectivoPorTurnos(@Param("turnoIds") java.util.Collection<UUID> turnoIds);
}
