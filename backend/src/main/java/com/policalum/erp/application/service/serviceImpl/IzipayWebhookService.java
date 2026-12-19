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
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.LocalDateTime;
import java.util.Base64;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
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
    private final EventoNegocioService eventos;
    private final CorreoTransaccionalService correo;

    @Transactional
    public void procesar(String transactionId, String cuerpo) {
        JsonNode payload = leer(cuerpo);
        String firma = payload.path("signature").asText();
        String payloadHttp = payload.path("payloadHttp").asText();
        String id = payload.path("transactionId").asText(transactionId);
        if (!id.equals(transactionId)) throw new IllegalArgumentException("Transacción no coincide con cabecera");
        verificarFirma(payloadHttp, firma);
        PagoPedidoWeb pago = pagos.findParaActualizarByTransactionId(id)
                .orElseThrow(() -> new IllegalArgumentException("Transacción desconocida"));
        if (pago.getEstado() == EstadoPagoPedido.APROBADO) return;
        boolean aprobado = "00".equals(payload.path("code").asText());
        pago.setPayloadRaw(cuerpo);
        pago.setUpdatedAt(LocalDateTime.now());
        JsonNode orden = payload.at("/response/order/0");
        pago.setReferenciaProveedor(orden.path("referenceNumber").asText(null));
        var pedido = pago.getPedido();
        BigDecimal recibido = new BigDecimal(orden.path("amount").asText("0"));
        if (aprobado && recibido.compareTo(pedido.getTotal()) != 0) {
            throw new IllegalArgumentException("El monto confirmado no coincide con el pedido");
        }
        if (aprobado) {
            pago.setEstado(EstadoPagoPedido.APROBADO);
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
        } else {
            pago.setEstado(EstadoPagoPedido.RECHAZADO);
            pedido.setEstadoPago(EstadoPagoPedido.RECHAZADO);
        }
        pedidos.save(pedido);
        pagos.save(pago);
    }

    void verificarFirma(String payloadHttp, String firma) {
        if (properties.getHashKey() == null || properties.getHashKey().isBlank()) {
            throw new IllegalStateException("Izipay no está configurado");
        }
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(properties.getHashKey().getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] esperado = mac.doFinal(payloadHttp.getBytes(StandardCharsets.UTF_8));
            byte[] recibido = Base64.getDecoder().decode(firma);
            if (!MessageDigest.isEqual(esperado, recibido)) throw new IllegalArgumentException("Firma Izipay inválida");
        } catch (IllegalArgumentException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new IllegalArgumentException("No se pudo validar la firma Izipay", ex);
        }
    }

    private JsonNode leer(String cuerpo) {
        try {
            return json.readTree(cuerpo);
        } catch (Exception ex) {
            throw new IllegalArgumentException("Notificación Izipay inválida", ex);
        }
    }
}
