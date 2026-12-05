export type EmergencyCommandIntent =
  | 'TRIGGER_SOS'
  | 'SUSPECTED_FALL'
  | 'OPEN_EMERGENCY_QR'
  | 'OPEN_CAREGIVER'
  | 'OPEN_ER_TRIAGE'
  | 'OPEN_VAULT'
  | 'OPEN_HARDWARE'
  | 'OPEN_ASHA'
  | 'TOGGLE_HIGH_CONTRAST'
  | 'SWITCH_LANGUAGE'
  | 'START_AUTOMATE'
  | 'STOP_AUTOMATE'
  | 'SYMPTOM_ALERT';

export interface ParsedVoiceCommand {
  intent: EmergencyCommandIntent;
  title: string;
  actionSummary: string;
  severity: 'CRITICAL' | 'WARN' | 'NORMAL';
  confidenceLabel: string;
  route?: string;
  languageTarget?: 'en' | 'hi' | 'bn';
  normalizedTranscript: string;
  matchedKeywords: string[];
}

interface CommandRule {
  intent: EmergencyCommandIntent;
  keywords: RegExp[];
  title: string;
  actionSummary: string;
  severity: 'CRITICAL' | 'WARN' | 'NORMAL';
  route?: string;
  languageTarget?: 'en' | 'hi' | 'bn';
}

