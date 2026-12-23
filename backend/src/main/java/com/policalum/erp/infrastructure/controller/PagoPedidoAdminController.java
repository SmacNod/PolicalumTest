package com.policalum.erp.infrastructure.controller;

import com.policalum.erp.application.dto.request.ConciliarPagoRequest;
import com.policalum.erp.application.service.serviceImpl.ConciliacionPagoService;
import com.policalum.erp.infrastructure.repository.PagoPedidoWebRepository;
import com.policalum.erp.domain.model.PagoPedidoWeb;
import com.policalum.erp.application.dto.response.PagoPedidoWebResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/pagos-web")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN') and @rolePermissionGuard.permite(authentication, 'finanzas', 'editar')")
public class PagoPedidoAdminController {
    private final ConciliacionPagoService conciliacion;
    private final PagoPedidoWebRepository pagos;
    private final com.policalum.erp.application.service.serviceImpl.IzipayReembolsoService reembolsos;

    @GetMapping
    public java.util.List<PagoPedidoWebResponse> listar() {
        return pagos.findAll().stream().map(PagoPedidoWebResponse::from).toList();
    }

    @GetMapping("/{pagoId}/reembolsos")
    public java.util.List<com.policalum.erp.application.service.serviceImpl.IzipayReembolsoService.Reembolso> listarReembolsos(@PathVariable java.util.UUID pagoId) {
        return reembolsos.listar(pagoId);
    }

    @PostMapping("/{pagoId}/reembolsos")
    public Object solicitarReembolso(@PathVariable java.util.UUID pagoId, @Valid @RequestBody SolicitudReembolso solicitud) {
        return reembolsos.solicitar(pagoId, solicitud.operacionId(), solicitud.motivo());
    }

    @GetMapping("/reembolsos/{id}")
    public Object detalleReembolso(@PathVariable java.util.UUID id) {
        return reembolsos.buscar(id);
    }

    @PostMapping("/reembolsos/{id}/consultar")
    public Object consultarReembolso(@PathVariable java.util.UUID id) {
        return reembolsos.consultar(id);
    }

    public record SolicitudReembolso(@jakarta.validation.constraints.NotNull java.util.UUID operacionId,
            @jakarta.validation.constraints.NotBlank @jakarta.validation.constraints.Size(max = 500) String motivo) {}

    @PostMapping("/conciliar")
    public PagoPedidoWebResponse conciliar(@Valid @RequestBody ConciliarPagoRequest request) {
        return PagoPedidoWebResponse.from(conciliacion.conciliar(request));
    }
}
