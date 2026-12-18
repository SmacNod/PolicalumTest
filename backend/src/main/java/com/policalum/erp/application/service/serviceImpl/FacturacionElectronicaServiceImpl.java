package com.policalum.erp.application.service.serviceImpl;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.policalum.erp.application.dto.response.FacturacionElectronicaPanelDTO;
import com.policalum.erp.application.dto.response.FacturacionElectronicaPanelDTO.*;
import com.policalum.erp.application.service.FacturacionElectronicaService;
import com.policalum.erp.application.service.SunatFacturacionClient;
import com.policalum.erp.application.service.SunatFacturacionClient.*;
import com.policalum.erp.domain.enums.RolNombre;
import com.policalum.erp.domain.enums.EstadoVenta;
import com.policalum.erp.domain.enums.TipoComprobante;
import com.policalum.erp.domain.model.DetalleVenta;
import com.policalum.erp.domain.model.User;
import com.policalum.erp.domain.model.Venta;
import com.policalum.erp.exception.ResourceNotFoundException;
import com.policalum.erp.infrastructure.repository.DetalleVentaRepository;
import com.policalum.erp.infrastructure.repository.SedeRepository;
import com.policalum.erp.infrastructure.repository.UserRepository;
import com.policalum.erp.infrastructure.repository.VentaRepository;
import org.springframework.data.domain.PageRequest;
import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;
import java.math.BigDecimal;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.server.ResponseStatusException;

@Service
@RequiredArgsConstructor
public class FacturacionElectronicaServiceImpl implements FacturacionElectronicaService {
    private static final ObjectMapper JSON = new ObjectMapper();
    private static final String CAMPO_SEDE = " WHERE sede_id = ?";
    private static final Totales SIN_DOCUMENTOS = new Totales(0, 0, 0, 0, 0, 0);

    private final JdbcTemplate jdbc;
    private final EntityManager entidades;
    private final TransactionTemplate transaccion;
    private final DetalleVentaRepository detalles;
    private final SedeRepository sedes;
    private final UserRepository usuarios;
    private final VentaRepository ventaRepository;
    private final SunatFacturacionClient proveedor;

    @Override
    @Transactional(readOnly = true)
    public FacturacionElectronicaPanelDTO panel(String email, UUID sedeId) {
        Acceso acceso = acceso(email);
        UUID filtro = acceso.filtroSede(sedeId);
        ResumenLocal resumenLocal = resumenLocal(filtro);
        var emisores = proveedor.emisores().entrySet().stream()
                .filter(entry -> filtro == null || filtro.equals(entry.getKey()))
                .map(entry -> sedes.findById(entry.getKey()).map(sede -> new EmisorSede(
                        sede.getId(), sede.getNombre(), entry.getValue().ruc(), entry.getValue().razonSocial())))
                .flatMap(java.util.Optional::stream)
                .sorted(java.util.Comparator.comparing(EmisorSede::sede))
                .toList();
        if (emisores.isEmpty()) {
            return new FacturacionElectronicaPanelDTO(false, "Piloto fiscal deshabilitado para esta sede.",
                    List.of(), SIN_DOCUMENTOS, List.of(), List.of(), resumenLocal);
        }
        var ids = emisores.stream().map(EmisorSede::sedeId).toList();
        var marcadores = String.join(",", java.util.Collections.nCopies(ids.size(), "?"));
        var alcance = " WHERE sede_id IN (" + marcadores + ")";
        Object[] param = ids.toArray();
        Totales totales = jdbc.queryForObject("""
                SELECT count(*) FILTER (WHERE tipo = 'FACTURA'), count(*) FILTER (WHERE tipo = 'BOLETA'),
                       count(*) FILTER (WHERE estado = 'ACEPTADO'), count(*) FILTER (WHERE estado = 'CON_OBSERVACION'),
                       count(*) FILTER (WHERE estado = 'RECHAZADO'), count(*) FILTER (WHERE estado = 'INCIERTO')
                FROM facturacion_piloto
                """ + alcance, (rs, i) -> new Totales(rs.getLong(1), rs.getLong(2), rs.getLong(3),
                        rs.getLong(4), rs.getLong(5), rs.getLong(6)), param);
        var historial = jdbc.query("SELECT * FROM facturacion_piloto" + alcance + " ORDER BY creado_en DESC, id LIMIT 20",
                (rs, i) -> registro(rs).vista(), param);
        var ventas = filtro == null ? List.<VentaCandidata>of() : jdbc.query("""
                SELECT v.id, coalesce(v.ticket_registro, v.serie_correlativo, v.id::text), v.tipo_comprobante, v.total
                FROM ventas v
                WHERE v.sede_id = ? AND v.estado = 'COMPLETADA' AND v.tipo_comprobante IN ('FACTURA', 'BOLETA')
                  AND NOT EXISTS (SELECT 1 FROM facturacion_piloto f WHERE f.venta_id = v.id)
                ORDER BY v.created_at DESC NULLS LAST, v.id LIMIT 20
                """, (rs, i) -> new VentaCandidata(rs.getObject(1, UUID.class), rs.getString(2),
                        rs.getString(3), rs.getBigDecimal(4)), filtro);
        return new FacturacionElectronicaPanelDTO(true, "Modo de prueba. Los documentos son simulados.",
                emisores, totales, historial, ventas, resumenLocal);
    }

