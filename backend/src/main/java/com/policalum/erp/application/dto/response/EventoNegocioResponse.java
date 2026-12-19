package com.policalum.erp.application.dto.response;

import com.policalum.erp.domain.model.EventoNegocio;
import java.time.LocalDateTime;
import java.util.UUID;

public record EventoNegocioResponse(
        UUID id, String tipo, UUID referenciaId, String referencia, int version, UUID sedeId,
        String ambito, String payload, String estado, int intentos, String ultimoError,
        LocalDateTime createdAt, LocalDateTime processedAt
) {
    public static EventoNegocioResponse from(EventoNegocio evento) {
        return new EventoNegocioResponse(evento.getId(), evento.getTipo(), evento.getReferenciaId(),
                evento.getReferencia(), evento.getVersion(), evento.getSedeId(), evento.getAmbito(),
                evento.getPayload(), evento.getEstado(), evento.getIntentos(), evento.getUltimoError(),
                evento.getCreatedAt(), evento.getProcessedAt());
    }
}
