export interface NeedStatItem {
  index: string;
  metric: string;
  label: string;
  detail: string;
  source: string;
  tint: boolean;
}

export interface CareStageItem {
  step: string;
  slug: string;
  short: string;
  title: string;
  summary: string;
  voiceEn: string;
  voiceHi: string;
  voiceBn: string;
  badge: string;
  workspaceRoute: string;
  workspaceLabel: string;
}

export interface ArchitectureNodeItem {
  step: string;
  title: string;
  subtitle: string;
  detail: string;
}

export interface MythRealityItem {
  myth: string;
  reality: string;
}

export interface RoadmapMilestoneItem {
  phase: string;
  title: string;
  desc: string;
  active: boolean;
}

export interface SubPageRouteCard {
  href: string;
  subdomain: string;
  title: string;
  subtitle: string;
  description: string;
  category: 'showcase' | 'workspace';
  badge: string;
}

export const NEED_STATS: NeedStatItem[] = [
  {
    index: '01 / INDIA',
    metric: '153M',
    label: 'Indians aged 60 and above by 2026',
    detail: 'Millions live alone or with working relatives during daytime hours.',
    source: 'LASI Wave 1 & UN Population Projections',
    tint: false,
  },
  {
    index: '02 / TRAUMA',
    metric: '1 in 3',
    label: 'Older adults experience a fall annually',
    detail: 'Delayed help after a daytime fall turns treatable incidents into hospital stays.',
    source: 'WHO Global Falls Prevention Report',
    tint: true,
  },
  {
    index: '03 / GOLDEN HOUR',
    metric: '68%',
    label: 'Emergency rooms lack medication history at intake',
    detail: 'Unresponsive trauma patients cannot state Penicillin allergies or heart stents.',
    source: 'Indian Emergency Care & ABDM Triage Review',
    tint: true,
  },
  {
    index: '04 / RURAL ACCESS',
    metric: '4.2x',
    label: 'Fewer specialists in rural and semi-urban districts',
    detail: 'Offline-first sync ensures ASHA health workers record vitals even without 4G.',
    source: 'Rural Health Statistics & MoHFW',
    tint: false,
  },
];

