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
import java.time.LocalDate;
import java.util.Arrays;
import java.util.Objects;
import java.util.Set;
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
    private static final String SELECT_DOCUMENTO = """
            SELECT d.*, ARRAY(SELECT e.formato FROM evidencias_fiscales e
              WHERE e.documento_id = d.id ORDER BY e.formato) AS evidencias
            FROM documentos_fiscales d
            """;
    private static final Totales SIN_DOCUMENTOS = new Totales(0, 0, 0, 0, 0, 0);

    private final JdbcTemplate jdbc;
    private final EntityManager entidades;
    private final TransactionTemplate transaccion;
    private final DetalleVentaRepository detalles;
    private final SedeRepository sedes;
    private final UserRepository usuarios;
    private final VentaRepository ventaRepository;
    private final SunatFacturacionClient proveedor;
    private final ConfiguracionFiscal configuracion;

    @Override
    @Transactional(readOnly = true)
    public FacturacionElectronicaPanelDTO panel(String email, UUID sedeId) {
        Acceso acceso = acceso(email);
        UUID filtro = acceso.filtroSede(sedeId);
        ResumenLocal resumenLocal = resumenLocal(filtro);
        var emisores = configuracion.emisores().entrySet().stream()
                .filter(entry -> filtro == null || filtro.equals(entry.getKey()))
                .map(entry -> sedes.findById(entry.getKey()).map(sede -> new EmisorSede(
                        sede.getId(), sede.getNombre(), entry.getValue().ruc(), entry.getValue().razonSocial())))
                .flatMap(java.util.Optional::stream)
                .sorted(java.util.Comparator.comparing(EmisorSede::sede))
                .toList();
        boolean esquema = esquemaDisponible();
        boolean habilitada = esquema && proveedorDisponible() && !emisores.isEmpty();
        String mensaje = habilitada ? "Proveedor fiscal configurado."
                : "Emisión electrónica pendiente de configuración del proveedor.";
        if (!esquema) {
            return new FacturacionElectronicaPanelDTO(false, mensaje, emisores, SIN_DOCUMENTOS,
                    List.of(), List.of(), resumenLocal);
        }
        String alcance = filtro == null ? "" : CAMPO_SEDE;
        Object[] param = filtro == null ? new Object[0] : new Object[]{filtro};
        Totales totales = jdbc.queryForObject("""
                SELECT count(*) FILTER (WHERE tipo = 'FACTURA'), count(*) FILTER (WHERE tipo = 'BOLETA'),
                       count(*) FILTER (WHERE estado = 'ACEPTADO'), count(*) FILTER (WHERE estado = 'CON_OBSERVACION'),
                       count(*) FILTER (WHERE estado = 'RECHAZADO'), count(*) FILTER (WHERE estado = 'INCIERTO')
                FROM documentos_fiscales
                """ + alcance, (rs, i) -> new Totales(rs.getLong(1), rs.getLong(2), rs.getLong(3),
                        rs.getLong(4), rs.getLong(5), rs.getLong(6)), param);
        var historial = jdbc.query(SELECT_DOCUMENTO + alcance + " ORDER BY creado_en DESC, id LIMIT 20",
                (rs, i) -> registro(rs).vista(), param);
        var ventas = !habilitada || filtro == null ? List.<VentaCandidata>of() : jdbc.query("""
                SELECT v.id, coalesce(v.ticket_registro, v.serie_correlativo, v.id::text), v.tipo_comprobante, v.total
                FROM ventas v
                WHERE v.sede_id = ? AND v.estado = 'COMPLETADA' AND v.tipo_comprobante IN ('FACTURA', 'BOLETA')
                  AND NOT EXISTS (SELECT 1 FROM documentos_fiscales f WHERE f.venta_id = v.id)
                ORDER BY v.created_at DESC NULLS LAST, v.id LIMIT 20
                """, (rs, i) -> new VentaCandidata(rs.getObject(1, UUID.class), rs.getString(2),
                        rs.getString(3), rs.getBigDecimal(4)), filtro);
        return new FacturacionElectronicaPanelDTO(habilitada, mensaje, emisores, totales, historial, ventas, resumenLocal);
    }

    private boolean esquemaDisponible() {
        return Boolean.TRUE.equals(jdbc.queryForObject("""
                SELECT to_regclass('documentos_fiscales') IS NOT NULL
                    AND to_regclass('evidencias_fiscales') IS NOT NULL
                """, Boolean.class));
    }

    private boolean proveedorDisponible() {
        return configuracion.habilitada() && proveedor.disponible();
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
    public Comprobante emitir(String email, UUID ventaId) {
        exigirProveedor();
        Preparacion preparado = transaccion.execute(status -> preparar(email, ventaId));
        Registro registro = Objects.requireNonNull(preparado).registro();
        if (!preparado.nuevo()) return registro.vista();
        // Se registra el resultado incierto antes del contacto externo: nunca se reenvía por defecto.
        return resolver(registro, proveedor.emitir(registro.solicitud()));
    }

    private Preparacion preparar(String email, UUID ventaId) {
        Acceso acceso = acceso(email);
        Venta venta = entidades.find(Venta.class, ventaId, LockModeType.PESSIMISTIC_WRITE);
        if (venta == null) throw new ResourceNotFoundException("Venta no encontrada");
        UUID sedeId = acceso.filtroSede(venta.getSede().getId());
        var existentes = jdbc.query(SELECT_DOCUMENTO + " WHERE venta_id = ?",
                (rs, i) -> registro(rs), ventaId);
        if (!existentes.isEmpty()) return new Preparacion(existentes.get(0), false);

        Emisor emisor = configuracion.emisores().get(sedeId);
        if (emisor == null) throw new ResponseStatusException(HttpStatus.CONFLICT, "La sede no tiene un emisor fiscal configurado.");
        TipoComprobante tipo = venta.getTipoComprobante();
        if (venta.getEstado() != EstadoVenta.COMPLETADA || tipo != TipoComprobante.FACTURA && tipo != TipoComprobante.BOLETA) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Se requiere una venta completada de factura o boleta.");
        }
        var cliente = venta.getCliente();
        if (tipo == TipoComprobante.FACTURA) {
            if (cliente == null || !"RUC".equals(cliente.getTipoDocumento()) || cliente.getNumeroDocumento() == null) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "La factura requiere un receptor con RUC.");
            }
            try {
                ConfiguracionServiceImpl.validarRuc(cliente.getNumeroDocumento());
            } catch (IllegalArgumentException ex) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "El RUC del receptor no es válido.");
            }
        }
        // Las ventas actuales se registran en soles. Otras monedas requieren ampliar el modelo comercial.
        if (!"PEN".equals(venta.getSede().getMoneda())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "La moneda fiscal de esta venta requiere confirmación.");
        }
        var lineas = detalles.findByVenta_Id(ventaId).stream().map(FacturacionElectronicaServiceImpl::linea).toList();
        if (lineas.isEmpty()) throw new ResponseStatusException(HttpStatus.CONFLICT, "La venta no tiene líneas.");
        UUID id = UUID.randomUUID();
        var datos = new Datos(emisor, venta.getSede().getNombre(), venta.getSede().getDireccion(),
                cliente == null ? null : cliente.getNombre(), cliente == null ? null : cliente.getTipoDocumento(),
                cliente == null ? null : cliente.getNumeroDocumento(), cliente == null ? null : cliente.getDireccion(),
                venta.getCreatedAt() == null ? null : venta.getCreatedAt().toString(), venta.getTicketRegistro(),
                "PEN", venta.getSubtotalNeto(), venta.getTotalIgv(), venta.getTotal(), lineas);
        String copia;
        try {
            copia = JSON.writeValueAsString(datos);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("No se pudieron preparar los datos fiscales.", e);
        }
        jdbc.update("""
                INSERT INTO documentos_fiscales (id, venta_id, sede_id, creado_por, emisor_ruc, tipo,
                    proveedor, monto, datos, estado, mensaje)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, CAST(? AS jsonb), 'INCIERTO', ?)
                """, id, ventaId, sedeId, acceso.usuarioId(), emisor.ruc(), tipo.name(),
                proveedor.codigo(), venta.getTotal(), copia, "Resultado por verificar.");
        return new Preparacion(buscar(id, sedeId), true);
    }

    @Override
    public Comprobante consultar(String email, UUID id) {
        Registro registro = autorizado(email, id);
        if (registro.estado() != Estado.INCIERTO) return registro.vista();
        exigirProveedor();
        if (!proveedor.codigo().equals(registro.proveedor())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "La consulta requiere el proveedor que recibió el documento.");
        }
        return resolver(registro, proveedor.consultar(registro.solicitud()));
    }

    @Override
    public Archivo evidencia(String email, UUID id, String formato) {
        Registro registro = autorizado(email, id);
        return jdbc.query("""
                SELECT nombre, tipo_contenido, contenido FROM evidencias_fiscales WHERE documento_id = ? AND formato = ?
                """, (rs, i) -> new Archivo(rs.getString(1), rs.getString(2), rs.getBytes(3)), registro.id(), formato)
                .stream().findFirst().orElseThrow(() -> new ResourceNotFoundException("Evidencia fiscal no disponible"));
    }

    private Registro autorizado(String email, UUID id) {
        Acceso acceso = acceso(email);
        if (!esquemaDisponible()) throw new ResourceNotFoundException("Comprobante fiscal no encontrado");
        return buscar(id, acceso.sedeId());
    }

    private Registro buscar(UUID id, UUID sedeId) {
        return jdbc.query(SELECT_DOCUMENTO + (sedeId == null ? " WHERE id = ?" : CAMPO_SEDE + " AND id = ?"),
                (rs, i) -> registro(rs), sedeId == null ? new Object[]{id} : new Object[]{sedeId, id})
                .stream().findFirst().orElseThrow(() -> new ResourceNotFoundException("Comprobante fiscal no encontrado"));
    }

    private Comprobante resolver(Registro registro, Resultado resultado) {
        Objects.requireNonNull(resultado, "Respuesta del proveedor ausente");
        if ((resultado.estado() == Estado.ACEPTADO || resultado.estado() == Estado.CON_OBSERVACION)
                && (resultado.serie() == null || resultado.serie().isBlank()
                    || resultado.correlativo() == null || resultado.correlativo().isBlank() || resultado.fechaEmision() == null)) {
            throw new IllegalStateException("El proveedor no informó la identidad fiscal del comprobante aceptado.");
        }
        return transaccion.execute(status -> {
            int cambios = jdbc.update("""
                    UPDATE documentos_fiscales SET estado = ?, mensaje = ?, codigo_resultado = ?,
                        id_externo = COALESCE(?, id_externo), serie = COALESCE(?, serie),
                        correlativo = COALESCE(?, correlativo), fecha_emision = COALESCE(?, fecha_emision),
                        actualizado_en = now()
                    WHERE id = ? AND estado = 'INCIERTO'
                    """, resultado.estado().name(), Objects.requireNonNullElse(resultado.mensaje(), ""),
                    resultado.codigo(), resultado.idExterno(), resultado.serie(),
                    resultado.correlativo(), resultado.fechaEmision(), registro.id());
            if (cambios > 0) {
                for (Evidencia archivo : resultado.evidencias()) {
                    if (!Set.of("pdf", "xml", "cdr").contains(archivo.formato())
                            || archivo.nombre() == null || archivo.tipo() == null
                            || archivo.contenido() == null || archivo.contenido().length == 0) {
                        throw new IllegalArgumentException("Evidencia fiscal inválida entregada por el proveedor.");
                    }
                    jdbc.update("""
                            INSERT INTO evidencias_fiscales (documento_id, formato, nombre, tipo_contenido, contenido)
                            VALUES (?, ?, ?, ?, ?) ON CONFLICT (documento_id, formato) DO NOTHING
                            """, registro.id(), archivo.formato(), archivo.nombre(), archivo.tipo(), archivo.contenido());
                }
            }
            return buscar(registro.id(), registro.sedeId()).vista();
        });
    }

    private void exigirProveedor() {
        if (!proveedorDisponible() || configuracion.emisores().isEmpty() || !esquemaDisponible()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Emisión electrónica pendiente de configuración del proveedor.");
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
        Datos datos;
        try {
            datos = JSON.readValue(rs.getString("datos"), Datos.class);
        } catch (JsonProcessingException e) {
            throw new SQLException("Datos fiscales inválidos.", e);
        }
        return new Registro(rs.getObject("id", UUID.class), rs.getObject("venta_id", UUID.class),
                rs.getObject("sede_id", UUID.class), rs.getString("tipo"), rs.getBigDecimal("monto"),
                datos, rs.getString("proveedor"), rs.getString("id_externo"), rs.getString("serie"),
                rs.getString("correlativo"), rs.getObject("fecha_emision", LocalDate.class),
                Estado.valueOf(rs.getString("estado")), rs.getString("mensaje"), rs.getString("codigo_resultado"),
                Arrays.asList((String[]) rs.getArray("evidencias").getArray()));
    }

    private record Registro(UUID id, UUID ventaId, UUID sedeId, String tipo, BigDecimal monto, Datos datos,
                            String proveedor, String idExterno, String serie, String correlativo, LocalDate fechaEmision,
                            Estado estado, String mensaje, String codigoResultado, List<String> evidencias) {
        Solicitud solicitud() { return new Solicitud(id, sedeId, tipo, datos, idExterno); }

        Comprobante vista() {
            String referencia = serie != null && correlativo != null ? serie + "-" + correlativo : id.toString();
            return new Comprobante(id, ventaId, sedeId, datos.emisor().ruc(), tipo, referencia, estado, mensaje,
                    monto, evidencias, proveedor, idExterno, serie, correlativo, fechaEmision, codigoResultado);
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
}
