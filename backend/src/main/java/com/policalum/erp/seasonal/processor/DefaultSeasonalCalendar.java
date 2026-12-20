package com.policalum.erp.seasonal.processor;

import java.time.DayOfWeek;
import java.time.Month;
import java.util.List;

import static com.policalum.erp.seasonal.processor.SeasonalDateRules.crossYear;
import static com.policalum.erp.seasonal.processor.SeasonalDateRules.easterRange;
import static com.policalum.erp.seasonal.processor.SeasonalDateRules.fixed;
import static com.policalum.erp.seasonal.processor.SeasonalDateRules.nthWeekday;

public final class DefaultSeasonalCalendar {
    private DefaultSeasonalCalendar() { }

    public static List<SeasonalEventDefinition> initial() {
        return List.of(
                event("navidad", "Navidad", 70, fixed(Month.DECEMBER, 1, 26)),
                event("ano-nuevo", "Año Nuevo", 80, crossYear(Month.DECEMBER, 31, Month.JANUARY, 1)),
                event("san-valentin", "San Valentín", 40, fixed(Month.FEBRUARY, 13, 14)),
                event("dia-mujer", "Día de la Mujer", 45, fixed(Month.MARCH, 7, 8)),
                event("dia-agua", "Día Mundial del Agua", 42, fixed(Month.MARCH, 21, 22)),
                event("semana-santa", "Semana Santa", 35, easterRange(3, 0)),
                event("dia-tierra", "Día de la Tierra", 42, fixed(Month.APRIL, 20, 22)),
                event("dia-trabajo", "Día del Trabajo", 30, fixed(Month.MAY, 1, 1)),
                event("dia-madre", "Día de la Madre", 50, nthWeekday(Month.MAY, DayOfWeek.SUNDAY, 2, 2, 0)),
                event("medio-ambiente", "Medio Ambiente", 42, fixed(Month.JUNE, 3, 5)),
                event("dia-padre", "Día del Padre", 50, nthWeekday(Month.JUNE, DayOfWeek.SUNDAY, 3, 2, 0)),
                event("fiestas-patrias", "Fiestas Patrias", 55, fixed(Month.JULY, 26, 29)),
                event("arquitectura-habitat", "Arquitectura y Hábitat", 65, nthWeekday(Month.OCTOBER, DayOfWeek.MONDAY, 1, 3, 0)),
                event("halloween", "Halloween", 20, fixed(Month.OCTOBER, 28, 30)),
                event("cancion-criolla", "Canción Criolla", 60, fixed(Month.OCTOBER, 30, 31)),
                event("black-friday", "Black Friday", 25, SeasonalDateRules.blackFriday()),
                event("cyber-monday", "Cyber Monday", 25, SeasonalDateRules.cyberMonday())
        );
    }

    private static SeasonalEventDefinition event(String id, String name, int priority, DateRule rule) {
        return new SeasonalEventDefinition(id, name, priority, true, rule);
    }
}
