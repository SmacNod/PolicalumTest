package com.policalum.erp.seasonal.processor;

import java.time.LocalDate;

@FunctionalInterface
public interface DateRule {
    DateRange dates(int year);

    record DateRange(LocalDate start, LocalDate end) {
        public boolean contains(LocalDate date) {
            return !date.isBefore(start) && !date.isAfter(end);
        }
    }
}
