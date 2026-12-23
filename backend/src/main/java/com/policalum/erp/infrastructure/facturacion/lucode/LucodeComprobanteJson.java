package com.policalum.erp.infrastructure.facturacion.lucode;

import com.policalum.erp.application.service.SunatFacturacionClient.Datos;
import com.policalum.erp.application.service.IdentificacionFiscal;
import com.policalum.erp.application.service.SunatFacturacionClient.Linea;
import com.policalum.erp.application.service.SunatFacturacionClient.Solicitud;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.LinkedHashMap;
import java.util.Map;

final class LucodeComprobanteJson {
    private static final BigDecimal IGV = new BigDecimal("18");
    private static final BigDecimal FACTOR_IGV = new BigDecimal("1.18");

    private LucodeComprobanteJson() {}

    static Map<String, Object> identidad(Solicitud solicitud) {
        String tipo = switch (solicitud.tipo()) {
            case "FACTURA" -> "factura";
            case "BOLETA" -> "boleta";
            case "NOTA_CREDITO" -> "nota_credito";
            case "NOTA_DEBITO" -> "nota_debito";
            case "GUIA_REMISION" -> "guia_remision_remitente";
            default -> throw new IllegalArgumentException("Tipo fiscal no admitido por este flujo.");
        };
        if (solicitud.serie() == null || solicitud.correlativo() == null
                || !solicitud.correlativo().matches("[1-9][0-9]{0,7}")) {
            throw new IllegalArgumentException("El documento carece de una identidad fiscal reservada.");
        }
        return Map.of("documento", tipo, "serie", solicitud.serie(), "numero", Long.parseLong(solicitud.correlativo()));
    }

