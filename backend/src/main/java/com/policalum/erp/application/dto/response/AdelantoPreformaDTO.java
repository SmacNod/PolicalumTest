package com.policalum.erp.application.dto.response;

import com.policalum.erp.domain.enums.MetodoPago;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

public record AdelantoPreformaDTO(UUID id, UUID turnoCajaId, MetodoPago metodoPago,
        BigDecimal monto, String referencia, LocalDateTime fecha) { }
