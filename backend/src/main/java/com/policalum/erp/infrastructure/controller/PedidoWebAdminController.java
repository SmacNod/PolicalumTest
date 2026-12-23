package com.policalum.erp.infrastructure.controller;

import com.policalum.erp.application.dto.request.CambioEstadoPedidoWebRequest;
import com.policalum.erp.application.service.serviceImpl.PedidoWebOperacionService;
import com.policalum.erp.application.dto.response.PedidoWebAdminResponse;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import com.policalum.erp.application.service.FacturacionElectronicaService;
import com.policalum.erp.domain.enums.TipoComprobante;
import com.policalum.erp.application.dto.response.FacturacionElectronicaPanelDTO.Comprobante;
import jakarta.validation.constraints.NotNull;
import java.security.Principal;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/pedidos-web")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('ADMIN','MULTIFUNCIONAL') and @rolePermissionGuard.permite(authentication, 'ventas', 'leer')")
public class PedidoWebAdminController {
    private final PedidoWebOperacionService operaciones;
    private final FacturacionElectronicaService facturacion;

    public record FacturarPedidoRequest(@NotNull TipoComprobante tipo, UUID servicioDespachoId) {}

    @PostMapping("/{id}/facturar")
    @PreAuthorize("hasRole('ADMIN') and @rolePermissionGuard.permite(authentication, 'facturacion-electronica', 'emitir')")
    public Comprobante facturar(@PathVariable UUID id, @Valid @RequestBody FacturarPedidoRequest request, Principal principal) {
        UUID ventaId = operaciones.registrarVentaFiscal(id, request.tipo(), request.servicioDespachoId());
        return facturacion.emitir(principal.getName(), ventaId);
    }

    @GetMapping
    public List<PedidoWebAdminResponse> listar() {
        return operaciones.listar();
    }

    @PostMapping("/{id}/preparar")
    @PreAuthorize("hasAnyRole('ADMIN','MULTIFUNCIONAL') and @rolePermissionGuard.permite(authentication, 'ventas', 'editar')")
    public PedidoWebAdminResponse preparar(@PathVariable UUID id) {
        return operaciones.iniciarPreparacion(id);
    }

    @PatchMapping("/{id}/estado")
    @PreAuthorize("hasAnyRole('ADMIN','MULTIFUNCIONAL') and @rolePermissionGuard.permite(authentication, 'ventas', 'editar')")
    public PedidoWebAdminResponse estado(@PathVariable UUID id,
                                                           @Valid @RequestBody CambioEstadoPedidoWebRequest request) {
        return operaciones.cambiarEstado(id, request.estado());
    }
}
