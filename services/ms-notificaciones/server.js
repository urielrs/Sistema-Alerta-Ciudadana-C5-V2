const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const Redis = require("ioredis");

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: "*",
  },
});

const redis = new Redis({
  host: "redis",
  port: 6379,
});

const PORT = 3004;

app.get("/", (req, res) => {
  res.json({
    servicio: "ms-notificaciones",
    estado: "activo",
  });
});

io.on("connection", (socket) => {
  console.log("Operador conectado:", socket.id);
});

async function escucharRedis() {
  let ultimoId = "$";

  while (true) {
    try {
      const resultado = await redis.xread(
        "BLOCK",
        0,
        "STREAMS",
        "alertas_stream",
        ultimoId
      );

      if (!resultado) continue;

      const mensajes = resultado[0][1];

      for (const mensaje of mensajes) {
        ultimoId = mensaje[0];

        const campos = mensaje[1];
        const dataIndex = campos.indexOf("data");

        if (dataIndex === -1) continue;

        const alerta = JSON.parse(campos[dataIndex + 1]);

        console.log(
          "Enviando alerta por WebSocket:",
          alerta.dispositivoId
        );

        io.emit("nueva-alerta", alerta);
      }
    } catch (error) {
      console.error(error.message);
    }
  }
}

server.listen(PORT, () => {
  console.log(`ms-notificaciones corriendo en puerto ${PORT}`);
  escucharRedis();
});