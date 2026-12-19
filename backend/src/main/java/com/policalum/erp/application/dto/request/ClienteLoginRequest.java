package com.policalum.erp.application.dto.request;

import jakarta.validation.constraints.*;

public record ClienteLoginRequest(
        @NotBlank @Email @Size(max = 150) String email,
        @NotBlank @Size(max = 128) String password
) {}
