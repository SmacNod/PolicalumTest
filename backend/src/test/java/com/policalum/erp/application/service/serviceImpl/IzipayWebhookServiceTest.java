package com.policalum.erp.application.service.serviceImpl;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.policalum.erp.domain.enums.*;
import com.policalum.erp.domain.model.*;
import com.policalum.erp.infrastructure.config.IzipayProperties;
import com.policalum.erp.infrastructure.repository.PagoPedidoWebRepository;
import com.policalum.erp.infrastructure.repository.PedidoWebRepository;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.Optional;
import java.util.UUID;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class IzipayWebhookServiceTest {
    @Mock PagoPedidoWebRepository pagos;
    @Mock PedidoWebRepository pedidos;
    @Mock EventoNegocioService eventos;
    @Mock CorreoTransaccionalService correo;
    IzipayProperties properties;
    IzipayWebhookService servicio;

    @BeforeEach
    void setUp() {
        properties = new IzipayProperties();
        properties.setHashKey("clave-prueba");
        servicio = new IzipayWebhookService(properties, pagos, pedidos, eventos, correo);
    }

    @Test
    void rechazaFirmaInvalida() {
        assertThatThrownBy(() -> servicio.verificarFirma("{}", "ZmFsc2E="))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void confirmaUnaSolaVezElPedidoYGeneraEvento() throws Exception {
        UUID id = UUID.randomUUID();
        PedidoWeb pedido = PedidoWeb.builder().id(id).numero("PC-1").total(new BigDecimal("149.00"))
                .estadoPago(EstadoPagoPedido.PROCESANDO).estadoPedido(EstadoPedidoWeb.PENDIENTE_PAGO)
                .cliente(Cliente.builder().id(UUID.randomUUID()).email("cliente@correo.test").build())
                .sede(Sede.builder().id(UUID.randomUUID()).build())
                .build();
        PagoPedidoWeb pago = PagoPedidoWeb.builder().transactionId("tx-1").pedido(pedido)
                .estado(EstadoPagoPedido.PROCESANDO).createdAt(LocalDateTime.now()).updatedAt(LocalDateTime.now()).build();
        when(pagos.findParaActualizarByTransactionId("tx-1")).thenReturn(Optional.of(pago));
        String payloadHttp = "{\"code\":\"00\",\"response\":{\"order\":[{\"amount\":\"149.00\",\"referenceNumber\":\"ref\"}]},\"transactionId\":\"tx-1\"}";
        String firma = firma(payloadHttp);
        String body = "{\"code\":\"00\",\"response\":{\"order\":[{\"amount\":\"149.00\",\"referenceNumber\":\"ref\"}]},\"transactionId\":\"tx-1\",\"payloadHttp\":"
                + new com.fasterxml.jackson.databind.ObjectMapper().writeValueAsString(payloadHttp)
                + ",\"signature\":\"" + firma + "\"}";

        servicio.procesar("tx-1", body);

        org.assertj.core.api.Assertions.assertThat(pedido.getEstadoPago()).isEqualTo(EstadoPagoPedido.APROBADO);
        org.assertj.core.api.Assertions.assertThat(pedido.getEstadoInventario()).isEqualTo(EstadoInventarioPedido.COMPROMETIDO);
        verify(eventos).registrar(org.mockito.ArgumentMatchers.eq("PAYMENT_CONFIRMED"), org.mockito.ArgumentMatchers.eq(id),
                org.mockito.ArgumentMatchers.eq("PC-1"), any(), org.mockito.ArgumentMatchers.eq("FINANZAS"), any());
        verify(pagos).save(pago);
    }

    private String firma(String payload) throws Exception {
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(properties.getHashKey().getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
        return Base64.getEncoder().encodeToString(mac.doFinal(payload.getBytes(StandardCharsets.UTF_8)));
    }
}
