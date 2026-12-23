package com.policalum.erp.infrastructure.repository;

import com.policalum.erp.domain.model.PagoPedidoWeb;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.EntityGraph;
import java.util.List;
import org.springframework.data.jpa.repository.Query;
import com.policalum.erp.domain.enums.EstadoPagoPedido;

public interface PagoPedidoWebRepository extends JpaRepository<PagoPedidoWeb, UUID> {
    @Override
    @EntityGraph(attributePaths = {"pedido"})
    List<PagoPedidoWeb> findAll();
    Optional<PagoPedidoWeb> findByTransactionId(String transactionId);
    @Query("select p.pedido.id from PagoPedidoWeb p where p.transactionId = :transactionId")
    Optional<UUID> findPedidoIdByTransactionId(String transactionId);
    boolean existsByPedidoIdAndEstado(UUID pedidoId, EstadoPagoPedido estado);
    List<PagoPedidoWeb> findByPedidoIdAndEstado(UUID pedidoId, EstadoPagoPedido estado);
    long countByPedidoId(UUID pedidoId);
    @Query(value = "SELECT EXISTS (SELECT 1 FROM reembolsos_izipay r JOIN pagos_pedido_web p ON p.id=r.pago_id WHERE p.pedido_id=:pedidoId AND r.estado IN ('INCIERTO','REGISTRADO'))", nativeQuery = true)
    boolean reembolsoPendiente(UUID pedidoId);
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<PagoPedidoWeb> findParaActualizarByTransactionId(String transactionId);
    Optional<PagoPedidoWeb> findFirstByPedidoIdOrderByCreatedAtDesc(UUID pedidoId);
}
