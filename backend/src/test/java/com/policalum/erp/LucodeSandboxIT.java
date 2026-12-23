package com.policalum.erp;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.policalum.erp.application.dto.request.AdelantoPreformaRequestDTO;
import com.policalum.erp.application.dto.request.AperturaCajaRequestDTO;
import com.policalum.erp.application.dto.request.CancelarPreformaRequestDTO;
import com.policalum.erp.application.dto.request.CierreCajaRequestDTO;
import com.policalum.erp.application.dto.request.CompraRequestDTO;
import com.policalum.erp.application.dto.request.ConfirmarPreformaRequestDTO;
import com.policalum.erp.application.dto.request.DetalleCompraCommandDTO;
import com.policalum.erp.application.dto.request.DetallePreformaRequestDTO;
import com.policalum.erp.application.dto.request.PagoVentaCommandDTO;
import com.policalum.erp.application.dto.request.PreformaVentaRequestDTO;
import com.policalum.erp.application.dto.request.RegistrarVentaRequestDTO;
import com.policalum.erp.application.dto.request.LineaVentaCommandDTO;
import com.policalum.erp.domain.enums.*;
import com.policalum.erp.domain.model.*;
import com.policalum.erp.infrastructure.repository.*;
import com.policalum.erp.infrastructure.facturacion.lucode.LucodeSandboxTransportePrueba;
import com.policalum.erp.infrastructure.facturacion.lucode.LucodeSandboxTransportePrueba.ControlTransporte;
import java.io.ByteArrayInputStream;
import java.math.BigDecimal;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import javax.sql.DataSource;
import javax.xml.XMLConstants;
import javax.xml.parsers.DocumentBuilderFactory;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.core.io.FileSystemResource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.init.ResourceDatabasePopulator;
import org.springframework.context.annotation.Import;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.w3c.dom.Document;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Prueba contractual voluntaria: llama al sandbox real desde el servidor ERP,
 * con autenticación HTTP, PostgreSQL desechable y configuración externa al código productivo.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = {
        "app.seed.enabled=false", "spring.jpa.hibernate.ddl-auto=create-drop", "server.address=127.0.0.1",
        "app.facturacion.habilitada=true", "app.facturacion.proveedor=lucode",
        "app.facturacion.lucode.ambiente=SANDBOX", "spring.cloud.config.enabled=false"
})
@EnabledIfEnvironmentVariable(named = "POLICALUM_LUCODE_SANDBOX_IT", matches = "true")
@Import(LucodeSandboxTransportePrueba.class)
@org.springframework.test.annotation.DirtiesContext(classMode = org.springframework.test.annotation.DirtiesContext.ClassMode.AFTER_EACH_TEST_METHOD)
class LucodeSandboxIT {
    private static final String FISCAL = "/api/v1/facturacion-electronica";
    private static final String PREFORMA = "/api/v1/preformas";
    private static final String CAJA = "/api/v1/turnos-caja";
    private static final BigDecimal TOTAL = new BigDecimal("236.00");
    private static final BigDecimal ADELANTO = new BigDecimal("177.00");
    private static final BigDecimal SALDO = TOTAL.subtract(ADELANTO);
    private static final BigDecimal INICIAL = new BigDecimal("100.00");
    private static final String IZIPAY_HASH_IT = UUID.randomUUID().toString();
    private static final String IZIPAY_COMERCIO_IT = "QA-IT";
    private static final java.util.Set<String> SERIES_GENERADAS = new java.util.HashSet<>();
    private static final List<SedePrueba> SEDES = List.of(
            SedePrueba.crear("Quintana", "1"), SedePrueba.crear("Chicago", "2"));
    private static final SedePrueba SEDE_BAJA = SedePrueba.crear("Baja", "1");

    @DynamicPropertySource
    static void configurar(DynamicPropertyRegistry registro) {
        String url = requerido("POLICALUM_IT_DB_URL");
        if (!url.matches("(?i)jdbc:postgresql://127\\.0\\.0\\.1:[0-9]+/erppoli_it_[A-Za-z0-9_]+")) {
            throw new IllegalStateException("Usar PostgreSQL local aislado erppoli_it_*.");
        }
        registro.add("spring.datasource.url", () -> url);
        registro.add("spring.datasource.username", () -> "postgres");
        registro.add("spring.datasource.password", () -> "");
        registro.add("app.facturacion.lucode.token", () -> requerido("LUCODE_TOKEN"));
        registro.add("app.facturacion.lucode.ruc", () -> requerido("LUCODE_RUC"));
        registro.add("policalum.izipay.enabled", () -> true);
        registro.add("policalum.izipay.hash-key", () -> IZIPAY_HASH_IT);
        registro.add("policalum.izipay.merchant-code", () -> IZIPAY_COMERCIO_IT);
        var sedesConfiguradas = new java.util.ArrayList<>(SEDES);
        sedesConfiguradas.add(SEDE_BAJA);
        for (SedePrueba sede : sedesConfiguradas) {
            String emisor = "app.facturacion.emisores." + sede.id() + ".";
            registro.add(emisor + "ruc", () -> requerido("LUCODE_RUC"));
            registro.add(emisor + "razon-social", () -> requerido("LUCODE_RAZON_SOCIAL"));
            registro.add(emisor + "direccion-fiscal", () -> requerido("LUCODE_DIRECCION_FISCAL"));
            registro.add(emisor + "ubigeo", () -> requerido("LUCODE_UBIGEO"));
            String fiscal = "app.facturacion.lucode.sedes." + sede.id() + ".";
            registro.add(fiscal + "anexo", () -> requerido("LUCODE_ANEXO_" + sede.numero()));
            for (var serie : sede.series().entrySet()) {
                registro.add(fiscal + serie.getKey() + ".codigo", serie::getValue);
                registro.add(fiscal + serie.getKey() + ".ultimo-correlativo", () -> "0");
            }
        }
    }

    @LocalServerPort int puerto;
    @Autowired DataSource dataSource;
    @Autowired JdbcTemplate jdbc;
    @Autowired SedeRepository sedes;
    @Autowired RolRepository roles;
    @Autowired UserRepository usuarios;
    @Autowired AlmacenRepository almacenes;
    @Autowired ProveedorRepository proveedores;
    @Autowired ProductoRepository productos;
    @Autowired ClienteRepository clientes;
    @Autowired SerieComprobanteRepository series;
    @Autowired StockRepository stock;
    @Autowired KardexRepository kardex;
    @Autowired PagoVentaRepository pagos;
    @Autowired VentaRepository ventas;
    @Autowired ServicioRepository servicios;
    @Autowired OrdenDespachoRepository despachos;
    @Autowired PasswordEncoder passwordEncoder;
    @Autowired ControlTransporte transporte;
    @Autowired PedidoWebRepository pedidosWeb;
    @Autowired DetallePedidoWebRepository detallesWeb;
    @Autowired ReservaPedidoRepository reservasWeb;
    @Autowired PagoPedidoWebRepository pagosWeb;
    @Autowired com.policalum.erp.application.service.serviceImpl.IzipayWebhookService webhookIzipay;

    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();
    private final ObjectMapper json = new ObjectMapper().findAndRegisterModules();

