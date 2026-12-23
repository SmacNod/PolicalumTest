package com.policalum.erp.application.service.serviceImpl;

import com.policalum.erp.infrastructure.config.IzipayProperties;
import com.policalum.erp.infrastructure.repository.*;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.client.RestClient;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.*;

class IzipayReembolsoServiceTest {
    @Test
    void impideDevolucionCuandoNoExisteAmbienteDePruebas() {
        var properties = new IzipayProperties();
        properties.setEnabled(true);
        properties.setRefundsEnabled(true);
        properties.setRefundRuc("20000000001");
        properties.setRefundUrl("https://sandbox-api-pw.izipay.pe/refund/v1/Transaction/Refund");
        properties.setRefundStatusUrl("https://sandbox-api-pw.izipay.pe/refund/v1/refunds/status");
        properties.setSessionTokenUrl("https://sandbox-api-pw.izipay.pe/security/v1/Token/Generate");
        var checkout = mock(IzipayCheckoutService.class);
        var pagos = mock(PagoPedidoWebRepository.class);
        var jdbc = mock(JdbcTemplate.class);
        var cliente = mock(RestClient.Builder.class);
        var servicio = new IzipayReembolsoService(properties, checkout, mock(IzipayWebhookService.class),
                pagos, mock(PedidoWebRepository.class), mock(ReservaPedidoRepository.class),
                mock(VentaRepository.class), jdbc, mock(TransactionTemplate.class), cliente);
        assertThatThrownBy(() -> servicio.solicitar(UUID.randomUUID(), UUID.randomUUID(), "Cancelacion"))
                .isInstanceOf(IllegalStateException.class);
        assertThatThrownBy(() -> servicio.consultar(UUID.randomUUID())).isInstanceOf(IllegalStateException.class);
        verifyNoInteractions(checkout, pagos, jdbc, cliente);
    }
}
