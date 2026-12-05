# MediSync CareLink — Hardware & Firmware Integration Guide

**Hardware Target:** CareLink Assist V1 (`ESP32-WROOM-32D`)  
**Power Budget:** `3.7V 320mAh Li-Po` + USB-C charge controller (`TP4056`)  
**3D CAD Explorer:** Saptarshi Adhikari (`public/models/*.glb`, exploded view lazy-loaded on demand)

---

## 1. Reconciled Hardware BOM & Pinout

| ESP32 GPIO / Rail | Connected Module | Function |
| :--- | :--- | :--- |
| `3V3` / `GND` | All I2C sensors & OLED | Regulated 3.3V power rail |
| `GPIO 21` (`SDA`) / `GPIO 22` (`SCL`) | SSD1306 (`0x3C`), MAX30102 (`0x57`), MPU6050 (`0x68`) | Shared I2C bus |
| `GPIO 25` | Tactile SOS Switch | Active-LOW physical SOS button w/ 250ms debounce + fall-cancel tap |
| `GPIO 26` | 85dB Piezo Buzzer | Non-blocking state-machine siren (`BUZZ_LOCATE` & emergency alerts) |
| `GPIO 34` | Voltage Divider ADC | Battery SoC estimate for `3.7V 320mAh` Li-Po cell |
| USB-C (`5V`) | Onboard Charge Board | Recharges `3.7V 320mAh` Li-Po cell |

> **Design Honesty Note:** MAX30102 reflects optical red/IR readings when a finger covers the sensor aperture (`poor_signal` / `sensor_detached` flags avoid fabricated vitals). Prototype fall detection (`MPU6050` free-fall `<0.45g` + impact spike `>2.5g`) triggers a **10-second verification countdown** (`DETECTED -> VERIFYING`) so the wearer can cancel false drops before escalation.

---

## 2. Per-Device Provisioning (`carelink_provisioning.example.h`)

1. Sign in as **Admin** (`Vikram Nair`) in MediSync and open **Admin Device Management**.
2. Click **Register Device & Generate Unique Token** (`CARELINK-ESP32-001` -> patient ID).
3. Copy the one-time raw `clk_...` secret into your local git-ignored `firmware/carelink_provisioning.h` (copied from `firmware/carelink_provisioning.example.h`).
4. Never flash a shared API key or commit `carelink_provisioning.h`.

---

## 3. Offline Buffering & Two-Way Poll Loop

- **Direct Wi-Fi Primary Path:** Firmware connects straight to MediSync HTTPS REST endpoints (`Authorization: Bearer clk_...`) — **no smartphone companion is required**.
- **Offline Queue:** `firmware/esp32_carelink_main.ino` retains up to `16` critical event records and `24` telemetry records with unique `clientEventId` strings; `/api/devices/events` deduplicates retries idempotently.
- **Two-Way Sync:** Periodic `POST /api/devices/heartbeat`, `GET /api/devices/config` (threshold updates without PHI), `GET /api/devices/commands`, and `POST /api/devices/commands/acknowledge`.
