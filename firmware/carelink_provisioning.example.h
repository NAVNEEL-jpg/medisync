// Copy this template to carelink_provisioning.h before compiling in Arduino IDE.
// NEVER commit carelink_provisioning.h or real device tokens to Git.

#pragma once

#define CARELINK_WIFI_SSID      "YOUR_2_4GHZ_WIFI_SSID"
#define CARELINK_WIFI_PASSWORD  "YOUR_WIFI_PASSWORD"
#define CARELINK_API_BASE_URL   "https://your-medisync-domain.vercel.app"
#define CARELINK_DEVICE_ID      "CARELINK-ESP32-001"
#define CARELINK_PATIENT_ID     "MS1024"

// Generated once in MediSync Admin -> Device Management during provisioning.
#define CARELINK_BEARER_TOKEN   "REPLACE_WITH_ONE_TIME_CLK_TOKEN"
