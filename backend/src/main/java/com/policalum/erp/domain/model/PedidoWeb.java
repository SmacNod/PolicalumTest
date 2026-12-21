package com.policalum.erp.domain.model;

import com.policalum.erp.domain.enums.*;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;
import lombok.*;

@Entity
@Table(name = "pedidos_web")
@Getter @Setter @Builder @NoArgsConstructor @AllArgsConstructor
public class PedidoWeb {
    @Id @GeneratedValue private UUID id;
    @Column(nullable = false, unique = true, length = 40) private String numero;
    @ManyToOne(fetch = FetchType.LAZY, optional = false) @JoinColumn(name = "cliente_id")
    private Cliente cliente;
    @ManyToOne(fetch = FetchType.LAZY, optional = false) @JoinColumn(name = "sede_id")
    private Sede sede;
    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 30) private EstadoPedidoWeb estadoPedido;
    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 30) private EstadoPagoPedido estadoPago;
    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 30) private EstadoInventarioPedido estadoInventario;
    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 30) private EstadoDespachoPedido estadoDespacho;
    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 30) private EstadoComprobantePedido estadoComprobante;
    @Column(nullable = false, precision = 12, scale = 2) private BigDecimal subtotal;
    @Column(nullable = false, precision = 12, scale = 2) private BigDecimal igv;
    @Column(nullable = false, precision = 12, scale = 2) private BigDecimal despacho;
    @Column(nullable = false, precision = 12, scale = 2) private BigDecimal total;
    @Column(name = "modalidad_entrega", nullable = false, length = 20) private String modalidadEntrega;
    @Column(length = 255) private String direccionEntrega;
    @Column(length = 80) private String distrito;
    @Column(columnDefinition = "TEXT") private String observaciones;
    @Column(name = "reserva_expira") private LocalDateTime reservaExpira;
    @Column(name = "created_at", nullable = false) private LocalDateTime createdAt;
    @PrePersist void crear() {
        if (createdAt == null) createdAt = LocalDateTime.now();
    }
}
