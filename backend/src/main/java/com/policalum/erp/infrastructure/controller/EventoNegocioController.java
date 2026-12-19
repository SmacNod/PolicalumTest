package com.policalum.erp.infrastructure.controller;

import com.policalum.erp.application.dto.response.EventoNegocioResponse;
import com.policalum.erp.application.service.serviceImpl.EventoNegocioService;
import com.policalum.erp.infrastructure.repository.EventoNegocioRepository;
import jakarta.validation.constraints.NotBlank;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/integraciones/eventos")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN') and @rolePermissionGuard.permite(authentication, 'sitio_web', 'configurar')")
public class EventoNegocioController {
    private final EventoNegocioService servicio;
    private final EventoNegocioRepository eventos;

    @GetMapping("/pendientes")
    public List<EventoNegocioResponse> pendientes() {
        return servicio.pendientes().stream().map(EventoNegocioResponse::from).toList();
    }

    @PostMapping("/{id}/procesado")
    public void procesado(@PathVariable UUID id) {
        var evento = eventos.findById(id).orElseThrow(() -> new IllegalArgumentException("Evento no encontrado"));
        evento.setEstado("PROCESADO");
        evento.setProcessedAt(LocalDateTime.now());
        evento.setUltimoError(null);
        eventos.save(evento);
    }

    @PostMapping("/{id}/reintentar")
    public void reintentar(@PathVariable UUID id, @RequestBody(required = false) ErrorIntegracion error) {
        var evento = eventos.findById(id).orElseThrow(() -> new IllegalArgumentException("Evento no encontrado"));
        evento.setEstado(evento.getIntentos() >= 8 ? "FALLIDO" : "REINTENTANDO");
        evento.setIntentos(evento.getIntentos() + 1);
        evento.setUltimoError(error == null ? null : error.mensaje());
        eventos.save(evento);
    }

    public record ErrorIntegracion(@NotBlank String mensaje) {}
}
