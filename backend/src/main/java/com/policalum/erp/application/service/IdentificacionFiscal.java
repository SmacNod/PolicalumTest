package com.policalum.erp.application.service;

import java.math.BigDecimal;

/** Reglas de identificación para ventas nacionales en soles. */
public final class IdentificacionFiscal {
    private static final BigDecimal LIMITE_BOLETA_OCASIONAL = new BigDecimal("700.00");

    private IdentificacionFiscal() {}

    public static boolean validar(boolean factura, String nombre, String tipo, String numero, BigDecimal total) {
        boolean sinDocumento = numero == null || numero.isBlank() || "DNI".equals(tipo) && "99999999".equals(numero);
        if (!factura && sinDocumento) {
            if (total == null || total.compareTo(LIMITE_BOLETA_OCASIONAL) > 0) {
                throw new IllegalArgumentException("La boleta superior a S/ 700 requiere identificación y nombre del cliente.");
            }
            return false;
        }
        boolean valido = !sinDocumento && nombre != null && !nombre.isBlank() && tipo != null && switch (tipo) {
            case "RUC" -> numero.matches("[0-9]{11}");
            case "DNI" -> !factura && numero.matches("[0-9]{8}");
            case "CE", "PASAPORTE" -> !factura && numero.matches("[A-Za-z0-9]{1,20}");
            default -> false;
        };
        if (!valido) {
            throw new IllegalArgumentException(factura ? "La factura requiere identificación RUC y nombre del receptor."
                    : "La boleta requiere un documento de identidad válido y nombre del receptor.");
        }
        return true;
    }
}
