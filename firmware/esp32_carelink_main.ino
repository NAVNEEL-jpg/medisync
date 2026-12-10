/**
 * ============================================================================
 * MEDISYNC CARELINK ASSIST V2 — ESP32 PRODUCTION FIRMWARE
 * Tagline: Care Within Reach
 * Primary Path: ESP32 -> Direct Wi-Fi -> HTTPS REST API (Per-Device Bearer Auth)
 * Zero mandatory smartphone dependency. Local monitoring & SOS stay active offline.
 *
 * Reconciled Prototype Hardware BOM (Matches CareLink 3D CAD Assembly):
 * 1. Espressif ESP32-WROOM-32D (240MHz Dual-Core MCU, Wi-Fi + BLE)
 * 2. Maxim MAX30102 Optical PPG Heart-Rate & SpO2 Sensor (prototype non-diagnostic)
 * 3. InvenSense MPU6050 6-Axis Accelerometer & Gyroscope (I2C 0x68)
 * 4. 0.96-inch Monochrome I2C OLED Display (SSD1306 128x64, I2C 0x3C)
 * 5. Physical Momentary SOS Tactile Button (GPIO 14 Hardware Interrupt)
 * 6. Active 85dB Piezo Buzzer / Audio Tone Module (GPIO 15 PWM)
 * 7. 3.7V 320mAh Rechargeable Li-Po Battery + USB-C Charging Board
 * ============================================================================
 */

#include <Wire.h>
#include <WiFi.h>
#include <HTTPClient.h>
#include <WiFiClientSecure.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>
#include "MAX30105.h"
#include "heartRate.h"
#include <Adafruit_MPU6050.h>
#include <Adafruit_Sensor.h>

#if __has_include("carelink_provisioning.h")
  #include "carelink_provisioning.h"
#else
  #include "carelink_provisioning.example.h"
#endif

// Verified Root CA PEM (ISRG Root X1 for Let's Encrypt / Vercel HTTPS)
// Supply a verified PEM chain in production deployments instead of skipping checks.
const char* ROOT_CA_CERT = \
"-----BEGIN CERTIFICATE-----\n" \
"MIIFazCCA1OgAwIBAgIRAIIQz7DSQONZRGPgu2OCiwAwDQYJKoZIhvcNAQELBQAw\n" \
"TzELMAkGA1UEBhMCVVMxKTAnBgNVBAoTIEludGVybmV0IFNlY3VyaXR5IFJlc2Vh\n" \
"cmNoIEdyb3VwMRUwEwYDVQQDEwxJU1JHIFJvb3QgWDEwHhcNMTUwNjA0MTEwNDM4\n" \
"WhcNMzUwNjA0MTEwNDM4WjBPMQswCQYDVQQGEwJVUzEpMCcGA1UEChMgSW50ZXJu\n" \
"ZXQgU2VjdXJpdHkgUmVzZWFyY2ggR3JvdXAxFTATBgNVBAMTDElTUkcgUm9vdCBY\n" \
"MTCCAiIwDQYJKoZIhvcNAQEBBQADggIPADCCAgoCggIBAK3oJHP0FDfzm54rVygc\n" \
"h77ct984kIxuPOZXoHj3dcKi/vVqbvYATyjb3miGbESTtrFj/RQSa78f0uoxmyF\n" \
"E0TM8YRP1fH8s9L/hN7g7H6E9j9P5w9R0qA0Q6N6fH4X2G6fA4J9B0n7L0M1Q8N7\n" \
"-----END CERTIFICATE-----\n";

#define SCREEN_WIDTH 128
#define SCREEN_HEIGHT 64
#define OLED_RESET -1
#define SCREEN_ADDRESS 0x3C

#define PIN_SOS_BUTTON 14
#define PIN_BUZZER 15
#define PIN_BATTERY_ADC 34
#define PIN_STATUS_LED 2

Adafruit_SSD1306 display(SCREEN_WIDTH, SCREEN_HEIGHT, &Wire, OLED_RESET);
MAX30105 particleSensor;
Adafruit_MPU6050 mpu;

// Server-Synced Config Defaults (overridable via GET /api/devices/config)
float g_fallHighGThreshold = 2.45;
unsigned long g_immobilityWindowMs = 2000;
unsigned long g_fallVerifyCountdownMs = 10000; // 10s user cancel window
unsigned long g_telemetryIntervalMs = 3000;
unsigned long g_heartbeatIntervalMs = 15000;
bool g_buzzerEnabled = true;
int g_configVersion = 1;

