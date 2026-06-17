ADR-003: PostgreSQL con réplica
Título: Uso de PostgreSQL Master-Replica
Estado: Aceptado
Contexto:
El sistema requiere almacenar alertas históricas y soportar múltiples consultas sin afectar el rendimiento.
Decisión:
Se implementó PostgreSQL con arquitectura Master-Replica.
Consecuencias:
Escrituras realizadas en el nodo Master.
Lecturas distribuidas hacia la réplica.
Mayor disponibilidad y escalabilidad.