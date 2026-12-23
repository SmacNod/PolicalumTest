package com.policalum.erp.infrastructure.facturacion.lucode;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

import com.policalum.erp.application.service.SunatFacturacionClient.*;
import java.io.ByteArrayInputStream;
import java.io.InputStream;
import java.math.BigDecimal;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentMatchers;
import org.mockito.ArgumentCaptor;
import org.springframework.mock.env.MockEnvironment;

class LucodeFacturacionClientTest {
    private final UUID sede = UUID.randomUUID();
    private final LocalDate fecha = LocalDate.of(2026, 12, 19);

    @Test
    void transformaVentaConVariasUnidadesSinConfundirNetoDeLineaConNetoUnitario() {
        var cuerpo = LucodeComprobanteJson.emision(solicitud("FACTURA", "F001", "6", "RUC", "20000000001"));
        assertThat(cuerpo).containsEntry("documento", "factura").containsEntry("numero", 6L)
                .containsEntry("total", "236.00").containsEntry("emisor_codigo_de_anexo", "0001");
        @SuppressWarnings("unchecked")
        var items = (List<Map<String, Object>>) cuerpo.get("items");
        assertThat(items.get(0)).containsEntry("valor_unitario", "100.000000")
                .containsEntry("cantidad", "2").containsEntry("unidad_de_medida", "NIU");
    }

    @Test
    void boletaConPerfilesPorBarraUsaUnidadFiscalYConservaTotal() {
        Solicitud base = solicitud("BOLETA", "B001", "6", "DNI", "12345678");
        var d = base.datos();
        var lineas = List.of(
                new Linea("Tornillo", null, BigDecimal.ONE, new BigDecimal("0.40"), new BigDecimal("0.34"), new BigDecimal("18"), new BigDecimal("0.06"), new BigDecimal("0.40"), "UNID", null, "10"),
                new Linea("Perfil de remate", null, BigDecimal.ONE, new BigDecimal("13.00"), new BigDecimal("11.02"), new BigDecimal("18"), new BigDecimal("1.98"), new BigDecimal("13.00"), "BARRA", null, "10"),
                new Linea("Perfil U de cierre", null, BigDecimal.ONE, new BigDecimal("14.00"), new BigDecimal("11.86"), new BigDecimal("18"), new BigDecimal("2.14"), new BigDecimal("14.00"), "BARRA", null, "10"));
        Datos datos = new Datos(d.emisor(), d.sede(), d.direccionSede(), d.receptor(), d.tipoDocumento(), d.documento(), d.direccionReceptor(), d.fechaVenta(), d.ticket(), d.moneda(),
                new BigDecimal("23.22"), new BigDecimal("4.18"), new BigDecimal("27.40"), lineas);
        var cuerpo = LucodeComprobanteJson.emision(new Solicitud(base.id(), sede, "BOLETA", datos, null, "B001", "6", fecha, "0001"));
        assertThat(cuerpo).containsEntry("total", "27.40");
        @SuppressWarnings("unchecked")
        var items = (List<Map<String, Object>>) cuerpo.get("items");
        assertThat(items).allSatisfy(item -> assertThat(item).containsEntry("unidad_de_medida", "NIU"));
    }