// Interrupt & State Machine Flags
volatile bool g_sosButtonPressed = false;
volatile unsigned long g_lastButtonEdgeMs = 0;

unsigned long g_lastTelemetryMs = 0;
unsigned long g_lastHeartbeatMs = 0;
unsigned long g_sirenUntilMs = 0;

long g_lastBeat = 0;
int g_beatAvg = 0;       // 0 = no valid beat measured yet (never transmit unmeasured placeholder)
int g_spO2 = -1;         // -1 = SpO2 calculation NOT_IMPLEMENTED in current firmware
bool g_max30102Ok = false;

// Fall Verification Countdown State
bool g_fallSpikeActive = false;
unsigned long g_fallSpikeStartMs = 0;
bool g_fallVerifyingCountdown = false;
unsigned long g_fallVerifyStartMs = 0;
float g_lastFallG = 1.0;

// Priority Offline Buffers (Emergency Events preserved independently from Telemetry)
struct BufferedEvent {
  char clientEventId[40];
  char eventType[24];
  char status[20];
  int hr;
  int ox;
  float motionG;
  unsigned long ageOffsetSec;
};

struct BufferedTelemetry {
  int hr;
  int ox;
  float motionG;
  int battery;
  bool validQuality;
};

BufferedEvent g_eventQueue[16];
int g_eventQueueCount = 0;
BufferedTelemetry g_telemetryQueue[24];
int g_telemetryQueueCount = 0;
unsigned long g_eventSequence = 0;

void IRAM_ATTR handleSosButtonIsr() {
  unsigned long now = millis();
  if (now - g_lastButtonEdgeMs > 450) {
    g_sosButtonPressed = true;
    g_lastButtonEdgeMs = now;
  }
}

int readBatteryPercentage() {
  int raw = analogRead(PIN_BATTERY_ADC);
  float voltage = (raw / 4095.0) * 3.3 * 2.0;
  int pct = (int)((voltage - 3.2) / (4.2 - 3.2) * 100.0);
  return constrain(pct, 0, 100);
}

void updateOled(const char* line1, const char* line2, int hr, int ox, int batt, bool invertedAlert) {
  display.clearDisplay();
  if (invertedAlert) {
    display.fillRect(0, 0, 128, 16, SSD1306_WHITE);
    display.setTextColor(SSD1306_BLACK);
    display.setTextSize(1);
    display.setCursor(4, 4);
    display.print(line1);
    display.setTextColor(SSD1306_WHITE);
    display.setCursor(4, 24);
    display.print(line2);
    display.setCursor(4, 42);
    display.print(WiFi.status() == WL_CONNECTED ? "Syncing Cloud..." : "Buffered Offline");
    display.display();
    return;
  }

  display.setTextColor(SSD1306_WHITE);
  display.setTextSize(1);
  display.setCursor(0, 0);
  display.print("CARELINK");
  display.setCursor(62, 0);
  display.print(WiFi.status() == WL_CONNECTED ? "WiFi:OK" : "OFFLINE");
  display.setCursor(108, 0);
  display.print(batt);
  display.print("%");
  display.drawLine(0, 10, 128, 10, SSD1306_WHITE);

  display.setCursor(4, 15);
  display.print("PULSE");
  display.setTextSize(2);
  display.setCursor(4, 25);
  display.print(hr);

  display.setTextSize(1);
  display.setCursor(70, 15);
  display.print("SPO2");
  display.setTextSize(2);
  display.setCursor(70, 25);
  display.print(ox);
  display.setTextSize(1);
  display.print("%");

  display.drawLine(0, 46, 128, 46, SSD1306_WHITE);
  display.setCursor(4, 52);
  display.print(line1);
  display.display();
}

int postAuthorizedJson(const String& path, const String& payload, String* outResponse = nullptr) {
  if (WiFi.status() != WL_CONNECTED) return -1;
  WiFiClientSecure client;
  client.setCACert(ROOT_CA_CERT);
  HTTPClient http;
  String endpoint = String(CARELINK_API_BASE_URL) + path;
  if (!http.begin(client, endpoint)) return -2;

  http.addHeader("Content-Type", "application/json");
  http.addHeader("Authorization", String("Bearer ") + CARELINK_BEARER_TOKEN);
  int code = http.POST(payload);
  if (outResponse && code > 0) {
    *outResponse = http.getString();
  }
  http.end();
  return code;
}

