package com.policalum.erp.domain.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;
import java.util.UUID;
import lombok.*;

@Entity
@Table(name = "recuperaciones_cliente")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class RecuperacionCliente {
    @Id @GeneratedValue private UUID id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false) @JoinColumn(name = "cuenta_id")
    private CuentaCliente cuenta;
    @Column(name = "token_hash", nullable = false, unique = true, length = 64)
    private String tokenHash;
    @Column(name = "expires_at", nullable = false) private LocalDateTime expiresAt;
    @Column(nullable = false) private Boolean usado = false;
    @Column(name = "created_at", nullable = false) private LocalDateTime createdAt;
}
