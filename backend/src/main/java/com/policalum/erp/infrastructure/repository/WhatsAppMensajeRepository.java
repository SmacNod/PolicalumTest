package com.policalum.erp.infrastructure.repository;

import com.policalum.erp.domain.model.WhatsAppMensaje;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface WhatsAppMensajeRepository extends JpaRepository<WhatsAppMensaje, UUID> {
    Optional<WhatsAppMensaje> findByEventoId(UUID eventoId);
    Optional<WhatsAppMensaje> findByProviderId(String providerId);
}
