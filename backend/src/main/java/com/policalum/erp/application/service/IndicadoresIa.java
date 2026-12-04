package com.policalum.erp.application.service;

import com.policalum.erp.domain.enums.*;
import com.policalum.erp.domain.model.*;
import com.policalum.erp.infrastructure.repository.*;
import jakarta.persistence.EntityManager;
import java.math.BigDecimal;
import java.time.*;
import java.util.*;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly=true)
public class IndicadoresIa {
    private final StockRepository stocks;
    private final DetalleCotizacionRepository detalles;
    private final CotizacionRepository cotizaciones;
    private final EntityManager em;
    private final org.springframework.jdbc.core.JdbcTemplate db;

    private String piezas(List<Stock> saldos) {
        var ids = saldos.stream().filter(s -> Boolean.TRUE.equals(s.getControlPiezas())).map(Stock::getId).toList();
        if (ids.isEmpty()) return "Sin conteo físico";
        var filas = new org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate(db).queryForList(
                "select factor,count(*) as cantidad from pieza where stock_id in (:ids) and estado='DISPONIBLE' group by factor order by factor desc limit 20",
                Map.of("ids",ids));
        return (ids.size()==saldos.size() ? "Conteo" : "Conteo parcial") + " · " +
                (filas.isEmpty() ? "sin piezas" : filas.stream().map(f -> f.get("cantidad")+" × "+f.get("factor"))
                        .collect(java.util.stream.Collectors.joining(", ")));
    }

    public Object simular(User u, UUID producto, BigDecimal demanda) {
        return stocks.findConSedeByProducto(producto,sede(u)).stream()
                .filter(s -> Boolean.TRUE.equals(s.getAlmacen().getActivo())).limit(30).map(s ->
                    Map.of("almacen",s.getAlmacen().getNombre(),"sede",s.getAlmacen().getSede().getNombre(),
                        "saldo_equivalente",s.getCantidad(),"saldo_simulado",s.getCantidad().subtract(demanda),
                        "reserva_creada",false,"piezas_por_factor",piezas(List.of(s)))).toList();
    }

    static UUID sede(User u) {
        if (u.getRol().getNombre() == RolNombre.ROLE_ADMIN) return null;
        if (u.getSede() == null || u.getSede().getId() == null) throw new AccessDeniedException("Sede requerida");
        return u.getSede().getId();
    }

    public Object menores(User u, boolean critico) {
        return stocks.menores(sede(u), critico, PageRequest.of(0, 20)).stream().map(s ->
            Map.of("producto",s.getProducto().getNombre(), "sede",s.getAlmacen().getSede().getNombre(),
                "almacen",s.getAlmacen().getNombre(), "saldo",s.getCantidad(),
                "minimo",Objects.toString(s.getStockMinimo(),"sin definir"))).toList();
    }

    public Object vencimientos(User u) {
        UUID sede = sede(u);
        var hoy = LocalDate.now(ZoneId.of("America/Lima"));
        return em.createQuery("""
            select c from Cotizacion c where c.estado in (:estados) and c.fechaVigencia between :hoy and :fin
            and (cast(:sede as string) is null or (c.sede.id=:sede and (c.user.id=:usuario
            or (c.canal=:web and c.estado=:pendiente)))) order by c.fechaVigencia, c.id
            """, Cotizacion.class).setParameter("estados", List.of(EstadoCotizacion.PENDIENTE,EstadoCotizacion.EMITIDA))
            .setParameter("hoy",hoy).setParameter("fin",hoy.plusDays(7)).setParameter("sede",sede)
            .setParameter("usuario",u.getId()).setParameter("web",CanalCotizacion.WEB)
            .setParameter("pendiente",EstadoCotizacion.PENDIENTE).setMaxResults(20).getResultList().stream()
            .map(c -> Map.of("id",c.getId(),"vence",c.getFechaVigencia().toString(),"estado",c.getEstado().name(),
                    "dias",java.time.temporal.ChronoUnit.DAYS.between(hoy,c.getFechaVigencia()),
                    "recomendacion",c.getEstado()==EstadoCotizacion.PENDIENTE ? "Solicitar revisión administrativa" : "Revisar seguimiento antes del vencimiento")).toList();
    }

    public Object frecuentes(User u) {
        UUID sede = sede(u);
        return em.createQuery("""
            select v.cliente.nombre,count(v),max(v.createdAt) from Venta v
            where v.estado=:estado and v.cliente is not null and v.createdAt>=:desde
            and (cast(:sede as string) is null or (v.sede.id=:sede and v.user.id=:usuario))
            group by v.cliente.id,v.cliente.nombre having count(v)>=2 order by count(v) desc
            """, Object[].class).setParameter("estado",EstadoVenta.COMPLETADA).setParameter("sede",sede)
            .setParameter("usuario",u.getId()).setParameter("desde",LocalDateTime.now().minusDays(90))
            .setMaxResults(10).getResultList().stream().map(r -> Map.of("cliente",r[0],"compras_90_dias",r[1],
                    "ultima",r[2].toString(),"sugerencia","Revisar necesidades de reposición en el ERP")).toList();
    }

    public Object cobertura(User u, UUID id) {
        UUID sede = sede(u);
        var c = cotizaciones.findById(id).orElseThrow(() -> new AccessDeniedException("Sin acceso"));
        if (sede != null && (!sede.equals(c.getSede().getId()) || (!u.getId().equals(c.getUser().getId())
                && !(c.getCanal()==CanalCotizacion.WEB && c.getEstado()==EstadoCotizacion.PENDIENTE))))
            throw new AccessDeniedException("Sin acceso");
        var lineas = detalles.findByCotizacion_Id(id);
        if (lineas.size()>40) return "Revisar en el módulo de cotizaciones, más de 40 líneas";
        Map<UUID, BigDecimal> demanda = new LinkedHashMap<>();
        Map<UUID, String> nombres = new HashMap<>();
        for (var d : lineas) {
            if (d.getProducto()==null) continue;
            UUID p = d.getProducto().getId();
            nombres.put(p,d.getProducto().getNombre());
            demanda.merge(p,Equivalencia.actual(d.getProducto(),d.getFraccion(),d.getCantidad(),d.getId()).base(),BigDecimal::add);
        }
        return demanda.entrySet().stream().map(e -> {
            var saldos = stocks.findConSedeByProducto(e.getKey(),c.getSede().getId()).stream()
                    .filter(s -> Boolean.TRUE.equals(s.getAlmacen().getActivo()))
                    .toList();
            var saldo = saldos.stream().map(Stock::getCantidad).reduce(BigDecimal.ZERO,BigDecimal::add);
            return Map.of("producto",nombres.get(e.getKey()),"saldo_equivalente",saldo,"demanda_potencial",e.getValue(),
                    "piezas_por_factor",piezas(saldos),"faltante_equivalente",e.getValue().subtract(saldo).max(BigDecimal.ZERO),
                    "alcance","Simulación con factores actuales, sin reservar. Verificar piezas y almacenes antes del despacho.");
        }).toList();
    }
}
