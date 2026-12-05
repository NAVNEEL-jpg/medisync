'use client';

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from 'react';
import { AccessibilityPreferences } from '@/lib/types';

export interface AssistiveContextType {
  prefs: AccessibilityPreferences;
  isAssistiveMode: boolean;
  toggleAssistiveMode: () => void;
  setHighContrast: (val: boolean) => void;
  setFontSizeScale: (val: 'normal' | 'large' | 'extra-large') => void;
  setLanguage: (lang: 'en' | 'hi' | 'bn') => void;
  setTtsEnabled: (val: boolean) => void;
  setVoiceNavEnabled: (val: boolean) => void;
  speak: (text: string) => void;
  stopSpeaking: () => void;
  t: (key: string) => string;
}

const DEFAULT_PREFS: AccessibilityPreferences = {
  highContrast: false,
  fontSizeScale: 'normal',
  ttsEnabled: true,
  voiceNavEnabled: false,
  language: 'en',
};

const TRANSLATIONS: Record<'en' | 'hi' | 'bn', Record<string, string>> = {
  en: {
    appName: 'MediSync CareLink',
    assistiveMode: 'Assistive Mode',
    exitAssistiveMode: 'Exit Assistive Mode',
    emergencySos: 'Emergency SOS',
    sosTriggered: 'Emergency SOS Logged! Alert Dispatch Initiated (Demo Mode).',
    vitalsTitle: 'Current Health Vitals',
    heartRate: 'Heart Rate',
    pulse: 'Pulse',
    bloodOxygen: 'Blood Oxygen (SpO2)',
    bloodPressure: 'Blood Pressure',
    deviceStatus: 'CareLink Device',
    deviceOnline: 'Connected & Active',
    deviceBattery: 'Battery',
    medications: 'Medication Schedule',
    emergencyContacts: 'Emergency Contacts',
    readAloud: 'Read Aloud',
    speechActive: 'Listening for voice commands...',
    textSize: 'Text Size',
    highContrast: 'High Contrast',
    language: 'Language',
    normal: 'Normal',
    large: 'Large',
    extraLarge: 'Extra Large',
    pressToCall: 'Press to Call Emergency (108)',
    fallSuspected: 'Suspected Fall Detected',
    allClear: 'All Vitals Normal & Monitored',
  },
  hi: {
    appName: 'मेडीसिंक केयरलिंक',
    assistiveMode: 'सहायक मोड (सुलभता)',
    exitAssistiveMode: 'सामान्य मोड पर लौटें',
    emergencySos: 'आपातकालीन एसओएस',
    sosTriggered: 'आपातकालीन एसओएस दर्ज किया गया! सहायता अलर्ट शुरू हो गया है।',
    vitalsTitle: 'वर्तमान स्वास्थ्य स्थिति (वाइटल्स)',
    heartRate: 'हृदय गति (नाड़ी)',
    pulse: 'पल्स',
    bloodOxygen: 'रक्त ऑक्सीजन (SpO2)',
    bloodPressure: 'रक्तचाप (बीपी)',
    deviceStatus: 'केयरलिंक डिवाइस',
    deviceOnline: 'सक्रिय और कनेक्टेड',
    deviceBattery: 'बैटरी',
    medications: 'दवाइयों का समय',
    emergencyContacts: 'आपातकालीन संपर्क',
    readAloud: 'सुनें (बोलकर बताएं)',
    speechActive: 'आवाज आदेश सुन रहे हैं...',
    textSize: 'अक्षर का आकार',
    highContrast: 'हाई कंट्रास्ट (स्पष्ट दृश्य)',
    language: 'भाषा',
    normal: 'सामान्य',
    large: 'बड़ा',
    extraLarge: 'अति बड़ा',
    pressToCall: 'आपातकालीन कॉल (108)',
    fallSuspected: 'संभावित गिरावट का पता चला',
    allClear: 'सभी स्वास्थ्य मानक सामान्य हैं',
  },
  bn: {
    appName: 'মেডিসিঙ্ক কেয়ারলিঙ্ক',
    assistiveMode: 'সহায়ক মোড (সহজলভ্যতা)',
    exitAssistiveMode: 'সাধারণ মোডে ফিরুন',
    emergencySos: 'জরুরি এসওএস (সাহায্য)',
    sosTriggered: 'জরুরি সতর্কবার্তা নথিভুক্ত হয়েছে! সহায়তা প্রক্রিয়া শুরু হয়েছে।',
    vitalsTitle: 'বর্তমান স্বাস্থ্য তথ্য',
    heartRate: 'হৃদস্পন্দন (পালস)',
    pulse: 'পালস',
    bloodOxygen: 'রক্তে অক্সিজেন (SpO2)',
    bloodPressure: 'রক্তচাপ (বিপি)',
    deviceStatus: 'কেয়ারলিঙ্ক ডিভাইস',
    deviceOnline: 'সংযুক্ত এবং সক্রিয়',
    deviceBattery: 'ব্যাটারি',
    medications: 'ওষুধের সময়সূচী',
    emergencyContacts: 'জরুরি যোগাযোগ',
    readAloud: 'শুনুন (ভয়েস গাইড)',
    speechActive: 'ভয়েস নির্দেশনা শুনছে...',
    textSize: 'অক্ষরের আকার',
    highContrast: 'হাই কনট্রাস্ট মোড',
    language: 'ভাষা',
    normal: 'সাধারণ',
    large: 'বড়',
    extraLarge: 'অতি বড়',
    pressToCall: 'অ্যাম্বুলেন্স কল করুন (১০৮)',
    fallSuspected: 'সম্ভাব্য পড়ে যাওয়ার সংকেত',
    allClear: 'সব স্বাস্থ্য সূচক স্বাভাবিক',
  },
};

