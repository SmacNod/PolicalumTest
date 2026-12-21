package com.policalum.erp.application.dto.request;

import jakarta.validation.constraints.*;

public record RestablecerClienteRequest(
        @NotBlank String token,
        @NotBlank @Size(min = 8, max = 128) String password,
        @NotBlank @Size(min = 8, max = 128) String confirmPassword
) {}
