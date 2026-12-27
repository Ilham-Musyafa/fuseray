# ⚡ FuseRay — Interactive Electrical Wiring Lab & 3-Agent AI Mentor

🔗 **Live Demo:** [https://fuseray.vercel.app](https://fuseray.vercel.app)  
📦 **GitHub:** [https://github.com/Ilham-Musyafa/fuseray](https://github.com/Ilham-Musyafa/fuseray)

**FuseRay** is an installable Progressive Web App (PWA) built for **ForgeHacks December 2026 (AI + Education Track)**. Designed for beginners, students, hobbyists, and practicing electricians alike, FuseRay turns any laptop or phone into a zero-risk, true-to-life **2.5D / Semi-3D electrical training workbench**—powered by a deterministic nodal circuit physics solver, real-time open-circuit diagnostics, global electrical standards, an offline blueprint importer, and a coordinated **3-Agent Socratic AI Mentor**.

---

## 🎯 The Problem

Learning real-world residential lighting and 3-phase industrial wiring faces three steep barriers:
1. **High hardware cost:** DIN-rail training boards with MCBs, ELCB/RCCBs, contactors, thermal overload relays (TOR), switches, dimmers, sensors, and 3-phase motors cost hundreds of dollars per workbench.
2. **Real safety hazards:** A single wiring mistake—bridging Phase to Neutral, switching Neutral instead of Phase, omitting Protective Earth (PE), or wiring an unbalanced ELCB neutral—causes short circuits, tripped breakers, equipment damage, or fatal shock risk.
3. **Zero immediate explanation for beginners:** When a lamp fails to light up during practice, beginners rarely know *why* (open Neutral, switch still OFF, missing Phase feed, or 0V same-potential wiring).

---

## 💡 Key Features

### 1. Realistic 2.5D / Volumetric Semi-3D Wiring Workbench
- **36 Pure-White Studio Hardware Assets & 46-Component Visual Catalog:** Browse mechanical switches (Single, Series, Triple, 2-Way Hotel, 4-Pin Cross, DPST, Pull-Cord, Bell Push, Combo), Smart & Sensor devices (Rotary Dimmer, LDR Photocell, PIR Motion, DIN Time Switch, Capacitive Touch, RF Remote, Wi-Fi Relay, Keycard), Protection & Distribution (MCB, ELCB 30mA, RCBO, SPD, kWh Meter, Impulse Relay, PE/N Busbars, Junction Box), and 16 Lamp/Load types with standard wattage pickers.
- **Volumetric 3D Desk Mode & Night Room Lux Preview:** Tilt and rotate the workbench in semi-3D, toggle **Night Room View** to preview real Watt/Lux light pools, and snap components cleanly with **Canva-style Smart Alignment Guides**.
- **Horizontal 90° Board Rotation + Orientation Lock:** Rotate the panel 90° horizontally for generous portrait-phone wiring, and lock orientation (`🔒`) to prevent accidental rotation or 3D tilt shifts while routing wires.
- **90° Industrial Panel Duct Routing & Wire Color Studio:** Click brass pins to couple/branch wires cleanly with click-to-bend waypoints, magnetic snap, and standards-compliant conductor colors.

### 2. Real-Time Deterministic Physics & Open-Circuit Diagnostics
- **Deterministic Nodal Solver (`src/engine/circuitSolver.ts`):** Models real MCB thermal/magnetic trips, ELCB 30mA current-balance physics (`ΣI ≠ 0`), 400V line-to-line short circuits, contactor self-holding (`13–14 NO`) & interlock (`21–22 NC`), TOR `95–96` trips, per-phase load balancing (`R / S / T`), and PE earth bonding.
- **"Why Isn't My Lamp Lighting Up?" Live Diagnostics:** When simulation runs and a load stays dark, FuseRay automatically explains the exact real-world electrical cause: *Open Neutral (N)*, *Controlling Switch Still OFF*, *Sensor in Daylight/Standby*, *Open Phase (L)*, *Same-Potential 0V (L–L or N–N)*, *Branch MCB OFF*, *Unwired Load*, or *Ungrounded Live Socket*.
- **Diagnostic Instruments & Web Audio SFX:** Live **Testpen** (custom transparent cursor + `⚡ LIVE` / `✓ 0V SAFE`), **2-Probe Digital AVO Meter** (`230V~` / `400V~` AC & `0.2 Ω · BEEP` continuity), arc-flash sparks, and procedural Web Audio SFX.
- **4 Global Electrical Standards:** Instant switching between **IEC / PUIL (230V · Type F)**, **NEC / US (120V · Type B)**, **BS 7671 / UK (230V · Type G)**, and **JIS / Japan (100V · Type A)**.

### 3. Complete Learning Curriculum (11 Modules + 10 Beginner Exercises + Guidebook)
- **Guidebook, Searchable Glossary & 10 Beginner Logic Exercises:**
  - *6-Stage Learn-From-Zero Roadmap* (Conductors → Closed Loops → MCB vs ELCB → Panel SOP → Testpen & AVO → Hands-On Practice).
  - *22-Term Searchable Electrical Glossary* with symbols and real-world PUIL/IEC notes.
  - *10 Pre-Arranged Beginner Practical Scenarios* (from Single Bedroom to **2-Bedroom Home with Switch + Grounded Socket per Room**, Dual-MCB 6A/10A Panel, Hotel Staircase, ELCB Bathroom, LDR Garden, Dimmer Lounge, and Dual-Group Mini Home + Doorbell) with live real-time pass checklists.
- **Module 1 — Residential Lighting & Protection (8 Levels):** Single Switch + Socket, Dual-Gang Series, 2-Way Hotel, 3-Way Cross, Dual-Group 6A/10A Panel, Custom Sandbox, ELCB 30mA Protection, and LDR Automatic Garden Lamp.
- **Module 2 — 3-Phase Starter Academy & 400V Control (3 Levels):**
  - *Level 1 Bridge:* **3-Phase PHB Distribution to 1-Phase Groups (`R / S / T`)** with live phase imbalance gauge.
  - *Level 2:* **3-Phase DOL Motor Starter** (`MCB 3P → TOR 95–96 → Stop NC → Start NO → KM1 13–14 → 1.5 kW Motor`).
  - *Level 3:* **3-Phase Motor Forward–Reverse** (`KM1 CW ↻` & `KM2 CCW ↺` with `21–22 NC` electrical interlock).
- **100% Offline Blueprint & Diagram Importer (Zero API Cost):** Build runnable panels directly from **Indonesian/English Text BOM**, **SVG / DXF / JSON** schematic files, or a **side-by-side Reference Image Checklist** — with automatic DIN-rail layout and PUIL-compliant auto-wiring (or practice mode with components only).
- **Fault-Finding Challenge Mode, Local Project Saves & Printable PDF Lab Report:** Timed troubleshooting drills, browser-persisted project slots, JSON export/import, and printable PDF reports.
- **Mobile-First Experience (`EN | ID` Bilingual):** Compact 2-row mobile topbar, 5-button HUD with native `popover="auto"` submenus, native 3-tab bottom bar (`Board | AI Mentor | Tools`), Light/Dark themes, and zero horizontal overflow at `390×844`.

---

## 🤖 3-Agent Socratic AI Architecture

Instead of passing raw chat text to a generic chatbot, FuseRay runs its **deterministic circuit solver** first and feeds the exact **JSON netlist + telemetry** through a coordinated **3-Agent Pipeline** (`src/agents/mentorPipeline.ts` & `src/agents/socraticMentor.ts`):

```text
[2.5D / 3D Wiring Board] ──▶ [Deterministic BFS Nodal Solver]
                                       │
                     JSON Netlist + Violations + Diagnostics
                                       ▼
          ┌──────────────────────────────────────────────────┐
          │           Coordinated 3-Agent Pipeline           │
          │                                                  │
          │  1. Safety & Netlist Inspector Agent             │
          │     Scores IEC 60364/PUIL compliance (0–100)     │
          │     & reports live open-circuit diagnostics      │
          │                       ▼                          │
          │  2. Fault Troubleshooter Agent (Adaption Proxy)  │
          │     Calls /api/adaption-troubleshoot for         │
          │     pin-by-pin root cause & clickable fixes      │
          │                       ▼                          │
          │  3. Socratic Lab Coach Agent                     │
          │     Interactive Q&A grounded in live board state │
          └──────────────────────────────────────────────────┘
                                       │
                                       ▼
                [Live Multi-Agent Execution Trace Panel]
```

---

## 🏆 ForgeHacks Sponsor & Tooling Integrations

- **Adaption AI:** Powers the live AI troubleshooting & Socratic mentor proxy ([`api/adaption-troubleshoot.ts`](api/adaption-troubleshoot.ts)) with graceful deterministic offline fallback in PWA mode.
- **Prelint:** Automated PR-level static & code quality review integrated across FuseRay's incremental Pull Request workflow.
- **Vixentio:** Multi-agent development workflow used to author and land 3-phase safety verification tests (`PR #33`).
- **Fulminare Lumen:** Independent end-to-end Playwright QA audit verifying zero console/page/network errors across live deployments.

---

## 🚀 Local Development & 1-Click Vercel Deploy

```bash
npm install
npm run dev       # Local dev server (http://localhost:5173)
npm test          # Run 92 Vitest unit & regression tests (13 test files)
npm run lint      # Zero-warning Oxlint check
npm run build     # Code-split TypeScript + Vite PWA production bundle
```

### Deploy to Vercel
1. Import `Ilham-Musyafa/fuseray` in [Vercel](https://vercel.com/new).
2. Add optional environment variable `ADAPTION_API_KEY` (or `GEMINI_API_KEY` / `OPENROUTER_API_KEY`, see `.env.example`) for live cloud AI responses on `/api/adaption-troubleshoot`.
3. Click **Deploy** — `vercel.json` configures SPA routing, PWA `no-cache` headers for `sw.js`, and the serverless API proxy automatically.

---

## 📁 Project Structure

```text
├── api/
│   └── adaption-troubleshoot.ts       # Multi-provider Vercel serverless AI proxy
├── public/
│   ├── fuseray-lighting-bank.json     # Downloadable lighting circuits JSON bank
│   └── pwa-*.png                      # Installable PWA & Apple Touch icons
├── src/
│   ├── agents/
│   │   ├── mentorPipeline.ts          # 3-Agent AI coordinator & trace builder
│   │   └── socraticMentor.ts          # Context-aware Socratic Q&A engine
│   ├── assets/hardware/               # 36 pure-white studio hardware .webp assets
│   ├── components/
│   │   ├── board/
│   │   │   ├── Component25D.tsx       # Volumetric 2.5D/3D SVG hardware components
│   │   │   ├── WiringBoard25D.tsx     # Interactive board, 90° Duct, Rotation+Lock, Testpen, AVO
│   │   │   ├── HardwarePickerModal.tsx# 46-component visual catalog & wattage picker
│   │   │   ├── LightingGuidebookModal.tsx # 6-step roadmap, 22-term glossary & 10 exercises
│   │   │   ├── ThreePhaseGuideModal.tsx   # 3-Phase Starter Academy & tutorials
│   │   │   └── BlueprintImportModal.tsx   # 100% Offline Text/SVG/DXF/JSON/Image importer
│   │   ├── mentor/MentorPanel.tsx     # Score gauge, diagnostics, Socratic Q&A & Color Studio
│   │   └── report/LabReportPrint.tsx  # Printable PDF lab report
│   ├── data/
│   │   ├── lightingCatalog.ts         # 46-component lighting & protection database
│   │   ├── lightingExercises.ts       # 11 standard lighting + 3-phase modules & presets
│   │   ├── lightingGuidebook.ts       # 6-stage beginner roadmap & 22-term glossary
│   │   ├── beginnerScenarios.ts       # 10 hands-on beginner residential exercises
│   │   └── regionalStandards.ts       # IEC/PUIL, NEC US, BS 7671 UK, JIS JP standards
│   ├── engine/
│   │   ├── circuitSolver.ts           # Deterministic nodal physics & live diagnostic solver
│   │   └── allExercises.test.ts       # Exhaustive 11-module preset safety regression suite
│   ├── store/useLabStore.ts           # Zustand state (wiring, orientation lock, scenarios, undo)
│   └── utils/
│       ├── circuitBlueprintBuilder.ts # Offline BOM/SVG/DXF parser & auto-wirer
│       ├── smartSnap.ts               # Canva-style alignment guides
│       ├── projectStorage.ts          # LocalStorage save slots
│       └── soundFx.ts                 # Procedural Web Audio API SFX
└── vercel.json
```
