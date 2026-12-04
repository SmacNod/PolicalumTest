package com.policalum.erp.infrastructure.controller;

import com.policalum.erp.application.service.AsistenteService;
import com.policalum.erp.application.service.PropuestaCotizacionService;
import com.policalum.erp.application.dto.request.CotizacionRequestDTO;
import com.policalum.erp.application.dto.response.CotizacionResponseDTO;
import java.util.UUID;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/asistente")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('ADMIN','MULTIFUNCIONAL')")
public class AsistenteController {
    private final AsistenteService asistente;
    private final BibliotecaController biblioteca;
    private final PropuestaCotizacionService propuestas;

    public record Turno(@NotBlank @Size(max = 12) String rol, @NotBlank @Size(max = 1000) String contenido) {}
    public record Consulta(@NotBlank @Size(max = 1000) String mensaje, @Size(max = 8) List<@jakarta.validation.constraints.NotNull @Valid Turno> historial, @Size(max=50) String pantalla) {}
    public record Respuesta(String respuesta) {}
    public record Imagen(@NotBlank @Size(max = 2800000) String datos, @NotBlank @Size(max = 1000) String instruccion) {}
    public record Interpretacion(@NotBlank @Size(max = 1000) String texto) {}

    @PostMapping
    public Respuesta consultar(@Valid @RequestBody Consulta consulta, Authentication autenticacion) {
        String texto = consulta.mensaje().strip();
        if (texto.regionMatches(true,0,"biblioteca ",0,11)) {
            asistente.limitar(autenticacion);
            var fuentes = biblioteca.buscar(texto.substring(11).strip(),false,autenticacion);
            if (fuentes.isEmpty()) return new Respuesta("No hay fuentes vigentes para esa consulta.");
            return new Respuesta(fuentes.stream().limit(4).map(f -> {
                String fragmento = f.get("contenido").toString();
                return f.get("titulo")+" · v"+f.get("version")+" · página "+f.get("pagina")+" · "+f.get("seccion")
                        +"\n"+fragmento.substring(0,Math.min(500,fragmento.length()));
            }).collect(java.util.stream.Collectors.joining("\n\n")));
        }
        return new Respuesta(asistente.consultar(consulta.mensaje(), consulta.historial(), autenticacion, consulta.pantalla()));
    }

    @PostMapping("/imagen")
    public Respuesta leerImagen(@Valid @RequestBody Imagen imagen, Authentication autenticacion) {
        return new Respuesta(asistente.leerImagen(imagen.datos(), imagen.instruccion(), autenticacion));
    }

    @PostMapping("/interpretar-cotizacion")
    @PreAuthorize("hasAnyRole('ADMIN','MULTIFUNCIONAL') and @rolePermissionGuard.permite(authentication, 'cotizaciones', 'crear') and @rolePermissionGuard.permite(authentication, 'productos', 'leer')")
    public Object interpretar(@Valid @RequestBody Interpretacion solicitud, Authentication auth) {
        return asistente.interpretarCotizacion(solicitud.texto(), auth);
    }

    @PostMapping("/propuestas")
    @PreAuthorize("hasAnyRole('ADMIN','MULTIFUNCIONAL') and @rolePermissionGuard.permite(authentication, 'cotizaciones', 'crear')")
    public PropuestaCotizacionService.Vista preparar(@Valid @RequestBody CotizacionRequestDTO solicitud, Authentication auth) {
        return propuestas.preparar(solicitud, auth);
    }

    @PostMapping("/propuestas/{id}/confirmar")
    @PreAuthorize("hasAnyRole('ADMIN','MULTIFUNCIONAL') and @rolePermissionGuard.permite(authentication, 'cotizaciones', 'crear')")
    public CotizacionResponseDTO confirmar(@PathVariable UUID id, Authentication auth) {
        return propuestas.confirmar(id, auth);
    }
}