    @Test
    void emiteFacturaYBoletaConAdelantosEnDosSedes() throws Exception {
        aplicarMigraciones();
        Rol admin = roles.save(Rol.builder().nombre(RolNombre.ROLE_ADMIN).permisosJson(Map.of()).build());
        Proveedor proveedor = proveedores.save(Proveedor.builder().nombreRazon("Proveedor de prueba")
                .tipoDocumento("RUC").numeroDocumento("20608762818").activo(true).build());
        Producto producto = productos.save(Producto.builder().proveedor(proveedor)
                .nombre("Plancha de prueba").codigoSku("IT-" + UUID.randomUUID()).tipo(TipoProducto.FISICO)
                .precioCompra(new BigDecimal("80")).precioVentaBase(new BigDecimal("118.00")).unidad("UNID")
                .esFraccionable(false).activo(true).incluyeIgv(true).build());
        Cliente receptorFactura = clientes.save(Cliente.builder().nombre("Cliente factura de prueba")
                .tipoDocumento("RUC").numeroDocumento("20608762818").direccion(requerido("LUCODE_DIRECCION_FISCAL")).build());
        Cliente receptorBoleta = clientes.save(Cliente.builder().nombre("Cliente boleta de prueba")
                .tipoDocumento("DNI").numeroDocumento("12345678").direccion(requerido("LUCODE_DIRECCION_FISCAL")).build());

        SEDES.forEach(this::registrarSede);
        Sede sedeGuia = null;
        Almacen almacenGuia = null;
        UUID ventaGuia = null;
        String tokenGuia = null;
        for (int i = 0; i < SEDES.size(); i++) {
            SedePrueba sede = SEDES.get(i);
            Sede entidad = sedes.findById(sede.id()).orElseThrow();
            Almacen almacen = almacenes.save(Almacen.builder().sede(entidad).nombre("Almacen de prueba").activo(true).build());
            String token = iniciarSesion(admin, entidad);
            post("/api/v1/compras", new CompraRequestDTO(proveedor.getId(), sede.id(), "F001-" + (i + 1),
                    LocalDate.now(), Moneda.PEN, "Compra sandbox",
                    List.of(new DetalleCompraCommandDTO(producto.getId(), null, almacen.getId(),
                            BigDecimal.TEN, new BigDecimal("94.40")))), token, 201);
            assertThat(cantidad(almacen, producto)).isEqualByComparingTo("10");
            TipoComprobante tipo = i == 0 ? TipoComprobante.FACTURA : TipoComprobante.BOLETA;
            Cliente receptor = i == 0 ? receptorFactura : receptorBoleta;
            UUID ventaId = flujoAdelanto(sede, almacen, producto, receptor, tipo, token);
            if (i == 0) {
                sedeGuia = entidad;
                almacenGuia = almacen;
                ventaGuia = ventaId;
                tokenGuia = token;
            } else {
                pruebaDevolucionAnticipo(sede, almacen, producto, receptorBoleta, token);
                pruebaDevolucionVentaConAnticipos(ventaId, almacen, producto, token);
                pruebaBoletasOcasionales(sede, almacen, producto, receptorFactura, token);
                pruebaBajaBoleta(sede, almacen, producto, token);
                pruebaConciliacionHistorica(sede, almacen, producto, token);
            }
        }
        pruebaGuia(sedeGuia, ventaGuia, tokenGuia);
        pruebaAnulacionVentaConAnticipos(ventaGuia, tokenGuia);
        pruebaFacturaPedidoWeb(sedeGuia, almacenGuia, producto, receptorFactura, TipoComprobante.FACTURA, tokenGuia);
        pruebaFacturaPedidoWeb(sedeGuia, almacenGuia, producto, receptorBoleta, TipoComprobante.BOLETA, tokenGuia);
        assertThat(transporte.perdidas()).isEqualTo(4);
        assertThat(jdbc.queryForObject("""
                SELECT count(*) FROM (SELECT emisor_ruc, tipo, serie, correlativo FROM documentos_fiscales
                WHERE ambiente = 'SANDBOX' GROUP BY 1,2,3,4 HAVING count(*) > 1) duplicados
                """, Integer.class)).isZero();
        assertThat(jdbc.queryForObject("SELECT count(*) FROM documentos_fiscales WHERE estado = 'INCIERTO'", Integer.class)).isZero();
        System.out.printf("LUCODE_SANDBOX_INTEGRIDAD | pérdidas recuperadas=%d | envíos=%d | consultas=%d | duplicados=0%n",
                transporte.perdidas(), transporte.emisiones(), transporte.consultas());
    }

    private void aplicarMigraciones() {
        for (String migracion : List.of("20261218_documentos_fiscales.sql", "20261219_lucode.sql",
                "20261220_adelantos_preforma.sql", "20261221_anticipos_fiscales.sql", "20261222_correcciones_anticipos.sql",
                "20261223_bajas_boletas.sql", "20261223_bajas_facturas.sql", "20261224_notas_debito.sql", "20261224_reembolsos_izipay.sql")) {
            new ResourceDatabasePopulator(new FileSystemResource("sql/" + migracion)).execute(dataSource);
        }
    }

    @Test
    void bajaFacturaNoOtorgadaEnSandbox() throws Exception {
        aplicarMigraciones();
        Rol admin = roles.save(Rol.builder().nombre(RolNombre.ROLE_ADMIN).permisosJson(Map.of()).build());
        Proveedor proveedor = proveedores.save(Proveedor.builder().nombreRazon("Proveedor de prueba")
                .tipoDocumento("RUC").numeroDocumento("20608762818").activo(true).build());
        Producto producto = productos.save(Producto.builder().proveedor(proveedor).nombre("Plancha prueba baja")
                .codigoSku("IT-" + UUID.randomUUID()).tipo(TipoProducto.FISICO).precioCompra(new BigDecimal("80"))
                .precioVentaBase(new BigDecimal("118.00")).unidad("UNID").esFraccionable(false).activo(true).incluyeIgv(true).build());
        Cliente cliente = clientes.save(Cliente.builder().nombre("Cliente factura QA").tipoDocumento("RUC")
                .numeroDocumento("20608762818").direccion(requerido("LUCODE_DIRECCION_FISCAL")).build());
        SedePrueba sede = SEDE_BAJA;
        registrarSede(sede);
        Sede entidad = sedes.findById(sede.id()).orElseThrow();
        Almacen almacen = almacenes.save(Almacen.builder().sede(entidad).nombre("Almacen de prueba").activo(true).build());
        String token = iniciarSesion(admin, entidad);
        post("/api/v1/compras", new CompraRequestDTO(proveedor.getId(), sede.id(), "F001-1", LocalDate.now(),
                Moneda.PEN, "Compra sandbox", List.of(new DetalleCompraCommandDTO(producto.getId(), null, almacen.getId(),
                BigDecimal.TEN, new BigDecimal("94.40")))), token, 201);
        UUID turno = UUID.fromString(abrir(sede, token));
        BigDecimal precio = new BigDecimal("118.00");
        var solicitud = new RegistrarVentaRequestDTO(sede.id(), almacen.getId(), cliente.getId(), turno, TipoComprobante.FACTURA,
                CanalVenta.LOCAL, null, null, null, List.of(new LineaVentaCommandDTO(producto.getId(), null, null, BigDecimal.ONE)),
                List.of(new PagoVentaCommandDTO(MetodoPago.EFECTIVO, precio, null)));
        UUID venta = UUID.fromString(post("/api/v1/ventas", solicitud, token, 201).path("id").asText());
        comprobarDocumento(post(FISCAL + "/emitir", Map.of("ventaId", venta), token, 200), precio, token, "factura para baja");
        var peticion = Map.of("ventaId", venta, "motivo", "Factura no otorgada QA", "noOtorgada", true);
        String ruta = FISCAL + "/bajas-factura/emitir";
        post(ruta, peticion, token, 409);
        post("/api/v1/ventas/" + venta + "/anulacion", Map.of("motivo", "Anulación comercial QA"), token, 200);
        assertThat(cantidad(almacen, producto)).isEqualByComparingTo("10");
        JsonNode baja = post(ruta, peticion, token, 200);
        assertThat(baja.path("tipo").asText()).isEqualTo("BAJA_FACTURA");
        comprobarRepeticion(ruta, peticion, baja, token);
        JsonNode confirmada = post(FISCAL + "/" + baja.path("id").asText() + "/consultar", Map.of(), token, 200);
        assertThat(confirmada.path("estado").asText()).isEqualTo("ACEPTADO");
        post(FISCAL + "/notas-credito/emitir", Map.of("ventaId", venta), token, 409);
        post(CAJA + "/" + turno + "/cierre", new CierreCajaRequestDTO(INICIAL, "Sandbox baja factura"), token, 200);
        System.out.println("LUCODE_SANDBOX_BAJA_FACTURA | ANULADO | stock y caja conservados");
    }