export const CARE_STAGES: CareStageItem[] = [
  {
    step: '01',
    slug: '01-standby',
    short: 'Standby',
    title: 'Continuous baseline on the chest',
    summary:
      'Lightweight wearable lanyard powered by ESP32-WROOM-32D and a 3.7V 320mAh Li-Po cell samples pulse and motion on demand.',
    voiceEn: 'MediSync CareLink is active. Heart rate normal at 74 beats per minute.',
    voiceHi: 'मेडीसिंक केयरलिंक सक्रिय है। आपकी हृदय गति सामान्य है।',
    voiceBn: 'মেডিসিঙ্ক কেয়ারলিঙ্ক সক্রিয় আছে। আপনার হৃদস্পন্দন স্বাভাবিক রয়েছে।',
    badge: 'Low-power standby',
    workspaceRoute: '/hardware',
    workspaceLabel: 'Inspect Hardware CAD',
  },
  {
    step: '02',
    slug: '02-one-press-sos',
    short: 'One-press SOS',
    title: 'Single-finger button with voice assurance',
    summary:
      'Pressing the recessed coral button emits an immediate alert packet directly over Wi-Fi HTTPS without needing a phone unlock.',
    voiceEn: 'SOS logged in the demo dashboard. No SMS, WhatsApp message or 112 call was sent.',
    voiceHi: 'परिवार और अस्पताल को सहायता संदेश भेज दिया गया है। कृपया शांत रहें।',
    voiceBn: 'আপনার পরিবার ও চিকিৎসকের কাছে সাহায্য বার্তা পাঠানো হয়েছে। শান্ত থাকুন।',
    badge: 'Target: not yet measured',
    workspaceRoute: '/simulation',
    workspaceLabel: 'Test SOS Telemetry',
  },
  {
    step: '03',
    slug: '03-fall-check',
    short: 'Fall check',
    title: 'IMU impact detection with gentle countdown',
    summary:
      'When a hard downward impact is followed by inactivity, CareLink waits 10 seconds with an easy cancel before escalating.',
    voiceEn: 'Fall detected. Press the side button within 10 seconds if you are safe.',
    voiceHi: 'गिरने का संकेत मिला है। यदि आप ठीक हैं तो 10 सेकंड में बटन दबाएं।',
    voiceBn: 'পড়ে যাওয়ার সংকেত মিলেছে। সুস্থ থাকলে ১০ সেকেন্ডের মধ্যে বোতাম চাপুন।',
    badge: '6-axis MPU6050',
    workspaceRoute: '/hardware',
    workspaceLabel: 'View MPU6050 Sensor',
  },
  {
    step: '04',
    slug: '04-family-notify',
    short: 'Family notify',
    title: 'Synchronized caregiver dashboard update',
    summary:
      'Son, daughter, or neighbor sees live vitals, location beacon context, and one-tap acknowledgment inside the Caregiver portal.',
    voiceEn: 'Caregiver Ananya Sharma has acknowledged your alert and is calling now.',
    voiceHi: 'अनन्या शर्मा ने आपका अलर्ट देख लिया है और वे अभी कॉल कर रही हैं।',
    voiceBn: 'অনন্যা শর্মা আপনার সতর্কবার্তা পেয়েছেন এবং এখনই কল করছেন।',
    badge: 'Shared Care Circle',
    workspaceRoute: '/caregiver',
    workspaceLabel: 'Open Caregiver Hub',
  },
  {
    step: '05',
    slug: '05-voice-assist',
    short: 'Voice assist',
    title: 'Calm spoken prompts in En / Hi / Bn',
    summary:
      'Onboard piezo buzzer and portal Assistive Mode speak medication reminders and emergency status clearly in familiar regional languages.',
    voiceEn: 'Time for morning Metformin 500 mg with water after breakfast.',
    voiceHi: 'नाश्ते के बाद सुबह की दवा लेने का समय हो गया है।',
    voiceBn: 'সকালের নাশতার পরে আপনার নির্ধারিত ওষুধ নেওয়ার সময় হয়েছে।',
    badge: 'Hindi, Bengali, English',
    workspaceRoute: '/vault',
    workspaceLabel: 'Open Assistive Vault',
  },
  {
    step: '06',
    slug: '06-offline-queue',
    short: 'Offline queue',
    title: 'Zero-signal ASHA kiosk buffering',
    summary:
      'Health camp workers capture blood pressure and citizen enrollments offline; records auto-sync encrypted when connectivity returns.',
    voiceEn: 'Record saved safely offline and queued for automatic vault synchronization.',
    voiceHi: 'रिकॉर्ड सुरक्षित रूप से सहेजा गया है और नेटवर्क मिलते ही सिंक होगा।',
    voiceBn: 'তথ্য নিরাপদে সংরক্ষিত হয়েছে এবং নেটওয়ার্ক পেলেই সিঙ্ক হবে।',
    badge: 'Local-first storage',
    workspaceRoute: '/asha',
    workspaceLabel: 'Open ASHA Kiosk',
  },
  {
    step: '07',
    slug: '07-battery-free-qr',
    short: 'Battery-free QR',
    title: 'Anodized laser QR works even unpowered',
    summary:
      'Every pendant and wallet card carries a revocable MediSync lookup QR pointing first responders to blood group, allergies, and ICE contacts.',
    voiceEn: 'Emergency responder QR code ready for instant read-only camera scan.',
    voiceHi: 'आपातकालीन क्यूआर कोड डॉक्टर के तुरंत स्कैन करने के लिए तैयार है।',
    voiceBn: 'জরুরি কিউআর কোড চিকিৎসকের তাৎক্ষণিক স্ক্যানের জন্য প্রস্তুত।',
    badge: 'Zero-battery backup',
    workspaceRoute: '/emergency/MS-IND-89421?token=CL-REV-MS-IND-89421-SECURE',
    workspaceLabel: 'Inspect Public QR Triage',
  },
  {
    step: '08',
    slug: '08-er-break-glass',
    short: 'ER Break-Glass',
    title: 'Hospital doctors inspect FHIR records under 8.4s',
    summary:
      'Authenticated doctors trigger a logged Break-Glass scan to check drug contraindications, cardiac stents, and surgical history immediately.',
    voiceEn: 'Emergency Break-Glass view unlocked. Critical Penicillin allergy flagged.',
    voiceHi: 'इमरजेंसी ब्रेक-ग्लास खुला। पेनिसिलिन एलर्जी चेतावनी सक्रिय है।',
    voiceBn: 'জরুরি ব্রেক-গ্লাস সচল হয়েছে। পেনিসিলিন অ্যালার্জি সতর্কতা দেখানো হচ্ছে।',
    badge: 'HL7 FHIR R4 / ABDM Schema',
    workspaceRoute: '/er-triage',
    workspaceLabel: 'Open ER Triage Terminal',
  },
];

