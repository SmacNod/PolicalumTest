package com.policalum.erp.application.service.serviceImpl;

import com.policalum.erp.application.dto.response.NotificacionResponseDTO;
import com.policalum.erp.domain.model.Notificacion;
import com.policalum.erp.domain.model.Stock;
import com.policalum.erp.exception.ResourceNotFoundException;
import com.policalum.erp.infrastructure.repository.NotificacionRepository;
import com.policalum.erp.infrastructure.repository.StockRepository;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import com.policalum.erp.domain.model.*;
import com.policalum.erp.domain.enums.RolNombre;
import com.policalum.erp.infrastructure.repository.*;
import com.policalum.erp.infrastructure.security.RolePermissionGuard;
import org.springframework.security.core.context.SecurityContextHolder;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

@Service
@RequiredArgsConstructor
public class NotificacionServiceImpl {

    private static final int DIAS_CONSERVACION = 30;

    private final NotificacionRepository notificacionRepository;
    private final StockRepository stockRepository;
    private final CanalWebNotificador notificador;

    private final UserRepository usuarios;
    private final LecturaAvisoRepository lecturas;
    private final RolePermissionGuard permisos;

    private User actual() {
        var auth = SecurityContextHolder.getContext().getAuthentication();
        return usuarios.findByEmailAndActivoTrue(auth.getName()).orElseThrow(() ->
                new org.springframework.security.access.AccessDeniedException("Sesión inactiva"));
    }

    static boolean visible(Notificacion n, User u, boolean stock, boolean cotizaciones, boolean mensajes) {
        if (u.getRol().getNombre()==RolNombre.ROLE_ADMIN) return true;
        if (n.getTipo().startsWith("STOCK_") || n.getTipo().equals("COTIZACION_WEB")) {
            return n.getSedeId()!=null && u.getSede()!=null && n.getSedeId().equals(u.getSede().getId())
                    && (n.getTipo().startsWith("STOCK_") ? stock : cotizaciones);
        }
        return mensajes && java.util.Set.of("MENSAJE_WEB","RECLAMO_WEB","COMPRA_WHATSAPP").contains(n.getTipo());
    }

    private List<Notificacion> autorizadas(User u) {
        var auth = SecurityContextHolder.getContext().getAuthentication();
        boolean stock = permisos.permite(auth,"inventario","leer");
        boolean cot = permisos.permite(auth,"cotizaciones","leer");
        boolean mensajes = permisos.permite(auth,"mensajes_web","leer");
        return notificacionRepository.findAllByOrderByCreatedAtDesc().stream()
                .filter(n -> visible(n,u,stock,cot,mensajes)).toList();
    }

    @Transactional(readOnly=true)
    public List<NotificacionResponseDTO> listar() {
        User u = actual();
        var avisos = autorizadas(u);
        if (avisos.isEmpty()) return List.of();
        var porId = lecturas.findByUsuarioIdAndAvisoIdIn(u.getId(),avisos.stream().map(Notificacion::getId).toList())
                .stream().collect(java.util.stream.Collectors.toMap(LecturaAviso::getAvisoId,l->l));
        return avisos.stream().map(n -> dto(n,porId.get(n.getId()))).toList();
    }

    private NotificacionResponseDTO marcar(UUID id, boolean archivar) {
        var u = actual();
        var n = autorizadas(u).stream().filter(a -> a.getId().equals(id)).findFirst()
                .orElseThrow(() -> new ResourceNotFoundException("Notificación no encontrada"));
        lecturas.marcar(UUID.randomUUID(),id,u.getId(),archivar);
        return dto(n,lecturas.findByUsuarioIdAndAvisoIdIn(u.getId(),List.of(id)).get(0));
    }
    @Transactional public NotificacionResponseDTO marcarLeida(UUID id) { return marcar(id,false); }
    @Transactional public NotificacionResponseDTO archivar(UUID id) { return marcar(id,true); }

    @Transactional
    public int marcarTodasLeidas() {
        UUID usuario = actual().getId();
        var pendientes = listar().stream().filter(n -> !n.leida() && !n.eliminada()).toList();
        for (var n : pendientes) lecturas.marcar(UUID.randomUUID(),n.id(),usuario,false);
        return pendientes.size();
    }

    @Transactional
    @Scheduled(cron = "0 20 3 * * *")
    public int purgarVencidas() {
        int total = (int) notificacionRepository.deleteByCreatedAtBefore(LocalDateTime.now().minusDays(DIAS_CONSERVACION));
        lecturas.limpiarHuerfanas();
        return total;
    }

    @Transactional
    @Scheduled(fixedDelay = 120_000, initialDelay = 15_000)
    public int sincronizarStock() {
        int creadas = 0;
        for (Stock stock : stockRepository.alertasDeStock()) {
            boolean critico = stock.getCantidad() == null || stock.getCantidad().compareTo(BigDecimal.ZERO) <= 0;
            String nivel = critico ? "CRITICO" : "MINIMO";
            String clave = "STOCK:" + stock.getProducto().getId() + ":" + stock.getAlmacen().getId() + ":" + nivel;
            if (notificacionRepository.findByClave(clave).isPresent()) continue;
            String nombre = stock.getProducto().getNombre();
            String almacen = stock.getAlmacen().getNombre();
            Notificacion aviso = Notificacion.builder()
                    .clave(clave).sedeId(stock.getAlmacen().getSede().getId())
                    .tipo(critico ? "STOCK_CRITICO" : "STOCK_MINIMO")
                    .titulo(critico ? "Stock crítico" : "Stock bajo el mínimo")
                    .detalle(nombre + " en " + almacen + ": " + stock.getCantidad() + " (mínimo " + stock.getStockMinimo() + ")")
                    .ruta("/modules/stock?tab=bajo")
                    .leida(false)
                    .eliminada(false)
                    .build();
            notificacionRepository.save(aviso);
            creadas++;
        }
        if (creadas>0) TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override public void afterCommit() { notificador.refrescar(); }
        });
        return creadas;
    }

    private NotificacionResponseDTO dto(Notificacion aviso, LecturaAviso recibo) {
        return new NotificacionResponseDTO(aviso.getId(), aviso.getTipo(), aviso.getTitulo(), aviso.getDetalle(),
                aviso.getRuta(), recibo != null || aviso.isLeida(), aviso.isEliminada() || recibo != null && recibo.isArchivada(), aviso.getCreatedAt());
    }
}
