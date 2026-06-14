const express = require("express");
const Redis = require("ioredis");

const app = express();
app.use(express.json());

const PORT = 3003;
const redis = new Redis({
  host: "redis",
  port: 6379,
});

function obtenerZona(latitud, longitud) {
  if (latitud >= 19.45) return "ZONA NORTE";
  if (latitud >= 19.35 && latitud < 19.45) return "ZONA CENTRO";
  return "ZONA SUR";
}

app.get("/", (req, res) => {
  res.json({
    servicio: "ms-geolocalizacion",
    estado: "activo",
  });
});

app.post("/geolocalizar", async (req, res) => {
  try {
    const alerta = req.body;

    const zona = obtenerZona(alerta.latitud, alerta.longitud);

    const alertaCompleta = {
      ...alerta,
      zona,
      procesadaEn: new Date().toISOString(),
    };

    await redis.xadd(
      "alertas_stream",
      "*",
      "data",
      JSON.stringify(alertaCompleta)
    );

    console.log("Alerta geolocalizada y enviada a Redis:", alertaCompleta);

    res.json({
      ok: true,
      mensaje: "Alerta geolocalizada correctamente",
      alerta: alertaCompleta,
    });
  } catch (error) {
    console.error("Error en geolocalización:", error.message);

    res.status(500).json({
      ok: false,
      error: "Error procesando geolocalización",
    });
  }
});

app.listen(PORT, () => {
  console.log(`ms-geolocalizacion corriendo en puerto ${PORT}`);
});