import type { ThreeControllerActions } from '@/components/three/CareLinkThreeProvider';

export interface DemoRuntimeApi {
  signal: AbortSignal;
  three: ThreeControllerActions;
  getCurrentPath: () => string;
  navigateTo: (path: string) => Promise<void>;
  waitMs: (ms: number) => Promise<void>;
  setActionLabel: (label: string) => void;
  moveToTarget: (targetId: string, label?: string) => Promise<HTMLElement | null>;
  clickTarget: (targetId: string, label?: string) => Promise<boolean>;
  scrollToTarget: (targetId: string, label?: string) => Promise<boolean>;
  scrollByY: (deltaY: number, label?: string) => Promise<void>;
  scrollToTop: (label?: string) => Promise<void>;
  fillInput: (targetId: string, value: string, label?: string) => Promise<boolean>;
}

export interface DemoStep {
  id: string;
  act: string;
  title: string;
  route: string;
  estimatedMs: number;
  narration: string;
  execute: (api: DemoRuntimeApi) => Promise<void>;
}

export const DEMO_SCRIPT_STEPS: DemoStep[] = [
  // ============================================================================
  // ACT 1 — EXECUTIVE OVERVIEW & PROBLEM CONTEXT (/ — ~25 sec)
  // ============================================================================
  {
    id: 'act1-welcome',
    act: 'Act 1 · Overview',
    title: 'Care Within Reach · 3D Wearable Intro',
    route: '/',
    estimatedMs: 8500,
    narration:
      'Welcome to MediSync CareLink — Care Within Reach. Built by Navneel Dutta and Saptarshi Adhikari for Design for Bharat twenty twenty-seven, it pairs a Wi-Fi ESP32 wearable pendant with an Ayushman Bharat A-B-D-M health vault.',
    execute: async (api) => {
      await api.scrollToTop('MediSync CareLink Overview');
      await api.moveToTarget('hero-card', 'Inspecting 3D CareLink Pendant...');
      api.three.orbitRotate(0.65);
      await api.waitMs(1400);
      await api.clickTarget('hero-sos-btn', 'Previewing SOS Halo...');
      api.three.zoomIn();
      await api.waitMs(1600);
      await api.clickTarget('hero-standby-btn', 'Returning to Standby...');
      api.three.zoomOut();
    },
  },
  {
    id: 'act1-problem-stats',
    act: 'Act 1 · Overview',
    title: 'Golden-Hour Problem & Live Wire',
    route: '/',
    estimatedMs: 9500,
    narration:
      'Below the Live Medical Wire, India faces 153 million seniors by 2026, 68 percent missing ER medication history during trauma, and a 4.2 times rural specialist gap.',
    execute: async (api) => {
      await api.scrollToTarget('live-medical-wire', 'Inspecting Live Medical Wire...');
      await api.waitMs(1500);
      await api.scrollToTarget('need-stats', 'Reviewing Golden-Hour Metrics...');
      await api.waitMs(1800);
    },
  },
  {
    id: 'act1-radar-and-wifi',
    act: 'Act 1 · Overview',
    title: 'Biosurveillance Radar & Hardware Launch',
    route: '/',
    estimatedMs: 7000,
    narration:
      'Unlike phone-reliant fitness bands, CareLink connects directly over Wi-Fi without needing a smartphone. Let us inspect the 3D hardware.',
    execute: async (api) => {
      await api.clickTarget('radar-open-btn', 'Opening Biosurveillance Radar...');
      await api.waitMs(1700);
      await api.clickTarget('radar-close-btn', 'Closing Radar...');
      await api.waitMs(400);
      await api.clickTarget('nav-card-hardware', 'Entering /hardware 3D Explorer...');
    },
  },

  // ============================================================================
  // ACT 2 — CARELINK HARDWARE PARTS & 10-PART CAD BOM (/hardware — ~80 sec)
  // ============================================================================
  {
    id: 'act2-exploded-launch',
    act: 'Act 2 · Hardware & CAD BOM',
    title: 'Orbit Chassis & 10-Part Exploded CAD',
    route: '/hardware',
    estimatedMs: 11000,
    narration:
      'Inside the Hardware CAD Workbench, Saptarshi Adhikari modeled the wearable chassis with exterior hotspots and a lazy-loaded 10-part exploded assembly.',
    execute: async (api) => {
      await api.clickTarget('cad-tab-device', 'Switching to Exterior Inspection...');
      api.three.orbitRotate(0.75);
      await api.waitMs(1800);
      await api.scrollToTarget('cad-explorer', 'Centering CAD Viewport...');
      await api.clickTarget('cad-tab-parts', 'Launching 10-Part Exploded CAD...');
      api.three.triggerExplodedView(0.86);
      await api.waitMs(1600);
    },
  },
  {
    id: 'act2-esp32',
    act: 'Act 2 · Hardware & CAD BOM',
    title: 'ESP32-WROOM-32D Dual-Core MCU',
    route: '/hardware',
    estimatedMs: 13000,
    narration:
      'At the heart sits the ESP32-WROOM-32D microcontroller. It manages sensor fusion, local offline ring buffering, optional BLE companion support, and direct Wi-Fi HTTPS telemetry.',
    execute: async (api) => {
      await api.clickTarget('cad-part-esp32', 'Zooming on ESP32-WROOM-32D...');
      api.three.focusPart('esp32');
      await api.waitMs(2400);
      await api.moveToTarget('cad-detail-card', 'Inspecting ESP32 Firmware Specs...');
    },
  },
  {
    id: 'act2-max30102',
    act: 'Act 2 · Hardware & CAD BOM',
    title: 'MAX30102 Optical PPG Sensor',
    route: '/hardware',
    estimatedMs: 12000,
    narration:
      'Next is the MAX30102 optical pulse oximeter and heart-rate sensor. It estimates beats per minute and blood oxygen S-P-O-2 using red and infrared light, clearly bounded as wellness telemetry.',
    execute: async (api) => {
      await api.clickTarget('cad-part-max', 'Zooming on MAX30102 Sensor...');
      api.three.focusPart('max');
      await api.waitMs(2400);
    },
  },
  {
    id: 'act2-mpu6050',
    act: 'Act 2 · Hardware & CAD BOM',
    title: 'MPU6050 6-Axis IMU Fall Detector',
    route: '/hardware',
    estimatedMs: 11000,
    narration:
      'Beside it, the MPU6050 6-axis accelerometer and gyroscope tracks free-fall and impact spikes, triggering a local 10-second verification window to cancel false alarms safely.',
    execute: async (api) => {
      await api.clickTarget('cad-part-mpu', 'Zooming on MPU6050 IMU...');
      api.three.focusPart('mpu');
      await api.waitMs(2200);
    },
  },
  {
    id: 'act2-oled-buzzer',
    act: 'Act 2 · Hardware & CAD BOM',
    title: '0.96" I2C OLED & 85dB Piezo Buzzer',
    route: '/hardware',
    estimatedMs: 12000,
    narration:
      'Up front, a sunlight-readable 0.96-inch O-L-E-D screen displays pulse, blood oxygen, and Wi-Fi status beside an 85-decibel piezo buzzer that sounds immediate local alerts even during outages.',
    execute: async (api) => {
      await api.clickTarget('cad-part-oled', 'Zooming on 0.96" I2C OLED...');
      api.three.focusPart('oled');
      await api.waitMs(2400);
      await api.clickTarget('cad-part-speaker', 'Zooming on 85dB Piezo Buzzer...');
      api.three.focusPart('speaker');
    },
  },
  {
    id: 'act2-sos-battery',
    act: 'Act 2 · Hardware & CAD BOM',
    title: 'Tactile SOS, 320mAh Li-Po & USB-C',
    route: '/hardware',
    estimatedMs: 12000,
    narration:
      'A recessed tactile SOS button isolates manual emergencies from fall checks, powered by a rechargeable 3.7-volt 320-milliamp-hour Li-Po battery with USB-C regulation.',
    execute: async (api) => {
      await api.clickTarget('cad-part-sos', 'Zooming on Tactile SOS Switch...');
      api.three.focusPart('sos');
      await api.waitMs(2100);
      await api.clickTarget('cad-part-battery', 'Inspecting 3.7V 320mAh Li-Po...');
      api.three.focusPart('battery');
      await api.waitMs(1800);
      await api.clickTarget('cad-part-usbc', 'Inspecting USB-C Charge Board...');
      api.three.focusPart('usbc');
    },
  },
  {
    id: 'act2-sos-fall-sim',
    act: 'Act 2 · Hardware & CAD BOM',
    title: 'Simulated SOS/Fall & Camera Zoom Out',
    route: '/hardware',
    estimatedMs: 9000,
    narration:
      'Testing SOS and Fall toggles switches live 3D alert states cleanly. Now let us zoom out and trace the cloud integration.',
    execute: async (api) => {
      api.three.zoomOut();
      await api.clickTarget('hw-sos-btn', 'Triggering Hardware Test SOS...');
      await api.waitMs(1400);
      await api.clickTarget('hw-fall-btn', 'Triggering Hardware Test Fall...');
      await api.waitMs(1400);
      await api.clickTarget('hw-standby-btn', 'Resetting Pendant Standby...');
      await api.clickTarget('nav-architecture', 'Opening 4-Layer Architecture...');
    },
  },

  // ============================================================================
  // ACT 3 — DIRECT ESP32-TO-DATABASE API & AUTH (/architecture + /admin/devices — ~60s)
  // ============================================================================
  {
    id: 'act3-arch-pipeline',
    act: 'Act 3 · Direct ESP32 API',
    title: '4-Layer Pipeline & Offline Ring Buffer',
    route: '/architecture',
    estimatedMs: 16000,
    narration:
      'CareLink follows a phone-free pipeline: ESP32 over direct Wi-Fi HTTPS into Next.js APIs—telemetry, events, heartbeat, config, and commands—backed by Firestore with idempotent deduplication.',
    execute: async (api) => {
      await api.scrollToTarget('arch-layers', 'Inspecting 4 System Layers...');
      await api.waitMs(2000);
      await api.scrollToTarget('arch-transport', 'Reviewing Direct HTTPS & Ring Buffer...');
      await api.waitMs(2200);
    },
  },
  {
    id: 'act3-arch-context',
    act: 'Act 3 · Direct ESP32 API',
    title: 'Specs Dossier & Medical Context Lookup',
    route: '/architecture',
    estimatedMs: 14000,
    narration:
      'When an emergency hits Firebase, the server retrieves allergies, contacts, and stents for responders without ever storing full patient history inside the ESP32.',
    execute: async (api) => {
      await api.clickTarget('arch-dossier-btn', 'Previewing Full BOM Dossier...');
      await api.waitMs(1600);
      await api.clickTarget('dossier-close-btn', 'Closing Dossier...');
      await api.scrollToTarget('arch-reality-check', 'Checking Field Reality Safeguards...');
      await api.waitMs(1600);
      await api.clickTarget('nav-admin-devices', 'Opening Section 30 Admin Registry...');
    },
  },
  {
    id: 'act3-admin-provision',
    act: 'Act 3 · Direct ESP32 API',
    title: 'Bind CARELINK-ESP32-001 to Patient MS1024',
    route: '/admin/devices',
    estimatedMs: 15000,
    narration:
      'In Section 30 Admin Device Management, we register CARELINK-ESP32-001 directly to patient M-S-1-0-2-4 and issue a unique per-device credential.',
    execute: async (api) => {
      await api.fillInput('adm-dev-id', 'CARELINK-ESP32-001', 'Entering CARELINK-ESP32-001...');
      await api.fillInput('adm-pat-id', 'MS1024', 'Binding to Patient MS1024...');
      await api.clickTarget('adm-submit-btn', 'Generating CSPRNG Bearer Token...');
      await api.waitMs(1400);
    },
  },
  {
    id: 'act3-admin-security',
    act: 'Act 3 · Direct ESP32 API',
    title: 'One-Time Hash, Rotation & Auth Audit Logs',
    route: '/admin/devices',
    estimatedMs: 15000,
    narration:
      'The c-l-k Bearer secret appears only once for ESP32 NVS provisioning. Servers store only HMAC-SHA256 hashes, supporting instant key rotation, HTTP 403 revocation, and audit logs.',
    execute: async (api) => {
      await api.moveToTarget('adm-secret-panel', 'Inspecting One-Time Token...');
      await api.waitMs(1800);
      await api.scrollToTarget('adm-registry-list', 'Inspecting Fleet & Revoke Controls...');
      await api.waitMs(1600);
      await api.scrollToTarget('adm-auth-logs', 'Checking Auth Audit Trail...');
      await api.waitMs(1400);
      await api.clickTarget('nav-link-/care-in-practice', 'Launching 8-Stage Care Tour...');
    },
  },

  // ============================================================================
  // ACT 4 — SYSTEMATIC 8-STAGE CARE TOUR (/care-in-practice/* — ~30s)
  // ============================================================================
  {
    id: 'act4-stage-01',
    act: 'Act 4 · 8-Stage Care Tour',
    title: 'Stage 01 · Standby Chest Wear',
    route: '/care-in-practice/01-standby',
    estimatedMs: 3600,
    narration: 'Stage 1: Continuous low-power chest wear monitors baseline vitals.',
    execute: async (api) => {
      await api.clickTarget('tour-stage-01-standby', 'Stage 01: Standby...');
      await api.moveToTarget('tour-stage-card', 'Baseline monitoring...');
    },
  },
  {
    id: 'act4-stage-02',
    act: 'Act 4 · 8-Stage Care Tour',
    title: 'Stage 02 · One-Press SOS',
    route: '/care-in-practice/02-one-press-sos',
    estimatedMs: 3800,
    narration: 'Stage 2: One-press tactile SOS dispatches Wi-Fi alerts in under 1.2 seconds.',
    execute: async (api) => {
      await api.clickTarget('tour-stage-02-one-press-sos', 'Stage 02: One-Press SOS...');
    },
  },
  {
    id: 'act4-stage-03',
    act: 'Act 4 · 8-Stage Care Tour',
    title: 'Stage 03 · 10s Fall Verification',
    route: '/care-in-practice/03-fall-check',
    estimatedMs: 3800,
    narration: 'Stage 3: MPU6050 impact check gives a 10-second gentle cancel window.',
    execute: async (api) => {
      await api.clickTarget('tour-stage-03-fall-check', 'Stage 03: Fall Check...');
    },
  },
  {
    id: 'act4-stage-04',
    act: 'Act 4 · 8-Stage Care Tour',
    title: 'Stage 04 · Family Caregiver Alert',
    route: '/care-in-practice/04-family-notify',
    estimatedMs: 3800,
    narration: 'Stage 4: Family caregivers receive synchronized dashboard cards and acknowledge.',
    execute: async (api) => {
      await api.clickTarget('tour-stage-04-family-notify', 'Stage 04: Family Notify...');
    },
  },
  {
    id: 'act4-stage-05',
    act: 'Act 4 · 8-Stage Care Tour',
    title: 'Stage 05 · Trilingual Voice Prompts',
    route: '/care-in-practice/05-voice-assist',
    estimatedMs: 3800,
    narration: 'Stage 5: Calm spoken medication guidance plays in English, Hindi, and Bengali.',
    execute: async (api) => {
      await api.clickTarget('tour-stage-05-voice-assist', 'Stage 05: Voice Assist...');
    },
  },
  {
    id: 'act4-stage-06',
    act: 'Act 4 · 8-Stage Care Tour',
    title: 'Stage 06 · Rural ASHA Offline Queue',
    route: '/care-in-practice/06-offline-queue',
    estimatedMs: 3700,
    narration: 'Stage 6: Rural ASHA kiosks queue records offline when network signal drops.',
    execute: async (api) => {
      await api.clickTarget('tour-stage-06-offline-queue', 'Stage 06: Offline Queue...');
    },
  },
  {
    id: 'act4-stage-07',
    act: 'Act 4 · 8-Stage Care Tour',
    title: 'Stage 07 · Battery-Free Revocable QR',
    route: '/care-in-practice/07-battery-free-qr',
    estimatedMs: 3700,
    narration: 'Stage 7: Laser-etched revocable QR stays scannable with zero battery.',
    execute: async (api) => {
      await api.clickTarget('tour-stage-07-battery-free-qr', 'Stage 07: Battery-Free QR...');
    },
  },
  {
    id: 'act4-stage-08',
    act: 'Act 4 · 8-Stage Care Tour',
    title: 'Stage 08 · Hospital ER Break-Glass',
    route: '/care-in-practice/08-er-break-glass',
    estimatedMs: 3800,
    narration: 'Stage 8: Emergency doctors unlock logged FHIR allergy warnings under 8.4 seconds.',
    execute: async (api) => {
      await api.clickTarget('tour-stage-08-er-break-glass', 'Stage 08: ER Break-Glass...');
      await api.waitMs(600);
      await api.clickTarget('nav-link-/simulation', 'Opening Live Simulation Console...');
    },
  },

  // ============================================================================
  // ACT 5 — SIMULATION & CLINICAL WORKSPACES (~40s)
  // ============================================================================
  {
    id: 'act5-simulation',
    act: 'Act 5 · Workspaces',
    title: 'Tri-Pane Synchronized Care Circle',
    route: '/simulation',
    estimatedMs: 8000,
    narration:
      'On our synchronized simulation page, triggering Suspected Fall and Manual SOS updates the Pendant, 1.1-second Caregiver Feed, and ER Intake side by side.',
    execute: async (api) => {
      await api.clickTarget('sim-scenario-suspected-fall', 'Simulating Suspected Fall...');
      await api.waitMs(1400);
      await api.clickTarget('sim-scenario-manual-sos', 'Simulating Manual SOS...');
      await api.moveToTarget('sim-tri-pane', 'Comparing Aligned Dashboards...');
      await api.waitMs(1200);
      await api.clickTarget('ws-link-/vault', 'Opening Citizen Health Vault...');
    },
  },
  {
    id: 'act5-vault',
    act: 'Act 5 · Workspaces',
    title: 'Citizen Vault, AAA Contrast & QR Flip',
    route: '/vault',
    estimatedMs: 9000,
    narration:
      'Inside Patient Vault, seniors toggle Assistive Mode, AAA high contrast, trilingual English-Hindi-Bengali guidance, and flip their zero-battery revocable Q-R emergency badge.',
    execute: async (api) => {
      await api.clickTarget('assistive-mode-toggle', 'Toggling Assistive Mode...');
      await api.waitMs(800);
      await api.clickTarget('assistive-contrast-toggle', 'Testing AAA High Contrast...');
      await api.waitMs(900);
      await api.clickTarget('assistive-contrast-toggle', 'Restoring Botanical Palette...');
      await api.clickTarget('vault-tab-2', 'Opening Emergency QR Tab...');
      await api.waitMs(500);
      await api.clickTarget('qr-flip-card', 'Flipping Revocable QR Badge...');
      await api.waitMs(900);
      await api.clickTarget('qr-flip-card', 'Showing Scannable QR Front...');
    },
  },
  {
    id: 'act5-voice-asr',
    act: 'Act 5 · Workspaces',
    title: 'Indian-English Voice SOS Command (Whisper ASR)',
    route: '/vault',
    estimatedMs: 8000,
    narration:
      'Patients can also speak emergencies hands-free using Voice SOS, powered by Indian-accented Whisper Svarah speech recognition, kept cleanly separate from our Indian-English narrator voice.',
    execute: async (api) => {
      await api.clickTarget('voice-cmd-btn', 'Opening Voice SOS Command Console...');
      await api.waitMs(700);
      await api.clickTarget('voice-sample-0', 'Parsing Indian-English SOS Command...');
      await api.waitMs(1400);
      await api.moveToTarget('voice-parsed-card', 'Verified CRITICAL SOS Intent...');
      await api.waitMs(900);
      await api.clickTarget('voice-cmd-close', 'Closing Voice Command Modal...');
      await api.clickTarget('ws-link-/caregiver', 'Opening Caregiver Desk...');
    },
  },
  {
    id: 'act5-caregiver',
    act: 'Act 5 · Workspaces',
    title: 'Caregiver Command & Reassurance Chime',
    route: '/caregiver',
    estimatedMs: 6500,
    narration:
      'Caregivers review scoped medical consents, acknowledge live hardware alerts cleanly, and dispatch a spoken reassurance chime back to the pendant.',
    execute: async (api) => {
      await api.clickTarget('cg-voice-btn', 'Sending Voice Reassurance Chime...');
      await api.waitMs(900);
      await api.clickTarget('cg-ack-btn', 'Acknowledging Active Hardware Alert...');
      await api.waitMs(800);
      await api.clickTarget('ws-link-/er-triage', 'Opening ER Trauma Terminal...');
    },
  },
  {
    id: 'act5-er-triage',
    act: 'Act 5 · Workspaces',
    title: 'Hospital ER Triage & Break-Glass Audit',
    route: '/er-triage',
    estimatedMs: 6500,
    narration:
      'In E-R Triage, physicians resolve critical Penicillin anaphylaxis, L-A-D cardiac stents, and real-time Break-Glass audit trails under H-L-7 F-H-I-R in seconds.',
    execute: async (api) => {
      await api.fillInput('er-search-input', 'MS-IND-89421', 'Querying ID MS-IND-89421...');
      await api.clickTarget('er-search-btn', 'Retrieving Emergency FHIR Vault...');
      await api.waitMs(800);
      await api.scrollToTarget('er-overview-banner', 'Inspecting Trauma Alert Banner...');
      await api.waitMs(800);
      await api.clickTarget('ws-link-/asha', 'Opening ASHA Rural Kiosk...');
    },
  },
  {
    id: 'act5-asha-closing',
    act: 'Act 5 · Workspaces',
    title: 'ASHA Offline Kiosk & Summary',
    route: '/asha',
    estimatedMs: 7000,
    narration:
      'Finally, rural ASHA camps queue citizen enrollments safely offline for auto-sync. Returning home — MediSync CareLink brings emergency care within reach.',
    execute: async (api) => {
      await api.scrollToTarget('asha-offline-manager', 'Inspecting IndexedDB Offline Queue...');
      await api.waitMs(1200);
      await api.scrollToTarget('asha-enroll-form', 'Inspecting Camp Citizen Form...');
      await api.waitMs(1100);
      await api.clickTarget('nav-link-/', 'Returning to Executive Overview...');
      await api.scrollToTop('Demo Tour Complete');
    },
  },
];

export const TOTAL_ESTIMATED_DEMO_MS = DEMO_SCRIPT_STEPS.reduce(
  (sum, s) => sum + s.estimatedMs,
  0
);
