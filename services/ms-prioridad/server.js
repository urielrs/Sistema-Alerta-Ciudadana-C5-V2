const grpc = require("@grpc/grpc-js");
const protoLoader = require("@grpc/proto-loader");

const PROTO_PATH = "/proto/prioridad.proto";

const packageDefinition = protoLoader.loadSync(PROTO_PATH, {
  keepCase: true,
  longs: String,
  enums: String,
  defaults: true,
  oneofs: true,
});

const prioridadProto = grpc.loadPackageDefinition(packageDefinition).prioridad;

function clasificarPorTipo(tipoEmergencia) {
  const tipo = tipoEmergencia.toLowerCase();

  if (
    tipo.includes("asalto") ||
    tipo.includes("arma") ||
    tipo.includes("secuestro") ||
    tipo.includes("incendio")
  ) {
    return "CRITICA";
  }

  if (
    tipo.includes("accidente") ||
    tipo.includes("medica") ||
    tipo.includes("violencia")
  ) {
    return "ALTA";
  }

  return "MEDIA";
}

function ClasificarAlerta(call, callback) {
  const alerta = call.request;
  const prioridad = clasificarPorTipo(alerta.tipoEmergencia);

  console.log("Alerta recibida:", alerta);
  console.log("Prioridad asignada:", prioridad);

  callback(null, {
    dispositivoId: alerta.dispositivoId,
    latitud: alerta.latitud,
    longitud: alerta.longitud,
    timestamp: alerta.timestamp,
    tipoEmergencia: alerta.tipoEmergencia,
    prioridad,
    mensaje: "Alerta clasificada correctamente",
  });
}

const server = new grpc.Server();

server.addService(prioridadProto.PrioridadService.service, {
  ClasificarAlerta,
});

server.bindAsync(
  "0.0.0.0:50051",
  grpc.ServerCredentials.createInsecure(),
  () => {
    console.log("ms-prioridad gRPC corriendo en puerto 50051");
    server.start();
  }
);