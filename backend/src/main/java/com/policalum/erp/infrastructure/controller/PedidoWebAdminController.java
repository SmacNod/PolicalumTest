package com.policalum.erp.infrastructure.controller;

import com.policalum.erp.application.dto.request.CambioEstadoPedidoWebRequest;
import com.policalum.erp.application.service.serviceImpl.PedidoWebOperacionService;
import com.policalum.erp.application.dto.response.PedidoWebAdminResponse;
import com.policalum.erp.infrastructure.repository.PedidoWebRepository;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/pedidos-web")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('ADMIN','MULTIFUNCIONAL') and @rolePermissionGuard.permite(authentication, 'ventas', 'leer')")
public class PedidoWebAdminController {
    private final PedidoWebRepository pedidos;
    private final PedidoWebOperacionService operaciones;

    @GetMapping
    public List<PedidoWebAdminResponse> listar() {
        return pedidos.findAll().stream().map(PedidoWebAdminResponse::from).toList();
    }

    @PostMapping("/{id}/preparar")
    @PreAuthorize("hasAnyRole('ADMIN','MULTIFUNCIONAL') and @rolePermissionGuard.permite(authentication, 'ventas', 'editar')")
    public PedidoWebAdminResponse preparar(@PathVariable UUID id) {
        return PedidoWebAdminResponse.from(operaciones.iniciarPreparacion(id));
    }

    @PatchMapping("/{id}/estado")
    @PreAuthorize("hasAnyRole('ADMIN','MULTIFUNCIONAL') and @rolePermissionGuard.permite(authentication, 'ventas', 'editar')")
    public PedidoWebAdminResponse estado(@PathVariable UUID id,
                                                           @Valid @RequestBody CambioEstadoPedidoWebRequest request) {
        return PedidoWebAdminResponse.from(operaciones.cambiarEstado(id, request.estado()));
    }
}
