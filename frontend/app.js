const socket = io("http://localhost:3004");

const alertasDiv = document.getElementById("alertas");

const mapa = L.map("map").setView([19.4326, -99.1332], 12);

L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  attribution: "© OpenStreetMap"
}).addTo(mapa);

let marcadores = [];

socket.on("connect", () => {
  console.log("Conectado al WebSocket:", socket.id);
});

socket.on("nueva-alerta", (alerta) => {
  console.log("Nueva alerta recibida:", alerta);

  agregarAlertaAlPanel(alerta);
  agregarAlertaAlMapa(alerta);
});

function agregarAlertaAlMapa(alerta) {
  const lat = Number(alerta.latitud);
  const lon = Number(alerta.longitud);

  if (isNaN(lat) || isNaN(lon)) {
    console.error("Coordenadas inválidas:", alerta);
    return;
  }

  const marcador = L.marker([lat, lon]).addTo(mapa);

  marcador.bindPopup(`
    <strong>${alerta.prioridad} - ${alerta.tipoEmergencia}</strong><br>
    Dispositivo: ${alerta.dispositivoId}<br>
    Zona: ${alerta.zona}<br>
    Lat: ${lat}<br>
    Lon: ${lon}
  `).openPopup();

  marcadores.push(marcador);

  mapa.setView([lat, lon], 15);
}

function agregarAlertaAlPanel(alerta) {
  const card = document.createElement("div");
  card.className = `card ${(alerta.prioridad || "").toLowerCase()}`;

  card.innerHTML = `
    <h3>${alerta.prioridad} - ${alerta.tipoEmergencia}</h3>
    <p><strong>Dispositivo:</strong> ${alerta.dispositivoId}</p>
    <p><strong>Zona:</strong> ${alerta.zona}</p>
    <p><strong>Latitud:</strong> ${alerta.latitud}</p>
    <p><strong>Longitud:</strong> ${alerta.longitud}</p>
    <p><strong>Hora:</strong> ${alerta.timestamp}</p>
  `;

  alertasDiv.prepend(card);
}