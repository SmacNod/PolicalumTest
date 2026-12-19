package com.policalum.erp.infrastructure.repository;

import com.policalum.erp.domain.model.PushSuscripcionPublica;
import java.util.Optional;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PushSuscripcionPublicaRepository extends JpaRepository<PushSuscripcionPublica, UUID> {
    Optional<PushSuscripcionPublica> findByEndpoint(String endpoint);
    List<PushSuscripcionPublica> findByActivaTrue();
}
