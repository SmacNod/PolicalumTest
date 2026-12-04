package com.policalum.erp.infrastructure.controller;

import com.policalum.erp.application.service.PiezasService;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController @RequestMapping("/api/v1/piezas") @RequiredArgsConstructor
public class PiezasController {
    private final PiezasService piezas;
    @GetMapping @PreAuthorize("@rolePermissionGuard.permite(authentication,'inventario','leer')")
    public Object listar(@RequestParam UUID producto,@RequestParam UUID almacen,Authentication a) {
        return piezas.disponibles(producto,almacen,a);
    }
    @PostMapping("/previa") @PreAuthorize("hasRole('ADMIN')")
    public Object previa(@RequestBody PiezasService.Solicitud solicitud,Authentication a) {
        return piezas.preparar(solicitud,a);
    }
    @PostMapping("/{id}/confirmar") @PreAuthorize("hasRole('ADMIN')")
    public void confirmar(@PathVariable UUID id,Authentication a) { piezas.confirmar(id,a); }
}