    @Test
    void notaDebitoYResumenDiarioEnSandbox() throws Exception {
        aplicarMigraciones();
        Rol admin = roles.save(Rol.builder().nombre(RolNombre.ROLE_ADMIN).permisosJson(Map.of()).build());
        SedePrueba sede = SEDE_BAJA;
        registrarSede(sede);
        Sede entidad = sedes.findById(sede.id()).orElseThrow();
        Almacen almacen = almacenes.save(Almacen.builder().sede(entidad).nombre("Almacen QA").activo(true).build());
        Servicio servicio = servicios.save(Servicio.builder().nombre("Servicio adicional QA").precio(new BigDecimal("118.00")).activo(true).build());
        Cliente cliente = clientes.save(Cliente.builder().nombre("Cliente QA").tipoDocumento("RUC")
                .numeroDocumento("20608762818").direccion(requerido("LUCODE_DIRECCION_FISCAL")).build());
        String token = iniciarSesion(admin, entidad);
        UUID turno = UUID.fromString(abrir(sede, token));
        for (TipoComprobante tipo : List.of(TipoComprobante.FACTURA, TipoComprobante.BOLETA)) {
            var solicitud = new RegistrarVentaRequestDTO(sede.id(), almacen.getId(), cliente.getId(), turno, tipo,
                    CanalVenta.LOCAL, null, null, null, List.of(new LineaVentaCommandDTO(null, null, servicio.getId(), BigDecimal.ONE)),
                    List.of(new PagoVentaCommandDTO(MetodoPago.EFECTIVO, new BigDecimal("118.00"), null)));
            UUID base = UUID.fromString(post("/api/v1/ventas", solicitud, token, 201).path("id").asText());
            UUID cargo = UUID.fromString(post("/api/v1/ventas", solicitud, token, 201).path("id").asText());
            comprobarDocumento(post(FISCAL + "/emitir", Map.of("ventaId", base), token, 200), new BigDecimal("118.00"), token, "base nota débito");
            var peticion = Map.of("ventaOriginalId", base, "ventaCargoId", cargo, "motivo", "Aumento de valor por servicio adicional QA");
            String ruta = FISCAL + "/notas-debito/emitir";
            JsonNode nota = comprobarDocumento(post(ruta, peticion, token, 200), new BigDecimal("118.00"), token, "nota débito " + tipo);
            assertThat(nota.path("tipo").asText()).isEqualTo("NOTA_DEBITO");
            comprobarRepeticion(ruta, peticion, nota, token);
            post(FISCAL + "/emitir", Map.of("ventaId", cargo), token, 409);
            assertThat(pagos.findByVenta_Id(cargo)).hasSize(1);
        }
        JsonNode resumen = get(FISCAL + "/resumen-diario?sedeId=" + sede.id() + "&fecha="
                + LocalDate.now(ZoneId.of("America/Lima")), token);
        assertThat(resumen).hasSize(2);
        assertThat(resumen.toString()).contains("BOLETA", "NOTA_DEBITO");
    }

    private void pruebaFacturaPedidoWeb(Sede sede, Almacen almacen, Producto producto, Cliente cliente,
                                       TipoComprobante tipo, String token) throws Exception {
        BigDecimal inicial = cantidad(almacen, producto);
        BigDecimal total = new BigDecimal("118.00");
        var ahora = java.time.LocalDateTime.now();
        String numero = "PC-" + LocalDate.now().getYear() + "-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase(java.util.Locale.ROOT);
        var pedido = pedidosWeb.save(PedidoWeb.builder().numero(numero).cliente(cliente).sede(sede)
                .estadoPedido(EstadoPedidoWeb.PENDIENTE_PAGO).estadoPago(EstadoPagoPedido.PROCESANDO)
                .estadoInventario(EstadoInventarioPedido.RESERVADO).estadoDespacho(EstadoDespachoPedido.PENDIENTE)
                .estadoComprobante(EstadoComprobantePedido.PENDIENTE).subtotal(new BigDecimal("100.00"))
                .igv(new BigDecimal("18.00")).total(total).despacho(BigDecimal.ZERO).modalidadEntrega("RECOJO")
                .reservaExpira(ahora.plusHours(1)).build());
        var linea = detallesWeb.save(DetallePedidoWeb.builder().pedido(pedido).productoId(producto.getId())
                .productoNombre(producto.getNombre()).unidad("UNID").cantidad(BigDecimal.ONE).cantidadStock(BigDecimal.ONE)
                .precioUnitario(total).subtotal(total).build());
        var fila = stock.findByAlmacen_IdAndProducto_Id(almacen.getId(), producto.getId()).orElseThrow();
        reservasWeb.save(ReservaPedido.builder().pedido(pedido).detalle(linea).stock(fila).cantidad(BigDecimal.ONE)
                .estado("ACTIVA").expiresAt(pedido.getReservaExpira()).createdAt(ahora).build());
        String orden = numero.replace("-", "").substring(2) + "001";
        String tx = orden + "X" + UUID.randomUUID().toString().substring(0, 8);
        var pago = pagosWeb.save(PagoPedidoWeb.builder().pedido(pedido).proveedor("IZIPAY").transactionId(tx)
                .estado(EstadoPagoPedido.PROCESANDO).monto(total).createdAt(ahora).updatedAt(ahora).build());
        // La pasarela de pago todavía carece de credenciales. Sólo la notificación firmada es una fixture de esta prueba;
        // la emisión y consulta de SUNAT se realizan contra Lucode Sandbox.
        String payload = json.writeValueAsString(Map.of("code", "00", "transactionId", tx,
                "response", Map.of("merchant", Map.of("merchantCode", IZIPAY_COMERCIO_IT), "order", List.of(
                        Map.of("orderNumber", orden, "amount", total.toPlainString(), "currency", "PEN", "stateMessage", "Autorizado")))));
        javax.crypto.Mac mac = javax.crypto.Mac.getInstance("HmacSHA256");
        mac.init(new javax.crypto.spec.SecretKeySpec(IZIPAY_HASH_IT.getBytes(java.nio.charset.StandardCharsets.UTF_8), "HmacSHA256"));
        String firma = java.util.Base64.getEncoder().encodeToString(mac.doFinal(payload.getBytes(java.nio.charset.StandardCharsets.UTF_8)));
        String notificacion = json.writeValueAsString(Map.of("transactionId", tx, "payloadHttp", payload, "signature", firma));
        webhookIzipay.procesar(tx, notificacion);
        webhookIzipay.procesar(tx, notificacion);
        String ruta = "/api/v1/pedidos-web/" + pedido.getId();
        JsonNode documento = comprobarDocumento(post(ruta + "/facturar", Map.of("tipo", tipo.name()), token, 200), total, token, "Pedido web " + tipo);
        assertThat(post(ruta + "/facturar", Map.of("tipo", tipo.name()), token, 200).path("id").asText()).isEqualTo(documento.path("id").asText());
        Venta venta = ventas.findByReferenciaPedidoOnline("pedido:" + pedido.getId()).orElseThrow();
        assertThat(pagos.findByOperacionId(pago.getId())).isPresent();
        assertThat(pagos.findByVenta_Id(venta.getId())).hasSize(1);
        assertThat(jdbc.queryForObject("SELECT count(*) FROM ventas WHERE id = ? AND turno_caja_id IS NULL", Integer.class, venta.getId())).isOne();
        assertThat(jdbc.queryForObject("SELECT count(*) FROM pagos_venta WHERE operacion_id = ? AND turno_cobro_id IS NULL", Integer.class, pago.getId())).isOne();
        assertThat(cantidad(almacen, producto)).isEqualByComparingTo(inicial);
        assertThat(kardex.findByReferenciaIdAndTipoReferencia(venta.getId(), TipoReferencia.VENTA)).isEmpty();
        post(ruta + "/preparar", Map.of(), token, 200);
        post(ruta + "/preparar", Map.of(), token, 409);
        assertThat(cantidad(almacen, producto)).isEqualByComparingTo(inicial.subtract(BigDecimal.ONE));
        assertThat(kardex.findByReferenciaIdAndTipoReferencia(venta.getId(), TipoReferencia.VENTA)).hasSize(1);
        assertThat(pedidosWeb.findById(pedido.getId()).orElseThrow().getEstadoComprobante()).isEqualTo(EstadoComprobantePedido.ACEPTADO);
        System.out.println("LUCODE_SANDBOX_PEDIDO_WEB | pago único, venta única, stock una sola salida, sin turno de caja");
    }

