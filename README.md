# ⚡ FuseRay — Open Agentic Electrical Wiring Lab & 3-Agent AI Mentor

🔗 **Live Demo:** [https://fuseray.vercel.app](https://fuseray.vercel.app)  
📦 **GitHub:** [https://github.com/Ilham-Musyafa/fuseray](https://github.com/Ilham-Musyafa/fuseray)  
🤖 **Open Agentic Web Manifest:** [`https://fuseray.vercel.app/agent-manifest.json`](https://fuseray.vercel.app/agent-manifest.json)

**FuseRay** is an installable Progressive Web App (PWA) and **Open Agentic Web** showcase combining a zero-risk, true-to-life **2.5D / Semi-3D electrical training workbench** with a deterministic nodal circuit physics solver, live IEC 60617 schematics & SLD, PUIL/IEC BOM & RAB cost estimator, and a browser-native **3-Agent Socratic AI Mentor** (powered by Cognizant Neuro SAN / Open Agentic Web runtime + **Mozilla Otari** OAuth + BYOK OpenRouter/OpenAI/Gemini).

---

## 🎯 The Problem

Learning real-world residential lighting and 3-phase industrial motor control faces three steep barriers:
1. **High hardware cost:** DIN-rail training boards with MCBs, ELCBs, RCBOs, contactors, thermal overload relays (TOR), Omron timers, kWh meters, switches, dimmers, and 3-phase motors cost hundreds of dollars per workbench.
2. **Real safety hazards:** A single wiring mistake—bridging Phase to Neutral, switching Neutral instead of Phase, omitting Protective Earth (PE), or wiring an unbalanced ELCB neutral—causes short circuits, tripped breakers, equipment damage, or fatal shock risk.
3. **Zero immediate explanation for beginners:** When a lamp fails to light up during practice, beginners rarely know *why* (open Neutral, switch still OFF, missing Phase feed, blown ceramic fuse, or 0V same-potential wiring).

---

## 💡 Key Features

### 1. Realistic 2.5D / Volumetric Semi-3D Wiring Workbench
- **54-Component Visual Catalog + 6 Interactive Plug-in Household Appliances:** Browse mechanical switches (Single, Series, Triple, 2-Way Hotel, 4-Pin Cross, DPST, Pull-Cord, Bell Push, Combo), Smart & Sensor devices (Rotary Dimmer, LDR Photocell, PIR Motion, DIN Time Switch, **Omron H3CR-A8 8-Pin Timer with live 3s countdown**, Capacitive Touch, RF Remote, Wi-Fi Relay, Keycard), Protection & Distribution (MCB 1P/3P, **Ceramic Fuse Box 10A**, ELCB 30mA, RCBO, SPD, kWh Meter, Impulse Relay, PE/N Busbars, Junction Box), Fluorescent Auxiliaries (**Magnetic Ballast 36W**, **Starter S10**), Regional Wall Sockets (**Single**, **Double**, **USB-A/Type-C PD 20W**, **IP66 Weatherproof**), and 18+ Lamp/Fan load types with standard wattage pickers.
- **6 Plug-in Household Appliances (`Charger 20W`, `Standing Fan 55W`, `Smart TV 120W`, `Rice Cooker 400W`, `Electric Iron 1200W`, `Electric Kettle 2200W`):** Plug realistic regional plugs (`Type-F`, `Type-B`, `Type-G`, `Type-A`) into any wall socket to test real Watt loads, spinning fans, PE ground-shock warnings, and MCB thermal overload trips.
- **Dynamic 3–7 DIN Rails + Vertical Scrollbar:** Expand the panel from 3 up to 7 DIN rails (`− | N Rails | +`) with zero-zoom-shift vertical scrolling and automatic multi-rail conduit routing (`Tidy`).
- **Volumetric 3D Desk Mode & Night Room Lux Preview:** Tilt and rotate the workbench in semi-3D, toggle **Night Room View** to preview real Watt/Lux light pools, and snap components cleanly with **Canva-style Smart Alignment Guides**.

### 2. Real-Time Deterministic Physics & Open-Circuit Diagnostics
- **Deterministic Nodal Solver (`src/engine/circuitSolver.ts`):** Models real MCB thermal/magnetic trips, blown 10A ceramic fuses, ELCB 30mA current-balance physics (`ΣI ≠ 0`), 400V line-to-line short circuits, contactor self-holding (`13–14 NO`) & interlock (`21–22 NC`), TOR `95–96` trips, per-phase load balancing (`R / S / T`), and PE earth bonding.
- **"Why Isn't My Lamp Lighting Up?" Live Diagnostics:** Explains exact electrical root causes in plain English & Bahasa Indonesia: *Open Neutral (N)*, *Controlling Switch Still OFF*, *Sensor in Daylight/Standby*, *Open Phase (L)*, *Same-Potential 0V*, *Branch MCB OFF*, *Unwired Load*, or *Ungrounded Live Socket*.
- **Diagnostic Instruments & Web Audio SFX:** Live **Testpen** (realistic translucent neon screwdriver cursor + `⚡ LIVE` / `✓ 0V SAFE`), **2-Probe Digital AVO Meter** (`230V~` / `400V~` AC & `0.2 Ω · BEEP` continuity with human-readable terminal labels), arc-flash sparks, and procedural Web Audio SFX.
- **4 Global Electrical Standards:** Instant switching between **IEC / PUIL (230V · Type F)**, **NEC / US (120V · Type B)**, **BS 7671 / UK (230V · Type G)**, and **JIS / Japan (100V · Type A)**—updating wire color codes, voltage, and every wall socket faceplate & plug automatically.

### 3. Live IEC 60617 Schematics, Single-Line Diagram (SLD) & BOM / RAB Estimator
- **Live IEC 60617 Multi-Line & SLD Sync (`IecSchematicModal`):** Real-time interactive IEC 60617 Multi-Line diagrams and PUIL Single-Line Diagrams (SLD) with clickable MCB/Switch/LDR synchronization, conductor count tick marks, and authentic symbols for fuses, ballasts, starters, timers, and regional sockets.
- **PUIL BOM & RAB Cost Estimator (`BomEstimatorModal`):** Automatically calculates total Watt load (including plugged-in appliances), 1-Phase or 3-Phase current ($I = P / (\sqrt{3} \cdot V \cdot \cos\varphi)$), recommended MCB rating, PUIL wire cross-section (`1.5 / 2.5 / 4.0 mm²`), cable lengths (+15% slack), and estimated IDR budget (RAB) with 1-click clipboard copy.

### 4. Complete Learning Curriculum (11 Modules + 10 Beginner Exercises + Fault Finder)
- **Guidebook, 22-Term Searchable Glossary & 10 Beginner Practical Scenarios** with live real-time pass checklists.
- **Module 1 — Residential Lighting & Protection (8 Levels):** Single Switch + Socket, Dual-Gang Series, 2-Way Hotel, 3-Way Cross, Dual-Group 6A/10A Panel, Custom Sandbox (54 parts), ELCB 30mA Protection, and LDR Automatic Garden Lamp.
- **Module 2 — 3-Phase Starter Academy & 400V Control (3 Levels):** 3-Phase PHB Distribution (`R/S/T` load balancing), 3-Phase DOL Motor Starter, and 3-Phase Forward–Reverse with `21–22 NC` electrical interlock.
- **Interactive Fault Finder Mini-Game:** Diagnose and repair real hidden faults (*Open Neutral*, *Missing Earth Protection*, *Unsafe Switched Neutral*) verified by safety + active-load inspection.
- **100% Offline Blueprint & Diagram Importer:** Build runnable panels from Text BOM, SVG/DXF/JSON files, or a Reference Image Checklist.

---

## 🌐 Open Agentic Web & Browser-Native 3-Agent Architecture

FuseRay implements the full **Open Agentic Web** specification (`agent-manifest.json`, `.well-known/neuro-san.json`, `fuseray_mentor.network.json`, `fuseray_mentor.hocon`, `agent-mcp.json`, `bridge/action-bridge.html`, and `site-actions.js`) so visitors can run the published **3-Agent Electrical Mentor Network** directly in their browser using **Mozilla Otari** OAuth (`US/EU`) or their own BYOK key (OpenRouter / OpenAI / Gemini) — plus a zero-latency deterministic offline fallback:

```text
[2.5D / 3D Wiring Board] ──▶ [Deterministic BFS Nodal Solver]
                                       │
           window.__FUSERAY_AGENT_BRIDGE__ (human-readable pins + telemetry)
                                       ▼
          ┌──────────────────────────────────────────────────────────┐
          │   Open Agentic Web 3-Agent Network (Browser Runtime)     │
          │                                                          │
          │  1. fuseray_mentor (Frontman & Socratic Lab Coach)       │
          │     Reads live board state via website_get_circuit_state │
          │     & coaches students step-by-step without spoilers     │
          │                       ▼                                  │
          │  2. safety_inspector (PUIL / IEC 60364 Auditor)          │
          │     Scores compliance (0–100) & verifies PE / MCB rules  │
          │                       ▼                                  │
          │  3. fault_troubleshooter (Pin-Level Repair Planner)      │
          │     Highlights faulty pins directly on the 2.5D canvas   │
          └──────────────────────────────────────────────────────────┘
```

---

## 🚀 Local Development & 1-Click Vercel Deploy

```bash
npm install
npm run dev       # Local dev server (http://localhost:5173)
npm test          # Run 125+ Vitest unit & regression tests
npm run lint      # Zero-warning Oxlint check
npm run build     # Code-split TypeScript + Vite PWA production bundle
```

### Deploy to Vercel
1. Import `Ilham-Musyafa/fuseray` in [Vercel](https://vercel.com/new).
2. Optional: Add `ADAPTION_API_KEY`, `GEMINI_API_KEY`, or `OPENROUTER_API_KEY` (see `.env.example`) for hosted fallback on `/api/adaption-troubleshoot` (visitors can also connect directly in-browser via **Mozilla Otari** or BYOK with zero server keys).
3. Click **Deploy** — `vercel.json` configures SPA routing, CORS headers for Open Agentic Web endpoints, and PWA `no-cache` headers for `sw.js` automatically.

---

## 📁 Project Structure

```text
├── api/
│   ├── adaption-troubleshoot.ts       # Multi-provider Vercel serverless AI proxy
│   └── mentor-chat.ts                 # Socratic mentor serverless fallback
├── public/
│   ├── agent-manifest.json            # Open Agentic Web discovery manifest
│   ├── fuseray_mentor.network.json    # Published 3-Agent Neuro SAN network
│   ├── fuseray_mentor.hocon           # Canonical HOCON network definition
│   ├── agent-mcp.json                 # MCP tool manifest
│   ├── site-actions.js                # Same-origin & bridge page actions
│   ├── bridge/                        # Cross-origin iframe action bridge
│   └── runtime/                       # Browser-native Open Agentic Web & Otari runtime
├── src/
│   ├── agents/
│   │   ├── mentorPipeline.ts          # 3-Agent AI coordinator & trace builder
│   │   └── socraticMentor.ts          # Context-aware Socratic Q&A engine
│   ├── components/
│   │   ├── board/                     # 2.5D/3D board, 54-part Catalog, IEC SLD, BOM/RAB
│   │   ├── mentor/                    # Editorial AI Mentor + OAW/Otari modal
│   │   ├── settings/                  # 7-tab Antigravity-inspired Settings sheet
│   │   └── report/                    # Printable PDF Lab Report
│   ├── data/                          # 54-part catalog, 6 plug-in appliances, 11 modules
│   ├── engine/                        # Deterministic BFS circuit solver & test suites
│   ├── store/useLabStore.ts           # Zustand state (wiring, rails, appliances, undo/redo)
│   └── utils/                         # Fault Finder, BOM/RAB, IEC SLD, Auto-Tidy, Save/Load
└── vercel.json
```
