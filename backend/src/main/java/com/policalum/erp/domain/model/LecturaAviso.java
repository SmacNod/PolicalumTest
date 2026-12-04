package com.policalum.erp.domain.model;

import jakarta.persistence.*;
import java.util.UUID;
import java.time.LocalDateTime;
import lombok.*;

@Entity
@Table(name="lecturas_aviso",uniqueConstraints=@UniqueConstraint(columnNames={"aviso_id","usuario_id"}))
@Getter @Setter @NoArgsConstructor
public class LecturaAviso {
    @Id @GeneratedValue private UUID id;
    @Column(name="aviso_id",nullable=false) private UUID avisoId;
    @Column(name="usuario_id",nullable=false) private UUID usuarioId;
    @Column(name="leida_at",nullable=false) private LocalDateTime leidaAt;
    private boolean archivada;
}
