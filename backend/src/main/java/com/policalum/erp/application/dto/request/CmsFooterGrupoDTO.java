package com.policalum.erp.application.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;

public record CmsFooterGrupoDTO(
        @NotBlank @Size(max = 40) String titulo,
        @NotNull Integer orden,
        @Valid @Size(max = 12) List<CmsEnlaceDTO> enlaces
) {}
