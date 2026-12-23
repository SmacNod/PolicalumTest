package com.policalum.erp.infrastructure.controller;

import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.policalum.erp.application.dto.request.UserRequestDTO;
import com.policalum.erp.application.dto.response.UserResponseDTO;
import com.policalum.erp.application.service.UserService;

import jakarta.validation.Valid;
import jakarta.validation.groups.Default;
import org.springframework.validation.annotation.Validated;
import lombok.RequiredArgsConstructor;

@Tag(name = "Administración")
@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/users")
@PreAuthorize("hasRole('ADMIN')")
public class UserController {

    private final UserService userService;

    @PostMapping
    @PreAuthorize("hasRole('ADMIN') and @rolePermissionGuard.permite(authentication, 'usuarios', 'crear')")
    public ResponseEntity<UserResponseDTO> crearUsuario(@Validated({Default.class, UserRequestDTO.Crear.class}) @RequestBody UserRequestDTO request) {
        UserResponseDTO response = userService.createUser(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping
    @PreAuthorize("hasRole('ADMIN') and @rolePermissionGuard.permite(authentication, 'usuarios', 'leer')")
    public ResponseEntity<List<UserResponseDTO>> listarUsuarios() {
        return ResponseEntity.ok(userService.getUsers());
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN') and @rolePermissionGuard.permite(authentication, 'usuarios', 'leer')")
    public ResponseEntity<UserResponseDTO> buscarUsuarioPorId(@PathVariable UUID id) {
        return userService.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN') and @rolePermissionGuard.permite(authentication, 'usuarios', 'editar')")
    public ResponseEntity<UserResponseDTO> actualizarUsuario(
            @PathVariable UUID id,
            @Valid @RequestBody UserRequestDTO request) {
        UserResponseDTO response = userService.updateUser(id, request);
        return ResponseEntity.ok(response);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN') and @rolePermissionGuard.permite(authentication, 'usuarios', 'eliminar')")
    public ResponseEntity<Void> eliminarUsuario(@PathVariable UUID id) {
        userService.DeleteUser(id);
        return ResponseEntity.noContent().build();
    }


}
