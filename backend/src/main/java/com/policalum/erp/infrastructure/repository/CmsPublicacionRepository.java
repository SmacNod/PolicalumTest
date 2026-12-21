package com.policalum.erp.infrastructure.repository;

import com.policalum.erp.domain.model.CmsPublicacion;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CmsPublicacionRepository extends JpaRepository<CmsPublicacion, UUID> {
    Optional<CmsPublicacion> findFirstByOrderByVersionDesc();
    List<CmsPublicacion> findTop20ByOrderByVersionDesc();
}
