package com.policalum.erp.infrastructure.controller;

import com.policalum.erp.application.dto.response.FacturacionElectronicaPanelDTO;
import com.policalum.erp.application.dto.response.FacturacionElectronicaPanelDTO.Comprobante;
import com.policalum.erp.application.service.FacturacionElectronicaService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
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
            + "(@rolePermissionGuard.permite(authentication, 'facturacion-electronica', 'leer') or "
            + "@rolePermissionGuard.permite(authentication, 'ventas', 'leer')))";
    private static final String EMITIR = "hasRole('ADMIN') or (hasRole('MULTIFUNCIONAL') and ("
            + "(@rolePermissionGuard.permite(authentication, 'facturacion-electronica', 'leer') and "
            + "@rolePermissionGuard.permite(authentication, 'facturacion-electronica', 'emitir')) or "
            + "(@rolePermissionGuard.permite(authentication, 'ventas', 'leer') and "
            + "@rolePermissionGuard.permite(authentication, 'ventas', 'crear'))))";
    private final FacturacionElectronicaService service;

    @GetMapping("/panel")
    @PreAuthorize(LEER)
    public FacturacionElectronicaPanelDTO panel(Authentication auth, @RequestParam(required = false) UUID sedeId) {
        return service.panel(auth.getName(), sedeId);
    }

    @GetMapping("/estado-pos")
    @PreAuthorize(LEER)
    public FacturacionElectronicaService.EstadoPos estadoPos(Authentication auth, @RequestParam UUID sedeId) {
        return service.estadoPos(auth.getName(), sedeId);
    }

    @PostMapping("/emitir")
    @PreAuthorize(EMITIR)
    public Comprobante emitir(Authentication auth, @Valid @RequestBody Emision solicitud) {
        return service.emitir(auth.getName(), solicitud.ventaId());
    }

    @PostMapping("/anticipos/emitir")
    @PreAuthorize(EMITIR)
    public Comprobante emitirAnticipo(Authentication auth, @Valid @RequestBody EmisionAnticipo solicitud) {
        return service.emitirAnticipo(auth.getName(), solicitud.pagoId());
    }

    @PostMapping("/regularizar")
    @PreAuthorize("hasRole('ADMIN')")
    public Comprobante regularizarVenta(Authentication auth, @Valid @RequestBody RegularizacionVenta solicitud) {
        return service.regularizarVenta(auth.getName(), solicitud.ventaId(), solicitud.motivo());
    }

    @PostMapping("/anticipos/regularizar")
    @PreAuthorize("hasRole('ADMIN')")
    public Comprobante regularizarAnticipo(Authentication auth, @Valid @RequestBody RegularizacionAnticipo solicitud) {
        return service.regularizarAnticipo(auth.getName(), solicitud.pagoId(), solicitud.motivo());
    }

    @PostMapping("/anticipos/notas-credito/emitir")
    @PreAuthorize("hasRole('ADMIN')")
    public Comprobante emitirNotaAnticipo(Authentication auth, @Valid @RequestBody EmisionAnticipo solicitud) {
        return service.emitirNotaAnticipo(auth.getName(), solicitud.pagoId());
    }

    @PostMapping("/notas-credito/emitir")
    @PreAuthorize("hasRole('ADMIN')")
    public Comprobante emitirNota(Authentication auth, @Valid @RequestBody EmisionNota solicitud) {
        return service.emitirNota(auth.getName(), solicitud.ventaId(), solicitud.devolucionId());
    }

    @PostMapping("/notas-debito/emitir")
    @PreAuthorize("hasRole('ADMIN')")
    public Comprobante emitirNotaDebito(Authentication auth, @Valid @RequestBody EmisionDebito solicitud) {
        return service.emitirNotaDebito(auth.getName(), solicitud.ventaOriginalId(), solicitud.ventaCargoId(), solicitud.motivo());
    }

    @GetMapping("/resumen-diario")
    @PreAuthorize(LEER)
    public java.util.List<FacturacionElectronicaService.ResumenDiarioLinea> resumenDiario(Authentication auth,
            @RequestParam UUID sedeId, @RequestParam java.time.LocalDate fecha) {
        return service.resumenDiario(auth.getName(), sedeId, fecha);
    }

    public record EmisionDebito(@NotNull UUID ventaOriginalId, @NotNull UUID ventaCargoId,
                                @NotBlank @Size(max = 500) String motivo) {}

    @PostMapping("/bajas-boleta/emitir")
    @PreAuthorize("hasRole('ADMIN')")
    public Comprobante emitirBajaBoleta(Authentication auth, @Valid @RequestBody BajaBoleta solicitud) {
        return service.emitirBajaBoleta(auth.getName(), solicitud.ventaId(), solicitud.motivo(), solicitud.noOtorgada());
    }

    @PostMapping("/bajas-factura/emitir")
    @PreAuthorize("hasRole('ADMIN')")
    public Comprobante emitirBajaFactura(Authentication auth, @Valid @RequestBody BajaBoleta solicitud) {
        return service.emitirBajaFactura(auth.getName(), solicitud.ventaId(), solicitud.motivo(), solicitud.noOtorgada());
    }

    @PostMapping("/correcciones-anticipos/emitir")
    @PreAuthorize("hasRole('ADMIN')")
    public FacturacionElectronicaService.CorreccionFiscal emitirCorreccionAnticipos(Authentication auth,
            @Valid @RequestBody EmisionNota solicitud) {
        return service.emitirCorreccionAnticipos(auth.getName(), solicitud.ventaId(), solicitud.devolucionId());
    }

    @PostMapping("/guias-remision/emitir")
    @PreAuthorize("hasRole('ADMIN')")
    public Comprobante emitirGuia(Authentication auth, @Valid @RequestBody FacturacionElectronicaService.GuiaSolicitud solicitud) {
        return service.emitirGuia(auth.getName(), solicitud);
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

    public record Emision(@NotNull UUID ventaId) {}
    public record EmisionAnticipo(@NotNull UUID pagoId) {}
    public record RegularizacionVenta(@NotNull UUID ventaId, @NotBlank @Size(max = 500) String motivo) {}
    public record RegularizacionAnticipo(@NotNull UUID pagoId, @NotBlank @Size(max = 500) String motivo) {}
    public record EmisionNota(@NotNull UUID ventaId, UUID devolucionId) {}
    public record BajaBoleta(@NotNull UUID ventaId, @NotBlank @Size(max = 500) String motivo, boolean noOtorgada) {}
}
