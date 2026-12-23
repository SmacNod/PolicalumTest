package com.policalum.erp.application.service.support;

import com.policalum.erp.domain.enums.RolNombre;
import com.policalum.erp.domain.model.Sede;
import com.policalum.erp.domain.model.User;
import java.util.UUID;
import com.policalum.erp.infrastructure.repository.UserRepository;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.access.AccessDeniedException;

/** Alcance por sede de las operaciones internas del ERP. */
public final class AccesoSede {
    private AccesoSede() {}

    public static User usuarioActual(UserRepository usuarios) {
        var autenticacion = SecurityContextHolder.getContext().getAuthentication();
        if (autenticacion == null || !autenticacion.isAuthenticated()) {
            throw new AccessDeniedException("Usuario no autenticado");
        }
        return usuarios.findByEmailAndActivoTrue(autenticacion.getName())
                .orElseThrow(() -> new AccessDeniedException("Usuario no autorizado"));
    }

    public static UUID filtro(User usuario, UUID solicitada) {
        if (usuario.getRol() != null && usuario.getRol().getNombre() == RolNombre.ROLE_ADMIN) return solicitada;
        if (usuario.getRol() == null || usuario.getRol().getNombre() != RolNombre.ROLE_MULTIFUNCIONAL) {
            throw new AccessDeniedException("El usuario no tiene un rol autorizado");
        }
        if (usuario.getSede() == null || usuario.getSede().getId() == null) {
            throw new AccessDeniedException("El usuario no tiene sede asignada");
        }
        UUID propia = usuario.getSede().getId();
        if (solicitada != null && !propia.equals(solicitada)) {
            throw new AccessDeniedException("No tiene acceso a otra sede");
        }
        return propia;
    }

    public static void exigir(User usuario, Sede sede) {
        if (usuario.getRol() != null && usuario.getRol().getNombre() == RolNombre.ROLE_ADMIN) return;
        if (sede == null || sede.getId() == null) {
            throw new AccessDeniedException("El registro no tiene una sede válida");
        }
        filtro(usuario, sede.getId());
    }
}
