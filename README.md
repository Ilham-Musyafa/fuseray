# ⚡ FuseRay — Interactive Electrical Wiring Lab & 3-Agent AI Mentor

🔗 **Live Demo:** [https://fuseray.vercel.app](https://fuseray.vercel.app)  
📦 **GitHub:** [https://github.com/Ilham-Musyafa/fuseray](https://github.com/Ilham-Musyafa/fuseray)

**FuseRay** is an installable Progressive Web App (PWA) built for **ForgeHacks December 2026 (AI + Education Track)**. Designed from real vocational high school (*SMK Teknik Instalasi Listrik*) experience, FuseRay lets students practice residential lighting and 3-phase industrial motor control wiring safely in the browser—with real-time deterministic circuit physics, global regional electrical standards, a 2-probe digital multimeter, and a coordinated **3-Agent AI Mentor** that inspects their live JSON netlist.

---

## 🎯 The Problem

Vocational electrical students and beginners face two hard barriers:
1. **High hardware cost:** Training panels with DIN rails, MCBs, ELCBs, magnetic contactors, thermal overload relays (TOR), lamps, and 3-phase motors cost hundreds of dollars per workbench.
2. **Real safety hazards:** A single wiring mistake—such as bridging Phase to Neutral or switching Neutral instead of Phase—causes short circuits, tripped breakers, damaged equipment, or electric shock risk.

## 💡 The Solution

FuseRay turns any school laptop or Android phone into a zero-risk, **multi-standard** 2.5D electrical training workbench:
- **Interactive 2.5D Wiring Panel (SVG) with Live Internal Schematics:** Click brass terminals pin-to-pin to route color-coded conductors with **90° Panel Duct orthogonal routing** (click-to-bend waypoints + custom Wire Color Studio). Switches display **live animated internal contact schematics** (SPST, SPDT wiper, and 4-pin Cross X-bridge) so learners see how contacts move inside the housing.
- **4 Global Regional Electrical Standards:** Switch instantly between **IEC / PUIL (230V · Type F)**, **NEC / US (120V · NEMA Type B)**, **BS 7671 / UK (230V · Type G)**, and **JIS / Japan (100V · Type A)**—updating wire color codes, nominal voltage, and authentic 2.5D wall socket faces automatically.
- **Real Diagnostic Instruments & Web Audio SFX:**
  - **2-Probe Digital Multimeter (AVO Meter):** Probe any two terminals for live AC Voltage (`230V~` / `120V~` / `100V~`) and Continuity (`0.2 Ω · BEEP`).
  - **Live Testpen:** Touch any pin for `⚡ LIVE` vs `✓ 0V SAFE` detection, plus SVG Arc Flash spark and procedural Web Audio SFX.
- **Module 1 — Residential Lighting & Protection (8 Levels):**
  - Level 1: Single-Pole Switch + Lamp + Grounded Socket
  - Level 2: Dual-Gang Series Switch + 2 Lamps
  - Level 3: Two-Way (Hotel / Staircase) Switch
  - Level 4: 3-Way Cross (Intermediate 4-Pin) Switch
  - Level 5: Dual-Group Panel (`6A` Lighting + `10A` Grounded Socket)
  - Level 6: **Custom Panel Sandbox** (Drag-and-drop hardware with 10px grid snap, `+ Add Hardware` toolbar, JSON Export/Import)
  - Level 7: **ELCB / RCCB 30mA Earth-Leakage Protection** (with interactive `T · TEST 30mA` trip button)
  - Level 8: **LDR Photocell Automatic Garden Lamp** (with interactive `🌙 NIGHT / ☀️ DAY` sensor toggle)
- **Module 2 — 3-Phase Industrial Motor Control (2 Levels):**
  - Level 1: **3-Phase DOL Starter** — MCB → TOR (`95–96 NC` with **TEST TRIP / RESET**) → Stop PB (`NC`) → Start PB (`NO`) → Contactor `KM1` (`A1–A2` & `13–14` self-holding) → Spinning 1.5 kW Motor.
  - Level 2: **3-Phase Motor Forward–Reverse** — Dual contactors `KM1 (FWD · CW ↻)` & `KM2 (REV · CCW ↺)` with directional push-button interlock.
- **1-Click Judge Presets & Mobile-First UX:** Load **Correct Wiring**, **Short-Circuit**, or **Fault** presets in 1 click; enjoy a 1-row Desktop topbar, native 3-tab Mobile bottom bar (`Board | AI Mentor | Tools`), Light/Dark modes, Google Sans typography, and `EN | ID` bilingual toggle.

---

## 🤖 3-Agent AI Architecture (Not a Thin Chatbot Wrapper)

Instead of passing raw chat text to a generic LLM, FuseRay runs a **deterministic nodal graph solver** (`src/engine/circuitSolver.ts`) and feeds the exact **JSON netlist + simulation telemetry** through a coordinated **3-Agent Pipeline** (`src/agents/mentorPipeline.ts`):

```text
[2.5D SVG Wiring Board] ──▶ [Deterministic BFS Circuit Solver]
                                       │
                        JSON Netlist + Fault Telemetry
                                       ▼
          ┌──────────────────────────────────────────────┐
          │         Coordinated 3-Agent Pipeline         │
          │                                              │
          │  1. Safety & Netlist Inspector Agent         │
          │     Scores IEC 60364/PUIL compliance (0-100) │
          │     & detects floating / bypassed hardware   │
          │                     ▼                        │
          │  2. Fault Troubleshooter Agent (Adaption)    │
          │     Calls /api/adaption-troubleshoot proxy   │
          │     for pin-by-pin root cause & repair steps │
          │     (clickable steps highlight 2.5D pins!)   │
          │                     ▼                        │
          │  3. Lab Coach Agent                          │
          │     Contextualizes clicked component pins    │
          │     & unlocks the next vocational challenge  │
          └──────────────────────────────────────────────┘
                                       │
                                       ▼
                [Live Multi-Agent Execution Trace Panel]
```

---

## 🏆 ForgeHacks Sponsor Integrations

- **Vixentio (Multi-Agent Coordination):** Coordinated 3-Agent pipeline (`Inspector → Troubleshooter → Lab Coach`) with a live **Trace** tab displaying each agent's role, provider, latency (ms), input/output summary, and status.
- **Adaption (AI Troubleshooting Layer):** Agent 2 connects to Vercel serverless endpoint [`api/adaption-troubleshoot.ts`](api/adaption-troubleshoot.ts) powered by `ADAPTION_API_KEY` (with seamless deterministic fallback when offline in PWA mode).
- **Prelint (PR-Driven Quality Workflow):** Built incrementally across **14 focused Pull Requests** (`PR #1` Foundation → `PR #14` Live Switch Schematics, ELCB/LDR & Motor Forward–Reverse) with 16 automated Vitest unit tests and zero Oxlint warnings.

---

## 🚀 Local Development & 1-Click Vercel Deploy

```bash
npm install
npm run dev       # Local dev server (http://localhost:5173)
npm test          # Run 16 Vitest unit tests (solver + 3-agent pipeline)
npm run lint      # Zero-warning Oxlint check
npm run build     # Production TypeScript + Vite PWA bundle
```

### Deploy to Vercel
1. Import `Ilham-Musyafa/fuseray` in [Vercel](https://vercel.com/new).
2. Add optional environment variable `ADAPTION_API_KEY` (see `.env.example`) to enable live Adaption API responses on `/api/adaption-troubleshoot`.
3. Click **Deploy** — `vercel.json` automatically configures SPA routing, PWA `no-cache` headers for `sw.js`, and the serverless API proxy.

---

## 📁 Project Structure

```text
├── api/
│   └── adaption-troubleshoot.ts     # Vercel serverless proxy for Adaption AI
├── public/
│   └── fuseray-lighting-bank.json   # Downloadable lighting circuits JSON bank
├── src/
│   ├── agents/
│   │   ├── mentorPipeline.ts        # 3-Agent AI coordinator & trace builder
│   │   └── mentorPipeline.test.ts   # Pipeline unit tests
│   ├── components/
│   │   ├── board/
│   │   │   ├── Component25D.tsx     # 2.5D SVG hardware (MCB, ELCB, LDR, Switches, TOR, KM1/KM2, Motor)
│   │   │   └── WiringBoard25D.tsx   # Interactive SVG panel, 90° Duct, Drag Edit, Testpen & Multimeter
│   │   └── mentor/
│   │       └── MentorPanel.tsx      # Score gauge, clickable repair steps, Trace & Wire Color Studio
│   ├── data/
│   │   ├── lightingExercises.ts     # 10 exercises (Module 1 + Sandbox + Module 2) & judge presets
│   │   └── regionalStandards.ts     # IEC/PUIL, NEC US, BS 7671 UK, JIS JP standards
│   ├── engine/
│   │   ├── circuitSolver.ts         # Deterministic BFS nodal solver (ELCB, LDR, CW/CCW latching)
│   │   └── circuitSolver.test.ts    # 13 solver unit tests
│   ├── i18n/translations.ts         # Full EN | ID dictionary
│   ├── store/useLabStore.ts         # Zustand state (wires, drag layout, sandbox, instruments, theme)
│   └── utils/soundFx.ts             # Procedural Web Audio API SFX
└── vercel.json
```