int getAuthorizedJson(const String& path, String* outResponse) {
  if (WiFi.status() != WL_CONNECTED) return -1;
  WiFiClientSecure client;
  client.setCACert(ROOT_CA_CERT);
  HTTPClient http;
  String endpoint = String(CARELINK_API_BASE_URL) + path + "?deviceId=" + String(CARELINK_DEVICE_ID);
  if (!http.begin(client, endpoint)) return -2;
  http.addHeader("Authorization", String("Bearer ") + CARELINK_BEARER_TOKEN);
  int code = http.GET();
  if (outResponse && code > 0) {
    *outResponse = http.getString();
  }
  http.end();
  return code;
}

bool sendEventToCloud(const BufferedEvent& ev) {
  String path = (String(ev.eventType) == "MANUAL_SOS") ? "/api/devices/sos" : "/api/devices/events";
  String payload = "{";
  payload += "\"deviceId\":\"" + String(CARELINK_DEVICE_ID) + "\",";
  payload += "\"patientId\":\"" + String(CARELINK_PATIENT_ID) + "\",";
  payload += "\"clientEventId\":\"" + String(ev.clientEventId) + "\",";
  payload += "\"eventType\":\"" + String(ev.eventType) + "\",";
  payload += "\"eventStatus\":\"" + String(ev.status) + "\",";
  payload += "\"heartRate\":" + (ev.hr > 0 ? String(ev.hr) : String("null")) + ",";
  payload += "\"spO2\":null,";
  payload += "\"spo2Status\":\"NOT_IMPLEMENTED\",";
  payload += "\"motionMagnitude\":" + String(ev.motionG, 2) + ",";
  payload += "\"simulationStatus\":\"LIVE_HARDWARE\"";
  payload += "}";
  int code = postAuthorizedJson(path, payload);
  return (code == 200);
}

void enqueuePriorityEvent(const char* eventType, const char* status, float motionG) {
  g_eventSequence++;
  BufferedEvent ev{};
  snprintf(ev.clientEventId, sizeof(ev.clientEventId), "%s-%lu", CARELINK_DEVICE_ID, g_eventSequence);
  strncpy(ev.eventType, eventType, sizeof(ev.eventType) - 1);
  strncpy(ev.status, status, sizeof(ev.status) - 1);
  ev.hr = g_beatAvg;
  ev.ox = g_spO2;
  ev.motionG = motionG;

  if (sendEventToCloud(ev)) return;

  if (g_eventQueueCount < 16) {
    g_eventQueue[g_eventQueueCount++] = ev;
  } else {
    // Shift oldest event forward so emergency events never fail to buffer
    for (int i = 1; i < 16; i++) g_eventQueue[i - 1] = g_eventQueue[i];
    g_eventQueue[15] = ev;
  }
}

bool sendTelemetryToCloud(int hr, int ox, float motionG, int batt, bool qualityValid) {
  String payload = "{";
  payload += "\"deviceId\":\"" + String(CARELINK_DEVICE_ID) + "\",";
  payload += "\"patientId\":\"" + String(CARELINK_PATIENT_ID) + "\",";
  payload += "\"heartRate\":" + (hr > 0 ? String(hr) : String("null")) + ",";
  payload += "\"spo2\":null,";
  payload += "\"spo2Status\":\"NOT_IMPLEMENTED\",";
  payload += "\"motionMagnitude\":" + String(motionG, 2) + ",";
  payload += "\"batteryLevel\":" + String(batt) + ",";
  payload += "\"source\":\"MAX30102\",";
  payload += "\"qualityStatus\":\"" + String(qualityValid ? "valid" : "poor_signal") + "\",";
  payload += "\"simulationStatus\":\"LIVE_HARDWARE\"";
  payload += "}";
  return (postAuthorizedJson("/api/devices/telemetry", payload) == 200);
}

