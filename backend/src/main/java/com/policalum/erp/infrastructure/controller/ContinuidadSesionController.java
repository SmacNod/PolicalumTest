package com.policalum.erp.infrastructure.controller;

import com.policalum.erp.application.dto.request.ContinuidadRedimirRequestDTO;
import com.policalum.erp.application.dto.response.ContinuidadEmisionResponseDTO;
import com.policalum.erp.application.dto.response.LoginResponseDTO;
import com.policalum.erp.application.service.AuthService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Continuidad")
@RestController
@RequestMapping("/api/v1/sesiones/continuidad")
@RequiredArgsConstructor
public class ContinuidadSesionController {

    private final AuthService authService;

    @PostMapping("/emitir")
    @PreAuthorize("hasAnyRole('ADMIN','MULTIFUNCIONAL')")
    public ResponseEntity<ContinuidadEmisionResponseDTO> emitir(Authentication authentication) {
        return ResponseEntity.ok(authService.emitirContinuidad(authentication.getName()));
    }

    @PostMapping("/redimir")
    public ResponseEntity<LoginResponseDTO> redimir(@Valid @RequestBody ContinuidadRedimirRequestDTO request) {
        return ResponseEntity.ok(authService.redimirContinuidad(request.token()));
    }
}
