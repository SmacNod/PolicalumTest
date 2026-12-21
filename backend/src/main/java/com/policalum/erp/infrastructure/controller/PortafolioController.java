package com.policalum.erp.infrastructure.controller;

import com.policalum.erp.application.dto.request.ProyectoPortafolioRequestDTO;
import com.policalum.erp.application.dto.response.ProyectoPortafolioResponseDTO;
import com.policalum.erp.application.service.serviceImpl.CmsMedioService;
import com.policalum.erp.application.service.serviceImpl.PortafolioService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.http.MediaType;
import java.util.Map;

@Tag(name = "Portafolio web")
@RestController
@RequestMapping("/api/v1/portafolio")
@RequiredArgsConstructor
public class PortafolioController {

    private final PortafolioService service;
    private final CmsMedioService medios;

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN','MULTIFUNCIONAL') and @rolePermissionGuard.permite(authentication, 'sitio_web', 'leer')")
    public ResponseEntity<List<ProyectoPortafolioResponseDTO>> listar() {
        return ResponseEntity.ok(service.listar());
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN') and @rolePermissionGuard.permite(authentication, 'sitio_web', 'gestionar_portafolio')")
    public ResponseEntity<ProyectoPortafolioResponseDTO> crear(@Valid @RequestBody ProyectoPortafolioRequestDTO request) {
        return ResponseEntity.status(201).body(service.crear(request));
    }

    @PostMapping(value = "/medios", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('ADMIN') and @rolePermissionGuard.permite(authentication, 'sitio_web', 'gestionar_portafolio')")
    public Map<String, String> subirMedio(@RequestParam("archivo") MultipartFile archivo) {
        return Map.of("ruta", medios.guardar(archivo));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN') and @rolePermissionGuard.permite(authentication, 'sitio_web', 'gestionar_portafolio')")
    public ResponseEntity<ProyectoPortafolioResponseDTO> actualizar(@PathVariable UUID id, @Valid @RequestBody ProyectoPortafolioRequestDTO request) {
        return ResponseEntity.ok(service.actualizar(id, request));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN') and @rolePermissionGuard.permite(authentication, 'sitio_web', 'gestionar_portafolio')")
    public ResponseEntity<Void> eliminar(@PathVariable UUID id) {
        service.eliminar(id);
        return ResponseEntity.noContent().build();
    }
}
