package com.policalum.erp.infrastructure.repository;

import com.policalum.erp.domain.model.RecuperacionCliente;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RecuperacionClienteRepository extends JpaRepository<RecuperacionCliente, UUID> {
    Optional<RecuperacionCliente> findByTokenHash(String tokenHash);
}
