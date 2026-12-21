package com.policalum.erp.application.service.serviceImpl;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.verify;

import com.policalum.erp.infrastructure.repository.PushSuscripcionPublicaRepository;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PushPublicoServiceTest {
    @Mock EnvioPushService interno;
    @Mock PushSuscripcionPublicaRepository suscripciones;

    @Test
    void rechazaEndpointsHttpNoSeguros() {
        PushPublicoService servicio = new PushPublicoService(interno, suscripciones);
        assertThrows(IllegalArgumentException.class,
                () -> servicio.suscribir("http://push.example.test", "p", "a"));
    }

    @Test
    void aceptaYActualizaUnaSuscripcionHttps() {
        PushPublicoService servicio = new PushPublicoService(interno, suscripciones);
        when(suscripciones.findByEndpoint("https://push.example.test/1")).thenReturn(Optional.empty());

        servicio.suscribir("https://push.example.test/1", "p256dh", "auth");

        verify(suscripciones).save(org.mockito.ArgumentMatchers.argThat(item ->
                item.getEndpoint().startsWith("https://") && Boolean.TRUE.equals(item.getActiva())));
    }
}
