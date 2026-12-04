package com.policalum.erp.application.service;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import com.policalum.erp.application.dto.request.CotizacionRequestDTO;
import com.policalum.erp.application.dto.request.DetalleCotizacionCommandDTO;
import com.policalum.erp.application.dto.response.VistaCotizacionDTO;
import com.policalum.erp.application.dto.response.CotizacionResponseDTO;
import com.policalum.erp.domain.enums.RolNombre;
import com.policalum.erp.domain.model.Rol;
import com.policalum.erp.domain.model.User;
import com.policalum.erp.infrastructure.repository.UserRepository;
import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.security.core.Authentication;
import org.springframework.web.server.ResponseStatusException;

class PropuestaCotizacionServiceTest {
    @Test void expiradaNoSeEmite() {
        var cot = mock(CotizacionService.class);
        var service = new PropuestaCotizacionService(cot,mock(UserRepository.class));
        var ex = assertThrows(ResponseStatusException.class, () -> service.confirmar(UUID.randomUUID(),mock(Authentication.class)));
        assertEquals(404,ex.getStatusCode().value());
        verifyNoInteractions(cot);
    }

    @Test
    void propuestaSoloSeConfirmaUnaVez() {
        CotizacionService cotizaciones = mock(CotizacionService.class);
        UserRepository usuarios = mock(UserRepository.class);
        Authentication auth = mock(Authentication.class);
        when(auth.getName()).thenReturn("admin");
        when(usuarios.findByEmailAndActivoTrue("admin")).thenReturn(Optional.of(User.builder().rol(Rol.builder().nombre(RolNombre.ROLE_ADMIN).build()).build()));
        var req = new CotizacionRequestDTO(UUID.randomUUID(), null, null, null, List.of(new DetalleCotizacionCommandDTO(UUID.randomUUID(), null, null, BigDecimal.ONE)));
        var vista = new VistaCotizacionDTO(BigDecimal.TEN, null, List.of());
        when(cotizaciones.vistaInterna(req)).thenReturn(vista);
        CotizacionResponseDTO creada = mock(CotizacionResponseDTO.class);
        when(creada.total()).thenReturn(BigDecimal.TEN);
        when(creada.lineas()).thenReturn(List.of());
        when(cotizaciones.create(req)).thenReturn(creada);
        var service = new PropuestaCotizacionService(cotizaciones, usuarios);
        var id = service.preparar(req, auth).propuestaId();
        service.confirmar(id, auth);
        assertThrows(ResponseStatusException.class, () -> service.confirmar(id, auth));
        verify(cotizaciones, times(1)).create(req);
    }

    @Test
    void cambiosDePrecioBloqueanLaEmision() {
        CotizacionService cotizaciones = mock(CotizacionService.class);
        UserRepository usuarios = mock(UserRepository.class);
        Authentication auth = mock(Authentication.class);
        when(auth.getName()).thenReturn("admin");
        when(usuarios.findByEmailAndActivoTrue("admin")).thenReturn(Optional.of(User.builder().rol(Rol.builder().nombre(RolNombre.ROLE_ADMIN).build()).build()));
        var req = new CotizacionRequestDTO(UUID.randomUUID(), null, null, null, List.of());
        when(cotizaciones.vistaInterna(req)).thenReturn(new VistaCotizacionDTO(BigDecimal.TEN, null, List.of()), new VistaCotizacionDTO(BigDecimal.ONE, null, List.of()));
        var service = new PropuestaCotizacionService(cotizaciones, usuarios);
        var id = service.preparar(req, auth).propuestaId();
        assertThrows(ResponseStatusException.class, () -> service.confirmar(id, auth));
        verify(cotizaciones, never()).create(any());
    }
}
