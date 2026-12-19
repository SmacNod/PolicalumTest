package com.policalum.erp.application.dto.response;

import java.time.LocalDateTime;
import java.util.UUID;

public record ClienteSesionResponse(
        String token,
        UUID clienteId,
        String nombre,
        String email,
        String documento,
        String telefono,
        LocalDateTime expiresAt
) {}
