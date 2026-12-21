package com.policalum.erp.infrastructure.controller;

import com.policalum.erp.application.dto.response.IzipayCheckoutResponse;
import com.policalum.erp.application.service.serviceImpl.CuentaClienteService;
import com.policalum.erp.application.service.serviceImpl.IzipayCheckoutService;
import com.policalum.erp.application.service.serviceImpl.IzipayWebhookService;
import com.policalum.erp.exception.ResourceNotFoundException;
import com.policalum.erp.infrastructure.repository.PedidoWebRepository;
import jakarta.servlet.http.HttpServletRequest;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/public/pagos")
@RequiredArgsConstructor
public class PagoPedidoPortalController {
    private final CuentaClienteService cuentas;
    private final PedidoWebRepository pedidos;
    private final IzipayCheckoutService izipay;
    private final IzipayWebhookService webhook;

    @PostMapping("/izipay/{pedidoId}/iniciar")
    public IzipayCheckoutResponse iniciar(@RequestHeader(name = "X-Customer-Token", required = false) String token, @PathVariable UUID pedidoId) {
        var cuenta = cuentas.exigir(token);
        var pedido = pedidos.findById(pedidoId).orElseThrow(() -> new ResourceNotFoundException("Pedido no encontrado"));
        if (!pedido.getCliente().getId().equals(cuenta.getCliente().getId())) throw new AccessDeniedException("Pedido no autorizado");
        return izipay.iniciar(pedido);
    }

    @PostMapping("/izipay/webhook")
    public void webhook(@RequestHeader("transactionId") String transactionId, HttpServletRequest request)
            throws java.io.IOException {
        webhook.procesar(transactionId, new String(request.getInputStream().readAllBytes(), java.nio.charset.StandardCharsets.UTF_8));
    }
}
