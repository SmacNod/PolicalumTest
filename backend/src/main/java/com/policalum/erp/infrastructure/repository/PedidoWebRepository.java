package com.policalum.erp.infrastructure.repository;

import com.policalum.erp.domain.enums.EstadoPedidoWeb;
import com.policalum.erp.domain.model.PedidoWeb;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.EntityGraph;

public interface PedidoWebRepository extends JpaRepository<PedidoWeb, UUID> {
    @Override
    @EntityGraph(attributePaths = {"cliente", "sede"})
    List<PedidoWeb> findAll();
    List<PedidoWeb> findByClienteIdOrderByCreatedAtDesc(UUID clienteId);
    List<PedidoWeb> findByEstadoPedidoAndReservaExpiraBefore(
            EstadoPedidoWeb estado, java.time.LocalDateTime fecha);
}