    private void pruebaBoletasOcasionales(SedePrueba sede, Almacen almacen, Producto producto, Cliente receptorFactura, String token) throws Exception {
        UUID turno = UUID.fromString(abrir(sede, token));
        BigDecimal stockInicial = cantidad(almacen, producto);
        BigDecimal precio = new BigDecimal("118.00");
        var sobreLimite = new RegistrarVentaRequestDTO(sede.id(), almacen.getId(), null, turno,
                TipoComprobante.BOLETA, CanalVenta.LOCAL, null, null, null,
                List.of(new LineaVentaCommandDTO(producto.getId(), null, null, new BigDecimal("6"))),
                List.of(new PagoVentaCommandDTO(MetodoPago.EFECTIVO, new BigDecimal("708.00"), null)));
        post("/api/v1/ventas", sobreLimite, token, 400);
        assertThat(cantidad(almacen, producto)).isEqualByComparingTo(stockInicial);
        assertMonto(get(CAJA + "/" + turno + "/resumen", token), "ventasEfectivo", BigDecimal.ZERO);
        for (String modalidad : List.of("directa", "posterior", "extemporanea", "factura extemporanea")) {
            boolean factura = modalidad.startsWith("factura");
            var solicitud = new RegistrarVentaRequestDTO(sede.id(), almacen.getId(), factura ? receptorFactura.getId() : null, turno,
                    factura ? TipoComprobante.FACTURA : TipoComprobante.BOLETA, CanalVenta.LOCAL, null, null, null,
                    List.of(new LineaVentaCommandDTO(producto.getId(), null, null, BigDecimal.ONE)),
                    List.of(new PagoVentaCommandDTO(MetodoPago.EFECTIVO, precio, null)));
            UUID venta = UUID.fromString(post("/api/v1/ventas", solicitud, token, 201).path("id").asText());
            if (!factura) assertThat(ventas.findById(venta).orElseThrow().getCliente()).isNull();
            if (!modalidad.equals("directa")) {
                assertThat(get(FISCAL + "/panel?sedeId=" + sede.id(), token).path("ventas").toString())
                        .contains(venta.toString());
            }
            String ruta = FISCAL + "/emitir";
            Map<String, Object> peticion = Map.of("ventaId", venta);
            java.time.LocalDateTime fechaOriginal = null;
            if (modalidad.endsWith("extemporanea")) {
                jdbc.update("UPDATE ventas SET created_at = created_at - interval '1 month' WHERE id = ?", venta);
                fechaOriginal = jdbc.queryForObject("SELECT created_at FROM ventas WHERE id = ?", java.time.LocalDateTime.class, venta);
                JsonNode vencida = get(FISCAL + "/panel?sedeId=" + sede.id(), token).path("ventas").get(0);
                assertThat(vencida.path("id").asText()).isEqualTo(venta.toString());
                assertThat(vencida.path("plazo").path("estado").asText()).isEqualTo("VENCIDO");
                post(FISCAL + "/emitir", Map.of("ventaId", venta), token, 409);
                assertThat(jdbc.queryForObject("SELECT count(*) FROM documentos_fiscales WHERE venta_id = ?", Integer.class, venta)).isZero();
                ruta = FISCAL + "/regularizar";
                peticion = Map.of("ventaId", venta, "motivo", "Omisión detectada en sandbox");
            }
            JsonNode fiscal = modalidad.equals("directa")
                    ? emitirConRespuestaPerdida(ruta, peticion, token, "/api/v3/documents", "boleta ocasional")
                    : post(ruta, peticion, token, 200);
            fiscal = comprobarDocumento(fiscal, precio, token, factura ? modalidad : "boleta ocasional " + modalidad);
            comprobarRepeticion(ruta, peticion, fiscal, token);
            if (modalidad.equals("directa")) pruebaGuiaOcasional(sede, venta, token);
            if (fechaOriginal != null) {
                var regularizacion = fiscal.path("regularizacion");
                assertThat(regularizacion.path("estadoContable").asText()).isEqualTo("PENDIENTE");
                var fechaFiscalOriginal = fechaOriginal.atZone(ZoneId.systemDefault()).withZoneSameInstant(ZoneId.of("America/Lima")).toLocalDate();
                assertThat(regularizacion.path("fechaOperacion").asText()).isEqualTo(fechaFiscalOriginal.toString());
                assertThat(regularizacion.path("periodoTributario").asText()).isEqualTo(java.time.YearMonth.from(fechaFiscalOriginal).toString());
                assertThat(fiscal.path("fechaEmision").asText()).isEqualTo(LocalDate.now(ZoneId.of("America/Lima")).toString());
                assertThat(jdbc.queryForObject("SELECT created_at FROM ventas WHERE id = ?", java.time.LocalDateTime.class, venta)).isEqualTo(fechaOriginal);
                assertThat(get(FISCAL + "/panel?sedeId=" + sede.id(), token).path("regularizacionesPendientes").toString()).contains(fiscal.path("id").asText());
            }
            assertThat(kardex.findByReferenciaIdAndTipoReferencia(venta, TipoReferencia.VENTA)).hasSize(1);
            assertThat(pagos.findByVenta_Id(venta)).hasSize(1);
        }
        assertThat(cantidad(almacen, producto)).isEqualByComparingTo(stockInicial.subtract(new BigDecimal("4")));
        assertMonto(get(CAJA + "/" + turno + "/resumen", token), "ventasEfectivo", precio.multiply(new BigDecimal("4")));
        post(CAJA + "/" + turno + "/cierre", new CierreCajaRequestDTO(INICIAL.add(precio.multiply(new BigDecimal("4"))), "Sandbox"), token, 200);
    }

    private void pruebaBajaBoleta(SedePrueba sede, Almacen almacen, Producto producto, String token) throws Exception {
        UUID turno = UUID.fromString(abrir(sede, token));
        BigDecimal stockInicial = cantidad(almacen, producto);
        BigDecimal precio = new BigDecimal("118.00");
        var solicitud = new RegistrarVentaRequestDTO(sede.id(), almacen.getId(), null, turno,
                TipoComprobante.BOLETA, CanalVenta.LOCAL, null, null, null,
                List.of(new LineaVentaCommandDTO(producto.getId(), null, null, BigDecimal.ONE)),
                List.of(new PagoVentaCommandDTO(MetodoPago.EFECTIVO, precio, null)));
        UUID venta = UUID.fromString(post("/api/v1/ventas", solicitud, token, 201).path("id").asText());
        JsonNode boleta = post(FISCAL + "/emitir", Map.of("ventaId", venta), token, 200);
        comprobarDocumento(boleta, precio, token, "boleta para baja no otorgada");
        var peticion = Map.of("ventaId", venta, "motivo", "Anulación de prueba no otorgada", "noOtorgada", true);
        post(FISCAL + "/bajas-boleta/emitir", peticion, token, 409);
        post("/api/v1/ventas/" + venta + "/anulacion", Map.of("motivo", "Anulación QA fiscal"), token, 200);
        assertThat(cantidad(almacen, producto)).isEqualByComparingTo(stockInicial);
        post(FISCAL + "/bajas-boleta/emitir", Map.of("ventaId", venta, "motivo", "Prueba", "noOtorgada", false), token, 409);
        assertThat(get(FISCAL + "/panel?sedeId=" + sede.id(), token).path("bajasBoleta").toString()).contains(venta.toString());
        JsonNode baja = post(FISCAL + "/bajas-boleta/emitir", peticion, token, 200);
        assertThat(baja.path("tipo").asText()).isEqualTo("BAJA_BOLETA");
        assertThat(baja.path("idExterno").asText()).isNotBlank();
        assertThat(baja.path("estado").asText()).isEqualTo("INCIERTO");
        comprobarRepeticion(FISCAL + "/bajas-boleta/emitir", peticion, baja, token);
        JsonNode confirmada = post(FISCAL + "/" + baja.path("id").asText() + "/consultar", Map.of(), token, 200);
        assertThat(confirmada.path("estado").asText()).isEqualTo("ACEPTADO");
        assertThat(confirmada.path("codigoResultado").asText()).isEqualTo("ANULADO");
        assertThat(confirmada.path("idExterno").asText()).isEqualTo(baja.path("idExterno").asText());
        post(FISCAL + "/notas-credito/emitir", Map.of("ventaId", venta), token, 409);
        assertThat(cantidad(almacen, producto)).isEqualByComparingTo(stockInicial);
        post(CAJA + "/" + turno + "/cierre", new CierreCajaRequestDTO(INICIAL, "Sandbox baja"), token, 200);
        System.out.println("LUCODE_SANDBOX_RESULTADO | baja boleta | " + confirmada.path("referencia").asText() + " | ANULADO");
    }

