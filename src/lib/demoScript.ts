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

export type DemoSpeakerId = 'adam' | 'bella';

export interface DemoStep {
  id: string;
  act: string;
  title: string;
  route: string;
  speaker: DemoSpeakerId;
  estimatedMs: number;
  /** Clean spelling displayed in the compact subtitle pill (Navneel Dutta, Saptarshi Adhikari) */
  subtitleText: string;
  /** Phonetic pronunciation string sent to Kokoro-82M / browser TTS */
  spokenText: string;
  execute: (api: DemoRuntimeApi) => Promise<void>;
}

export const DEMO_SCRIPT_STEPS: DemoStep[] = [
  // ============================================================================
  // ACT 1 — WELCOME & REAL-WORLD PROBLEM (/ — 56 sec · 4 steps)
  // ============================================================================
  {
    id: 'act1-welcome',
    act: 'Act 1 · Overview',
    title: 'Welcome & CareLink Vision',
    route: '/',
    speaker: 'bella',
    estimatedMs: 14000,
    subtitleText:
      'Welcome to MediSync CareLink — built by Navneel Dutta & Saptarshi Adhikari for Design for Bharat 2027.',
    spokenText:
      'Welcome everyone! Today we are exploring MediSync CareLink — Care Within Reach. Built by Naw-bho-neel Dawt-to and Shawp-tor-shee O-dhee-ka-ree for Design for Bharat twenty twenty-seven, it brings emergency health continuity together with a wearable pendant.',
    execute: async (api) => {
      await api.scrollToTop('Welcome to MediSync CareLink');
      await api.moveToTarget('hero-card', 'Inspecting 3D CareLink Pendant...');
      api.three.orbitRotate(0.75);
      await api.waitMs(1500);
    },
  },
  {
    id: 'act1-live-wire-stats',
    act: 'Act 1 · Overview',
    title: 'Golden-Hour Problem & Rural Context',
    route: '/',
    speaker: 'adam',
    estimatedMs: 15000,
    subtitleText:
      'India faces 153M seniors, 1 in 3 annual falls, 68% missing ER medication history, and a 4.2x specialist gap.',
    spokenText:
      'Exactly, Bella. And scrolling right past our Live Medical Wire shows why it matters on the ground: India is approaching one hundred and fifty-three million seniors, one in three experiences a fall each year, sixty-eight percent reach trauma rooms missing medication records, and rural clinics face a four-point-two times specialist shortage.',
    execute: async (api) => {
      await api.scrollToTarget('live-medical-wire', 'Scanning Live Medical Wire...');
      await api.waitMs(1300);
      await api.scrollToTarget('need-stats', 'Reviewing Golden-Hour Metrics...');
      await api.waitMs(1600);
    },
  },
  {
    id: 'act1-radar',
    act: 'Act 1 · Overview',
    title: 'Biosurveillance Radar & Direct Connectivity',
    route: '/',
    speaker: 'bella',
    estimatedMs: 13000,
    subtitleText:
      'Biosurveillance Radar streams clinical alerts, while CareLink connects over Wi-Fi without needing a smartphone.',
    spokenText:
      'Notice the Biosurveillance Radar right below—pulling live public health advisories for clinicians and ASHA camps. Now Adam, what stops an emergency alert if an older adult drops or forgets their smartphone?',
    execute: async (api) => {
      await api.clickTarget('radar-open-btn', 'Opening Biosurveillance Radar...');
      await api.waitMs(1600);
      await api.clickTarget('radar-close-btn', 'Closing Radar Modal...');
    },
  },
  {
    id: 'act1-hero-states',
    act: 'Act 1 · Overview',
    title: 'Hero 3D Alert States & Hardware Launch',
    route: '/',
    speaker: 'adam',
    estimatedMs: 14000,
    subtitleText:
      'Direct Wi-Fi keeps the pendant autonomous across Standby, SOS, and Fall states before entering 3D CAD.',
    spokenText:
      'Great question — the phone is completely optional because CareLink talks over Wi-Fi on its own. Look at Standby, SOS, and Fall halos right on our hero twin, and now let us take a closer look inside the hardware engineering.',
    execute: async (api) => {
      await api.scrollToTarget('hero-card', 'Scrolling Back to 3D Twin...');
      await api.clickTarget('hero-sos-btn', 'Previewing SOS Halo...');
      api.three.zoomIn();
      await api.waitMs(1200);
      await api.clickTarget('hero-fall-btn', 'Previewing Fall Detection...');
      await api.waitMs(1200);
      await api.clickTarget('hero-standby-btn', 'Restoring Standby...');
      api.three.zoomOut();
      await api.clickTarget('nav-card-hardware', 'Opening /hardware Workbench...');
    },
  },

  // ============================================================================
  // ACT 2 — 3D CARELINK HARDWARE PARTS & EXPLODED CAD BOM (/hardware — 145 sec · 11 steps)
  // ============================================================================
  {
    id: 'act2-pendant-orbit',
    act: 'Act 2 · Hardware BOM',
    title: 'Wearable Lanyard & Exterior CAD',
    route: '/hardware',
    speaker: 'bella',
    estimatedMs: 12000,
    subtitleText:
      'Saptarshi Adhikari modeled the chest lanyard chassis cleanly before we unpack the internal electronics.',
    spokenText:
      'Here in the CAD workbench, Shawp-tor-shee O-dhee-ka-ree modelled a light chamfered shell worn comfortably on a lanyard. Adam, walk us through what actually sits inside this pendant.',
    execute: async (api) => {
      await api.scrollToTarget('cad-explorer', 'Centering CAD Workbench...');
      await api.clickTarget('cad-tab-wearable', 'Checking Lanyard Fit...');
      await api.waitMs(1000);
      await api.clickTarget('cad-tab-device', 'Orbiting Exterior Shell...');
      api.three.orbitRotate(0.85);
      await api.waitMs(1400);
    },
  },
  {
    id: 'act2-exploded-launch',
    act: 'Act 2 · Hardware BOM',
    title: 'Launching 10-Part Exploded CAD',
    route: '/hardware',
    speaker: 'adam',
    estimatedMs: 11000,
    subtitleText:
      'Switching to lazy-loaded 10-Part Exploded CAD separates the protective shells from every internal sensor.',
    spokenText:
      'Gladly — let us open up the lazy-loaded ten-part exploded CAD assembly. Watch how the matte front shell and optical shield lift cleanly apart so we can inspect each module one by one.',
    execute: async (api) => {
      await api.clickTarget('cad-tab-parts', 'Launching Exploded CAD...');
      api.three.triggerExplodedView(0.86);
      await api.waitMs(1300);
      await api.clickTarget('cad-part-front_shell', 'Inspecting Outer Shell...');
      api.three.focusPart('front_shell');
    },
  },
  {
    id: 'act2-esp32-core',
    act: 'Act 2 · Hardware BOM',
    title: 'ESP32-WROOM-32D Dual-Core MCU',
    route: '/hardware',
    speaker: 'adam',
    estimatedMs: 16000,
    subtitleText:
      'ESP32-WROOM-32D handles dual-core sensor fusion, direct Wi-Fi HTTPS, optional BLE, and NVS/SPIFFS ring buffering.',
    spokenText:
      'First at the core sits the E-S-P thirty-two WROOM thirty-two-D dual-core microcontroller. It drives our direct Wi-Fi H-T-T-P-S client, keeps Bluetooth Low Energy optional rather than mandatory, and buffers offline emergency packets safely inside local non-volatile flash memory.',
    execute: async (api) => {
      await api.clickTarget('cad-part-esp32', 'Zooming on ESP32-WROOM-32D...');
      api.three.focusPart('esp32');
      await api.waitMs(2200);
      await api.moveToTarget('cad-detail-card', 'Inspecting ESP32 Spec Card...');
    },
  },
  {
    id: 'act2-max30102',
    act: 'Act 2 · Hardware BOM',
    title: 'MAX30102 Optical PPG Sensor',
    route: '/hardware',
    speaker: 'adam',
    estimatedMs: 16000,
    subtitleText:
      'MAX30102 estimates BPM and SpO₂ via red/IR light with perfusion filtering (wellness telemetry, not diagnostic).',
    spokenText:
      'Next is the MAX30102 optical heart-rate and pulse oximeter. Using red and infrared light with signal-quality filtering, it estimates pulse and oxygen saturation — and we explicitly frame this as wellness telemetry so emergency doctors verify clinically.',
    execute: async (api) => {
      await api.clickTarget('cad-part-max', 'Zooming on MAX30102 Sensor...');
      api.three.focusPart('max');
      await api.waitMs(2300);
      await api.moveToTarget('cad-detail-card', 'Checking PPG Filtering Specs...');
    },
  },
  {
    id: 'act2-mpu6050',
    act: 'Act 2 · Hardware BOM',
    title: 'MPU6050 6-Axis IMU Fall Detector',
    route: '/hardware',
    speaker: 'adam',
    estimatedMs: 15000,
    subtitleText:
      'MPU6050 6-axis IMU detects sudden impact spikes and starts a local 10-second false-alarm cancel countdown.',
    spokenText:
      'Beside it sits the M-P-U sixty-fifty six-axis accelerometer and gyroscope. When it detects sudden free-fall and impact spikes, firmware kicks off a calm ten-second local cancellation countdown right on the wearable before troubling anyone.',
    execute: async (api) => {
      await api.clickTarget('cad-part-mpu', 'Zooming on MPU6050 6-Axis IMU...');
      api.three.focusPart('mpu');
      await api.waitMs(2300);
    },
  },
  {
    id: 'act2-oled',
    act: 'Act 2 · Hardware BOM',
    title: '0.96" I2C OLED Status Display',
    route: '/hardware',
    speaker: 'bella',
    estimatedMs: 13000,
    subtitleText:
      '0.96" I2C OLED gives elderly wearers clear visual BPM, SpO₂, Wi-Fi state, and instant SOS confirmation.',
    spokenText:
      'I love that thoughtfulness on the user experience too — up front, this crisp zero-point-nine-six inch I-two-C OLED lets an older parent check their pulse, Wi-Fi state, and immediate SOS confirmation without squinting at a phone.',
    execute: async (api) => {
      await api.clickTarget('cad-part-oled', 'Zooming on 0.96" I2C OLED...');
      api.three.focusPart('oled');
      await api.waitMs(2100);
    },
  },
  {
    id: 'act2-buzzer',
    act: 'Act 2 · Hardware BOM',
    title: '85dB Local Piezo Buzzer',
    route: '/hardware',
    speaker: 'adam',
    estimatedMs: 12000,
    subtitleText:
      '85dB Piezo Buzzer delivers immediate local SOS audio, fall-countdown ticks, and network alerts.',
    spokenText:
      'And paired right beside that screen is an eighty-five decibel piezo buzzer. It chimes for fall-countdown alerts, SOS confirmation, and connectivity warnings so nearby neighbours hear right away even during an outage.',
    execute: async (api) => {
      await api.clickTarget('cad-part-speaker', 'Zooming on 85dB Piezo Buzzer...');
      api.three.focusPart('speaker');
      await api.waitMs(2000);
    },
  },
  {
    id: 'act2-sos-button',
    act: 'Act 2 · Hardware BOM',
    title: 'Dedicated Physical SOS Interrupt Button',
    route: '/hardware',
    speaker: 'bella',
    estimatedMs: 13000,
    subtitleText:
      'Recessed tactile SOS button runs on a dedicated hardware interrupt, strictly separate from automatic fall detection.',
    spokenText:
      'What really helps in practice is separating triggers: this tactile SOS switch fires on a dedicated hardware interrupt, letting conscious users facing chest pain or dizziness trigger instant help cleanly apart from fall detection.',
    execute: async (api) => {
      await api.clickTarget('cad-part-sos', 'Zooming on Physical SOS Button...');
      api.three.focusPart('sos');
      await api.waitMs(2100);
    },
  },
  {
    id: 'act2-power-usbc',
    act: 'Act 2 · Hardware BOM',
    title: '3.7V 320mAh Li-Po & USB-C Charging Board',
    route: '/hardware',
    speaker: 'adam',
    estimatedMs: 13000,
    subtitleText:
      'Rechargeable 3.7V 320mAh Li-Po battery and regulated USB-C board fit inside the sealed cavity.',
    spokenText:
      'Driving everything is a rechargeable three-point-seven volt, three hundred and twenty milliamp-hour Li-Po cell paired with a USB-C regulation board, tucked neatly into Shawp-tor-shee O-dhee-ka-ree’s rear casing cavity.',
    execute: async (api) => {
      await api.clickTarget('cad-part-battery', 'Inspecting 3.7V 320mAh Li-Po...');
      api.three.focusPart('battery');
      await api.waitMs(1500);
      await api.clickTarget('cad-part-usbc', 'Inspecting USB-C Charge Board...');
      api.three.focusPart('usbc');
      await api.waitMs(1500);
    },
  },
  {
    id: 'act2-cad-sos-fall',
    act: 'Act 2 · Hardware BOM',
    title: 'Simulated SOS & Fall Alert States',
    route: '/hardware',
    speaker: 'adam',
    estimatedMs: 12000,
    subtitleText:
      'Triggering Test SOS and Test Fall previews the live 3D alert states cleanly on the hardware twin.',
    spokenText:
      'Now let us test the live state toggles. Tapping Simulated SOS and Simulated Fall drives immediate visual alerts on the three-D pendant so teams can inspect behavior safely.',
    execute: async (api) => {
      await api.clickTarget('hw-sos-btn', 'Triggering Simulated SOS...');
      await api.waitMs(1400);
      await api.clickTarget('hw-fall-btn', 'Triggering Simulated Fall...');
      await api.waitMs(1400);
    },
  },
  {
    id: 'act2-zoom-out',
    act: 'Act 2 · Hardware BOM',
    title: 'Zooming Out to Cloud Architecture',
    route: '/hardware',
    speaker: 'bella',
    estimatedMs: 12000,
    subtitleText:
      'Zooming back out before tracing the direct ESP32-to-Firebase REST protocol.',
    spokenText:
      'Once that button gets pressed in a real home emergency, how does the ESP32 reach our cloud safely? Let us zoom back out and check the architecture.',
    execute: async (api) => {
      api.three.zoomOut();
      await api.clickTarget('hw-standby-btn', 'Resetting Standby...');
      await api.waitMs(900);
      await api.clickTarget('nav-architecture', 'Opening /architecture...');
    },
  },

  // ============================================================================
  // ACT 3 — DIRECT ESP32-TO-FIREBASE REST API & SECTION 30 SECURITY (/architecture + /admin/devices — 114 sec · 9 steps)
  // ============================================================================
  {
    id: 'act3-4layer-overview',
    act: 'Act 3 · Direct ESP32 API',
    title: '4-Layer Architecture · Phone Optional',
    route: '/architecture',
    speaker: 'adam',
    estimatedMs: 14000,
    subtitleText:
      'Direct Wi-Fi HTTPS (ESP32 → Next.js REST API → Firebase Firestore) makes any smartphone optional.',
    spokenText:
      'Here is why we avoided fragile Bluetooth-only links: in our four-layer architecture, the ESP32 posts straight over Wi-Fi H-T-T-P-S into Next.js APIs and Firebase Firestore, keeping the smartphone strictly optional.',
    execute: async (api) => {
      await api.scrollToTarget('arch-layers', 'Scanning 4 System Layers...');
      await api.waitMs(2200);
    },
  },
  {
    id: 'act3-rest-endpoints',
    act: 'Act 3 · Direct ESP32 API',
    title: 'Dedicated Device REST Endpoints',
    route: '/architecture',
    speaker: 'adam',
    estimatedMs: 15000,
    subtitleText:
      'Purpose-built endpoints cover /telemetry, /events, /heartbeat, /config, /commands, and /acknowledge.',
    spokenText:
      'That contract splits cleanly across dedicated REST endpoints: telemetry packets, critical SOS and fall events, device heartbeats, remote config thresholds, command queues, and completion acknowledgements.',
    execute: async (api) => {
      await api.scrollToTarget('arch-transport', 'Reviewing Direct HTTPS Endpoints...');
      await api.waitMs(2400);
    },
  },
  {
    id: 'act3-polling-idempotent',
    act: 'Act 3 · Direct ESP32 API',
    title: 'Config Polling & Idempotent Offline Sync',
    route: '/architecture',
    speaker: 'bella',
    estimatedMs: 13000,
    subtitleText:
      'Two-way config polling and deterministic clientEventId keys keep offline queue retries duplicate-free.',
    spokenText:
      'And notice how smart that resilience is for families: two-way config polling updates thresholds remotely, while deterministic clientEventId keys prevent duplicate emergency dispatches whenever patchy Wi-Fi reconnects.',
    execute: async (api) => {
      await api.moveToTarget('arch-transport', 'Checking Ring-Buffer Deduplication...');
      await api.waitMs(2200);
    },
  },
  {
    id: 'act3-medical-context',
    act: 'Act 3 · Direct ESP32 API',
    title: 'Server-Side Medical Context Retrieval',
    route: '/architecture',
    speaker: 'adam',
    estimatedMs: 12000,
    subtitleText:
      'Server resolves CARELINK-ESP32-001 to Patient MS1024 without storing sensitive PHI on the device.',
    spokenText:
      'For privacy, we never leave sensitive patient history sitting on wearable flash. When CARELINK-ESP32-001 sends an alert, the backend resolves it to patient M-S-1-0-2-4 server-side and pulls allergies and implants straight into emergency responders’ view.',
    execute: async (api) => {
      await api.clickTarget('arch-dossier-btn', 'Checking Full BOM & Protocol Dossier...');
      await api.waitMs(1500);
      await api.clickTarget('dossier-close-btn', 'Closing Dossier...');
    },
  },
  {
    id: 'act3-reality-check',
    act: 'Act 3 · Direct ESP32 API',
    title: 'Field Reality Check & Registry Entry',
    route: '/architecture',
    speaker: 'bella',
    estimatedMs: 10000,
    subtitleText:
      'Design safeguards bound prototype claims honestly before we step into Section 30 device authentication.',
    spokenText:
      'Our field reality checklist keeps hardware claims honest for real clinics. Now Adam, show us how the server actually authenticates each ESP32 token in Admin Device Management.',
    execute: async (api) => {
      await api.scrollToTarget('arch-reality-check', 'Checking Field Safeguards...');
      await api.waitMs(1300);
      await api.clickTarget('nav-admin-devices', 'Opening Admin Device Registry...');
    },
  },
  {
    id: 'act3-admin-register',
    act: 'Act 3 · Direct ESP32 API',
    title: 'Provisioning CARELINK-ESP32-001 to MS1024',
    route: '/admin/devices',
    speaker: 'adam',
    estimatedMs: 14000,
    subtitleText:
      'Binding CARELINK-ESP32-001 to patient MS1024 mints a fresh CSPRNG per-device Bearer credential.',
    spokenText:
      'Gladly — let us enter CARELINK-ESP32-001, bind it to patient M-S-1-0-2-4, and generate a fresh CSPRNG Bearer token. Every single unit receives an isolated credential rather than sharing one master key.',
    execute: async (api) => {
      await api.fillInput('adm-dev-id', 'CARELINK-ESP32-001', 'Entering CARELINK-ESP32-001...');
      await api.fillInput('adm-pat-id', 'MS1024', 'Binding to Patient MS1024...');
      await api.clickTarget('adm-submit-btn', 'Minting CSPRNG Token...');
      await api.waitMs(1400);
    },
  },
  {
    id: 'act3-admin-token',
    act: 'Act 3 · Direct ESP32 API',
    title: 'One-Time Secret & SHA-256 Storage',
    route: '/admin/devices',
    speaker: 'adam',
    estimatedMs: 13000,
    subtitleText:
      'Plaintext secret displays once for ESP32 NVS flashing while Firestore retains only its SHA-256 hash.',
    spokenText:
      'Look at the secret panel: the token renders exactly once for flashing into ESP32 NVS storage, while Firestore only ever keeps the SHA-256 hash.',
    execute: async (api) => {
      await api.moveToTarget('adm-secret-panel', 'Inspecting One-Time Bearer Token...');
      await api.waitMs(1800);
    },
  },
  {
    id: 'act3-admin-rotation',
    act: 'Act 3 · Direct ESP32 API',
    title: 'Per-Device Rotation, Revocation & Buzzer Ping',
    route: '/admin/devices',
    speaker: 'bella',
    estimatedMs: 12000,
    subtitleText:
      'Admins rotate compromised tokens, revoke lost hardware cleanly, or ping the pendant buzzer remotely.',
    spokenText:
      'And practically speaking, if a pendant ever gets misplaced at a railway station, administrators can rotate credentials, test the buzzer, or revoke that single device immediately without disrupting anyone else.',
    execute: async (api) => {
      await api.scrollToTarget('adm-registry-list', 'Inspecting Rotate & Revoke Controls...');
      await api.waitMs(1800);
    },
  },
  {
    id: 'act3-admin-audit',
    act: 'Act 3 · Direct ESP32 API',
    title: 'Device Auth & Communication Logs',
    route: '/admin/devices',
    speaker: 'adam',
    estimatedMs: 11000,
    subtitleText:
      'Every device API verification and failure lands in the immutable Section 30 audit trail.',
    spokenText:
      'All token verifications and rejections land cleanly in the audit ledger right below. Now Bella, take us through the eight stages of Care in Practice.',
    execute: async (api) => {
      await api.scrollToTarget('adm-auth-logs', 'Checking Auth Audit Trail...');
      await api.waitMs(1400);
      await api.clickTarget('nav-link-/care-in-practice', 'Launching 8-Stage Care Tour...');
    },
  },

  // ============================================================================
  // ACT 4 — SYSTEMATIC 8-STAGE CARE-IN-PRACTICE TOUR (/care-in-practice/* — 65 sec · 8 steps)
  // ============================================================================
  {
    id: 'act4-stage-01',
    act: 'Act 4 · 8-Stage Tour',
    title: 'Stage 01 · Comfortable Chest Standby',
    route: '/care-in-practice/01-standby',
    speaker: 'bella',
    estimatedMs: 8000,
    subtitleText:
      'Stage 01: Quiet low-power chest wear monitors resting baselines without intrusive alarms.',
    spokenText:
      'With pleasure! Stage one is everyday comfort — worn lightly on the chest, CareLink tracks calm resting baselines quietly without nagging notifications.',
    execute: async (api) => {
      await api.clickTarget('tour-stage-01-standby', 'Stage 01 · Standby...');
      await api.moveToTarget('tour-stage-card', 'Inspecting Standby Flow...');
    },
  },
  {
    id: 'act4-stage-02',
    act: 'Act 4 · 8-Stage Tour',
    title: 'Stage 02 · One-Press Physical SOS',
    route: '/care-in-practice/02-one-press-sos',
    speaker: 'adam',
    estimatedMs: 8000,
    subtitleText:
      'Stage 02: One firm button press sends direct Wi-Fi SOS without touching a phone screen.',
    spokenText:
      'In Stage two, one firm press on that tactile switch fires an immediate Wi-Fi alert cleanly around any locked smartphone.',
    execute: async (api) => {
      await api.clickTarget('tour-stage-02-one-press-sos', 'Stage 02 · One-Press SOS...');
    },
  },
  {
    id: 'act4-stage-03',
    act: 'Act 4 · 8-Stage Tour',
    title: 'Stage 03 · 10-Second Fall Verification',
    route: '/care-in-practice/03-fall-check',
    speaker: 'bella',
    estimatedMs: 8500,
    subtitleText:
      'Stage 03: MPU6050 impact detection gives elders a calm 10-second window to cancel accidental bumps.',
    spokenText:
      'Stage three handles sudden falls gently: the ten-second local countdown protects families from false alarms while catching genuine emergencies.',
    execute: async (api) => {
      await api.clickTarget('tour-stage-03-fall-check', 'Stage 03 · Fall Verification...');
    },
  },
  {
    id: 'act4-stage-04',
    act: 'Act 4 · 8-Stage Tour',
    title: 'Stage 04 · Synchronized Family Alert',
    route: '/care-in-practice/04-family-notify',
    speaker: 'adam',
    estimatedMs: 8000,
    subtitleText:
      'Stage 04: Caregivers receive live alert cards and acknowledge dispatch straight back to the wearable.',
    spokenText:
      'Stage four updates the family caregiver dashboard synchronously, letting relatives confirm response in one tap.',
    execute: async (api) => {
      await api.clickTarget('tour-stage-04-family-notify', 'Stage 04 · Family Notify...');
    },
  },
  {
    id: 'act4-stage-05',
    act: 'Act 4 · 8-Stage Tour',
    title: 'Stage 05 · Trilingual En / Hi / Bn Guidance',
    route: '/care-in-practice/05-voice-assist',
    speaker: 'bella',
    estimatedMs: 8500,
    subtitleText:
      'Stage 05: Calm spoken medication guidance preserves elder independence across English, Hindi, and Bengali.',
    spokenText:
      'Stage five centers elder dignity — speaking gentle medication reminders across English, Hindi, and Bengali for low-vision independence.',
    execute: async (api) => {
      await api.clickTarget('tour-stage-05-voice-assist', 'Stage 05 · Trilingual Voice...');
    },
  },
  {
    id: 'act4-stage-06',
    act: 'Act 4 · 8-Stage Tour',
    title: 'Stage 06 · Rural ASHA Offline Queue',
    route: '/care-in-practice/06-offline-queue',
    speaker: 'adam',
    estimatedMs: 8000,
    subtitleText:
      'Stage 06: Offline IndexedDB queueing protects rural ASHA camp workflows during signal drops.',
    spokenText:
      'Stage six guarantees rural reliability: ASHA kiosks buffer camp intakes inside IndexedDB during signal dropouts until syncing completes.',
    execute: async (api) => {
      await api.clickTarget('tour-stage-06-offline-queue', 'Stage 06 · Offline Sync...');
    },
  },
  {
    id: 'act4-stage-07',
    act: 'Act 4 · 8-Stage Tour',
    title: 'Stage 07 · Battery-Free Revocable QR',
    route: '/care-in-practice/07-battery-free-qr',
    speaker: 'bella',
    estimatedMs: 8000,
    subtitleText:
      'Stage 07: Laser-etched revocable QR stays readable anytime with zero battery power.',
    spokenText:
      'Stage seven solves dead batteries during trauma: an indelible emergency QR card works anytime and revokes cleanly if misplaced.',
    execute: async (api) => {
      await api.clickTarget('tour-stage-07-battery-free-qr', 'Stage 07 · Battery-Free QR...');
    },
  },
  {
    id: 'act4-stage-08',
    act: 'Act 4 · 8-Stage Tour',
    title: 'Stage 08 · Hospital ER Break-Glass Triage',
    route: '/care-in-practice/08-er-break-glass',
    speaker: 'bella',
    estimatedMs: 8000,
    subtitleText:
      'Stage 08: Audited Break-Glass reveals Penicillin allergies and implants under 8.4 seconds.',
    spokenText:
      'And Stage eight brings everything into emergency triage — surfacing life-saving allergy flags under eight-point-four seconds. Let us watch all workspaces synchronize live.',
    execute: async (api) => {
      await api.clickTarget('tour-stage-08-er-break-glass', 'Stage 08 · ER Break-Glass...');
      await api.waitMs(600);
      await api.clickTarget('nav-link-/simulation', 'Opening Live Simulation...');
    },
  },

  // ============================================================================
  // ACT 5 — TRI-PANE SIMULATION & REMAINING WORKSPACES (/simulation .. / — 70 sec · 6 steps)
  // ============================================================================
  {
    id: 'act5-simulation',
    act: 'Act 5 · Workspaces',
    title: 'Synchronized 3-Pane Care Circle Simulation',
    route: '/simulation',
    speaker: 'adam',
    estimatedMs: 12500,
    subtitleText:
      'Simulating Fall and SOS aligns the Pendant, Caregiver Feed (1.1s), and ER Intake side by side.',
    spokenText:
      'Look how cleanly all three portals line up here. Watch as we trigger Suspected Fall and Manual SOS — the pendant, one-point-one second caregiver feed, and ER triage terminal react in lockstep.',
    execute: async (api) => {
      await api.clickTarget('sim-scenario-suspected-fall', 'Simulating Suspected Fall...');
      await api.waitMs(1400);
      await api.clickTarget('sim-scenario-manual-sos', 'Simulating Manual SOS...');
      await api.scrollToTarget('sim-tri-pane', 'Aligning 3 Synchronized Panes...');
      await api.waitMs(1200);
      await api.clickTarget('ws-link-/vault', 'Opening Citizen Vault...');
    },
  },
  {
    id: 'act5-vault',
    act: 'Act 5 · Workspaces',
    title: 'Citizen Vault · AAA Contrast, En/Hi/Bn & QR Flip',
    route: '/vault',
    speaker: 'bella',
    estimatedMs: 13500,
    subtitleText:
      'Senior Vault toggles AAA High Contrast, English/Hindi/Bengali speech, and flips the Zero-Battery QR card.',
    spokenText:
      'Inside the Citizen Health Vault, elders toggle WCAG AAA high contrast, switch smoothly between English, Hindi, and Bengali, and flip their zero-battery emergency QR badge ready for first responders.',
    execute: async (api) => {
      await api.clickTarget('assistive-mode-toggle', 'Enabling Assistive Mode...');
      await api.clickTarget('assistive-contrast-toggle', 'Testing AAA High Contrast...');
      await api.waitMs(450);
      await api.clickTarget('assistive-contrast-toggle', 'Restoring Botanical Palette...');
      await api.clickTarget('assistive-lang-btn', 'Opening Language Selector...');
      await api.clickTarget('assistive-lang-hi', 'Testing Hindi Interface...');
      await api.waitMs(450);
      await api.clickTarget('assistive-lang-btn', 'Restoring English...');
      await api.clickTarget('assistive-lang-en', 'Selecting English...');
      await api.clickTarget('vault-tab-2', 'Opening Emergency Card...');
      await api.clickTarget('qr-flip-card', 'Flipping Zero-Battery QR Badge...');
      await api.waitMs(650);
      await api.clickTarget('qr-flip-card', 'Showing Front QR...');
      await api.clickTarget('ws-link-/caregiver', 'Opening Caregiver Desk...');
    },
  },
  {
    id: 'act5-caregiver',
    act: 'Act 5 · Workspaces',
    title: 'Caregiver Desk & Alert Lifecycle Ack',
    route: '/caregiver',
    speaker: 'bella',
    estimatedMs: 10000,
    subtitleText:
      'Caregivers send calm reassurance back to the pendant and acknowledge incoming alerts in one click.',
    spokenText:
      'Next on the Caregiver Desk, family members send a reassuring chime straight back to the wearable and mark active emergency alerts acknowledged cleanly.',
    execute: async (api) => {
      await api.clickTarget('cg-voice-btn', 'Sending Reassurance Chime...');
      await api.waitMs(900);
      await api.clickTarget('cg-ack-btn', 'Acknowledging Alert...');
      await api.waitMs(800);
      await api.clickTarget('ws-link-/er-triage', 'Opening ER Triage Terminal...');
    },
  },
  {
    id: 'act5-er-triage',
    act: 'Act 5 · Workspaces',
    title: 'Hospital ER Triage & Break-Glass Ledger',
    route: '/er-triage',
    speaker: 'adam',
    estimatedMs: 11000,
    subtitleText:
      'ER Terminal resolves Penicillin anaphylaxis, LAD cardiac stents, and Break-Glass audit trails under 8.4s.',
    spokenText:
      'Switching hats to emergency medicine: pulling patient MS-IND-89421 resolves critical Penicillin allergy, coronary stent history, and an audited Break-Glass log under eight-point-four seconds.',
    execute: async (api) => {
      await api.fillInput('er-search-input', 'MS-IND-89421', 'Querying ID MS-IND-89421...');
      await api.clickTarget('er-search-btn', 'Retrieving ER Vault...');
      await api.waitMs(900);
      await api.scrollToTarget('er-overview-banner', 'Inspecting Critical Trauma Flags...');
      await api.waitMs(900);
      await api.clickTarget('ws-link-/asha', 'Opening Rural ASHA Kiosk...');
    },
  },
  {
    id: 'act5-asha',
    act: 'Act 5 · Workspaces',
    title: 'ASHA Rural Camp Offline Queue',
    route: '/asha',
    speaker: 'bella',
    estimatedMs: 11000,
    subtitleText:
      'ASHA Kiosk queues rural enrollments inside IndexedDB and syncs cleanly whenever signal returns.',
    spokenText:
      'Finally for India’s rural outreach, the ASHA Kiosk records citizen enrollments offline in IndexedDB so camps never stall when signal drops.',
    execute: async (api) => {
      await api.scrollToTarget('asha-offline-manager', 'Checking Offline Sync Queue...');
      await api.waitMs(1100);
      await api.scrollToTarget('asha-enroll-form', 'Inspecting Rural Enrollment Form...');
      await api.waitMs(1000);
      await api.clickTarget('nav-link-/', 'Returning Home for Summary...');
    },
  },
  {
    id: 'act5-closing',
    act: 'Act 5 · Closing',
    title: 'Care Within Reach · Closing Summary',
    route: '/',
    speaker: 'adam',
    estimatedMs: 12000,
    subtitleText:
      'MediSync CareLink — Navneel Dutta & Saptarshi Adhikari · Design for Bharat 2027.',
    spokenText:
      'From a chest-worn ESP32 pendant to trauma rooms in seconds, MediSync CareLink puts life-saving continuity back in patients’ hands. Thank you for exploring it with Bella and me — on behalf of Naw-bho-neel Dawt-to and Shawp-tor-shee O-dhee-ka-ree.',
    execute: async (api) => {
      await api.scrollToTop('MediSync CareLink Tour Complete');
      await api.moveToTarget('hero-card', 'Care Within Reach');
      api.three.orbitRotate(0.45);
      await api.waitMs(1400);
    },
  },
];

export const TOTAL_ESTIMATED_DEMO_MS = DEMO_SCRIPT_STEPS.reduce(
  (sum, s) => sum + s.estimatedMs,
  0
);