export const ARCHITECTURE_NODES: ArchitectureNodeItem[] = [
  {
    step: '01',
    title: 'Wearable Sensor Node',
    subtitle: 'ESP32-WROOM-32D, MAX30102, MPU6050',
    detail: 'Reads pulse, SpO2, free-fall/impact vectors, OLED status, and direct Wi-Fi HTTPS SOS packets.',
  },
  {
    step: '02',
    title: 'Per-Device Auth & Queue',
    subtitle: 'HTTPS Bearer Token + Offline Buffer',
    detail: 'Authenticates each physical unit independently via HMAC-SHA256 hashed secrets with idempotent deduplication.',
  },
  {
    step: '03',
    title: 'Schema-Aligned Health Vault',
    subtitle: 'HL7 FHIR R4 / ABDM Patient Model',
    detail: 'Encrypted citizen timeline storing allergies, prescriptions, implants, and ICE contacts (pre-sandbox).',
  },
  {
    step: '04',
    title: 'Break-Glass Triage',
    subtitle: 'Revocable QR + Audit Ledger',
    detail: 'Paramedics and ER physicians access life-critical data cleanly with logged audit accountability.',
  },
];

export const MYTH_REALITY: MythRealityItem[] = [
  {
    myth: 'Elderly citizens must navigate complex smartphone apps during an emergency.',
    reality: 'A single physical SOS button and spoken regional voice handle alerts with zero phone dependency.',
  },
  {
    myth: 'Medical wearables become useless as soon as the battery drains or signal drops.',
    reality: 'Laser-etched revocable QR tags work with zero battery, and ASHA nodes queue offline automatically.',
  },
  {
    myth: 'Instant emergency lookup exposes private patient data to anyone on the street.',
    reality: 'Read-only emergency cards show critical triage facts while full longitudinal history requires physician Break-Glass audit logging.',
  },
  {
    myth: 'Continuous vitals require expensive imported subscriptions beyond Tier-2/3 budgets.',
    reality: 'Commodity ESP32 hardware + open ABDM standards keep hardware affordable and repairable locally.',
  },
];

export const ROADMAP_MILESTONES: RoadmapMilestoneItem[] = [
  {
    phase: '01 · Complete',
    title: 'Hardware & Vault Core',
    desc: 'Working ESP32 pendant specs, ABDM FHIR data model, trilingual voice output, and QR route.',
    active: true,
  },
  {
    phase: '02 · Active',
    title: 'Five-Persona Clinical Portal',
    desc: 'Unified Patient, Caregiver, ER Physician, ASHA Kiosk, and Admin Device Management routes.',
    active: true,
  },
  {
    phase: '03 · Pilot',
    title: 'District Field Trials',
    desc: 'Ambulance intake timing benchmarks (< 8.4s EMT scan) and offline primary-care synchronization.',
    active: false,
  },
  {
    phase: '04 · Scale',
    title: 'National ABDM Interop',
    desc: 'Hospital Information Management System (HIMS) hooks and state health-mission deployment.',
    active: false,
  },
];