    private void pruebaConciliacionHistorica(SedePrueba sede, Almacen almacen, Producto producto, String token) throws Exception {
        UUID turno = UUID.fromString(abrir(sede, token));
        BigDecimal stockInicial = cantidad(almacen, producto);
        BigDecimal total = new BigDecimal("240.00");
        producto.setPrecioVentaBase(new BigDecimal("120.00"));
        producto.setUnidad("BARRA");
        productos.save(producto);
        for (boolean historica : List.of(false, true)) {
            var solicitud = new RegistrarVentaRequestDTO(sede.id(), almacen.getId(), null, turno,
                    TipoComprobante.BOLETA, CanalVenta.LOCAL, null, null, null,
                    List.of(new LineaVentaCommandDTO(producto.getId(), null, null, BigDecimal.ONE),
                            new LineaVentaCommandDTO(producto.getId(), null, null, BigDecimal.ONE)),
                    List.of(new PagoVentaCommandDTO(MetodoPago.EFECTIVO, total, null)));
            JsonNode venta = post("/api/v1/ventas", solicitud, token, 201);
            UUID id = UUID.fromString(venta.path("id").asText());
            assertMonto(venta, "subtotalNeto", new BigDecimal("203.38"));
            assertMonto(venta, "totalIgv", new BigDecimal("36.62"));
            assertMonto(venta, "total", total);
            String ruta = FISCAL + "/emitir";
            Map<String, Object> peticion = Map.of("ventaId", id);
            if (historica) {
                jdbc.update("UPDATE detalle_venta SET valor_unitario_neto = 101.6949 WHERE venta_id = ?", id);
                jdbc.update("UPDATE ventas SET subtotal_neto = 203.39, created_at = created_at - interval '1 month' WHERE id = ?", id);
                ruta = FISCAL + "/regularizar";
                peticion = Map.of("ventaId", id, "motivo", "Conciliación de redondeo histórico");
                jdbc.update("UPDATE ventas SET subtotal_neto = 204.39 WHERE id = ?", id);
                post(ruta, peticion, token, 409);
                jdbc.update("UPDATE ventas SET subtotal_neto = 203.39 WHERE id = ?", id);
            }
            JsonNode fiscal = comprobarDocumento(post(ruta, peticion, token, 200), total, token,
                    historica ? "redondeo histórico extemporáneo" : "redondeo de venta nueva");
            UUID fiscalId = UUID.fromString(fiscal.path("id").asText());
            assertThat(jdbc.queryForObject("SELECT (datos->>'neto')::numeric FROM documentos_fiscales WHERE id = ?", BigDecimal.class, fiscalId)).isEqualByComparingTo("203.38");
            assertThat(jdbc.queryForObject("SELECT total FROM ventas WHERE id = ?", BigDecimal.class, id)).isEqualByComparingTo(total);
            assertThat(jdbc.queryForObject("SELECT subtotal_neto FROM ventas WHERE id = ?", BigDecimal.class, id)).isEqualByComparingTo(historica ? "203.39" : "203.38");
            assertThat(pagos.findByVenta_Id(id)).hasSize(1);
            assertThat(kardex.findByReferenciaIdAndTipoReferencia(id, TipoReferencia.VENTA)).hasSize(2);
            comprobarRepeticion(ruta, peticion, fiscal, token);
        }
        assertThat(cantidad(almacen, producto)).isEqualByComparingTo(stockInicial.subtract(new BigDecimal("4")));
        assertMonto(get(CAJA + "/" + turno + "/resumen", token), "ventasEfectivo", total.multiply(new BigDecimal("2")));
        post(CAJA + "/" + turno + "/cierre", new CierreCajaRequestDTO(INICIAL.add(total.multiply(new BigDecimal("2"))), "Sandbox"), token, 200);
        producto.setPrecioVentaBase(new BigDecimal("118.00"));
        producto.setUnidad("UNID");
        productos.save(producto);
    }

    private void registrarSede(SedePrueba sede) {
        jdbc.update("INSERT INTO sedes(id,nombre,pais,ciudad,direccion,moneda,activa,created_at) VALUES (?,?,?,?,?,?,true,now())",
                sede.id(), sede.nombre() + " SANDBOX", "Peru", "Trujillo", requerido("LUCODE_DIRECCION_SEDE_" + sede.numero()), "PEN");
        Sede entidad = sedes.findById(sede.id()).orElseThrow();
        for (TipoComprobante tipo : TipoComprobante.values()) {
            String serie = switch (tipo) {
                case FACTURA -> "F" + sede.numero() + "00";
                case BOLETA -> "B" + sede.numero() + "00";
                case TICKET -> "T" + sede.numero() + "00";
            };
            series.save(SerieComprobante.builder().sede(entidad).tipoComprobante(tipo).serie(serie)
                    .ultimoCorrelativo(0).activa(true).build());
        }
    }

    private String iniciarSesion(Rol admin, Sede sede) throws Exception {
        String password = UUID.randomUUID().toString();
        String email = "sandbox-" + sede.getId() + "@policalum.test";
        usuarios.save(User.builder().rol(admin).sede(sede).nombreUsuario("sandbox-" + sede.getId())
                .nombre("Sandbox").apellido("ERP").email(email).passwordHash(passwordEncoder.encode(password))
                .activo(true).build());
        JsonNode respuesta = post("/api/v1/auth/login", Map.of("email", email, "password", password), null, 200);
        assertThat(respuesta.path("token").asText()).isNotBlank();
        return respuesta.path("token").asText();
    }

    private UUID flujoAdelanto(SedePrueba sede, Almacen almacen, Producto producto, Cliente receptor,
                                TipoComprobante tipo, String token) throws Exception {
        JsonNode estadoPos = get(FISCAL + "/estado-pos?sedeId=" + sede.id(), token);
        assertThat(estadoPos.path("sedeId").asText()).isEqualTo(sede.id().toString());
        assertThat(estadoPos.path("ruc").asText()).isEqualTo(requerido("LUCODE_RUC"));
        assertThat(estadoPos.path("ambiente").asText()).isEqualTo("SANDBOX");
        assertThat(estadoPos.path("estado").asText()).isEqualTo("CONFIGURADO");
        String turno1 = abrir(sede, token);
        String id = crearPreforma(sede, producto, receptor, token);
        UUID operacion = UUID.randomUUID();
        var primerPago = new AdelantoPreformaRequestDTO(operacion, tipo, MetodoPago.EFECTIVO, ADELANTO, "Sandbox");
        JsonNode preforma = post(PREFORMA + "/" + id + "/adelantos", primerPago, token, 200);
        JsonNode reintento = post(PREFORMA + "/" + id + "/adelantos", primerPago, token, 200);
        assertMonto(reintento, "totalAdelantado", ADELANTO);
        assertMonto(preforma, "saldoPendiente", SALDO);
        assertThat(preforma.path("adelantos").size()).isEqualTo(1);
        assertThat(preforma.path("ventaId").isNull()).isTrue();
        assertThat(cantidad(almacen, producto)).isEqualByComparingTo("10");
        assertMonto(get(CAJA + "/" + turno1 + "/resumen", token), "ventasEfectivo", ADELANTO);

        String pagoId = preforma.path("adelantos").get(0).path("id").asText();
        JsonNode panel = get(FISCAL + "/panel?sedeId=" + sede.id(), token);
        assertThat(panel.path("habilitada").asBoolean()).isTrue();
        assertThat(panel.path("anticipos").toString()).contains(pagoId);
        JsonNode anticipo = post(FISCAL + "/anticipos/emitir", Map.of("pagoId", pagoId), token, 200);
        anticipo = comprobarDocumento(anticipo, ADELANTO, token, "anticipo " + tipo + " " + sede.nombre());
        assertThat(anticipo.path("serie").asText()).isEqualTo(sede.series().get(tipo.name().toLowerCase(java.util.Locale.ROOT)));
        assertThat(anticipo.path("correlativo").asText()).isEqualTo("1");
        assertThat(anticipo.path("pagoAnticipoId").asText()).isEqualTo(pagoId);
        assertThat(anticipo.path("ventaId").isNull()).isTrue();
        comprobarRepeticion(FISCAL + "/anticipos/emitir", Map.of("pagoId", pagoId), anticipo, token);
        post(CAJA + "/" + turno1 + "/cierre", new CierreCajaRequestDTO(INICIAL.add(ADELANTO), "Sandbox"), token, 200);

        String turno2 = abrir(sede, token);
        post(PREFORMA + "/" + id + "/confirmar", new ConfirmarPreformaRequestDTO(almacen.getId(), tipo, CanalVenta.LOCAL,
                List.of(new PagoVentaCommandDTO(MetodoPago.EFECTIVO, BigDecimal.ONE, null))), token, 400);
        JsonNode venta = post(PREFORMA + "/" + id + "/confirmar", new ConfirmarPreformaRequestDTO(almacen.getId(), tipo,
                CanalVenta.LOCAL, List.of(new PagoVentaCommandDTO(MetodoPago.EFECTIVO, SALDO, null))), token, 201);
        UUID ventaId = UUID.fromString(venta.path("venta").path("id").asText());
        assertMonto(venta.path("venta"), "total", TOTAL);
        assertMonto(venta.path("preforma"), "saldoPendiente", BigDecimal.ZERO);
        assertThat(cantidad(almacen, producto)).isEqualByComparingTo("8");
        assertThat(kardex.findByReferenciaIdAndTipoReferencia(ventaId, TipoReferencia.VENTA)).hasSize(1);
        assertThat(pagos.findByVenta_Id(ventaId)).hasSize(2);
        JsonNode candidato = get(FISCAL + "/panel?sedeId=" + sede.id(), token).path("ventas").get(0);
        assertThat(candidato.path("id").asText()).isEqualTo(ventaId.toString());
        assertThat(candidato.path("requiereAnticipos").asBoolean()).isFalse();
        assertMonto(candidato, "monto", SALDO);

        JsonNode definitivo = tipo == TipoComprobante.FACTURA
                ? emitirConRespuestaPerdida(FISCAL + "/emitir", Map.of("ventaId", ventaId), token,
                        "/api/v3/documents", "factura de saldo")
                : post(FISCAL + "/emitir", Map.of("ventaId", ventaId), token, 200);
        definitivo = comprobarDocumento(definitivo, SALDO, token, "saldo " + tipo + " " + sede.nombre());
        assertThat(definitivo.path("serie").asText()).isEqualTo(anticipo.path("serie").asText());
        assertThat(definitivo.path("correlativo").asText()).isEqualTo("2");
        comprobarRepeticion(FISCAL + "/emitir", Map.of("ventaId", ventaId), definitivo, token);
        assertMonto(get(CAJA + "/" + turno1 + "/resumen", token), "ventasEfectivo", ADELANTO);
        assertMonto(get(CAJA + "/" + turno2 + "/resumen", token), "ventasEfectivo", SALDO);
        assertThat(cantidad(almacen, producto)).isEqualByComparingTo("8");
        assertThat(kardex.findByReferenciaIdAndTipoReferencia(ventaId, TipoReferencia.VENTA)).hasSize(1);
        post(CAJA + "/" + turno2 + "/cierre", new CierreCajaRequestDTO(INICIAL.add(SALDO), "Sandbox"), token, 200);
        return ventaId;
    }