    private ResumenLocal resumenLocal(UUID sedeId) {
        var historial = ventaRepository.recientesParaSunat(sedeId, PageRequest.of(0, 20)).stream()
                .map(FacturacionElectronicaServiceImpl::comprobanteLocal).toList();
        return new ResumenLocal(historial, ultimoLocal(sedeId, TipoComprobante.FACTURA),
                ultimoLocal(sedeId, TipoComprobante.BOLETA));
    }

    private ComprobanteLocal ultimoLocal(UUID sedeId, TipoComprobante tipo) {
        return ventaRepository.recientesPorTipoParaSunat(sedeId, tipo, PageRequest.of(0, 1)).stream()
                .findFirst().map(FacturacionElectronicaServiceImpl::comprobanteLocal).orElse(null);
    }

    private static ComprobanteLocal comprobanteLocal(Venta venta) {
        String estado = venta.getEstado() == EstadoVenta.ANULADA ? "ANULADO" : "LOCAL";
        return new ComprobanteLocal(venta.getSerieCorrelativo(), venta.getTipoComprobante(),
                venta.getCreatedAt(), estado, venta.getTotal());
    }

    @Override
    public Comprobante emitir(String email, UUID ventaId, Escenario escenario) {
        exigirPiloto();
        Preparacion preparado = transaccion.execute(status -> preparar(email, ventaId, escenario));
        Registro registro = preparado.registro();
        if (!preparado.nuevo()) return registro.vista();
        // La identidad y el estado incierto ya están confirmados en la BD cuando se llama al proveedor.
        return resolver(registro, proveedor.emitir(registro.solicitud()));
    }

