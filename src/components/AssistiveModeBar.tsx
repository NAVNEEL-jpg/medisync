'use client';

import React, { useState } from 'react';
import { useAssistive } from '@/context/AssistiveContext';
import { useTelemetry } from '@/context/TelemetryContext';
import {
  Volume2,
  VolumeX,
  PhoneCall,
  Languages,
  Eye,
  HeartPulse,
  Accessibility,
  Check,
  ShieldAlert,
} from 'lucide-react';

interface AssistiveModeBarProps {
  onTriggerSos?: () => void;
  patientName?: string;
  className?: string;
}

export function AssistiveModeBar({
  onTriggerSos,
  patientName = 'Patient',
  className = '',
}: AssistiveModeBarProps) {
  const {
    prefs,
    isAssistiveMode,
    toggleAssistiveMode,
    setHighContrast,
    setFontSizeScale,
    setLanguage,
    setTtsEnabled,
    speak,
    stopSpeaking,
    t,
  } = useAssistive();
  const { triggerSos } = useTelemetry();

  const [isSpeaking, setIsSpeaking] = useState(false);
  const [showLanguageDropdown, setShowLanguageDropdown] = useState(false);
  const [sosSent, setSosSent] = useState(false);

  const handleReadAloud = () => {
    if (isSpeaking) {
      stopSpeaking();
      setIsSpeaking(false);
      return;
    }

    const summary = `${t('appName')}. ${patientName}. ${t('vitalsTitle')}: ${t('heartRate')} 74 bpm, ${t('bloodOxygen')} 98%, ${t('bloodPressure')} 120 over 80. ${t('deviceStatus')}: ${t('deviceOnline')}. ${t('allClear')}`;
    speak(summary);
    setIsSpeaking(true);
    setTimeout(() => setIsSpeaking(false), 7000);
  };

  const handleTriggerSos = () => {
    setSosSent(true);
    speak(t('sosTriggered'));
    void triggerSos({ patientId: 'MS-IND-89421', patientName, reason: 'Assistive Bar SOS' });
    if (onTriggerSos) onTriggerSos();
    setTimeout(() => setSosSent(false), 8000);
  };

  const containerStyle = prefs.highContrast
    ? 'bg-black text-yellow-300 border-2 border-yellow-400'
    : isAssistiveMode
    ? 'bg-[#163638] text-[#f2eee4] border border-[#285659] shadow-[var(--shadow-lg)]'
    : 'bg-white text-[#17383a] border border-[#dbe3dd] shadow-[var(--shadow-sm)]';

  return (
    <div className={`w-full rounded-[18px] p-3.5 sm:px-5 transition-colors ${containerStyle} ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Assistive Toggle & Label */}
        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            data-demo-target="assistive-mode-toggle"
            onClick={toggleAssistiveMode}
            className={`min-h-[40px] px-3.5 py-2 rounded-full text-[12px] sm:text-[13px] font-display font-bold flex items-center gap-2 transition cursor-pointer ${
              isAssistiveMode
                ? 'bg-[#366f68] text-white'
                : 'bg-[#edf2ed] hover:bg-[#e1e9e1] text-[#17383a] border border-[#dbe3dd]'
            }`}
            aria-pressed={isAssistiveMode}
          >
            <Accessibility className="w-4 h-4 shrink-0" />
            <span>{isAssistiveMode ? t('exitAssistiveMode') : t('assistiveMode')}</span>
          </button>

          <span
            className={`text-[12px] font-medium hidden md:inline-flex items-center gap-1.5 ${
              isAssistiveMode ? 'text-[#9ad0c6]' : 'text-[#536b60]'
            }`}
          >
            <HeartPulse className="w-3.5 h-3.5 text-[#366f68]" />
            <span>CareLink Active Monitoring</span>
          </span>
        </div>

        {/* Accessible Controls */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Font Scale Switcher */}
          <div
            className={`flex items-center p-1 rounded-full border text-[12px] ${
              isAssistiveMode
                ? 'bg-[#102e31] border-white/15'
                : 'bg-[#edf2ed] border-[#dbe3dd]'
            }`}
          >
            {[
              { id: 'normal' as const, label: 'A', title: 'Normal Text Scale' },
              { id: 'large' as const, label: 'A+', title: 'Large Text Scale (118%)' },
              { id: 'extra-large' as const, label: 'A++', title: 'Extra Large Text Scale (135%)' },
            ].map((scale) => {
              const active = prefs.fontSizeScale === scale.id;
              return (
                <button
                  key={scale.id}
                  type="button"
                  onClick={() => setFontSizeScale(scale.id)}
                  title={scale.title}
                  className={`min-w-[34px] min-h-[32px] px-2.5 py-1 rounded-full font-bold transition cursor-pointer ${
                    active
                      ? isAssistiveMode
                        ? 'bg-[#9ad0c6] text-[#102e31]'
                        : 'bg-[#17383a] text-[#f2eee4]'
                      : isAssistiveMode
                      ? 'text-[#c7dfd5] hover:text-white'
                      : 'text-[#536b60] hover:text-[#17383a]'
                  }`}
                >
                  {scale.label}
                </button>
              );
            })}
          </div>

          {/* High Contrast Toggle */}
          <button
            type="button"
            data-demo-target="assistive-contrast-toggle"
            onClick={() => setHighContrast(!prefs.highContrast)}
            className={`min-h-[40px] px-3 py-1.5 rounded-full text-[12px] font-semibold flex items-center gap-1.5 border transition cursor-pointer ${
              prefs.highContrast
                ? 'bg-yellow-400 text-black border-yellow-300 font-bold'
                : isAssistiveMode
                ? 'bg-[#102e31] text-[#f2eee4] border-white/15 hover:border-white/35'
                : 'bg-[#edf2ed] text-[#17383a] border-[#dbe3dd] hover:border-[#366f68]'
            }`}
            aria-pressed={prefs.highContrast}
            title={t('highContrast')}
          >
            <Eye className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{t('highContrast')}</span>
          </button>

          {/* Voice Readout Button */}
          <button
            type="button"
            onClick={() => {
              if (!prefs.ttsEnabled) setTtsEnabled(true);
              handleReadAloud();
            }}
            className={`min-h-[40px] px-3 py-1.5 rounded-full text-[12px] font-semibold flex items-center gap-1.5 border transition cursor-pointer ${
              isSpeaking
                ? 'bg-[#366f68] text-white border-[#366f68]'
                : isAssistiveMode
                ? 'bg-[#102e31] text-[#f2eee4] border-white/15 hover:border-white/35'
                : 'bg-[#edf2ed] text-[#17383a] border-[#dbe3dd] hover:border-[#366f68]'
            }`}
          >
            {isSpeaking ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5 text-[#366f68]" />}
            <span className="hidden sm:inline">{isSpeaking ? 'Stop Audio' : t('readAloud')}</span>
          </button>

          {/* Regional Language Selector */}
          <div className="relative">
            <button
              type="button"
              data-demo-target="assistive-lang-btn"
              onClick={() => setShowLanguageDropdown((prev) => !prev)}
              className={`min-h-[40px] px-3 py-1.5 rounded-full text-[12px] font-semibold flex items-center gap-1.5 border cursor-pointer transition ${
                isAssistiveMode
                  ? 'bg-[#102e31] text-[#f2eee4] border-white/15 hover:border-white/35'
                  : 'bg-[#edf2ed] text-[#17383a] border-[#dbe3dd] hover:border-[#366f68]'
              }`}
              aria-label="Select Language"
            >
              <Languages className="w-3.5 h-3.5 text-[#366f68]" />
              <span className="uppercase">{prefs.language}</span>
            </button>

            {showLanguageDropdown && (
              <div className="absolute right-0 top-full mt-1.5 w-40 rounded-[16px] bg-white border border-[#dbe3dd] p-1.5 shadow-[var(--shadow-lg)] z-50 text-[12px] font-medium space-y-1 text-[#17383a]">
                {[
                  { code: 'en' as const, label: 'English' },
                  { code: 'hi' as const, label: 'हिन्दी (Hindi)' },
                  { code: 'bn' as const, label: 'বাংলা (Bengali)' },
                ].map((l) => (
                  <button
                    key={l.code}
                    type="button"
                    data-demo-target={`assistive-lang-${l.code}`}
                    onClick={() => {
                      setLanguage(l.code);
                      setShowLanguageDropdown(false);
                    }}
                    className={`w-full text-left px-3 py-2 rounded-[10px] flex items-center justify-between cursor-pointer ${
                      prefs.language === l.code
                        ? 'bg-[#17383a] text-[#f2eee4] font-bold'
                        : 'text-[#17383a] hover:bg-[#edf2ed]'
                    }`}
                  >
                    <span>{l.label}</span>
                    {prefs.language === l.code && <Check className="w-3.5 h-3.5" />}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Focal Coral SOS Action */}
          <button
            type="button"
            onClick={handleTriggerSos}
            className={`min-h-[44px] px-4 sm:px-5 py-2 rounded-full text-[12px] sm:text-[13px] font-bold flex items-center gap-2 uppercase tracking-wide transition cursor-pointer ${
              sosSent
                ? 'bg-[#1f6b56] text-white'
                : 'bg-[#df6657] hover:bg-[#c54f40] text-white'
            }`}
          >
            {sosSent ? <Check className="w-4 h-4" /> : <ShieldAlert className="w-4 h-4" />}
            <span>{sosSent ? 'SOS Sent' : t('emergencySos')}</span>
          </button>
        </div>
      </div>

      {/* Expanded Assistive Telemetry Readout */}
      {isAssistiveMode && (
        <div className="mt-3.5 pt-3.5 border-t border-white/15 grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-[12px] tnum">
          <div className="p-2.5 rounded-xl bg-[#102e31] border border-white/10">
            <span className="text-[#9ad0c6] block text-[11px] uppercase font-bold">{t('heartRate')}</span>
            <p className="text-[18px] font-bold text-white leading-tight mt-0.5">74 bpm</p>
          </div>
          <div className="p-2.5 rounded-xl bg-[#102e31] border border-white/10">
            <span className="text-[#9ad0c6] block text-[11px] uppercase font-bold">{t('bloodOxygen')}</span>
            <p className="text-[18px] font-bold text-white leading-tight mt-0.5">98 %</p>
          </div>
          <div className="p-2.5 rounded-xl bg-[#102e31] border border-white/10">
            <span className="text-[#9ad0c6] block text-[11px] uppercase font-bold">{t('bloodPressure')}</span>
            <p className="text-[18px] font-bold text-white leading-tight mt-0.5">120/80</p>
          </div>
          <div className="p-2.5 rounded-xl bg-[#102e31] border border-white/10 flex flex-col justify-between">
            <span className="text-[#f5b4ab] block text-[11px] uppercase font-bold">Emergency Line</span>
            <a
              href="tel:108"
              className="mt-1 inline-flex items-center gap-1.5 text-[#f2eee4] hover:text-white font-bold text-[13px] underline"
            >
              <PhoneCall className="w-3.5 h-3.5 text-[#df6657]" />
              Dial 108 Ambulance
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
