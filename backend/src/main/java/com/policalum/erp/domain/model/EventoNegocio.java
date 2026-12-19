package com.policalum.erp.domain.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;
import java.util.UUID;
import lombok.*;

@Entity
@Table(name = "eventos_negocio", indexes = {
        @Index(name = "idx_eventos_negocio_estado", columnList = "estado,created_at"),
        @Index(name = "idx_eventos_negocio_referencia", columnList = "tipo,referencia_id")
})
@Getter @Setter @Builder @NoArgsConstructor @AllArgsConstructor
public class EventoNegocio {
    @Id @GeneratedValue private UUID id;
    @Column(nullable = false, length = 80) private String tipo;
    @Column(name = "referencia_id", nullable = false) private UUID referenciaId;
    @Column(length = 40) private String referencia;
    @Column(nullable = false) private Integer version;
    @Column(name = "sede_id") private UUID sedeId;
    @Column(nullable = false, length = 40) private String ambito;
    @Column(nullable = false, columnDefinition = "TEXT") private String payload;
    @Column(nullable = false, length = 20) private String estado;
    @Column(nullable = false) private Integer intentos;
    @Column(name = "ultimo_error", columnDefinition = "TEXT") private String ultimoError;
    @Column(name = "created_at", nullable = false) private LocalDateTime createdAt;
    @Column(name = "processed_at") private LocalDateTime processedAt;
}