    private void pruebaGuia(Sede sede, UUID ventaId, String token) throws Exception {
        OrdenDespacho despacho = despachos.save(OrdenDespacho.builder().venta(ventas.findById(ventaId).orElseThrow())
                .sede(sede).direccionEntrega("Destino de prueba").estado(EstadoDespacho.PENDIENTE).build());
        OrdenDespacho segundo = despachos.save(OrdenDespacho.builder().venta(ventas.findById(ventaId).orElseThrow())
                .sede(sede).direccionEntrega("Segundo destino de prueba").estado(EstadoDespacho.PENDIENTE).build());
        var pendientes = get(FISCAL + "/panel?sedeId=" + sede.getId(), token).path("guias");
        JsonNode candidata = java.util.stream.StreamSupport.stream(pendientes.spliterator(), false)
                .filter(g -> despacho.getId().toString().equals(g.path("id").asText())).findFirst().orElseThrow();
        String detalle = candidata.path("lineasGuia").get(0).path("detalleVentaId").asText();
        assertMonto(candidata.path("lineasGuia").get(0), "cantidadDisponible", new BigDecimal("2"));
        String ubigeo = requerido("LUCODE_UBIGEO");
        var solicitud = new java.util.HashMap<String, Object>(Map.of("despachoId", despacho.getId(), "modalidad", "02", "fecha",
                LocalDate.now(ZoneId.of("America/Lima")).toString(), "ubigeoPartida", ubigeo, "ubigeoLlegada", ubigeo,
                "peso", 10, "bultos", 1, "placa", "ABC123",
                "conductor", Map.of("dni", "12345678", "nombres", "Conductor", "apellidos", "Prueba", "licencia", "Q12345678")));
        post(FISCAL + "/guias-remision/emitir", solicitud, token, 409);
        solicitud.put("lineas", List.of(Map.of("detalleVentaId", detalle, "cantidad", 1)));
        JsonNode guia = emitirConRespuestaPerdida(FISCAL + "/guias-remision/emitir", solicitud, token,
                "/api/v3/dispatches", "guía parcial");
        assertThat(guia.path("tipo").asText()).isEqualTo("GUIA_REMISION");
        comprobarDocumento(guia, BigDecimal.ZERO, token, "primera guia parcial");
        comprobarRepeticion(FISCAL + "/guias-remision/emitir", solicitud, guia, token);
        solicitud.put("despachoId", segundo.getId());
        solicitud.put("lineas", List.of(Map.of("detalleVentaId", detalle, "cantidad", 2)));
        post(FISCAL + "/guias-remision/emitir", solicitud, token, 409);
        solicitud.put("lineas", List.of(Map.of("detalleVentaId", detalle, "cantidad", 1)));
        JsonNode segundaGuia = post(FISCAL + "/guias-remision/emitir", solicitud, token, 200);
        comprobarDocumento(segundaGuia, BigDecimal.ZERO, token, "segunda guia parcial");
        assertThat(segundaGuia.path("id").asText()).isNotEqualTo(guia.path("id").asText());
        assertThat(jdbc.queryForObject("SELECT sum((l->>'cantidad')::numeric) FROM documentos_fiscales d, jsonb_array_elements(d.datos->'lineas') l WHERE d.venta_id = ? AND d.tipo = 'GUIA_REMISION'", BigDecimal.class, ventaId)).isEqualByComparingTo("2");
    }

    private void pruebaGuiaOcasional(SedePrueba sede, UUID ventaId, String token) throws Exception {
        OrdenDespacho despacho = despachos.save(OrdenDespacho.builder().venta(ventas.findById(ventaId).orElseThrow())
                .sede(sedes.findById(sede.id()).orElseThrow()).direccionEntrega("Destino de prueba")
                .estado(EstadoDespacho.PENDIENTE).build());
        var pendientes = get(FISCAL + "/panel?sedeId=" + sede.id(), token).path("guias");
        JsonNode candidata = java.util.stream.StreamSupport.stream(pendientes.spliterator(), false)
                .filter(g -> despacho.getId().toString().equals(g.path("id").asText())).findFirst().orElseThrow();
        assertThat(candidata.path("requiereDestinatario").asBoolean()).isTrue();
        String ubigeo = requerido("LUCODE_UBIGEO");
        var solicitud = new java.util.HashMap<String, Object>(Map.of("despachoId", despacho.getId(), "modalidad", "02",
                "fecha", LocalDate.now(ZoneId.of("America/Lima")).toString(), "ubigeoPartida", ubigeo, "ubigeoLlegada", ubigeo,
                "peso", 10, "bultos", 1, "placa", "ABC123", "conductor", Map.of("dni", "12345678", "nombres", "Conductor",
                        "apellidos", "Prueba", "licencia", "Q12345678")));
        post(FISCAL + "/guias-remision/emitir", solicitud, token, 409);
        solicitud.put("destinatario", Map.of("nombre", "Destinatario de prueba", "tipoDocumento", "DNI", "documento", "12345678"));
        JsonNode guia = comprobarDocumento(post(FISCAL + "/guias-remision/emitir", solicitud, token, 200),
                BigDecimal.ZERO, token, "guía de boleta ocasional con destinatario identificado");
        comprobarRepeticion(FISCAL + "/guias-remision/emitir", solicitud, guia, token);
        assertThat(ventas.findById(ventaId).orElseThrow().getCliente()).isNull();
        assertThat(jdbc.queryForObject("SELECT datos->>'documento' FROM documentos_fiscales WHERE id = ?", String.class,
                UUID.fromString(guia.path("id").asText()))).isEqualTo("12345678");
        assertThat(jdbc.queryForObject("SELECT datos->>'documento' FROM documentos_fiscales WHERE venta_id = ? AND tipo='BOLETA'",
                String.class, ventaId)).isNull();
    }

