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

    @GetMapping
    public java.util.List<PagoPedidoWebResponse> listar() {
        return pagos.findAll().stream().map(PagoPedidoWebResponse::from).toList();
    }

    @PostMapping("/conciliar")
    public PagoPedidoWebResponse conciliar(@Valid @RequestBody ConciliarPagoRequest request) {
        return PagoPedidoWebResponse.from(conciliacion.conciliar(request));
    }
}
