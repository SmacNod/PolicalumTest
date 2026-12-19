package com.policalum.erp.application.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;

public record CmsBorradorRequest(
        @NotNull @Valid CmsAjusteRequestDTO ajustes,
        @NotNull @Valid HorarioOperativoRequestDTO horario
) {}