    private void pruebaDevolucionAnticipo(SedePrueba sede, Almacen almacen, Producto producto, Cliente receptor,
                                          String token) throws Exception {
        String turno = abrir(sede, token);
        String preformaId = crearPreforma(sede, producto, receptor, token);
        var request = new AdelantoPreformaRequestDTO(UUID.randomUUID(), TipoComprobante.BOLETA, MetodoPago.EFECTIVO,
                ADELANTO, "Sandbox devolucion");
        JsonNode preforma = post(PREFORMA + "/" + preformaId + "/adelantos", request, token, 200);
        String pagoId = preforma.path("adelantos").get(0).path("id").asText();
        jdbc.update("UPDATE pagos_venta SET created_at = created_at - interval '1 day' WHERE id = ?", UUID.fromString(pagoId));
        post(FISCAL + "/anticipos/emitir", Map.of("pagoId", pagoId), token, 409);
        var regularizacion = Map.of("pagoId", pagoId, "motivo", "Adelanto vencido en sandbox");
        JsonNode fiscal = post(FISCAL + "/anticipos/regularizar", regularizacion, token, 200);
        fiscal = comprobarDocumento(fiscal, ADELANTO, token, "anticipo extemporáneo posteriormente devuelto");
        assertThat(fiscal.path("regularizacion").path("estadoContable").asText()).isEqualTo("PENDIENTE");
        comprobarRepeticion(FISCAL + "/anticipos/regularizar", regularizacion, fiscal, token);
        post(PREFORMA + "/" + preformaId + "/cancelar", new CancelarPreformaRequestDTO("Devolucion sandbox", true), token, 200);
        JsonNode nota = emitirConRespuestaPerdida(FISCAL + "/anticipos/notas-credito/emitir", Map.of("pagoId", pagoId),
                token, "/api/v3/documents", "nota de crédito de anticipo");
        nota = comprobarDocumento(nota, ADELANTO, token, "nota de credito de anticipo");
        comprobarRepeticion(FISCAL + "/anticipos/notas-credito/emitir", Map.of("pagoId", pagoId), nota, token);
        assertThat(nota.path("tipo").asText()).isEqualTo("NOTA_CREDITO");
        assertMonto(get(CAJA + "/" + turno + "/resumen", token), "ventasEfectivo", BigDecimal.ZERO);
        assertThat(cantidad(almacen, producto)).isEqualByComparingTo("8");
        post(CAJA + "/" + turno + "/cierre", new CierreCajaRequestDTO(INICIAL, "Sandbox"), token, 200);
    }

    private void pruebaAnulacionVentaConAnticipos(UUID ventaId, String token) throws Exception {
        post("/api/v1/ventas/" + ventaId + "/anulacion", Map.of("motivo", "Anulación QA fiscal"), token, 200);
        JsonNode correccion = post(FISCAL + "/correcciones-anticipos/emitir", Map.of("ventaId", ventaId), token, 200);
        validarCorreccion(correccion, TOTAL, 2, token, "anulación factura con anticipo");
        assertMonto(correccion.path("documentos").get(0), "monto", SALDO);
        assertMonto(correccion.path("documentos").get(1), "monto", ADELANTO);
        JsonNode repetida = post(FISCAL + "/correcciones-anticipos/emitir", Map.of("ventaId", ventaId), token, 200);
        assertThat(repetida.path("documentos").size()).isEqualTo(correccion.path("documentos").size());
        for (int i = 0; i < correccion.path("documentos").size(); i++) {
            assertThat(repetida.path("documentos").get(i).path("id")).isEqualTo(correccion.path("documentos").get(i).path("id"));
        }
    }

    private void pruebaDevolucionVentaConAnticipos(UUID ventaId, Almacen almacen, Producto producto, String token) throws Exception {
        String detalle = get("/api/v1/ventas/" + ventaId, token).path("lineas").get(0).path("id").asText();
        for (int i = 0; i < 2; i++) {
            JsonNode devolucion = post("/api/v1/devoluciones", Map.of("ventaId", ventaId, "motivo", "Devolución QA fiscal",
                    "lineas", List.of(Map.of("detalleVentaId", detalle, "cantidad", 1, "estadoProducto", "BUENO"))), token, 201);
            String id = devolucion.path("id").asText();
            post("/api/v1/devoluciones/" + id + "/aprobar", Map.of("observacion", "QA"), token, 200);
            JsonNode correccion = post(FISCAL + "/correcciones-anticipos/emitir",
                    Map.of("ventaId", ventaId, "devolucionId", id), token, 200);
            validarCorreccion(correccion, new BigDecimal("118.00"), i == 0 ? 2 : 1, token,
                    "devolución boleta con anticipo " + (i + 1));
            for (JsonNode n : correccion.path("documentos")) {
                assertThat(n.path("tipo").asText()).isEqualTo("NOTA_CREDITO");
            }
            JsonNode repetida = post(FISCAL + "/correcciones-anticipos/emitir",
                    Map.of("ventaId", ventaId, "devolucionId", id), token, 200);
            assertThat(repetida.path("documentos").size()).isEqualTo(correccion.path("documentos").size());
            for (int j = 0; j < correccion.path("documentos").size(); j++) {
                assertThat(repetida.path("documentos").get(j).path("id")).isEqualTo(correccion.path("documentos").get(j).path("id"));
            }
            assertThat(cantidad(almacen, producto)).isEqualByComparingTo(String.valueOf(9 + i));
        }
    }

    private void validarCorreccion(JsonNode correccion, BigDecimal monto, int cantidad, String token, String escenario)
            throws Exception {
        assertMonto(correccion, "monto", monto);
        assertMonto(correccion, "montoAceptado", monto);
        assertThat(correccion.path("completada").asBoolean()).isTrue();
        assertThat(correccion.path("documentos").size()).isEqualTo(cantidad);
        for (JsonNode nota : correccion.path("documentos")) {
            comprobarDocumento(nota, nota.path("monto").decimalValue(), token, escenario);
        }
    }

    private JsonNode comprobarDocumento(JsonNode documento, BigDecimal monto, String token, String escenario) throws Exception {
        String id = documento.path("id").asText();
        assertThat(documento.path("ambiente").asText()).isEqualTo("SANDBOX");
        assertThat(documento.path("proveedor").asText()).isEqualTo("lucode");
        JsonNode actual = documento;
        for (int i = 0; i < 4 && actual.path("estado").asText().equals("INCIERTO"); i++) {
            Thread.sleep(1000);
            actual = post(FISCAL + "/" + id + "/consultar", Map.of(), token, 200);
        }
        assertThat(actual.path("estado").asText()).as(escenario + " " + documento.path("referencia").asText()
                + ": emision " + documento.path("mensaje").asText() + "; consulta " + actual.path("mensaje").asText())
                .isIn("ACEPTADO", "CON_OBSERVACION");
        assertMonto(actual, "monto", monto);
        // La recuperación se ejecuta por HTTP real al retirar solo la evidencia de esta base de prueba.
        jdbc.update("DELETE FROM evidencias_fiscales WHERE documento_id = ? AND formato = 'cdr'", UUID.fromString(id));
        actual = post(FISCAL + "/" + id + "/consultar", Map.of(), token, 200);
        assertThat(actual.path("estado").asText()).isIn("ACEPTADO", "CON_OBSERVACION");
        assertThat(actual.path("evidencias").toString()).contains("xml", "cdr");
        byte[] xml = descargar(id, "xml", token);
        if (!"GUIA_REMISION".equals(actual.path("tipo").asText()) || actual.path("evidencias").toString().contains("pdf")) {
            assertThat(descargar(id, "pdf", token)).startsWith((byte)'%', (byte)'P', (byte)'D', (byte)'F');
        }
        assertThat(descargar(id, "cdr", token)).isNotEmpty();
        String identidad = actual.path("serie").asText() + "-" + actual.path("correlativo").asText();
        String identidadXml = identidadXml(xml);
        if (!identidad.equals(identidadXml)) assertThat(actual.path("mensaje").asText()).contains("XML del sandbox");
        System.out.printf("LUCODE_SANDBOX_RESULTADO | %s | %s | %s | monto=%s | XML=%s | coincide=%s%n",
                escenario, identidad, actual.path("estado").asText(), monto, identidadXml, identidad.equals(identidadXml));
        return actual;
    }

