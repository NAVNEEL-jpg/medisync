<div align="center">

  <img src="public/medisync-logo.jpg" alt="MediSync CareLink Logo" width="120" style="border-radius: 20%; box-shadow: 0 10px 25px rgba(0,0,0,0.15);" />

  # 🏥 MediSync CareLink
  ### *Technology That Cares. Healthcare That Reaches Everyone.*
  #### **Design for Bharat Challenge 2026 — Category 2: Accessible Healthcare & Assistive Tech (Swasthya)**

  [![Next.js 16](https://img.shields.io/badge/Next.js-16.3.5-black?style=for-the-badge&logo=next.js&logoColor=white)](https://nextjs.org/)
  [![React 19](https://img.shields.io/badge/React-19.2.8-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
  [![Google Gemini](https://img.shields.io/badge/AI-Google%20Gemini%203-4285F4?style=for-the-badge&logo=google&logoColor=white)](https://ai.google.dev/)
  [![Firebase](https://img.shields.io/badge/Firebase-Firestore%20%26%20Auth-FFCA28?style=for-the-badge&logo=firebase&logoColor=black)](https://firebase.google.com/)
  [![ESP32 IoT](https://img.shields.io/badge/Hardware-ESP32--WROOM--32D%20%7C%20MAX30102%20%7C%20MPU6050-E7352C?style=for-the-badge)](firmware/esp32_carelink_main.ino)
  [![ABDM & HL7 FHIR](https://img.shields.io/badge/Schema-HL7%20FHIR%20R4%20%7C%20ABDM%20Aligned-10B981?style=for-the-badge)](https://abdm.gov.in/)
  [![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=for-the-badge)](LICENSE)

  <p align="center">
    <b>An assistive healthcare & IoT ecosystem uniting an ESP32-WROOM-32D direct-Wi-Fi wearable pendant (3.7V 320mAh Li-Po + CAD 3D showcase), an ABDM/FHIR schema-aligned health vault, CSPRNG per-device authentication, and a 5-workspace care network.</b>
  </p>

  <p align="center">
    <a href="https://github.com/NAVNEEL-jpg/medisync"><b>💻 GitHub Repository</b></a> •
    <a href="#-quick-links--judge-evaluation-fast-track"><b>⚡ Judge Evaluation Track</b></a> •
    <a href="docs/CARELINK_ARCHITECTURE.md"><b>🏛️ Architecture Guide</b></a> •
    <a href="docs/DEVICE_INTEGRATION.md"><b>🔌 Hardware Guide</b></a> •
    <a href="docs/API_DOCUMENTATION.md"><b>📡 API Reference</b></a>
  </p>

  <br/>

  <img src="public/emergency_wallet_card_ad.jpg" alt="MediSync CareLink Banner" width="900" style="border-radius: 14px; border: 1px solid rgba(0,0,0,0.1); box-shadow: 0 12px 30px rgba(0,0,0,0.12);" />

</div>

---

## ⚡ Quick Links & Judge Evaluation Fast-Track

> **Welcome Design for Bharat Challenge Judges!** MediSync CareLink is pre-configured with 4 instant-evaluation personas so you can test all patient, caregiver, doctor, and rural kiosk workflows in seconds without manual sign-up:

| Persona | Test Email / ID | Default Role | Key Capabilities to Test |
| :--- | :--- | :--- | :--- |
| **Rajesh Kumar Sharma** *(Elderly Citizen / Patient)* | `rajesh.sharma@gmail.com` | `PATIENT` | Assistive Mode (En/Hi/Bn), Revocable QR Triage Token, CareLink Device Pairing, Google Gemini AI Chat, Vitals Logs |
| **Ananya Sharma** *(Family Caregiver)* | `ananya.sharma@carelink.in` | `CAREGIVER` | Scoped Patient Consent, Real-Time Telemetry Feeds, Suspected Fall Alerts, Medication Adherence, Emergency Dial Ring |
| **Dr. Vivek Mehra** *(Trauma ER Lead)* | `dr.mehra@sms.hospital.in` | `DOCTOR` | Emergency Triage Break-Glass, IoT Live Telemetry Graphs, Suspected Fall Timeline, Source-Attributed AI Summaries |
| **Sunita Sharma** *(ASHA Camp Facilitator)* | `asha.sunita@health.rajasthan.gov.in` | `CAMP_WORKER` | Offline-First Outreach Kiosk, IndexedDB Sync Queue, Local Laminated QR Card Generation |
| **Vikram Nair** *(IoT Fleet Security Admin)* | `admin@medisync-carelink.org` | `ADMIN` | Provision CSPRNG Bearer tokens, rotate/revoke devices, inspect 401/403 auth logs, dispatch `BUZZ_LOCATE` commands |

> [!NOTE]
> **Truthful Simulation & Certification Boundary:** Demo workspaces clearly distinguish seeded simulated readings (`Simulated Twin`) from real `LIVE_HARDWARE` telemetry. Data structures align with HL7 FHIR R4 and ABDM conventions as a pre-sandbox prototype; live SMS/112 telephony and government ABDM/Aadhaar production APIs are not active without external carrier/sandbox credentials.

### Architecture Highlights (v2.0 Integrated)
1. **Direct ESP32 Wi-Fi First:** Each physical unit (`ESP32-WROOM-32D` + `MAX30102` + `MPU6050` + `0.96" OLED` + tactile `SOS` + `85dB Piezo` + `3.7V 320mAh Li-Po`) authenticates directly over HTTPS using a per-device Bearer token provisioned once in **Admin Device Management** (`clk_...`) and stored hashed (`HMAC-SHA256`) in Firestore.
2. **Two-Way Sync & Offline Idempotency:** Firmware supports a separated **10-second Potential Fall countdown** (`DETECTED -> VERIFYING -> CONFIRMED`) distinct from instant `MANUAL_SOS`, queues telemetry/events offline, deduplicates retries via `clientEventId`, reports heartbeats (`/api/devices/heartbeat`), polls zero-PHI thresholds (`/api/devices/config`), and acknowledges remote locate pings (`/api/devices/commands`).
3. **Single-Context 3D CAD Explorer (`@react-three/fiber` v9 + `drei` `<View>`):** Saptarshi Adhikari's CareLink 3D pendant runs on 1 persistent WebGL `<Canvas>` context across Hero, Wearable Lanyard, Interactive Hotspots, and Logged-In Hardware Twins—while **lazy-loading the 10 heavy internal CAD `.glb` models (~22 MB)** only when a user opens Exploded Parts mode.

### 🚀 10-Second Quick Start
1. Open the app locally (`npm run dev` at `http://localhost:3000`).
2. Explore the interactive **Hero 3D Pendant** (`Standby / SOS / Fall`) and scroll to **Explore CareLink Inside & Out** (`Wearable Lanyard`, `Inspect Exterior`, or on-demand `Exploded Parts`).
3. Use the role switcher to test **Patient**, **Caregiver**, **Doctor**, **ASHA Kiosk**, and **Admin** (`AdminDeviceManager`).
4. In Patient View, enable **Assistive Mode** for WCAG AAA high contrast, scalable typography, trilingual (`En / Hi / Bn`) TTS, and revocable QR tokens.

---

## 📸 Interface Gallery & Live Screenshots

<table width="100%">
  <tr>
    <td width="50%" align="center">
      <b>1. Universal Emergency Access & Registration Portal</b><br/><br/>
      <img src="public/screenshots/01_landing_portal.png" alt="MediSync Access Portal" style="border-radius: 10px; border: 1px solid rgba(0,0,0,0.1);" />
      <br/><i>Dual Citizen &amp; Hospital ER Node gateway with 1-click evaluation access.</i>
    </td>
    <td width="50%" align="center">
      <b>2. Citizen Health Chart &amp; Real-Time Vitals Grid</b><br/><br/>
      <img src="public/screenshots/02_citizen_vitals_dashboard.png" alt="Citizen Health Records Dashboard" style="border-radius: 10px; border: 1px solid rgba(0,0,0,0.1);" />
      <br/><i>Live updates for BP, Heart Rate, SpO2, Blood Sugar, and clinical diagnostics.</i>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <b>3. 24/7 Google Gemini Clinical AI Assistant</b><br/><br/>
      <img src="public/screenshots/03_gemini_ai_assistant.png" alt="Google Gemini AI Clinical Guide" style="border-radius: 10px; border: 1px solid rgba(0,0,0,0.1);" />
      <br/><i>Natural language triage, symptom assessment, and lifestyle clinical guidance.</i>
    </td>
    <td width="50%" align="center">
      <b>4. National Emergency Hotlines &amp; Outbreak Radar</b><br/><br/>
      <img src="public/screenshots/04_emergency_wire_contacts.png" alt="National Emergency Contacts &amp; Live Outbreak Radar" style="border-radius: 10px; border: 1px solid rgba(0,0,0,0.1);" />
      <br/><i>Direct toll-free access to 112, 108, 104, Poison Control, and live WHO alerts.</i>
    </td>
  </tr>
  <tr>
    <td colspan="2" align="center">
      <b>5. Interactive Onboarding &amp; Health Profile Setup Modal</b><br/><br/>
      <img src="public/screenshots/05_new_user_onboarding_modal.png" alt="New User Onboarding Setup Modal" width="600" style="border-radius: 10px; border: 1px solid rgba(0,0,0,0.1);" />
      <br/><i>Fresh, unpopulated vault for new citizens with quick-toggle chips for allergies &amp; conditions.</i>
    </td>
  </tr>
</table>

---

## 🚨 The Problem — The "Golden Hour" Crisis

In emergency medicine, the **"Golden Hour"** refers to the first 60 minutes following severe trauma or acute physiological distress (cardiac arrest, stroke, anaphylaxis). Timely, informed medical intervention during this period drastically reduces mortality:

* **150,000+ Preventable Deaths Annually in India**: Emergency responders and trauma doctors frequently treat unconscious or disoriented patients with **zero known medical history**.
* **Lethal Drug Contraindications & Allergies**: Administering Penicillin to a patient with severe anaphylactic allergies or high-dose NSAIDs during active ulcer/gastric bleeding can be fatal.
* **Hidden Surgical Implants**: Performing emergency high-field MRIs on patients with non-conditional pacemakers, older aneurysm clips, or non-compatible orthopedic implants causes irreversible internal injury.
* **Fragmented Health Data & Lost Paper Prescriptions**: Health data in India remains locked in disparate private EHR silos, paper files, or unstandardized WhatsApp PDFs.
* **Rural & Disaster Disconnect**: Primary Health Centres (PHCs) and outreach medical camps lack real-time digital sync with tertiary trauma hospitals.

---

## 💡 The MediSync Solution

**MediSync** bridges the critical gap between **Citizens**, **First Responders / Paramedics**, and **Tertiary Care Hospitals** via a unified, ABDM & HL7 FHIR-compliant national emergency health vault:

```
┌────────────────┐      Scan QR / Tap NFC      ┌──────────────────────────────┐
│ Emergency Hero │ ──────────────────────────> │ Instant Paramedic Triage HUD │
│  Wallet Card   │    Zero Login Required     │ • Blood Group & Critical Alert│
│  (NFC + QR)    │    "Break-Glass" Protocol  │ • Severe Drug Allergies       │
└────────────────┘                             │ • Stents, Implants & Pacemaker│
                                               │ • 1-Click SOS Dispatch       │
                                               └──────────────────────────────┘
```

1. **Zero-Latency Emergency Wallet Card & QR**: First responders scan the physical or digital card to instantly view life-critical data (Blood Group, Penicillin/NSAID allergies, Stents, Organ Donor status, Emergency Contacts) without needing the patient's phone password.
2. **AI-Powered Clinical Intelligence (Google Gemini 3)**:
   - **Patient Assistant**: Natural language symptom assessment, lab value interpretation, and contextual physician consultation prep.
   - **Physician Assistant**: Automatic extraction and structured population of diagnostic markers, surgical history, and drug interaction risks.
3. **Dual-Sided Unified Ecosystem**:
   - **Citizen Health Vault**: Self-sovereign health management, digital prescriptions, lab trends, and physical card delivery.
   - **Hospital / Doctor Terminal**: High-throughput Aadhaar/Phone/QR lookup, instant diagnostic and prescription authoring, verified facility QR nodes.
4. **Economically Sustainable Healthcare Network**:
   - Citizens obtain durable waterproof PVC NFC/QR Smart Cards for ₹150.
   - Partner hospitals and trauma centers receive a **5% recurring community partner commission** per card issued using their institutional referral code, creating self-funding public health infrastructure.
5. **National Grid Standards Compliance**: Built following the **Ayushman Bharat Digital Mission (ABDM)** schema and **HL7 FHIR v4.3** healthcare interoperability specifications.

---

## 🏗️ System Architecture

MediSync is designed with a modern, resilient, high-availability architecture combining Next.js 16 App Router, Firebase Cloud Services, and Google Gemini Generative AI:

```mermaid
flowchart TB
    subgraph Clients["Access Touchpoints"]
        C1["📱 Citizen Mobile & Desktop Web"]
        C2["🚑 Paramedic / ER Emergency Scanner"]
        C3["🏥 Hospital Trauma & Doctor Terminal"]
        C4["⛺ Rural Outreach Camp Kiosk"]
    end

    subgraph Edge["Next.js 16 Edge / Serverless Core"]
        R1["App Router & SSR Pages"]
        R2["API Gateways (/api/gemini, /api/news, /api/patients)"]
        R3["Break-Glass Emergency Protocol Engine"]
        R4["Audit Logging & Access Verifier"]
    end

    subgraph AI["Google GenAI Intelligence Layer"]
        G1["Gemini 3.7 Flash (Primary)"]
        G2["Gemini 3.5 Flash-Lite (Fallback)"]
        G3["Gemini 3.8 Flash (High-Context)"]
        G_Engine["Multi-Model Fallback Engine\n(src/lib/gemini.ts)"]
    end

    subgraph Data["Persistence & External Services"]
        F1[("Firebase Firestore DB\n(Encrypted Medical Records)")]
        F2["Firebase Auth\n(Aadhaar / Email / Google / Demo)"]
        N1["Global Medical Surveillance News API"]
        S1["ABDM / HL7 FHIR v4.3 Data Schema"]
    end

    Clients --> Edge
    Edge <--> G_Engine
    G_Engine --> G1
    G_Engine --> G2
    G_Engine --> G3
    Edge <--> F1
    Edge <--> F2
    Edge <--> N1
    F1 --- S1
```

### ⏱️ Emergency "Break-Glass" Triage Protocol Flow

```mermaid
sequenceDiagram
    autonumber
    actor FirstResponder as 🚑 Paramedic / ER Doctor
    participant Card as 🪪 Physical / Digital QR Card
    participant Gate as 🛡️ MediSync Emergency Gateway
    participant Vault as 🗄️ Patient Health Vault
    actor Contact as 📞 Next-of-Kin Emergency Contact

    FirstResponder->>Card: Scans QR / Taps NFC on patient
    Card->>Gate: Requests Emergency Triage Profile
    Gate->>Vault: Retrieves encrypted baseline vitals, blood group, allergies, implants
    Vault-->>Gate: Returns life-critical emergency payload
    Gate-->>FirstResponder: Displays High-Contrast Emergency HUD (No Login Wall)
    Note over FirstResponder: Identifies Penicillin anaphylaxis & LAD Stent within 3 seconds
    FirstResponder->>Gate: Triggers 1-Click SOS Dispatch
    Gate-->>Contact: Broadcasts automated emergency alert & hospital admission coordinate
```

---

## ✨ Key Features & Capabilities

### 1. 🪪 Emergency QR & NFC Smart Card
* **Zero-Login Quick Scan**: Instant triage landing screen designed for high-stress emergency environments.
* **Dynamic Patient QR & Real-Time Sync**: Every citizen and hospital-enrolled patient receives their individual QR code encoding real-time health updates, vital signs, allergies, and complete audit trails (*when it was updated and by whom*).
* **Individual Unique ID System**: Standardized clinical identifiers (e.g. `ID: MS-IND-DQ1Q1` / `#MS-IND-XXXXX`) generated across both citizen signup and hospital intake.
* **Life-Saving Critical Badges**: Blood Group, Organ Donor status, DNR (Do Not Resuscitate) flag, and primary emergency contacts.
* **MRI Safety Warnings**: Explicit flags for stents, pacemakers, and metallic orthopedic implants with conditional magnetic resonance specifications.
* **Badge Download & Print Modals**: High-contrast, printable badges with QR codes and unique IDs for patient physical wallets and bed-side hospital charts.
* **Emergency Ad & Referral Integration**: Integrated hospital referral discount code and physical card order tracker.

### 2. 🤖 Google Gemini Clinical AI Intelligence
* **Multi-Model Fallback Pipeline (`src/lib/gemini.ts`)**: Built with automatic cascading failover across `gemini-3.7-flash`, `gemini-3.5-flash-lite`, `gemini-3.8-flash`, and `gemini-3.5-flash` ensuring zero downtime during critical health queries.
* **Interactive AI Health Companion (`AiHealthBot.tsx`)**: Empathetic, conversational healthcare educator providing structured symptom breakdown, red-flag detection, and tailored physician consultation questions.
* **Smart Form Auto-Fill**: Ingests natural language symptom descriptions and automatically categorizes them into Diagnostics, Prescriptions, or Surgical logs.
* **Drug Interaction Guard**: Cross-references new medications against recorded patient allergies and existing prescription regimens.

### 3. 👤 Citizen Health Vault (`ClientDashboard.tsx`)
* **Unified Health Records**: Complete timeline of laboratory diagnostics, digital prescriptions, and surgical interventions.
* **Editable Records with Audit History**: Citizens can edit all baseline records (Diagnostics, Medications, Surgeries, Allergies) anytime while preserving previous historical records and revision stamps.
* **Dynamic Vitals Monitor**: Blood Pressure, Heart Rate, SpO2, Fasting Blood Glucose, and Body Temperature with normal/elevated/critical visual status indicators.
* **Comprehensive Onboarding & Profile Sync**: Self-serve health setup modal for new citizens capturing Aadhaar verification, emergency nominees, and known chronic conditions.
* **Download & Print Vault Summary**: 1-click formatted medical report export for physical doctor appointments.

### 4. 🏥 Hospital & Trauma Center Terminal (`HospitalDashboard.tsx`)
* **Manual Patient Enrollment Modal (`HospitalEnrollPatientModal.tsx`)**:
  - Direct hospital intake form capturing demographics (Name, Age, Gender, Blood Group), Phone, Email, 12-digit Aadhaar Number, and optional 14-digit ABHA ID (`91-XXXX-XXXX-XXXX`).
  - Baseline vitals recording (HR, BP, SpO2, Temp) and drug/food allergies.
  - Multi-file medical document upload (discharge summaries, lab reports, previous prescriptions) with file size metrics.
  - Instant generation of an individual unique ID (e.g. `ID: MS-IND-DQ1Q1`) and dynamic QR code.
* **Enrolled Hospital Patients Directory & Sub-Database**:
  - Live, searchable hospital patient registry (filter by Name, Unique ID, or Phone) persisted in local hospital sub-database.
  - Quick-view patient cards highlighting Unique ID, ABHA ID badges, document counts, blood groups, and baseline vitals.
  - Instant action buttons: **"View QR & ID"** modal (with 1-click ID copy and printable badge) and **"Open Clinical Vault"** to triage immediately.
* **Validated Hospital Barcode / QR Scanner (`HospitalQrScannerModal.tsx`)**:
  - Real-time webcam/mobile camera stream scanner, image file upload scanner, and test sample barcodes powered by `jsqr`.
  - **Strict MediSync Verification**: Strictly filters and validates QR codes—immediately flags non-registered or foreign QR codes with an alert (`⛔ Access Denied: Unregistered QR Code...`) and prevents unauthorized ingestion.
  - Valid MediSync QR codes are automatically decoded, parsed, registered into the hospital sub-database, and opened in the triage workspace.
* **Instant Multi-Identifier Lookup**: Retrieve existing patient records by MediSync Vault ID, Aadhaar Number, or Mobile Number.
* **Direct Clinical Charting**: In-ward physician entry for lab diagnostics, prescription changes, and surgical discharge logs.
* **Facility QR Node Generator**: Dedicated hospital lobby kiosk QR allowing arriving emergency walk-ins to check in instantly.
* **5% Partner Referral Monetization Hub**: Real-time revenue analytics tracking cards issued, referral discount usage, and monthly hospital commission payouts.

### 5. 🌍 Global Medical News & Outbreak Radar (`GlobalMedicalNews.tsx`)
* **Real-Time Surveillance**: Dynamic ticker and dispatches covering critical outbreaks, WHO advisories, and Class I drug safety recalls.
* **Live News API & Fallback Intelligence**: Seamless integration with live NewsAPI feeds and curated clinical intelligence alerts.

### 6. ⛺ Assistance Camp Kiosk (`AssistanceCampKiosk.tsx`)
* **Rural Health Outreach**: Lightweight interface designed for community health workers (ASHA / ANM) to conduct field health drives, register unbanked citizens, and log baseline vitals.

---

## 💻 Tech Stack & Standards

| Layer | Technology | Details / Rationale |
| :--- | :--- | :--- |
| **Frontend Framework** | **Next.js 16.3.5 (App Router)** | TurboPack optimized, React Server Components + Client interactivity |
| **UI Library** | **React 19.2.8** | Modern concurrent rendering and state primitives |
| **Styling & Theme** | **Tailwind CSS v4 & Vanilla CSS** | Custom medical-grade design tokens, dark navy & warm ivory aesthetic, accessible contrast |
| **Typography** | **Google Fonts** | Outfit (Modern Display), Playfair Display (Clinical Heritage), DM Sans (Legibility) |
| **Generative AI** | **Google GenAI SDK (`@google/genai`)** | Multi-model fallback across Gemini 3.7 / 3.5 / 3.8 Flash |
| **Backend & Database**| **Firebase Firestore & Auth** | Real-time database, role-based authorization, and instant persistence |
| **QR Code Engine** | **`qrcode.react`** | High-density SVG/Canvas vector QR code rendering |
| **QR/Barcode Scanner** | **`jsqr`** | Client-side pure JavaScript camera and image QR/barcode decoding with strict verification |
| **Icons** | **Lucide React** | Crisp, lightweight medical and clinical iconography |
| **Healthcare Standard**| **ABDM & HL7 FHIR v4.3** | National Digital Health Mission schema interoperability |
| **Security** | **AES-256 & TLS 1.3** | Field-level encryption for sensitive health identifiers |

---

## 🧪 Step-by-Step Judge Walkthrough

Follow this 3-minute walkthrough to experience MediSync's complete end-to-end workflow:

### Step 1: Citizen Emergency Card & Vault Experience
1. Navigate to the landing page and click **"Quick Demo: Patient View"**.
2. You will be logged in as **Rajesh Kumar Sharma** (Pre-populated with cardiovascular stent history, penicillin allergy, and hypertension vitals).
3. **Tab 1 ("My Health Records")**:
   - Scroll through Diagnostics, Prescriptions, and Surgical Logs.
   - In the **AI Symptoms Assistant** box, enter: *"I have had mild chest tightness and lightheadedness since yesterday"* and click **"Analyze with Gemini AI"**.
   - Notice how Gemini extracts clinical triage parameters and automatically populates the appropriate medical record form!
4. **Tab 2 ("Emergency Card")**:
   - View the high-contrast **Digital Emergency Wallet Card**.
   - Inspect the **QR Code Node** designed for first responders.
   - Click **"Print Emergency Card"** or **"Download Card"** to test export functionality.
5. **Tab 5 ("Get Physical Card")**:
   - Notice the physical Smart NFC/QR card ordering portal (₹150).
   - In the Hospital Referral field, enter `SMS-JAIPUR-42` and click **"Apply Code"** to verify the 5% partner discount!

### Step 2: Test the Floating Gemini Health Companion
1. Click the circular **AI Health Assistant icon** in the bottom-right corner.
2. Ask a medical question, for example: *"Can I take Ibuprofen if I am already on Clopidogrel and have asthma?"*
3. Watch MediSync AI leverage the patient's active medication and allergy context to deliver a clear, structured warning about NSAID-antiplatelet bleeding risks.

### Step 3: Switch to Hospital & ER Trauma Terminal
1. In the top navigation bar, click **"Switch to Hospital View"**.
2. You are now logged in as **Dr. Vivek Mehra (ER Trauma Lead, SMS Medical College Hospital)**.
3. **Manual Patient Enrollment (`+ Enroll New Patient`)**:
   - Click the blue **"+ Enroll New Patient"** button in the header.
   - Enter Demographics (Name, Age, Gender, Blood Group), Contact Phone, Email, 12-digit Aadhaar Number, and optional 14-digit ABHA ID (`91-XXXX-XXXX-XXXX`).
   - Enter baseline vitals (HR, BP, SpO2, Temp) and allergies (e.g. `Sulfa drugs, Latex`).
   - Attach medical documents (discharge summary, lab test results) and notice the file size tracker and attachment preview.
   - Click **"Register & Generate MediSync ID"** — observe the generated unique ID (e.g. `ID: MS-IND-DQ1Q1`) and dynamic QR code with immediate badge print/download options!
4. **Strict Barcode / QR Scanner (`📷 Scan Patient Barcode/QR`)**:
   - Click **"Scan Patient Barcode/QR"** in the top action bar.
   - Test scanning with your camera, uploading a QR image, or clicking **"Test Registered Patient QR"**.
   - Notice the strict security gate: scanning non-registered/foreign barcodes prompts a prominent alert (`⛔ Access Denied: Unregistered QR Code...`), while scanning valid MediSync codes decodes all vitals, adds the patient to the hospital directory, and opens their chart immediately!
5. **Enrolled Hospital Patients Directory**:
   - Scroll down to the **"Enrolled Hospital Patients Directory"** on the triage screen.
   - Search patients in real-time by Name, Unique ID (`#MS-IND-...`), or Phone number.
   - Click **"View QR & ID"** on any patient card to inspect and copy their unique ID or display/print their QR badge.
   - Click **"Open Clinical Vault"** to instantly load their clinical chart into the physician workspace.
6. **Patient Search & Break-Glass Lookup**:
   - In the search bar, enter `9876543210` or `MS-IND-89421` and click **"Search Vault"**.
   - Rajesh's complete clinical record instantly loads into the trauma terminal.
7. **Clinical Entry**:
   - Select **"Add Diagnostic Report"**, enter `Troponin I`, value `0.04`, unit `ng/mL`, status `NORMAL`, and submit.
   - The diagnostic timeline updates in real-time.
8. **Partner Commission Tab**:
   - Click **"5% Partner Commission"** in the sidebar.
   - View the hospital's unique referral code (`SMS-JAIPUR-42`), commission ledger, and monthly payout tracker.

---

## 🛠️ Local Development & Setup

### Prerequisites
* **Node.js**: `v20.x` or higher (Node 22 LTS recommended)
* **npm**: `v10.x` or higher
* **Git** installed on your system

### 1. Clone the Repository
```bash
git clone https://github.com/NAVNEEL-jpg/medisync.git
cd medisync
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Environment Configuration
Create a `.env.local` file in the root directory (you can copy `.env.example`):
```bash
cp .env.example .env.local
```

Populate the required environment keys:
```env
# Google Gemini API Key (Get free key at: https://aistudio.google.com/)
GEMINI_API_KEY=your_gemini_api_key_here

# Optional: NewsAPI Key for Live Global Medical Intelligence (https://newsapi.org/)
NEWS_API_KEY=your_news_api_key_here

# Optional: Firebase Configuration (The app runs in offline demo mode if omitted)
NEXT_PUBLIC_FIREBASE_API_KEY=your_firebase_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your-app.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your-project-id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your-app.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your-messaging-sender-id
NEXT_PUBLIC_FIREBASE_APP_ID=your-app-id
```

> **Note**: If Firebase or NewsAPI keys are not provided, MediSync gracefully defaults to its built-in clinical mock database and verified medical news feed, allowing offline testing and evaluation.

### 4. Run Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

### 5. Production Build Verification
To ensure all TypeScript types and Turbopack routes compile cleanly:
```bash
npm run build
npm run start
```

---

## 📂 Project Directory Structure

```
medisync/
├── .github/                       # GitHub issue & PR templates
│   ├── ISSUE_TEMPLATE/
│   │   ├── bug_report.md
│   │   └── feature_request.md
│   └── PULL_REQUEST_TEMPLATE.md
├── firmware/
│   ├── carelink_provisioning.example.h  # Per-device Wi-Fi & Bearer token header template (raw secret git-ignored)
│   └── esp32_carelink_main.ino          # Direct HTTPS firmware (fall countdown, offline queue, commands)
├── public/
│   └── models/                          # CareLink 3D GLBs & binary scan (10 exploded CAD models lazy-loaded on demand)
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── devices/                 # register, credentials/{rotate,revoke}, telemetry, events, sos, heartbeat, config, commands, status
│   │   │   ├── events/[eventId]/        # Event lifecycle acknowledgment
│   │   │   ├── qr/                      # Revocable CSPRNG QR token issuance & verification
│   │   │   ├── gemini/                  # Google Gemini assistive clinical endpoints
│   │   │   ├── news/live/               # Outbreak ticker (graceful without optional NEWS_API_KEY)
│   │   │   └── patients/                # Vitals, events, lookup & profile updates
│   │   └── emergency/[id]/              # Read-only emergency lookup w/ server revocation gate
│   ├── components/
│   │   ├── three/                       # CareLinkThreeProvider, CareLinkCanvasInner, HeroPendantView, PendantExplorer3D, HardwarePodView
│   │   ├── AdminDeviceManager.tsx       # Section 30 Admin fleet provisioning, secret rotation/revocation & auth logs
│   │   ├── CaregiverDashboard.tsx       # Caregiver Command Desk + shared 3D pod twin
│   │   ├── ClientDashboard.tsx          # Citizen Health Vault
│   │   ├── DeviceManagement.tsx         # Paired hardware inspector + simulation controls
│   │   ├── EmergencyWalletCard.tsx      # GPU CSS 3D spatial flip card + revocable token QR
│   │   ├── HospitalDashboard.tsx        # Doctor & Trauma Center ER Terminal
│   │   └── PatientQRCode.tsx            # Server-backed revocable QR badge
│   └── lib/
│       ├── deviceAuth.ts                # CSPRNG token issuance, HMAC-SHA256 hashing, Bearer & RBAC guards
│       ├── firebaseAdmin.ts             # Modular Firebase Admin SDK w/ env warning fallback
│       └── types.ts                     # HL7 FHIR R4 & Section 30 IoT types
├── ARCHITECTURE.md                # In-depth architectural & technical specification
├── CONTRIBUTING.md                # Open source contribution guidelines
├── LICENSE                        # MIT License
├── README.md                      # Primary project documentation
└── package.json                   # Dependencies and build scripts
```

---

## 🔒 Security, Privacy & Compliance

Healthcare applications demand uncompromising standards of privacy and security:

1. **Role-Based Access Control (RBAC)**: Strict segregation of privileges between Citizens, Clinicians, Paramedics, and Camp Volunteers.
2. **Emergency Break-Glass Protocol**: Immediate access is strictly constrained to life-critical emergency fields (blood type, allergies, implants, emergency contacts). Sensitive past records, diagnostic notes, and full history remain gated.
3. **Immutable Access Audit Logs**: Every emergency triage scan or clinical chart edit generates an immutable audit record with timestamp, accessor license number, and facility geolocation.
4. **Data Sovereignty & Encryption**: High-grade AES-256 encryption at rest and TLS 1.3 in transit, engineered to comply with India's Digital Personal Data Protection (DPDP) Act and ABDM consent guidelines.

---

## 🗺️ Roadmap & Future Vision

- [x] **Phase 1: Emergency QR Vault & Clinical Triage Core** *(Completed)*
- [x] **Phase 2: Google Gemini Clinical AI Assistant with Multi-Model Fallback** *(Completed)*
- [x] **Phase 3: Hospital Partner Terminal & 5% Referral Commission Engine** *(Completed)*
- [ ] **Phase 4: Official ABDM Milestone M1, M2, M3 Sandbox Integration**: Direct linkage with government-issued ABHA (Ayushman Bharat Health Account) IDs.
- [ ] **Phase 5: BLE Ambulance Beacon Integration**: Bluetooth Low Energy beacons in ambulances automatically retrieving incoming patient vitals within 50-meter radius.
- [ ] **Phase 6: Offline PWA & Mesh Sync**: Peer-to-peer Wi-Fi Direct sync for disaster relief zones and remote defense medical camps.

---

### Subdomain & Multi-Page Routing (`src/proxy.ts`)

Every showcase section, slide, and role workspace runs on a dedicated Next.js App Router path with automatic host-header subdomain rewrites in [`src/proxy.ts`](file:///d:/Projects/medicync/src/proxy.ts):

| Dedicated Route | Subdomain Host | Purpose |
| :--- | :--- | :--- |
| `/` | Apex / `medisync-signal4.vercel.app` | Executive Overview, Hero 3D Preview & Route Hub |
| `/hardware` | `hardware.<your-domain>` | Full-stage 3D Pendant & Lazy-Loaded 10-Part Exploded CAD BOM |
| `/architecture` | `arch.<your-domain>` | 4-Layer System Architecture, Offline Recovery & Reality Check |
| `/care-in-practice/[stage]` | `tour.<your-domain>` | 8 Deep-Linkable Slides (`01-standby` .. `08-er-break-glass`) w/ En/Hi/Bn TTS |
| `/simulation` | `live.<your-domain>` | Synchronized 3-View Care Circle Simulation Console |
| `/vault` | `vault.<your-domain>` | Citizen / Patient Health Vault & Assistive Mode |
| `/caregiver` | `caregiver.<your-domain>` | Family & Caregiver Command Desk + Lifecycle Feed |
| `/er-triage` | `er.<your-domain>` | Doctor / Hospital ER Break-Glass Terminal |
| `/asha` | `asha.<your-domain>` | ASHA Rural Camp Offline-First Enrollment Kiosk |
| `/admin/devices` | `admin.<your-domain>` | Section 30 Admin Device Provisioning, Rotation & Revocation |
| `/emergency` & `/emergency/[id]` | `qr.<your-domain>` | Public Responder Zero-Battery QR Lookup |

**Vercel Custom Subdomain Setup:** In Vercel Dashboard -> **Project Settings -> Domains**, attach each wildcard or explicit subdomain (`hardware.yourdomain.com`, `vault.yourdomain.com`, `admin.yourdomain.com`, etc.) with CNAME pointing to `cname.vercel-dns.com`. Next.js `src/proxy.ts` rewrites incoming requests transparently while leaving `/api/*`, `/models/*`, and direct path routes unaffected.

---

## 🎙️ Two-Role Voice Architecture (Edge Neural TTS Narration vs. Indian-English ASR)

MediSync separates voice synthesis and speech recognition cleanly so the Vercel Next.js deployment remains lightweight with zero PyTorch/CUDA or browser ONNX/WASM lag:

1. **Under-8-Minute `"Automate"` Demo Narrator (Zero-Lag Microsoft Edge Neural TTS):**
   - [`src/lib/demoVoiceEngine.ts`](src/lib/demoVoiceEngine.ts) delivers instant zero-hang playback for the 38-step tour using pre-generated static MP3s ([`public/audio/demo/studio-duo/`](public/audio/demo/studio-duo)) paired with live serverless synthesis at [`/api/tts/narrate`](src/app/api/tts/narrate/route.ts) via [`msedge-tts`](https://www.npmjs.com/package/msedge-tts).
   - Features NotebookLM-style two-host dialogue defaults — **Studio Duo (`duo-studio`)** pairing **Host A Andrew (`en-US-AndrewMultilingualNeural`)** + **Host B Ava (`en-US-AvaMultilingualNeural`)**, **Indian English Duo (`duo-india`)** pairing **Prabhat (`en-IN-PrabhatNeural`)** + **Neerja Expressive (`en-IN-NeerjaExpressiveNeural`)**, plus 20 ranked Tier 1 (S-Tier), Tier 2 (A-Tier), and Tier 3 (B-Tier) voices with phonetic creator pronunciation (`spokenText`), clean subtitles (`subtitleText`), and browser/caption fallback inside an ultra-minimal bottom pill ([`DemoDirectorOverlay.tsx`](src/components/DemoDirectorOverlay.tsx)).
2. **Patient Emergency Voice Input (Speech-to-Text / ASR):**
   - [`src/components/EmergencyVoiceCommandModal.tsx`](src/components/EmergencyVoiceCommandModal.tsx) (`Voice SOS` button) + [`src/app/api/asr/transcribe/route.ts`](src/app/api/asr/transcribe/route.ts) capture spoken Indian-English commands via `WHISPER_ASR_ENDPOINT` (external fine-tuned Svarah Whisper service), `OPENAI_API_KEY` (`whisper-1`), Gemini multimodal audio ASR, or browser `SpeechRecognition` (`lang="en-IN"`), parsing intents cleanly in [`src/lib/voiceCommandParser.ts`](src/lib/voiceCommandParser.ts).
   - **External `AI4Bharat/Svarah` + `openai/whisper` Fine-Tuning Workflow:** Kept strictly decoupled in [`asr-offline-module/`](asr-offline-module/README.md) (`train_whisper_svarah.py` + `inference_whisper_svarah.py` with LoRA/PEFT support and `--serve` FastAPI mode).

---

## 👥 Creators & Attribution

- **Navneel Dutta** *(EEE, IEM, 2nd Year)* — MediSync Digital Health Vault, Backend APIs, Section 30 Security Architecture & Multi-Persona Clinical Portal
- **Saptarshi Adhikari** *(AIML, MSIT, 2nd Year)* — CareLink 3D Hardware CAD Visualization (`public/models/`), Pendant Stages, & Embedded Concept
- **Live Deployment:** [https://medisync-signal4.vercel.app](https://medisync-signal4.vercel.app)
- **Repository:** [https://github.com/NAVNEEL-jpg/medisync](https://github.com/NAVNEEL-jpg/medisync)
- **License:** [MIT](LICENSE)
