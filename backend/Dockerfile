# Render has no native Java buildpack, so it builds/runs this backend via
# Docker instead. Root Directory for this service on Render = backend (see
# render.yaml at the repo root), so all paths below are relative to backend/.
#
# Build/run commands mirror the previous railway.json exactly:
#   build: ./mvnw clean package -DskipTests
#   start: java -jar target/*.jar

# ---- Build stage ------------------------------------------------------
FROM eclipse-temurin:21-jdk AS build
WORKDIR /app

# Copy the wrapper and pom first so the dependency layer is cached and only
# rebuilt when pom.xml actually changes, not on every source edit.
COPY .mvn/ .mvn/
COPY mvnw pom.xml ./
RUN chmod +x mvnw

COPY src ./src
RUN ./mvnw clean package -DskipTests -B

# ---- Runtime stage ------------------------------------------------------
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app
COPY --from=build /app/target/*.jar app.jar

# Render injects PORT at runtime; application.properties already binds to it
# via server.port=${PORT:9090}, so nothing else is needed here for that.
# -XX:MaxRAMPercentage keeps the JVM heap sized appropriately for Render's
# free-tier 512MB container instead of the JVM's default headroom - a
# runtime flag only, no application behavior changes.
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=75.0", "-jar", "app.jar"]
