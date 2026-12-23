package com.policalum.erp.application.service.serviceImpl;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.policalum.erp.domain.enums.EstadoPagoPedido;
import com.policalum.erp.exception.ResourceNotFoundException;
import com.policalum.erp.infrastructure.config.IzipayProperties;
import com.policalum.erp.infrastructure.repository.PagoPedidoWebRepository;
import com.policalum.erp.infrastructure.repository.PedidoWebRepository;
import java.math.BigDecimal;
import java.util.Map;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestClient;

@Service
@RequiredArgsConstructor
public class IzipayConsultaService {
    private final IzipayProperties properties;
    private final PedidoWebRepository pedidos;
    private final PagoPedidoWebRepository pagos;
    private final IzipayCheckoutService checkout;
    private final IzipayWebhookService webhook;
    private final RestClient.Builder restClientBuilder;
    private final ObjectMapper json = new ObjectMapper();

    @Transactional
    public EstadoPagoPedido consultar(UUID pedidoId, UUID clienteId) {
        var pedido = pedidos.findParaActualizar(pedidoId)
                .orElseThrow(() -> new ResourceNotFoundException("Pedido no encontrado"));
        if (!pedido.getCliente().getId().equals(clienteId)) throw new AccessDeniedException("Pedido no autorizado");
        if (pedido.getEstadoPago() != EstadoPagoPedido.PROCESANDO && pedido.getEstadoPago() != EstadoPagoPedido.EXPIRADO) {
            return pedido.getEstadoPago();
        }
        if (!properties.isEnabled() || properties.getOrderSearchUrl() == null || properties.getOrderSearchUrl().isBlank()) {
            throw new IllegalStateException("La consulta de Izipay todavía no está configurada");
        }
        var intento = pagos.findFirstByPedidoIdOrderByCreatedAtDesc(pedidoId).orElse(null);
        if (intento == null) return pedido.getEstadoPago();
        String numeroOrden = IzipayCheckoutService.numeroOrdenProveedor(pedido, intento);
        String transaccionConsulta = IzipayCheckoutService.uuidTransaccion();
        String token = checkout.generarAutorizacion(transaccionConsulta, numeroOrden, BigDecimal.ZERO);
        try {
            String respuesta = restClientBuilder.build().post().uri(properties.getOrderSearchUrl())
                    .headers(headers -> headers.setBearerAuth(token))
                    .header("transactionId", transaccionConsulta)
                    .contentType(MediaType.APPLICATION_JSON).accept(MediaType.APPLICATION_JSON)
                    .body(Map.of("merchantCode", properties.getMerchantCode(), "numberOrden", numeroOrden, "language", "ESP"))
                    .retrieve().body(String.class);
            var resultado = json.readTree(respuesta);
            // Una respuesta sin resultado definitivo no autoriza repetir el cobro.
            if (!"00".equals(resultado.path("code").asText())) return pedido.getEstadoPago();
            String payload = resultado.path("payloadHttp").asText();
            webhook.verificarFirma(payload, resultado.path("signature").asText());
            var firmado = json.readTree(payload);
            String idOriginal = firmado.path("transactionId").asText();
            if (intento.getTransactionId().equals(idOriginal)) {
                webhook.procesar(idOriginal, respuesta);
            } else if (transaccionConsulta.equals(idOriginal) && (intento.getTransactionId().startsWith(numeroOrden + "X")
                    || pagos.countByPedidoId(pedidoId) == 1)) {
                webhook.procesarConsulta(intento.getTransactionId(), transaccionConsulta, respuesta);
            } else {
                throw new IllegalStateException("Izipay devolvió una identidad distinta. El pago requiere conciliación.");
            }
            return pedido.getEstadoPago();
        } catch (IllegalStateException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new IllegalStateException("No se pudo verificar el pago en Izipay. Se conserva el estado anterior.");
        }
    }
}
