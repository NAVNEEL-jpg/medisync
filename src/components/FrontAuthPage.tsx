'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import {
  Shield,
  Activity,
  QrCode,
  Phone,
  Fingerprint,
  Mail,
  Lock,
  Eye,
  EyeOff,
  User,
  Building2,
  FileBadge,
  HeartPulse,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  Stethoscope,
} from 'lucide-react';
import { useAuth, UserRole } from '@/context/AuthContext';
import { MediSyncLogo } from '@/components/MediSyncLogo';
import { Input } from '@/components/ui/Input';
import { TabBar } from '@/components/ui/TabBar';
import { Button } from '@/components/ui/Button';

interface FrontAuthPageProps {
  onEnterDashboard?: (targetRole?: UserRole) => void;
  onBack?: () => void;
}

interface ParsedAuthError {
  title: string;
  message: string;
  suggestion?: string;
  type:
    | 'unauthorized_domain'
    | 'email_in_use'
    | 'invalid_credential'
    | 'user_not_found'
    | 'general';
}

function parseAuthError(err: unknown): ParsedAuthError {
  const error = err as { code?: string; message?: string };
  const code = error?.code || '';
  const msg = error?.message || 'Authentication failed. Please try again.';

  if (code === 'auth/unauthorized-domain' || msg.includes('unauthorized-domain')) {
    return {
      type: 'unauthorized_domain',
      title: 'Domain Authorization Pending',
      message: 'This domain is not yet whitelisted in your Firebase Auth settings.',
      suggestion: 'Use an instant demo portal below or create a local profile right now.',
    };
  }
  if (code === 'auth/email-already-in-use' || msg.includes('already registered')) {
    return {
      type: 'email_in_use',
      title: 'Account Already Registered',
      message: 'An account with this email already exists in MediSync.',
      suggestion: 'Switched to Sign In so you can enter your password directly.',
    };
  }
  if (
    code === 'auth/user-not-found' ||
    msg.includes('user-not-found') ||
    msg.includes('No account found')
  ) {
    return {
      type: 'user_not_found',
      title: 'Account Not Found',
      message: 'No existing MediSync profile matched those credentials.',
      suggestion: 'Switched to Create Account so you can register in under a minute.',
    };
  }
  if (
    code === 'auth/wrong-password' ||
    code === 'auth/invalid-credential' ||
    msg.includes('Incorrect password')
  ) {
    return {
      type: 'invalid_credential',
      title: 'Incorrect Email or Password',
      message: 'The password did not match our records for this account.',
      suggestion: 'Check spelling or launch the instant Citizen or Doctor demo below.',
    };
  }
  return {
    type: 'general',
    title: 'Verification Attention Required',
    message: msg.replace(/^Firebase:\s*/i, '').replace(/\(auth\/.*?\)\.?/g, '').trim(),
  };
}

