package com.policalum.erp.application.service.serviceImpl;

import lombok.RequiredArgsConstructor;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
@ConditionalOnProperty(name = "app.temporadas.seguimiento", havingValue = "true", matchIfMissing = true)
public class TemporadaSeguimiento {
    private final TemporadaService temporadas;

    @Scheduled(fixedDelay = 60000, initialDelay = 1000)
    public void registrar() {
        temporadas.registrarActivacion();
    }
}
