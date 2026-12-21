package com.policalum.erp.domain.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import java.time.LocalDateTime;
import java.util.UUID;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "suscripciones_push_publicas")
@Getter
@Setter
@NoArgsConstructor
public class PushSuscripcionPublica {
    @Id
    @GeneratedValue
    private UUID id;

    @Column(nullable = false, unique = true, length = 1000)
    private String endpoint;

    @Column(name = "p256dh", nullable = false, length = 300)
    private String p256dh;

    @Column(nullable = false, length = 300)
    private String auth;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @Column(nullable = false)
    private Boolean activa = true;

    @PrePersist
    void crear() {
        if (createdAt == null) createdAt = LocalDateTime.now();
    }
}
