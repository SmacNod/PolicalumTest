package com.policalum.erp.infrastructure.repository;
import com.policalum.erp.domain.model.LecturaAviso;
import java.util.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
public interface LecturaAvisoRepository extends JpaRepository<LecturaAviso,UUID> {
    List<LecturaAviso> findByUsuarioIdAndAvisoIdIn(UUID usuarioId, Collection<UUID> ids);
    @Modifying
    @Query(nativeQuery=true,value="""
        insert into lecturas_aviso(id,aviso_id,usuario_id,leida_at,archivada) values (:id,:aviso,:usuario,now(),:archivar)
        on conflict(aviso_id,usuario_id) do update set archivada=lecturas_aviso.archivada or excluded.archivada
        """)
    void marcar(@Param("id") UUID id,@Param("aviso") UUID aviso,@Param("usuario") UUID usuario,@Param("archivar") boolean archivar);
    @Modifying @Query("delete from LecturaAviso l where not exists (select n.id from Notificacion n where n.id=l.avisoId)")
    void limpiarHuerfanas();
}