const COMMAND_RULES: CommandRule[] = [
  {
    intent: 'TRIGGER_SOS',
    keywords: [
      /\bs\.?o\.?s\b/i,
      /\bhelp\s+me\b/i,
      /\bemergency\b/i,
      /\bcall\s+ambulance\b/i,
      /\bbachao\b/i,
      /\bmadad\b/i,
      /\bchest\s+pain\b/i,
      /\bcan'?t\s+breathe\b/i,
      /\bheart\s+attack\b/i,
      /\bsave\s+me\b/i,
    ],
    title: 'Trigger Emergency SOS Dispatch',
    actionSummary: 'Dispatches critical Manual SOS event to Caregiver Feed & ER Intake.',
    severity: 'CRITICAL',
    route: '/simulation',
  },
  {
    intent: 'SUSPECTED_FALL',
    keywords: [
      /\bfell\b/i,
      /\bfallen\b/i,
      /\bfall\s+detected\b/i,
      /\bslip(ped)?\b/i,
      /\bgir\s+gaya\b/i,
      /\bgir\s+gayi\b/i,
      /\bhead\s+injury\b/i,
    ],
    title: 'Activate 10s Fall Check Alert',
    actionSummary: 'Switches CareLink telemetry into Suspected Fall countdown verification.',
    severity: 'CRITICAL',
    route: '/simulation',
  },
  {
    intent: 'OPEN_EMERGENCY_QR',
    keywords: [
      /\bqr\b/i,
      /\bemergency\s+card\b/i,
      /\bwallet\s+card\b/i,
      /\bmedical\s+id\b/i,
      /\bbadge\b/i,
      /\ballerg(y|ies)\s+card\b/i,
    ],
    title: 'Open Emergency QR & Break-Glass Card',
    actionSummary: 'Opens scannable Zero-Battery QR medical card in Citizen Vault.',
    severity: 'WARN',
    route: '/emergency/qr-ms1024-8821',
  },
  {
    intent: 'OPEN_ER_TRIAGE',
    keywords: [
      /\ber\s+triage\b/i,
      /\bhospital\b/i,
      /\bdoctor\b/i,
      /\bbreak[\s-]?glass\b/i,
      /\bparamedic\b/i,
    ],
    title: 'Open Hospital ER Trauma Terminal',
    actionSummary: 'Navigates to Doctor Break-Glass ER Triage workspace.',
    severity: 'WARN',
    route: '/er-triage',
  },
  {
    intent: 'OPEN_CAREGIVER',
    keywords: [/\bcaregiver\b/i, /\bfamily\b/i, /\bdaughter\b/i, /\bson\b/i, /\balert\s+home\b/i],
    title: 'Open Caregiver Command Desk',
    actionSummary: 'Opens family caregiver alert feed and pendant chime controls.',
    severity: 'NORMAL',
    route: '/caregiver',
  },
  {
    intent: 'OPEN_HARDWARE',
    keywords: [/\bhardware\b/i, /\bpendant\b/i, /\b3d\b/i, /\bexploded\b/i, /\besp32\b/i],
    title: 'Open CareLink 3D Hardware Workbench',
    actionSummary: 'Navigates to interactive 3D pendant and 10-part CAD BOM explorer.',
    severity: 'NORMAL',
    route: '/hardware',
  },
  {
    intent: 'OPEN_ASHA',
    keywords: [/\basha\b/i, /\boffline\b/i, /\bkiosk\b/i, /\brural\s+camp\b/i],
    title: 'Open Rural ASHA Offline Kiosk',
    actionSummary: 'Opens ASHA IndexedDB offline camp enrollment workspace.',
    severity: 'NORMAL',
    route: '/asha',
  },
  {
    intent: 'OPEN_VAULT',
    keywords: [/\bvault\b/i, /\bmy\s+records\b/i, /\bmedicines\b/i, /\bvitals\b/i],
    title: 'Open Citizen Health Vault',
    actionSummary: 'Navigates to Patient Health Vault, vitals, and prescriptions.',
    severity: 'NORMAL',
    route: '/vault',
  },
  {
    intent: 'TOGGLE_HIGH_CONTRAST',
    keywords: [/\bhigh\s+contrast\b/i, /\baaa\b/i, /\bcontrast\b/i, /\bcan'?t\s+see\b/i],
    title: 'Toggle WCAG AAA High Contrast',
    actionSummary: 'Switches accessible high-contrast palette for low-vision visibility.',
    severity: 'NORMAL',
  },
  {
    intent: 'SWITCH_LANGUAGE',
    keywords: [/\bhindi\b/i],
    title: 'Switch Interface to Hindi',
    actionSummary: 'Switches MediSync assistive interface language to Hindi.',
    severity: 'NORMAL',
    languageTarget: 'hi',
  },
  {
    intent: 'SWITCH_LANGUAGE',
    keywords: [/\bbengali\b/i, /\bbangla\b/i],
    title: 'Switch Interface to Bengali',
    actionSummary: 'Switches MediSync assistive interface language to Bengali.',
    severity: 'NORMAL',
    languageTarget: 'bn',
  },
  {
    intent: 'SWITCH_LANGUAGE',
    keywords: [/\benglish\b/i],
    title: 'Switch Interface to English',
    actionSummary: 'Switches MediSync assistive interface language to English.',
    severity: 'NORMAL',
    languageTarget: 'en',
  },
  {
    intent: 'START_AUTOMATE',
    keywords: [/\bstart\s+demo\b/i, /\bautomate\b/i, /\brun\s+tour\b/i],
    title: 'Start 4-Minute Automate Tour',
    actionSummary: 'Launches narrated AI walkthrough across all MediSync sub-pages.',
    severity: 'NORMAL',
  },
  {
    intent: 'STOP_AUTOMATE',
    keywords: [/\bstop\s+demo\b/i, /\bstop\s+tour\b/i, /\bquiet\b/i, /\bpause\s+tour\b/i],
    title: 'Stop Automate Tour',
    actionSummary: 'Halts automated demo playback cleanly.',
    severity: 'NORMAL',
  },
];

export const INDIAN_ENGLISH_SAMPLE_COMMANDS = [
  'Help SOS, I am having severe chest pain, call family',
  'I just fell down in the bathroom, please send help',
  'Open my emergency QR badge right now',
  'Open doctor ER triage terminal',
  'Enable high contrast display mode',
];

/**
 * Parses Indian-English or code-mixed emergency speech transcripts into deterministic
 * MediSync safety intents without requiring GPU inference inside browser/Vercel runtimes.
 */
export function parseEmergencyVoiceCommand(rawTranscript: string): ParsedVoiceCommand {
  const normalized = rawTranscript.replace(/\s+/g, ' ').trim();
  const matchedKeywords: string[] = [];

  for (const rule of COMMAND_RULES) {
    for (const pattern of rule.keywords) {
      const m = normalized.match(pattern);
      if (m) {
        matchedKeywords.push(m[0]);
        return {
          intent: rule.intent,
          title: rule.title,
          actionSummary: rule.actionSummary,
          severity: rule.severity,
          confidenceLabel: 'Matched Indian-English Emergency Phrase',
          route: rule.route,
          languageTarget: rule.languageTarget,
          normalizedTranscript: normalized,
          matchedKeywords,
        };
      }
    }
  }

  return {
    intent: 'SYMPTOM_ALERT',
    title: 'Log Voice Symptom & Advisory',
    actionSummary:
      'Captured spoken symptom note. If experiencing acute distress, dial 112 or tap Trigger SOS immediately.',
    severity: 'WARN',
    confidenceLabel: 'Unmatched General Utterance (Safe Advisory)',
    route: '/vault',
    normalizedTranscript: normalized,
    matchedKeywords,
  };
}
