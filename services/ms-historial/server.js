const express = require("express");
const cors = require("cors");
const Redis = require("ioredis");
const { Pool } = require("pg");

const app = express();

app.use(cors());
app.use(express.json());

const PORT = 3005;

const redis = new Redis({
  host: "redis",
  port: 6379,
});

const pool = new Pool({
  host: "postgres-master",
  port: 5432,
  user: "c5_user",
  password: "c5_pass",
  database: "c5_db",
});

async function crearTabla() {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS alertas (
        id SERIAL PRIMARY KEY,
        dispositivo_id VARCHAR(100),
        latitud DECIMAL,
        longitud DECIMAL,
        tipo_emergencia VARCHAR(100),
        prioridad VARCHAR(50),
        zona VARCHAR(100),
        timestamp_alerta TIMESTAMP,
        procesada_en TIMESTAMP
      )
    `);

    console.log("Tabla alertas lista");
  } catch (error) {
    console.error("Error creando tabla:", error.message);
  }
}

async function guardarAlerta(alerta) {
  try {
    await pool.query(
      `
      INSERT INTO alertas(
        dispositivo_id,
        latitud,
        longitud,
        tipo_emergencia,
        prioridad,
        zona,
        timestamp_alerta,
        procesada_en
      )
      VALUES($1,$2,$3,$4,$5,$6,$7,$8)
      `,
      [
        alerta.dispositivoId,
        alerta.latitud,
        alerta.longitud,
        alerta.tipoEmergencia,
        alerta.prioridad,
        alerta.zona,
        alerta.timestamp,
        alerta.procesadaEn,
      ]
    );

    console.log(
      "Alerta guardada en PostgreSQL:",
      alerta.dispositivoId
    );
  } catch (error) {
    console.error(
      "Error guardando alerta:",
      error.message
    );
  }
}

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

        const alerta = JSON.parse(
          campos[dataIndex + 1]
        );

        await guardarAlerta(alerta);
      }
    } catch (error) {
      console.error(
        "Error leyendo Redis:",
        error.message
      );
    }
  }
}

app.get("/", (req, res) => {
  res.json({
    servicio: "ms-historial",
    estado: "activo",
  });
});

app.get("/alertas", async (req, res) => {
  try {
    const resultado = await pool.query(`
      SELECT
        id,
        dispositivo_id,
        latitud,
        longitud,
        tipo_emergencia,
        prioridad,
        zona,
        timestamp_alerta,
        procesada_en
      FROM alertas
      ORDER BY id DESC
    `);

    res.json(resultado.rows);
  } catch (error) {
    console.error(error);

    res.status(500).json({
      error: error.message,
    });
  }
});

app.get("/alertas/prioridad/:prioridad", async (req, res) => {
  try {
    const resultado = await pool.query(
      `
      SELECT *
      FROM alertas
      WHERE prioridad = $1
      ORDER BY id DESC
      `,
      [req.params.prioridad]
    );

    res.json(resultado.rows);
  } catch (error) {
    res.status(500).json({
      error: error.message,
    });
  }
});

app.get("/alertas/zona/:zona", async (req, res) => {
  try {
    const resultado = await pool.query(
      `
      SELECT *
      FROM alertas
      WHERE zona = $1
      ORDER BY id DESC
      `,
      [req.params.zona]
    );

    res.json(resultado.rows);
  } catch (error) {
    res.status(500).json({
      error: error.message,
    });
  }
});

app.get("/alertas/fecha/:fecha", async (req, res) => {
  try {
    const fecha = req.params.fecha;

    const resultado = await pool.query(
      `
      SELECT *
      FROM alertas
      WHERE DATE(timestamp_alerta) = $1
      ORDER BY id DESC
      `,
      [fecha]
    );

    res.json(resultado.rows);
  } catch (error) {
    res.status(500).json({
      error: error.message,
    });
  }
});

app.listen(PORT, async () => {
  console.log(
    `ms-historial corriendo en puerto ${PORT}`
  );

  await crearTabla();

  escucharRedis();
});