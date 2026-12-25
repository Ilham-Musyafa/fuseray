# ⚡ FuseRay — Interactive Electrical Wiring Lab & 3-Agent AI Mentor

**FuseRay** is an installable Progressive Web App (PWA) built for **ForgeHacks December 2026 (AI + Education Track)**. Designed from real vocational high school (*SMK Teknik Instalasi Listrik*) experience, FuseRay lets students practice residential lighting and 3-phase industrial motor control wiring safely in the browser—with real-time deterministic circuit physics and a coordinated **3-Agent AI Mentor** that inspects their live JSON netlist.

---

## 🎯 The Problem

Vocational electrical students and beginners face two hard barriers:
1. **High hardware cost:** Training panels with DIN rails, MCBs, magnetic contactors, thermal overload relays (TOR), lamps, and 3-phase motors cost hundreds of dollars per workbench.
2. **Real safety hazards:** A single wiring mistake—such as bridging Phase to Neutral or switching Neutral instead of Phase—causes short circuits, tripped breakers, damaged equipment, or electric shock risk.

## 💡 The Solution

FuseRay turns any school laptop or Android phone into a zero-risk, **IEC 60364 / PUIL**-compliant 2.5D electrical training workbench:
- **Interactive 2.5D Wiring Panel (SVG):** Click pin-to-pin to route color-coded conductors (`L1` Brown, `N` Blue, `PE` Green-Yellow stripe) across DIN-rail hardware.
- **Module 1 — Residential Lighting Installation:**
  - Level 1: Single-Pole Switch + Lamp + Grounded Socket
  - Level 2: Dual-Gang Series Switch + 2 Lamps
  - Level 3: Two-Way (Hotel / Staircase) Switch
- **Module 2 — 3-Phase Motor Control (DOL Starter):**
  - MCB 10A → Thermal Overload Relay (`F2 · 95–96 NC` with interactive **TEST TRIP / RESET**) → Red Stop PB (`S0 · 1–2 NC`) → Green Start PB (`S1 · 3–4 NO`) → Magnetic Contactor (`KM1 · A1–A2` coil & `13–14 NO` self-holding latch) → Spinning 3-Phase Induction Motor (`1.5 kW · 3.8A`).
- **1-Click Judge Presets:** Load a **Correct Circuit**, **Short-Circuit Fault** (instant MCB C10 trip), or **Neutral-Switch / Missing 13–14 Latch** fault in one click.
- **Modern Adaptive UI:** Crisp Light & Dark modes, Google Sans typography, and 1-click **EN | ID** bilingual toggle.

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
- **Prelint (PR-Driven Quality Workflow):** Built incrementally across 5 focused Pull Requests (`PR #1` Foundation → `PR #2` 2.5D Board → `PR #3` Solver → `PR #4` 3-Agent AI → `PR #5` 3-Phase DOL & Launch) with automated Vitest suites and zero Oxlint warnings.

---

## 🚀 Local Development & 1-Click Vercel Deploy

```bash
npm install
npm run dev       # Local dev server (http://localhost:5173)
npm test          # Run 11 Vitest unit tests (solver + 3-agent pipeline)
npm run lint      # Zero-warning Oxlint check
npm run build     # Production TypeScript + Vite PWA bundle
```

### Deploy to Vercel
1. Import `Ilham-Musyafa/fuseray` in [Vercel](https://vercel.com/new).
2. Add optional environment variable `ADAPTION_API_KEY` (see `.env.example`) to enable live Adaption API responses on `/api/adaption-troubleshoot`.
3. Click **Deploy** — `vercel.json` automatically configures SPA routing and the serverless API proxy.

---

## 📁 Project Structure

```text
├── api/
│   └── adaption-troubleshoot.ts   # Vercel serverless proxy for Adaption AI
├── src/
│   ├── agents/
│   │   ├── mentorPipeline.ts      # 3-Agent AI coordinator & trace builder
│   │   └── mentorPipeline.test.ts # Pipeline unit tests
│   ├── components/
│   │   ├── board/
│   │   │   ├── Component25D.tsx   # 2.5D SVG hardware (MCB, Switches, TOR, KM1, Motor)
│   │   │   └── WiringBoard25D.tsx # Interactive SVG panel, Bezier wires & HUD
│   │   └── mentor/
│   │       └── MentorPanel.tsx    # Score gauge, clickable repair steps & Trace tab
│   ├── data/
│   │   └── lightingExercises.ts   # Module 1 & Module 2 layouts + judge presets
│   ├── engine/
│   │   ├── circuitSolver.ts       # Deterministic BFS nodal solver + DOL latching
│   │   └── circuitSolver.test.ts  # 8 solver unit tests (Lighting + 3-Phase DOL)
│   ├── i18n/translations.ts       # Full EN | ID dictionary
│   └── store/useLabStore.ts       # Zustand state (wires, MCB, TOR, theme, locale)
└── vercel.json
```
