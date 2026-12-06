# MediSync CareLink — Subdomain Routing & Vercel Setup (`src/proxy.ts`)

Every major showcase view and clinical workspace runs natively on **dedicated App Router paths** (`/hardware`, `/vault`, etc.) **and** maps automatically to dedicated product subdomains via Next.js 16 [`src/proxy.ts`](../src/proxy.ts).

---

## 1. Subdomain-to-Route Mapping

| Incoming Subdomain Host | Internal Next.js Rewrite | Purpose |
| :--- | :--- | :--- |
| Apex (`medisync-signal4.vercel.app`) | `/` | Overview Hero 3D Twin, Golden Hour Stats, Live Wire |
| `hardware.<your-domain>` | `/hardware` | Interactive 3D CAD Explorer (11 `.glb` assets) |
| `arch.<your-domain>` | `/architecture` | 4-Layer Direct Wi-Fi Spec & Reality Check |
| `tour.<your-domain>` | `/care-in-practice` (e.g. `/04-family-notify`) | 8-Stage Interactive Journey (`En` / `Hi` / `Bn` TTS) |
| `live.<your-domain>` | `/simulation` | Synchronized Tri-Pane Simulation Console |
| `vault.<your-domain>` | `/vault` | Citizen Health Vault, AAA Mode, Gemini AI & QR |
| `caregiver.<your-domain>` | `/caregiver` | Family Caregiver Desk & Alert Lifecycle |
| `er.<your-domain>` | `/er-triage` | Attending ER Doctor Break-Glass Terminal |
| `asha.<your-domain>` | `/asha` | Offline-First Rural ASHA Outreach Kiosk |
| `admin.<your-domain>` | `/admin/devices` | Section 30 Admin Device Provisioning & Auth Logs |
| `qr.<your-domain>` | `/emergency` (and `/emergency/[id]`) | Zero-Battery Unpowered Responder QR Lookup |

---

## 2. How [`src/proxy.ts`](../src/proxy.ts) Works

1. Reads `x-forwarded-host` (or fallback `host`) header and parses the leading subdomain token.
2. Skips passthrough apex hosts (`localhost`, `127.0.0.1`, `www`, `medisync-signal4`, `medisync-carelink`).
3. Strictly bypasses rewrite hooks for `/api/*`, `/_next/*`, `/models/*`, `/audio/*`, and static file extensions (`*.glb`, `*.mp3`, `*.png`, etc.).
4. Rewrites page requests internally using `NextResponse.rewrite(...)` with an `x-carelink-subdomain` header so single-canvas WebGL assets and API endpoints resolve identically under any subdomain or direct path.

---

## 3. Deploying Custom Subdomains on Vercel

1. Open **Vercel Dashboard → Project Settings → Domains**.
2. Add your custom apex domain and either wildcard `*.yourdomain.com` or individual subdomains (`hardware.yourdomain.com`, `vault.yourdomain.com`, `er.yourdomain.com`, `admin.yourdomain.com`, `qr.yourdomain.com`).
3. Configure DNS `CNAME` records pointing each subdomain to `cname.vercel-dns.com`.
4. Test local host overrides anytime via HTTP header:
   ```bash
   curl -H "Host: hardware.medisync-signal4.vercel.app" http://127.0.0.1:3000/
   ```
