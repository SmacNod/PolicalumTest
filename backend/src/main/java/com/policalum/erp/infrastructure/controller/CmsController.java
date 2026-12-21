package com.policalum.erp.infrastructure.controller;

import com.policalum.erp.application.dto.request.CmsAjusteRequestDTO;
import com.policalum.erp.application.dto.request.CmsBorradorRequest;
import com.policalum.erp.application.dto.request.HorarioOperativoRequestDTO;
import com.policalum.erp.application.dto.request.OfertaManualRequestDTO;
import com.policalum.erp.application.dto.request.ProyectoPortafolioRequestDTO;
import com.policalum.erp.application.dto.response.CmsPublicoDTO;
import com.policalum.erp.application.dto.response.EmpresaSitioDTO;
import com.policalum.erp.application.dto.response.CmsPublicacionResponse;
import com.policalum.erp.application.dto.response.ProyectoPortafolioResponseDTO;
import com.policalum.erp.application.service.serviceImpl.CmsMedioService;
import com.policalum.erp.application.service.serviceImpl.CmsPublicador;
import com.policalum.erp.application.service.serviceImpl.CmsPublicacionService;
import com.policalum.erp.application.service.serviceImpl.CmsService;
import com.policalum.erp.application.service.serviceImpl.PortafolioService;
import jakarta.validation.Valid;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.http.MediaType;
import org.springframework.http.CacheControl;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

@RestController
@RequiredArgsConstructor
public class CmsController {

    private final CmsService cms;
    private final CmsMedioService medios;
    private final CmsPublicador publicador;
    private final PortafolioService portafolio;
    private final CmsPublicacionService publicaciones;

    @GetMapping("/api/v1/cms/settings")
    @PreAuthorize("hasRole('ADMIN') and @rolePermissionGuard.permite(authentication, 'sitio_web', 'leer')")
    public CmsPublicoDTO leerAjustes() {
        return cms.actual();
    }

    @GetMapping("/api/v1/cms/empresa")
    @PreAuthorize("hasRole('ADMIN') and @rolePermissionGuard.permite(authentication, 'sitio_web', 'leer')")
    public EmpresaSitioDTO empresaSitio() {
        return cms.empresaSitio();
    }

    @PutMapping("/api/v1/cms/settings")
    @PreAuthorize("hasRole('ADMIN') and @rolePermissionGuard.permite(authentication, 'sitio_web', 'configurar')")
    public CmsPublicoDTO guardarAjustes(@Valid @RequestBody CmsAjusteRequestDTO request) {
        return cms.guardarAjustes(request);
    }

    @PostMapping("/api/v1/cms/borradores")
    @PreAuthorize("hasRole('ADMIN') and @rolePermissionGuard.permite(authentication, 'sitio_web', 'configurar')")
    public ResponseEntity<CmsPublicacionResponse> guardarBorrador(@Valid @RequestBody CmsBorradorRequest request) {
        return ResponseEntity.ok(respuesta(publicaciones.guardarBorrador(request)));
    }

    @GetMapping("/api/v1/cms/publicaciones")
    @PreAuthorize("hasRole('ADMIN') and @rolePermissionGuard.permite(authentication, 'sitio_web', 'leer')")
    public List<CmsPublicacionResponse> historialCms() {
        return publicaciones.historial();
    }

    @GetMapping("/api/v1/cms/publicaciones/{id}")
    @PreAuthorize("hasRole('ADMIN') and @rolePermissionGuard.permite(authentication, 'sitio_web', 'leer')")
    public CmsBorradorRequest contenidoCms(@PathVariable UUID id) {
        return publicaciones.contenido(id);
    }

    @PostMapping("/api/v1/cms/publicaciones/{id}/publicar")
    @PreAuthorize("hasRole('ADMIN') and @rolePermissionGuard.permite(authentication, 'sitio_web', 'configurar')")
    public CmsPublicacionResponse publicarCms(@PathVariable UUID id) {
        return respuesta(publicaciones.publicar(id));
    }

    @PostMapping("/api/v1/cms/publicaciones/{id}/revertir")
    @PreAuthorize("hasRole('ADMIN') and @rolePermissionGuard.permite(authentication, 'sitio_web', 'configurar')")
    public CmsPublicacionResponse revertirCms(@PathVariable UUID id) {
        return respuesta(publicaciones.revertir(id));
    }

