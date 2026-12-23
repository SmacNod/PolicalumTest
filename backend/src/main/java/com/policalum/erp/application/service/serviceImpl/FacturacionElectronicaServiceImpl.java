package com.policalum.erp.application.service.serviceImpl;

import com.policalum.erp.domain.model.UbigeoCatalogo;

import com.policalum.erp.application.service.PlazoEmisionFiscal;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.policalum.erp.application.dto.response.FacturacionElectronicaPanelDTO;
import com.policalum.erp.application.dto.response.FacturacionElectronicaPanelDTO.*;
import com.policalum.erp.application.service.FacturacionElectronicaService;
import com.policalum.erp.application.service.DesgloseIgv;
import com.policalum.erp.application.service.SunatFacturacionClient;
import com.policalum.erp.application.service.SunatFacturacionClient.*;
import com.policalum.erp.domain.enums.RolNombre;
import com.policalum.erp.domain.enums.EstadoVenta;
import com.policalum.erp.domain.enums.EstadoDevolucion;
import com.policalum.erp.domain.enums.EstadoDespacho;
import com.policalum.erp.domain.enums.TipoComprobante;
import com.policalum.erp.domain.model.DetalleVenta;
import com.policalum.erp.domain.model.User;
import com.policalum.erp.domain.model.Venta;
import com.policalum.erp.domain.model.PagoVenta;
import com.policalum.erp.domain.model.PreformaVenta;
import com.policalum.erp.domain.model.DetallePreforma;
import com.policalum.erp.domain.enums.EstadoPreforma;
import com.policalum.erp.domain.model.Devolucion;
import com.policalum.erp.domain.model.OrdenDespacho;
import com.policalum.erp.domain.model.PlacaVehicular;
import com.policalum.erp.exception.ResourceNotFoundException;
import com.policalum.erp.infrastructure.repository.DetalleVentaRepository;
import com.policalum.erp.infrastructure.repository.DetalleDevolucionRepository;
import com.policalum.erp.infrastructure.repository.SedeRepository;
import com.policalum.erp.infrastructure.repository.UserRepository;
import com.policalum.erp.infrastructure.repository.VentaRepository;
import org.springframework.data.domain.PageRequest;
import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;
import java.math.BigDecimal;
import java.math.RoundingMode;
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
    private final com.policalum.erp.infrastructure.repository.PagoVentaRepository pagos;
    private final com.policalum.erp.infrastructure.repository.DetallePreformaRepository detallesPreforma;
    private final DetalleDevolucionRepository detallesDevolucion;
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
        String mensaje = habilitada ? ("SANDBOX".equals(ambienteActual())
                ? "Lucode: ambiente de pruebas, sin validez tributaria." : "Proveedor fiscal configurado.")
                : "Emisión electrónica pendiente de configuración del proveedor.";
        if (!esquema) {
            return new FacturacionElectronicaPanelDTO(false, mensaje, emisores, SIN_DOCUMENTOS,
                    List.of(), List.of(), resumenLocal, List.of(), List.of(), List.of(), false, List.of(), List.of());
        }
        String alcance = filtro == null ? " WHERE ambiente = ?" : " WHERE ambiente = ? AND sede_id = ?";
        Object[] param = filtro == null ? new Object[]{ambienteActual()} : new Object[]{ambienteActual(), filtro};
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
                SELECT v.id, coalesce(v.ticket_registro, v.serie_correlativo, v.id::text), v.tipo_comprobante,
                       v.total - COALESCE((SELECT sum(p.monto) FROM pagos_venta p
                         WHERE p.venta_id = v.id AND p.preforma_id IS NOT NULL), 0),
                       EXISTS (SELECT 1 FROM pagos_venta p
                         WHERE p.venta_id = v.id AND p.preforma_id IS NOT NULL AND NOT EXISTS (
                           SELECT 1 FROM documentos_fiscales a WHERE a.pago_anticipo_id = p.id
                             AND a.ambiente = ? AND a.proveedor = ? AND a.tipo = v.tipo_comprobante
                             AND a.estado IN ('ACEPTADO','CON_OBSERVACION'))), v.created_at
                FROM ventas v
                WHERE v.sede_id = ? AND v.estado = 'COMPLETADA' AND v.tipo_comprobante IN ('FACTURA', 'BOLETA')
                  AND NOT EXISTS (SELECT 1 FROM documentos_fiscales f WHERE f.venta_id = v.id AND f.ambiente = ?
                      AND f.tipo IN ('FACTURA','BOLETA','NOTA_DEBITO'))
                ORDER BY v.created_at ASC NULLS LAST, v.id
                """, (rs, i) -> new VentaCandidata(rs.getObject(1, UUID.class), rs.getString(2),
                        rs.getString(3), rs.getBigDecimal(4), rs.getBoolean(5), PlazoEmisionFiscal.evaluar(rs.getObject(6, java.time.LocalDateTime.class))), ambienteActual(), proveedor.codigo(), filtro, ambienteActual());
        boolean puedeCorregir = habilitada && acceso.sedeId() == null && filtro != null;
        var notas = puedeCorregir ? notasCandidatas(filtro) : List.<OperacionFiscalCandidata>of();
        var guias = puedeCorregir ? guiasCandidatas(filtro) : List.<OperacionFiscalCandidata>of();
        var anticipos = habilitada && filtro != null ? anticiposCandidatos(filtro) : List.<AnticipoCandidato>of();
        boolean puedeRegularizar = acceso.sedeId() == null;
        var regularizaciones = puedeRegularizar ? jdbc.query(SELECT_DOCUMENTO + alcance
                        + " AND datos #>> '{regularizacion,estadoContable}' = 'PENDIENTE' ORDER BY creado_en DESC, id",
                (rs, i) -> registro(rs).vista(), param) : List.<Comprobante>of();
        var bajas = puedeCorregir && "SANDBOX".equals(ambienteActual()) && esquemaBajasDisponible()
                ? bajasBoletaCandidatas(filtro) : List.<OperacionFiscalCandidata>of();
        return new FacturacionElectronicaPanelDTO(habilitada, mensaje, emisores, totales, historial, ventas,
                resumenLocal, notas, guias, anticipos, puedeRegularizar, regularizaciones, bajas);
    }

    private boolean esquemaBajasDisponible() {
        return Boolean.TRUE.equals(jdbc.queryForObject("SELECT to_regclass('uk_baja_fiscal_boleta') IS NOT NULL", Boolean.class));
    }

    private List<OperacionFiscalCandidata> bajasBoletaCandidatas(UUID sedeId) {
        var candidatas = new java.util.ArrayList<>(bajasCandidatas(sedeId, "BOLETA"));
        if (esquemaBajasFacturaDisponible()) candidatas.addAll(bajasCandidatas(sedeId, "FACTURA"));
        return candidatas;
    }

    private boolean esquemaBajasFacturaDisponible() {
        return Boolean.TRUE.equals(jdbc.queryForObject("SELECT to_regclass('uk_baja_fiscal_factura') IS NOT NULL", Boolean.class));
    }

    private List<OperacionFiscalCandidata> bajasCandidatas(UUID sedeId, String tipo) {
        LocalDate hoy = LocalDate.now(java.time.ZoneId.of("America/Lima"));
        return jdbc.query("""
                SELECT v.id, v.id, f.serie || '-' || f.correlativo, 'BAJA_' || f.tipo
                FROM ventas v JOIN documentos_fiscales f ON f.venta_id = v.id
                WHERE v.sede_id = ? AND v.estado = 'ANULADA' AND f.ambiente = ? AND f.proveedor = ?
                  AND f.tipo = ? AND f.estado IN ('ACEPTADO','CON_OBSERVACION')
                  AND f.fecha_emision BETWEEN ? AND ?
                  AND NOT EXISTS (SELECT 1 FROM pagos_venta p WHERE p.venta_id = v.id AND p.preforma_id IS NOT NULL)
                  AND NOT EXISTS (SELECT 1 FROM documentos_fiscales x WHERE x.venta_id = v.id AND x.ambiente = f.ambiente
                    AND x.tipo IN ('BAJA_BOLETA','BAJA_FACTURA','NOTA_CREDITO','GUIA_REMISION'))
                """, (rs, i) -> new OperacionFiscalCandidata(rs.getObject(1, UUID.class), rs.getObject(2, UUID.class),
                rs.getString(3), rs.getString(4)), sedeId, ambienteActual(), proveedor.codigo(), tipo, hoy.minusDays(3), hoy);
    }

    private List<AnticipoCandidato> anticiposCandidatos(UUID sedeId) {
        return jdbc.query("""
                SELECT p.id, f.codigo, f.tipo_comprobante_adelanto, p.monto, p.created_at
                FROM pagos_venta p JOIN preformas_venta f ON f.id = p.preforma_id
                WHERE f.sede_id = ? AND p.monto > 0
                  AND NOT EXISTS (SELECT 1 FROM documentos_fiscales a WHERE a.pago_anticipo_id = p.id
                    AND a.ambiente = ? AND a.tipo IN ('FACTURA','BOLETA'))
                ORDER BY p.created_at, p.id
                """, (rs, i) -> new AnticipoCandidato(rs.getObject(1, UUID.class), rs.getString(2),
                rs.getString(3), rs.getBigDecimal(4), PlazoEmisionFiscal.evaluar(rs.getObject(5, java.time.LocalDateTime.class))), sedeId, ambienteActual());
    }

    private List<OperacionFiscalCandidata> notasCandidatas(UUID sedeId) {
        return jdbc.query("""
                SELECT v.id, v.id AS venta_id, v.serie_correlativo AS referencia,
                       CASE WHEN EXISTS (SELECT 1 FROM pagos_venta p WHERE p.venta_id = v.id AND p.preforma_id IS NOT NULL)
                         THEN 'ANULACION_ANTICIPOS' ELSE 'ANULACION' END AS tipo
                FROM ventas v JOIN documentos_fiscales f ON f.venta_id = v.id
                WHERE f.ambiente = ? AND f.tipo IN ('FACTURA','BOLETA') AND f.estado IN ('ACEPTADO','CON_OBSERVACION')
                  AND v.sede_id = ? AND v.estado = 'ANULADA'
                  AND NOT EXISTS (SELECT 1 FROM documentos_fiscales b WHERE b.venta_id = v.id AND b.ambiente = f.ambiente AND b.tipo IN ('BAJA_BOLETA','BAJA_FACTURA'))
                  AND (CASE WHEN EXISTS (SELECT 1 FROM pagos_venta p WHERE p.venta_id = v.id AND p.preforma_id IS NOT NULL)
                    THEN COALESCE((SELECT SUM(n.monto) FROM documentos_fiscales n WHERE n.ambiente = f.ambiente
                      AND n.venta_id = v.id AND n.tipo = 'NOTA_CREDITO' AND n.devolucion_id IS NULL
                      AND n.estado IN ('ACEPTADO','CON_OBSERVACION')), 0) < v.total
                    ELSE NOT EXISTS (SELECT 1 FROM documentos_fiscales n WHERE n.ambiente = f.ambiente
                      AND n.venta_id = v.id AND n.tipo = 'NOTA_CREDITO' AND n.devolucion_id IS NULL) END)
                UNION ALL
                SELECT d.id, d.venta_id, COALESCE(d.codigo, d.id::text),
                       CASE WHEN EXISTS (SELECT 1 FROM pagos_venta p WHERE p.venta_id = d.venta_id AND p.preforma_id IS NOT NULL)
                         THEN 'DEVOLUCION_ANTICIPOS' ELSE 'DEVOLUCION' END
                FROM devoluciones d JOIN documentos_fiscales f ON f.venta_id = d.venta_id
                WHERE f.ambiente = ? AND f.tipo IN ('FACTURA','BOLETA') AND f.estado IN ('ACEPTADO','CON_OBSERVACION')
                  AND d.sede_id = ? AND d.estado = 'APROBADA'
                  AND NOT EXISTS (SELECT 1 FROM documentos_fiscales b WHERE b.venta_id = d.venta_id AND b.ambiente = f.ambiente AND b.tipo IN ('BAJA_BOLETA','BAJA_FACTURA'))
                  AND (CASE WHEN EXISTS (SELECT 1 FROM pagos_venta p WHERE p.venta_id = d.venta_id AND p.preforma_id IS NOT NULL)
                    THEN COALESCE((SELECT SUM(n.monto) FROM documentos_fiscales n WHERE n.ambiente = f.ambiente
                      AND n.devolucion_id = d.id AND n.estado IN ('ACEPTADO','CON_OBSERVACION')),0) < d.monto_total
                    ELSE NOT EXISTS (SELECT 1 FROM documentos_fiscales n WHERE n.ambiente = f.ambiente
                      AND n.devolucion_id = d.id) END)
                UNION ALL
                SELECT p.id, NULL AS venta_id, pf.codigo || ' · ' || a.serie || '-' || a.correlativo || ' · S/ ' || p.monto, 'DEVOLUCION_ANTICIPO'
                FROM pagos_venta p JOIN preformas_venta pf ON pf.id = p.preforma_id
                JOIN documentos_fiscales a ON a.pago_anticipo_id = p.id
                WHERE pf.sede_id = ? AND pf.estado = 'CANCELADA' AND p.monto > 0
                  AND a.ambiente = ? AND a.tipo IN ('FACTURA','BOLETA') AND a.estado IN ('ACEPTADO','CON_OBSERVACION')
                  AND NOT EXISTS (SELECT 1 FROM documentos_fiscales n WHERE n.ambiente = a.ambiente
                    AND n.pago_anticipo_id = p.id AND n.tipo = 'NOTA_CREDITO')
                LIMIT 30
                """, (rs, i) -> new OperacionFiscalCandidata(rs.getObject(1, UUID.class), rs.getObject(2, UUID.class),
                rs.getString(3), rs.getString(4)), ambienteActual(), sedeId, ambienteActual(), sedeId, sedeId, ambienteActual());
    }

    private List<OperacionFiscalCandidata> guiasCandidatas(UUID sedeId) {
        return jdbc.query("""
                SELECT d.id, d.venta_id, COALESCE(d.codigo_seguimiento, d.id::text), 'DESPACHO'
                FROM ordenes_despacho d JOIN documentos_fiscales f ON f.venta_id = d.venta_id
                WHERE f.ambiente = ? AND f.tipo IN ('FACTURA','BOLETA') AND f.estado IN ('ACEPTADO','CON_OBSERVACION')
                  AND d.sede_id = ? AND d.estado = 'PENDIENTE' AND f.proveedor = ?
                  AND NOT EXISTS (SELECT 1 FROM documentos_fiscales g WHERE g.ambiente = f.ambiente AND g.despacho_id = d.id)
                LIMIT 30
                """, (rs, i) -> new OperacionFiscalCandidata(rs.getObject(1, UUID.class), rs.getObject(2, UUID.class),
                rs.getString(3), rs.getString(4)), ambienteActual(), sedeId, proveedor.codigo()).stream().flatMap(candidata -> {
                    Datos datos = originalFiscal(candidata.ventaId()).datos();
                    var disponibles = lineasDisponiblesGuia(candidata.ventaId(), datos);
                    if (disponibles.isEmpty()) return java.util.stream.Stream.empty();
                    var lineas = disponibles.stream().filter(l -> l.detalleVentaId() != null)
                            .map(l -> new LineaGuia(l.detalleVentaId(), l.nombre(), l.presentacion(), l.unidad(), l.cantidad())).toList();
                    return java.util.stream.Stream.of(new OperacionFiscalCandidata(candidata.id(), candidata.ventaId(), candidata.referencia(), candidata.tipo(), lineas,
                            !destinatarioGuiaValido(datos.receptor(), datos.tipoDocumento(), datos.documento())));
                }).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public EstadoPos estadoPos(String email, UUID sedeId) {
        UUID sede = acceso(email).filtroSede(sedeId);
        if (sede == null || !sedes.existsById(sede)) throw new ResourceNotFoundException("Sede no encontrada");
        Emisor emisor = configuracion.emisores().get(sede);
        if (emisor == null) return new EstadoPos(sede, null, null, "SIN_EMISOR", "Emisor fiscal sin configurar");
        if (!proveedorDisponible() || !esquemaDisponible()) {
            return new EstadoPos(sede, emisor.ruc(), ambienteActual(), "NO_DISPONIBLE", "Emisión fiscal no disponible");
        }
        try {
            Datos datos = new Datos(emisor, null, null, null, null, null, null, null, null,
                    "PEN", BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO, List.of());
            if (proveedor.planificar(sede, "FACTURA", datos) == null || proveedor.planificar(sede, "BOLETA", datos) == null) {
                return new EstadoPos(sede, emisor.ruc(), ambienteActual(), "NO_DISPONIBLE", "Series fiscales pendientes");
            }
        } catch (IllegalArgumentException ex) {
            return new EstadoPos(sede, emisor.ruc(), ambienteActual(), "NO_DISPONIBLE", "Configuración fiscal incompleta");
        }
        return new EstadoPos(sede, emisor.ruc(), ambienteActual(), "CONFIGURADO",
                "SANDBOX".equals(ambienteActual()) ? "Lucode · Sandbox configurado" : "Emisión fiscal configurada");
    }

    private boolean esquemaDisponible() {
        return Boolean.TRUE.equals(jdbc.queryForObject("""
                SELECT to_regclass('documentos_fiscales') IS NOT NULL
                    AND to_regclass('evidencias_fiscales') IS NOT NULL
                    AND to_regclass('correlativos_fiscales') IS NOT NULL
                    AND EXISTS (SELECT 1 FROM information_schema.columns
                      WHERE table_name = 'documentos_fiscales' AND column_name = 'documento_origen_id'
                        AND table_schema = current_schema())
                    AND EXISTS (SELECT 1 FROM information_schema.columns
                      WHERE table_name = 'documentos_fiscales' AND column_name = 'pago_anticipo_id'
                        AND table_schema = current_schema())
                """, Boolean.class));
    }

    private boolean proveedorDisponible() {
        return configuracion.habilitada() && proveedor.disponible();
    }

    @Override
    @Transactional(readOnly = true)
    public ResumenVentaFiscal resumenVenta(UUID ventaId, UUID sedeId) {
        String ambiente = ambienteActual();
        Emisor emisor = configuracion.emisores().get(sedeId);
        String ruc = emisor == null ? null : emisor.ruc();
        if (!esquemaDisponible()) return new ResumenVentaFiscal(null, ruc, ambiente);
        return jdbc.query("""
                SELECT CASE WHEN EXISTS (SELECT 1 FROM documentos_fiscales b WHERE b.venta_id = f.venta_id
                    AND b.ambiente = f.ambiente AND b.tipo IN ('BAJA_BOLETA','BAJA_FACTURA') AND b.estado = 'ACEPTADO') THEN 'ANULADO'
                    WHEN EXISTS (SELECT 1 FROM documentos_fiscales b WHERE b.venta_id = f.venta_id
                    AND b.ambiente = f.ambiente AND b.tipo IN ('BAJA_BOLETA','BAJA_FACTURA') AND b.estado = 'INCIERTO') THEN 'BAJA_PENDIENTE'
                    ELSE f.estado END, f.emisor_ruc, f.ambiente
                FROM documentos_fiscales f WHERE f.venta_id = ? AND f.sede_id = ? AND f.ambiente = ?
                    AND f.tipo IN ('FACTURA','BOLETA','NOTA_DEBITO')
                """, (rs, i) -> new ResumenVentaFiscal(rs.getString(1), rs.getString(2), rs.getString(3)),
                ventaId, sedeId, ambiente).stream().findFirst().orElse(new ResumenVentaFiscal(null, ruc, ambiente));
    }

    private String ambienteActual() {
        return Objects.requireNonNullElse(proveedor.ambiente(), "PRODUCCION");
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
        return enviar(transaccion.execute(status -> preparar(email, ventaId, null)));
    }

    @Override
    public Comprobante regularizarVenta(String email, UUID ventaId, String motivo) {
        exigirProveedor();
        String justificacion = validarMotivoRegularizacion(motivo);
        return enviar(transaccion.execute(status -> preparar(email, ventaId, justificacion)));
    }

    private Comprobante enviar(Preparacion preparado) {
        Registro registro = Objects.requireNonNull(preparado).registro();
        if (!preparado.nuevo()) return registro.vista();
        // Se registra el resultado incierto antes del contacto externo: nunca se reenvía por defecto.
        return resolver(registro, proveedor.emitir(registro.solicitud()));
    }

    private Preparacion preparar(String email, UUID ventaId, String motivoRegularizacion) {
        Acceso acceso = acceso(email);
        if (motivoRegularizacion != null && acceso.sedeId() != null) throw new AccessDeniedException("La regularización requiere un administrador.");
        Venta venta = entidades.find(Venta.class, ventaId, LockModeType.PESSIMISTIC_WRITE);
        if (venta == null) throw new ResourceNotFoundException("Venta no encontrada");
        UUID sedeId = acceso.filtroSede(venta.getSede().getId());
        if (Boolean.TRUE.equals(jdbc.queryForObject("SELECT EXISTS (SELECT 1 FROM documentos_fiscales WHERE venta_id = ? AND ambiente = ? AND tipo = 'NOTA_DEBITO')",
                Boolean.class, ventaId, ambienteActual()))) throw conflicto("El cargo ya se documentó mediante una nota de débito.");
        var existentes = jdbc.query(SELECT_DOCUMENTO + " WHERE venta_id = ? AND ambiente = ? AND tipo IN ('FACTURA','BOLETA')",
                (rs, i) -> registro(rs), ventaId, ambienteActual());
        if (!existentes.isEmpty()) return new Preparacion(existentes.get(0), false);

        Emisor emisor = configuracion.emisores().get(sedeId);
        if (emisor == null) throw new ResponseStatusException(HttpStatus.CONFLICT, "La sede no tiene un emisor fiscal configurado.");
        TipoComprobante tipo = venta.getTipoComprobante();
        if (venta.getEstado() != EstadoVenta.COMPLETADA || tipo != TipoComprobante.FACTURA && tipo != TipoComprobante.BOLETA) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Se requiere una venta completada de factura o boleta.");
        }
        Regularizacion regularizacion = verificarOportunidadEmision(venta.getCreatedAt(), motivoRegularizacion);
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
        var lineas = conciliarLineas(venta, detalles.findByVenta_Id(ventaId).stream()
                .map(FacturacionElectronicaServiceImpl::linea).toList());
        BigDecimal neto = lineas.stream().map(Linea::neto).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal igv = lineas.stream().map(Linea::igv).reduce(BigDecimal.ZERO, BigDecimal::add);
        var anticipos = anticiposAplicados(venta, emisor);
        var datos = new Datos(emisor, venta.getSede().getNombre(), venta.getSede().getDireccion(),
                cliente == null ? null : cliente.getNombre(), cliente == null ? null : cliente.getTipoDocumento(),
                cliente == null ? null : cliente.getNumeroDocumento(), cliente == null ? null : cliente.getDireccion(),
                venta.getCreatedAt() == null ? null : venta.getCreatedAt().toString(), venta.getTicketRegistro(),
                "PEN", neto, igv, venta.getTotal(), lineas, null, null, false, anticipos);
        return registrar(acceso, ventaId, sedeId, tipo.name(), datos.conRegularizacion(regularizacion), null, null);
    }

    private static List<Linea> conciliarLineas(Venta venta, List<Linea> lineas) {
        if (lineas.isEmpty()) throw conflicto("La venta no tiene líneas.");
        if (lineas.stream().anyMatch(l -> l.neto() == null || l.igv() == null || l.total() == null)) {
            throw conflicto("La venta tiene importes fiscales incompletos.");
        }
        BigDecimal neto = lineas.stream().map(Linea::neto).reduce(BigDecimal.ZERO, BigDecimal::add).setScale(2, RoundingMode.HALF_UP);
        BigDecimal igv = lineas.stream().map(Linea::igv).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal total = lineas.stream().map(Linea::total).reduce(BigDecimal.ZERO, BigDecimal::add);
        if (neto.compareTo(venta.getSubtotalNeto()) != 0 || igv.compareTo(venta.getTotalIgv()) != 0
                || total.compareTo(venta.getTotal()) != 0) {
            throw conflicto("Los importes históricos de la venta no coinciden con su detalle.");
        }
        return lineas.stream().map(l -> {
            var desglose = DesgloseIgv.desdeTotal(l.total());
            if (l.tasaIgv() == null || l.tasaIgv().compareTo(new BigDecimal("18")) != 0
                    || !"10".equals(l.afectacion()) || !desglose.compatible(l.total(), l.neto(), l.igv())) {
                throw conflicto("La línea de venta requiere conciliación fiscal manual.");
            }
            return new Linea(l.nombre(), l.presentacion(), l.cantidad(), l.precioConIgv(), desglose.neto(),
                    l.tasaIgv(), desglose.igv(), l.total(), l.unidad(), l.codigoInterno(), l.afectacion(), l.detalleVentaId());
        }).toList();
    }

    private List<AnticipoAplicado> anticiposAplicados(Venta venta, Emisor emisor) {
        return pagos.findByVenta_Id(venta.getId()).stream().filter(pago -> pago.getPreforma() != null).map(pago -> {
            Registro anticipo = anticipoFiscal(pago.getId());
            var cliente = venta.getCliente();
            if (cliente == null || !anticipo.tipo().equals(venta.getTipoComprobante().name())
                    || !anticipo.sedeId().equals(venta.getSede().getId())
                    || !anticipo.datos().anticipo() || anticipo.monto().compareTo(pago.getMonto()) != 0
                    || !emisor.ruc().equals(anticipo.datos().emisor().ruc())
                    || !Objects.equals(cliente.getNumeroDocumento(), anticipo.datos().documento())
                    || !Objects.equals(cliente.getTipoDocumento(), anticipo.datos().tipoDocumento())
                    || !"PEN".equals(anticipo.datos().moneda())) {
                throw conflicto("El comprobante de anticipo no coincide con los datos fiscales de la venta.");
            }
            return new AnticipoAplicado(anticipo.tipo(), anticipo.serie(), anticipo.correlativo(), anticipo.monto());
        }).toList();
    }

    private Registro anticipoFiscal(UUID pagoId) {
        return jdbc.query(SELECT_DOCUMENTO + """
                WHERE ambiente = ? AND pago_anticipo_id = ? AND tipo IN ('FACTURA','BOLETA')
                  AND estado IN ('ACEPTADO','CON_OBSERVACION') AND proveedor = ?
                """, (rs, i) -> registro(rs), ambienteActual(), pagoId, proveedor.codigo())
                .stream().findFirst().orElseThrow(() -> conflicto("Se requiere el comprobante fiscal aceptado de cada adelanto."));
    }

    @Override
    public Comprobante emitirAnticipo(String email, UUID pagoId) {
        exigirProveedor();
        return enviar(transaccion.execute(status -> prepararAnticipo(email, pagoId, false, null)));
    }

    @Override
    public Comprobante regularizarAnticipo(String email, UUID pagoId, String motivo) {
        exigirProveedor();
        String justificacion = validarMotivoRegularizacion(motivo);
        return enviar(transaccion.execute(status -> prepararAnticipo(email, pagoId, false, justificacion)));
    }

    @Override
    public Comprobante emitirNotaAnticipo(String email, UUID pagoId) {
        exigirProveedor();
        return enviar(transaccion.execute(status -> prepararAnticipo(email, pagoId, true, null)));
    }

    private Preparacion prepararAnticipo(String email, UUID pagoId, boolean nota, String motivoRegularizacion) {
        Acceso acceso = acceso(email);
        if (nota && acceso.sedeId() != null) throw new AccessDeniedException("La corrección fiscal requiere un administrador.");
        if (motivoRegularizacion != null && acceso.sedeId() != null) throw new AccessDeniedException("La regularización requiere un administrador.");
        PagoVenta pago = entidades.find(PagoVenta.class, pagoId);
        if (pago == null || pago.getPreforma() == null || pago.getMonto().signum() <= 0) {
            throw new ResourceNotFoundException("Adelanto no encontrado");
        }
        PreformaVenta preforma = entidades.find(PreformaVenta.class, pago.getPreforma().getId(), LockModeType.PESSIMISTIC_WRITE);
        UUID sedeId = acceso.filtroSede(preforma.getSede().getId());
        var existentes = jdbc.query(SELECT_DOCUMENTO + " WHERE ambiente = ? AND pago_anticipo_id = ? AND "
                + (nota ? "tipo = 'NOTA_CREDITO'" : "tipo IN ('FACTURA','BOLETA')"),
                (rs, i) -> registro(rs), ambienteActual(), pagoId);
        if (!existentes.isEmpty()) return new Preparacion(existentes.get(0), false);
        if (nota) {
            if (preforma.getEstado() != EstadoPreforma.CANCELADA) {
                throw conflicto("Se requiere una preforma cancelada con devolución registrada.");
            }
            Registro original = anticipoFiscal(pagoId);
            Datos inicial = original.datos();
            NotaCredito referencia = new NotaCredito(original.tipo(), original.serie(), original.correlativo(),
                    "01", "Anulación de la operación por devolución del anticipo");
            Datos datos = new Datos(inicial.emisor(), inicial.sede(), inicial.direccionSede(), inicial.receptor(),
                    inicial.tipoDocumento(), inicial.documento(), inicial.direccionReceptor(), inicial.fechaVenta(),
                    inicial.ticket(), inicial.moneda(), inicial.neto(), inicial.igv(), inicial.total(),
                    inicial.lineas(), referencia, null);
            return registrar(acceso, null, sedeId, "NOTA_CREDITO", datos, null, null, pagoId);
        }
        Regularizacion regularizacion = verificarOportunidadEmision(pago.getCreatedAt(), motivoRegularizacion);
        Emisor emisor = configuracion.emisores().get(sedeId);
        var cliente = preforma.getCliente();
        TipoComprobante tipo = preforma.getTipoComprobanteAdelanto();
        if (emisor == null || cliente == null || tipo == null || tipo == TipoComprobante.TICKET
                || !"PEN".equals(preforma.getSede().getMoneda())) {
            throw conflicto("Completa los datos del emisor, receptor y tipo fiscal del adelanto en soles.");
        }
        if (tipo == TipoComprobante.FACTURA) {
            try {
                ConfiguracionServiceImpl.validarRuc(cliente.getNumeroDocumento());
            } catch (IllegalArgumentException ex) {
                throw conflicto("El RUC del receptor del anticipo no es válido.");
            }
        }
        List<DetallePreforma> detalle = detallesPreforma.findByPreforma_Id(preforma.getId());
        if (detalle.isEmpty() || detalle.stream().anyMatch(d -> d.getPorcentajeIgv() == null
                || d.getPorcentajeIgv().compareTo(new BigDecimal("18")) != 0
                || d.getProducto() != null && !"10".equals(d.getProducto().getTipoAfectacion()))) {
            throw conflicto("Solo se admiten anticipos de operaciones gravadas al 18 %.");
        }
        BigDecimal total = pago.getMonto();
        var desglose = DesgloseIgv.desdeTotal(total);
        BigDecimal neto = desglose.neto();
        BigDecimal igv = desglose.igv();
        Linea linea = new Linea("Anticipo del pedido " + preforma.getCodigo(), null, BigDecimal.ONE, total,
                neto, new BigDecimal("18.00"), igv, total, "NIU", null, "10");
        Datos datos = new Datos(emisor, preforma.getSede().getNombre(), preforma.getSede().getDireccion(),
                cliente.getNombre(), cliente.getTipoDocumento(), cliente.getNumeroDocumento(), cliente.getDireccion(),
                pago.getCreatedAt().toString(), preforma.getCodigo(), "PEN",
                neto.setScale(2, RoundingMode.HALF_UP), igv, total, List.of(linea), null, null, true, List.of());
        return registrar(acceso, null, sedeId, tipo.name(), datos.conRegularizacion(regularizacion), null, null, pagoId);
    }

    @Override
    public Comprobante emitirNota(String email, UUID ventaId, UUID devolucionId) {
        exigirProveedor();
        return enviar(transaccion.execute(status -> prepararNota(email, ventaId, devolucionId)));
    }

    @Override
    public Comprobante emitirNotaDebito(String email, UUID ventaOriginalId, UUID ventaCargoId, String motivo) {
        exigirProveedor();
        if (ventaOriginalId.equals(ventaCargoId) || motivo == null || motivo.isBlank() || motivo.length() > 500) {
            throw conflicto("Seleccione una venta de cargo independiente e indique el motivo.");
        }
        return enviar(transaccion.execute(status -> {
            Acceso acceso = acceso(email);
            if (acceso.sedeId() != null) throw new AccessDeniedException("La nota de débito requiere un administrador.");
            Venta base = entidades.find(Venta.class, ventaOriginalId, LockModeType.PESSIMISTIC_WRITE);
            Venta cargo = entidades.find(Venta.class, ventaCargoId, LockModeType.PESSIMISTIC_WRITE);
            if (base == null || cargo == null) throw new ResourceNotFoundException("Venta no encontrada");
            Registro original = originalFiscal(ventaOriginalId);
            exigirSinBaja(ventaOriginalId);
            var existentes = jdbc.query(SELECT_DOCUMENTO + " WHERE venta_id = ? AND ambiente = ? AND tipo IN ('FACTURA','BOLETA','NOTA_DEBITO')",
                    (rs, i) -> registro(rs), ventaCargoId, ambienteActual());
            if (!existentes.isEmpty()) {
                Registro existente = existentes.get(0);
                if (!"NOTA_DEBITO".equals(existente.tipo()) || !Objects.equals(existente.datos().nota().serieOriginal(), original.serie())
                        || !Objects.equals(existente.datos().nota().correlativoOriginal(), original.correlativo())
                        || !Objects.equals(existente.datos().nota().motivo(), motivo.trim())) {
                    throw conflicto("El cargo ya tiene otro documento fiscal.");
                }
                return new Preparacion(existente, false);
            }
            if (base.getEstado() != EstadoVenta.COMPLETADA || cargo.getEstado() != EstadoVenta.COMPLETADA
                    || !base.getSede().getId().equals(cargo.getSede().getId())
                    || base.getCliente() == null || cargo.getCliente() == null
                    || !base.getCliente().getId().equals(cargo.getCliente().getId())
                    || base.getTipoComprobante() != cargo.getTipoComprobante()
                    || cargo.getCreatedAt().isBefore(base.getCreatedAt()) || !"PEN".equals(cargo.getSede().getMoneda())
                    || !original.datos().anticipos().isEmpty()) {
                throw conflicto("Se requiere un cargo al contado del mismo cliente y sede, asociado a una venta sin anticipos.");
            }
            verificarOportunidadEmision(cargo.getCreatedAt(), null);
            var cobros = pagos.findByVenta_Id(ventaCargoId);
            var items = detalles.findByVenta_Id(ventaCargoId);
            if (cobros.isEmpty() || cobros.stream().anyMatch(p -> p.getPreforma() != null || p.getMonto().signum() <= 0)
                    || cobros.stream().map(PagoVenta::getMonto).reduce(BigDecimal.ZERO, BigDecimal::add).compareTo(cargo.getTotal()) != 0
                    || items.isEmpty() || items.stream().anyMatch(d -> d.getServicio() == null || d.getProducto() != null)) {
                throw conflicto("El cargo debe estar íntegramente pagado y contener exclusivamente servicios.");
            }
            List<Linea> lineas = conciliarLineas(cargo, items.stream().map(FacturacionElectronicaServiceImpl::linea).toList());
            Datos inicial = original.datos();
            var nota = new NotaCredito(original.tipo(), original.serie(), original.correlativo(), "02", motivo.trim());
            BigDecimal neto = lineas.stream().map(Linea::neto).reduce(BigDecimal.ZERO, BigDecimal::add);
            BigDecimal igv = lineas.stream().map(Linea::igv).reduce(BigDecimal.ZERO, BigDecimal::add);
            Datos datos = new Datos(inicial.emisor(), inicial.sede(), inicial.direccionSede(), inicial.receptor(),
                    inicial.tipoDocumento(), inicial.documento(), inicial.direccionReceptor(), cargo.getCreatedAt().toString(),
                    cargo.getTicketRegistro(), inicial.moneda(), neto, igv, cargo.getTotal(), lineas, nota, null);
            return registrar(acceso, ventaCargoId, cargo.getSede().getId(), "NOTA_DEBITO", datos, null, null, null, original.id());
        }));
    }

    @Override
    @Transactional(readOnly = true)
    public List<ResumenDiarioLinea> resumenDiario(String email, UUID sedeId, LocalDate fecha) {
        UUID sede = acceso(email).filtroSede(sedeId);
        if (sede == null || fecha == null || fecha.isAfter(LocalDate.now(java.time.ZoneId.of("America/Lima")))) {
            throw conflicto("Seleccione una sede y una fecha no futura.");
        }
        return jdbc.query("""
                SELECT id, tipo, serie, correlativo, estado, datos->>'receptor', datos->>'documento',
                       (datos->>'neto')::numeric, (datos->>'igv')::numeric, monto, ambiente
                FROM documentos_fiscales
                WHERE sede_id = ? AND ambiente = ? AND fecha_emision = ?
                  AND (tipo IN ('BOLETA','BAJA_BOLETA') OR
                       (tipo IN ('NOTA_CREDITO','NOTA_DEBITO') AND datos #>> '{nota,tipoOriginal}' = 'BOLETA'))
                ORDER BY tipo, serie, correlativo
                """, (rs, i) -> new ResumenDiarioLinea(rs.getObject(1, UUID.class), rs.getString(2), rs.getString(3),
                        rs.getString(4), rs.getString(5), rs.getString(6), rs.getString(7), rs.getBigDecimal(8),
                        rs.getBigDecimal(9), rs.getBigDecimal(10), rs.getString(11)), sede, ambienteActual(), fecha);
    }

    private Preparacion prepararNota(String email, UUID ventaId, UUID devolucionId) {
        Acceso acceso = acceso(email);
        if (acceso.sedeId() != null) throw new AccessDeniedException("La corrección fiscal requiere un administrador.");
        Venta venta = entidades.find(Venta.class, ventaId, LockModeType.PESSIMISTIC_WRITE);
        if (venta == null) throw new ResourceNotFoundException("Venta no encontrada");
        UUID sedeId = venta.getSede().getId();
        exigirSinBaja(ventaId);
        var existentes = devolucionId == null
                ? jdbc.query(SELECT_DOCUMENTO + " WHERE ambiente = ? AND venta_id = ? AND tipo = 'NOTA_CREDITO' AND devolucion_id IS NULL",
                        (rs, i) -> registro(rs), ambienteActual(), ventaId)
                : jdbc.query(SELECT_DOCUMENTO + " WHERE ambiente = ? AND devolucion_id = ? AND venta_id = ?",
                        (rs, i) -> registro(rs), ambienteActual(), devolucionId, ventaId);
        if (!existentes.isEmpty()) return new Preparacion(existentes.get(0), false);
        Registro original = originalFiscal(ventaId);
        Datos inicial = original.datos();
        if (!inicial.anticipos().isEmpty()) {
            throw conflicto("Use la corrección fiscal conjunta de ventas con anticipos desde el panel.");
        }
        List<Linea> lineas;
        String codigo;
        String motivo;
        if (devolucionId == null) {
            if (venta.getEstado() != EstadoVenta.ANULADA) throw conflicto("La venta debe estar anulada comercialmente.");
            lineas = inicial.lineas();
            codigo = "01";
            motivo = "Anulación de la operación";
        } else {
            Devolucion devolucion = entidades.find(Devolucion.class, devolucionId);
            if (devolucion == null || !ventaId.equals(devolucion.getVenta().getId())
                    || devolucion.getEstado() != EstadoDevolucion.APROBADA
                    || venta.getEstado() != EstadoVenta.COMPLETADA) {
                throw conflicto("Se requiere una devolución aprobada de esta venta.");
            }
            lineas = detallesDevolucion.findByDevolucion_Id(devolucionId).stream().map(detalle -> {
                UUID detalleId = detalle.getDetalleVenta().getId();
                Linea fiscal = inicial.lineas().stream().filter(l -> detalleId.equals(l.detalleVentaId())).findFirst()
                        .orElseThrow(() -> conflicto("La línea de la venta no está identificada en el comprobante original."));
                BigDecimal cantidad = detalle.getCantidadDevuelta();
                BigDecimal total = fiscal.precioConIgv().multiply(cantidad).setScale(2, RoundingMode.HALF_UP);
                var desglose = DesgloseIgv.desdeTotal(total);
                BigDecimal neto = desglose.neto();
                BigDecimal igv = desglose.igv();
                if (cantidad.signum() <= 0 || cantidad.compareTo(fiscal.cantidad()) > 0) {
                    throw conflicto("Cantidad de devolución inválida.");
                }
                return new Linea(fiscal.nombre(), fiscal.presentacion(), cantidad, fiscal.precioConIgv(),
                        neto, fiscal.tasaIgv(), igv, total, fiscal.unidad(), fiscal.codigoInterno(), fiscal.afectacion(), detalleId);
            }).toList();
            codigo = "07";
            motivo = "Devolución por ítem";
        }
        BigDecimal total = lineas.stream().map(Linea::total).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal neto = lineas.stream().map(Linea::neto).reduce(BigDecimal.ZERO, BigDecimal::add).setScale(2, RoundingMode.HALF_UP);
        BigDecimal igv = lineas.stream().map(Linea::igv).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal otrasNotas = jdbc.queryForObject("""
                SELECT COALESCE(sum(monto), 0) FROM documentos_fiscales
                WHERE ambiente = ? AND venta_id = ? AND tipo = 'NOTA_CREDITO' AND estado <> 'RECHAZADO'
                """, BigDecimal.class, ambienteActual(), ventaId);
        if (lineas.isEmpty() || total.signum() <= 0 || total.add(otrasNotas).compareTo(original.monto()) > 0) {
            throw conflicto("Las notas de crédito no pueden superar el importe del comprobante original.");
        }
        NotaCredito nota = new NotaCredito(original.tipo(), original.serie(), original.correlativo(), codigo, motivo);
        Datos datos = new Datos(inicial.emisor(), inicial.sede(), inicial.direccionSede(), inicial.receptor(),
                inicial.tipoDocumento(), inicial.documento(), inicial.direccionReceptor(), inicial.fechaVenta(),
                inicial.ticket(), inicial.moneda(), neto, igv, total, lineas, nota, null);
        return registrar(acceso, ventaId, sedeId, "NOTA_CREDITO", datos, devolucionId, null);
    }

    @Override
    public CorreccionFiscal emitirCorreccionAnticipos(String email, UUID ventaId, UUID devolucionId) {
        exigirProveedor();
        if (!"SANDBOX".equals(ambienteActual()) && !configuracion.correccionesAnticiposProduccionValidada()) {
            throw conflicto("La compensación fiscal de anticipos aplicados requiere validación productiva con el contador y Lucode.");
        }
        while (true) {
            PasoCorreccion paso = Objects.requireNonNull(transaccion.execute(status -> prepararCorreccion(email, ventaId, devolucionId)));
            if (paso.siguiente() == null) return resultadoCorreccion(paso.total(), paso.existentes());
            Comprobante emitido = enviar(paso.siguiente());
            if (!aceptado(emitido.estado())) {
                var documentos = new java.util.ArrayList<>(paso.existentes());
                documentos.add(emitido);
                return resultadoCorreccion(paso.total(), documentos);
            }
        }
    }

    private PasoCorreccion prepararCorreccion(String email, UUID ventaId, UUID devolucionId) {
        Acceso acceso = acceso(email);
        if (acceso.sedeId() != null) throw new AccessDeniedException("La corrección fiscal requiere un administrador.");
        Venta venta = entidades.find(Venta.class, ventaId, LockModeType.PESSIMISTIC_WRITE);
        if (venta == null) throw new ResourceNotFoundException("Venta no encontrada");
        Registro finalFiscal = originalFiscal(ventaId);
        Datos inicial = finalFiscal.datos();
        if (inicial.anticipos().isEmpty()) throw conflicto("La venta no tiene anticipos fiscales aplicados.");

        List<Linea> lineas = lineasCorreccion(venta, devolucionId, inicial);
        BigDecimal total = lineas.stream().map(Linea::total).reduce(BigDecimal.ZERO, BigDecimal::add);
        if (total.signum() <= 0 || total.compareTo(inicial.total()) > 0) {
            throw conflicto("El monto de la corrección no corresponde al total pagado.");
        }
        if (devolucionId != null) {
            Devolucion devolucion = entidades.find(Devolucion.class, devolucionId);
            if (total.compareTo(devolucion.getMontoTotal()) != 0) throw conflicto("El monto fiscal difiere del importe de la devolución aprobada.");
        }

        String filtro = devolucionId == null ? "devolucion_id IS NULL" : "devolucion_id = ?";
        Object[] parametros = devolucionId == null ? new Object[]{ambienteActual(), ventaId}
                : new Object[]{ambienteActual(), ventaId, devolucionId};
        List<Registro> previos = jdbc.query(SELECT_DOCUMENTO + " WHERE ambiente = ? AND venta_id = ? AND tipo = 'NOTA_CREDITO' AND "
                + filtro + " ORDER BY creado_en, id", (rs, i) -> registro(rs), parametros);
        List<Comprobante> existentes = previos.stream().map(Registro::vista).toList();
        if (previos.stream().anyMatch(n -> !aceptado(n.estado()))) return new PasoCorreccion(total, existentes, null);
        BigDecimal corregido = previos.stream().map(Registro::monto).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal pendiente = total.subtract(corregido);
        if (pendiente.signum() < 0) throw conflicto("La operación ya supera el importe aprobado.");
        if (pendiente.signum() == 0) return new PasoCorreccion(total, existentes, null);

        // Una corrección incierta anterior debe resolverse antes de asignar un nuevo monto.
        Boolean pendienteOtra = jdbc.queryForObject("""
                SELECT EXISTS (SELECT 1 FROM documentos_fiscales WHERE ambiente = ? AND venta_id = ?
                    AND tipo = 'NOTA_CREDITO' AND estado IN ('INCIERTO','RECHAZADO'))
                """, Boolean.class, ambienteActual(), ventaId);
        if (Boolean.TRUE.equals(pendienteOtra)) throw conflicto("Resuelve la corrección fiscal anterior antes de continuar.");

        List<Registro> origenes = new java.util.ArrayList<>();
        origenes.add(finalFiscal);
        for (AnticipoAplicado anticipo : inicial.anticipos()) {
            Registro origen = jdbc.query(SELECT_DOCUMENTO + """
                    WHERE ambiente = ? AND proveedor = ? AND emisor_ruc = ? AND tipo = ? AND serie = ? AND correlativo = ?
                    AND pago_anticipo_id IN (SELECT id FROM pagos_venta WHERE venta_id = ?)
                    AND estado IN ('ACEPTADO','CON_OBSERVACION')
                    """, (rs, i) -> registro(rs), ambienteActual(), proveedor.codigo(), inicial.emisor().ruc(),
                    anticipo.tipo(), anticipo.serie(), anticipo.correlativo(), ventaId).stream().findFirst()
                    .orElseThrow(() -> conflicto("Falta el comprobante fiscal de un anticipo aplicado."));
            if (origen.monto().compareTo(anticipo.monto()) != 0) throw conflicto("El importe fiscal del anticipo no coincide.");
            origenes.add(origen);
        }

        for (Registro origen : origenes) {
            BigDecimal usado = jdbc.queryForObject("""
                    SELECT COALESCE(SUM(monto),0) FROM documentos_fiscales
                    WHERE ambiente = ? AND documento_origen_id = ? AND tipo = 'NOTA_CREDITO' AND estado <> 'RECHAZADO'
                    """, BigDecimal.class, ambienteActual(), origen.id());
            BigDecimal disponible = origen.monto().subtract(usado);
            if (disponible.signum() < 0) throw conflicto("Un comprobante original presenta notas en exceso.");
            if (disponible.signum() == 0) continue;
            // Primero compensa el saldo final; después, los anticipos en el orden guardado en la factura.
            BigDecimal importe = pendiente.min(disponible);
            boolean esAnticipo = origen.datos().anticipo();
            List<Linea> ajustadas = prorratearLineas(esAnticipo ? origen.datos().lineas() : lineas, importe);
            BigDecimal neto = ajustadas.stream().map(Linea::neto).reduce(BigDecimal.ZERO, BigDecimal::add).setScale(2, RoundingMode.HALF_UP);
            BigDecimal igv = ajustadas.stream().map(Linea::igv).reduce(BigDecimal.ZERO, BigDecimal::add);
            String codigo = devolucionId == null ? "01" : esAnticipo ? "09" : "07";
            String motivo = (devolucionId == null ? "Anulación de venta" : "Devolución aprobada")
                    + (esAnticipo ? " - anticipo aplicado" : " - saldo del comprobante final");
            NotaCredito referencia = new NotaCredito(origen.tipo(), origen.serie(), origen.correlativo(), codigo, motivo);
            Datos base = origen.datos();
            Datos datos = new Datos(base.emisor(), base.sede(), base.direccionSede(), base.receptor(), base.tipoDocumento(),
                    base.documento(), base.direccionReceptor(), base.fechaVenta(), base.ticket(), base.moneda(),
                    neto, igv, importe, ajustadas, referencia, null);
            Preparacion siguiente = registrar(acceso, ventaId, venta.getSede().getId(), "NOTA_CREDITO", datos,
                    devolucionId, null, null, origen.id());
            return new PasoCorreccion(total, existentes, siguiente);
        }
        throw conflicto("Los comprobantes originales no tienen saldo fiscal suficiente.");
    }

    private List<Linea> lineasCorreccion(Venta venta, UUID devolucionId, Datos inicial) {
        if (devolucionId == null) {
            if (venta.getEstado() != EstadoVenta.ANULADA) throw conflicto("La venta debe estar anulada comercialmente.");
            return inicial.lineas();
        }
        Devolucion devolucion = entidades.find(Devolucion.class, devolucionId);
        if (devolucion == null || !venta.getId().equals(devolucion.getVenta().getId())
                || devolucion.getEstado() != EstadoDevolucion.APROBADA || venta.getEstado() != EstadoVenta.COMPLETADA) {
            throw conflicto("Se requiere una devolución aprobada de esta venta.");
        }
        return detallesDevolucion.findByDevolucion_Id(devolucionId).stream().map(detalle -> {
            UUID detalleId = detalle.getDetalleVenta().getId();
            Linea original = inicial.lineas().stream().filter(l -> detalleId.equals(l.detalleVentaId())).findFirst()
                    .orElseThrow(() -> conflicto("La línea devuelta no está identificada en el comprobante original."));
            BigDecimal cantidad = detalle.getCantidadDevuelta();
            if (cantidad.signum() <= 0 || cantidad.compareTo(original.cantidad()) > 0) throw conflicto("Cantidad de devolución inválida.");
            BigDecimal total = original.precioConIgv().multiply(cantidad).setScale(2, RoundingMode.HALF_UP);
            return ajustarLinea(original, cantidad, total);
        }).toList();
    }

    // Distribuye centavos sobre las líneas reales, asignando el residuo sin superar el importe.
    private static List<Linea> prorratearLineas(List<Linea> originales, BigDecimal importe) {
        BigDecimal total = originales.stream().map(Linea::total).reduce(BigDecimal.ZERO, BigDecimal::add);
        if (importe.signum() <= 0 || total.signum() <= 0 || importe.compareTo(total) > 0) {
            throw conflicto("Importe de corrección inválido.");
        }
        var resultado = new java.util.ArrayList<Linea>();
        BigDecimal acumulado = BigDecimal.ZERO;
        BigDecimal asignado = BigDecimal.ZERO;
        for (Linea linea : originales) {
            acumulado = acumulado.add(linea.total());
            BigDecimal siguiente = importe.multiply(acumulado).divide(total, 2, RoundingMode.HALF_UP);
            BigDecimal parte = siguiente.subtract(asignado);
            if (parte.signum() > 0) resultado.add(ajustarLinea(linea, linea.cantidad(), parte));
            asignado = siguiente;
        }
        return resultado;
    }

    private static Linea ajustarLinea(Linea original, BigDecimal cantidad, BigDecimal total) {
        BigDecimal precio = total.divide(cantidad, 8, RoundingMode.HALF_UP);
        BigDecimal neto = total.divide(new BigDecimal("1.18"), 2, RoundingMode.HALF_UP);
        BigDecimal igv = total.subtract(neto);
        return new Linea(original.nombre(), original.presentacion(), cantidad, precio, neto,
                original.tasaIgv(), igv, total, original.unidad(), original.codigoInterno(), original.afectacion(), original.detalleVentaId());
    }

    private static boolean aceptado(Estado estado) {
        return estado == Estado.ACEPTADO || estado == Estado.CON_OBSERVACION;
    }

    private static CorreccionFiscal resultadoCorreccion(BigDecimal total, List<Comprobante> documentos) {
        BigDecimal aceptado = documentos.stream().filter(n -> aceptado(n.estado())).map(Comprobante::monto)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        return new CorreccionFiscal(total, aceptado, aceptado.compareTo(total) == 0, List.copyOf(documentos));
    }

    private record PasoCorreccion(BigDecimal total, List<Comprobante> existentes, Preparacion siguiente) {}

    @Override
    public Comprobante emitirGuia(String email, GuiaSolicitud solicitud) {
        exigirProveedor();
        return enviar(transaccion.execute(status -> prepararGuia(email, solicitud)));
    }

    private Preparacion prepararGuia(String email, GuiaSolicitud solicitud) {
        Acceso acceso = acceso(email);
        if (acceso.sedeId() != null) throw new AccessDeniedException("La guía fiscal requiere un administrador.");
        OrdenDespacho despacho = entidades.find(OrdenDespacho.class, solicitud.despachoId(), LockModeType.PESSIMISTIC_WRITE);
        if (despacho == null) throw new ResourceNotFoundException("Despacho no encontrado");
        UUID ventaId = despacho.getVenta().getId();
        Venta venta = entidades.find(Venta.class, ventaId, LockModeType.PESSIMISTIC_WRITE);
        UUID sedeId = despacho.getSede().getId();
        var existentes = jdbc.query(SELECT_DOCUMENTO + " WHERE ambiente = ? AND despacho_id = ?",
                (rs, i) -> registro(rs), ambienteActual(), despacho.getId());
        if (!existentes.isEmpty()) return new Preparacion(existentes.get(0), false);
        validarDatosTraslado(solicitud);
        if (venta.getEstado() != EstadoVenta.COMPLETADA || despacho.getEstado() != EstadoDespacho.PENDIENTE
                || !sedeId.equals(venta.getSede().getId()) || solicitud.fecha() == null
                || solicitud.fecha().isBefore(LocalDate.now(java.time.ZoneId.of("America/Lima")))) {
            throw conflicto("La guía requiere una venta completada y un despacho pendiente con fecha de traslado válida.");
        }
        Long cantidadDespachos = jdbc.queryForObject("SELECT count(*) FROM ordenes_despacho WHERE venta_id = ?",
                Long.class, ventaId);
        Registro original = originalFiscal(ventaId);
        Datos inicial = original.datos();
        String receptor = inicial.receptor();
        String tipoDocumento = inicial.tipoDocumento();
        String documento = inicial.documento();
        if (!destinatarioGuiaValido(receptor, tipoDocumento, documento)) {
            var destinatario = solicitud.destinatario();
            if (destinatario == null || !destinatarioGuiaValido(destinatario.nombre(), destinatario.tipoDocumento(), destinatario.documento())) {
                throw conflicto("Identifica al destinatario del traslado con nombre y DNI o RUC válido para emitir la guía.");
            }
            receptor = destinatario.nombre().trim();
            tipoDocumento = destinatario.tipoDocumento();
            documento = destinatario.documento().trim();
        }
        var disponibles = lineasDisponiblesGuia(ventaId, inicial);
        List<Linea> lineas;
        if (solicitud.lineas() == null) {
            if (cantidadDespachos == null || cantidadDespachos != 1) {
                throw conflicto("Una venta con varios despachos requiere indicar las cantidades de cada traslado.");
            }
            lineas = disponibles;
        } else {
            var seleccionadas = new java.util.ArrayList<Linea>();
            var ids = new java.util.HashSet<UUID>();
            for (var seleccion : solicitud.lineas()) {
                if (seleccion == null || seleccion.detalleVentaId() == null || !ids.add(seleccion.detalleVentaId())
                        || seleccion.cantidad() == null || seleccion.cantidad().signum() <= 0) {
                    throw conflicto("Cada bien del traslado requiere una cantidad positiva y una referencia única.");
                }
                Linea disponible = disponibles.stream().filter(l -> seleccion.detalleVentaId().equals(l.detalleVentaId()))
                        .findFirst().orElseThrow(() -> conflicto("El bien no pertenece al comprobante o ya fue asignado a otro traslado."));
                if (seleccion.cantidad().compareTo(disponible.cantidad()) > 0) {
                    throw conflicto("La cantidad del bien supera el saldo disponible para traslado.");
                }
                seleccionadas.add(cantidadGuia(disponible, seleccion.cantidad()));
            }
            lineas = List.copyOf(seleccionadas);
        }
        if (lineas.isEmpty() || lineas.stream().anyMatch(linea -> linea.unidad() == null)) {
            throw conflicto("El despacho requiere bienes identificados en el comprobante.");
        }
        if ("01".equals(solicitud.modalidad())) {
            try {
                ConfiguracionServiceImpl.validarRuc(solicitud.transportista().ruc());
            } catch (IllegalArgumentException ex) {
                throw conflicto("RUC del transportista inválido.");
            }
        }
        NotaCredito referencia = new NotaCredito(original.tipo(), original.serie(), original.correlativo(), null, null);
        Traslado traslado = new Traslado(solicitud.modalidad(), solicitud.fecha().toString(), solicitud.ubigeoPartida(),
                solicitud.ubigeoLlegada(), despacho.getDireccionEntrega(), solicitud.peso(), solicitud.bultos(),
                solicitud.transportista(), solicitud.conductor(), "02".equals(solicitud.modalidad())
                ? solicitud.placa().trim().toUpperCase(java.util.Locale.ROOT).replaceAll("[- ]", "") : null, referencia);
        Datos datos = new Datos(inicial.emisor(), inicial.sede(), inicial.direccionSede(), receptor,
                tipoDocumento, documento, inicial.direccionReceptor(), inicial.fechaVenta(),
                inicial.ticket(), inicial.moneda(), BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO, lineas, null, traslado);
        return registrar(acceso, ventaId, sedeId, "GUIA_REMISION", datos, null, despacho.getId());
    }

    private static void validarDatosTraslado(GuiaSolicitud solicitud) {
        if (!UbigeoCatalogo.existe(solicitud.ubigeoPartida())) {
            throw conflicto("Selecciona un distrito de partida del catálogo INEI.");
        }
        if (!UbigeoCatalogo.existe(solicitud.ubigeoLlegada())) {
            throw conflicto("Selecciona un distrito de llegada del catálogo INEI.");
        }
        if (solicitud.peso() == null || solicitud.peso().signum() <= 0) throw conflicto("El peso bruto en kg debe ser mayor que cero.");
        if (solicitud.bultos() == null || solicitud.bultos() <= 0) throw conflicto("Los bultos deben ser un número entero mayor que cero.");
        if ("01".equals(solicitud.modalidad())) {
            var agencia = solicitud.transportista();
            if (agencia == null || agencia.denominacion() == null || agencia.denominacion().isBlank()) {
                throw conflicto("Registra el RUC y la razón social de la agencia de transporte.");
            }
        } else if ("02".equals(solicitud.modalidad())) {
            var conductor = solicitud.conductor();
            if (conductor == null || conductor.dni() == null || !conductor.dni().matches("[0-9]{8}")) {
                throw conflicto("El DNI del conductor debe tener 8 dígitos.");
            }
            if (conductor.nombres() == null || conductor.nombres().isBlank() || conductor.apellidos() == null || conductor.apellidos().isBlank()) {
                throw conflicto("Completa los nombres y apellidos del conductor.");
            }
            if (conductor.licencia() == null || !conductor.licencia().trim().matches("(?i)[A-Z0-9-]*[0-9][A-Z0-9-]*")) {
                throw conflicto("Ingresa el número de la licencia de conducir; ejemplo Q12345678.");
            }
            if (!PlacaVehicular.valida(solicitud.placa())) throw conflicto(PlacaVehicular.MENSAJE);
        } else {
            throw conflicto("Selecciona transporte propio o agencia.");
        }
    }

    private static boolean destinatarioGuiaValido(String nombre, String tipo, String numero) {
        if (nombre == null || nombre.isBlank() || nombre.length() > 200 || numero == null) return false;
        if ("DNI".equals(tipo)) return numero.matches("[0-9]{8}") && !"99999999".equals(numero);
        if (!"RUC".equals(tipo) || !numero.matches("[0-9]{11}")) return false;
        try {
            ConfiguracionServiceImpl.validarRuc(numero);
            return true;
        } catch (IllegalArgumentException ex) {
            return false;
        }
    }

    private List<Linea> lineasDisponiblesGuia(UUID ventaId, Datos original) {
        var anteriores = jdbc.query(SELECT_DOCUMENTO + " WHERE ambiente = ? AND venta_id = ? AND tipo = 'GUIA_REMISION'",
                (rs, i) -> registro(rs), ambienteActual(), ventaId);
        // Incluso un resultado incierto conserva su reserva hasta que se resuelva fiscalmente.
        var reservadas = new java.util.HashMap<UUID, BigDecimal>();
        for (Registro guia : anteriores) {
            for (Linea linea : guia.datos().lineas()) {
                if (linea.detalleVentaId() == null) return List.of();
                reservadas.merge(linea.detalleVentaId(), linea.cantidad(), BigDecimal::add);
            }
        }
        return original.lineas().stream().filter(l -> !"SERVICIO".equals(l.unidad()) && !"ZZ".equals(l.unidad()))
                .filter(l -> anteriores.isEmpty() || l.detalleVentaId() != null)
                .map(l -> cantidadGuia(l, l.cantidad().subtract(reservadas.getOrDefault(l.detalleVentaId(), BigDecimal.ZERO))))
                .filter(l -> l.cantidad().signum() > 0).toList();
    }

    private static Linea cantidadGuia(Linea linea, BigDecimal cantidad) {
        return new Linea(linea.nombre(), linea.presentacion(), cantidad, linea.precioConIgv(), linea.neto(),
                linea.tasaIgv(), linea.igv(), linea.total(), linea.unidad(), linea.codigoInterno(), linea.afectacion(), linea.detalleVentaId());
    }

    private Registro originalFiscal(UUID ventaId) {
        return jdbc.query(SELECT_DOCUMENTO + """
                WHERE ambiente = ? AND venta_id = ? AND tipo IN ('FACTURA','BOLETA')
                  AND estado IN ('ACEPTADO','CON_OBSERVACION') AND proveedor = ?
                """, (rs, i) -> registro(rs), ambienteActual(), ventaId, proveedor.codigo())
                .stream().findFirst().orElseThrow(() -> conflicto("Se requiere el comprobante fiscal aceptado de la venta."));
    }

    private void exigirSinBaja(UUID ventaId) {
        if (Boolean.TRUE.equals(jdbc.queryForObject("SELECT EXISTS (SELECT 1 FROM documentos_fiscales WHERE ambiente = ? AND venta_id = ? AND tipo IN ('BAJA_BOLETA','BAJA_FACTURA'))",
                Boolean.class, ambienteActual(), ventaId))) throw conflicto("El comprobante ya tiene una baja registrada; consulta su resultado.");
    }

    @Override
    public Comprobante emitirBajaBoleta(String email, UUID ventaId, String motivo, boolean noOtorgada) {
        return emitirBaja(email, ventaId, motivo, noOtorgada, "BOLETA");
    }

    @Override
    public Comprobante emitirBajaFactura(String email, UUID ventaId, String motivo, boolean noOtorgada) {
        return emitirBaja(email, ventaId, motivo, noOtorgada, "FACTURA");
    }

    private Comprobante emitirBaja(String email, UUID ventaId, String motivo, boolean noOtorgada, String tipoOriginal) {
        exigirProveedor();
        if (!"SANDBOX".equals(ambienteActual()) || !esquemaBajasDisponible()
                || ("FACTURA".equals(tipoOriginal) && !esquemaBajasFacturaDisponible())) {
            throw conflicto("La baja está disponible en Sandbox con la migración fiscal correspondiente.");
        }
        String tipoBaja = "BAJA_" + tipoOriginal;
        if (!noOtorgada) throw conflicto("Confirma que el comprobante no fue otorgado al cliente.");
        String justificacion = validarMotivoRegularizacion(motivo);
        return enviar(transaccion.execute(status -> {
            Acceso acceso = acceso(email);
            if (acceso.sedeId() != null) throw new AccessDeniedException("La baja fiscal requiere un administrador.");
            Venta venta = entidades.find(Venta.class, ventaId, LockModeType.PESSIMISTIC_WRITE);
            if (venta == null) throw new ResourceNotFoundException("Venta no encontrada");
            UUID sedeId = venta.getSede().getId();
            var existentes = jdbc.query(SELECT_DOCUMENTO + " WHERE ambiente = ? AND venta_id = ? AND tipo = ?",
                    (rs, i) -> registro(rs), ambienteActual(), ventaId, tipoBaja);
            if (!existentes.isEmpty()) return new Preparacion(existentes.get(0), false);
            if (bajasCandidatas(sedeId, tipoOriginal).stream().noneMatch(baja -> ventaId.equals(baja.ventaId()))) {
                throw conflicto("Se requiere un comprobante anulado comercialmente, dentro del plazo y sin otras correcciones o guías fiscales.");
            }
            Registro origen = originalFiscal(ventaId);
            Datos base = origen.datos();
            NotaCredito referencia = new NotaCredito(tipoOriginal, origen.serie(), origen.correlativo(), null, justificacion);
            Datos datos = new Datos(base.emisor(), base.sede(), base.direccionSede(), base.receptor(), base.tipoDocumento(),
                    base.documento(), base.direccionReceptor(), base.fechaVenta(), base.ticket(), base.moneda(), base.neto(),
                    base.igv(), base.total(), base.lineas(), referencia, null);
            UUID id = UUID.randomUUID();
            LocalDate fecha = LocalDate.now(java.time.ZoneId.of("America/Lima"));
            proveedor.validar(new Solicitud(id, sedeId, tipoBaja, datos, null, origen.serie(), origen.correlativo(), fecha, origen.anexo()));
            String copia;
            try { copia = JSON.writeValueAsString(datos); }
            catch (JsonProcessingException e) { throw new IllegalStateException("No se pudo preparar la baja fiscal.", e); }
            jdbc.update("""
                    INSERT INTO documentos_fiscales (id, venta_id, sede_id, creado_por, emisor_ruc, tipo, proveedor, monto, datos,
                        estado, mensaje, ambiente, serie, correlativo, fecha_emision, anexo)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, CAST(? AS jsonb), 'INCIERTO', ?, ?, ?, ?, ?, ?)
                    """, id, ventaId, sedeId, acceso.usuarioId(), base.emisor().ruc(), tipoBaja, proveedor.codigo(), origen.monto(), copia,
                    "Baja por verificar.", ambienteActual(), origen.serie(), origen.correlativo(), fecha, origen.anexo());
            return new Preparacion(buscar(id, sedeId), true);
        }));
    }

    private static ResponseStatusException conflicto(String mensaje) {
        return new ResponseStatusException(HttpStatus.CONFLICT, mensaje);
    }

    private Preparacion registrar(Acceso acceso, UUID ventaId, UUID sedeId, String tipo, Datos datos,
                                  UUID devolucionId, UUID despachoId) {
        return registrar(acceso, ventaId, sedeId, tipo, datos, devolucionId, despachoId, null);
    }

    private Preparacion registrar(Acceso acceso, UUID ventaId, UUID sedeId, String tipo, Datos datos,
                                  UUID devolucionId, UUID despachoId, UUID pagoAnticipoId) {
        return registrar(acceso, ventaId, sedeId, tipo, datos, devolucionId, despachoId, pagoAnticipoId, null);
    }

    private Preparacion registrar(Acceso acceso, UUID ventaId, UUID sedeId, String tipo, Datos datos,
                                  UUID devolucionId, UUID despachoId, UUID pagoAnticipoId, UUID documentoOrigenId) {
        UUID id = UUID.randomUUID();
        Emisor emisor = datos.emisor();
        PlanEmision plan;
        String correlativo = null;
        try {
            plan = proveedor.planificar(sedeId, tipo, datos);
            if (datos.regularizacion() != null && plan == null) {
                throw new IllegalArgumentException("El proveedor debe reservar una fecha de emisión para regularizar.");
            }
            if (plan != null && ("FACTURA".equals(tipo) || "BOLETA".equals(tipo))) {
                var plazo = PlazoEmisionFiscal.evaluar(java.time.LocalDateTime.parse(datos.fechaVenta()));
                boolean ordinaria = datos.regularizacion() == null && plazo.estado() == PlazoEmisionFiscal.Estado.EN_PLAZO
                        && plan.fechaEmision().equals(plazo.fechaOperacion());
                boolean extemporanea = datos.regularizacion() != null && plazo.estado() == PlazoEmisionFiscal.Estado.VENCIDO
                        && plan.fechaEmision().equals(LocalDate.now(java.time.ZoneId.of("America/Lima")))
                        && plan.fechaEmision().isAfter(plazo.fechaOperacion())
                        && plazo.fechaOperacion().toString().equals(datos.regularizacion().fechaOperacion());
                if (!ordinaria && !extemporanea) {
                    throw new IllegalArgumentException("La fecha fiscal de la operación dejó de estar habilitada para emisión ordinaria.");
                }
            }
            if (plan != null) correlativo = reservarCorrelativo(sedeId, emisor.ruc(), tipo, plan);
            proveedor.validar(new Solicitud(id, sedeId, tipo, datos, null,
                    plan == null ? null : plan.serie(), correlativo,
                    plan == null ? null : plan.fechaEmision(), plan == null ? null : plan.anexo()));
        } catch (IllegalArgumentException ex) {
            throw new ResponseStatusException(HttpStatus.UNPROCESSABLE_ENTITY, ex.getMessage());
        }
        String copia;
        try {
            copia = JSON.writeValueAsString(datos);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("No se pudieron preparar los datos fiscales.", e);
        }
        jdbc.update("""
                INSERT INTO documentos_fiscales (id, venta_id, sede_id, creado_por, emisor_ruc, tipo,
                    proveedor, monto, datos, estado, mensaje, ambiente, serie, correlativo, fecha_emision, anexo,
                    devolucion_id, despacho_id, pago_anticipo_id, documento_origen_id)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, CAST(? AS jsonb), 'INCIERTO', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """, id, ventaId, sedeId, acceso.usuarioId(), emisor.ruc(), tipo,
                proveedor.codigo(), datos.montoFiscal(), copia, "Resultado por verificar.", ambienteActual(),
                plan == null ? null : plan.serie(), correlativo,
                plan == null ? null : plan.fechaEmision(), plan == null ? null : plan.anexo(), devolucionId, despachoId, pagoAnticipoId, documentoOrigenId);
        return new Preparacion(buscar(id, sedeId), true);
    }

    private static Regularizacion verificarOportunidadEmision(java.time.LocalDateTime registro, String motivo) {
        var plazo = PlazoEmisionFiscal.evaluar(registro);
        if (motivo != null) {
            if (plazo.estado() != PlazoEmisionFiscal.Estado.VENCIDO) throw conflicto("Solo se regularizan operaciones con fecha fiscal anterior verificable.");
            return new Regularizacion(plazo.fechaOperacion().toString(), java.time.YearMonth.from(plazo.fechaOperacion()).toString(), motivo, "PENDIENTE");
        }
        if (plazo.estado() != PlazoEmisionFiscal.Estado.EN_PLAZO) {
            throw conflicto("La operación no puede emitirse por el flujo ordinario fuera de su fecha fiscal. Requiere regularización contable.");
        }
        return null;
    }

    private static String validarMotivoRegularizacion(String motivo) {
        if (motivo == null || motivo.trim().isEmpty() || motivo.trim().length() > 500) {
            throw new IllegalArgumentException("Indica un motivo de regularización de hasta 500 caracteres.");
        }
        return motivo.trim();
    }

    private String reservarCorrelativo(UUID sedeId, String ruc, String tipo, PlanEmision plan) {
        var numeros = jdbc.query("""
                INSERT INTO correlativos_fiscales (ambiente, emisor_ruc, tipo, serie, sede_id, ultimo_correlativo)
                VALUES (?, ?, ?, ?, ?, ?)
                ON CONFLICT (ambiente, emisor_ruc, tipo, serie) DO UPDATE
                SET ultimo_correlativo = GREATEST(correlativos_fiscales.ultimo_correlativo,
                    EXCLUDED.ultimo_correlativo - 1) + 1
                WHERE correlativos_fiscales.sede_id = EXCLUDED.sede_id
                    AND correlativos_fiscales.ultimo_correlativo < 99999999
                RETURNING ultimo_correlativo
                """, (rs, i) -> rs.getLong(1), ambienteActual(), ruc, tipo, plan.serie(), sedeId, plan.ultimoCorrelativo() + 1);
        if (numeros.isEmpty()) throw new IllegalArgumentException("La serie fiscal pertenece a otra sede o agotó su numeración.");
        return numeros.get(0).toString();
    }

    @Override
    public Comprobante consultar(String email, UUID id) {
        Registro registro = autorizado(email, id);
        if (registro.estado() != Estado.INCIERTO && registro.evidencias().containsAll(List.of("pdf", "xml", "cdr"))) return registro.vista();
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
        Registro registro = buscar(id, acceso.sedeId());
        if (!ambienteActual().equals(registro.ambiente())) throw new ResourceNotFoundException("Comprobante fiscal no encontrado");
        return registro;
    }

    private Registro buscar(UUID id, UUID sedeId) {
        return jdbc.query(SELECT_DOCUMENTO + (sedeId == null ? " WHERE id = ?" : CAMPO_SEDE + " AND id = ?"),
                (rs, i) -> registro(rs), sedeId == null ? new Object[]{id} : new Object[]{sedeId, id})
                .stream().findFirst().orElseThrow(() -> new ResourceNotFoundException("Comprobante fiscal no encontrado"));
    }

    private Comprobante resolver(Registro registro, Resultado resultado) {
        Objects.requireNonNull(resultado, "Respuesta del proveedor ausente");
        if ((registro.serie() != null && !registro.serie().equals(resultado.serie()))
                || (registro.correlativo() != null && !registro.correlativo().equals(resultado.correlativo()))
                || (registro.fechaEmision() != null && !registro.fechaEmision().equals(resultado.fechaEmision()))) {
            throw new IllegalStateException("La respuesta no corresponde a la identidad fiscal reservada.");
        }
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
                        hash_fiscal = COALESCE(hash_fiscal, ?), actualizado_en = now()
                    WHERE id = ? AND estado = 'INCIERTO'
                    """, resultado.estado().name(), Objects.requireNonNullElse(resultado.mensaje(), ""),
                    resultado.codigo(), resultado.idExterno(), resultado.serie(),
                    resultado.correlativo(), resultado.fechaEmision(), resultado.hash(), registro.id());
            Registro actual = buscar(registro.id(), registro.sedeId());
            if (cambios > 0 || actual.estado() == resultado.estado()) {
                if (cambios == 0 && resultado.hash() != null) {
                    jdbc.update("UPDATE documentos_fiscales SET hash_fiscal = COALESCE(hash_fiscal, ?) WHERE id = ?",
                            resultado.hash(), registro.id());
                }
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
            Registro actualizado = buscar(registro.id(), registro.sedeId());
            if (actualizado.ventaId() != null && Set.of("FACTURA", "BOLETA").contains(actualizado.tipo())) {
                String estadoPedido = switch (actualizado.estado()) {
                    case ACEPTADO, CON_OBSERVACION -> "ACEPTADO";
                    case RECHAZADO -> "RECHAZADO";
                    default -> "ENVIADO";
                };
                jdbc.update("UPDATE pedidos_web p SET estado_comprobante = ? FROM ventas v WHERE v.id = ? AND v.referencia_pedido_online = 'pedido:' || CAST(p.id AS text)",
                        estadoPedido, actualizado.ventaId());
            }
            return actualizado.vista();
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
        String unidad = detalle.getProducto() == null ? "SERVICIO"
                : detalle.getFraccion() != null ? "UNIDAD" : detalle.getProducto().getUnidad();
        String sku = detalle.getProducto() == null ? null : detalle.getProducto().getCodigoSku();
        String afectacion = detalle.getProducto() == null ? "10" : detalle.getProducto().getTipoAfectacion();
        return new Linea(nombre, presentacion, detalle.getCantidad(), detalle.getPrecioUnitarioConIgv(),
                detalle.getValorUnitarioNeto(), detalle.getPorcentajeIgv(), detalle.getIgvLinea(), detalle.getSubtotal(),
                unidad, sku, afectacion, detalle.getId());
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
                Arrays.asList((String[]) rs.getArray("evidencias").getArray()), rs.getString("ambiente"),
                rs.getString("anexo"), rs.getString("hash_fiscal"), rs.getObject("pago_anticipo_id", UUID.class));
    }

    private record Registro(UUID id, UUID ventaId, UUID sedeId, String tipo, BigDecimal monto, Datos datos,
                            String proveedor, String idExterno, String serie, String correlativo, LocalDate fechaEmision,
                            Estado estado, String mensaje, String codigoResultado, List<String> evidencias,
                            String ambiente, String anexo, String hashFiscal, UUID pagoAnticipoId) {
        Solicitud solicitud() { return new Solicitud(id, sedeId, tipo, datos, idExterno, serie, correlativo, fechaEmision, anexo); }

        Comprobante vista() {
            String referencia = serie != null && correlativo != null ? serie + "-" + correlativo : id.toString();
            return new Comprobante(id, ventaId, sedeId, datos.emisor().ruc(), tipo, referencia, estado, mensaje,
                    monto, evidencias, proveedor, idExterno, serie, correlativo, fechaEmision, codigoResultado, ambiente, hashFiscal, pagoAnticipoId,
                    PlazoEmisionFiscal.limiteRemisionIndividual(tipo, fechaEmision, datos.nota() == null ? null : datos.nota().tipoOriginal()), datos.regularizacion());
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
