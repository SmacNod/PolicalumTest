package com.policalum.erp.application.service.serviceImpl;

import java.time.*;
import java.time.temporal.TemporalAdjusters;
import java.util.*;

public final class CalendarioTemporadas {
    public static final ZoneId LIMA = ZoneId.of("America/Lima");
    public enum Regla { FIJA, MANUAL, DIA_SEMANA, PASCUA, MADRE, PADRE, ARQUITECTURA, CYBER }
    public enum Estado { PUBLICADO, PROGRAMADO, BORRADOR, DESACTIVADO, ARCHIVADO }
    public enum Perfil { ERP, ESCRITORIO, TABLET, MOVIL, PWA, AMPLIA, TV }
    public enum Efecto { LUZ, CORAZONES, LINEAS, ONDAS, HOJAS, FLORES, CINTA, PLANO, SOMBRAS, CRIOLLA, BARRIDO, NIEVE }
    public enum Cuenta { NINGUNA, NAVIDAD, ANIO_NUEVO, FIN }
    public record Colores(String primario, String secundario, String acento, String fondo) {}
    public record Puerta(int dia, String mensaje, String ruta, String codigo, String vence) {}
    public record Evento(String id, String nombre, String mensaje, Regla regla, String desde, String hasta,
                         int prioridad, Estado estado, Map<Perfil, Integer> perfiles, Colores colores, Efecto efecto,
                         Cuenta cuenta, boolean secundario, String imagen, List<Puerta> puertas) {
        boolean publicado() { return estado == Estado.PUBLICADO || estado == Estado.PROGRAMADO; }
    }
    public record Tramo(Evento evento, LocalDate inicio, LocalDate fin) {
        boolean contiene(LocalDate dia) { return !dia.isBefore(inicio) && !dia.isAfter(fin); }
        Instant apertura() { return inicio.atStartOfDay(LIMA).toInstant(); }
        Instant cierre() { return fin.plusDays(1).atStartOfDay(LIMA).toInstant(); }
    }

    private CalendarioTemporadas() {}

    public static List<Tramo> tramos(List<Evento> eventos, int anio) {
        return eventos.stream().map(evento -> tramo(evento, anio)).filter(Objects::nonNull)
                .sorted(Comparator.comparing(Tramo::inicio).thenComparing(tramo -> tramo.evento().id())).toList();
    }

    static Tramo tramo(Evento evento, int anio) {
        LocalDate base;
        return switch (evento.regla()) {
            case MANUAL -> {
                LocalDate inicio = LocalDate.parse(evento.desde());
                LocalDate fin = LocalDate.parse(evento.hasta());
                yield inicio.getYear() <= anio && fin.getYear() >= anio ? new Tramo(evento, inicio, fin) : null;
            }
            case FIJA -> {
                MonthDay inicio = MonthDay.parse("--" + evento.desde());
                MonthDay fin = MonthDay.parse("--" + evento.hasta());
                int anioFin = fin.isBefore(inicio) ? anio + 1 : anio;
                yield inicio.isValidYear(anio) && fin.isValidYear(anioFin)
                        ? new Tramo(evento, inicio.atYear(anio), fin.atYear(anioFin)) : null;
            }
            case DIA_SEMANA -> {
                String[] regla = evento.desde().split("-");
                int mes = Integer.parseInt(regla[0]);
                base = LocalDate.of(anio, mes, 1)
                        .with(TemporalAdjusters.dayOfWeekInMonth(Integer.parseInt(regla[1]), DayOfWeek.valueOf(regla[2])));
                yield base.getMonthValue() == mes ? new Tramo(evento, base.minusDays(Integer.parseInt(evento.hasta())), base) : null;
            }
            case PASCUA -> {
                base = pascua(anio);
                yield new Tramo(evento, base.minusDays(3), base);
            }
            case MADRE, PADRE -> {
                boolean madre = evento.regla() == Regla.MADRE;
                base = LocalDate.of(anio, madre ? 5 : 6, 1)
                        .with(TemporalAdjusters.dayOfWeekInMonth(madre ? 2 : 3, DayOfWeek.SUNDAY));
                yield new Tramo(evento, base.minusDays(2), base);
            }
            case ARQUITECTURA -> {
                base = LocalDate.of(anio, 10, 1).with(TemporalAdjusters.firstInMonth(DayOfWeek.MONDAY));
                yield new Tramo(evento, base.minusDays(3), base);
            }
            case CYBER -> {
                base = LocalDate.of(anio, 11, 1).with(TemporalAdjusters.dayOfWeekInMonth(4, DayOfWeek.THURSDAY));
                yield new Tramo(evento, base.minusDays(1), base.plusDays(4));
            }
        };
    }

    // Gregorian computus (Meeus/Jones/Butcher).
    static LocalDate pascua(int anio) {
        int a = anio % 19;
        int b = anio / 100;
        int c = anio % 100;
        int h = (19 * a + b - b / 4 - (b - (b + 8) / 25 + 1) / 3 + 15) % 30;
        int l = (32 + 2 * (b % 4) + 2 * (c / 4) - h - c % 4) % 7;
        int mesDia = h + l - 7 * ((a + 11 * h + 22 * l) / 451) + 114;
        return LocalDate.of(anio, mesDia / 31, mesDia % 31 + 1);
    }
}