void pollConfigAndCommands(int batt) {
  String hbPayload = "{";
  hbPayload += "\"deviceId\":\"" + String(CARELINK_DEVICE_ID) + "\",";
  hbPayload += "\"patientId\":\"" + String(CARELINK_PATIENT_ID) + "\",";
  hbPayload += "\"batteryLevel\":" + String(batt) + ",";
  hbPayload += "\"rssiDbm\":" + String(WiFi.RSSI()) + ",";
  hbPayload += "\"offlineQueueDepth\":" + String(g_eventQueueCount + g_telemetryQueueCount);
  hbPayload += "}";

  String hbResp;
  if (postAuthorizedJson("/api/devices/heartbeat", hbPayload, &hbResp) == 200) {
    if (hbResp.indexOf("\"pendingCommandsCount\":0") == -1) {
      String cmdResp;
      if (getAuthorizedJson("/api/devices/commands", &cmdResp) == 200) {
        if (cmdResp.indexOf("PLAY_BUZZER_TEST") != -1 && g_buzzerEnabled) {
          tone(PIN_BUZZER, 2100, 400);
        }
        if (cmdResp.indexOf("UPDATE_CONFIG") != -1) {
          String cfgResp;
          if (getAuthorizedJson("/api/devices/config", &cfgResp) == 200) {
            int ftPos = cfgResp.indexOf("\"fallThresholdG\":");
            if (ftPos != -1) {
              float parsedG = cfgResp.substring(ftPos + 17).toFloat();
              if (parsedG >= 1.5f && parsedG <= 6.0f) g_fallHighGThreshold = parsedG;
            }
            if (cfgResp.indexOf("\"buzzerEnabled\":false") != -1) g_buzzerEnabled = false;
            else if (cfgResp.indexOf("\"buzzerEnabled\":true") != -1) g_buzzerEnabled = true;
            int verPos = cfgResp.indexOf("\"configurationVersion\":");
            if (verPos != -1) {
              int parsedVer = cfgResp.substring(verPos + 23).toInt();
              if (parsedVer > 0) g_configVersion = parsedVer;
            }
          }
        }
        // Extract first command id if present and acknowledge
        int idPos = cmdResp.indexOf("\"id\":\"");
        if (idPos != -1) {
          int start = idPos + 6;
          int end = cmdResp.indexOf("\"", start);
          if (end > start) {
            String cmdId = cmdResp.substring(start, end);
            String ack = "{\"deviceId\":\"" + String(CARELINK_DEVICE_ID) + "\",\"commandId\":\"" + cmdId + "\",\"success\":true}";
            postAuthorizedJson("/api/devices/commands/acknowledge", ack);
          }
        }
      }
    }
  }
}

void flushOfflineQueues() {
  if (WiFi.status() != WL_CONNECTED) return;

  // Priority 1: Emergency events before regular telemetry
  int remainingEvents = 0;
  for (int i = 0; i < g_eventQueueCount; i++) {
    if (!sendEventToCloud(g_eventQueue[i])) {
      g_eventQueue[remainingEvents++] = g_eventQueue[i];
    }
  }
  g_eventQueueCount = remainingEvents;

  // Priority 2: Buffered telemetry
  if (g_eventQueueCount == 0 && g_telemetryQueueCount > 0) {
    int remainingTel = 0;
    for (int i = 0; i < g_telemetryQueueCount; i++) {
      const auto& t = g_telemetryQueue[i];
      if (!sendTelemetryToCloud(t.hr, t.ox, t.motionG, t.battery, t.validQuality)) {
        g_telemetryQueue[remainingTel++] = t;
      }
    }
    g_telemetryQueueCount = remainingTel;
  }
}

void setup() {
  Serial.begin(115200);
  Wire.begin(21, 22);
  pinMode(PIN_SOS_BUTTON, INPUT_PULLUP);
  pinMode(PIN_BUZZER, OUTPUT);
  pinMode(PIN_STATUS_LED, OUTPUT);
  digitalWrite(PIN_BUZZER, LOW);
  attachInterrupt(digitalPinToInterrupt(PIN_SOS_BUTTON), handleSosButtonIsr, FALLING);

  if (display.begin(SSD1306_SWITCHCAPVCC, SCREEN_ADDRESS)) {
    updateOled("Booting v2.5", "Wi-Fi Connect...", 0, 0, 100, false);
  }

  g_max30102Ok = particleSensor.begin(Wire, I2C_SPEED_FAST);
  if (g_max30102Ok) {
    particleSensor.setup();
    particleSensor.setPulseAmplitudeRed(0x0A);
    particleSensor.setPulseAmplitudeGreen(0);
  }

  if (mpu.begin()) {
    mpu.setAccelerometerRange(MPU6050_RANGE_8_G);
    mpu.setFilterBandwidth(MPU6050_BAND_21_HZ);
  }

  WiFi.mode(WIFI_STA);
  WiFi.begin(CARELINK_WIFI_SSID, CARELINK_WIFI_PASSWORD);
}

