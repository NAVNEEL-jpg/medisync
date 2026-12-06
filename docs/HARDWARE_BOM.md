# MediSync CareLink — Hardware BOM, Pinout & 3D CAD Reference

**Hardware Target:** CareLink Assist (`ESP32-WROOM-32D`)  
**Power Budget:** `3.7V 320mAh Li-Po` + USB-C charge controller (`TP4056`)  
**3D CAD Showcase:** Saptarshi Adhikari ([`PendantExplorer3D.tsx`](../src/components/three/PendantExplorer3D.tsx) + [`public/models/`](../public/models))

---

## 1. Reconciled Bill of Materials (BOM) & Pinout Architecture

| Module / Component | Interface / I2C / Pinout (Standard BOM Spec) | `esp32_carelink_main.ino` Pin Define | Functional Role |
| :--- | :--- | :--- | :--- |
| **Espressif ESP32-WROOM-32D** | Dual-Core `240 MHz` Xtensa MCU | Onboard SoC (`GPIO 2` LED) | Direct Wi-Fi HTTPS REST client (`Bearer clk_...`), optional BLE, local ring buffer (`16` events / `24` telemetry records) |
| **MAX30102 Optical PPG** | I2C (`0x57`) · `GPIO 21 (SDA)` / `GPIO 22 (SCL)` | Wire default I2C (`21`/`22`) | Red/IR reflectance pulse rate & peripheral $\text{SpO}_2$ estimation during finger contact |
| **MPU6050 6-Axis IMU** | I2C (`0x68`) · `GPIO 21 (SDA)` / `GPIO 22 (SCL)` | Wire default I2C (`21`/`22`) | Continuous acceleration & gyro sampling; free-fall `< 0.45g` + impact `> 2.45g` starts **10s cancellable countdown** |
| **0.96" SSD1306 OLED Display** | I2C (`0x3C`) · `128x64` (`GPIO 21`/`22`) | `SCREEN_ADDRESS = 0x3C` | Displays HR/SpO₂, Wi-Fi/BLE status, `VERIFYING FALL` cancel countdown, & `EMERGENCY SOS BEACON` |
| **Recessed Tactile SOS Button** | `GPIO 25` (Hardware Reference Pinout) | `PIN_SOS_BUTTON = 14` | Active-LOW hardware interrupt (`250ms` debounce); manual SOS bypasses fall wait or cancels false alarms |
| **85dB Piezo Buzzer** | `GPIO 26` (Hardware Reference Pinout) | `PIN_BUZZER = 15` | Non-blocking siren (`g_sirenUntilMs`), countdown chirp, and remote Admin `BUZZ_LOCATE` beacon |
| **Battery Voltage Divider** | `GPIO 34` (ADC1 input) | `PIN_BATTERY_ADC = 34` | Reads `3.7V 320mAh Li-Po` state-of-charge safely via ADC divider |
| **3.7V 320mAh Li-Po + USB-C (`TP4056`)** | `5V` USB-C input → regulated `3.3V` rail | — | Rechargeable pocket-lanyard cell sized strictly to internal pendant enclosure |

> [!NOTE]
> **PCB Pin Mapping Note:** The 3D CAD labels (`PendantExplorer3D.tsx`) and schematic reference specify `GPIO 25` (SOS Button) and `GPIO 26` (Piezo Buzzer). In [`firmware/esp32_carelink_main.ino`](../firmware/esp32_carelink_main.ino#L55-L57), `PIN_SOS_BUTTON` is currently `#define`d to `14` and `PIN_BUZZER` to `15` for breadboard prototyping—update those two `#define` constants to match your soldered breakout before flashing.

---

## 2. 3D CAD Models Inventory (`public/models/`)

11 binary `.glb` assets share a single WebGL `<Canvas>` context via `@react-three/fiber` + `@react-three/drei` `<View>`:

| Asset File | Explorer Mode | Component Identity |
| :--- | :--- | :--- |
| `carelink-emergency-pendant.glb` (+ `.bin`, `.jpg`) | Tab 1 (`Wearable Lanyard`) & Hero Twin | Complete chest lanyard enclosure & status lighting |
| `casing_front_white.glb` | Tab 3 (`Exploded Parts` — lazy-loaded) | Matte front chamfered shell with lanyard anchor |
| `casing_clear.glb` | Tab 3 (`Exploded Parts`) | Optical clear acrylic OLED shield (`PMMA`) |
| `oled_display.glb` | Tab 3 (`Exploded Parts`) | `0.96"` SSD1306 I2C display module |
| `CareLink_SOS_Button.glb` | Tab 3 (`Exploded Parts`) | Recessed coral tactile SOS dome switch |
| `CareLink_ESP32_MAX30102_Assembly.glb` | Tab 3 (`Exploded Parts`) | Dual-core `ESP32-WROOM-32D` + `MAX30102` PPG module |
| `CareLink_MPU6050_Breakout.glb` | Tab 3 (`Exploded Parts`) | `MPU6050` 6-axis IMU breakout board |
| `CareLink_Buzzer.glb` | Tab 3 (`Exploded Parts`) | `85dB` piezo acoustic emitter |
| `CareLink_LiPo_Battery_3V7_320mAh.glb` | Tab 3 (`Exploded Parts`) | `3.7V 320mAh` Li-Po pouch battery |
| `usb_c_board.glb` | Tab 3 (`Exploded Parts`) | USB-C (`TP4056`) Li-Po charger PCB |
| `casing_back_white.glb` | Tab 3 (`Exploded Parts`) | Sealed rear skin-safe shell |

---

## 3. Clinical Safety & Honesty Boundaries

- **Non-Diagnostic Prototype Sensors:** `MAX30102` (`BPM`, $\text{SpO}_2$) and `MPU6050` acceleration/gyro values are **wellness & emergency-triage estimates**, never clinical diagnostic instruments; raw `poor_signal` / `sensor_detached` states are preserved instead of fabricated values.
- **No Mandatory Smartphone:** `ESP32` authenticates straight to MediSync over Wi-Fi HTTPS (`Authorization: Bearer clk_...`); BLE remains strictly optional.
- **Offline Continuity:** Loss of Wi-Fi never disables local fall countdowns, manual SOS buzzer/OLED alerts, or buffered replay upon reconnect.
