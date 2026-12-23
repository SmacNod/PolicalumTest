package com.policalum.erp.application.service.serviceImpl;

import com.policalum.erp.application.dto.request.ClienteLoginRequest;
import com.policalum.erp.application.dto.request.ClienteRegistroRequest;
import com.policalum.erp.application.dto.request.ClientePerfilFiscalRequest;
import com.policalum.erp.application.dto.request.RestablecerClienteRequest;
import com.policalum.erp.application.dto.response.ClienteSesionResponse;
import com.policalum.erp.domain.model.Cliente;
import com.policalum.erp.domain.model.DocumentoIdentidad;
import com.policalum.erp.domain.model.CuentaCliente;
import com.policalum.erp.domain.model.SesionCliente;
import com.policalum.erp.infrastructure.repository.ClienteRepository;
import com.policalum.erp.infrastructure.repository.CuentaClienteRepository;
import com.policalum.erp.infrastructure.repository.SesionClienteRepository;
import com.policalum.erp.infrastructure.repository.RecuperacionClienteRepository;
import com.policalum.erp.domain.model.RecuperacionCliente;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.LocalDateTime;
import java.util.HexFormat;
import java.util.UUID;
import java.security.SecureRandom;
import java.util.Base64;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.beans.factory.ObjectProvider;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;

@Service
@RequiredArgsConstructor
public class CuentaClienteService {
    private static final long HORAS_SESION = 72;
    private final ClienteRepository clientes;
    private final CuentaClienteRepository cuentas;
    private final SesionClienteRepository sesiones;
    private final PasswordEncoder passwordEncoder;
    private final ObjectProvider<HttpServletRequest> requestProvider;
    private final RecuperacionClienteRepository recuperaciones;
    private final CorreoTransaccionalService correo;
    @org.springframework.beans.factory.annotation.Value("${policalum.web-url:https://policalum.com}")
    private String webUrl;

    @Transactional
    public ClienteSesionResponse registrar(ClienteRegistroRequest request) {
        String email = request.email().trim().toLowerCase();
        if (cuentas.existsByEmail(email)) throw new IllegalArgumentException("Ya existe una cuenta con ese correo");
        if (!request.password().equals(request.confirmPassword())) {
            throw new IllegalArgumentException("La confirmación de contraseña no coincide");
        }
        Cliente cliente = clientes.findByEmail(email).orElseGet(Cliente::new);
        cliente.setTipoDocumento(cliente.getTipoDocumento() == null ? "DNI" : cliente.getTipoDocumento());
        cliente.setNombre((request.nombre().trim() + " " + request.apellidos().trim()).trim());
        cliente.setEmail(email);
        cliente.setCelular(request.telefono() == null || request.telefono().isBlank() ? null : request.telefono().trim());
        cliente.setActivo(true);
        cliente = clientes.save(cliente);
        CuentaCliente cuenta = cuentas.save(CuentaCliente.builder()
                .cliente(cliente).email(email).passwordHash(passwordEncoder.encode(request.password()))
                .activo(true).createdAt(LocalDateTime.now()).build());
        return emitir(cuenta);
    }

    @Transactional
    public ClienteSesionResponse ingresar(ClienteLoginRequest request) {
        CuentaCliente cuenta = cuentas.findByEmailAndActivoTrue(request.email().trim().toLowerCase())
                .orElseThrow(() -> new BadCredentialsException("Credenciales inválidas"));
        if (!passwordEncoder.matches(request.password(), cuenta.getPasswordHash())) {
            throw new BadCredentialsException("Credenciales inválidas");
        }
        return emitir(cuenta);
    }

    @Transactional(readOnly = true)
    public CuentaCliente exigir(String token) {
        if (token == null || token.isBlank()) token = tokenCookie();
        if (token == null || token.isBlank()) throw new BadCredentialsException("Inicia sesión para continuar");
        SesionCliente sesion = sesiones.findByTokenHash(hash(token))
                .orElseThrow(() -> new BadCredentialsException("La sesión no es válida"));
        if (Boolean.TRUE.equals(sesion.getRevocado()) || !sesion.getExpiresAt().isAfter(LocalDateTime.now())
                || !Boolean.TRUE.equals(sesion.getCuenta().getActivo())) {
            throw new BadCredentialsException("La sesión expiró. Vuelve a iniciar sesión");
        }

        return sesion.getCuenta();
    }

