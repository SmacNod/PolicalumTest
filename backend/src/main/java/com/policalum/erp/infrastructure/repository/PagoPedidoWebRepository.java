package com.policalum.erp.infrastructure.repository;

import com.policalum.erp.domain.model.PagoPedidoWeb;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.EntityGraph;
import java.util.List;

public interface PagoPedidoWebRepository extends JpaRepository<PagoPedidoWeb, UUID> {
    @Override
    @EntityGraph(attributePaths = {"pedido"})
    List<PagoPedidoWeb> findAll();
    Optional<PagoPedidoWeb> findByTransactionId(String transactionId);
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<PagoPedidoWeb> findParaActualizarByTransactionId(String transactionId);
    Optional<PagoPedidoWeb> findFirstByPedidoIdOrderByCreatedAtDesc(UUID pedidoId);
}
