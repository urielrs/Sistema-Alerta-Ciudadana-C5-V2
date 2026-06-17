ADR-002: Uso de Redis Streams como cola de eventos
Título: Uso de Redis Streams para procesamiento de alertas
Estado: Aceptado
Contexto:
Las alertas deben permanecer disponibles incluso si algún microservicio deja de funcionar temporalmente.
Decisión:
Se implementó Redis Streams para almacenar y distribuir eventos entre microservicios.
Consecuencias:
Las alertas no se pierden ante fallos temporales.
Se desacopla la comunicación entre servicios.
Permite tolerancia a fallos.
