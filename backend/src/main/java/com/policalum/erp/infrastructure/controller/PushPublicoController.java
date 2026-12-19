package com.policalum.erp.infrastructure.controller;

import com.policalum.erp.application.service.serviceImpl.PushPublicoService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/public/notificaciones")
@RequiredArgsConstructor
public class PushPublicoController {
    private final PushPublicoService push;

    @GetMapping("/clave")
    public Map<String, String> clave() {
        return Map.of("publica", push.clavePublica());
    }

    @PostMapping
    public ResponseEntity<Void> suscribir(@Valid @RequestBody Suscripcion request) {
        push.suscribir(request.endpoint(), request.keys().p256dh(), request.keys().auth());
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping
    public ResponseEntity<Void> baja(@RequestParam @NotBlank @Size(max = 1000) String endpoint) {
        push.darDeBaja(endpoint);
        return ResponseEntity.noContent().build();
    }

    public record Suscripcion(
            @NotBlank @Size(max = 1000) String endpoint,
            @Valid Keys keys
    ) {}

    public record Keys(@NotBlank @Size(max = 300) String p256dh, @NotBlank @Size(max = 300) String auth) {}
}
