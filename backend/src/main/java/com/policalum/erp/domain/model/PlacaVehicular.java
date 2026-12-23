package com.policalum.erp.domain.model;

/** Formatos ordinarios peruanos vigentes y de motocicletas previamente matriculadas. */
public final class PlacaVehicular {
    public static final String PATRON = "(?i)\\s*(?:[A-Z][A-Z0-9]{2}[- ]?[0-9]{3}|[0-9]{4}[- ]?[A-Z0-9][A-Z]|[A-Z]{3}[- ]?[0-9]{4})\\s*";
    public static final String MENSAJE = "Placa inválida. Ejemplos: ABC-123, A1B-234, 1234-AB o ABC-1234.";

    private PlacaVehicular() {}

    public static boolean valida(String placa) {
        return placa != null && placa.matches(PATRON);
    }
}
