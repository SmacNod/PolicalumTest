package com.policalum.erp.application.service.serviceImpl;

import static org.junit.jupiter.api.Assertions.assertEquals;

import com.policalum.erp.application.dto.request.CmsEnlaceDTO;
import java.util.List;
import org.junit.jupiter.api.Test;

class CmsContenidoTest {

    @Test
    void conservaSoloRutasPublicasPermitidasYOrdenaEnlaces() {
        List<CmsEnlaceDTO> resultado = CmsContenido.enlaces(List.of(
                new CmsEnlaceDTO("Contacto", "/contacto", 2, true),
                new CmsEnlaceDTO("ERP", "/modules/productos", 0, true),
                new CmsEnlaceDTO("Inicio", "/", 1, true),
                new CmsEnlaceDTO("Oculto", "/servicios", 3, false)
        ));

        assertEquals(List.of(
                new CmsEnlaceDTO("Inicio", "/", 1, true),
                new CmsEnlaceDTO("Contacto", "/contacto", 2, true),
                new CmsEnlaceDTO("Oculto", "/servicios", 3, false)
        ), resultado);
    }
}
