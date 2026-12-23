package com.policalum.erp.domain.model;

/** Validación local del formato, sin consultar la vigencia ni la identidad del titular. */
public final class DocumentoIdentidad {
    private DocumentoIdentidad() {}

    public static void validar(String tipo, String numero) {
        String valor = numero == null ? "" : numero.trim();
        boolean valido = switch (tipo == null ? "" : tipo) {
            case "DNI" -> valor.matches("[0-9]{8}");
            case "RUC" -> valor.matches("[0-9]{11}");
            case "CE", "PASAPORTE" -> valor.length() >= 6 && valor.length() <= 20;
            default -> false;
        };
        if (!valido) throw new IllegalArgumentException("El número debe coincidir con el tipo de documento: DNI de 8 dígitos, RUC de 11 o CE/pasaporte de 6 a 20 caracteres.");
    }
}
