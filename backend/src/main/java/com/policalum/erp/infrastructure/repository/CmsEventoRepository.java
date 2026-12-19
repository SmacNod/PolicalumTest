package com.policalum.erp.infrastructure.repository;

import com.policalum.erp.domain.model.CmsEvento;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CmsEventoRepository extends JpaRepository<CmsEvento, Long> {
    Optional<CmsEvento> findFirstByOrderByIdDesc();
    List<CmsEvento> findByIdGreaterThanOrderByIdAsc(Long id);
    long deleteByCreatedAtBefore(LocalDateTime fecha);
}
