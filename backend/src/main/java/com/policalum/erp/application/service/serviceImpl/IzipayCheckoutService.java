package com.policalum.erp.application.service.serviceImpl;

import com.policalum.erp.application.dto.response.IzipayCheckoutResponse;
import com.policalum.erp.application.dto.request.IzipayDatosPagoRequest;
import com.policalum.erp.domain.enums.EstadoPagoPedido;
import com.policalum.erp.domain.enums.EstadoPedidoWeb;
import com.policalum.erp.domain.enums.EstadoInventarioPedido;
import com.policalum.erp.domain.model.PagoPedidoWeb;
import com.policalum.erp.domain.model.PedidoWeb;
import com.policalum.erp.infrastructure.config.IzipayProperties;
import com.policalum.erp.infrastructure.repository.PagoPedidoWebRepository;
import com.policalum.erp.infrastructure.repository.PedidoWebRepository;
import com.policalum.erp.exception.ResourceNotFoundException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.http.MediaType;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class IzipayCheckoutService {
    private final IzipayProperties properties;
    private final PagoPedidoWebRepository pagos;
    private final PedidoWebRepository pedidos;
    private final RestClient.Builder restClientBuilder;
    private final ObjectMapper json = new ObjectMapper();

    @Transactional
    public IzipayCheckoutResponse iniciar(UUID pedidoId, UUID clienteId, IzipayDatosPagoRequest datos) {
        if (!properties.isEnabled() || vacio(properties.getMerchantCode()) || vacio(properties.getHashKey())
                || vacio(properties.getPublicKeyRsa()) || vacio(properties.getCheckoutScript())
                || vacio(properties.getSessionTokenUrl()) || vacio(properties.getApiKey())) {
            throw new IllegalStateException("Izipay todavía no está configurado. No se puede iniciar un cobro.");
        }
        PedidoWeb pedido = pedidos.findParaActualizar(pedidoId)
                .orElseThrow(() -> new ResourceNotFoundException("Pedido no encontrado"));
        if (!pedido.getCliente().getId().equals(clienteId)) throw new AccessDeniedException("Pedido no autorizado");
        if (pedido.getEstadoPago() == EstadoPagoPedido.APROBADO) {
            throw new IllegalStateException("El pedido ya fue pagado");
        }
        if (pedido.getEstadoPedido() != EstadoPedidoWeb.PENDIENTE_PAGO
                || pedido.getEstadoInventario() != EstadoInventarioPedido.RESERVADO
                || pedido.getReservaExpira() == null || !pedido.getReservaExpira().isAfter(LocalDateTime.now())) {
            throw new IllegalStateException("La reserva del pedido ya no está disponible para pago");
        }
        if (pedido.getEstadoPago() == EstadoPagoPedido.PROCESANDO
                || pagos.existsByPedidoIdAndEstado(pedidoId, EstadoPagoPedido.PROCESANDO)) {
            throw new IllegalStateException("Hay un pago en verificación. Consulta el estado antes de intentar otro cobro.");
        }
        if (pedido.getTotal() == null || pedido.getTotal().signum() <= 0) {
            throw new IllegalStateException("El importe del pedido debe ser mayor que cero");
        }
        String baseOrden = pedido.getNumero().replace("-", "");
        long intento = pagos.countByPedidoId(pedidoId) + 1;
        if (!baseOrden.matches("PC[0-9]{4}[A-F0-9]{8}") || intento > 999) {
            throw new IllegalStateException("El número de pedido no cumple el formato de Izipay");
        }
        String numeroOrden = baseOrden.substring(2) + String.format(java.util.Locale.ROOT, "%03d", intento);
        Map<String, String> billing = datos.billing();
        String transactionId = (numeroOrden + "X" + UUID.randomUUID().toString().replace("-", "")).substring(0, 40);
        PagoPedidoWeb pago = pagos.save(PagoPedidoWeb.builder().pedido(pedido).proveedor("IZIPAY")
                .transactionId(transactionId).monto(pedido.getTotal()).estado(EstadoPagoPedido.PROCESANDO)
                .createdAt(LocalDateTime.now()).updatedAt(LocalDateTime.now()).build());
        pedido.setEstadoPago(EstadoPagoPedido.PROCESANDO);

        Map<String, Object> order = new LinkedHashMap<>();
        order.put("orderNumber", numeroOrden);
        order.put("currency", "PEN");
        order.put("amount", pedido.getTotal().setScale(2).toPlainString());
        order.put("processType", "AT");
        order.put("installments", "00");
        order.put("payMethod", "CARD");
        order.put("merchantBuyerId", "MC" + pedido.getCliente().getId().toString().replace("-", "").substring(0, 20));
        order.put("dateTimeTransaction", Long.toString(System.currentTimeMillis() * 1000));
        Map<String, Object> config = new LinkedHashMap<>();
        config.put("transactionId", pago.getTransactionId());
        config.put("action", "pay");
        config.put("merchantCode", properties.getMerchantCode());
        config.put("order", order);
        config.put("billing", billing);
        if (!vacio(properties.getWebhookUrl())) config.put("urlIPN", properties.getWebhookUrl());
        String authorization = generarAutorizacion(pago.getTransactionId(), numeroOrden, pedido.getTotal());
        return new IzipayCheckoutResponse(pedido.getId(), pago.getTransactionId(),
                properties.getCheckoutScript(), authorization, properties.getPublicKeyRsa(), config);
    }

    private static boolean vacio(String value) {
        return value == null || value.isBlank();
    }

    static String numeroOrdenProveedor(PedidoWeb pedido, PagoPedidoWeb pago) {
        String baseOrden = pedido.getNumero().replace("-", "");
        String transactionId = pago.getTransactionId();
        if (baseOrden.matches("PC[0-9]{4}[A-F0-9]{8}") && transactionId.length() >= 16
                && transactionId.substring(0, 16).matches(baseOrden.substring(2) + "[0-9]{3}X")) {
            return transactionId.substring(0, 15);
        }
        return baseOrden;
    }

    String generarAutorizacion(String transactionId, String orderNumber, BigDecimal amount) {
        return generarAutorizacion(transactionId, orderNumber, amount, "ECOMMERCE");
    }

    String generarAutorizacion(String transactionId, String orderNumber, BigDecimal amount, String origen) {
        Map<String, String> solicitud = Map.of("requestSource", origen, "merchantCode", properties.getMerchantCode(),
                "orderNumber", orderNumber, "publicKey", properties.getApiKey(), "amount", amount.setScale(2).toPlainString());
        String respuesta = restClientBuilder.build().post().uri(properties.getSessionTokenUrl())
                .header("transactionId", transactionId)
                .contentType(MediaType.APPLICATION_JSON).accept(MediaType.APPLICATION_JSON)
                .body(solicitud).retrieve().body(String.class);
        try {
            JsonNode raiz = json.readTree(respuesta);
            if (!"00".equals(raiz.path("code").asText())) throw new IllegalStateException("Izipay rechazó la generación del token");
            String token = primerNoVacio(raiz.path("token").asText(), raiz.path("authorization").asText(),
                    raiz.path("response").path("token").asText());
            if (vacio(token)) throw new IllegalStateException("Izipay no devolvió token de sesión");
            return token;
        } catch (Exception ex) {
            throw new IllegalStateException("No se pudo obtener la sesión de Izipay", ex);
        }
    }

    private static String primerNoVacio(String... valores) {
        for (String valor : valores) if (!vacio(valor)) return valor;
        return "";
    }

    static String uuidTransaccion() {
        return (String.valueOf(System.currentTimeMillis()) + UUID.randomUUID()).replace("-", "")
                .substring(0, 40);
    }
}
