# 🚨 Sistema de Alerta Ciudadana C5

## Integrantes

* Jehiel Andru Medina Alvarez
* Raul Ciriaco Castillo
* Jonathan Ordoñez Cruz
* Brandon Mendoza Castillo
* Marco Antonio Mendoza Perez
* Uriel Rodriguez Salazar
* Pamela Itzel Gutiérrez González

---

# Descripción del Proyecto

El Sistema de Alerta Ciudadana C5 es una plataforma distribuida desarrollada mediante una arquitectura basada en microservicios. Su objetivo es permitir el envío, procesamiento, clasificación, geolocalización, almacenamiento y visualización en tiempo real de alertas de emergencia generadas desde dispositivos ESP32.

La solución integra tecnologías de mensajería, bases de datos, comunicación gRPC, WebSockets y contenedores Docker para garantizar escalabilidad, disponibilidad y desacoplamiento entre componentes.

---

# Objetivos

## Objetivo General

Diseñar e implementar un sistema distribuido para la recepción y gestión de alertas ciudadanas utilizando una arquitectura basada en microservicios.

## Objetivos Específicos

* Recibir alertas desde dispositivos ESP32.
* Clasificar automáticamente la prioridad de una emergencia.
* Geolocalizar eventos utilizando coordenadas GPS.
* Almacenar información en PostgreSQL.
* Notificar eventos en tiempo real mediante WebSockets.
* Implementar balanceo de carga utilizando Nginx.
* Utilizar Redis como mecanismo de comunicación entre servicios.
* Implementar replicación de base de datos PostgreSQL.

---

# Arquitectura General

ESP32

↓

MQTT (Mosquitto)

↓

Nginx Load Balancer

↓

MS Recepción (3 instancias)

↓

gRPC

↓

MS Prioridad

↓

MS Geolocalización

↓

Redis Streams

↙ ↘

MS Historial MS Notificaciones

↓ ↓

PostgreSQL Socket.IO

↓

Panel Operador C5

---

# Tecnologías Utilizadas

## Backend

* Node.js
* Express.js
* gRPC
* MQTT
* Socket.IO

## Bases de Datos

* PostgreSQL Master
* PostgreSQL Replica
* Redis

## Infraestructura

* Docker
* Docker Compose
* Nginx

## Hardware

* ESP32
* Botón de Pánico
* GPS NEO-6M / NEO-M8N
* Micrófono INMP441

---

# Microservicios

## MS Recepción

Responsable de recibir alertas provenientes de Nginx o MQTT.

Funciones:

* Validación de datos.
* Recepción de alertas.
* Comunicación con MS Prioridad mediante gRPC.

Puerto:

3001

---

## MS Prioridad

Clasifica automáticamente las alertas según el tipo de emergencia.

Ejemplos:

* Asalto → CRÍTICA
* Incendio → CRÍTICA
* Accidente → ALTA

Puerto:

50051

---

## MS Geolocalización

Procesa coordenadas geográficas y determina la zona donde ocurre la emergencia.

Funciones:

* Clasificación de zonas.
* Publicación en Redis.

Puerto:

3003

---

## MS Historial

Almacena permanentemente las alertas en PostgreSQL.

Funciones:

* Inserción de registros.
* Consulta de historial.
* Lectura desde réplica PostgreSQL.

Puerto:

3005

---

## MS Notificaciones

Envía alertas en tiempo real al panel operador mediante WebSocket.

Funciones:

* Escucha Redis Streams.
* Emisión de eventos Socket.IO.

Puerto:

3004

---

# Balanceador de Carga

Se implementó Nginx para distribuir solicitudes entre múltiples instancias del servicio de recepción.

Instancias:

* recepcion1
* recepcion2
* recepcion3

Beneficios:

* Alta disponibilidad.
* Escalabilidad.
* Tolerancia a fallos.

---

# Base de Datos

## PostgreSQL Master

Responsable de:

* Escrituras.
* Actualizaciones.
* Eliminaciones.

Puerto:

5432

## PostgreSQL Replica

Responsable de:

* Consultas.
* Reportes.
* Historial.

Puerto:

5433

---

# Redis

Redis se utiliza como mecanismo de comunicación entre servicios mediante Streams.

Ventajas:

* Alto rendimiento.
* Comunicación desacoplada.
* Procesamiento en tiempo real.

---

# Flujo de Operación

1. El usuario presiona el botón de pánico.
2. El ESP32 genera una alerta.
3. La alerta se publica en MQTT.
4. Nginx distribuye la solicitud.
5. MS Recepción valida la información.
6. MS Prioridad clasifica la emergencia.
7. MS Geolocalización determina la zona.
8. Redis distribuye el evento.
9. MS Historial almacena la información.
10. MS Notificaciones envía la alerta al panel operador.

---

# Ejecución

## Construcción

```bash
docker compose build
```

## Inicio

```bash
docker compose up
```

## Reconstrucción

```bash
docker compose down -v
docker compose up --build
```

## Acceso al Panel

```text
http://localhost:8088
```

---

## Decisiones Arquitectónicas (ADR)

El proyecto documenta las siguientes decisiones arquitectónicas:

- ADR-001: Uso de MQTT para comunicación con ESP32.
- ADR-002: Uso de Redis Streams para cola de eventos.
- ADR-003: Uso de PostgreSQL Master-Replica para persistencia y escalabilidad.

# Resultados

El sistema permite visualizar en tiempo real alertas ciudadanas clasificadas por prioridad, ubicación y tipo de emergencia, garantizando almacenamiento persistente, alta disponibilidad y comunicación eficiente entre servicios.

---

# Conclusiones

La implementación del Sistema de Alerta Ciudadana C5 permitió aplicar conceptos avanzados de sistemas distribuidos, microservicios, mensajería, balanceo de carga y bases de datos replicadas. La arquitectura desarrollada ofrece escalabilidad, tolerancia a fallos y procesamiento en tiempo real, características fundamentales en plataformas modernas orientadas a la gestión de emergencias y monitoreo ciudadano.
