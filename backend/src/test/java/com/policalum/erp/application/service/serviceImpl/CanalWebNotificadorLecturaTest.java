package com.policalum.erp.application.service.serviceImpl;

import com.policalum.erp.domain.model.Notificacion;
import com.policalum.erp.domain.model.User;
import com.policalum.erp.infrastructure.config.SoltarConexion;
import com.policalum.erp.infrastructure.repository.LecturaAvisoRepository;
import com.policalum.erp.infrastructure.repository.NotificacionRepository;
import com.policalum.erp.infrastructure.repository.UserRepository;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class CanalWebNotificadorLecturaTest {
    @AfterEach void limpiarSesion() { SecurityContextHolder.clearContext(); }

    @Test void abrirMensajeRegistraLecturaSoloParaElUsuarioActual() {
        var avisos = mock(NotificacionRepository.class);
        var lecturas = mock(LecturaAvisoRepository.class);
        var usuarios = mock(UserRepository.class);
        var canal = new CanalWebNotificador(avisos, lecturas, usuarios, mock(EnvioPushService.class), mock(SoltarConexion.class));
        UUID mensaje = UUID.randomUUID(), aviso = UUID.randomUUID(), usuario = UUID.randomUUID();
        SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken("operador", "", java.util.List.of()));
        when(usuarios.findByEmailAndActivoTrue("operador")).thenReturn(Optional.of(User.builder().id(usuario).build()));
        when(avisos.findByClave("WEB-LEAD-" + mensaje)).thenReturn(Optional.of(Notificacion.builder().id(aviso).build()));
        when(avisos.findByClave("WEB-WSP-" + mensaje)).thenReturn(Optional.empty());

        canal.leerAvisoDe(mensaje);

        verify(lecturas).marcar(any(UUID.class), eq(aviso), eq(usuario), eq(false));
        verifyNoMoreInteractions(lecturas);
    }
}
