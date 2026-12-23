package com.policalum.erp.application.dto.request;

import com.policalum.erp.domain.model.UbigeoCatalogo;
import jakarta.validation.Constraint;
import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;
import jakarta.validation.Payload;
import java.lang.annotation.*;

@Target({ElementType.FIELD, ElementType.PARAMETER, ElementType.RECORD_COMPONENT})
@Retention(RetentionPolicy.RUNTIME)
@Constraint(validatedBy = UbigeoValido.Validador.class)
public @interface UbigeoValido {
    String message() default "Selecciona un distrito del catálogo INEI.";
    Class<?>[] groups() default {};
    Class<? extends Payload>[] payload() default {};

    class Validador implements ConstraintValidator<UbigeoValido, String> {
        @Override
        public boolean isValid(String valor, ConstraintValidatorContext context) {
            return valor == null || valor.isEmpty() || UbigeoCatalogo.existe(valor);
        }
    }
}
