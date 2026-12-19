package com.policalum.erp.domain.model;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;
import lombok.*;

@Entity
@Table(name = "reservas_pedido")
@Getter @Setter @Builder @NoArgsConstructor @AllArgsConstructor
public class ReservaPedido {
    @Id @GeneratedValue private UUID id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false) @JoinColumn(name = "pedido_id")
    private PedidoWeb pedido;
    @ManyToOne(fetch = FetchType.LAZY, optional = false) @JoinColumn(name = "stock_id")
    private Stock stock;
    @ManyToOne(fetch = FetchType.LAZY, optional = false) @JoinColumn(name = "detalle_id")
    private DetallePedidoWeb detalle;
    @Column(nullable = false, precision = 12, scale = 4) private BigDecimal cantidad;
    @Column(nullable = false, length = 20) private String estado;
    @Column(name = "expires_at", nullable = false) private LocalDateTime expiresAt;
    @Column(name = "created_at", nullable = false) private LocalDateTime createdAt;
}
