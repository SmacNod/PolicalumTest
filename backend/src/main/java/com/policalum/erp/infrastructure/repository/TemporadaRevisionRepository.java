package com.policalum.erp.infrastructure.repository;

import com.policalum.erp.domain.model.TemporadaRevision;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface TemporadaRevisionRepository extends JpaRepository<TemporadaRevision, Long> {
    Optional<TemporadaRevision> findFirstByTipoOrderByIdDesc(String tipo);
    List<TemporadaRevision> findTop30ByTipoNotOrderByIdDesc(String tipo);
}
