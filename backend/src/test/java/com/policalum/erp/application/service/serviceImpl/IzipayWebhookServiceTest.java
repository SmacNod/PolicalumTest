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
        properties.setEnabled(true);
        properties.setHashKey("clave-prueba");
        properties.setMerchantCode("comercio-prueba");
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
                .reservaExpira(LocalDateTime.now().plusHours(1))
                .cliente(Cliente.builder().id(UUID.randomUUID()).email("cliente@correo.test").build())
                .sede(Sede.builder().id(UUID.randomUUID()).build())
                .build();
        PagoPedidoWeb pago = PagoPedidoWeb.builder().transactionId("tx-1").pedido(pedido).monto(pedido.getTotal())
                .estado(EstadoPagoPedido.PROCESANDO).createdAt(LocalDateTime.now()).updatedAt(LocalDateTime.now()).build();
        when(pagos.findPedidoIdByTransactionId("tx-1")).thenReturn(Optional.of(id));
        when(pedidos.findParaActualizar(id)).thenReturn(Optional.of(pedido));
        when(pagos.findParaActualizarByTransactionId("tx-1")).thenReturn(Optional.of(pago));
        String payloadHttp = "{\"code\":\"00\",\"response\":{\"merchant\":{\"merchantCode\":\"comercio-prueba\"},\"order\":[{\"amount\":\"149.00\",\"currency\":\"PEN\",\"stateMessage\":\"Autorizado\",\"orderNumber\":\"PC1\",\"referenceNumber\":\"ref\"}]},\"transactionId\":\"tx-1\"}";
        String firma = firma(payloadHttp);
        String body = "{\"code\":\"00\",\"response\":{\"order\":[{\"amount\":\"149.00\",\"referenceNumber\":\"ref\"}]},\"transactionId\":\"tx-1\",\"payloadHttp\":"
                + new com.fasterxml.jackson.databind.ObjectMapper().writeValueAsString(payloadHttp)
                + ",\"signature\":\"" + firma + "\"}";

        servicio.procesar("tx-1", body);
        servicio.procesar("tx-1", body);

        org.assertj.core.api.Assertions.assertThat(pedido.getEstadoPago()).isEqualTo(EstadoPagoPedido.APROBADO);
        org.assertj.core.api.Assertions.assertThat(pedido.getEstadoInventario()).isEqualTo(EstadoInventarioPedido.COMPROMETIDO);
        verify(eventos).registrar(org.mockito.ArgumentMatchers.eq("PAYMENT_CONFIRMED"), org.mockito.ArgumentMatchers.eq(id),
                org.mockito.ArgumentMatchers.eq("PC-1"), any(), org.mockito.ArgumentMatchers.eq("FINANZAS"), any());
        verify(pagos).save(pago);
    }

    @Test
    void rechazaReutilizarFirmaDeOtraTransaccion() throws Exception {
        String payload = "{\"code\":\"00\",\"transactionId\":\"tx-original\"}";
        String cuerpo = new com.fasterxml.jackson.databind.ObjectMapper().writeValueAsString(java.util.Map.of(
                "transactionId", "tx-otro", "payloadHttp", payload, "signature", firma(payload)));
        assertThatThrownBy(() -> servicio.procesar("tx-otro", cuerpo))
                .isInstanceOf(IllegalArgumentException.class);
        org.mockito.Mockito.verifyNoInteractions(pagos);
    }

    @Test
    void codigoNoDefinitivoConservaPagoEnVerificacion() throws Exception {
        UUID id = UUID.randomUUID();
        PedidoWeb pedido = PedidoWeb.builder().id(id).numero("PC-2026-1234ABCD")
                .estadoPago(EstadoPagoPedido.PROCESANDO).estadoPedido(EstadoPedidoWeb.PENDIENTE_PAGO).build();
        PagoPedidoWeb pago = PagoPedidoWeb.builder().pedido(pedido).transactionId("tx-inc").estado(EstadoPagoPedido.PROCESANDO).build();
        when(pagos.findPedidoIdByTransactionId("tx-inc")).thenReturn(Optional.of(id));
        when(pedidos.findParaActualizar(id)).thenReturn(Optional.of(pedido));
        when(pagos.findParaActualizarByTransactionId("tx-inc")).thenReturn(Optional.of(pago));
        String payload = "{\"code\":\"P69\",\"transactionId\":\"tx-inc\"}";
        String cuerpo = new com.fasterxml.jackson.databind.ObjectMapper().writeValueAsString(java.util.Map.of(
                "transactionId", "tx-inc", "payloadHttp", payload, "signature", firma(payload)));
        servicio.procesar("tx-inc", cuerpo);
        org.assertj.core.api.Assertions.assertThat(pedido.getEstadoPago()).isEqualTo(EstadoPagoPedido.PROCESANDO);
        org.assertj.core.api.Assertions.assertThat(pago.getEstado()).isEqualTo(EstadoPagoPedido.PROCESANDO);
        org.mockito.Mockito.verifyNoInteractions(eventos, correo);
    }

    @Test
    void aprobacionTardiaRegistraDiferenciaSinReabrirReserva() throws Exception {
        UUID id = UUID.randomUUID();
        PedidoWeb pedido = PedidoWeb.builder().id(id).numero("PC-2026-1234ABCD").total(new BigDecimal("10.00"))
                .estadoPago(EstadoPagoPedido.EXPIRADO).estadoPedido(EstadoPedidoWeb.CANCELADO)
                .estadoInventario(EstadoInventarioPedido.LIBERADO).reservaExpira(LocalDateTime.now().minusHours(1))
                .sede(Sede.builder().id(UUID.randomUUID()).build()).build();
        String tx = "20261234ABCD001Xprueba";
        PagoPedidoWeb pago = PagoPedidoWeb.builder().id(UUID.randomUUID()).pedido(pedido).transactionId(tx)
                .estado(EstadoPagoPedido.PROCESANDO).monto(pedido.getTotal()).build();
        when(pagos.findPedidoIdByTransactionId(tx)).thenReturn(Optional.of(id));
        when(pedidos.findParaActualizar(id)).thenReturn(Optional.of(pedido));
        when(pagos.findParaActualizarByTransactionId(tx)).thenReturn(Optional.of(pago));
        String payload = "{\"code\":\"00\",\"transactionId\":\"" + tx + "\",\"response\":{\"merchant\":{\"merchantCode\":\"comercio-prueba\"},\"order\":[{\"amount\":\"10.00\",\"currency\":\"PEN\",\"orderNumber\":\"20261234ABCD001\",\"stateMessage\":\"Autorizado\"}]}}";
        String cuerpo = new com.fasterxml.jackson.databind.ObjectMapper().writeValueAsString(java.util.Map.of(
                "transactionId", tx, "payloadHttp", payload, "signature", firma(payload)));
        servicio.procesar(tx, cuerpo);
        org.assertj.core.api.Assertions.assertThat(pago.getEstado()).isEqualTo(EstadoPagoPedido.APROBADO);
        org.assertj.core.api.Assertions.assertThat(pago.getEstadoConciliacion()).isEqualTo("DIFERENCIA");
        org.assertj.core.api.Assertions.assertThat(pedido.getEstadoPedido()).isEqualTo(EstadoPedidoWeb.CANCELADO);
        org.assertj.core.api.Assertions.assertThat(pedido.getEstadoInventario()).isEqualTo(EstadoInventarioPedido.LIBERADO);
        verify(eventos).registrar(org.mockito.ArgumentMatchers.eq("PAYMENT_REQUIRES_REVIEW"), any(), any(), any(), any(), any());
        org.mockito.Mockito.verifyNoInteractions(correo);
    }

    private String firma(String payload) throws Exception {
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(properties.getHashKey().getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
        return Base64.getEncoder().encodeToString(mac.doFinal(payload.getBytes(StandardCharsets.UTF_8)));
    }
}