    private static String identidadXml(byte[] xml) throws Exception {
        DocumentBuilderFactory factory = DocumentBuilderFactory.newInstance();
        factory.setNamespaceAware(true);
        factory.setFeature(XMLConstants.FEATURE_SECURE_PROCESSING, true);
        factory.setAttribute(XMLConstants.ACCESS_EXTERNAL_DTD, "");
        factory.setAttribute(XMLConstants.ACCESS_EXTERNAL_SCHEMA, "");
        Document documento = factory.newDocumentBuilder().parse(new ByteArrayInputStream(xml));
        for (var nodo = documento.getDocumentElement().getFirstChild(); nodo != null; nodo = nodo.getNextSibling()) {
            if ("ID".equals(nodo.getLocalName())) return nodo.getTextContent();
        }
        return "SIN_ID";
    }

    private void comprobarRepeticion(String ruta, Map<String, ?> payload, JsonNode documento, String token) throws Exception {
        int envios = transporte.emisiones();
        int consultas = transporte.consultas();
        int documentos = jdbc.queryForObject("SELECT count(*) FROM documentos_fiscales", Integer.class);
        String correlativos = estadoTabla("correlativos_fiscales");
        JsonNode repetido = post(ruta, payload, token, 200);
        assertThat(repetido.path("id").asText()).isEqualTo(documento.path("id").asText());
        assertThat(repetido.path("referencia").asText()).isEqualTo(documento.path("referencia").asText());
        assertThat(repetido.path("estado").asText()).isEqualTo(documento.path("estado").asText());
        assertThat(transporte.emisiones()).isEqualTo(envios);
        assertThat(transporte.consultas()).isEqualTo(consultas);
        assertThat(jdbc.queryForObject("SELECT count(*) FROM documentos_fiscales", Integer.class)).isEqualTo(documentos);
        assertThat(estadoTabla("correlativos_fiscales")).isEqualTo(correlativos);
    }

    private JsonNode emitirConRespuestaPerdida(String ruta, Map<String, ?> payload, String token,
                                                String rutaLucode, String escenario) throws Exception {
        int envios = transporte.emisiones();
        int perdidas = transporte.perdidas();
        transporte.perderSiguienteRespuesta(rutaLucode);
        JsonNode pendiente = post(ruta, payload, token, 200);
        assertThat(transporte.emisiones()).isEqualTo(envios + 1);
        assertThat(transporte.perdidas()).isEqualTo(perdidas + 1);
        assertThat(pendiente.path("estado").asText()).isEqualTo("INCIERTO");
        assertThat(pendiente.path("mensaje").asText()).contains("Respuesta de Lucode no disponible");
        assertThat(pendiente.path("serie").asText()).isNotBlank();
        assertThat(pendiente.path("correlativo").asText()).isNotBlank();
        assertThat(pendiente.path("evidencias").size()).isZero();
        comprobarRepeticion(ruta, payload, pendiente, token);
        int consultas = transporte.consultas();
        JsonNode recuperado = pendiente;
        for (int i = 0; i < 4 && "INCIERTO".equals(recuperado.path("estado").asText()); i++) {
            recuperado = post(FISCAL + "/" + pendiente.path("id").asText() + "/consultar", Map.of(), token, 200);
        }
        assertThat(recuperado.path("estado").asText()).isIn("ACEPTADO", "CON_OBSERVACION");
        assertThat(recuperado.path("id").asText()).isEqualTo(pendiente.path("id").asText());
        assertThat(recuperado.path("referencia").asText()).isEqualTo(pendiente.path("referencia").asText());
        assertThat(recuperado.path("evidencias").toString()).contains("xml", "cdr");
        assertThat(transporte.emisiones()).isEqualTo(envios + 1);
        assertThat(transporte.consultas()).isGreaterThan(consultas);
        comprobarRepeticion(ruta, payload, recuperado, token);
        System.out.printf("LUCODE_SANDBOX_RECUPERADO | %s | %s | INCIERTO -> %s | un solo envío%n",
                escenario, recuperado.path("referencia").asText(), recuperado.path("estado").asText());
        return recuperado;
    }

    private Map<String, String> estadoComercial() {
        var estado = new java.util.LinkedHashMap<String, String>();
        for (String tabla : List.of("ventas", "pagos_venta", "turnos_caja", "stock", "kardex_movimientos", "devoluciones")) {
            estado.put(tabla, estadoTabla(tabla));
        }
        return estado;
    }

    private String estadoTabla(String tabla) {
        return jdbc.queryForObject("SELECT COALESCE(jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)::text), '[]'::jsonb)::text FROM "
                + tabla + " t", String.class);
    }

    private String abrir(SedePrueba sede, String token) throws Exception {
        return post(CAJA, new AperturaCajaRequestDTO(sede.id(), INICIAL, "Sandbox"), token, 201).path("id").asText();
    }

    private String crearPreforma(SedePrueba sede, Producto producto, Cliente cliente, String token) throws Exception {
        return post(PREFORMA, new PreformaVentaRequestDTO(sede.id(), cliente.getId(), 60, "Sandbox",
                List.of(new DetallePreformaRequestDTO(producto.getId(), null, null, new BigDecimal("2")))),
                token, 201).path("id").asText();
    }

    private BigDecimal cantidad(Almacen almacen, Producto producto) {
        return stock.findByAlmacen_IdAndProducto_Id(almacen.getId(), producto.getId()).orElseThrow().getCantidad();
    }

    private static void assertMonto(JsonNode respuesta, String campo, BigDecimal valor) {
        assertThat(respuesta.path(campo).isNumber()).as("campo %s", campo).isTrue();
        assertThat(respuesta.path(campo).decimalValue()).as(campo).isEqualByComparingTo(valor);
    }

    private JsonNode post(String ruta, Object cuerpo, String token, int status) throws Exception {
        Map<String, String> antes = ruta.startsWith(FISCAL + "/") ? estadoComercial() : null;
        HttpRequest.Builder solicitud = peticion(ruta, token).header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(json.writeValueAsString(cuerpo)));
        HttpResponse<String> respuesta = http.send(solicitud.build(), HttpResponse.BodyHandlers.ofString());
        assertThat(respuesta.statusCode()).as("%s: %s", ruta, respuesta.statusCode() == status ? "" : respuesta.body()).isEqualTo(status);
        if (antes != null) assertThat(estadoComercial()).as("Estado comercial después de %s", ruta).isEqualTo(antes);
        return json.readTree(respuesta.body());
    }

    private JsonNode get(String ruta, String token) throws Exception {
        HttpResponse<String> respuesta = http.send(peticion(ruta, token).GET().build(), HttpResponse.BodyHandlers.ofString());
        assertThat(respuesta.statusCode()).as(ruta).isEqualTo(200);
        return json.readTree(respuesta.body());
    }

    private byte[] descargar(String id, String formato, String token) throws Exception {
        HttpResponse<byte[]> respuesta = http.send(peticion(FISCAL + "/" + id + "/evidencias/" + formato, token)
                .GET().build(), HttpResponse.BodyHandlers.ofByteArray());
        assertThat(respuesta.statusCode()).as(formato).isEqualTo(200);
        return respuesta.body();
    }

    private HttpRequest.Builder peticion(String ruta, String token) {
        HttpRequest.Builder builder = HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + puerto + ruta))
                .timeout(Duration.ofMinutes(3));
        if (token != null) builder.header("Authorization", "Bearer " + token);
        return builder;
    }

    private static String requerido(String nombre) {
        String valor = System.getenv(nombre);
        if (valor == null || valor.isBlank()) throw new IllegalStateException("Falta variable " + nombre);
        return valor;
    }

    private record SedePrueba(UUID id, String nombre, String numero, Map<String, String> series) {
        static SedePrueba crear(String nombre, String numero) {
            return new SedePrueba(UUID.randomUUID(), nombre, numero, Map.of(
                    "factura", serie("F"), "boleta", serie("B"), "nota-factura", serie("F"),
                    "nota-boleta", serie("B"), "guia", serie("T")));
        }

        private static String serie(String prefijo) {
            String codigo;
            do {
                String sufijo = Integer.toString(java.util.concurrent.ThreadLocalRandom.current().nextInt(36 * 36 * 36), 36)
                        .toUpperCase(java.util.Locale.ROOT);
                codigo = prefijo + "0".repeat(3 - sufijo.length()) + sufijo;
            } while (!SERIES_GENERADAS.add(codigo));
            return codigo;
        }
    }
}
