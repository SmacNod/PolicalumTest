package com.policalum.erp.infrastructure.repository;

import com.policalum.erp.domain.model.DetallePedidoWeb;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DetallePedidoWebRepository extends JpaRepository<DetallePedidoWeb, UUID> {
    List<DetallePedidoWeb> findByPedidoId(UUID pedidoId);
}
