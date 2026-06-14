const express = require("express");
const mqtt = require("mqtt");
const grpc = require("@grpc/grpc-js");
const protoLoader = require("@grpc/proto-loader");
const axios = require("axios");

const app = express();
app.use(express.json());

const PORT = 3001;
const INSTANCE_NAME = process.env.INSTANCE_NAME || "recepcion-local";

const MQTT_URL = "mqtt://mosquitto:1883";
const MQTT_TOPIC = "c5/alertas";
const PROTO_PATH = "/proto/prioridad.proto";

const packageDefinition = protoLoader.loadSync(PROTO_PATH, {
  keepCase: true,
  longs: String,
  enums: String,
  defaults: true,
  oneofs: true,
});

const prioridadProto = grpc.loadPackageDefinition(packageDefinition).prioridad;

const prioridadClient = new prioridadProto.PrioridadService(
  "ms-prioridad:50051",
  grpc.credentials.createInsecure()
);

function validarAlerta(alerta) {
  return (
    alerta &&
    alerta.dispositivoId &&
    typeof alerta.latitud === "number" &&
    typeof alerta.longitud === "number" &&
    alerta.timestamp &&
    alerta.tipoEmergencia
  );
}

async function enviarAGeolocalizacion(alertaClasificada) {
  try {
    const respuesta = await axios.post(
      "http://ms-geolocalizacion:3003/geolocalizar",
      alertaClasificada
    );

    console.log(
      `[${INSTANCE_NAME}] Enviada a geolocalización:`,
      respuesta.data.alerta
    );
  } catch (error) {
    console.error(
      `[${INSTANCE_NAME}] Error enviando a geolocalización:`,
      error.message
    );
  }
}

function procesarAlerta(alerta) {
  if (!validarAlerta(alerta)) {
    console.log(`[${INSTANCE_NAME}] Alerta inválida:`, alerta);
    return;
  }

  console.log(`[${INSTANCE_NAME}] Alerta válida recibida:`, alerta);

  prioridadClient.ClasificarAlerta(alerta, async (error, respuesta) => {
    if (error) {
      console.error(
        `[${INSTANCE_NAME}] Error llamando a ms-prioridad:`,
        error.message
      );
      return;
    }

    console.log(`[${INSTANCE_NAME}] Respuesta de prioridad:`, respuesta);

    await enviarAGeolocalizacion(respuesta);
  });
}

const mqttClient = mqtt.connect(MQTT_URL);

mqttClient.on("connect", () => {
  console.log(`[${INSTANCE_NAME}] Conectado a MQTT`);

  mqttClient.subscribe(MQTT_TOPIC, (error) => {
    if (error) {
      console.error(
        `[${INSTANCE_NAME}] Error al suscribirse a MQTT:`,
        error.message
      );
    } else {
      console.log(`[${INSTANCE_NAME}] Suscrito al tópico ${MQTT_TOPIC}`);
    }
  });
});

mqttClient.on("message", (topic, message) => {
  try {
    const alerta = JSON.parse(message.toString());
    console.log(`[${INSTANCE_NAME}] Mensaje MQTT recibido en ${topic}`);
    procesarAlerta(alerta);
  } catch (error) {
    console.error(
      `[${INSTANCE_NAME}] Error leyendo mensaje MQTT:`,
      error.message
    );
  }
});

app.get("/", (req, res) => {
  res.json({
    servicio: "ms-recepcion",
    instancia: INSTANCE_NAME,
    estado: "activo",
  });
});

app.post("/alerta", (req, res) => {
  const alerta = req.body;

  console.log(`[${INSTANCE_NAME}] Alerta recibida por REST desde Nginx`);

  procesarAlerta(alerta);

  res.json({
    ok: true,
    mensaje: "Alerta recibida por ms-recepcion",
    instancia: INSTANCE_NAME,
  });
});

app.listen(PORT, () => {
  console.log(`[${INSTANCE_NAME}] ms-recepcion corriendo en puerto ${PORT}`);
});