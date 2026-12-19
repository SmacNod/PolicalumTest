package com.policalum.erp.domain.model;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.util.UUID;
import lombok.*;

@Entity
@Table(name = "producto_cobertura")
@Getter @Setter @Builder @NoArgsConstructor @AllArgsConstructor
public class ProductoCobertura {
    @Id @GeneratedValue private UUID id;
    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "producto_id", nullable = false, unique = true)
    private Producto producto;
    @Column(name = "largo_mm", nullable = false) private Integer largoMm;
    @Column(name = "ancho_mm", nullable = false) private Integer anchoMm;
    @Column(name = "traslape_mm", nullable = false) private Integer traslapeMm;
    @Column(name = "merma_porcentaje", nullable = false, precision = 5, scale = 2)
    private BigDecimal mermaPorcentaje;
    @Column(name = "orientaciones", length = 80) private String orientaciones;
    @Column(nullable = false) private Boolean activo = true;
}
