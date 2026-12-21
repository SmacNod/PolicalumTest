package com.policalum.erp.application.dto.request;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.util.UUID;

public record ConciliarPagoRequest(
        @NotNull UUID pagoId,
        @NotNull @PositiveOrZero BigDecimal montoLiquidado,
        @NotNull @PositiveOrZero BigDecimal comision,
        @NotBlank @Size(max = 100) String referenciaLiquidacion
) {}
