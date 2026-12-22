# Usar como contexto la carpeta que contiene este Dockerfile, pom.xml y src/.
# Desde la raiz del repositorio: docker build -f backend/Dockerfile backend
FROM maven:3.9.6-eclipse-temurin-17 AS build
WORKDIR /build

COPY pom.xml .
COPY src ./src
COPY sql/20261220_adelantos_preforma.sql ./sql/20261220_adelantos_preforma.sql
COPY migrations/20261223_cms_temporadas.sql ./migrations/20261223_cms_temporadas.sql

RUN mvn --batch-mode --no-transfer-progress clean package -Dmaven.test.skip=true

FROM eclipse-temurin:17-jre AS runtime
WORKDIR /app

RUN useradd --system --uid 10001 --user-group --home-dir /app erp \
    && mkdir -p /app/uploads \
    && chown erp:erp /app /app/uploads

COPY --from=build --chown=erp:erp /build/target/*.jar /app/app.jar

USER erp:erp

EXPOSE 8080
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
