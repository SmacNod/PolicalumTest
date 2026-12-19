package com.policalum.erp.domain.model;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.util.UUID;
import lombok.*;

@Entity
@Table(name = "detalles_pedido_web")
@Getter @Setter @Builder @NoArgsConstructor @AllArgsConstructor
public class DetallePedidoWeb {
    @Id @GeneratedValue private UUID id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false) @JoinColumn(name = "pedido_id")
    private PedidoWeb pedido;
    @Column(name = "producto_id", nullable = false) private UUID productoId;
    @Column(name = "fraccion_id") private UUID fraccionId;
    @Column(name = "producto_nombre", nullable = false, length = 255) private String productoNombre;
    @Column(name = "fraccion_nombre", length = 100) private String fraccionNombre;
    @Column(nullable = false, length = 20) private String unidad;
    @Column(nullable = false, precision = 12, scale = 4) private BigDecimal cantidad;
    @Column(name = "cantidad_stock", nullable = false, precision = 12, scale = 4) private BigDecimal cantidadStock;
    @Column(name = "precio_unitario", nullable = false, precision = 12, scale = 2) private BigDecimal precioUnitario;
    @Column(nullable = false, precision = 12, scale = 2) private BigDecimal subtotal;
}
