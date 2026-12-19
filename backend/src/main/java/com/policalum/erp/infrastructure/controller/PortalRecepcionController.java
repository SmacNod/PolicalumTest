package com.policalum.erp.infrastructure.controller;

import com.policalum.erp.application.dto.request.ChatClienteRequest;
import com.policalum.erp.application.dto.request.ContactoWebRequestDTO;
import com.policalum.erp.application.dto.request.CotizacionWebRequestDTO;
import com.policalum.erp.application.dto.request.PedidoWhatsappRequestDTO;
import com.policalum.erp.application.dto.request.PresenciaChatRequest;
import com.policalum.erp.application.dto.request.VistaCotizacionRequestDTO;
import com.policalum.erp.application.dto.response.CotizacionResponseDTO;
import com.policalum.erp.application.dto.response.FormatoCotizacionDTO;
import com.policalum.erp.application.dto.response.HiloPublicoDTO;
import com.policalum.erp.application.dto.response.MensajeContactoResponseDTO;
import com.policalum.erp.application.dto.response.VistaCotizacionDTO;
import com.policalum.erp.application.service.CotizacionService;
import com.policalum.erp.application.service.serviceImpl.CanalWebNotificador;
import com.policalum.erp.application.service.serviceImpl.ChatWebService;
import com.policalum.erp.application.service.serviceImpl.CotizacionDocumentoService;
import com.policalum.erp.application.service.serviceImpl.LimitePublico;
import com.policalum.erp.application.service.serviceImpl.CuentaClienteService;
import com.policalum.erp.application.service.serviceImpl.MensajeWebService;
import com.policalum.erp.application.service.serviceImpl.PedidoWhatsappService;
import com.policalum.erp.domain.enums.CanalCotizacion;
import com.policalum.erp.exception.ResourceNotFoundException;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@Tag(name = "Portal público")
@RestController
@RequestMapping("/api/v1/public")
@RequiredArgsConstructor
public class PortalRecepcionController {

    private final CotizacionService cotizacionService;
    private final CotizacionDocumentoService documentos;
    private final MensajeWebService mensajes;
    private final ChatWebService chat;
    private final CanalWebNotificador notificador;
    private final PedidoWhatsappService pedidosWhatsapp;
    private final LimitePublico limite;
    private final CuentaClienteService cuentasCliente;

    @GetMapping("/cotizaciones/formato")
    public ResponseEntity<FormatoCotizacionDTO> formato() {
        return ResponseEntity.ok(cotizacionService.formatoPublico());
    }

    @PostMapping("/cotizaciones/vista")
    public ResponseEntity<VistaCotizacionDTO> vista(@Valid @RequestBody VistaCotizacionRequestDTO request, HttpServletRequest http) {
        exigirCupo("vista:" + http.getRemoteAddr());
        return ResponseEntity.ok(cotizacionService.vista(request));
    }

    @PostMapping("/cotizaciones")
    public ResponseEntity<CotizacionResponseDTO> cotizar(
            @RequestHeader(name = "X-Customer-Token", required = false) String token,
            @Valid @RequestBody CotizacionWebRequestDTO request, HttpServletRequest http) {
        exigirCupo("cotizacion:" + http.getRemoteAddr());
        if (request.website() != null && !request.website().isBlank()) {
            throw new IllegalArgumentException("Solicitud no válida");
        }
        CotizacionResponseDTO creada = cotizacionService.crearDesdeWeb(request, cuentasCliente.exigir(token).getCliente());
        notificador.cotizacion(creada);
        return ResponseEntity.status(HttpStatus.CREATED).body(creada);
    }

    /** PDF solo de cotizaciones nacidas en la web. El id es el que devolvió el POST. */
    @GetMapping("/cotizaciones/{id}/pdf")
    public ResponseEntity<byte[]> pdf(
            @RequestHeader(name = "X-Customer-Token", required = false) String token,
            @PathVariable UUID id) {
        CotizacionResponseDTO cotizacion = cotizacionService.obtenerCliente(
                cuentasCliente.exigir(token).getCliente().getId(), id);
        if (cotizacion.canal() != CanalCotizacion.WEB) {
            throw new ResourceNotFoundException("Cotización no encontrada");
        }

        return documentos.descargar(id, "pdf", true);
    }

    @GetMapping("/cuenta/cotizaciones")
    public ResponseEntity<java.util.List<com.policalum.erp.application.dto.response.CotizacionListadoDTO>> cotizacionesCliente(
            @RequestHeader(name = "X-Customer-Token", required = false) String token) {
        return ResponseEntity.ok(cotizacionService.listarCliente(cuentasCliente.exigir(token).getCliente().getId()));
    }

