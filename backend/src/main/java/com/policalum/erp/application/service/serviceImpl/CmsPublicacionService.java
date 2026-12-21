package com.policalum.erp.application.service.serviceImpl;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.policalum.erp.application.dto.request.CmsBorradorRequest;
import com.policalum.erp.application.dto.response.CmsPublicacionResponse;
import com.policalum.erp.domain.model.CmsPublicacion;
import com.policalum.erp.exception.ResourceNotFoundException;
import com.policalum.erp.infrastructure.repository.CmsPublicacionRepository;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

@Service
@RequiredArgsConstructor
public class CmsPublicacionService {

    private final CmsPublicacionRepository publicaciones;
    private final CmsService cms;
    private final EnvioPushService push;
    private final ObjectMapper json = new ObjectMapper();

    @Transactional
    public CmsPublicacion guardarBorrador(CmsBorradorRequest request) {
        long version = publicaciones.findFirstByOrderByVersionDesc()
                .map(actual -> actual.getVersion() + 1)
                .orElse(1L);
        CmsPublicacion borrador = CmsPublicacion.builder()
                .id(UUID.randomUUID())
                .version(version)
                .estado("BORRADOR")
                .payload(serializar(request))
                .autor(usuarioActual())
                .createdAt(LocalDateTime.now())
                .build();
        return publicaciones.save(borrador);
    }

    @Transactional
    public CmsPublicacion publicar(UUID id) {
        CmsPublicacion borrador = publicaciones.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Borrador CMS no encontrado"));
        if (!"BORRADOR".equals(borrador.getEstado())) {
            throw new IllegalStateException("La versión ya fue publicada o retirada");
        }
        CmsBorradorRequest request = deserializar(borrador);
        cms.guardarAjustes(request.ajustes());
        cms.guardarHorario(request.horario());
        borrador.setEstado("PUBLICADO");
        borrador.setPublishedAt(LocalDateTime.now());
        CmsPublicacion publicado = publicaciones.save(borrador);
        notificarTrasCommit("Hay contenido nuevo publicado por POLICALUM. Abre el sitio para verlo.");
        return publicado;
    }

    @Transactional
    public CmsPublicacion revertir(UUID id) {
        CmsPublicacion origen = publicaciones.findById(id)
                .filter(item -> "PUBLICADO".equals(item.getEstado()))
                .orElseThrow(() -> new ResourceNotFoundException("Publicación CMS no encontrada"));
        CmsBorradorRequest request = deserializar(origen);
        long version = publicaciones.findFirstByOrderByVersionDesc()
                .map(actual -> actual.getVersion() + 1)
                .orElse(1L);
        CmsPublicacion nuevo = CmsPublicacion.builder()
                .id(UUID.randomUUID())
                .version(version)
                .estado("PUBLICADO")
                .payload(origen.getPayload())
                .autor(usuarioActual())
                .createdAt(LocalDateTime.now())
                .publishedAt(LocalDateTime.now())
                .revierteA(origen.getId())
                .build();
        cms.guardarAjustes(request.ajustes());
        cms.guardarHorario(request.horario());
        CmsPublicacion publicado = publicaciones.save(nuevo);
        notificarTrasCommit("Se restauró una versión anterior del sitio.");
        return publicado;
    }

    @Transactional(readOnly = true)
    public List<CmsPublicacionResponse> historial() {
        return publicaciones.findTop20ByOrderByVersionDesc().stream().map(this::respuesta).toList();
    }

    @Transactional(readOnly = true)
    public CmsBorradorRequest contenido(UUID id) {
        CmsPublicacion publicacion = publicaciones.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Versión CMS no encontrada"));
        return deserializar(publicacion);
    }

    private CmsPublicacionResponse respuesta(CmsPublicacion item) {
        return new CmsPublicacionResponse(item.getId(), item.getVersion(), item.getEstado(), item.getAutor(),
                item.getCreatedAt(), item.getPublishedAt(), item.getRevierteA());
    }

    private String serializar(CmsBorradorRequest request) {
        try {
            return json.writeValueAsString(request);
        } catch (JsonProcessingException ex) {
            throw new IllegalStateException("No se pudo guardar el borrador CMS", ex);
        }
    }

    private CmsBorradorRequest deserializar(CmsPublicacion publicacion) {
        try {
            return json.readValue(publicacion.getPayload(), CmsBorradorRequest.class);
        } catch (JsonProcessingException ex) {
            throw new IllegalStateException("La versión CMS está dañada", ex);
        }
    }

    private String usuarioActual() {
        var auth = SecurityContextHolder.getContext().getAuthentication();
        return auth == null ? "sistema" : auth.getName();
    }

    private void notificarTrasCommit(String detalle) {
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                push.enviarPublico("POLICALUM actualizado", detalle, "/");
            }
        });
    }
}
