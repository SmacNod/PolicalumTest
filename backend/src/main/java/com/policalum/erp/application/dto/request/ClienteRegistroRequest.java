package com.policalum.erp.application.dto.request;

import jakarta.validation.constraints.*;

public record ClienteRegistroRequest(
        @NotBlank @Email @Size(max = 150) String email,
        @NotBlank @Size(min = 8, max = 128) String password,
        @NotBlank @Size(min = 8, max = 128) String confirmPassword,
        @NotBlank @Size(max = 150) String nombre,
        @NotBlank @Size(max = 150) String apellidos,
        @Pattern(regexp = "^$|^[0-9+()\\- ]{6,20}$") String telefono
) {}
