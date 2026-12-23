package com.policalum.erp.infrastructure.repository;

import com.policalum.erp.domain.model.SesionCliente;
import java.time.LocalDateTime;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SesionClienteRepository extends JpaRepository<SesionCliente, UUID> {
    @EntityGraph(attributePaths = {"cuenta", "cuenta.cliente"})
    Optional<SesionCliente> findByTokenHash(String tokenHash);
    long deleteByExpiresAtBefore(LocalDateTime fecha);
}
