package com.policalum.erp.application.dto.response;

import java.time.LocalDateTime;
import java.util.UUID;

public record CmsPublicacionResponse(
        UUID id,
        long version,
        String estado,
        String autor,
        LocalDateTime createdAt,
        LocalDateTime publishedAt,
        UUID revierteA
) {}
