# ForgeHacks December 2026 — Devpost Submission Draft (FuseRay)

> Copy-paste the sections below directly into your Devpost submission form for **AI + Education**.

---

## Project Title
**FuseRay**

## Tagline (≤ 60 chars)
2.5D Electrical Wiring Lab & 3-Agent AI Fault Mentor (PWA)

---

## Inspiration
As a vocational high school (*SMK Teknik Instalasi Listrik*) graduate, I experienced firsthand how difficult it is for electrical students to get enough hands-on wiring practice. Real training panels—with DIN rails, MCBs, magnetic contactors, thermal overload relays, and 3-phase motors—are expensive and scarce in classrooms. Worse, one wiring mistake can trip lab breakers, destroy components, or cause dangerous electric shock. I built **FuseRay** so any student with a browser can safely wire real residential lighting and 3-phase industrial motor circuits and receive instant, pin-level AI troubleshooting.

## What it does
**FuseRay** is an installable Progressive Web App (PWA) combining a tactile 2.5D electrical panel with a deterministic circuit simulator and a coordinated 3-Agent AI Mentor:
1. **Interactive 2.5D Wiring Workbench:** Students click brass terminals pin-to-pin to route IEC 60364 / PUIL color-coded cables (`L1` Brown, `N` Blue, `PE` Green-Yellow stripe).
2. **Two Complete Vocational Modules:**
   - **Module 1 (Residential Lighting):** Single-Pole Switch + Lamp & Socket, Dual-Gang Series Switch + 2 Lamps, and Two-Way (Hotel/Staircase) Switch.
   - **Module 2 (3-Phase Motor DOL Starter):** MCB C10, Thermal Overload Relay (`95–96 NC` with interactive **TEST TRIP / RESET**), Red Stop PB (`NC`), Green Start PB (`NO`), Magnetic Contactor (`KM1` with `A1–A2` coil and `13–14` self-holding latch), and a spinning 3-Phase Induction Motor (`1.5 kW · 3.8A`).
3. **Real-Time Deterministic Physics & Protection:** Short circuits instantly trip MCB C10; neutral-switching shock hazards and missing self-holding contacts are caught in real time; valid circuits animate current flow and spin the motor rotor.
4. **Coordinated 3-Agent AI Mentor:**
   - **Agent 1 — Safety & Netlist Inspector:** Evaluates the live JSON netlist + solver telemetry to compute an IEC/PUIL Compliance Score (`0–100`) and risk level (`SAFE` / `WARNING` / `CRITICAL`).
   - **Agent 2 — Fault Troubleshooter (Adaption API Layer):** Generates root-cause diagnosis and clickable pin-by-pin repair steps that pulse directly on the 2.5D board.
   - **Agent 3 — Lab Coach:** Explains any clicked hardware component (`A1–A2`, `13–14`, `95–96`) and recommends the next vocational challenge.
   - **Live Execution Trace Tab:** Shows each agent's role, provider, latency, and handoff summary.

## How we built it
- **Frontend & PWA:** React 19, TypeScript, Vite 8, `vite-plugin-pwa`, Zustand, Lucide Icons, and custom 2.5D SVG hardware graphics with Light/Dark mode and `EN | ID` bilingual switching.
- **Deterministic Circuit Engine:** Pure TypeScript BFS nodal graph solver (`src/engine/circuitSolver.ts`) supporting 2-pass contactor coil latching (`A1–A2` + `13–14`), TOR `95–96` NC overload trips, and PUIL/IEC 60364 safety rule verification, backed by 11 automated Vitest unit tests.
- **AI & Sponsor Stack:** Coordinated 3-Agent pipeline (`src/agents/mentorPipeline.ts`) with a Vercel serverless proxy (`api/adaption-troubleshoot.ts`) for **Adaption** AI inference and deterministic offline fallback; multi-agent execution trace built for **Vixentio** coordination visibility; structured across 5 clean GitHub PRs for **Prelint** code-quality tracking.

## Challenges we ran into
- Modeling magnetic contactor self-holding (`13–14 NO` in parallel with Start PB) deterministically without infinite graph loops—solved with a clean two-pass nodal evaluation.
- Keeping complex wiring paths readable across 7 DIN-rail components in a single 2.5D SVG viewport—solved with custom cubic Bezier routing and clean caption spacing.
- Ensuring the AI Mentor never hallucinates electrical safety—solved by grounding all 3 agents on deterministic solver telemetry and JSON netlists rather than raw text prompts.

## Accomplishments that we're proud of
- Built a full-featured, zero-warning, 11-test-passing vocational electrical lab solo in under 48 hours.
- Both residential lighting and 3-phase DOL motor control work end-to-end with clickable 1-click judge presets so anyone can test safety trips, self-holding latching, and 3-agent pin highlighting in under 10 seconds.

## What's next for FuseRay
- Star-Delta (`Y-Δ`) and Forward-Reverse 3-phase motor control modules with timer relays.
- Classroom teacher mode to assign custom fault-finding exams and export student PUIL compliance reports.

---

## 🎬 Demo Video Script (≤ 2 min 45 sec)

| Time | Scene | Narration (English) |
| :--- | :--- | :--- |
| **0:00–0:25** | **Problem Hook** | "Hi, I'm Ilham, a vocational electrical engineering graduate. Learning residential and 3-phase motor wiring is expensive and dangerous—one wrong wire trips breakers or causes shock. Meet **FuseRay**, a 2.5D electrical wiring lab and 3-Agent AI Mentor that runs right in your browser." |
| **0:25–0:55** | **Module 1 Lighting + Short-Circuit Trip** | "Here's our adaptive 2.5D panel in Light and Dark mode, with English and Indonesian support. Let's click **Load Correct Wiring**—current animates through the MCB and Phase-switched lamp safely at 100/100 PUIL compliance. Now watch what happens when I click **Load Short-Circuit**—MCB C10 trips instantly!" |
| **0:55–1:40** | **3-Agent AI Mentor & Pin Highlighting** | "FuseRay isn't a thin chatbot wrapper. Our deterministic solver feeds the live JSON netlist into a 3-Agent pipeline. Agent 1 scores compliance, Agent 2—powered by our Adaption API layer—explains the root cause, and when I click a repair step, the exact faulty pins pulse on the 2.5D board. In the **Trace** tab, you can inspect the live multi-agent handoff." |
| **1:40–2:25** | **Module 2: 3-Phase Motor DOL Starter** | "Now let's switch to **Module 2: 3-Phase Motor DOL Starter**. With **Load Correct Wiring**, contactor KM1 pulls in and latches via 13–14, spinning our 1.5 kW motor at 1500 RPM. Watch what happens if a student forgets the 13–14 latch—Agent 2 catches `MISSING_SELF_HOLDING` immediately. And clicking **TEST TRIP** on Thermal Overload Relay 95–96 cuts the motor safely." |
| **2:25–2:45** | **Closing** | "FuseRay is open-source, installable as an offline PWA, and ready for vocational schools worldwide. Try the live link and thank you for watching!" |