    static Map<String, Object> emision(Solicitud solicitud) {
        Datos datos = solicitud.datos();
        if ("GUIA_REMISION".equals(solicitud.tipo())) return guia(solicitud);
        if (solicitud.fechaEmision() == null || datos == null || !"PEN".equals(datos.moneda())
                || datos.lineas() == null || datos.lineas().isEmpty()) {
            throw new IllegalArgumentException("Se requiere fecha, una venta en soles y detalle fiscal.");
        }
        boolean debito = "NOTA_DEBITO".equals(solicitud.tipo());
        boolean nota = debito || "NOTA_CREDITO".equals(solicitud.tipo());
        boolean factura = "FACTURA".equals(solicitud.tipo()) || nota && "FACTURA".equals(datos.nota().tipoOriginal());
        boolean identificado = IdentificacionFiscal.validar(factura, datos.receptor(), datos.tipoDocumento(), datos.documento(), datos.total());
        BigDecimal sumaTotal = BigDecimal.ZERO;
        BigDecimal sumaIgv = BigDecimal.ZERO;
        BigDecimal sumaNeto = BigDecimal.ZERO;
        for (Linea linea : datos.lineas()) {
            validarLinea(linea);
            sumaTotal = sumaTotal.add(linea.total());
            sumaIgv = sumaIgv.add(linea.igv());
            sumaNeto = sumaNeto.add(linea.neto());
        }
        if (datos.total() == null || datos.total().signum() <= 0 || datos.igv() == null || datos.neto() == null
                || dinero(sumaTotal).compareTo(datos.total()) != 0
                || dinero(sumaIgv).compareTo(datos.igv()) != 0
                || dinero(sumaNeto).compareTo(datos.neto()) != 0
                || datos.neto().add(datos.igv()).compareTo(datos.total()) != 0) {
            throw new IllegalArgumentException("Los importes de la venta requieren conciliación antes de facturar.");
        }
        Map<String, Object> cuerpo = new LinkedHashMap<>(identidad(solicitud));
        cuerpo.put("fecha_de_emision", solicitud.fechaEmision().toString());
        if (factura && !nota) cuerpo.put("fecha_de_vencimiento", solicitud.fechaEmision().toString());
        cuerpo.put("moneda", datos.moneda());
        cuerpo.put("tipo_operacion", datos.anticipo() ? "0104" : "0101");
        if (datos.anticipo() && (nota || !datos.anticipos().isEmpty())) {
            throw new IllegalArgumentException("El comprobante de anticipo no puede aplicar otros anticipos.");
        }
        if (!datos.anticipos().isEmpty()) {
            if (nota || datos.montoFiscal().signum() <= 0) {
                throw new IllegalArgumentException("El saldo fiscal al contado debe ser positivo.");
            }
            var identidades = new java.util.HashSet<String>();
            cuerpo.put("anticipos", datos.anticipos().stream().map(anticipo -> {
                if (!solicitud.tipo().equals(anticipo.tipo()) || anticipo.serie() == null
                        || !anticipo.serie().matches((factura ? "F" : "B") + "[A-Z0-9]{3}")
                        || anticipo.correlativo() == null || !anticipo.correlativo().matches("[1-9][0-9]{0,7}")
                        || anticipo.monto() == null || anticipo.monto().signum() <= 0
                        || !identidades.add(anticipo.serie() + "-" + anticipo.correlativo())) {
                    throw new IllegalArgumentException("Referencia de anticipo inválida o duplicada.");
                }
                return Map.of("documento", factura ? "factura" : "boleta", "serie", anticipo.serie(),
                        "numero", anticipo.correlativo(), "monto", dinero(anticipo.monto()).toPlainString());
            }).toList());
        }
        if (solicitud.anexo() != null && !"0000".equals(solicitud.anexo())) {
            if (datos.direccionSede() == null || datos.direccionSede().isBlank()) {
                throw new IllegalArgumentException("El establecimiento anexo requiere dirección.");
            }
            cuerpo.put("emisor_codigo_de_anexo", solicitud.anexo());
            cuerpo.put("emisor_direccion", datos.direccionSede());
        }
        // Valores exigidos por el contrato de Lucode para una boleta sin identificación.
        cuerpo.put("cliente_tipo_de_documento", identificado ? switch (datos.tipoDocumento()) {
            case "RUC" -> "6";
            case "CE" -> "4";
            case "PASAPORTE" -> "7";
            default -> "1";
        } : "1");
        cuerpo.put("cliente_numero_de_documento", identificado ? datos.documento() : "99999999");
        cuerpo.put("cliente_denominacion", identificado ? datos.receptor() : "CLIENTE VARIOS");
        if (!identificado) {
            cuerpo.put("cliente_direccion", "-");
        } else if (datos.direccionReceptor() != null && !datos.direccionReceptor().isBlank()) {
            cuerpo.put("cliente_direccion", datos.direccionReceptor());
        }
        if (nota) {
            var referencia = datos.nota();
            String prefijo = debito ? "nota_debito" : "nota_credito";
            cuerpo.put(prefijo + "_codigo_tipo", referencia.codigo());
            cuerpo.put(prefijo + "_motivo", referencia.motivo());
            if (debito) {
                cuerpo.put("total_gravada", dinero(datos.neto()).toPlainString());
                cuerpo.put("total_igv", dinero(datos.igv()).toPlainString());
            }
            cuerpo.put("documento_afectado", referencia(referencia));
        }
        cuerpo.put("items", datos.lineas().stream().map(LucodeComprobanteJson::item).toList());
        cuerpo.put("total", dinero(datos.montoFiscal()).toPlainString());
        return cuerpo;
    }