    @PostMapping("/cuenta/cotizaciones/{id}/aceptar")
    public ResponseEntity<CotizacionResponseDTO> aceptarCotizacion(
            @RequestHeader(name = "X-Customer-Token", required = false) String token, @PathVariable UUID id) {
        return ResponseEntity.ok(cotizacionService.aceptarCliente(
                cuentasCliente.exigir(token).getCliente().getId(), id));
    }

    @PostMapping("/pedidos-whatsapp")
    public ResponseEntity<Void> pedidoWhatsapp(
            @RequestHeader(name = "X-Customer-Token", required = false) String token,
            @Valid @RequestBody PedidoWhatsappRequestDTO request, HttpServletRequest http) {
        cuentasCliente.exigir(token);
        exigirCupo("whatsapp:" + http.getRemoteAddr());
        pedidosWhatsapp.recibir(request);
        return ResponseEntity.status(HttpStatus.CREATED).build();
    }

    @PostMapping("/contacto")
    public ResponseEntity<MensajeContactoResponseDTO> contacto(
            @RequestHeader(name = "X-Customer-Token", required = false) String token,
            @Valid @RequestBody ContactoWebRequestDTO request, HttpServletRequest http) {
        exigirCupo("contacto:" + http.getRemoteAddr());
        if (request.website() != null && !request.website().isBlank()) {
            throw new IllegalArgumentException("Solicitud no válida");
        }
        verificarIdentidad(token, request.correo());
        return ResponseEntity.status(HttpStatus.CREATED).body(mensajes.recibir(request));
    }

    @GetMapping("/chat-coincidencias")
    public ResponseEntity<com.policalum.erp.application.dto.response.ReconocimientoChatDTO> coincidencias(
            @RequestHeader(name = "X-Customer-Token", required = false) String token,
            @RequestParam(required = false) String correo,
            @RequestParam(required = false) String telefono,
            @RequestParam(required = false) String dispositivo) {
        verificarIdentidad(token, correo);
        return ResponseEntity.ok(chat.reconocer(correo, telefono, dispositivo));
    }

    @PostMapping("/chat-continuar")
    public ResponseEntity<java.util.Map<String, String>> continuar(
            @RequestHeader(name = "X-Customer-Token", required = false) String token,
            @Valid @RequestBody com.policalum.erp.application.dto.request.ContinuarChatRequest request) {
        verificarIdentidad(token, request.correo());
        return ResponseEntity.ok(java.util.Map.of("clave", chat.continuar(request.referencia(), request.correo(), request.telefono(), request.dispositivo())));
    }

    @GetMapping("/chat/{clave}")
    public ResponseEntity<HiloPublicoDTO> leerChat(
            @RequestHeader(name = "X-Customer-Token", required = false) String token, @PathVariable String clave) {
        cuentasCliente.exigir(token);
        return ResponseEntity.ok(chat.leerCliente(clave));
    }

    @PostMapping("/chat")
    public ResponseEntity<HiloPublicoDTO> escribirChat(
            @RequestHeader(name = "X-Customer-Token", required = false) String token,
            @Valid @RequestBody ChatClienteRequest request, HttpServletRequest http) {
        verificarIdentidad(token, request.correo());
        exigirCupo("chat:" + http.getRemoteAddr());
        return ResponseEntity.status(HttpStatus.CREATED).body(chat.enviarCliente(request));
    }

    @PostMapping("/chat/{clave}/leido")
    public ResponseEntity<Void> leerChatCliente(
            @RequestHeader(name = "X-Customer-Token", required = false) String token, @PathVariable String clave) {
        cuentasCliente.exigir(token);
        chat.marcarLeidoCliente(clave);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/chat/{clave}/escribiendo")
    public ResponseEntity<Void> presenciaChat(
            @RequestHeader(name = "X-Customer-Token", required = false) String token,
            @PathVariable String clave, @RequestBody(required = false) PresenciaChatRequest request) {
        cuentasCliente.exigir(token);
        chat.presenciaCliente(clave, request == null || request.activo() == null || request.activo());
        return ResponseEntity.noContent().build();
    }

    private void exigirCupo(String clave) {
        if (!limite.permitir(clave)) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "Demasiadas solicitudes. Intenta de nuevo en un minuto.");
        }
    }

    private void verificarIdentidad(String token, String correo) {
        var cuenta = cuentasCliente.exigir(token);
        if (correo == null || !correo.trim().equalsIgnoreCase(cuenta.getEmail())) {
            throw new org.springframework.security.access.AccessDeniedException("La identidad no coincide con la sesión");
        }
    }
}
