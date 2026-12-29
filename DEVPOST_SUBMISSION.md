# FuseRay — Competition Submission Summary (Open Agentic Web / ConstructEd 2026 / Zyrelyx)

> Copy-paste ready submission overview synchronized with the live production build (`https://fuseray.vercel.app`).

---

## Project Title
**FuseRay**

## Live Demo URL
`https://fuseray.vercel.app`

## Open Agentic Web Manifest URL
`https://fuseray.vercel.app/agent-manifest.json`

## Tagline (≤ 60 chars)
2.5D Electrical Wiring Lab & Open Agentic 3-Agent AI Mentor

---

## Inspiration
As a vocational electrical engineering (*SMK Teknik Instalasi Listrik*) graduate, I experienced firsthand how difficult it is for students and beginners to get safe, hands-on electrical wiring practice. Physical DIN-rail training panels—equipped with MCBs, ELCBs, RCBOs, contactors, thermal overload relays, Omron timers, kWh meters, switches, and 3-phase motors—are expensive and scarce. Worse, a single mistake can trip lab breakers, destroy hardware, or cause fatal electric shock. I built **FuseRay** so anyone with a browser can safely wire real residential lighting and 3-phase industrial motor circuits while being coached by a browser-native **3-Agent Open Agentic Web AI Mentor**.

## What it does
**FuseRay** is an installable Progressive Web App (PWA) and **Open Agentic Web** application combining a tactile 2.5D/3D electrical workbench with deterministic circuit physics, live IEC 60617 schematics, PUIL BOM/RAB cost estimation, and a browser-native 3-Agent AI Mentor:
1. **54-Component 2.5D/3D Wiring Workbench + 6 Plug-in Household Appliances:** Click brass terminals pin-to-pin with **90° Panel Duct** orthogonal routing, automatic **Auto-Tidy** across **3–7 dynamic DIN rails**, magnetic snap, and custom Wire Color Studio. Plug 6 real appliances (`Charger`, `Standing Fan`, `Smart TV`, `Rice Cooker`, `Electric Iron`, `Electric Kettle`) into Single, Double, USB-C, IP66, or Combo wall sockets to test Watt loads, spinning fans, PE ground-shock alerts, and MCB overload trips.
2. **4 Global Regional Standards + Diagnostic Instruments:** Switch instantaneously between **IEC/PUIL 230V (Type F)**, **NEC US 120V (Type B)**, **BS 7671 UK 230V (Type G)**, and **JIS Japan 100V (Type A)**—updating wire colors, voltage, and every socket/plug faceplate. Probe live circuits with a realistic **Testpen** or **2-Probe Digital AVO Meter** (`230V~` / `400V~` AC & `0.2 Ω · BEEP` continuity).
3. **11 Vocational Modules + 10 Beginner Practical Scenarios + Fault Finder Mini-Game:**
   - **Module 1 (Residential Lighting & Protection — 8 Levels):** Single Switch + Socket, Dual-Gang Series, 2-Way Hotel, 3-Way Cross, Dual-Group `6A/10A` Panel, **54-Part Custom Sandbox**, 30mA ELCB Protection, and LDR Automatic Garden Lamp.
   - **Module 2 (3-Phase Industrial Control — 3 Levels):** 3-Phase PHB Distribution (`R/S/T` load balancing), 3-Phase DOL Motor Starter (`KM1 13–14` latching + `TOR 95–96` trip), and 3-Phase Forward–Reverse (`21–22 NC` interlock).
   - **Fault Finder Challenge:** Diagnose and fix hidden *Open Neutral*, *Missing Earth (PE)*, and *Switched Neutral* faults with real safety + energized load verification.
4. **Live IEC 60617 Schematics (Multi-Line & SLD) + BOM / RAB Cost Estimator:** View live synchronized IEC 60617 symbols (including fuses, ballasts, starters, H3CR-A8 timers, and sockets) and PUIL Single-Line Diagrams, plus automatic Watt/Ampere/MCB/cable sizing and estimated IDR budget (RAB).
5. **Browser-Native Open Agentic Web 3-Agent Mentor (`Mozilla Otari` + BYOK):** Publishes `agent-manifest.json`, `fuseray_mentor.network.json`, `fuseray_mentor.hocon`, `agent-mcp.json`, and cross-origin `bridge/action-bridge.html`. Visitors connect via **Mozilla Otari** OAuth (`US/EU`) or paste their own BYOK API key directly inside the AI Mentor composer so the 3-agent network (`fuseray_mentor`, `safety_inspector`, `fault_troubleshooter`) calls the model directly from the browser, reads live circuit state via `website_get_circuit_state`, and highlights faulty pins on the 2.5D board.

## How we built it
- **Frontend & PWA:** React 19, TypeScript, Vite 8, `vite-plugin-pwa`, Zustand, Lucide Icons, Web Audio procedural SFX, and custom studio-grade 2.5D/3D SVG hardware graphics with Light/Dark themes, Desktop (`1440×900` & `1280×720`) zero-layout-shift ergonomics, Mobile (`390×844`) 3-tab layout, and `EN | ID` bilingual switching.
- **Deterministic Circuit Engine:** Pure TypeScript BFS nodal graph solver (`src/engine/circuitSolver.ts`) modeling multi-MCB trips, 10A ceramic fuses, 30mA ELCB current balance, 400V 3-phase short circuits, dual contactor latching, TOR overload trips, Omron H3CR-A8 3-second ON-delay timers, and open-circuit diagnostics—verified by **125+ automated Vitest unit & regression tests** and **0 Oxlint warnings/errors**.
- **Open Agentic Web Runtime:** Self-contained browser runtime (`public/runtime/index.js`) implementing `OtariConnect` PKCE OAuth, BYOK OpenRouter/OpenAI/Gemini streaming, `data-agent-check` conformance hooks, and same-origin + postMessage iframe action bridges (`public/site-actions.js`, `public/bridge/`).

## Challenges we ran into
- Ensuring the 3-Agent AI Mentor never hallucinates electrical safety—solved by grounding every agent turn in deterministic solver telemetry, human-readable board pin labels, and live PUIL/IEC 60364 rule checks.
- Making the Open Agentic Web runtime seamlessly accessible from the main UI without cluttering the workbench—solved by eagerly booting the browser runtime on page load (preserving Otari OAuth `?code=&state=` PKCE redirects) and wiring a sleek inline BYOK/Otari key strip directly into the AI Mentor composer.
- Maintaining zero layout shift and zero overlap across `1440×900`, `1280×720`, and `390×844` while supporting 3–7 dynamic DIN rails and 54 interactive components.

## Accomplishments that we're proud of
- Built an end-to-end, zero-warning, 125+-test-passing, bilingual (`EN | ID`) electrical simulation lab and Open Agentic Web showcase live at `https://fuseray.vercel.app`.
- All 54 hardware components, 6 plug-in household appliances, 11 curriculum modules, 10 beginner scenarios, live IEC 60617 schematics, BOM/RAB estimator, and Fault Finder drills run 100% client-side in an installable offline PWA.
