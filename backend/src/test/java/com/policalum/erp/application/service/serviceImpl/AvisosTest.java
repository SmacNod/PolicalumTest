package com.policalum.erp.application.service.serviceImpl;
import com.policalum.erp.domain.enums.RolNombre;
import com.policalum.erp.domain.model.*;
import org.junit.jupiter.api.Test;
import java.util.UUID;
import static org.junit.jupiter.api.Assertions.*;
class AvisosTest {
    @Test void requierePermisoYSedeInclusoParaAvisoConocido() {
        UUID sede=UUID.randomUUID();
        User u=User.builder().rol(Rol.builder().nombre(RolNombre.ROLE_MULTIFUNCIONAL).build()).sede(Sede.builder().id(sede).build()).build();
        var n=Notificacion.builder().tipo("COTIZACION_WEB").sedeId(sede).build();
        assertTrue(NotificacionServiceImpl.visible(n,u,false,true,false));
        assertFalse(NotificacionServiceImpl.visible(n,u,true,false,true));
        n.setSedeId(UUID.randomUUID());
        assertFalse(NotificacionServiceImpl.visible(n,u,true,true,true));
        n.setSedeId(null);
        assertFalse(NotificacionServiceImpl.visible(n,u,true,true,true));
    }
}
