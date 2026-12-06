# CareLink Assist — ESP32-WROOM-32D Firmware Guide

Production Arduino C++ firmware (`esp32_carelink_main.ino`) connecting the CareLink wearable pendant **directly over Wi-Fi HTTPS** to MediSync CareLink REST APIs without requiring a companion smartphone.

---

## 1. Files

| File | Tracked in Git | Purpose |
| :--- | :---: | :--- |
| [`esp32_carelink_main.ino`](esp32_carelink_main.ino) | Yes | Main firmware loop: MAX30102/MPU6050 polling, 10s cancellable fall countdown, SOS ISR, OLED UI, non-blocking 85dB buzzer, offline FIFO buffer, two-way config & command sync |
| [`carelink_provisioning.example.h`](carelink_provisioning.example.h) | Yes | Template header containing Wi-Fi SSID/password, API base URL, device ID, patient ID, and Bearer token placeholders |
| `carelink_provisioning.h` | **No (`.gitignore`)** | Your local uncommitted secret header copied from the template before flashing |

---

## 2. Wiring & Pinout Table

| Pin / Bus | Hardware Module | Reference Spec | `esp32_carelink_main.ino` Constant |
| :--- | :--- | :--- | :--- |
| `3V3` / `GND` | Regulated 3.3V sensor bus | Common rail | Powered via 3.7V 320mAh Li-Po + regulator |
| `GPIO 21` (`SDA`) / `GPIO 22` (`SCL`) | SSD1306 OLED (`0x3C`), MAX30102 (`0x57`), MPU6050 (`0x68`) | Shared I2C bus | Hardware `Wire` defaults (`21` / `22`) |
| `GPIO 25` *(PCB Rev)* / `GPIO 14` *(Current `#define`)* | Momentary Tactile SOS Button | Hardware interrupt + `250ms` debounce | `PIN_SOS_BUTTON` (`14`) |
| `GPIO 26` *(PCB Rev)* / `GPIO 15` *(Current `#define`)* | 85dB Piezo Buzzer | PWM alert / `BUZZ_LOCATE` beacon | `PIN_BUZZER` (`15`) |
| `GPIO 34` | Battery Voltage Divider | ADC Li-Po SoC monitor | `PIN_BATTERY_ADC` (`34`) |
| `GPIO 2` | Onboard Status LED | Visual telemetry pulse | `PIN_STATUS_LED` (`2`) |

> **Library Dependencies (Arduino IDE / PlatformIO):** `Wire`, `WiFi`, `HTTPClient`, `WiFiClientSecure`, `Adafruit_GFX`, `Adafruit_SSD1306`, SparkFun `MAX30105` + `heartRate`, `Adafruit_MPU6050`, `Adafruit_Sensor`.

---

## 3. Provisioning & Section 30 Security Workflow

1. Sign in as **Admin** (`Vikram Nair`) → open **`/admin/devices`** (`AdminDeviceManager`).
2. Register `CARELINK-ESP32-001` for patient `MS1024` to mint a one-time CSPRNG **`clk_...`** Bearer token (stored server-side only as `HMAC-SHA256`).
3. Copy [`carelink_provisioning.example.h`](carelink_provisioning.example.h) to **`carelink_provisioning.h`**, insert your 2.4 GHz Wi-Fi credentials, MediSync URL, and `clk_...` secret, and upload `esp32_carelink_main.ino`.
4. **Never commit `carelink_provisioning.h`** or shared credentials into version control.

---

## 4. Runtime Flow Summary

- **Telemetry (`POST /api/devices/telemetry`):** Streams HR/SpO₂ (flagged `poor_signal` when no finger is detected—no fabricated values), acceleration vector, battery level, and `LIVE_HARDWARE` tag.
- **Fall Verification Countdown:** Impact `> 2.45g` starts a local **10-second `VERIFYING` countdown** on the OLED with audio chirps; pressing the button cancels false drops before `POST /api/devices/events` dispatches.
- **Offline Ring Queue:** Stores up to `16` priority emergency events and `24` telemetry records with unique `clientEventId` tokens for idempotent replay on Wi-Fi recovery.
