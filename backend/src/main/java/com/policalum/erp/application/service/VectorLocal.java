package com.policalum.erp.application.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.net.URI;
import java.net.http.*;
import java.time.Duration;
import java.util.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;

@Component
public class VectorLocal {
    @Value("${AI_EMBEDDING_LOCAL:}") String modelo;
    private final ObjectMapper json = new ObjectMapper();
    private final HttpClient cliente = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(2)).build();

    public List<String> calcular(List<String> textos) {
        if (!"embeddinggemma".equals(modelo)) throw new IllegalStateException("Se requiere embeddinggemma local");
        try {
            var req = HttpRequest.newBuilder(URI.create("http://127.0.0.1:11434/api/embed"))
                    .timeout(Duration.ofSeconds(25)).header("Content-Type","application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(json.writeValueAsString(Map.of(
                            "model",modelo,"input",textos,"truncate",false)))).build();
            var res = cliente.send(req,HttpResponse.BodyHandlers.ofString());
            if (res.statusCode()!=200) throw new IllegalStateException();
            var vectores = json.readTree(res.body()).path("embeddings");
            if (!vectores.isArray() || vectores.size()!=textos.size()) throw new IllegalStateException();
            var salida = new ArrayList<String>();
            for (var v : vectores) {
                if (!v.isArray() || v.size()!=768) throw new IllegalStateException();
                for (var n : v) if (!n.isNumber() || !Double.isFinite(n.asDouble())) throw new IllegalStateException();
                salida.add(v.toString());
            }
            return salida;
        } catch (Exception e) {
            if (e instanceof InterruptedException) Thread.currentThread().interrupt();
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,"Embeddings locales no disponibles");
        }
    }
}