    @Transactional
    public ClienteSesionResponse completarPerfil(String token, ClientePerfilFiscalRequest request) {
        CuentaCliente cuenta = exigir(token);
        DocumentoIdentidad.validar(request.tipoDocumento(), request.numeroDocumento());
        Cliente cliente = cuenta.getCliente();
        clientes.findByNumeroDocumento(request.numeroDocumento().trim())
                .filter(otro -> !otro.getId().equals(cliente.getId()))
                .ifPresent(otro -> { throw new IllegalArgumentException("El documento ya está vinculado a otra cuenta"); });
        cliente.setTipoDocumento(request.tipoDocumento());
        cliente.setNumeroDocumento(request.numeroDocumento().trim());
        cliente.setDireccion(request.direccion() == null ? null : request.direccion().trim());
        cliente.setCelular(request.telefono() == null ? cliente.getCelular() : request.telefono().trim());
        clientes.save(cliente);
        return perfilSesion(cuenta);
    }

    @Transactional
    public void solicitarRecuperacion(String email) {
        cuentas.findByEmailAndActivoTrue(email.trim().toLowerCase()).ifPresent(cuenta -> {
            if (!correo.habilitado()) return;
            byte[] bytes = new byte[32];
            new SecureRandom().nextBytes(bytes);
            String token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
            recuperaciones.save(RecuperacionCliente.builder()
                    .cuenta(cuenta).tokenHash(hash(token)).expiresAt(LocalDateTime.now().plusMinutes(30))
                    .usado(false).createdAt(LocalDateTime.now()).build());
            correo.enviar(cuenta.getEmail(), "Recupera tu acceso a POLICALUM",
                    "Abre este enlace en 30 minutos para crear una contraseña nueva: "
                            + webUrl.replaceAll("/$", "") + "/cuenta?reset=" + token);
        });
    }

    @Transactional
    public void restablecer(RestablecerClienteRequest request) {
        if (!request.password().equals(request.confirmPassword())) {
            throw new IllegalArgumentException("La confirmación de contraseña no coincide");
        }
        RecuperacionCliente recuperacion = recuperaciones.findByTokenHash(hash(request.token()))
                .orElseThrow(() -> new BadCredentialsException("El enlace no es válido"));
        if (Boolean.TRUE.equals(recuperacion.getUsado())
                || !recuperacion.getExpiresAt().isAfter(LocalDateTime.now())) {
            throw new BadCredentialsException("El enlace expiró o ya fue utilizado");
        }
        recuperacion.setUsado(true);
        CuentaCliente cuenta = recuperacion.getCuenta();
        cuenta.setPasswordHash(passwordEncoder.encode(request.password()));
        cuentas.save(cuenta);
        recuperaciones.save(recuperacion);
    }

    @Transactional
    public void salir(String token) {
        if (token == null || token.isBlank()) token = tokenCookie();
        if (token == null) return;
        sesiones.findByTokenHash(hash(token)).ifPresent(sesion -> {
            sesion.setRevocado(true);
            sesiones.save(sesion);
        });
    }

    private ClienteSesionResponse emitir(CuentaCliente cuenta) {
        String token = UUID.randomUUID().toString() + UUID.randomUUID();
        LocalDateTime expira = LocalDateTime.now().plusHours(HORAS_SESION);
        sesiones.save(SesionCliente.builder().cuenta(cuenta).tokenHash(hash(token))
                .expiresAt(expira).revocado(false).createdAt(LocalDateTime.now()).build());
        Cliente cliente = cuenta.getCliente();
        return new ClienteSesionResponse(token, cliente.getId(), cliente.getNombre(), cuenta.getEmail(),
                cliente.getNumeroDocumento(), cliente.getCelular(), expira);
    }

    private ClienteSesionResponse perfilSesion(CuentaCliente cuenta) {
        Cliente cliente = cuenta.getCliente();
        return new ClienteSesionResponse(null, cliente.getId(), cliente.getNombre(), cuenta.getEmail(),
                cliente.getNumeroDocumento(), cliente.getCelular(), LocalDateTime.now().plusHours(72));
    }

    private static String hash(String valor) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256")
                    .digest(valor.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception ex) {
            throw new IllegalStateException("No se pudo proteger la sesión", ex);
        }
    }

    private String tokenCookie() {
        HttpServletRequest request = requestProvider.getIfAvailable();
        if (request == null || request.getCookies() == null) return null;
        for (Cookie cookie : request.getCookies()) {
            if ("POLICALUM_CLIENTE".equals(cookie.getName())) return cookie.getValue();
        }
        return null;
    }
}