export function FrontAuthPage({ onEnterDashboard, onBack }: FrontAuthPageProps) {
  const { signIn, signUpCitizen, signUpOrganisation, quickLoginAs } = useAuth();

  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [authRole, setAuthRole] = useState<'citizen' | 'organisation'>('citizen');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [authError, setAuthError] = useState<ParsedAuthError | null>(null);
  const [authNotice, setAuthNotice] = useState<{ title: string; message: string } | null>(null);
  const [isEmailSubmitting, setIsEmailSubmitting] = useState(false);
  const [isOrgSubmitting, setIsOrgSubmitting] = useState(false);
  const isAnySubmitting = isEmailSubmitting || isOrgSubmitting;

  // Citizen fields
  const [citizenName, setCitizenName] = useState('');
  const [aadhaarNumber, setAadhaarNumber] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [bloodGroup, setBloodGroup] = useState('O+');

  // Organisation fields
  const [orgName, setOrgName] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [officerName, setOfficerName] = useState('');
  const [orgType, setOrgType] = useState('Hospital & Trauma Center');
  const [orgPhone, setOrgPhone] = useState('');

  const handleAadhaarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/\D/g, '').slice(0, 12);
    const formatted = raw.replace(/(\d{4})(?=\d)/g, '$1 ');
    setAadhaarNumber(formatted);
  };

  const validateAadhaarAndPhone = () => {
    const cleanAadhaar = aadhaarNumber.replace(/\s/g, '');
    if (!cleanAadhaar) {
      throw new Error('Aadhaar number is required. Please enter your 12-digit Aadhaar number.');
    }
    if (cleanAadhaar.length !== 12) {
      throw new Error(`Aadhaar number must be exactly 12 digits (currently ${cleanAadhaar.length}).`);
    }
    const cleanPhone = phoneNumber.replace(/\D/g, '');
    if (!cleanPhone) {
      throw new Error('Mobile number is required. Please enter your mobile number.');
    }
    if (cleanPhone.length < 10) {
      throw new Error(`Mobile number must be at least 10 digits (currently ${cleanPhone.length}).`);
    }
    return { cleanAadhaar, cleanPhone };
  };

  const handleCitizenSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthNotice(null);
    setIsEmailSubmitting(true);

    try {
      if (authMode === 'login') {
        await signIn(email, password);
        onEnterDashboard?.('PATIENT');
      } else {
        validateAadhaarAndPhone();
        await signUpCitizen({
          name: citizenName,
          aadhaarNumber,
          phoneNumber,
          email,
          password,
          bloodGroup,
        });
        onEnterDashboard?.('PATIENT');
      }
    } catch (err) {
      const parsed = parseAuthError(err);
      if (parsed.type === 'user_not_found') {
        setAuthMode('signup');
        setAuthNotice({
          title: 'No Account Found: Switched to Sign Up',
          message: 'Complete your Aadhaar and mobile details below to activate your health vault.',
        });
      } else if (parsed.type === 'email_in_use') {
        setAuthMode('login');
        setAuthNotice({
          title: 'Account Already Exists: Switched to Sign In',
          message: 'Enter your password below to unlock your existing health vault.',
        });
      } else {
        setAuthError(parsed);
      }
    } finally {
      setIsEmailSubmitting(false);
    }
  };

  const handleOrgSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthNotice(null);
    setIsOrgSubmitting(true);

    try {
      if (authMode === 'login') {
        await signIn(email, password);
        onEnterDashboard?.('DOCTOR');
      } else {
        await signUpOrganisation({
          orgName,
          licenseNumber,
          officerName,
          orgType,
          phoneNumber: orgPhone,
          email,
          password,
        });
        onEnterDashboard?.('DOCTOR');
      }
    } catch (err) {
      const parsed = parseAuthError(err);
      if (parsed.type === 'user_not_found') {
        setAuthMode('signup');
        setAuthNotice({
          title: 'Facility Not Found: Switched to Registration',
          message: 'Enter your institutional license and nodal officer details below.',
        });
      } else if (parsed.type === 'email_in_use') {
        setAuthMode('login');
        setAuthNotice({
          title: 'Facility Already Registered: Switched to Sign In',
          message: 'Sign in with your facility email and credentials below.',
        });
      } else {
        setAuthError(parsed);
      }
    } finally {
      setIsOrgSubmitting(false);
    }
  };

  const cleanAadhaarDigits = aadhaarNumber.replace(/\s/g, '').length;
  const isAadhaarComplete = cleanAadhaarDigits === 12;
  const isPhoneValid = phoneNumber.replace(/\D/g, '').length >= 10;

  return (
    <div className="min-h-screen w-full bg-[#f5f7f4] text-[#17383a] grid lg:grid-cols-12">
      {/* Left Desktop Proof Panel (Deep Pine Anchor #163638) */}
      <aside className="hidden lg:flex lg:col-span-5 bg-[#163638] text-[#f2eee4] p-10 xl:p-12 flex-col justify-between border-r border-[#102e31]">
        <div className="space-y-8">
          <MediSyncLogo size={42} inverted subtitle="Emergency Medical Database" />

          <div className="space-y-4 pt-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[12px] font-semibold text-[#9ad0c6]">
              <span className="w-2 h-2 rounded-full bg-[#df6657]" />
              <span>HL7 FHIR R4 / ABDM Schema-Aligned Vault</span>
            </div>

            <h1 className="font-serif font-normal text-[44px] xl:text-[50px] leading-[1.0] tracking-[-0.02em] text-[#f2eee4]">
              Universal Emergency Medical Vault
            </h1>

            <p className="text-[15px] text-[#c7dfd5] leading-relaxed">
              Medical history at responders&apos; fingertips when seconds matter. Connect trauma bays, ambulances, ASHA kiosks, and citizen health IDs seamlessly.
            </p>
          </div>

          {/* Triage Visual Frame */}
          <div className="relative rounded-[20px] overflow-hidden border border-white/15 bg-[#102e31] group">
            <Image
              src="/login-hero.jpg"
              alt="MediSync Emergency Field Triage"
              width={640}
              height={260}
              className="w-full h-52 object-cover object-center opacity-85"
            />
            <div className="p-4 bg-[#102e31]/95 border-t border-white/10 flex items-center justify-between gap-3">
              <div>
                <p className="text-[14px] font-bold text-[#f2eee4] tnum">
                  &lt; 8.4s Average EMT Scan
                </p>
                <p className="text-[12px] text-[#9ad0c6]">Aadhaar Format &amp; ABDM Schema-Aligned</p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-[#df6657] text-white text-[11px] font-bold">
                24/7 Ready
              </span>
            </div>
          </div>

          {/* 3 Verification Pillars */}
          <div className="grid grid-cols-3 gap-2.5">
            {[
              { icon: Shield, title: 'Aadhaar Biometric', desc: '12-digit patient ID' },
              { icon: Activity, title: 'Break-Glass Audit', desc: 'Tamper-evident ER log' },
              { icon: QrCode, title: 'Zero-Battery QR', desc: 'Instant camera triage' },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="p-3 rounded-[14px] bg-white/[0.05] border border-white/10 space-y-1"
                >
                  <Icon className="w-4 h-4 text-[#9ad0c6]" />
                  <p className="text-[12px] font-bold text-[#f2eee4] leading-tight">
                    {item.title}
                  </p>
                  <p className="text-[11px] text-[#b4ccc8] leading-tight">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>

        <p className="text-[12px] text-[#9ad0c6]/80 pt-6 border-t border-white/10">
          National Health Vault · End-to-End Encrypted Consent Ledger
        </p>
      </aside>

      {/* Right Workspace Column (Warm Clinical Paper #f5f7f4) */}
      <main className="lg:col-span-7 flex flex-col justify-center px-5 py-8 sm:px-10 lg:px-14">
        <div className="w-full max-w-[520px] mx-auto space-y-5">
          {/* Compact Mobile Header */}
          <div className="lg:hidden flex items-center justify-between gap-2">
            <MediSyncLogo size={34} subtitle={null} />
            <div className="flex items-center gap-2 shrink-0">
              {onBack && (
                <button
                  type="button"
                  onClick={onBack}
                  className="px-3 py-1.5 rounded-full bg-white border border-[#bacbc1] text-[12px] font-semibold text-[#17383a] cursor-pointer"
                >
                  ← Overview
                </button>
              )}
              <span className="hidden xs:inline-flex px-2.5 py-1 rounded-full bg-[#e5f1ec] border border-[#b5d9ca] text-[11px] font-bold text-[#164e3e] tnum">
                &lt; 8.4s EMT
              </span>
            </div>
          </div>

          {/* Elevated Paper Card */}
          <div className="bg-white rounded-[24px] border border-[#dbe3dd] p-6 sm:p-8 shadow-[var(--shadow-lg)] space-y-5">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#366f68]">
                National Health Vault · ABDM Node
              </span>
              <h2 className="font-serif text-[30px] sm:text-[34px] leading-tight text-[#17383a] mt-1">
                {authMode === 'login' ? 'Access your medical portal' : 'Register verified vault'}
              </h2>
              <p className="text-[14px] text-[#536b60] mt-1">
                Instant triage telemetry and longitudinal health timeline across India.
              </p>
            </div>

            {/* Citizen vs Hospital Role Toggle */}
            <div className="space-y-3">
              <TabBar
                fullWidth
                activeTab={authRole}
                onTabChange={(id) => {
                  setAuthRole(id as 'citizen' | 'organisation');
                  setAuthError(null);
                  setAuthNotice(null);
                }}
                tabs={[
                  {
                    id: 'citizen',
                    label: 'Citizen / Patient',
                    icon: <User className="w-3.5 h-3.5" />,
                  },
                  {
                    id: 'organisation',
                    label: 'Doctor / Hospital',
                    icon: <Building2 className="w-3.5 h-3.5" />,
                  },
                ]}
              />

              <TabBar
                fullWidth
                size="sm"
                variant="underline"
                activeTab={authMode}
                onTabChange={(id) => {
                  setAuthMode(id as 'login' | 'signup');
                  setAuthError(null);
                  setAuthNotice(null);
                }}
                tabs={[
                  { id: 'login', label: 'Sign in with existing credentials' },
                  { id: 'signup', label: 'Create new verified profile' },
                ]}
              />
            </div>

            {/* Auto-Switch Contextual Notice */}
            {authNotice && (
              <div
                role="status"
                className="p-3.5 rounded-[12px] bg-[#edf2ed] border border-[#366f68]/40 flex items-start gap-2.5 text-[13px]"
              >
                <CheckCircle2 className="w-4 h-4 text-[#366f68] shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-[#17383a]">{authNotice.title}</p>
                  <p className="text-[#536b60] mt-0.5">{authNotice.message}</p>
                </div>
              </div>
            )}

            {/* Auth Error Box */}
            {authError && (
              <div
                role="alert"
                className="p-3.5 rounded-[12px] bg-[#f5e4dc] border border-[#f2b7ad] flex items-start gap-2.5 text-[13px]"
              >
                <AlertCircle className="w-4 h-4 text-[#9b2c1f] shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-[#9b2c1f]">{authError.title}</p>
                  <p className="text-[#7c2318] mt-0.5">{authError.message}</p>
                  {authError.suggestion && (
                    <p className="text-[#536b60] text-[12px] mt-1 font-medium">
                      {authError.suggestion}
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* CITIZEN FORM */}
            {authRole === 'citizen' ? (
              <form onSubmit={handleCitizenSubmit} className="space-y-3.5">
                {authMode === 'signup' && (
                  <>
                    <div className="p-3 rounded-[10px] bg-[#edf2ed] border border-[#dbe3dd] text-[12px] text-[#536b60]">
                      Enter your 12-digit Aadhaar number and mobile number for ABDM record indexing.
                    </div>

                    <Input
                      label="Full legal name"
                      value={citizenName}
                      onChange={(e) => setCitizenName(e.target.value)}
                      icon={<User className="w-4 h-4" />}
                      required
                    />

                    <Input
                      label="Aadhaar number (12 digits)"
                      value={aadhaarNumber}
                      onChange={(e) => {
                        handleAadhaarChange(e);
                        if (authError) setAuthError(null);
                      }}
                      icon={<Fingerprint className="w-4 h-4" />}
                      state={isAadhaarComplete ? 'success' : 'default'}
                      helperText={
                        isAadhaarComplete
                          ? 'Valid 12 digits'
                          : `${cleanAadhaarDigits} / 12 digits`
                      }
                      required
                    />

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <Input
                        label="Mobile number"
                        type="tel"
                        value={phoneNumber}
                        onChange={(e) => {
                          setPhoneNumber(e.target.value);
                          if (authError) setAuthError(null);
                        }}
                        icon={<Phone className="w-4 h-4" />}
                        state={isPhoneValid ? 'success' : 'default'}
                        required
                      />

                      <div>
                        <label
                          htmlFor="auth-blood-group"
                          className="block text-[11px] font-semibold text-[#536b60] mb-1"
                        >
                          Blood Group
                        </label>
                        <select
                          id="auth-blood-group"
                          value={bloodGroup}
                          onChange={(e) => setBloodGroup(e.target.value)}
                          className="ms-select h-12"
                        >
                          {['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'].map((bg) => (
                            <option key={bg} value={bg}>
                              {bg}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </>
                )}

                <Input
                  label="Email address"
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (authError) setAuthError(null);
                  }}
                  icon={<Mail className="w-4 h-4" />}
                  required
                />

                <Input
                  label="Password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (authError) setAuthError(null);
                  }}
                  icon={<Lock className="w-4 h-4" />}
                  rightAction={
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="text-[#536b60] hover:text-[#17383a] p-1 cursor-pointer"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  }
                  required
                />

                <Button
                  type="submit"
                  fullWidth
                  size="lg"
                  loading={isAnySubmitting}
                  iconRight={<ArrowRight className="w-4 h-4" />}
                >
                  {authMode === 'login' ? 'Sign In to Citizen Vault' : 'Create Verified Citizen Vault'}
                </Button>

                {/* Instant Demo Launchers */}
                <div className="pt-3 border-t border-[#dbe3dd]">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#536b60] mb-2">
                    Instant demo access (no signup needed)
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        quickLoginAs('PATIENT');
                        onEnterDashboard?.('PATIENT');
                      }}
                      className="min-h-[38px] px-3.5 py-1.5 rounded-full bg-[#e5f1ec] hover:bg-[#d3e8df] text-[#164e3e] border border-[#b5d9ca] text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <HeartPulse className="w-3.5 h-3.5" />
                      <span>Instant Demo Citizen</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        quickLoginAs('DOCTOR');
                        onEnterDashboard?.('DOCTOR');
                      }}
                      className="min-h-[38px] px-3.5 py-1.5 rounded-full bg-[#edf2ed] hover:bg-[#e1e9e1] text-[#17383a] border border-[#dbe3dd] text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Stethoscope className="w-3.5 h-3.5 text-[#366f68]" />
                      <span>Demo Doctor</span>
                    </button>
                  </div>
                </div>
              </form>
            ) : (
              /* ORGANISATION FORM */
              <form onSubmit={handleOrgSubmit} className="space-y-3.5">
                {authMode === 'signup' && (
                  <>
                    <Input
                      label="Hospital or Clinic Name"
                      value={orgName}
                      onChange={(e) => setOrgName(e.target.value)}
                      icon={<Building2 className="w-4 h-4" />}
                      required
                    />

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <Input
                        label="NMC / HFR License No."
                        value={licenseNumber}
                        onChange={(e) => setLicenseNumber(e.target.value)}
                        icon={<FileBadge className="w-4 h-4" />}
                        required
                      />
                      <Input
                        label="Nodal Officer Name"
                        value={officerName}
                        onChange={(e) => setOfficerName(e.target.value)}
                        icon={<User className="w-4 h-4" />}
                        required
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label
                          htmlFor="auth-org-type"
                          className="block text-[11px] font-semibold text-[#536b60] mb-1"
                        >
                          Facility Category
                        </label>
                        <select
                          id="auth-org-type"
                          value={orgType}
                          onChange={(e) => setOrgType(e.target.value)}
                          className="ms-select h-12"
                        >
                          <option>Hospital &amp; Trauma Center</option>
                          <option>Rural Health &amp; ASHA Kiosk</option>
                          <option>Emergency EMS Ambulance</option>
                          <option>Diagnostic &amp; Pathology Hub</option>
                        </select>
                      </div>

                      <Input
                        label="Contact phone"
                        type="tel"
                        value={orgPhone}
                        onChange={(e) => {
                          setOrgPhone(e.target.value);
                          if (authError) setAuthError(null);
                        }}
                        icon={<Phone className="w-4 h-4" />}
                        required
                      />
                    </div>
                  </>
                )}

                <Input
                  label="Official facility email"
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (authError) setAuthError(null);
                  }}
                  icon={<Mail className="w-4 h-4" />}
                  required
                />

                <Input
                  label="Security password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (authError) setAuthError(null);
                  }}
                  icon={<Lock className="w-4 h-4" />}
                  rightAction={
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="text-[#536b60] hover:text-[#17383a] p-1 cursor-pointer"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  }
                  required
                />

                <Button
                  type="submit"
                  fullWidth
                  size="lg"
                  loading={isAnySubmitting}
                  iconRight={<ArrowRight className="w-4 h-4" />}
                >
                  {authMode === 'login' ? 'Authorize ER Terminal' : 'Register Healthcare Facility'}
                </Button>

                <div className="pt-3 border-t border-[#dbe3dd]">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#536b60] mb-2">
                    Instant clinical preview
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        quickLoginAs('DOCTOR');
                        onEnterDashboard?.('DOCTOR');
                      }}
                      className="min-h-[38px] px-3.5 py-1.5 rounded-full bg-[#fef3c7] hover:bg-[#fde68a] text-[#854d0e] border border-[#f2cf79] text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Stethoscope className="w-3.5 h-3.5" />
                      <span>Instant Demo Hospital</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        quickLoginAs('PATIENT');
                        onEnterDashboard?.('PATIENT');
                      }}
                      className="min-h-[38px] px-3.5 py-1.5 rounded-full bg-[#edf2ed] hover:bg-[#e1e9e1] text-[#17383a] border border-[#dbe3dd] text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <HeartPulse className="w-3.5 h-3.5 text-[#366f68]" />
                      <span>Demo Citizen</span>
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>

          <p className="text-center text-[12px] text-[#536b60]">
            © 2026 MediSync CareLink · Navneel Dutta &amp; Saptarshi Adhikari · HL7 FHIR R4 / ABDM Schema-Aligned
          </p>
        </div>
      </main>
    </div>
  );
}
