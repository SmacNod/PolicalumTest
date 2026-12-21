package com.policalum.erp.seasonal.processor;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.Month;
import java.time.temporal.TemporalAdjusters;

import static com.policalum.erp.seasonal.processor.DateRule.DateRange;

public final class SeasonalDateRules {
    private SeasonalDateRules() { }

    public static DateRule fixed(Month month, int startDay, int endDay) {
        return year -> new DateRange(LocalDate.of(year, month, startDay), LocalDate.of(year, month, endDay));
    }

    public static DateRule crossYear(Month startMonth, int startDay, Month endMonth, int endDay) {
        return year -> new DateRange(LocalDate.of(year - 1, startMonth, startDay), LocalDate.of(year, endMonth, endDay));
    }

    public static DateRule nthWeekday(Month month, DayOfWeek weekday, int ordinal, int daysBefore, int daysAfter) {
        return year -> {
            LocalDate occurrence = LocalDate.of(year, month, 1)
                    .with(TemporalAdjusters.dayOfWeekInMonth(ordinal, weekday));
            return new DateRange(occurrence.minusDays(daysBefore), occurrence.plusDays(daysAfter));
        };
    }

    public static DateRule easterRange(int daysBefore, int daysAfter) {
        return year -> {
            LocalDate easter = easterSunday(year);
            return new DateRange(easter.minusDays(daysBefore), easter.plusDays(daysAfter));
        };
    }

    public static LocalDate easterSunday(int year) {
        int a = year % 19;
        int b = year / 100;
        int c = year % 100;
        int d = b / 4;
        int e = b % 4;
        int f = (b + 8) / 25;
        int g = (b - f + 1) / 3;
        int h = (19 * a + b - d - g + 15) % 30;
        int i = c / 4;
        int k = c % 4;
        int l = (32 + 2 * e + 2 * i - h - k) % 7;
        int m = (a + 11 * h + 22 * l) / 451;
        int month = (h + l - 7 * m + 114) / 31;
        int day = ((h + l - 7 * m + 114) % 31) + 1;
        return LocalDate.of(year, month, day);
    }

    public static DateRule blackFriday() {
        return year -> {
            LocalDate thanksgiving = LocalDate.of(year, Month.NOVEMBER, 1)
                    .with(TemporalAdjusters.dayOfWeekInMonth(4, DayOfWeek.THURSDAY));
            LocalDate blackFriday = thanksgiving.plusDays(1);
            return new DateRange(blackFriday, blackFriday);
        };
    }

    public static DateRule cyberMonday() {
        return year -> {
            LocalDate thanksgiving = LocalDate.of(year, Month.NOVEMBER, 1)
                    .with(TemporalAdjusters.dayOfWeekInMonth(4, DayOfWeek.THURSDAY));
            LocalDate cyberMonday = thanksgiving.plusDays(4);
            return new DateRange(cyberMonday, cyberMonday);
        };
    }
}
