package com.policalum.erp.application.service.serviceImpl;

import com.policalum.erp.domain.model.PushSuscripcionPublica;
import com.policalum.erp.infrastructure.repository.PushSuscripcionPublicaRepository;
import java.net.URI;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class PushPublicoService {
    private final EnvioPushService pushInterno;
    private final PushSuscripcionPublicaRepository suscripciones;

    public String clavePublica() {
        return pushInterno.clavePublica();
    }

    @Transactional
    public void suscribir(String endpoint, String p256dh, String auth) {
        validarEndpoint(endpoint);
        PushSuscripcionPublica suscripcion = suscripciones.findByEndpoint(endpoint)
                .orElseGet(PushSuscripcionPublica::new);
        suscripcion.setEndpoint(endpoint);
        suscripcion.setP256dh(p256dh);
        suscripcion.setAuth(auth);
        suscripcion.setActiva(true);
        suscripciones.save(suscripcion);
    }

    @Transactional
    public void darDeBaja(String endpoint) {
        suscripciones.findByEndpoint(endpoint).ifPresent(suscripciones::delete);
    }

    private void validarEndpoint(String endpoint) {
        URI uri;
        try {
            uri = URI.create(endpoint);
        } catch (IllegalArgumentException ex) {
            throw new IllegalArgumentException("El endpoint de notificaciones no es válido");
        }
        if (!"https".equalsIgnoreCase(uri.getScheme()) || uri.getHost() == null || endpoint.length() > 1000) {
            throw new IllegalArgumentException("El endpoint de notificaciones debe usar HTTPS");
        }
    }
}
