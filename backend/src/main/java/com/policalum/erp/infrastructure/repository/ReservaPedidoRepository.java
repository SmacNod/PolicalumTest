package com.policalum.erp.infrastructure.repository;

import com.policalum.erp.domain.model.ReservaPedido;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ReservaPedidoRepository extends JpaRepository<ReservaPedido, UUID> {
    List<ReservaPedido> findByPedidoIdAndEstado(UUID pedidoId, String estado);
    List<ReservaPedido> findByEstadoAndExpiresAtBefore(String estado, LocalDateTime fecha);
    @Query("select coalesce(sum(r.cantidad),0) from ReservaPedido r where r.stock.id=:stockId and r.estado='ACTIVA' and (r.expiresAt > :ahora or r.pedido.estadoPago = com.policalum.erp.domain.enums.EstadoPagoPedido.APROBADO)")
    BigDecimal reservado(@Param("stockId") UUID stockId, @Param("ahora") LocalDateTime ahora);
}
