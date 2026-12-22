package com.policalum.erp.domain.model;

import jakarta.persistence.*;
import lombok.*;
import java.time.Instant;

@Entity
@Table(name = "cms_temporadas_revisiones")
@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TemporadaRevision {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 20)
    private String tipo;

    @Column(unique = true, length = 40)
    private String clave;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String contenido;

    @Column(nullable = false, length = 150)
    private String autor;

    @Column(name = "creado", nullable = false)
    private Instant creado;
}
