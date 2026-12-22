package com.policalum.erp.infrastructure.controller;

import com.policalum.erp.application.service.serviceImpl.CalendarioTemporadas.Evento;
import com.policalum.erp.application.service.serviceImpl.TemporadaService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequiredArgsConstructor
public class TemporadaController {
    private final TemporadaService temporadas;

    @GetMapping("/api/v1/public/temporadas")
    public ResponseEntity<TemporadaService.Activa> activa(@RequestParam(defaultValue = "false") boolean erp) {
        var tema = temporadas.activa(erp);
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).eTag(tema.version()).body(tema);
    }

    @GetMapping("/api/v1/cms/temporadas")
    @PreAuthorize("hasRole('ADMIN') and @rolePermissionGuard.permite(authentication, 'sitio_web', 'leer')")
    public TemporadaService.Calendario calendario(@RequestParam int anio) {
        return temporadas.calendario(anio);
    }

    @PostMapping("/api/v1/cms/temporadas/borradores")
    @PreAuthorize("hasRole('ADMIN') and @rolePermissionGuard.permite(authentication, 'sitio_web', 'configurar')")
    public TemporadaService.Entrada guardar(@RequestBody List<Evento> eventos) {
        return temporadas.guardar(eventos);
    }

    @PostMapping("/api/v1/cms/temporadas/publicaciones/{version}")
    @PreAuthorize("hasRole('ADMIN') and @rolePermissionGuard.permite(authentication, 'sitio_web', 'configurar')")
    public TemporadaService.Entrada publicar(@PathVariable long version) {
        return temporadas.publicar(version);
    }

    @PutMapping("/api/v1/cms/temporadas/control")
    @PreAuthorize("hasRole('ADMIN') and @rolePermissionGuard.permite(authentication, 'sitio_web', 'configurar')")
    public TemporadaService.Entrada control(@RequestBody TemporadaService.Control control) {
        return temporadas.cambiarControl(control);
    }
}
