package com.policalum.erp.infrastructure.repository;

import com.policalum.erp.domain.model.CuentaCliente;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CuentaClienteRepository extends JpaRepository<CuentaCliente, UUID> {
    Optional<CuentaCliente> findByEmailAndActivoTrue(String email);
    boolean existsByEmail(String email);
    Optional<CuentaCliente> findByClienteId(UUID clienteId);
}
