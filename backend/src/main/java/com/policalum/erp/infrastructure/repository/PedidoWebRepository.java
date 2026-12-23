package com.policalum.erp.infrastructure.repository;

import com.policalum.erp.domain.enums.EstadoPedidoWeb;
import com.policalum.erp.domain.model.PedidoWeb;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import jakarta.persistence.LockModeType;
import java.util.Optional;

public interface PedidoWebRepository extends JpaRepository<PedidoWeb, UUID> {
    @Override
    @EntityGraph(attributePaths = {"cliente", "sede"})
    List<PedidoWeb> findAll();
    @EntityGraph(attributePaths = {"cliente", "sede"})
    List<PedidoWeb> findBySede_Id(UUID sedeId);
    List<PedidoWeb> findByClienteIdOrderByCreatedAtDesc(UUID clienteId);
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from PedidoWeb p where p.id = :id")
    Optional<PedidoWeb> findParaActualizar(UUID id);
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    List<PedidoWeb> findByEstadoPedidoAndReservaExpiraBefore(
            EstadoPedidoWeb estado, java.time.LocalDateTime fecha);
}
