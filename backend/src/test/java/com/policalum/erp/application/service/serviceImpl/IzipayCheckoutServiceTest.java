package com.policalum.erp.application.service.serviceImpl;

import com.policalum.erp.domain.enums.*;
import com.policalum.erp.application.dto.request.IzipayDatosPagoRequest;
import com.policalum.erp.domain.model.*;
import com.policalum.erp.infrastructure.config.IzipayProperties;
import com.policalum.erp.infrastructure.repository.PagoPedidoWebRepository;
import com.policalum.erp.infrastructure.repository.PedidoWebRepository;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.client.RestClient;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.http.MediaType;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.*;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;
import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class IzipayCheckoutServiceTest {
    @Mock PagoPedidoWebRepository pagos;
    @Mock PedidoWebRepository pedidos;
    private IzipayProperties properties;
    private PedidoWeb pedido;
    private IzipayCheckoutService servicio;
    private final IzipayDatosPagoRequest datos = new IzipayDatosPagoRequest("Titular", "Prueba", "pago@example.invalid", "999999999", "Av Prueba 123", "Lima", "Lima", "15000", "DNI", "12345678");

    @BeforeEach
    void configurar() {
        properties = new IzipayProperties();
        properties.setEnabled(true);
        properties.setMerchantCode("comercio-prueba");
        properties.setHashKey("hash-prueba");
        properties.setPublicKeyRsa("rsa-prueba");
        properties.setCheckoutScript("https://sandbox-checkout.izipay.pe/payments/v1/js/index.js");
        properties.setSessionTokenUrl("https://sandbox-api-pw.izipay.pe/security/v1/Token/Generate");
        properties.setApiKey("api-prueba");
        pedido = PedidoWeb.builder().id(UUID.randomUUID()).numero("PC-2026-1234ABCD")
                .cliente(Cliente.builder().id(UUID.randomUUID()).build()).total(new BigDecimal("10.00"))
                .estadoPedido(EstadoPedidoWeb.PENDIENTE_PAGO).estadoPago(EstadoPagoPedido.PENDIENTE)
                .estadoInventario(EstadoInventarioPedido.RESERVADO).reservaExpira(LocalDateTime.now().plusHours(1)).build();
        servicio = new IzipayCheckoutService(properties, pagos, pedidos, RestClient.builder());
    }

    @Test
    void deshabilitadoNoCreaIntentos() {
        properties.setEnabled(false);
        assertThatThrownBy(() -> servicio.iniciar(pedido.getId(), pedido.getCliente().getId(), datos))
                .isInstanceOf(IllegalStateException.class);
        verifyNoInteractions(pagos, pedidos);
    }

    @Test
    void pedidoDeOtroClienteEsDenegado() {
        when(pedidos.findParaActualizar(pedido.getId())).thenReturn(Optional.of(pedido));
        assertThatThrownBy(() -> servicio.iniciar(pedido.getId(), UUID.randomUUID(), datos))
                .isInstanceOf(AccessDeniedException.class);
        verifyNoInteractions(pagos);
    }

    @Test
    void reservaVencidaNoPermiteCobro() {
        pedido.setReservaExpira(LocalDateTime.now().minusMinutes(1));
        when(pedidos.findParaActualizar(pedido.getId())).thenReturn(Optional.of(pedido));
        assertThatThrownBy(() -> servicio.iniciar(pedido.getId(), pedido.getCliente().getId(), datos))
                .hasMessageContaining("reserva");
        verifyNoInteractions(pagos);
    }

    @Test
    void intentoPendienteImpideCobroDuplicado() {
        when(pedidos.findParaActualizar(pedido.getId())).thenReturn(Optional.of(pedido));
        when(pagos.existsByPedidoIdAndEstado(pedido.getId(), EstadoPagoPedido.PROCESANDO)).thenReturn(true);
        assertThatThrownBy(() -> servicio.iniciar(pedido.getId(), pedido.getCliente().getId(), datos))
                .hasMessageContaining("verificación");
        verify(pagos, never()).save(any());
    }

    @Test
    void tokenUsaContratoOficialYElNumeroDeOrdenCompacto() {
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        servicio = new IzipayCheckoutService(properties, pagos, pedidos, builder);
        properties.setWebhookUrl("https://erp-pruebas.example.invalid/api/v1/public/pagos/izipay/webhook");
        when(pedidos.findParaActualizar(pedido.getId())).thenReturn(Optional.of(pedido));
        when(pagos.save(any(PagoPedidoWeb.class))).thenAnswer(invocation -> invocation.getArgument(0));
        server.expect(requestTo(properties.getSessionTokenUrl()))
                .andExpect(header("transactionId", org.hamcrest.Matchers.not(org.hamcrest.Matchers.emptyString())))
                .andExpect(jsonPath("$.requestSource").value("ECOMMERCE"))
                .andExpect(jsonPath("$.merchantCode").value("comercio-prueba"))
                .andExpect(jsonPath("$.orderNumber").value("20261234ABCD001"))
                .andExpect(jsonPath("$.publicKey").value("api-prueba"))
                .andExpect(jsonPath("$.amount").value("10.00"))
                .andRespond(withSuccess("{\"code\":\"00\",\"response\":{\"token\":\"token-prueba\"}}", MediaType.APPLICATION_JSON));
        var checkout = servicio.iniciar(pedido.getId(), pedido.getCliente().getId(), datos);
        assertThat(checkout.authorization()).isEqualTo("token-prueba");
        assertThat(checkout.config()).containsEntry("urlIPN", properties.getWebhookUrl());
        assertThat(pedido.getEstadoPago()).isEqualTo(EstadoPagoPedido.PROCESANDO);
        server.verify();
    }
}
