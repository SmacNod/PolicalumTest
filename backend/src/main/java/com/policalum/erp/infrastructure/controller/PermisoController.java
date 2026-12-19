package com.policalum.erp.infrastructure.controller;

import com.policalum.erp.domain.model.Rol;
import com.policalum.erp.infrastructure.repository.UserRepository;
import java.security.Principal;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/permisos")
@RequiredArgsConstructor
public class PermisoController {

    private final UserRepository userRepository;

    @GetMapping("/mis-permisos")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Map<String, Object>> misPermisos(Principal principal) {
        if (principal == null || principal.getName() == null) return ResponseEntity.ok(Map.of());
        Rol rol = userRepository.findPerfilByEmail(principal.getName())
                .map(user -> user.getRol())
                .orElse(null);
        if (rol == null) return ResponseEntity.ok(Map.of());
        return ResponseEntity.ok(rol.getPermisosJson() == null ? Map.of() : rol.getPermisosJson());
    }
}
