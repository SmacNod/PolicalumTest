package com.policalum.erp.application.service;

import com.github.benmanes.caffeine.cache.*;
import com.policalum.erp.domain.enums.*;
import com.policalum.erp.domain.model.*;
import com.policalum.erp.infrastructure.repository.*;
import java.math.*;
import java.time.Duration;
import java.util.*;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class PiezasService {
    private final StockRepository stocks;
    private final UserRepository usuarios;
    private final JdbcTemplate db;
    public record Medida(BigDecimal largo, BigDecimal ancho) {
        public Medida {
            if (largo==null || ancho==null || largo.signum()<=0 || ancho.signum()<=0)
                throw new IllegalArgumentException("Dimensiones positivas requeridas");
            Equivalencia.exacto(largo);
            Equivalencia.exacto(ancho);
        }
        BigDecimal factor(Medida base) {
            if (largo.compareTo(base.largo)>0 || ancho.compareTo(base.ancho)>0)
                throw new IllegalArgumentException("Pieza fuera de formato");
            try {
                var f = largo.multiply(ancho).divide(base.largo.multiply(base.ancho),4,RoundingMode.UNNECESSARY);
                if (f.signum()>0) return f;
            } catch (ArithmeticException ignored) {}
            throw new IllegalArgumentException("El corte no es representable en el Kardex");
        }
        List<Medida> cortar(boolean transversal, BigDecimal posicion) {
            if (posicion==null) throw new IllegalArgumentException("Falta la medida del corte");
            return transversal ? List.of(new Medida(largo,posicion),new Medida(largo,ancho.subtract(posicion))) :
                    List.of(new Medida(posicion,ancho),new Medida(largo.subtract(posicion),ancho));
        }
    }
    public record Solicitud(UUID producto, UUID almacen, Medida formato, String unidad, List<Medida> conteo,
                            UUID pieza, boolean transversal, BigDecimal posicion) {}
    public record Vista(UUID id, UUID autor, Solicitud solicitud, List<Medida> resultado, BigDecimal saldo) {}
    private final Cache<UUID,Vista> vistas = Caffeine.newBuilder().maximumSize(300).expireAfterWrite(Duration.ofMinutes(10)).build();

    private User usuario(Authentication a) {
        return usuarios.findByEmailAndActivoTrue(a.getName()).orElseThrow(() -> new AccessDeniedException("Usuario inactivo"));
    }
    private Stock saldo(UUID producto,UUID almacen,User u) {
        var s=stocks.findParaActualizar(almacen,producto).orElseThrow(() -> new IllegalArgumentException("Falta saldo de almacén"));
        UUID sede=IndicadoresIa.sede(u);
        if (sede!=null && !sede.equals(s.getAlmacen().getSede().getId())) throw new AccessDeniedException("Otra sede");
        return s;
    }
    @Transactional
    public Object disponibles(UUID producto,UUID almacen,Authentication a) {
        var s=saldo(producto,almacen,usuario(a));
        return db.queryForList("""
            select p.id,p.largo,p.ancho,p.factor,f.unidad,p.padre from pieza p join pieza_formato f on p.stock_id=f.stock_id
            where p.stock_id=? and p.estado='DISPONIBLE' order by p.factor desc,p.id
            """,s.getId());
    }
    private Medida formato(UUID stock) {
        return db.queryForObject("select largo,ancho from pieza_formato where stock_id=?",
                (r,n)->new Medida(r.getBigDecimal(1),r.getBigDecimal(2)),stock);
    }
    private List<Medida> validar(Solicitud r, Stock s) {
        if (r.pieza()==null) {
            if (Boolean.TRUE.equals(s.getControlPiezas()) || r.formato()==null || r.conteo()==null || r.conteo().size()>1000
                    || r.unidad()==null || !Set.of("mm","cm","m").contains(r.unidad()) || r.conteo().stream().anyMatch(Objects::isNull))
                throw new IllegalArgumentException("Revisar formato y conteo inicial");
            var suma=r.conteo().stream().map(m->m.factor(r.formato())).reduce(BigDecimal.ZERO,BigDecimal::add);
            if (suma.compareTo(s.getCantidad())!=0) throw new IllegalStateException("El conteo físico no cuadra con el saldo");
            return List.copyOf(r.conteo());
        }
        var origen=db.query("select largo,ancho from pieza where id=? and stock_id=? and estado='DISPONIBLE' for update",
                (rs,n)->new Medida(rs.getBigDecimal(1),rs.getBigDecimal(2)),r.pieza(),s.getId()).stream().findFirst()
                .orElseThrow(()->new IllegalStateException("Pieza no disponible"));
        var partes=origen.cortar(r.transversal(),r.posicion());
        var base=formato(s.getId());
        partes.forEach(p->p.factor(base));
        return partes;
    }
    @Transactional
    public Vista preparar(Solicitud r,Authentication a) {
        var u=usuario(a);
        if (u.getRol().getNombre()!=RolNombre.ROLE_ADMIN) throw new AccessDeniedException("Solo administración");
        var s=saldo(r.producto(),r.almacen(),u);
        var vista=new Vista(UUID.randomUUID(),u.getId(),r,validar(r,s),s.getCantidad());
        vistas.put(vista.id(),vista);
        return vista;
    }
    @Transactional
    public void confirmar(UUID id,Authentication a) {
        var u=usuario(a);
        var v=vistas.getIfPresent(id);
        if (v==null || !v.autor().equals(u.getId()) || u.getRol().getNombre()!=RolNombre.ROLE_ADMIN)
            throw new AccessDeniedException("Vista no disponible");
        var r=v.solicitud();
        var s=saldo(r.producto(),r.almacen(),u);
        if (!validar(r,s).equals(v.resultado()) || v.saldo().compareTo(s.getCantidad())!=0 || !vistas.asMap().remove(id,v))
            throw new IllegalStateException("Revisar nuevamente el saldo");
        if (r.pieza()==null) {
            db.update("insert into pieza_formato values(?,?,?,?)",s.getId(),r.formato().largo(),r.formato().ancho(),r.unidad());
            s.setControlPiezas(true);
        } else {
            db.update("update pieza set estado='CORTADA' where id=?",r.pieza());
            evento(r.pieza(),id,null,u.getId(),"CORTE");
        }
        var base=formato(s.getId());
        for (var m:v.resultado()) crear(s.getId(),r.pieza(),m,m.factor(base),id,null,u.getId(),r.pieza()==null?"CONTEO":"RETAZO");
        verificar(s);
    }
    private void crear(UUID stock,UUID padre,Medida m,BigDecimal factor,UUID op,UUID mov,UUID autor,String tipo) {
        var id=UUID.randomUUID();
        db.update("insert into pieza(id,stock_id,padre,largo,ancho,factor,estado) values(?,?,?,?,?,?,'DISPONIBLE')",
                id,stock,padre,m.largo(),m.ancho(),factor);
        evento(id,op,mov,autor,tipo);
    }
    private void evento(UUID pieza,UUID op,UUID mov,UUID autor,String tipo) {
        db.update("insert into pieza_evento(id,pieza_id,operacion,movimiento,autor,tipo) values(?,?,?,?,?,?)",
                UUID.randomUUID(),pieza,op,mov,autor,tipo);
    }
    private void verificar(Stock s) {
        var suma=db.queryForObject("select coalesce(sum(factor),0) from pieza where stock_id=? and estado='DISPONIBLE'",BigDecimal.class,s.getId());
        if (s.getCantidad().compareTo(suma)!=0) throw new IllegalStateException("Diferencia entre piezas y saldo");
    }
    public void exigirMismoFormato(UUID a, UUID b) {
        if (!Boolean.TRUE.equals(db.queryForObject("""
            select exists(select 1 from pieza_formato a join pieza_formato b
            on a.largo=b.largo and a.ancho=b.ancho and a.unidad=b.unidad
            where a.stock_id=? and b.stock_id=?)
            """,Boolean.class,a,b))) throw new IllegalStateException("Los formatos físicos de los almacenes no coinciden");
    }

    static int cantidad(Equivalencia e) {
        if (e==null || e.comercial().stripTrailingZeros().scale()>0 || e.comercial().compareTo(BigDecimal.valueOf(1000))>0)
            throw new IllegalArgumentException("Seleccione piezas individuales o realice el corte antes de moverlas");
        return e.comercial().intValueExact();
    }
    /** Se llama exclusivamente dentro de la transacción de Kardex, bajo el bloqueo del saldo. */
    public void aplicar(Stock s,KardexMovimiento m,Equivalencia e) {
        int n=cantidad(e);
        var stock=s.getId();
        var mov=m.getId();
        var autor=m.getUser().getId();
        boolean retorno=m.getTipoReferencia()==TipoReferencia.DEVOLUCION;
        boolean traslado=m.getTipoReferencia()==TipoReferencia.TRANSFERENCIA;
        if (traslado && m.getTipoMovimiento()==TipoMovimiento.ENTRADA) {
            var ids=db.queryForList("select id from pieza where referencia=? and estado='EN_TRANSITO' for update",
                    UUID.class,m.getReferenciaId());
            if (ids.size()!=n) throw new IllegalStateException("Las piezas transferidas no cuadran");
            for (UUID id:ids) {
                db.update("update pieza set stock_id=?,estado='DISPONIBLE' where id=?",stock,id);
                evento(id,mov,mov,autor,"RECEPCION");
            }
        } else if (m.getTipoMovimiento()==TipoMovimiento.ENTRADA && !retorno) {
            if (e.factor().compareTo(BigDecimal.ONE)!=0)
                throw new IllegalStateException("Una entrada fraccionada requiere dimensiones verificadas");
            var base=formato(stock);
            for(int i=0;i<n;i++) crear(stock,null,base,BigDecimal.ONE,mov,mov,autor,"ENTRADA");
        } else {
            boolean merma=m.getTipoReferencia()==TipoReferencia.MERMA && e.detalleId()!=null;
            String filtro=retorno ? " and detalle=? and estado='CONSUMIDA'" : " and estado='DISPONIBLE'";
            if (merma) filtro+=" and referencia=?";
            var args=new ArrayList<Object>(List.of(stock,e.factor()));
            if (retorno) {
                if (e.detalleId()==null) throw new IllegalStateException("Sin trazabilidad física de la venta");
                args.add(e.detalleId());
            }
            if (merma) args.add(m.getReferenciaId());
            args.add(n);
            var ids=db.queryForList("select id from pieza where stock_id=? and factor=?"+filtro+" order by id limit ? for update",
                    UUID.class,args.toArray());
            if (ids.size()!=n) throw new IllegalStateException("No hay suficientes piezas de la presentación solicitada");
            for(var id:ids) {
                db.update("update pieza set estado=?,detalle=?,referencia=? where id=?",traslado?"EN_TRANSITO":retorno?"DISPONIBLE":merma?"MERMA":"CONSUMIDA",
                        e.detalleId(),m.getReferenciaId(),id);
                evento(id,mov,mov,autor,m.getTipoReferencia().name());
            }
        }
        verificar(s);
    }
}
