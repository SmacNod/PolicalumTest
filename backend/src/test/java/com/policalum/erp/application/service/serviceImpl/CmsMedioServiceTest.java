package com.policalum.erp.application.service.serviceImpl;

import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.policalum.erp.infrastructure.config.FileStorageProperties;
import jakarta.validation.ValidationException;
import java.nio.charset.StandardCharsets;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;

class CmsMedioServiceTest {

    @Test
    void rechazaUnaImagenHtmlRenombradaComoPng() {
        CmsMedioService servicio = new CmsMedioService(new FileStorageProperties());
        MockMultipartFile archivo = new MockMultipartFile(
                "archivo", "falso.png", "image/png",
                "<script>alert(1)</script>".getBytes(StandardCharsets.UTF_8));

        assertThatThrownBy(() -> servicio.guardar(archivo))
                .isInstanceOf(ValidationException.class)
                .hasMessageContaining("contenido");
    }
}
