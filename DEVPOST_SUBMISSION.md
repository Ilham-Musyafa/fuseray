# ForgeHacks December 2026 — Devpost Submission Draft (FuseRay)

> Copy-paste the sections below directly into your Devpost submission form for **AI + Education**.

---

## Project Title
**FuseRay**

## Live Demo URL
`https://fuseray.vercel.app`

## Tagline (≤ 60 chars)
2.5D Electrical Wiring Lab & 3-Agent AI Fault Mentor (PWA)

---

## Inspiration
As a vocational high school (*SMK Teknik Instalasi Listrik*) graduate, I experienced firsthand how difficult it is for electrical students to get enough hands-on wiring practice. Real training panels—with DIN rails, MCBs, ELCBs, magnetic contactors, thermal overload relays, and 3-phase motors—are expensive and scarce in classrooms. Worse, one wiring mistake can trip lab breakers, destroy components, or cause dangerous electric shock. I built **FuseRay** so any student with a browser can safely wire real residential lighting and 3-phase industrial motor circuits and receive instant, pin-level AI troubleshooting.

## What it does
**FuseRay** is an installable Progressive Web App (PWA) combining a tactile 2.5D electrical panel with a deterministic circuit simulator, global regional standards, diagnostic instruments, and a coordinated 3-Agent AI Mentor:
1. **Interactive 2.5D Wiring Workbench + Live Internal Schematics:** Students click brass terminals pin-to-pin to route conductors using **90° Panel Duct** orthogonal routing (with manual click-to-bend waypoints & custom Wire Color Studio). Switches display **live moving internal contact schematics** (SPST, SPDT wiper, 4-pin Cross X-bridge) so students understand what happens inside real hardware.
2. **4 Global Regional Standards & 2-Probe Digital Multimeter:** Switch between **IEC/PUIL 230V**, **NEC US 120V**, **BS 7671 UK 230V**, and **JIS Japan 100V** with authentic regional wall socket faces. Measure live AC Voltage and Continuity (`0.2 Ω · BEEP`) with a 2-probe Digital Multimeter or check energized terminals with a Live Testpen.
3. **10 Complete Vocational Exercises + Custom Panel Sandbox:**
   - **Module 1 (Residential Lighting & Protection):** Single-Pole, Dual-Gang Series, Two-Way Hotel, 3-Way Cross/Intermediate, Dual-Group `6A/10A` Panel, **Custom Drag-and-Drop Sandbox** (10px grid snap + `+ Add Hardware` + JSON export/import), **30mA ELCB/RCCB Earth-Leakage Protection**, and **LDR Photocell Automatic Garden Lamp**.
   - **Module 2 (3-Phase Motor Control):** **DOL Starter** (`TOR 95–96` Test Trip, `KM1` `A1–A2` & `13–14` self-holding) and **Forward–Reverse** (`KM1 CW ↻` & `KM2 CCW ↺` dual contactors).
4. **Coordinated 3-Agent AI Mentor:**
   - **Agent 1 — Safety & Netlist Inspector:** Evaluates the live JSON netlist + solver telemetry to compute an IEC/PUIL Compliance Score (`0–100`) and risk level (`SAFE` / `WARNING` / `CRITICAL`).
   - **Agent 2 — Fault Troubleshooter (Adaption API Layer):** Generates root-cause diagnosis and clickable pin-by-pin repair steps that pulse directly on the 2.5D board.
   - **Agent 3 — Lab Coach:** Explains any clicked hardware component (`A1–A2`, `13–14`, `95–96`, ELCB, LDR) and recommends the next vocational challenge.
   - **Live Execution Trace Tab:** Shows each agent's role, provider, latency, and handoff summary.

