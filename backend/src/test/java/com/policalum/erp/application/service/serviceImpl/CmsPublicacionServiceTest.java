package com.policalum.erp.application.service.serviceImpl;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.policalum.erp.application.dto.request.CmsBorradorRequest;
import com.policalum.erp.application.dto.request.HorarioOperativoRequestDTO;
import com.policalum.erp.domain.model.CmsPublicacion;
import com.policalum.erp.infrastructure.repository.CmsPublicacionRepository;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class CmsPublicacionServiceTest {

    @Mock CmsPublicacionRepository publicaciones;
    @Mock CmsService cms;
    @Mock EnvioPushService push;
    @InjectMocks CmsPublicacionService servicio;

    @Test
    void guardarBorrador_noPublicaCambios() {
        var solicitud = new CmsBorradorRequest(null, new HorarioOperativoRequestDTO(null, false, List.of(), null));
        when(publicaciones.findFirstByOrderByVersionDesc()).thenReturn(java.util.Optional.empty());
        when(publicaciones.save(any())).thenAnswer(invocacion -> invocacion.getArgument(0));

        CmsPublicacion guardado = servicio.guardarBorrador(solicitud);

        assertEquals("BORRADOR", guardado.getEstado());
        assertEquals(1L, guardado.getVersion());
    }

    @Test
    void noPublicaUnBorradorInexistente() {
        when(publicaciones.findById(any())).thenReturn(java.util.Optional.empty());
        assertThrows(com.policalum.erp.exception.ResourceNotFoundException.class,
                () -> servicio.publicar(UUID.randomUUID()));
    }
}
