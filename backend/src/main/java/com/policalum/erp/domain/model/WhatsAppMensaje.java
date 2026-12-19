package com.policalum.erp.domain.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;
import java.util.UUID;
import lombok.*;

@Entity
@Table(name = "mensajes_whatsapp")
@Getter @Setter @Builder @NoArgsConstructor @AllArgsConstructor
public class WhatsAppMensaje {
    @Id @GeneratedValue private UUID id;
    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "evento_id")
    private EventoNegocio evento;
    @Column(nullable = false, length = 30) private String telefono;
    @Column(nullable = false, length = 80) private String plantilla;
    @Column(nullable = false, length = 20) private String estado;
    @Column(name = "provider_id", length = 150) private String providerId;
    @Column(name = "ultimo_error", columnDefinition = "TEXT") private String ultimoError;
    @Column(nullable = false) private Integer intentos;
    @Column(name = "created_at", nullable = false) private LocalDateTime createdAt;
    @Column(name = "updated_at", nullable = false) private LocalDateTime updatedAt;
}