    private static Map<String, Object> guia(Solicitud solicitud) {
        Datos datos = solicitud.datos();
        var traslado = datos.traslado();
        if (traslado == null || solicitud.fechaEmision() == null || datos.lineas().isEmpty()
                || traslado.peso() == null || traslado.peso().signum() <= 0
                || traslado.bultos() == null || traslado.bultos() <= 0
                || traslado.ubigeoPartida() == null || !traslado.ubigeoPartida().matches("[0-9]{6}")
                || traslado.ubigeoLlegada() == null || !traslado.ubigeoLlegada().matches("[0-9]{6}")
                || vacio(datos.direccionSede()) || vacio(traslado.direccionLlegada())
                || vacio(datos.receptor()) || vacio(datos.documento()) || vacio(traslado.fecha())) {
            throw new IllegalArgumentException("Completa los datos fiscales obligatorios del traslado.");
        }
        String tipo = switch (datos.tipoDocumento()) {
            case "DNI" -> "1";
            case "RUC" -> "6";
            default -> throw new IllegalArgumentException("Identificación del destinatario no admitida.");
        };
        if (!datos.documento().matches(tipo.equals("1") ? "[0-9]{8}" : "[0-9]{11}")) {
            throw new IllegalArgumentException("Documento del destinatario inválido.");
        }
        var cuerpo = new LinkedHashMap<>(identidad(solicitud));
        cuerpo.put("fecha_de_emision", solicitud.fechaEmision().toString());
        cuerpo.put("hora_de_emision", LocalTime.now(ZoneId.of("America/Lima"))
                .format(DateTimeFormatter.ofPattern("HH:mm:ss")));
        cuerpo.put("motivo_de_traslado", "01");
        cuerpo.put("modalidad_de_transporte", traslado.modalidad());
        cuerpo.put("destinatario_tipo_de_documento", tipo);
        cuerpo.put("destinatario_numero_de_documento", datos.documento());
        cuerpo.put("destinatario_denominacion", datos.receptor());
        cuerpo.put("destinatario_direccion", traslado.direccionLlegada());
        cuerpo.put("punto_de_partida", Map.of("ubigeo", traslado.ubigeoPartida(), "direccion", datos.direccionSede()));
        cuerpo.put("punto_de_llegada", Map.of("ubigeo", traslado.ubigeoLlegada(), "direccion", traslado.direccionLlegada()));
        cuerpo.put("peso_bruto_total", traslado.peso().toPlainString());
        cuerpo.put("peso_bruto_unidad_de_medida", "KGM");
        cuerpo.put("numero_de_bultos", traslado.bultos());
        var relacionada = new LinkedHashMap<>(referencia(traslado.referencia()));
        relacionada.put("ruc_emisor", datos.emisor().ruc());
        cuerpo.put("documentos_relacionados", java.util.List.of(relacionada));
        cuerpo.put("items", datos.lineas().stream().map(linea -> {
            Map<String, Object> item = new LinkedHashMap<>();
            // Lucode admite un código interno opcional de menos de 30 caracteres en la GRE.
            if (!vacio(linea.codigoInterno()) && linea.codigoInterno().length() < 30) {
                item.put("codigo_interno", linea.codigoInterno());
            }
            item.put("descripcion", linea.nombre() + (vacio(linea.presentacion()) ? "" : " - " + linea.presentacion()));
            item.put("unidad_de_medida", unidad(linea.unidad()));
            item.put("cantidad", linea.cantidad());
            return item;
        }).toList());
        if ("01".equals(traslado.modalidad())) {
            var t = traslado.transportista();
            if (t == null || t.ruc() == null || !t.ruc().matches("[0-9]{11}") || vacio(t.denominacion())) {
                throw new IllegalArgumentException("El transporte público requiere el RUC y razón social de la agencia.");
            }
            Map<String, Object> transportista = new LinkedHashMap<>();
            transportista.put("ruc", t.ruc());
            transportista.put("denominacion", t.denominacion());
            if (!vacio(t.registroMtc())) transportista.put("numero_registro_MTC", t.registroMtc());
            if (!vacio(t.autorizacion())) transportista.put("numero_autorizacion", t.autorizacion());
            if (!vacio(t.entidadAutorizadora())) transportista.put("codigo_entidad_autorizadora", t.entidadAutorizadora());
            cuerpo.put("fecha_entrega_a_transportista", traslado.fecha());
            cuerpo.put("transportista", transportista);
        } else if ("02".equals(traslado.modalidad())) {
            var c = traslado.conductor();
            if (c == null || c.dni() == null || !c.dni().matches("[0-9]{8}") || vacio(c.nombres())
                    || vacio(c.apellidos()) || vacio(c.licencia()) || vacio(traslado.placa())) {
                throw new IllegalArgumentException("El transporte privado requiere conductor, licencia y placa.");
            }
            cuerpo.put("fecha_inicio_de_traslado", traslado.fecha());
            cuerpo.put("conductores", java.util.List.of(Map.of("conductor", "principal", "tipo_de_documento", "1",
                    "numero_de_documento", c.dni(), "nombres", c.nombres(), "apellidos", c.apellidos(),
                    "numero_licencia_conducir", c.licencia())));
            cuerpo.put("vehiculos", java.util.List.of(Map.of("vehiculo", "principal", "numero_de_placa", traslado.placa())));
        } else {
            throw new IllegalArgumentException("Modalidad de transporte no admitida.");
        }
        return cuerpo;
    }

