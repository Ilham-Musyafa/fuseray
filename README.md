# FuseRay

**Interactive Electrical Wiring Lab & 3-Agent AI Fault Mentor (IEC 60364 / PUIL Standard)**

Built for **ForgeHacks December 2026** (*AI + Education* Track).

## Why FuseRay?
Vocational electrical students often lack affordable, safe access to physical training panels (MCBs, switches, lamps, sockets, 3-phase contactors, thermal overload relays, and induction motors), where a single wiring mistake can trigger a dangerous short circuit or electric shock.

**FuseRay** is an installable Progressive Web App (PWA) that combines:
1. **Interactive SVG Pin-to-Pin Wiring Board** following **IEC 60364 / PUIL** conductor color standards (`L1` Brown, `N` Blue, `PE` Green-Yellow).
2. **Deterministic Real-Time Electrical Solver** simulating live current flow, instant MCB short-circuit trips, polarity violations (e.g., switching Neutral instead of Phase), and 3-phase DOL motor control latching.
3. **Coordinated 3-Agent AI Pipeline** grounded in the circuit's live **JSON netlist** (not a thin chatbot wrapper):
   - **Agent 1 — Safety & Netlist Inspector:** Checks IEC/PUIL compliance, short circuits, and floating pins.
   - **Agent 2 — Fault Troubleshooter:** Explains root causes and produces pin-by-pin repair steps highlighted on the SVG board (integrated with **Adaption**).
   - **Agent 3 — Lab Coach:** Explains clicked electrical terminals and recommends the next practice challenge.

## Pull Request Roadmap
- **PR #1 (`feat/scaffold-pwa`):** Vite + React + TypeScript + PWA foundation, industrial design system, responsive studio layout, and bilingual `EN | ID` switcher.
- **PR #2 (`feat/wiring-board-lighting`):** Interactive SVG wiring board, pin-to-pin IEC/PUIL wire routing, Module 1 lighting exercises (Single-Pole, Dual-Gang Series, Two-Way Hotel), and 1-click judge presets.
- **PR #3 (`feat/deterministic-sim-engine`):** Nodal connectivity solver, real-time MCB trip on short circuit, neutral-switch PUIL violation detection, animated current flow, and Vitest unit tests.
- **PR #4 (`feat/3-agent-ai-mentor`):** 3-Agent coordinated pipeline, Adaption integration, Multi-Agent Execution Trace panel, and SVG pin highlighting.
- **PR #5 (`feat/motor-3phase-dol`):** Module 2 expansion — 3-Phase Motor DOL Starter (`A1–A2`, `13–14` self-holding, `95–96` TOR, indicator lamps, spinning 3-phase rotor).

## Local Development
```bash
npm install
npm run dev
npm run build
npm test
```
