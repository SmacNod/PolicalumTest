package com.policalum.erp.application.service.serviceImpl;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.policalum.erp.domain.enums.EstadoInventarioPedido;
import com.policalum.erp.domain.enums.EstadoPagoPedido;
import com.policalum.erp.domain.enums.EstadoPedidoWeb;
import com.policalum.erp.domain.model.PagoPedidoWeb;
import com.policalum.erp.infrastructure.config.IzipayProperties;
import com.policalum.erp.infrastructure.repository.PagoPedidoWebRepository;
import com.policalum.erp.infrastructure.repository.PedidoWebRepository;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import com.policalum.erp.infrastructure.payment.izipay.IzipaySignatureVerifier;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class IzipayWebhookService {
    private final IzipayProperties properties;
    private final PagoPedidoWebRepository pagos;
    private final PedidoWebRepository pedidos;
    private final ObjectMapper json = new ObjectMapper();
    private final IzipaySignatureVerifier firmas = new IzipaySignatureVerifier();
    private final EventoNegocioService eventos;
    private final CorreoTransaccionalService correo;

    @Transactional
    public void procesar(String transactionId, String cuerpo) {
        procesarResultado(transactionId, transactionId, cuerpo);
    }

    @Transactional
    public void procesarConsulta(String transactionId, String transactionIdConsulta, String cuerpo) {
        procesarResultado(transactionId, transactionIdConsulta, cuerpo);
    }

    private void procesarResultado(String id, String transactionId, String cuerpo) {
        JsonNode payload = leer(cuerpo);
        String firma = payload.path("signature").asText();
        String payloadHttp = payload.path("payloadHttp").asText();
        String idRespuesta = payload.path("transactionId").asText(transactionId);
        if (!idRespuesta.equals(transactionId)) throw new IllegalArgumentException("Transacción no coincide con cabecera");
        verificarFirma(payloadHttp, firma);
        JsonNode firmada = leer(payloadHttp);
        if (!transactionId.equals(firmada.path("transactionId").asText())) {
            throw new IllegalArgumentException("La transacción firmada no coincide con la cabecera");
        }
        var pedidoId = pagos.findPedidoIdByTransactionId(id)
                .orElseThrow(() -> new IllegalArgumentException("Transacción desconocida"));
        var pedido = pedidos.findParaActualizar(pedidoId)
                .orElseThrow(() -> new IllegalArgumentException("Pedido desconocido"));
        PagoPedidoWeb pago = pagos.findParaActualizarByTransactionId(id)
                .orElseThrow(() -> new IllegalArgumentException("Transacción desconocida"));
        if (java.util.Set.of(EstadoPagoPedido.APROBADO, EstadoPagoPedido.REEMBOLSADO, EstadoPagoPedido.PARCIALMENTE_REEMBOLSADO).contains(pago.getEstado())) return;
        pago.setPayloadRaw(cuerpo);
        pago.setUpdatedAt(LocalDateTime.now());
        JsonNode orden = firmada.at("/response/order/0");
        String codigo = firmada.path("code").asText();
        String estado = orden.path("stateMessage").asText();
        boolean aprobado = "00".equals(codigo) && "Autorizado".equalsIgnoreCase(estado);
        boolean rechazado = java.util.Set.of("05", "14", "51", "54", "57", "61", "65", "A03", "P65").contains(codigo)
                || "Denegado".equalsIgnoreCase(estado) || "Rechazado".equalsIgnoreCase(estado);
        pago.setReferenciaProveedor(orden.path("referenceNumber").asText(null));
        if (aprobado || (rechazado && !orden.isMissingNode())) {
            BigDecimal recibido = new BigDecimal(orden.path("amount").asText("0"));
            if (recibido.compareTo(pago.getMonto()) != 0 || recibido.compareTo(pedido.getTotal()) != 0
                    || !"PEN".equals(orden.path("currency").asText())
                    || !IzipayCheckoutService.numeroOrdenProveedor(pedido, pago).equals(orden.path("orderNumber").asText())
                    || !properties.getMerchantCode().equals(firmada.at("/response/merchant/merchantCode").asText())) {
                throw new IllegalArgumentException("La identidad, moneda o importe del pago no coincide con el pedido");
            }
        }
        if (aprobado) {
            pago.setEstado(EstadoPagoPedido.APROBADO);
            if (pago.getConfirmadoAt() == null) pago.setConfirmadoAt(LocalDateTime.now());
            if (pedido.getEstadoPago() == EstadoPagoPedido.APROBADO
                    || pedido.getEstadoPago() == EstadoPagoPedido.REEMBOLSADO
                    || pedido.getEstadoPago() == EstadoPagoPedido.PARCIALMENTE_REEMBOLSADO
                    || pedido.getEstadoPedido() != EstadoPedidoWeb.PENDIENTE_PAGO
                    || pedido.getReservaExpira() == null || !pedido.getReservaExpira().isAfter(LocalDateTime.now())) {
                pago.setEstadoConciliacion("DIFERENCIA");
                eventos.registrar("PAYMENT_REQUIRES_REVIEW", pago.getId(), pedido.getNumero(), pedido.getSede().getId(),
                        "FINANZAS", java.util.Map.of("monto", pago.getMonto(), "transactionId", id));
                pagos.save(pago);
                return;
            }
            pedido.setEstadoPago(EstadoPagoPedido.APROBADO);
            pedido.setEstadoPedido(EstadoPedidoWeb.CONFIRMADO);
            pedido.setEstadoInventario(EstadoInventarioPedido.COMPROMETIDO);
            eventos.registrar("PAYMENT_CONFIRMED", pedido.getId(), pedido.getNumero(), pedido.getSede().getId(),
                    "FINANZAS", java.util.Map.of("monto", pedido.getTotal(), "transactionId", id));
            if (org.springframework.transaction.support.TransactionSynchronizationManager.isSynchronizationActive()) {
                org.springframework.transaction.support.TransactionSynchronizationManager.registerSynchronization(
                    new org.springframework.transaction.support.TransactionSynchronization() {
                        @Override public void afterCommit() {
                            correo.enviar(pedido.getCliente().getEmail(),
                                    "Pago confirmado · " + pedido.getNumero(),
                                    "Tu pago fue confirmado por Izipay. El pedido continuará en preparación.");
                        }
                    });
            } else {
                correo.enviar(pedido.getCliente().getEmail(), "Pago confirmado · " + pedido.getNumero(),
                        "Tu pago fue confirmado por Izipay. El pedido continuará en preparación.");
            }
        } else if (rechazado) {
            pago.setEstado(EstadoPagoPedido.RECHAZADO);
            if (pedido.getEstadoPedido() == EstadoPedidoWeb.PENDIENTE_PAGO
                    && pedido.getEstadoPago() == EstadoPagoPedido.PROCESANDO
                    && pagos.findFirstByPedidoIdOrderByCreatedAtDesc(pedidoId)
                            .map(PagoPedidoWeb::getTransactionId).filter(id::equals).isPresent()) {
                pedido.setEstadoPago(EstadoPagoPedido.RECHAZADO);
            }
        }
        pedidos.save(pedido);
        pagos.save(pago);
    }

    void verificarFirma(String payloadHttp, String firma) {
        if (!properties.isEnabled() || properties.getHashKey() == null || properties.getHashKey().isBlank()
                || properties.getMerchantCode() == null || properties.getMerchantCode().isBlank()) {
            throw new IllegalStateException("Izipay no está configurado");
        }
        if (!firmas.isValid(payloadHttp, properties.getHashKey(), firma)) throw new IllegalArgumentException("Firma Izipay inválida");
    }

    private JsonNode leer(String cuerpo) {
        try {
            return json.readTree(cuerpo);
        } catch (Exception ex) {
            throw new IllegalArgumentException("Notificación Izipay inválida", ex);
        }
    }
}
