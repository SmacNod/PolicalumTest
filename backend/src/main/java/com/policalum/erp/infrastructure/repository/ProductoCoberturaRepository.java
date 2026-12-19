package com.policalum.erp.infrastructure.repository;

import com.policalum.erp.domain.model.ProductoCobertura;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ProductoCoberturaRepository extends JpaRepository<ProductoCobertura, UUID> {
    Optional<ProductoCobertura> findByProductoIdAndActivoTrue(UUID productoId);
    Optional<ProductoCobertura> findByProductoId(UUID productoId);
}
