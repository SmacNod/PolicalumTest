package com.policalum.erp.application.service.serviceImpl;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
@Slf4j
public class CorreoTransaccionalService {
    private final JavaMailSender mail;
    private final boolean habilitado;
    private final String remitente;

    public CorreoTransaccionalService(
            ObjectProvider<JavaMailSender> mail,
            @Value("${policalum.mail.enabled:false}") boolean habilitado,
            @Value("${policalum.mail.from:no-reply@policalum.com}") String remitente) {
        this.mail = mail.getIfAvailable();
        if (habilitado && this.mail == null) {
            throw new IllegalStateException("El correo transaccional está habilitado sin un servidor SMTP configurado");
        }
        this.habilitado = habilitado;
        this.remitente = remitente;
    }

    public void enviar(String destino, String asunto, String texto) {
        if (!habilitado) return;
        if (destino == null || destino.isBlank()) throw new IllegalArgumentException("El correo del cliente es obligatorio");
        SimpleMailMessage mensaje = new SimpleMailMessage();
        mensaje.setFrom(remitente);
        mensaje.setTo(destino);
        mensaje.setSubject(asunto);
        mensaje.setText(texto);
        try {
            mail.send(mensaje);
        } catch (Exception ex) {
            log.warn("No se pudo enviar el correo a {}: {}", destino, ex.getMessage());
        }
    }

    public boolean habilitado() {
        return habilitado;
    }
}
