package com.policalum.erp.seasonal.processor;

public record SeasonalEventDefinition(
        String id,
        String name,
        int priority,
        boolean enabled,
        DateRule rule
) {
    public SeasonalEventDefinition {
        if (id == null || id.isBlank()) throw new IllegalArgumentException("id requerido");
        if (name == null || name.isBlank()) throw new IllegalArgumentException("name requerido");
        if (rule == null) throw new IllegalArgumentException("rule requerida");
    }
}