const AssistiveContext = createContext<AssistiveContextType | undefined>(
  undefined
);

export function AssistiveProvider({ children }: { children: React.ReactNode }) {
  const [prefs, setPrefs] = useState<AccessibilityPreferences>(DEFAULT_PREFS);
  const [isAssistiveMode, setIsAssistiveMode] = useState(false);

  // Restore saved preferences asynchronously after hydration so initial SSR matches cleanly
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const timer = window.setTimeout(() => {
      try {
        const saved = localStorage.getItem('carelink_accessibility_prefs');
        if (saved) {
          const parsed = JSON.parse(saved) as AccessibilityPreferences;
          setPrefs(parsed);
          if (
            parsed.fontSizeScale === 'large' ||
            parsed.fontSizeScale === 'extra-large' ||
            parsed.highContrast
          ) {
            setIsAssistiveMode(true);
          }
        }
      } catch (e) {
        console.warn('Could not load assistive prefs:', e);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;

    if (prefs.highContrast) {
      root.classList.add('high-contrast');
    } else {
      root.classList.remove('high-contrast');
    }

    root.classList.remove(
      'font-scale-normal',
      'font-scale-large',
      'font-scale-xl'
    );
    if (prefs.fontSizeScale === 'large') {
      root.classList.add('font-scale-large');
    } else if (prefs.fontSizeScale === 'extra-large') {
      root.classList.add('font-scale-xl');
    } else {
      root.classList.add('font-scale-normal');
    }
  }, [prefs]);

  const savePrefs = useCallback((next: AccessibilityPreferences) => {
    setPrefs(next);
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(
          'carelink_accessibility_prefs',
          JSON.stringify(next)
        );
      } catch (e) {
        console.warn('Could not save assistive prefs:', e);
      }
    }
  }, []);

  const setHighContrast = (highContrast: boolean) =>
    savePrefs({ ...prefs, highContrast });
  const setFontSizeScale = (
    fontSizeScale: 'normal' | 'large' | 'extra-large'
  ) => savePrefs({ ...prefs, fontSizeScale });
  const setLanguage = (language: 'en' | 'hi' | 'bn') =>
    savePrefs({ ...prefs, language });
  const setTtsEnabled = (ttsEnabled: boolean) =>
    savePrefs({ ...prefs, ttsEnabled });
  const setVoiceNavEnabled = (voiceNavEnabled: boolean) =>
    savePrefs({ ...prefs, voiceNavEnabled });

  const toggleAssistiveMode = () => {
    setIsAssistiveMode((prev) => {
      const next = !prev;
      savePrefs(
        next
          ? { ...prefs, fontSizeScale: 'large', ttsEnabled: true }
          : { ...prefs, fontSizeScale: 'normal', highContrast: false }
      );
      return next;
    });
  };

  const speak = useCallback(
    (text: string) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window))
        return;
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang =
        prefs.language === 'hi'
          ? 'hi-IN'
          : prefs.language === 'bn'
          ? 'bn-IN'
          : 'en-IN';
      utterance.rate = 0.9;
      window.speechSynthesis.speak(utterance);
    },
    [prefs.language]
  );

  const stopSpeaking = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  const t = useCallback(
    (key: string): string => {
      const langDict = TRANSLATIONS[prefs.language] || TRANSLATIONS.en;
      return langDict[key] || TRANSLATIONS.en[key] || key;
    },
    [prefs.language]
  );

  return (
    <AssistiveContext.Provider
      value={{
        prefs,
        isAssistiveMode,
        toggleAssistiveMode,
        setHighContrast,
        setFontSizeScale,
        setLanguage,
        setTtsEnabled,
        setVoiceNavEnabled,
        speak,
        stopSpeaking,
        t,
      }}
    >
      {children}
    </AssistiveContext.Provider>
  );
}

export function useAssistive(): AssistiveContextType {
  const ctx = useContext(AssistiveContext);
  if (!ctx) {
    throw new Error('useAssistive must be used within an AssistiveProvider');
  }
  return ctx;
}

// Canonical backwards-compatible aliases to preserve zero breaking renames
export const AccessibilityProvider = AssistiveProvider;
export const useAccessibility = useAssistive;
