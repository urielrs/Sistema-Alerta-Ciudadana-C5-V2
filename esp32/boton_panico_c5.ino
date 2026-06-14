#include <WiFi.h>
#include <PubSubClient.h>
#include <time.h>

const char* WIFI_SSID = "HONOR 400 Pro";
const char* WIFI_PASSWORD = "pame1024";

const char* MQTT_SERVER = "10.80.228.88";
const int MQTT_PORT = 1883;

const char* TOPIC = "c5/alertas";

const int BOTON_PIN = 4;
const int LED_PIN = 2;

const char* ntpServer = "pool.ntp.org";
const long gmtOffset_sec = -21600;
const int daylightOffset_sec = 0;

WiFiClient espClient;
PubSubClient client(espClient);

String dispositivoId = "ESP32-001";

String tiposEmergencia[] = {
  "asalto",
  "incendio",
  "accidente",
  "violencia",
  "reporte ciudadano"
};

int indiceTipo = 0;

void conectarWiFi() {
  Serial.print("Conectando a WiFi");
  digitalWrite(LED_PIN, LOW);

  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);

  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }

  Serial.println("");
  Serial.println("WiFi conectado");
  Serial.print("IP ESP32: ");
  Serial.println(WiFi.localIP());
}

void conectarMQTT() {
  while (!client.connected()) {
    Serial.print("Conectando a MQTT...");
    digitalWrite(LED_PIN, LOW);

    if (client.connect(dispositivoId.c_str())) {
      Serial.println("conectado");
      digitalWrite(LED_PIN, HIGH);
    } else {
      Serial.print("falló, rc=");
      Serial.print(client.state());
      Serial.println(" intentando otra vez...");
      delay(2000);
    }
  }
}

String obtenerFechaHora() {
  struct tm timeinfo;

  if (!getLocalTime(&timeinfo)) {
    return "Sin fecha";
  }

  char fechaHora[30];

  strftime(
    fechaHora,
    sizeof(fechaHora),
    "%Y-%m-%dT%H:%M:%S",
    &timeinfo
  );

  return String(fechaHora);
}

void parpadearLed() {
  for (int i = 0; i < 3; i++) {
    digitalWrite(LED_PIN, LOW);
    delay(100);
    digitalWrite(LED_PIN, HIGH);
    delay(100);
  }

  if (client.connected()) {
    digitalWrite(LED_PIN, HIGH);
  }
}

void enviarAlerta() {
  String tipoEmergencia = tiposEmergencia[indiceTipo];

  indiceTipo++;
  if (indiceTipo >= 5) {
    indiceTipo = 0;
  }

  String fechaHoraActual = obtenerFechaHora();

  String payload = "{";
  payload += "\"dispositivoId\":\"" + dispositivoId + "\",";
  payload += "\"latitud\":19.4326,";
  payload += "\"longitud\":-99.1332,";
  payload += "\"timestamp\":\"" + fechaHoraActual + "\",";
  payload += "\"tipoEmergencia\":\"" + tipoEmergencia + "\"";
  payload += "}";

  parpadearLed();

  client.publish(TOPIC, payload.c_str());

  Serial.println("Alerta enviada:");
  Serial.println(payload);
}

void setup() {
  Serial.begin(115200);

  pinMode(BOTON_PIN, INPUT_PULLUP);
  pinMode(LED_PIN, OUTPUT);
  digitalWrite(LED_PIN, LOW);

  conectarWiFi();

  configTime(gmtOffset_sec, daylightOffset_sec, ntpServer);

  Serial.println("Sincronizando hora...");

  client.setServer(MQTT_SERVER, MQTT_PORT);

  conectarMQTT();
}

void loop() {
  if (!client.connected()) {
    conectarMQTT();
  }

  client.loop();

  if (digitalRead(BOTON_PIN) == LOW) {
    enviarAlerta();
    delay(3000);
  }
}