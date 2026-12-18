package com.policalum.erp.infrastructure.controller;

import com.policalum.erp.application.dto.response.FacturacionElectronicaPanelDTO;
import com.policalum.erp.application.dto.response.FacturacionElectronicaPanelDTO.Comprobante;
import com.policalum.erp.application.service.FacturacionElectronicaService;
import com.policalum.erp.application.service.SunatFacturacionClient.Escenario;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@Tag(name = "Facturación electrónica")
@RestController
@RequestMapping("/api/v1/facturacion-electronica")
@RequiredArgsConstructor
public class FacturacionElectronicaController {
    private static final String LEER = "hasRole('ADMIN') or (hasRole('MULTIFUNCIONAL') and "
            + "@rolePermissionGuard.permite(authentication, 'facturacion-electronica', 'leer'))";
    private final FacturacionElectronicaService service;

    @GetMapping("/panel")
    @PreAuthorize(LEER)
    public FacturacionElectronicaPanelDTO panel(Authentication auth, @RequestParam(required = false) UUID sedeId) {
        return service.panel(auth.getName(), sedeId);
    }

    @PostMapping("/emitir")
    @PreAuthorize("hasRole('ADMIN') or (hasRole('MULTIFUNCIONAL') and "
            + "@rolePermissionGuard.permite(authentication, 'facturacion-electronica', 'leer') and "
            + "@rolePermissionGuard.permite(authentication, 'facturacion-electronica', 'emitir'))")
    public Comprobante emitir(Authentication auth, @Valid @RequestBody Emision solicitud) {
        return service.emitir(auth.getName(), solicitud.ventaId(), solicitud.escenario());
    }

    @PostMapping("/{id}/consultar")
    @PreAuthorize(LEER)
    public Comprobante consultar(Authentication auth, @PathVariable UUID id) {
        return service.consultar(auth.getName(), id);
    }

    @GetMapping("/{id}/evidencias/{formato}")
    @PreAuthorize(LEER)
    public ResponseEntity<byte[]> evidencia(Authentication auth, @PathVariable UUID id, @PathVariable String formato) {
        var archivo = service.evidencia(auth.getName(), id, formato);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(archivo.tipo()))
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment().filename(archivo.nombre()).build().toString())
                .header(HttpHeaders.CACHE_CONTROL, "no-store")
                .body(archivo.contenido());
    }

    public record Emision(@NotNull UUID ventaId, @NotNull Escenario escenario) {}
}