## How we built it
- **Frontend & PWA:** React 19, TypeScript, Vite 8, `vite-plugin-pwa`, Zustand, Lucide Icons, Web Audio procedural SFX, and custom 2.5D SVG hardware graphics with Light/Dark mode, native 3-tab mobile navigation, and `EN | ID` bilingual switching.
- **Deterministic Circuit Engine:** Pure TypeScript BFS nodal graph solver (`src/engine/circuitSolver.ts`) supporting multi-contactor latching (`KM1` CW / `KM2` CCW), 2-pole ELCB 30mA trip, LDR Day/Night switching, TOR `95–96` NC overload trips, and PUIL/IEC 60364 safety rule verification, backed by **16 automated Vitest unit tests**.
- **AI & Sponsor Stack:** Coordinated 3-Agent pipeline (`src/agents/mentorPipeline.ts`) with a Vercel serverless proxy (`api/adaption-troubleshoot.ts`) for **Adaption** AI inference and deterministic offline fallback; multi-agent execution trace built for **Vixentio** coordination visibility; structured across **14 clean GitHub PRs** for **Prelint** code-quality tracking.

## Challenges we ran into
- Modeling dual magnetic contactor self-holding (`KM1` CW & `KM2` CCW) deterministically without infinite graph loops—solved with a clean two-pass nodal evaluation.
- Keeping complex 90° panel-duct wiring readable across 8+ DIN-rail components on both desktop and mobile viewports—solved with orthogonal rounded-corner routing, inward non-overlapping pin badges, and a native 3-tab mobile workspace.
- Ensuring the AI Mentor never hallucinates electrical safety—solved by grounding all 3 agents on deterministic solver telemetry and JSON netlists rather than raw text prompts.

## Accomplishments that we're proud of
- Built a full-featured, zero-warning, 16-test-passing global vocational electrical lab solo in under 48 hours, live at `https://fuseray.vercel.app`.
- All 10 circuits (Lighting, ELCB, LDR, Custom Sandbox, 3-Phase DOL, and Forward–Reverse) work end-to-end with 1-click judge presets so anyone can test safety trips, multimeter probing, and 3-agent pin highlighting in under 10 seconds.

## What's next for FuseRay
- Star-Delta (`Y-Δ`) 3-phase motor starter with programmable on-delay timer relays.
- Classroom teacher mode to assign custom fault-finding exams and export student PUIL compliance reports.

---

## 🎬 Demo Video Script (≤ 2 min 45 sec)

| Time | Scene | Narration (English) |
| :--- | :--- | :--- |
| **0:00–0:25** | **Problem Hook** | "Hi, I'm Ilham, a vocational electrical engineering graduate. Learning residential and 3-phase motor wiring is expensive and dangerous—one wrong wire trips breakers or causes shock. Meet **FuseRay**, a 2.5D electrical wiring lab and 3-Agent AI Mentor running live at fuseray.vercel.app." |
| **0:25–0:55** | **Module 1 Lighting + Global Standards + Multimeter** | "Here's our adaptive 2.5D panel with live animated internal switch schematics and 90-degree panel-duct wiring. Students worldwide can switch standards—from IEC 230V to NEC US 120V or UK Type G—and probe real voltage with our 2-probe digital multimeter. Watch what happens when I click **Load Short-Circuit**—MCB C10 trips instantly with an arc flash!" |
| **0:55–1:40** | **3-Agent AI Mentor & Pin Highlighting** | "FuseRay isn't a thin chatbot wrapper. Our deterministic solver feeds the live JSON netlist into a 3-Agent pipeline. Agent 1 scores compliance, Agent 2—powered by our Adaption API layer—explains the root cause, and clicking any repair step pulses the exact faulty pins on the 2.5D board. In the **Trace** tab, you can inspect the live multi-agent handoff." |
| **1:40–2:25** | **ELCB 30mA + Module 2 Forward–Reverse Motor** | "Beyond lighting, students can build custom layouts in our drag-and-drop Sandbox, test 30mA ELCB earth-leakage trips, and wire industrial **3-Phase Forward–Reverse** motor control—switching between KM1 Clockwise and KM2 Counter-Clockwise with live rotor rotation and TOR 95–96 overload protection." |
| **2:25–2:45** | **Closing** | "FuseRay is open-source, installable as an offline mobile/desktop PWA, and ready for vocational schools worldwide. Try fuseray.vercel.app and thank you for watching!" |

