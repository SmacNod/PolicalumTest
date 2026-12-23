package com.policalum.erp.application.service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;

/** Oportunidad de emisión de venta al contado y referencia de remisión individual. */
public final class PlazoEmisionFiscal {
    private static final ZoneId LIMA = ZoneId.of("America/Lima");

    private PlazoEmisionFiscal() {}

    public enum Estado { EN_PLAZO, VENCIDO, SIN_FECHA, FECHA_FUTURA }

    public record Evaluacion(LocalDate fechaOperacion, Estado estado) {}

    public static Evaluacion evaluar(LocalDateTime registro) {
        return evaluar(registro, ZoneId.systemDefault(), LocalDate.now(LIMA));
    }

    public static Evaluacion evaluar(LocalDateTime registro, ZoneId zonaRegistro, LocalDate hoyLima) {
        if (registro == null) return new Evaluacion(null, Estado.SIN_FECHA);
        LocalDate fecha = registro.atZone(zonaRegistro).withZoneSameInstant(LIMA).toLocalDate();
        Estado estado = fecha.isBefore(hoyLima) ? Estado.VENCIDO
                : fecha.isAfter(hoyLima) ? Estado.FECHA_FUTURA : Estado.EN_PLAZO;
        return new Evaluacion(fecha, estado);
    }

    public static LocalDate limiteRemisionIndividual(String tipo, LocalDate fechaEmision) {
        if (fechaEmision == null) return null;
        return switch (tipo) {
            case "FACTURA" -> fechaEmision.plusDays(3);
            case "BOLETA" -> fechaEmision.plusDays(5);
            default -> null;
        };
    }

    public static LocalDate limiteRemisionIndividual(String tipo, LocalDate fechaEmision, String tipoOriginal) {
        if ("NOTA_CREDITO".equals(tipo) || "NOTA_DEBITO".equals(tipo)) {
            return limiteRemisionIndividual(tipoOriginal == null ? "" : tipoOriginal, fechaEmision);
        }
        return limiteRemisionIndividual(tipo, fechaEmision);
    }
}
