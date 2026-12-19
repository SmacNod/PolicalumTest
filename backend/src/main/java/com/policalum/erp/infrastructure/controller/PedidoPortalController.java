package com.policalum.erp.infrastructure.controller;

import com.policalum.erp.application.dto.request.PedidoWebRequest;
import com.policalum.erp.application.dto.request.PedidoDesdeCotizacionRequest;
import com.policalum.erp.application.dto.response.PedidoWebResponse;
import com.policalum.erp.application.service.serviceImpl.CuentaClienteService;
import com.policalum.erp.application.service.serviceImpl.PedidoWebService;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/public/pedidos")
@RequiredArgsConstructor
public class PedidoPortalController {
    private final PedidoWebService pedidos;
    private final CuentaClienteService cuentas;

    @PostMapping
    public ResponseEntity<PedidoWebResponse> crear(
            @RequestHeader(name = "X-Customer-Token", required = false) String token,
            @Valid @RequestBody PedidoWebRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(pedidos.crear(cuentas.exigir(token), request));
    }

    @GetMapping
    public List<PedidoWebResponse> listar(@RequestHeader(name = "X-Customer-Token", required = false) String token) {
        return pedidos.listar(cuentas.exigir(token));
    }

    @PostMapping("/desde-cotizacion/{cotizacionId}")
    public ResponseEntity<PedidoWebResponse> desdeCotizacion(
            @RequestHeader(name = "X-Customer-Token", required = false) String token, @PathVariable UUID cotizacionId,
            @Valid @RequestBody PedidoDesdeCotizacionRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(pedidos.crearDesdeCotizacion(cuentas.exigir(token), cotizacionId, request));
    }

    @GetMapping("/{id}")
    public PedidoWebResponse obtener(@RequestHeader(name = "X-Customer-Token", required = false) String token, @PathVariable UUID id) {
        return pedidos.obtener(cuentas.exigir(token), id);
    }
}
