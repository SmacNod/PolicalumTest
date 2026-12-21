package com.policalum.erp.application.dto.response;

import java.time.LocalDateTime;
import java.util.UUID;

public record ClientePerfilResponse(
        UUID clienteId,
        String nombre,
        String email,
        String documento,
        String telefono,
        LocalDateTime expiresAt
) {
    public static ClientePerfilResponse from(ClienteSesionResponse sesion) {
        return new ClientePerfilResponse(sesion.clienteId(), sesion.nombre(), sesion.email(),
                sesion.documento(), sesion.telefono(), sesion.expiresAt());
    }
}