    @Test
    void facturaYBoletaDeAnticipoYRegularizacionAlContado() {
        for (String tipo : List.of("FACTURA", "BOLETA")) {
            String serie = tipo.equals("FACTURA") ? "F001" : "B001";
            Datos base = solicitud(tipo, serie, "1", tipo.equals("FACTURA") ? "RUC" : "DNI",
                    tipo.equals("FACTURA") ? "20000000001" : "12345678").datos();
            Datos anticipo = new Datos(base.emisor(), base.sede(), base.direccionSede(), base.receptor(),
                    base.tipoDocumento(), base.documento(), base.direccionReceptor(), base.fechaVenta(), base.ticket(),
                    base.moneda(), base.neto(), base.igv(), base.total(), base.lineas(), null, null, true, List.of());
            var emision = LucodeComprobanteJson.emision(new Solicitud(UUID.randomUUID(), sede, tipo,
                    anticipo, null, serie, "1", fecha, "0000"));
            assertThat(emision).containsEntry("tipo_operacion", "0104")
                    .containsEntry("total", "236.00").doesNotContainKeys("cuotas", "anticipos");

            var referencia = new AnticipoAplicado(tipo, serie, "1", new BigDecimal("118.00"));
            Datos finalVenta = new Datos(base.emisor(), base.sede(), base.direccionSede(), base.receptor(),
                    base.tipoDocumento(), base.documento(), base.direccionReceptor(), base.fechaVenta(), base.ticket(),
                    base.moneda(), base.neto(), base.igv(), base.total(), base.lineas(), null, null, false, List.of(referencia));
            var regularizacion = LucodeComprobanteJson.emision(new Solicitud(UUID.randomUUID(), sede, tipo,
                    finalVenta, null, serie, "2", fecha, "0000"));
            assertThat(regularizacion).containsEntry("tipo_operacion", "0101")
                    .containsEntry("total", "118.00").doesNotContainKey("cuotas")
                    .containsEntry("anticipos", List.of(Map.of("documento", tipo.toLowerCase(java.util.Locale.ROOT),
                            "serie", serie, "numero", "1", "monto", "118.00")));
            assertThat(regularizacion.get("items")).isEqualTo(emision.get("items"));
        }
    }

