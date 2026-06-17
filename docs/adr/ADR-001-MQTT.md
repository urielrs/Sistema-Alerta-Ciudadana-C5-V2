ADR-001: Uso de MQTT para comunicación con dispositivos
Título: Uso de MQTT para recepción de alertas desde ESP32
Estado: Aceptado
Contexto:
El sistema necesita recibir alertas desde dispositivos ESP32 con bajo consumo de ancho de banda y comunicación en tiempo real.
Decisión:
Se seleccionó MQTT utilizando Mosquitto como broker para la comunicación entre los dispositivos ESP32 y el sistema.
Consecuencias:
Comunicación ligera y eficiente.
Fácil integración con dispositivos IoT.
Escalable para múltiples dispositivos.