    private Preparacion preparar(String email, UUID ventaId, Escenario escenario) {
        Acceso acceso = acceso(email);
        Venta venta = entidades.find(Venta.class, ventaId, LockModeType.PESSIMISTIC_WRITE);
        if (venta == null) throw new ResourceNotFoundException("Venta no encontrada");
        UUID sedeId = acceso.filtroSede(venta.getSede().getId());
        var emisor = proveedor.emisores().get(sedeId);
        if (emisor == null) throw new ResponseStatusException(HttpStatus.CONFLICT, "La sede no tiene un emisor de prueba configurado.");
        var existentes = jdbc.query("SELECT * FROM facturacion_piloto WHERE venta_id = ?", (rs, i) -> registro(rs), ventaId);
        if (!existentes.isEmpty()) return new Preparacion(existentes.get(0), false);
        TipoComprobante tipo = venta.getTipoComprobante();
        if (venta.getEstado() != EstadoVenta.COMPLETADA || tipo != TipoComprobante.FACTURA && tipo != TipoComprobante.BOLETA) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "El piloto requiere una venta completada de factura o boleta.");
        }
        var cliente = venta.getCliente();
        if (tipo == TipoComprobante.FACTURA && (cliente == null || !"RUC".equals(cliente.getTipoDocumento())
                || cliente.getNumeroDocumento() == null || !cliente.getNumeroDocumento().matches("[0-9]{11}"))) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "La factura de prueba requiere un receptor con RUC.");
        }
        var lineas = detalles.findByVenta_Id(ventaId).stream().map(FacturacionElectronicaServiceImpl::linea).toList();
        if (lineas.isEmpty()) throw new ResponseStatusException(HttpStatus.CONFLICT, "La venta no tiene líneas.");
        UUID id = UUID.randomUUID();
        String referencia = "PRUEBA-" + id.toString().substring(0, 8).toUpperCase(java.util.Locale.ROOT);
        var copia = new Datos(emisor.ruc(), emisor.razonSocial(), venta.getSede().getNombre(), venta.getSede().getDireccion(),
                cliente == null ? null : cliente.getNombre(), cliente == null ? null : cliente.getTipoDocumento(),
                cliente == null ? null : cliente.getNumeroDocumento(), cliente == null ? null : cliente.getDireccion(),
                venta.getCreatedAt() == null ? null : venta.getCreatedAt().toString(), venta.getTicketRegistro(),
                "PEN", venta.getSubtotalNeto(), venta.getTotalIgv(), venta.getTotal(), lineas);
        String datos;
        try {
            datos = JSON.writeValueAsString(copia);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("No se pudieron preparar los datos de prueba.", e);
        }
        Registro registro = new Registro(id, ventaId, sedeId, emisor, tipo.name(), referencia, venta.getTotal(),
                datos, escenario, Estado.INCIERTO, "Resultado por verificar. Consulta el envío para reconciliarlo.");
        jdbc.update("""
                INSERT INTO facturacion_piloto (id, venta_id, sede_id, creado_por, emisor_ruc, emisor_nombre, tipo,
                    referencia, monto, datos, escenario, estado, mensaje)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """, id, ventaId, sedeId, acceso.usuarioId(), emisor.ruc(), emisor.razonSocial(), tipo.name(),
                referencia, registro.monto(), datos, escenario.name(), registro.estado().name(), registro.mensaje());
        return new Preparacion(registro, true);
    }

    @Override
    public Comprobante consultar(String email, UUID id) {
        Registro registro = autorizado(email, id);
        if (registro.estado() != Estado.INCIERTO) return registro.vista();
        return resolver(registro, proveedor.consultar(registro.solicitud()));
    }

    @Override
    public Archivo evidencia(String email, UUID id, String formato) {
        Registro registro = autorizado(email, id);
        if (!registro.vista().evidencias().contains(formato)) {
            throw new ResourceNotFoundException("Evidencia de prueba no disponible");
        }
        return EvidenciaFiscalPiloto.crear(registro.referencia(), registro.tipo(), registro.estado(),
                registro.mensaje(), registro.datos(), formato);
    }

    private Registro autorizado(String email, UUID id) {
        exigirPiloto();
        Acceso acceso = acceso(email);
        Registro registro = buscar(id, acceso.sedeId());
        if (!proveedor.emisores().containsKey(registro.sedeId())) {
            throw new ResourceNotFoundException("Comprobante de prueba no encontrado");
        }
        return registro;
    }

    private Registro buscar(UUID id, UUID sedeId) {
        return jdbc.query("SELECT * FROM facturacion_piloto" + (sedeId == null
                        ? " WHERE id = ?" : CAMPO_SEDE + " AND id = ?"),
                (rs, i) -> registro(rs), sedeId == null ? new Object[]{id} : new Object[]{sedeId, id})
                .stream().findFirst().orElseThrow(() -> new ResourceNotFoundException("Comprobante de prueba no encontrado"));
    }

    private Comprobante resolver(Registro registro, Resultado resultado) {
        jdbc.update("""
                UPDATE facturacion_piloto SET estado = ?, mensaje = ?, actualizado_en = now()
                WHERE id = ? AND estado = 'INCIERTO'
                """, resultado.estado().name(), resultado.mensaje(), registro.id());
        return buscar(registro.id(), registro.sedeId()).vista();
    }

    private void exigirPiloto() {
        if (proveedor.emisores().isEmpty()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "El piloto fiscal está deshabilitado.");
        }
    }

    private Acceso acceso(String email) {
        User user = usuarios.findByEmailAndActivoTrue(email)
                .orElseThrow(() -> new AccessDeniedException("Usuario sin acceso"));
        boolean admin = user.getRol() != null && user.getRol().getNombre() == RolNombre.ROLE_ADMIN;
        if (!admin && user.getSede() == null) throw new AccessDeniedException("El usuario no tiene una sede asignada");
        return new Acceso(user.getId(), admin ? null : user.getSede().getId());
    }

    private static Linea linea(DetalleVenta detalle) {
        String nombre = detalle.getProducto() == null ? detalle.getServicio() == null ? null : detalle.getServicio().getNombre()
                : detalle.getProducto().getNombre();
        String presentacion = detalle.getPresentacionHistorica();
        if (presentacion == null && detalle.getFraccion() != null) presentacion = detalle.getFraccion().getNombreFraccion();
        return new Linea(nombre, presentacion, detalle.getCantidad(), detalle.getPrecioUnitarioConIgv(),
                detalle.getValorUnitarioNeto(), detalle.getPorcentajeIgv(), detalle.getIgvLinea(), detalle.getSubtotal());
    }

    private static Registro registro(ResultSet rs) throws SQLException {
        return new Registro(rs.getObject("id", UUID.class), rs.getObject("venta_id", UUID.class),
                rs.getObject("sede_id", UUID.class), new Emisor(rs.getString("emisor_ruc"), rs.getString("emisor_nombre")),
                rs.getString("tipo"), rs.getString("referencia"), rs.getBigDecimal("monto"), rs.getString("datos"),
                Escenario.valueOf(rs.getString("escenario")), Estado.valueOf(rs.getString("estado")), rs.getString("mensaje"));
    }

    private record Registro(UUID id, UUID ventaId, UUID sedeId, Emisor emisor, String tipo, String referencia,
                            BigDecimal monto, String datos, Escenario escenario, Estado estado, String mensaje) {
        Solicitud solicitud() { return new Solicitud(id, sedeId, emisor, tipo, datos, escenario); }

        Comprobante vista() {
            var evidencias = new ArrayList<String>();
            if (estado == Estado.ACEPTADO || estado == Estado.CON_OBSERVACION) evidencias.addAll(List.of("pdf", "xml"));
            if (estado != Estado.INCIERTO) evidencias.add("cdr");
            return new Comprobante(id, ventaId, sedeId, emisor.ruc(), tipo, referencia, estado, mensaje, monto, List.copyOf(evidencias));
        }
    }

    private record Preparacion(Registro registro, boolean nuevo) {}
    private record Acceso(UUID usuarioId, UUID sedeId) {
        UUID filtroSede(UUID solicitada) {
            if (sedeId == null) return solicitada;
            if (solicitada != null && !sedeId.equals(solicitada)) throw new AccessDeniedException("No tiene acceso a otra sede");
            return sedeId;
        }
    }
    private record Datos(String ruc, String emisor, String sede, String direccionSede,
                         String receptor, String tipoDocumento, String documento, String direccionReceptor,
                         String fechaVenta, String ticket, String moneda, BigDecimal neto, BigDecimal igv,
                         BigDecimal total, List<Linea> lineas) {}
    private record Linea(String nombre, String presentacion, BigDecimal cantidad, BigDecimal precioConIgv,
                         BigDecimal neto, BigDecimal tasaIgv, BigDecimal igv, BigDecimal total) {}
}
