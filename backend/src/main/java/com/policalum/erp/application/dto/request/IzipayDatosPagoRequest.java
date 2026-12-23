package com.policalum.erp.application.dto.request;

import jakarta.validation.constraints.*;
import java.util.Map;

public record IzipayDatosPagoRequest(
        @NotBlank @Pattern(regexp = "[a-zA-ZñÑáéíóúÁÉÍÓÚüÜ ]{2,50}") String firstName,
        @NotBlank @Pattern(regexp = "[a-zA-ZñÑáéíóúÁÉÍÓÚüÜ ]{2,50}") String lastName,
        @NotBlank @Email @Size(max = 100) String email,
        @NotBlank @Pattern(regexp = "[0-9]{7,15}") String phoneNumber,
        @NotBlank @Pattern(regexp = "[a-zA-Z\\u00C0-\\u017F0-9 /.'´`-]{5,40}") String street,
        @NotBlank @Pattern(regexp = "[A-Za-z ]{3,25}") String city,
        @NotBlank @Pattern(regexp = "[A-Za-z ]{3,25}") String state,
        @NotBlank @Pattern(regexp = "[0-9]{5,10}") String postalCode,
        @NotBlank @Pattern(regexp = "DNI|CE|PASAPORTE|RUC|OTROS") String documentType,
        @NotBlank @Size(min = 8, max = 12) @Pattern(regexp = "[A-Za-z0-9]+") String document
) {
    public Map<String, String> billing() {
        boolean valido = switch (documentType) {
            case "DNI" -> document.matches("[0-9]{8}");
            case "RUC" -> document.matches("[0-9]{11}");
            case "CE" -> document.length() >= 9;
            default -> true;
        };
        if (!valido) throw new IllegalArgumentException("El documento del titular no cumple el formato de Izipay");
        return Map.ofEntries(Map.entry("firstName", firstName), Map.entry("lastName", lastName),
                Map.entry("email", email), Map.entry("phoneNumber", phoneNumber), Map.entry("street", street),
                Map.entry("city", city), Map.entry("state", state), Map.entry("country", "PE"),
                Map.entry("postalCode", postalCode), Map.entry("documentType", documentType), Map.entry("document", document));
    }
}
