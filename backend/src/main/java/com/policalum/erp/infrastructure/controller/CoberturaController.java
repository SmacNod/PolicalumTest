package com.policalum.erp.infrastructure.controller;

import com.policalum.erp.application.dto.request.ReglaCoberturaRequest;
import com.policalum.erp.application.dto.response.CoberturaResponse;
import com.policalum.erp.application.dto.response.ReglaCoberturaResponse;
import com.policalum.erp.application.service.serviceImpl.CalculadoraCoberturaService;
import com.policalum.erp.application.service.serviceImpl.ReglaCoberturaService;
import com.policalum.erp.domain.model.ProductoCobertura;
import jakarta.validation.Valid;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequiredArgsConstructor
public class CoberturaController {
    private final CalculadoraCoberturaService calculadora;
    private final ReglaCoberturaService reglas;

    @GetMapping("/api/v1/public/calculadora-cobertura")
    public CoberturaResponse calcular(@RequestParam UUID productoId, @RequestParam int largoMm,
                                      @RequestParam int anchoMm, @RequestParam(defaultValue = "1") int areas) {
        return calculadora.calcular(productoId, largoMm, anchoMm, areas);
    }

    @PutMapping("/api/v1/productos/cobertura")
    @PreAuthorize("hasRole('ADMIN') and @rolePermissionGuard.permite(authentication, 'productos', 'editar')")
    public ReglaCoberturaResponse guardar(@Valid @RequestBody ReglaCoberturaRequest request) {
        return ReglaCoberturaResponse.from(reglas.guardar(request));
    }

    @GetMapping("/api/v1/productos/{id}/cobertura")
    @PreAuthorize("hasRole('ADMIN') and @rolePermissionGuard.permite(authentication, 'productos', 'leer')")
    public ReglaCoberturaResponse leer(@PathVariable UUID id) {
        return ReglaCoberturaResponse.from(reglas.obtener(id));
    }
}
