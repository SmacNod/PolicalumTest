package com.policalum.erp.infrastructure.controller;

import com.policalum.erp.application.dto.request.ClienteLoginRequest;
import com.policalum.erp.application.dto.request.ClienteRegistroRequest;
import com.policalum.erp.application.dto.response.ClienteSesionResponse;
import com.policalum.erp.application.dto.response.ClientePerfilResponse;
import com.policalum.erp.application.dto.request.ClientePerfilFiscalRequest;
import com.policalum.erp.application.dto.request.RecuperarClienteRequest;
import com.policalum.erp.application.dto.request.RestablecerClienteRequest;
import com.policalum.erp.application.service.serviceImpl.CuentaClienteService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.ResponseCookie;
import org.springframework.beans.factory.annotation.Value;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpHeaders;

@RestController
@RequestMapping("/api/v1/public/clientes")
@RequiredArgsConstructor
public class ClientePortalController {
    private final CuentaClienteService cuentas;
    @Value("${policalum.cliente-cookie.secure:false}")
    private boolean cookieSecure;

    @PostMapping("/registro")
    public ResponseEntity<ClientePerfilResponse> registrar(
            @Valid @RequestBody ClienteRegistroRequest request, HttpServletResponse response) {
        ClienteSesionResponse sesion = cuentas.registrar(request);
        cookie(sesion.token(), sesion.expiresAt(), response, false);
        return ResponseEntity.status(HttpStatus.CREATED).body(ClientePerfilResponse.from(sesion));
    }

    @PostMapping("/login")
    public ClientePerfilResponse login(
            @Valid @RequestBody ClienteLoginRequest request, HttpServletResponse response) {
        ClienteSesionResponse sesion = cuentas.ingresar(request);
        cookie(sesion.token(), sesion.expiresAt(), response, false);
        return ClientePerfilResponse.from(sesion);
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(HttpServletResponse response) {
        cuentas.salir(null);
        cookie("", java.time.LocalDateTime.now(), response, true);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/sesion")
    public ClientePerfilResponse sesion() {
        var cuenta = cuentas.exigir(null);
        return new ClientePerfilResponse(
                cuenta.getCliente().getId(), cuenta.getCliente().getNombre(), cuenta.getEmail(),
                cuenta.getCliente().getNumeroDocumento(), cuenta.getCliente().getCelular(), null);
    }

    @PutMapping("/perfil")
    public ClientePerfilResponse perfil(@Valid @RequestBody ClientePerfilFiscalRequest request) {
        return ClientePerfilResponse.from(cuentas.completarPerfil(null, request));
    }

    @PostMapping("/recuperar")
    public ResponseEntity<Void> recuperar(@Valid @RequestBody RecuperarClienteRequest request) {
        cuentas.solicitarRecuperacion(request.email());
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/restablecer")
    public ResponseEntity<Void> restablecer(@Valid @RequestBody RestablecerClienteRequest request) {
        cuentas.restablecer(request);
        return ResponseEntity.noContent().build();
    }

    private void cookie(String token, java.time.LocalDateTime expira, HttpServletResponse response, boolean borrar) {
        long maxAge = borrar ? 0 : Math.max(0, java.time.Duration.between(java.time.LocalDateTime.now(), expira).getSeconds());
        ResponseCookie cookie = ResponseCookie.from("POLICALUM_CLIENTE", token)
                .httpOnly(true).secure(cookieSecure).sameSite(cookieSecure ? "None" : "Lax")
                .path("/").maxAge(maxAge).build();
        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
    }
}
