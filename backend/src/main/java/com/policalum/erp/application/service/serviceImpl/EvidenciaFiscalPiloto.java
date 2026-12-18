package com.policalum.erp.application.service.serviceImpl;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.lowagie.text.Document;
import com.lowagie.text.Paragraph;
import com.lowagie.text.pdf.PdfWriter;
import com.policalum.erp.application.service.FacturacionElectronicaService.Archivo;
import com.policalum.erp.application.service.SunatFacturacionClient.Estado;
import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import javax.xml.stream.XMLOutputFactory;
import javax.xml.stream.XMLStreamException;

final class EvidenciaFiscalPiloto {
    private EvidenciaFiscalPiloto() {}

    static Archivo crear(String referencia, String tipo, Estado estado, String mensaje, String datos, String formato) {
        return switch (formato) {
            case "pdf" -> new Archivo(referencia + ".pdf", "application/pdf", pdf(referencia, tipo, estado, datos));
            case "xml" -> new Archivo(referencia + ".xml", "application/xml", xml(referencia, tipo, estado, datos, false));
            case "cdr" -> new Archivo(referencia + "-cdr.xml", "application/xml", xml(referencia, tipo, estado, mensaje, true));
            default -> throw new IllegalArgumentException("Formato de prueba desconocido");
        };
    }

    private static byte[] pdf(String referencia, String tipo, Estado estado, String datos) {
        var salida = new ByteArrayOutputStream();
        var documento = new Document();
        try {
            var copia = new ObjectMapper().readTree(datos);
            PdfWriter.getInstance(documento, salida);
            documento.open();
            documento.add(new Paragraph("SIMULACION - SIN VALIDEZ TRIBUTARIA"));
            documento.add(new Paragraph(tipo + " " + referencia + " | " + estado));
            documento.add(new Paragraph("Emisor: " + copia.path("emisor").asText() + " - " + copia.path("ruc").asText()));
            documento.add(new Paragraph("Sede: " + copia.path("sede").asText()));
            documento.add(new Paragraph("Receptor: " + copia.path("receptor").asText("Público general")
                    + " " + copia.path("documento").asText("")));
            for (var linea : copia.path("lineas")) {
                documento.add(new Paragraph(linea.path("cantidad").asText() + " x " + linea.path("nombre").asText("Detalle")
                        + " " + linea.path("presentacion").asText("") + " | PEN " + linea.path("total").asText()));
            }
            documento.add(new Paragraph("Neto: " + copia.path("neto").asText() + " | IGV: " + copia.path("igv").asText()));
            documento.add(new Paragraph("Total PEN: " + copia.path("total").asText()));
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("No se pudo leer la evidencia de prueba.", e);
        } finally {
            if (documento.isOpen()) documento.close();
        }
        return salida.toByteArray();
    }

    private static byte[] xml(String referencia, String tipo, Estado estado, String contenido, boolean cdr) {
        var salida = new ByteArrayOutputStream();
        var utf8 = StandardCharsets.UTF_8.name();
        try {
            var xml = XMLOutputFactory.newFactory().createXMLStreamWriter(salida, utf8);
            xml.writeStartDocument(utf8, "1.0");
            xml.writeStartElement(cdr ? "constanciaSimulada" : "comprobanteSimulado");
            xml.writeAttribute("ambiente", "PRUEBA_SIN_VALIDEZ_TRIBUTARIA");
            xml.writeAttribute("referencia", referencia);
            xml.writeAttribute("tipo", tipo);
            xml.writeAttribute("estado", estado.name());
            xml.writeStartElement(cdr ? "mensaje" : "datos");
            xml.writeCharacters(contenido);
            xml.writeEndElement();
            xml.writeEndElement();
            xml.writeEndDocument();
            xml.close();
            return salida.toByteArray();
        } catch (XMLStreamException e) {
            throw new IllegalStateException("No se pudo generar el XML de prueba.", e);
        }
    }
}
