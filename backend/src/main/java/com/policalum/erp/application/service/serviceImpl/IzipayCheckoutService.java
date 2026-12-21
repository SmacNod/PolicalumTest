package com.policalum.erp.application.service.serviceImpl;

import com.policalum.erp.application.dto.response.IzipayCheckoutResponse;
import com.policalum.erp.domain.enums.EstadoPagoPedido;
import com.policalum.erp.domain.model.PagoPedidoWeb;
import com.policalum.erp.domain.model.PedidoWeb;
import com.policalum.erp.infrastructure.config.IzipayProperties;
import com.policalum.erp.infrastructure.repository.PagoPedidoWebRepository;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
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
    private final RestClient.Builder restClientBuilder;
    private final ObjectMapper json = new ObjectMapper();

    @Transactional
    public IzipayCheckoutResponse iniciar(PedidoWeb pedido) {
        if (!properties.isEnabled() || vacio(properties.getMerchantCode()) || vacio(properties.getHashKey())
                || vacio(properties.getPublicKeyRsa()) || vacio(properties.getCheckoutScript())) {
            throw new IllegalStateException("Izipay todavía no está configurado. No se puede iniciar un cobro.");
        }
        if (pedido.getEstadoPago() == EstadoPagoPedido.APROBADO) {
            throw new IllegalStateException("El pedido ya fue pagado");
        }
        String transactionId = uuidTransaccion();
        PagoPedidoWeb pago = pagos.save(PagoPedidoWeb.builder().pedido(pedido).proveedor("IZIPAY")
                .transactionId(transactionId).monto(pedido.getTotal()).estado(EstadoPagoPedido.PROCESANDO)
                .createdAt(LocalDateTime.now()).updatedAt(LocalDateTime.now()).build());
        pedido.setEstadoPago(EstadoPagoPedido.PROCESANDO);

        String nombre = pedido.getCliente().getNombre();
        Map<String, Object> order = new LinkedHashMap<>();
        order.put("orderNumber", pedido.getNumero());
        order.put("currency", "PEN");
        order.put("amount", pedido.getTotal().setScale(2).toPlainString());
        order.put("processType", "AT");
        order.put("merchantBuyerId", "MC" + pedido.getCliente().getId().toString().replace("-", "").substring(0, 20));
        order.put("dateTimeTransaction", LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyyMMddHHmmss")));
        Map<String, Object> billing = new LinkedHashMap<>();
        billing.put("firstName", nombre);
        billing.put("lastName", nombre);
        billing.put("email", pedido.getCliente().getEmail());
        billing.put("phoneNumber", pedido.getCliente().getCelular());
        billing.put("street", pedido.getDireccionEntrega());
        billing.put("city", pedido.getDistrito());
        billing.put("state", pedido.getDistrito());
        billing.put("country", "PE");
        billing.put("documentType", pedido.getCliente().getTipoDocumento());
        billing.put("document", pedido.getCliente().getNumeroDocumento());
        Map<String, Object> config = new LinkedHashMap<>();
        config.put("transactionId", pago.getTransactionId());
        config.put("action", "pay");
        config.put("merchantCode", properties.getMerchantCode());
        config.put("order", order);
        config.put("billing", billing);
        config.put("shipping", billing);
        String authorization = generarAutorizacion(config);
        return new IzipayCheckoutResponse(pedido.getId(), pago.getTransactionId(),
                properties.getCheckoutScript(), authorization, properties.getPublicKeyRsa(), config);
    }

    private static boolean vacio(String value) {
        return value == null || value.isBlank();
    }

    private String generarAutorizacion(Map<String, Object> config) {
        if (vacio(properties.getSessionTokenUrl()) || vacio(properties.getApiKey())) {
            throw new IllegalStateException("Falta configurar IZIPAY_SESSION_TOKEN_URL o IZIPAY_API_KEY");
        }
        String respuesta = restClientBuilder.build().post().uri(properties.getSessionTokenUrl())
                .header("Authorization", properties.getApiKey())
                .body(config).retrieve().body(String.class);
        try {
            JsonNode raiz = json.readTree(respuesta);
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

    private static String uuidTransaccion() {
        return (String.valueOf(System.currentTimeMillis()) + UUID.randomUUID()).replace("-", "")
                .substring(0, 40);
    }
}
