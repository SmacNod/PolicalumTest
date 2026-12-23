package com.policalum.erp.infrastructure.controller;

import com.policalum.erp.application.dto.response.IzipayCheckoutResponse;
import com.policalum.erp.application.dto.request.IzipayDatosPagoRequest;
import jakarta.validation.Valid;
import com.policalum.erp.application.service.serviceImpl.CuentaClienteService;
import com.policalum.erp.application.service.serviceImpl.IzipayCheckoutService;
import com.policalum.erp.application.service.serviceImpl.IzipayConsultaService;
import com.policalum.erp.application.service.serviceImpl.IzipayWebhookService;
import jakarta.servlet.http.HttpServletRequest;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/public/pagos")
@RequiredArgsConstructor
public class PagoPedidoPortalController {
    private final CuentaClienteService cuentas;
    private final IzipayCheckoutService izipay;
    private final IzipayConsultaService consulta;
    private final IzipayWebhookService webhook;

    @PostMapping("/izipay/{pedidoId}/iniciar")
    public IzipayCheckoutResponse iniciar(@RequestHeader(name = "X-Customer-Token", required = false) String token,
                                        @PathVariable UUID pedidoId, @Valid @RequestBody IzipayDatosPagoRequest datos) {
        var cuenta = cuentas.exigir(token);
        return izipay.iniciar(pedidoId, cuenta.getCliente().getId(), datos);
    }

    @PostMapping("/izipay/{pedidoId}/consultar")
    public java.util.Map<String, String> consultar(@RequestHeader(name = "X-Customer-Token", required = false) String token,
                                                    @PathVariable UUID pedidoId) {
        var cuenta = cuentas.exigir(token);
        return java.util.Map.of("estadoPago", consulta.consultar(pedidoId, cuenta.getCliente().getId()).name());
    }

    @PostMapping("/izipay/webhook")
    public void webhook(@RequestHeader("transactionId") String transactionId, HttpServletRequest request)
            throws java.io.IOException {
        webhook.procesar(transactionId, new String(request.getInputStream().readAllBytes(), java.nio.charset.StandardCharsets.UTF_8));
    }
}