    private static Map<String, Object> referencia(com.policalum.erp.application.service.SunatFacturacionClient.NotaCredito ref) {
        if (ref == null || ref.serieOriginal() == null || ref.correlativoOriginal() == null) {
            throw new IllegalArgumentException("La operación requiere un comprobante fiscal de origen.");
        }
        return Map.of("documento", "FACTURA".equals(ref.tipoOriginal()) ? "factura" : "boleta",
                "serie", ref.serieOriginal(), "numero", Long.parseLong(ref.correlativoOriginal()));
    }

    private static boolean vacio(String valor) { return valor == null || valor.isBlank(); }

    private static void validarLinea(Linea linea) {
        if (linea.cantidad() == null || linea.cantidad().signum() <= 0 || linea.precioConIgv() == null
                || linea.precioConIgv().signum() <= 0 || linea.tasaIgv() == null || linea.tasaIgv().compareTo(IGV) != 0
                || !"10".equals(linea.afectacion()) || linea.neto() == null || linea.igv() == null
                || linea.total() == null || linea.nombre() == null || linea.nombre().isBlank()) {
            throw new IllegalArgumentException("Solo se admiten líneas gravadas al 18 % con datos fiscales completos.");
        }
        if (dinero(linea.precioConIgv().multiply(linea.cantidad())).compareTo(linea.total()) != 0
                || dinero(linea.total().divide(FACTOR_IGV, 8, RoundingMode.HALF_UP)).compareTo(dinero(linea.neto())) != 0
                || dinero(linea.total().subtract(linea.neto())).compareTo(linea.igv()) != 0) {
            throw new IllegalArgumentException("El precio, impuesto y total de una línea no concilian.");
        }
        unidad(linea.unidad());
    }

    private static Map<String, Object> item(Linea linea) {
        var item = new LinkedHashMap<String, Object>();
        item.put("unidad_de_medida", unidad(linea.unidad()));
        String descripcion = linea.nombre();
        if (linea.presentacion() != null && !linea.presentacion().isBlank()) descripcion += " - " + linea.presentacion();
        item.put("descripcion", descripcion);
        if (linea.codigoInterno() != null && !linea.codigoInterno().isBlank()) item.put("codigo_interno", linea.codigoInterno());
        item.put("cantidad", linea.cantidad().stripTrailingZeros().toPlainString());
        // En VentaServiceImpl el neto almacenado representa la línea completa, no el valor unitario.
        item.put("valor_unitario", linea.precioConIgv().divide(FACTOR_IGV, 6, RoundingMode.HALF_UP).toPlainString());
        item.put("porcentaje_igv", "18");
        item.put("codigo_tipo_afectacion_igv", "10");
        item.put("nombre_tributo", "IGV");
        return item;
    }

    private static String unidad(String comercial) {
        if (comercial == null) throw new IllegalArgumentException("La línea carece de unidad fiscal.");
        return switch (comercial.toUpperCase(java.util.Locale.ROOT).trim()) {
            case "UNID", "UNIDAD", "UNIDADES", "NIU", "PLANCHA", "PLANCHA ENTERA", "PIEZA", "BARRA" -> "NIU";
            case "SERVICIO", "ZZ" -> "ZZ";
            case "KG", "KGM", "KILO" -> "KGM";
            case "M", "METRO", "MTR" -> "MTR";
            case "CAJA", "CAJ", "BX" -> "BX";
            case "CIENTO", "CEN" -> "CEN";
            case "MILLAR", "MIL" -> "MIL";
            default -> throw new IllegalArgumentException("La unidad comercial requiere equivalencia SUNAT: " + comercial);
        };
    }

    private static BigDecimal dinero(BigDecimal importe) { return importe.setScale(2, RoundingMode.HALF_UP); }
}
