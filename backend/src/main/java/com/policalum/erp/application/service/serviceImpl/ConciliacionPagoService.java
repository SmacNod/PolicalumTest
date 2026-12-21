package com.policalum.erp.application.service.serviceImpl;

import com.policalum.erp.application.dto.request.ConciliarPagoRequest;
import com.policalum.erp.domain.model.PagoPedidoWeb;
import com.policalum.erp.infrastructure.repository.PagoPedidoWebRepository;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class ConciliacionPagoService {
    private final PagoPedidoWebRepository pagos;

    @Transactional
    public PagoPedidoWeb conciliar(ConciliarPagoRequest request) {
        PagoPedidoWeb pago = pagos.findById(request.pagoId())
                .orElseThrow(() -> new IllegalArgumentException("Pago no encontrado"));
        if (pago.getEstado() != com.policalum.erp.domain.enums.EstadoPagoPedido.APROBADO) {
            throw new IllegalStateException("Sólo se concilian pagos aprobados");
        }
        BigDecimal esperado = pago.getMonto().subtract(request.comision());
        pago.setMontoLiquidado(request.montoLiquidado());
        pago.setComision(request.comision());
        pago.setReferenciaLiquidacion(request.referenciaLiquidacion());
        pago.setLiquidadoAt(LocalDateTime.now());
        pago.setEstadoConciliacion(esperado.compareTo(request.montoLiquidado()) == 0 ? "CONCILIADO" : "DIFERENCIA");
        pago.setUpdatedAt(LocalDateTime.now());
        return pagos.save(pago);
    }
}