export const PORTAL_DIRECTORY: SubPageRouteCard[] = [
  {
    href: '/hardware',
    subdomain: 'hardware.*',
    title: '3D CareLink Hardware & CAD BOM',
    subtitle: 'Interactive Pendant + 10-Part Exploded Explorer',
    description:
      'Spin Saptarshi Adhikari’s wearable scan, inspect hotspots, trigger Standby/SOS/Fall lighting, or stream internal CAD parts on demand.',
    category: 'showcase',
    badge: 'Single-Context 3D',
  },
  {
    href: '/architecture',
    subdomain: 'arch.*',
    title: '4-Layer System Architecture',
    subtitle: 'Direct Wi-Fi HTTPS + Offline Queue Recovery',
    description:
      'Examine ESP32 -> MediSync REST -> Firestore security boundaries, ring-buffer recovery, and assumptions vs. field reality.',
    category: 'showcase',
    badge: 'End-to-End Spec',
  },
  {
    href: '/care-in-practice/01-standby',
    subdomain: 'tour.*',
    title: '8-Stage Interactive Care Tour',
    subtitle: 'Deep-Linkable Slides with En / Hi / Bn Voice',
    description:
      'Step through every moment from calm standby and fall verification to ASHA offline queuing and Break-Glass triage.',
    category: 'showcase',
    badge: '8 Slide Routes',
  },
  {
    href: '/simulation',
    subdomain: 'live.*',
    title: 'Synchronized Tri-Pane Simulation',
    subtitle: 'Patient Pendant + Caregiver (1.1s) + ER Intake',
    description:
      'Trigger simulated SOS or Fall impacts and watch all three care endpoints stay synchronized side-by-side.',
    category: 'showcase',
    badge: 'Live Simulation',
  },
  {
    href: '/vault',
    subdomain: 'vault.*',
    title: 'Citizen / Patient Health Vault',
    subtitle: 'Assistive Mode, Vitals, Meds & Revocable QR',
    description:
      'Manage longitudinal health records, toggle WCAG AAA high-contrast + En/Hi/Bn voice, pair CareLink, or flip/rotate Emergency QR passes.',
    category: 'workspace',
    badge: 'PATIENT Role',
  },
  {
    href: '/caregiver',
    subdomain: 'caregiver.*',
    title: 'Caregiver Command Desk',
    subtitle: 'Scoped Consent Circle & Event Lifecycle',
    description:
      'Monitor dependent vitals, inspect hardware pod twins, verify fall alerts, and resolve emergencies across lifecycle states.',
    category: 'workspace',
    badge: 'CAREGIVER Role',
  },
  {
    href: '/er-triage',
    subdomain: 'er.*',
    title: 'Doctor / ER Break-Glass Terminal',
    subtitle: '< 8.4s Trauma Intake & QR Scanner',
    description:
      'Audit anaphylactic drug allergies, surgical implants, and live vitals with tamper-evident Break-Glass attribution logs.',
    category: 'workspace',
    badge: 'DOCTOR Role',
  },
  {
    href: '/asha',
    subdomain: 'asha.*',
    title: 'ASHA Rural Camp Kiosk',
    subtitle: 'Offline-First Enrollment & IndexedDB Sync',
    description:
      'Register rural citizens under zero signal, queue blood pressure readings locally, and issue zero-battery QR cards on site.',
    category: 'workspace',
    badge: 'CAMP_WORKER Role',
  },
  {
    href: '/admin/devices',
    subdomain: 'admin.*',
    title: 'Admin Device Management (Sec. 30)',
    subtitle: 'CSPRNG Provisioning, Rotation & Revocation',
    description:
      'Issue one-time Bearer tokens for physical ESP32 devices, rotate/revoke compromised hardware, and monitor 401/403 auth logs.',
    category: 'workspace',
    badge: 'ADMIN Role',
  },
  {
    href: '/emergency/MS-IND-89421?token=CL-REV-MS-IND-89421-SECURE',
    subdomain: 'qr.*',
    title: 'Public Responder Zero-Battery QR',
    subtitle: 'Read-Only Critical Triage Card',
    description:
      'Verify revocable QR lookup tokens in seconds without app installs or raw medical fields baked into the QR matrix.',
    category: 'workspace',
    badge: 'Public Triage',
  },
];
