package com.policalum.erp.application.service.serviceImpl;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.policalum.erp.domain.model.EventoNegocio;
import com.policalum.erp.infrastructure.repository.EventoNegocioRepository;
import java.time.LocalDateTime;
import java.util.Map;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class EventoNegocioService {
    private final EventoNegocioRepository eventos;
    private final ObjectMapper json = new ObjectMapper();

    @Transactional
    public EventoNegocio registrar(String tipo, UUID referenciaId, String referencia, UUID sedeId,
                                    String ambito, Map<String, Object> datos) {
        int version = 1;
        if (eventos.existsByTipoAndReferenciaIdAndVersion(tipo, referenciaId, version)) return null;
        try {
            return eventos.save(EventoNegocio.builder().tipo(tipo).referenciaId(referenciaId)
                    .referencia(referencia).version(version).sedeId(sedeId).ambito(ambito)
                    .payload(json.writeValueAsString(datos)).estado("PENDIENTE").intentos(0)
                    .createdAt(LocalDateTime.now()).build());
        } catch (Exception ex) {
            throw new IllegalStateException("No se pudo registrar el evento " + tipo, ex);
        }
    }

    @Transactional(readOnly = true)
    public java.util.List<EventoNegocio> pendientes() {
        return eventos.findTop100ByEstadoOrderByCreatedAtAsc("PENDIENTE");
    }
}
