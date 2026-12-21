package com.policalum.erp.seasonal.processor;

import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;

public final class SeasonalThemeResolver {
    public Optional<SeasonalEventDefinition> resolve(LocalDate date, List<SeasonalEventDefinition> events) {
        return events.stream()
                .filter(SeasonalEventDefinition::enabled)
                .filter(event -> event.rule().dates(date.getYear()).contains(date)
                        || event.rule().dates(date.getYear() + 1).contains(date))
                .max(Comparator.comparingInt(SeasonalEventDefinition::priority)
                        .thenComparing(SeasonalEventDefinition::id));
    }
}
