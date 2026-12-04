package com.policalum.erp.application.service;

import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import com.policalum.erp.application.dto.request.CotizacionRequestDTO;
import com.policalum.erp.application.dto.response.CotizacionResponseDTO;
import com.policalum.erp.application.dto.response.VistaCotizacionDTO;
import com.policalum.erp.application.dto.response.DetalleCotizacionResponseDTO;
import com.policalum.erp.domain.enums.RolNombre;
import com.policalum.erp.infrastructure.repository.UserRepository;
import java.time.Duration;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class PropuestaCotizacionService {
    private final CotizacionService cotizaciones;
    private final UserRepository usuarios;
    private final Cache<UUID, Propuesta> propuestas = Caffeine.newBuilder().expireAfterWrite(Duration.ofMinutes(10)).maximumSize(2000).build();
    private record Propuesta(String usuario, CotizacionRequestDTO solicitud, VistaCotizacionDTO vista) {}
    public record Vista(UUID propuestaId, VistaCotizacionDTO cotizacion) {}

    public PropuestaCotizacionService(CotizacionService cotizaciones, UserRepository usuarios) {
        this.cotizaciones = cotizaciones; this.usuarios = usuarios;
    }

    public Vista preparar(CotizacionRequestDTO solicitud, Authentication auth) {
        var usuario = usuarios.findByEmailAndActivoTrue(auth.getName()).orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN));
        if (usuario.getRol().getNombre() == RolNombre.ROLE_MULTIFUNCIONAL &&
                (usuario.getSede() == null || !usuario.getSede().getId().equals(solicitud.sedeId())))
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "La sede no corresponde al usuario");
        VistaCotizacionDTO vista = cotizaciones.vistaInterna(solicitud);
        UUID id = UUID.randomUUID();
        propuestas.put(id, new Propuesta(auth.getName(), solicitud, vista));
        return new Vista(id, usuario.getRol().getNombre() == RolNombre.ROLE_ADMIN ? vista : vista.sinMargen());
    }

    @Transactional
    public CotizacionResponseDTO confirmar(UUID id, Authentication auth) {
        Propuesta p = propuestas.getIfPresent(id);
        if (p == null || !p.usuario().equals(auth.getName())) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Propuesta no disponible o expirada");
        synchronized (p) {
            if (propuestas.getIfPresent(id) != p) throw new ResponseStatusException(HttpStatus.CONFLICT, "Propuesta ya utilizada");
            var usuario = usuarios.findByEmailAndActivoTrue(auth.getName()).orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN));
            if (usuario.getRol().getNombre() == RolNombre.ROLE_MULTIFUNCIONAL && (usuario.getSede() == null || !usuario.getSede().getId().equals(p.solicitud().sedeId())))
                throw new ResponseStatusException(HttpStatus.FORBIDDEN);
            if (!cotizaciones.vistaInterna(p.solicitud()).equals(p.vista())) {
                propuestas.invalidate(id);
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Los datos comerciales cambiaron; prepara la propuesta nuevamente");
            }
            // Consumir antes de crear evita la repetición concurrente. Un error exige preparar otra propuesta.
            propuestas.invalidate(id);
            CotizacionResponseDTO creada = cotizaciones.create(p.solicitud());
            if (creada.total().compareTo(p.vista().total()) != 0 || !firmas(creada.lineas()).equals(firmas(p.vista().lineas())))
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Los importes cambiaron durante la emisión; prepara otra propuesta");
            return usuario.getRol().getNombre() == RolNombre.ROLE_ADMIN ? creada : creada.sinMargen();
        }
    }

    private java.util.List<String> firmas(java.util.List<DetalleCotizacionResponseDTO> lineas) {
        return lineas.stream().map(l -> String.join("|", String.valueOf(l.productoId()), String.valueOf(l.fraccionId()), String.valueOf(l.servicioId()),
                l.cantidad().stripTrailingZeros().toPlainString(), l.precioUnitarioConIgv().stripTrailingZeros().toPlainString(), l.subtotal().stripTrailingZeros().toPlainString())).sorted().toList();
    }
}