    @Test
    void rechazaAplicarDosVecesElMismoAnticipo() {
        Datos base = solicitud("FACTURA", "F001", "1", "RUC", "20000000001").datos();
        var referencia = new AnticipoAplicado("FACTURA", "F001", "1", new BigDecimal("50.00"));
        Datos datos = new Datos(base.emisor(), base.sede(), base.direccionSede(), base.receptor(),
                base.tipoDocumento(), base.documento(), base.direccionReceptor(), base.fechaVenta(), base.ticket(),
                base.moneda(), base.neto(), base.igv(), base.total(), base.lineas(), null, null, false,
                List.of(referencia, referencia));
        assertThatThrownBy(() -> LucodeComprobanteJson.emision(new Solicitud(UUID.randomUUID(), sede,
                "FACTURA", datos, null, "F001", "2", fecha, "0000"))).isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void rechazaIdentificacionIncorrectaAntesDeEnviar() {
        assertThatThrownBy(() -> LucodeComprobanteJson.emision(solicitud("BOLETA", "B001", "1", "DNI", "123")))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void adaptaBoletaSinDniAlContratoDeLucode() {
        var cuerpo = LucodeComprobanteJson.emision(solicitud("BOLETA", "B001", "1", null, null));
        assertThat(cuerpo).containsEntry("cliente_tipo_de_documento", "1")
                .containsEntry("cliente_numero_de_documento", "99999999")
                .containsEntry("cliente_denominacion", "CLIENTE VARIOS");
        assertThat(com.policalum.erp.application.service.IdentificacionFiscal.validar(false, null, null, null,
                new BigDecimal("700.00"))).isFalse();
        assertThatThrownBy(() -> com.policalum.erp.application.service.IdentificacionFiscal.validar(false, null, null, null,
                new BigDecimal("700.01"))).isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> LucodeComprobanteJson.emision(solicitud("FACTURA", "F001", "1", null, null)))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void mapeaNotaDeCreditoConReferenciaAlComprobanteOriginal() {
        Datos base = solicitud("FACTURA", "F001", "1", "RUC", "20000000001").datos();
        var nota = new NotaCredito("FACTURA", "F001", "1", "07", "Devolución por ítem");
        Datos datos = datosAuxiliares(base, nota, null);
        var cuerpo = LucodeComprobanteJson.emision(new Solicitud(UUID.randomUUID(), sede, "NOTA_CREDITO",
                datos, null, "F002", "2", fecha, "0000"));
        assertThat(cuerpo).containsEntry("documento", "nota_credito").containsEntry("nota_credito_codigo_tipo", "07")
                .containsEntry("documento_afectado", Map.of("documento", "factura", "serie", "F001", "numero", 1L));
    }

    @Test
    void mapeaGuiaPrivadaYPublicaConDatosDeTrasladoDiferentes() {
        Datos base = solicitud("FACTURA", "F001", "1", "RUC", "20000000001").datos();
        var referencia = new NotaCredito("FACTURA", "F001", "1", null, null);
        var privada = new Traslado("02", fecha.toString(), "150101", "150102", "Destino", BigDecimal.TEN, 1,
                null, new Conductor("12345678", "Juan", "Pérez", "LICENCIA"), "ABC123", referencia);
        var publica = new Traslado("01", fecha.toString(), "150101", "150102", "Destino", BigDecimal.TEN, 1,
                new Transportista("20000000001", "Agencia", "123", null, null), null, null, referencia);
        var privado = LucodeComprobanteJson.emision(new Solicitud(UUID.randomUUID(), sede, "GUIA_REMISION",
                datosAuxiliares(base, null, privada), null, "T001", "1", fecha, "0000"));
        var publico = LucodeComprobanteJson.emision(new Solicitud(UUID.randomUUID(), sede, "GUIA_REMISION",
                datosAuxiliares(base, null, publica), null, "T001", "2", fecha, "0000"));
        assertThat(privado).containsEntry("documento", "guia_remision_remitente")
                .containsKeys("conductores", "vehiculos", "fecha_inicio_de_traslado").doesNotContainKey("transportista");
        assertThat(publico).containsKeys("transportista", "fecha_entrega_a_transportista").doesNotContainKey("conductores");
        assertThat(privado.get("hora_de_emision").toString()).matches("[0-9]{2}:[0-9]{2}:[0-9]{2}");
        assertThat(publico.get("hora_de_emision").toString()).matches("[0-9]{2}:[0-9]{2}:[0-9]{2}");

        Linea original = base.lineas().get(0);
        Linea skuLargo = new Linea(original.nombre(), original.presentacion(), original.cantidad(),
                original.precioConIgv(), original.neto(), original.tasaIgv(), original.igv(), original.total(),
                original.unidad(), "SKU-" + "X".repeat(30), original.afectacion());
        Datos conSkuLargo = new Datos(base.emisor(), base.sede(), base.direccionSede(), base.receptor(),
                base.tipoDocumento(), base.documento(), base.direccionReceptor(), base.fechaVenta(), base.ticket(),
                base.moneda(), base.neto(), base.igv(), base.total(), List.of(skuLargo), null, privada);
        var guiaLarga = LucodeComprobanteJson.emision(new Solicitud(UUID.randomUUID(), sede, "GUIA_REMISION",
                conSkuLargo, null, "T001", "3", fecha, "0000"));
        @SuppressWarnings("unchecked")
        var items = (List<Map<String, Object>>) guiaLarga.get("items");
        assertThat(items.get(0)).doesNotContainKey("codigo_interno").containsKey("descripcion");
        assertThat(conSkuLargo.lineas().get(0).codigoInterno()).isEqualTo("SKU-" + "X".repeat(30));
    }

    private Datos datosAuxiliares(Datos base, NotaCredito nota, Traslado traslado) {
        return new Datos(base.emisor(), base.sede(), base.direccionSede(), base.receptor(), base.tipoDocumento(),
                base.documento(), base.direccionReceptor(), base.fechaVenta(), base.ticket(), base.moneda(),
                base.neto(), base.igv(), base.total(), base.lineas(), nota, traslado);
    }

    @Test
    void consultaConLaIdentidadReservadaYConservaEvidencias() throws Exception {
        HttpClient http = mock(HttpClient.class);
        var estado = respuesta(200, """
                    {"success":true,"payload":{"estado":"ACEPTADO","hash":"hash-prueba",
                    "xml":"https://sandbox.apisunat.pe/x.xml","cdr":"https://sandbox.apisunat.pe/r.xml",
                    "pdf":{"ticket":"https://sandbox.apisunat.pe/p.pdf"}}}
                    """);
        var xml = respuesta(200, "<?xml version=\"1.0\"?><Invoice/>");
        var cdr = respuesta(200, "<?xml version=\"1.0\"?><ApplicationResponse/>");
        var pdf = respuesta(200, "%PDF-1.7");
        when(http.send(any(HttpRequest.class), ArgumentMatchers.<HttpResponse.BodyHandler<InputStream>>any()))
                .thenReturn(estado, xml, cdr, pdf);
        var cliente = new LucodeFacturacionClient(entorno(), http);
        var resultado = cliente.consultar(solicitud("FACTURA", "F001", "6", "RUC", "20000000001"));
        assertThat(resultado.estado()).isEqualTo(Estado.ACEPTADO);
        assertThat(resultado.hash()).isEqualTo("hash-prueba");
        assertThat(resultado.evidencias()).extracting(Evidencia::formato).containsExactly("xml", "cdr", "pdf");
        assertThat(resultado.mensaje()).contains("XML del sandbox");
        ArgumentCaptor<HttpRequest> peticion = ArgumentCaptor.forClass(HttpRequest.class);
        verify(http, times(4)).send(peticion.capture(), ArgumentMatchers.<HttpResponse.BodyHandler<InputStream>>any());
        assertThat(peticion.getAllValues().get(0).uri().toString()).endsWith("/api/v3/status");
        assertThat(peticion.getAllValues().get(0).headers().firstValue("Authorization")).contains("Bearer token-prueba");
        assertThat(peticion.getAllValues().subList(1, 4)).allMatch(r -> r.headers().firstValue("Authorization").isEmpty());
    }

    @Test
    void produccionExigeXmlCorrespondienteAntesDeConfirmarAceptacion() throws Exception {
        HttpClient http = mock(HttpClient.class);
        MockEnvironment prod = entorno().withProperty("app.facturacion.lucode.ambiente", "PRODUCCION");
        prod.setActiveProfiles("prod");
        String payload = "{\"success\":true,\"payload\":{\"estado\":\"ACEPTADO\",\"xml\":\"https://app.apisunat.pe/documento.xml\",\"cdr\":\"https://app.apisunat.pe/respuesta.xml\"}}";
        String xml = """
                <?xml version="1.0"?><Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2">
                <ID>F001-00000001</ID><IssueDate>2026-12-19</IssueDate><InvoiceTypeCode>01</InvoiceTypeCode>
                <AccountingSupplierParty><Party><PartyIdentification><ID>20000000001</ID></PartyIdentification></Party></AccountingSupplierParty>
                </Invoice>
                """;
        String cdr = """
                <ApplicationResponse xmlns="urn:oasis:names:specification:ubl:schema:xsd:ApplicationResponse-2">
                <ReceiverParty><PartyIdentification><ID>20000000001</ID></PartyIdentification></ReceiverParty>
                <DocumentResponse><Response><ReferenceID>F001-1</ReferenceID><ResponseCode>0</ResponseCode></Response>
                <DocumentReference><ID>F001-00000001</ID></DocumentReference></DocumentResponse></ApplicationResponse>
                """;
        var estadoIncorrecto = respuesta(200, payload);
        var xmlIncorrecto = respuesta(200, xml.replace("F001-00000001", "FF01-2742"));
        var estadoCorrecto = respuesta(200, payload);
        var xmlCorrecto = respuesta(200, xml);
        var cdrPrimero = respuesta(200, cdr);
        var cdrAjeno = respuesta(200, cdr.replace("F001-1", "F001-2"));
        var estadoFinal = respuesta(200, payload);
        var xmlFinal = respuesta(200, xml);
        var cdrFinal = respuesta(200, cdr);
        when(http.send(any(HttpRequest.class), ArgumentMatchers.<HttpResponse.BodyHandler<InputStream>>any()))
                .thenReturn(estadoIncorrecto, xmlIncorrecto, cdrPrimero, estadoCorrecto, xmlCorrecto, cdrAjeno,
                        estadoFinal, xmlFinal, cdrFinal);
        var cliente = new LucodeFacturacionClient(prod, http);
        var solicitud = solicitud("FACTURA", "F001", "1", "RUC", "20000000001");
        var incorrecto = cliente.consultar(solicitud);
        assertThat(incorrecto.estado()).isEqualTo(Estado.INCIERTO);
        assertThat(incorrecto.evidencias()).isEmpty();
        var cdrIncorrecto = cliente.consultar(solicitud);
        assertThat(cdrIncorrecto.estado()).isEqualTo(Estado.INCIERTO);
        assertThat(cdrIncorrecto.evidencias()).extracting(Evidencia::formato).containsExactly("xml");
        var correcto = cliente.consultar(solicitud);
        assertThat(correcto.estado()).isEqualTo(Estado.ACEPTADO);
        assertThat(correcto.evidencias()).extracting(Evidencia::formato).containsExactly("xml", "cdr");
    }

    @Test
    void unDuplicadoConservaElEstadoInciertoSinReenviar() throws Exception {
        HttpClient http = mock(HttpClient.class);
        var duplicado = respuesta(400, "{}");
        when(http.send(any(HttpRequest.class), ArgumentMatchers.<HttpResponse.BodyHandler<InputStream>>any()))
                .thenReturn(duplicado);
        var cliente = new LucodeFacturacionClient(entorno(), http);
        var resultado = cliente.emitir(solicitud("BOLETA", "B001", "1", "DNI", "12345678"));
        assertThat(resultado.estado()).isEqualTo(Estado.INCIERTO);
        assertThat(resultado.correlativo()).isEqualTo("1");
        verify(http, times(1)).send(any(HttpRequest.class), ArgumentMatchers.<HttpResponse.BodyHandler<InputStream>>any());
    }

    @Test
    void bloqueaEnlacesAOrigenesNoPermitidosYElSandboxEnProd() throws Exception {
        HttpClient http = mock(HttpClient.class);
        var enlace = respuesta(200, "{\"success\":true,\"payload\":{\"estado\":\"PENDIENTE\",\"xml\":\"https://otro.example/archivo\"}}");
        when(http.send(any(HttpRequest.class), ArgumentMatchers.<HttpResponse.BodyHandler<InputStream>>any()))
                .thenReturn(enlace);
        var cliente = new LucodeFacturacionClient(entorno(), http);
        assertThat(cliente.consultar(solicitud("FACTURA", "F001", "1", "RUC", "20000000001")).evidencias()).isEmpty();
        verify(http, times(1)).send(any(HttpRequest.class), ArgumentMatchers.<HttpResponse.BodyHandler<InputStream>>any());
        MockEnvironment prod = entorno();
        prod.setActiveProfiles("prod");
        assertThat(new LucodeFacturacionClient(prod, http).disponible()).isFalse();
    }

    private MockEnvironment entorno() {
        return new MockEnvironment()
                .withProperty("app.facturacion.lucode.token", "token-prueba")
                .withProperty("app.facturacion.lucode.ruc", "20000000001")
                .withProperty("app.facturacion.lucode.sedes." + sede + ".anexo", "0001")
                .withProperty("app.facturacion.lucode.sedes." + sede + ".factura.codigo", "F001")
                .withProperty("app.facturacion.lucode.sedes." + sede + ".factura.ultimo-correlativo", "0")
                .withProperty("app.facturacion.lucode.sedes." + sede + ".boleta.codigo", "B001")
                .withProperty("app.facturacion.lucode.sedes." + sede + ".boleta.ultimo-correlativo", "0");
    }

    private Solicitud solicitud(String tipo, String serie, String numero, String doc, String identidad) {
        var linea = new Linea("Plancha", "Media", new BigDecimal("2"), new BigDecimal("118.00"),
                new BigDecimal("200.0000"), new BigDecimal("18"), new BigDecimal("36.00"),
                new BigDecimal("236.00"), "UNIDAD", "POLI", "10");
        var datos = new Datos(new Emisor("20000000001", "Organización de prueba", "Dirección", "150101"),
                "Sede", "Dirección", "Cliente", doc, identidad, "Dirección cliente", fecha.toString(), "ticket",
                "PEN", new BigDecimal("200.00"), new BigDecimal("36.00"), new BigDecimal("236.00"), List.of(linea));
        return new Solicitud(UUID.randomUUID(), sede, tipo, datos, null, serie, numero, fecha, "0001");
    }

    @SuppressWarnings("unchecked")
    private HttpResponse<InputStream> respuesta(int status, String contenido) {
        HttpResponse<InputStream> respuesta = mock(HttpResponse.class);
        when(respuesta.statusCode()).thenReturn(status);
        when(respuesta.body()).thenReturn(new ByteArrayInputStream(contenido.getBytes(StandardCharsets.UTF_8)));
        return respuesta;
    }
}
