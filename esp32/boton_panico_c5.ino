#include <WiFi.h>
#include <PubSubClient.h>
#include <time.h>
#include <driver/i2s.h>

const char* WIFI_SSID = "HONOR 400 Pro";
const char* WIFI_PASSWORD = "pame1024";

const char* MQTT_SERVER = "10.80.228.88";
const int MQTT_PORT = 1883;

const char* TOPIC = "c5/alertas";

const int BOTON_PIN = 4;
const int LED_PIN = 2;

// Pines INMP441
#define I2S_WS   25
#define I2S_SD   22
#define I2S_SCK  26
#define I2S_PORT I2S_NUM_0

const int UMBRAL_SONIDO_FUERTE = 3000;
const unsigned long TIEMPO_ESPERA_ALERTA = 8000;

unsigned long ultimaAlertaSonido = 0;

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

void configurarMicrofono() {
  i2s_config_t i2s_config = {
    .mode = (i2s_mode_t)(I2S_MODE_MASTER | I2S_MODE_RX),
    .sample_rate = 16000,
    .bits_per_sample = I2S_BITS_PER_SAMPLE_32BIT,
    .channel_format = I2S_CHANNEL_FMT_ONLY_LEFT,
    .communication_format = I2S_COMM_FORMAT_STAND_I2S,
    .intr_alloc_flags = ESP_INTR_FLAG_LEVEL1,
    .dma_buf_count = 8,
    .dma_buf_len = 64,
    .use_apll = false,
    .tx_desc_auto_clear = false,
    .fixed_mclk = 0
  };

  i2s_pin_config_t pin_config = {
    .bck_io_num = I2S_SCK,
    .ws_io_num = I2S_WS,
    .data_out_num = I2S_PIN_NO_CHANGE,
    .data_in_num = I2S_SD
  };

  i2s_driver_install(I2S_PORT, &i2s_config, 0, NULL);
  i2s_set_pin(I2S_PORT, &pin_config);

  Serial.println("INMP441 iniciado");
}

int leerNivelSonido() {
  int32_t samples[256];
  size_t bytesRead;

  i2s_read(
    I2S_PORT,
    samples,
    sizeof(samples),
    &bytesRead,
    portMAX_DELAY
  );

  long nivel = 0;

  for (int i = 0; i < 256; i++) {
    nivel += abs(samples[i] >> 14);
  }

  nivel = nivel / 256;

  return nivel;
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

void enviarAlerta(String tipoEmergencia) {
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

void enviarAlertaBoton() {
  String tipoEmergencia = tiposEmergencia[indiceTipo];

  indiceTipo++;
  if (indiceTipo >= 5) {
    indiceTipo = 0;
  }

  enviarAlerta(tipoEmergencia);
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

  configurarMicrofono();
}

void loop() {
  if (!client.connected()) {
    conectarMQTT();
  }

  client.loop();

  if (digitalRead(BOTON_PIN) == LOW) {
    Serial.println("Botón presionado");
    enviarAlertaBoton();
    delay(3000);
  }

  int nivelSonido = leerNivelSonido();

  Serial.print("Nivel sonido: ");
  Serial.println(nivelSonido);

  if (
    nivelSonido > UMBRAL_SONIDO_FUERTE &&
    millis() - ultimaAlertaSonido > TIEMPO_ESPERA_ALERTA
  ) {
    Serial.println("SONIDO FUERTE DETECTADO");

    enviarAlerta("sonido fuerte");

    ultimaAlertaSonido = millis();
  }

  delay(100);
}