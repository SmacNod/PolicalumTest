package com.policalum.erp.application.service.serviceImpl;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.policalum.erp.domain.enums.EstadoPagoPedido;
import com.policalum.erp.domain.model.Cliente;
import com.policalum.erp.domain.model.PagoPedidoWeb;
import com.policalum.erp.domain.model.PedidoWeb;
import com.policalum.erp.infrastructure.config.IzipayProperties;
import com.policalum.erp.infrastructure.repository.PagoPedidoWebRepository;
import com.policalum.erp.infrastructure.repository.PedidoWebRepository;
import java.math.BigDecimal;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.*;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

@ExtendWith(MockitoExtension.class)
class IzipayConsultaServiceTest {
    @Mock PedidoWebRepository pedidos;
    @Mock PagoPedidoWebRepository pagos;
    @Mock IzipayCheckoutService checkout;
    @Mock IzipayWebhookService webhook;

    @Test
    void consultaLaOrdenOriginalYReutilizaElProcesadorFirmado() throws Exception {
        IzipayProperties properties = new IzipayProperties();
        properties.setEnabled(true);
        properties.setMerchantCode("comercio-prueba");
        properties.setOrderSearchUrl("https://sandbox-api-pw.izipay.pe/orderinfo/v1/Transaction/Search");
        UUID id = UUID.randomUUID();
        UUID clienteId = UUID.randomUUID();
        PedidoWeb pedido = PedidoWeb.builder().id(id).numero("PC-2026-1234ABCD")
                .cliente(Cliente.builder().id(clienteId).build()).estadoPago(EstadoPagoPedido.PROCESANDO).build();
        String tx = "20261234ABCD001Xprueba";
        when(pedidos.findParaActualizar(id)).thenReturn(Optional.of(pedido));
        when(pagos.findFirstByPedidoIdOrderByCreatedAtDesc(id)).thenReturn(Optional.of(
                PagoPedidoWeb.builder().transactionId(tx).pedido(pedido).build()));
        when(checkout.generarAutorizacion(anyString(), eq("20261234ABCD001"), eq(BigDecimal.ZERO))).thenReturn("token-prueba");
        String payload = "{\"code\":\"00\",\"transactionId\":\"" + tx + "\"}";
        String respuesta = new ObjectMapper().writeValueAsString(Map.of("code", "00", "transactionId", tx,
                "payloadHttp", payload, "signature", "firma-prueba"));
        RestClient.Builder builder = RestClient.builder();
        var server = MockRestServiceServer.bindTo(builder).build();
        server.expect(requestTo(properties.getOrderSearchUrl()))
                .andExpect(header("Authorization", "Bearer token-prueba"))
                .andExpect(jsonPath("$.numberOrden").value("20261234ABCD001"))
                .andExpect(jsonPath("$.merchantCode").value("comercio-prueba"))
                .andRespond(withSuccess(respuesta, MediaType.APPLICATION_JSON));
        doAnswer(invocation -> { pedido.setEstadoPago(EstadoPagoPedido.APROBADO); return null; })
                .when(webhook).procesar(tx, respuesta);
        var service = new IzipayConsultaService(properties, pedidos, pagos, checkout, webhook, builder);
        assertThat(service.consultar(id, clienteId)).isEqualTo(EstadoPagoPedido.APROBADO);
        verify(webhook).verificarFirma(payload, "firma-prueba");
        server.verify();
    }
}