    @PostMapping(value = "/api/v1/cms/medios", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('ADMIN') and @rolePermissionGuard.permite(authentication, 'sitio_web', 'configurar')")
    public Map<String, String> subirMedio(@RequestParam("archivo") MultipartFile archivo) {
        return Map.of("ruta", medios.guardar(archivo));
    }

    @PutMapping("/api/v1/cms/horario")
    @PreAuthorize("hasRole('ADMIN') and @rolePermissionGuard.permite(authentication, 'sitio_web', 'configurar')")
    public CmsPublicoDTO guardarHorario(@Valid @RequestBody HorarioOperativoRequestDTO request) {
        return cms.guardarHorario(request);
    }

    @PostMapping("/api/v1/cms/ofertas/sincronizar")
    @PreAuthorize("hasRole('ADMIN') and @rolePermissionGuard.permite(authentication, 'sitio_web', 'gestionar_catalogo') and @rolePermissionGuard.permite(authentication, 'productos', 'editar')")
    public Map<String, Integer> sincronizarOfertas() {
        return Map.of("marcados", cms.sincronizarOfertas());
    }

    @PutMapping("/api/v1/cms/productos/{id}/oferta")
    @PreAuthorize("hasRole('ADMIN') and @rolePermissionGuard.permite(authentication, 'sitio_web', 'gestionar_catalogo') and @rolePermissionGuard.permite(authentication, 'productos', 'editar')")
    public ResponseEntity<Void> marcarOferta(@PathVariable UUID id, @Valid @RequestBody OfertaManualRequestDTO request) {
        cms.marcarOferta(id, request);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/api/v1/cms/proyectos")
    @PreAuthorize("hasRole('ADMIN') and @rolePermissionGuard.permite(authentication, 'sitio_web', 'leer')")
    public List<ProyectoPortafolioResponseDTO> proyectos() {
        return portafolio.listar();
    }

    @PostMapping("/api/v1/cms/proyectos")
    @PreAuthorize("hasRole('ADMIN') and @rolePermissionGuard.permite(authentication, 'sitio_web', 'gestionar_portafolio')")
    public ResponseEntity<ProyectoPortafolioResponseDTO> crearProyecto(@Valid @RequestBody ProyectoPortafolioRequestDTO request) {
        return ResponseEntity.status(201).body(portafolio.crear(request));
    }

    @PutMapping("/api/v1/cms/proyectos/{id}")
    @PreAuthorize("hasRole('ADMIN') and @rolePermissionGuard.permite(authentication, 'sitio_web', 'gestionar_portafolio')")
    public ProyectoPortafolioResponseDTO actualizarProyecto(@PathVariable UUID id, @Valid @RequestBody ProyectoPortafolioRequestDTO request) {
        return portafolio.actualizar(id, request);
    }

    @DeleteMapping("/api/v1/cms/proyectos/{id}")
    @PreAuthorize("hasRole('ADMIN') and @rolePermissionGuard.permite(authentication, 'sitio_web', 'gestionar_portafolio')")
    public ResponseEntity<Void> eliminarProyecto(@PathVariable UUID id) {
        portafolio.eliminar(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/api/v1/public/cms")
    public ResponseEntity<Object> publico(WebRequest request) {
        CmsPublicoDTO paquete = cms.publico();
        String contenido = paquete.toString();
        String revision = "\"" + sha256(contenido) + "\"";
        if (request.checkNotModified(revision)) {
            return ResponseEntity.status(304)
                    .cacheControl(CacheControl.noCache())
                    .eTag(revision.substring(1, revision.length() - 1))
                    .build();
        }
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noCache())
                .eTag(revision.substring(1, revision.length() - 1))
                .body(paquete.conRevision(revision.substring(1, revision.length() - 1)));
    }

    @GetMapping("/api/v1/public/cms/eventos")
    public SseEmitter eventos() {
        return publicador.suscribir();
    }

    private static String sha256(String contenido) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(contenido.getBytes(StandardCharsets.UTF_8));
            StringBuilder revision = new StringBuilder(digest.length * 2);
            for (byte valor : digest) revision.append(String.format("%02x", valor));
            return revision.toString();
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 no está disponible", ex);
        }
    }

    private static CmsPublicacionResponse respuesta(com.policalum.erp.domain.model.CmsPublicacion item) {
        return new CmsPublicacionResponse(item.getId(), item.getVersion(), item.getEstado(), item.getAutor(),
                item.getCreatedAt(), item.getPublishedAt(), item.getRevierteA());
    }
}
