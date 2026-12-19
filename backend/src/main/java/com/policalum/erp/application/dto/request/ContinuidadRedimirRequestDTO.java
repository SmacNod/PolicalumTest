package com.policalum.erp.application.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ContinuidadRedimirRequestDTO(
        @NotBlank @Size(min = 43, max = 64) String token
) {}
