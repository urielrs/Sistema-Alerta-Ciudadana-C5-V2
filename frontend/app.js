const socket = io("http://localhost:3004");

const alertasDiv = document.getElementById("alertas");
const historialDiv = document.getElementById("historial");
const detalle = document.getElementById("detalle");
const infoDetalle = document.getElementById("infoDetalle");
const cerrarDetalle = document.getElementById("cerrarDetalle");

const filtroPrioridad = document.getElementById("filtroPrioridad");
const filtroZona = document.getElementById("filtroZona");
const filtroFecha = document.getElementById("filtroFecha");

const alertasMostradas = new Set();

let historialCompleto = [];
let mapa = null;
let marcador = null;

socket.on("connect", () => {
  console.log("Conectado al WebSocket:", socket.id);
});

socket.on("nueva-alerta", (alerta) => {
  const dispositivo =
    alerta.dispositivoId ||
    alerta.dispositivo_id ||
    "SIN_DISPOSITIVO";

  const tipo =
    alerta.tipoEmergencia ||
    alerta.tipo_emergencia ||
    "SIN_TIPO";

  const fecha =
    alerta.timestamp ||
    alerta.timestamp_alerta ||
    alerta.procesadaEn ||
    alerta.procesada_en ||
    Date.now();

  const lat = alerta.latitud || "SIN_LAT";
  const lon = alerta.longitud || "SIN_LON";

  const idAlerta =
    `${dispositivo}-${fecha}-${tipo}-${lat}-${lon}`;

  if (alertasMostradas.has(idAlerta)) {
    console.log("Alerta duplicada ignorada:", idAlerta);
    return;
  }

  alertasMostradas.add(idAlerta);

  agregarAlertaAlPanel(alerta, alertasDiv);
});

function normalizarTexto(valor) {
  return String(valor || "")
    .trim()
    .toUpperCase();
}

function obtenerPrioridad(alerta) {
  return alerta.prioridad || "SIN PRIORIDAD";
}

function obtenerTipo(alerta) {
  return alerta.tipoEmergencia || alerta.tipo_emergencia || "Sin tipo";
}

function obtenerDispositivo(alerta) {
  return alerta.dispositivoId || alerta.dispositivo_id || "Sin dispositivo";
}

function obtenerFecha(alerta) {
  return (
    alerta.timestamp ||
    alerta.timestamp_alerta ||
    alerta.procesadaEn ||
    alerta.procesada_en ||
    ""
  );
}

function agregarAlertaAlPanel(alerta, contenedor) {
  const prioridad = obtenerPrioridad(alerta);
  const tipo = obtenerTipo(alerta);

  const card = document.createElement("div");
  card.className = `card ${prioridad.toLowerCase()}`;

  card.innerHTML = `
    <h3>${tipo}</h3>
    <p><strong>Estado de alerta:</strong> ${prioridad}</p>
  `;

  card.addEventListener("click", () => {
    mostrarDetalle(alerta);
  });

  contenedor.prepend(card);
}

function mostrarDetalle(alerta) {
  detalle.classList.remove("oculto");

  const prioridad = obtenerPrioridad(alerta);
  const tipo = obtenerTipo(alerta);
  const dispositivo = obtenerDispositivo(alerta);
  const zona = alerta.zona || "Sin zona";
  const lat = Number(alerta.latitud);
  const lon = Number(alerta.longitud);
  const hora = obtenerFecha(alerta) || "Sin hora";

  infoDetalle.innerHTML = `
    <p><strong>Alerta:</strong> ${tipo}</p>
    <p><strong>Estado de alerta:</strong> ${prioridad}</p>
    <p><strong>Dispositivo:</strong> ${dispositivo}</p>
    <p><strong>Zona:</strong> ${zona}</p>
    <p><strong>Latitud:</strong> ${lat}</p>
    <p><strong>Longitud:</strong> ${lon}</p>
    <p><strong>Hora:</strong> ${hora}</p>
  `;

  mostrarMapa(lat, lon, alerta);

  detalle.scrollIntoView({
    behavior: "smooth",
    block: "start",
  });
}

function mostrarMapa(lat, lon, alerta) {
  if (isNaN(lat) || isNaN(lon)) {
    console.error("Coordenadas inválidas:", alerta);
    return;
  }

  if (!mapa) {
    mapa = L.map("map").setView([lat, lon], 15);

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "© OpenStreetMap",
    }).addTo(mapa);
  } else {
    mapa.setView([lat, lon], 15);
  }

  if (marcador) {
    mapa.removeLayer(marcador);
  }

  marcador = L.marker([lat, lon]).addTo(mapa);

  marcador
    .bindPopup(
      `
      <strong>${obtenerPrioridad(alerta)} - ${obtenerTipo(alerta)}</strong><br>
      Dispositivo: ${obtenerDispositivo(alerta)}<br>
      Zona: ${alerta.zona || "Sin zona"}
    `
    )
    .openPopup();

  setTimeout(() => {
    mapa.invalidateSize();
  }, 200);
}

async function cargarHistorial() {
  historialDiv.innerHTML = "";

  try {
    const res = await fetch("http://localhost:3005/alertas");
    historialCompleto = await res.json();

    mostrarHistorial(historialCompleto);
  } catch (error) {
    console.error("Error cargando historial:", error);
    historialDiv.innerHTML = `
      <div class="card">
        <h3>Error al cargar historial</h3>
        <p>No se pudo conectar con ms-historial.</p>
      </div>
    `;
  }
}

function mostrarHistorial(lista) {
  historialDiv.innerHTML = "";

  if (lista.length === 0) {
    historialDiv.innerHTML = `
      <div class="card">
        <h3>Sin resultados</h3>
        <p>No hay alertas que coincidan con los filtros seleccionados.</p>
      </div>
    `;
    return;
  }

  lista.forEach((alerta) => {
    agregarAlertaAlPanel(alerta, historialDiv);
  });
}

async function aplicarFiltros() {
  if (historialCompleto.length === 0) {
    await cargarHistorial();
  }

  const prioridad = normalizarTexto(filtroPrioridad.value);
  const zona = normalizarTexto(filtroZona.value);
  const fecha = filtroFecha.value;

  let filtradas = [...historialCompleto];

  if (prioridad) {
    filtradas = filtradas.filter((a) => {
      const prioridadAlerta = normalizarTexto(a.prioridad);
      return prioridadAlerta === prioridad;
    });
  }

  if (zona) {
    filtradas = filtradas.filter((a) => {
      const zonaAlerta = normalizarTexto(a.zona);
      return zonaAlerta === zona;
    });
  }

  if (fecha) {
    filtradas = filtradas.filter((a) => {
      const fechaAlerta = obtenerFecha(a);

      if (!fechaAlerta) {
        return false;
      }

      return String(fechaAlerta).startsWith(fecha);
    });
  }

  mostrarHistorial(filtradas);
}

function limpiarPanel() {
  alertasDiv.innerHTML = "";
  historialDiv.innerHTML = "";
  detalle.classList.add("oculto");
  alertasMostradas.clear();

  filtroPrioridad.value = "";
  filtroZona.value = "";
  filtroFecha.value = "";

  if (marcador && mapa) {
    mapa.removeLayer(marcador);
    marcador = null;
  }
}

cerrarDetalle.addEventListener("click", () => {
  detalle.classList.add("oculto");

  if (marcador && mapa) {
    mapa.removeLayer(marcador);
    marcador = null;
  }
});