package com.policalum.erp.application.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CmsEnlaceDTO(
        @NotBlank @Size(max = 40) String etiqueta,
        @NotBlank @Size(max = 100) String ruta,
        @NotNull Integer orden,
        @NotNull Boolean visible
) {}
