package com.policalum.erp.application.service.support;

import com.policalum.erp.domain.enums.RolNombre;
import com.policalum.erp.domain.model.Rol;
import com.policalum.erp.domain.model.Sede;
import com.policalum.erp.domain.model.User;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.security.access.AccessDeniedException;
import static org.assertj.core.api.Assertions.*;

class AccesoSedeTest {
    private final Sede propia = Sede.builder().id(UUID.randomUUID()).build();
    private final Sede ajena = Sede.builder().id(UUID.randomUUID()).build();

    @Test
    void administradorPuedeConsultarTodasLasSedesYEditarOtra() {
        User admin = usuario(RolNombre.ROLE_ADMIN, propia);
        assertThat(AccesoSede.filtro(admin, null)).isNull();
        assertThat(AccesoSede.filtro(admin, ajena.getId())).isEqualTo(ajena.getId());
        assertThatCode(() -> AccesoSede.exigir(admin, ajena)).doesNotThrowAnyException();
    }

    @Test
    void multifuncionalConsultaYEditaSoloSuSede() {
        User operador = usuario(RolNombre.ROLE_MULTIFUNCIONAL, propia);
        assertThat(AccesoSede.filtro(operador, null)).isEqualTo(propia.getId());
        assertThat(AccesoSede.filtro(operador, propia.getId())).isEqualTo(propia.getId());
        assertThatCode(() -> AccesoSede.exigir(operador, propia)).doesNotThrowAnyException();
        assertThatThrownBy(() -> AccesoSede.filtro(operador, ajena.getId())).isInstanceOf(AccessDeniedException.class);
        assertThatThrownBy(() -> AccesoSede.exigir(operador, ajena)).isInstanceOf(AccessDeniedException.class);
        assertThatThrownBy(() -> AccesoSede.exigir(operador, null)).isInstanceOf(AccessDeniedException.class);
    }

    @Test
    void usuarioSinSedeOSinRolNoTieneAcceso() {
        assertThatThrownBy(() -> AccesoSede.filtro(usuario(RolNombre.ROLE_MULTIFUNCIONAL, null), null))
                .isInstanceOf(AccessDeniedException.class);
        assertThatThrownBy(() -> AccesoSede.filtro(User.builder().sede(propia).build(), null))
                .isInstanceOf(AccessDeniedException.class);
    }

    private User usuario(RolNombre rol, Sede sede) {
        return User.builder().rol(Rol.builder().nombre(rol).build()).sede(sede).build();
    }
}
