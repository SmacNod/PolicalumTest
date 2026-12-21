package com.policalum.erp.infrastructure.repository;

import com.policalum.erp.domain.model.EventoNegocio;
import java.util.List;
import java.util.Collection;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface EventoNegocioRepository extends JpaRepository<EventoNegocio, UUID> {
    List<EventoNegocio> findTop100ByEstadoOrderByCreatedAtAsc(String estado);
    List<EventoNegocio> findTop100ByEstadoInOrderByCreatedAtAsc(Collection<String> estados);
    boolean existsByTipoAndReferenciaIdAndVersion(String tipo, UUID referenciaId, Integer version);
}
