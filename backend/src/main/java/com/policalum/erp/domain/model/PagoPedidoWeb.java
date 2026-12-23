package com.policalum.erp.domain.model;

import com.policalum.erp.domain.enums.EstadoPagoPedido;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;
import lombok.*;

@Entity
@Table(name = "pagos_pedido_web")
@Getter @Setter @Builder @NoArgsConstructor @AllArgsConstructor
public class PagoPedidoWeb {
    @Id @GeneratedValue private UUID id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false) @JoinColumn(name = "pedido_id")
    private PedidoWeb pedido;
    @Column(nullable = false, length = 20) private String proveedor;
    @Column(name = "transaction_id", nullable = false, unique = true, length = 40) private String transactionId;
    @Column(name = "referencia_proveedor", length = 100) private String referenciaProveedor;
    @Column(nullable = false, precision = 12, scale = 2) private BigDecimal monto;
    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 30) private EstadoPagoPedido estado;
    @Column(name = "payload_raw", columnDefinition = "TEXT") private String payloadRaw;
    @Column(name = "created_at", nullable = false) private LocalDateTime createdAt;
    @Column(name = "updated_at", nullable = false) private LocalDateTime updatedAt;
    @Column(name = "confirmado_at") private LocalDateTime confirmadoAt;
    @Column(name = "monto_liquidado", precision = 12, scale = 2) private BigDecimal montoLiquidado;
    @Column(precision = 12, scale = 2) private BigDecimal comision;
    @Builder.Default @Column(name = "estado_conciliacion", nullable = false, length = 20) private String estadoConciliacion = "PENDIENTE";
    @Column(name = "liquidado_at") private LocalDateTime liquidadoAt;
    @Column(name = "referencia_liquidacion", length = 100) private String referenciaLiquidacion;
}
