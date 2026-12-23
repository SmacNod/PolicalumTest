package com.policalum.erp.infrastructure.facturacion.lucode;

import com.policalum.erp.application.service.SunatFacturacionClient.Evidencia;
import com.policalum.erp.application.service.SunatFacturacionClient.Solicitud;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.math.BigInteger;
import java.util.zip.ZipInputStream;
import javax.xml.XMLConstants;
import javax.xml.parsers.DocumentBuilderFactory;
import org.w3c.dom.Element;
import org.w3c.dom.Node;

final class LucodeXmlIdentidad {
    private static final int MAX_XML = 16 * 1024 * 1024;

    private LucodeXmlIdentidad() {}

    static boolean coincide(Evidencia evidencia, Solicitud solicitud) {
        try {
            Element raiz = leerRaiz(evidencia);
            String tipoEsperado = switch (solicitud.tipo()) {
                case "FACTURA", "BOLETA" -> "Invoice";
                case "NOTA_CREDITO" -> "CreditNote";
                case "NOTA_DEBITO" -> "DebitNote";
                case "GUIA_REMISION" -> "DespatchAdvice";
                default -> "";
            };
            Element id = hijo(raiz, "ID");
            Element fecha = hijo(raiz, "IssueDate");
            Element proveedor = hijo(raiz, "GUIA_REMISION".equals(solicitud.tipo()) ? "DespatchSupplierParty" : "AccountingSupplierParty");
            Element identificacion = hijo(hijo(hijo(proveedor, "Party"), "PartyIdentification"), "ID");
            Element codigoTipo = hijo(raiz, "InvoiceTypeCode");
            boolean tipoFacturaBoleta = !"Invoice".equals(tipoEsperado) || codigoTipo != null &&
                    ("FACTURA".equals(solicitud.tipo()) ? "01" : "03").equals(codigoTipo.getTextContent().trim());
            return tipoEsperado.equals(raiz.getLocalName()) && coincideNumero(id, solicitud)
                    && fecha != null && solicitud.fechaEmision().toString().equals(fecha.getTextContent().trim())
                    && identificacion != null && solicitud.datos().emisor().ruc().equals(identificacion.getTextContent().trim())
                    && tipoFacturaBoleta;
        } catch (Exception ex) {
            return false;
        }
    }

    static boolean cdrCoincide(Evidencia evidencia, Solicitud solicitud, boolean aceptado) {
        try {
            Element raiz = leerRaiz(evidencia);
            Element receptor = hijo(hijo(hijo(raiz, "ReceiverParty"), "PartyIdentification"), "ID");
            Element respuestaDocumento = hijo(raiz, "DocumentResponse");
            Element respuesta = hijo(respuestaDocumento, "Response");
            Element referencia = hijo(respuesta, "ReferenceID");
            Element documento = hijo(hijo(respuestaDocumento, "DocumentReference"), "ID");
            Element codigo = hijo(respuesta, "ResponseCode");
            return "ApplicationResponse".equals(raiz.getLocalName())
                    && receptor != null && solicitud.datos().emisor().ruc().equals(receptor.getTextContent().trim())
                    && coincideNumero(referencia, solicitud) && coincideNumero(documento, solicitud)
                    && codigo != null && !codigo.getTextContent().isBlank()
                    && (!aceptado || "0".equals(codigo.getTextContent().trim()));
        } catch (Exception ex) {
            return false;
        }
    }

    private static boolean coincideNumero(Element id, Solicitud solicitud) {
        String[] identidad = id == null ? new String[0] : id.getTextContent().trim().split("-", 2);
        return identidad.length == 2 && solicitud.serie().equals(identidad[0]) && identidad[1].matches("[0-9]{1,8}")
                && new BigInteger(solicitud.correlativo()).equals(new BigInteger(identidad[1]));
    }

    private static Element leerRaiz(Evidencia evidencia) throws Exception {
        byte[] xml = "application/zip".equals(evidencia.tipo()) ? extraerXml(evidencia.contenido()) : evidencia.contenido();
        DocumentBuilderFactory factory = DocumentBuilderFactory.newInstance();
        factory.setNamespaceAware(true);
        factory.setFeature(XMLConstants.FEATURE_SECURE_PROCESSING, true);
        factory.setFeature("http://apache.org/xml/features/disallow-doctype-decl", true);
        factory.setAttribute(XMLConstants.ACCESS_EXTERNAL_DTD, "");
        factory.setAttribute(XMLConstants.ACCESS_EXTERNAL_SCHEMA, "");
        return factory.newDocumentBuilder().parse(new ByteArrayInputStream(xml)).getDocumentElement();
    }

    private static Element hijo(Element padre, String nombre) {
        if (padre == null) return null;
        for (Node nodo = padre.getFirstChild(); nodo != null; nodo = nodo.getNextSibling()) {
            if (nodo instanceof Element elemento && nombre.equals(elemento.getLocalName())) return elemento;
        }
        return null;
    }

    private static byte[] extraerXml(byte[] archivo) throws IOException {
        try (var zip = new ZipInputStream(new ByteArrayInputStream(archivo))) {
            var entrada = zip.getNextEntry();
            if (entrada == null || entrada.isDirectory() || !entrada.getName().toLowerCase(java.util.Locale.ROOT).endsWith(".xml")) {
                throw new IOException("ZIP sin XML válido");
            }
            byte[] contenido = zip.readNBytes(MAX_XML + 1);
            if (contenido.length > MAX_XML || zip.getNextEntry() != null) throw new IOException("ZIP fiscal inesperado");
            return contenido;
        }
    }
}
