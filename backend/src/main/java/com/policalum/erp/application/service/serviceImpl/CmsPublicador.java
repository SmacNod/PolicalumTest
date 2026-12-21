package com.policalum.erp.application.service.serviceImpl;

import java.io.IOException;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;
import com.policalum.erp.infrastructure.config.SoltarConexion;
import com.policalum.erp.domain.model.CmsEvento;
import com.policalum.erp.infrastructure.repository.CmsEventoRepository;
import java.time.LocalDateTime;
import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.Cache;
import org.springframework.cache.CacheManager;
import org.springframework.stereotype.Service;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

/** Invalida la caché del CMS y avisa al sitio abierto para que vuelva a leer. */
@Service
@RequiredArgsConstructor
public class CmsPublicador {

    private static final long TIMEOUT_MS = 15 * 60 * 1000L;
    private final CacheManager cacheManager;
    private final SoltarConexion soltarConexion;
    private final CmsEventoRepository eventos;
    private final CopyOnWriteArrayList<SseEmitter> emisores = new CopyOnWriteArrayList<>();
    private volatile long ultimoEventoLeido;

    @PostConstruct
    void iniciarCursorCompartido() {
        ultimoEventoLeido = eventos.findFirstByOrderByIdDesc().map(CmsEvento::getId).orElse(0L);
    }

    public SseEmitter suscribir() {
        SseEmitter emisor = new SseEmitter(TIMEOUT_MS);
        emisores.add(emisor);
        emisor.onCompletion(() -> emisores.remove(emisor));
        emisor.onTimeout(() -> emisores.remove(emisor));
        emisor.onError(error -> emisores.remove(emisor));
        try {
            emisor.send(SseEmitter.event().name("listo").data("ok"));
        } catch (IOException ex) {
            emisores.remove(emisor);
        }
        soltarConexion.ahora();
        return emisor;
    }

    public void publicar(String tipo) {
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    emitir(tipo);
                }
            });
            return;
        }
        emitir(tipo);
    }

    private void emitir(String tipo) {
        Cache cache = cacheManager.getCache("cms-publico");
        if (cache != null) cache.clear();
        CmsEvento guardado = eventos.save(CmsEvento.builder().tipo(tipo).createdAt(LocalDateTime.now()).build());
        if (guardado != null && guardado.getId() != null) ultimoEventoLeido = Math.max(ultimoEventoLeido, guardado.getId());
        emitirSse(tipo);
    }

    private void emitirSse(String tipo) {
        String carga = "{\"tipo\":\"" + tipo + "\"}";
        for (SseEmitter emisor : List.copyOf(emisores)) {
            try {
                emisor.send(SseEmitter.event().name("cms").data(carga));
            } catch (Exception ex) {
                emisores.remove(emisor);
            }
        }
    }

    @Scheduled(fixedDelay = 2000, initialDelay = 5000)
    public void propagarEventosCompartidos() {
        for (CmsEvento evento : eventos.findByIdGreaterThanOrderByIdAsc(ultimoEventoLeido)) {
            emitirSse(evento.getTipo());
            ultimoEventoLeido = evento.getId();
        }
    }

    @Scheduled(cron = "0 30 4 * * *")
    @org.springframework.transaction.annotation.Transactional
    public void limpiarEventosAntiguos() {
        eventos.deleteByCreatedAtBefore(LocalDateTime.now().minusDays(7));
    }
}
