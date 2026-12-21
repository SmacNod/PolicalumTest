package com.policalum.erp.domain.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;
import java.util.UUID;
import lombok.*;

@Entity
@Table(name = "sesiones_cliente", indexes = @Index(name = "idx_sesiones_cliente_hash", columnList = "token_hash"))
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class SesionCliente {
    @Id @GeneratedValue
    private UUID id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "cuenta_id", nullable = false)
    private CuentaCliente cuenta;
    @Column(name = "token_hash", nullable = false, unique = true, length = 64)
    private String tokenHash;
    @Column(name = "expires_at", nullable = false)
    private LocalDateTime expiresAt;
    @Column(nullable = false)
    private Boolean revocado = false;
    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;
}