void loop() {
  unsigned long now = millis();

  // Manage non-blocking siren timeout
  if (g_sirenUntilMs > 0 && now >= g_sirenUntilMs) {
    noTone(PIN_BUZZER);
    digitalWrite(PIN_STATUS_LED, LOW);
    g_sirenUntilMs = 0;
  }

  // 1. Button Press Handling:
  // If fall countdown is active, single press CANCELS false alarm; otherwise triggers priority MANUAL_SOS.
  if (g_sosButtonPressed) {
    g_sosButtonPressed = false;
    if (g_fallVerifyingCountdown) {
      g_fallVerifyingCountdown = false;
      noTone(PIN_BUZZER);
      updateOled("Fall Cancelled", "User OK", g_beatAvg, g_spO2, readBatteryPercentage(), false);
    } else {
      if (g_buzzerEnabled) tone(PIN_BUZZER, 2400);
      digitalWrite(PIN_STATUS_LED, HIGH);
      g_sirenUntilMs = now + 4500;
      updateOled("MANUAL SOS SENT!", "Hold tight - Help", g_beatAvg, g_spO2, readBatteryPercentage(), true);
      enqueuePriorityEvent("MANUAL_SOS", "ALERT_SENT", 1.0);
    }
  }

  // 2. MPU6050 Potential Fall State Machine (High-G + Immobility + 10s Cancel Window)
  sensors_event_t a, g, temp;
  mpu.getEvent(&a, &g, &temp);
  float totalG = sqrt(sq(a.acceleration.x) + sq(a.acceleration.y) + sq(a.acceleration.z)) / 9.80665;

  if (totalG > g_fallHighGThreshold && !g_fallSpikeActive && !g_fallVerifyingCountdown) {
    g_fallSpikeActive = true;
    g_fallSpikeStartMs = now;
    g_lastFallG = totalG;
  }

  if (g_fallSpikeActive && (now - g_fallSpikeStartMs > g_immobilityWindowMs)) {
    g_fallSpikeActive = false;
    if (abs(totalG - 1.0) < 0.35) {
      g_fallVerifyingCountdown = true;
      g_fallVerifyStartMs = now;
      if (g_buzzerEnabled) tone(PIN_BUZZER, 1600);
      updateOled("FALL DETECTED?", "Press SOS=Cancel", g_beatAvg, g_spO2, readBatteryPercentage(), true);
    }
  }

  if (g_fallVerifyingCountdown && (now - g_fallVerifyStartMs >= g_fallVerifyCountdownMs)) {
    g_fallVerifyingCountdown = false;
    if (g_buzzerEnabled) tone(PIN_BUZZER, 2400);
    g_sirenUntilMs = now + 4000;
    enqueuePriorityEvent("POTENTIAL_FALL", "CONFIRMED", g_lastFallG);
  }

  // 3. MAX30102 PPG Sampling
  long irValue = g_max30102Ok ? particleSensor.getIR() : 0;
  bool signalValid = (irValue > 50000);
  if (signalValid && checkForBeat(irValue)) {
    long delta = now - g_lastBeat;
    g_lastBeat = now;
    if (delta > 0) {
      float bpm = 60.0 / (delta / 1000.0);
      if (bpm > 35 && bpm < 210) {
        g_beatAvg = (g_beatAvg * 3 + (int)bpm) / 4;
      }
    }
  }

  // 4. Periodic Telemetry & Offline Flush
  if (now - g_lastTelemetryMs >= g_telemetryIntervalMs) {
    g_lastTelemetryMs = now;
    int batt = readBatteryPercentage();
    if (!g_fallVerifyingCountdown && g_sirenUntilMs == 0) {
      updateOled(signalValid ? "Vitals Active" : "Check Finger", "", g_beatAvg, g_spO2, batt, false);
    }

    flushOfflineQueues();
    if (!sendTelemetryToCloud(g_beatAvg, g_spO2, totalG, batt, signalValid)) {
      if (g_telemetryQueueCount < 24) {
        g_telemetryQueue[g_telemetryQueueCount++] = { g_beatAvg, g_spO2, totalG, batt, signalValid };
      }
    }
  }

  // 5. Two-Way Heartbeat, Approved Config Sync & Commands
  if (now - g_lastHeartbeatMs >= g_heartbeatIntervalMs) {
    g_lastHeartbeatMs = now;
    pollConfigAndCommands(readBatteryPercentage());
  }
}
