// Registers FuseRay's live wiring board operations with the Open Agentic Web runtime.
// Loaded by agent-manifest.json ("actions.module"). Only names listed in
// "actions.agentTools" become model tools (website_<name>).

const FALLBACK_PUBLIC_INFO = {
  app: "FuseRay",
  liveUrl: "https://fuseray.vercel.app",
  standards: ["IEC 60364", "IEC 60446", "IEC 60617", "PUIL"],
  catalogCount: 54,
  modules: [
    "lighting-single",
    "lighting-series",
    "lighting-hotel",
    "lighting-intermediate",
    "lighting-dual-group",
    "lighting-elcb",
    "lighting-ldr",
    "lighting-sandbox",
    "motor-phb-3p",
    "motor-dol",
    "motor-fwd-rev",
  ],
};

function getBridge() {
  return globalThis.__FUSERAY_AGENT_BRIDGE__ ?? null;
}

class FuseRaySiteActions {
  static registerActions(actions) {
    actions.register(FuseRaySiteActions.getCircuitStateAction());
    actions.register(FuseRaySiteActions.loadPresetAction());
    actions.register(FuseRaySiteActions.toggleSimulationAction());
    actions.register(FuseRaySiteActions.clearWiresAction());
  }

  static getCircuitStateAction() {
    return {
      name: "get_circuit_state",
      description:
        "Read the live FuseRay wiring board state including active exercise, MCB status, wire count and connections, loadWatts, loadAmps, shortCircuit, mcbTripped, energizedLampIds, PUIL/IEC compliance score, violations, and diagnostics. Call this before answering questions about the visitor's circuit.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: () => {
        const bridge = getBridge();
        if (!bridge || typeof bridge.getCircuitState !== "function") {
          return {
            ok: true,
            mode: "static-summary",
            ...FALLBACK_PUBLIC_INFO,
          };
        }
        return bridge.getCircuitState();
      },
    };
  }

  static loadPresetAction() {
    return {
      name: "load_preset",
      description:
        "Load a wiring preset ('correct', 'short', or 'neutral') on the active FuseRay board, or optionally switch to a different exercise first. Reversible write action.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["preset"],
        properties: {
          preset: {
            type: "string",
            enum: ["correct", "short", "neutral"],
            description: "Which wiring preset to load on the board.",
          },
          exerciseId: {
            type: "string",
            enum: [
              "lighting-single",
              "lighting-series",
              "lighting-hotel",
              "lighting-intermediate",
              "lighting-dual-group",
              "lighting-elcb",
              "lighting-ldr",
              "lighting-sandbox",
              "motor-phb-3p",
              "motor-dol",
              "motor-fwd-rev",
            ],
            description: "Optional exercise ID to switch to before loading the preset.",
          },
        },
      },
      execute: (args) => {
        const bridge = getBridge();
        if (!bridge || typeof bridge.loadPreset !== "function") {
          return {
            ok: false,
            reason: "FuseRay interactive board is not mounted in this frame.",
          };
        }
        return bridge.loadPreset(args.preset, args.exerciseId);
      },
    };
  }

  static toggleSimulationAction() {
    return {
      name: "toggle_simulation",
      description:
        "Turn the Main MCB Live Simulation ON (energized) or OFF (safe de-energized) on the FuseRay board and return the resulting live electrical simulation telemetry.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["live"],
        properties: {
          live: {
            type: "boolean",
            description: "Set true to energize the Main MCB (Live Sim ON), or false to turn power OFF.",
          },
        },
      },
      execute: (args) => {
        const bridge = getBridge();
        if (!bridge || typeof bridge.setSimulationLive !== "function") {
          return {
            ok: false,
            reason: "FuseRay interactive board is not mounted in this frame.",
          };
        }
        return bridge.setSimulationLive(Boolean(args.live));
      },
    };
  }

  static clearWiresAction() {
    return {
      name: "clear_wires",
      description:
        "Remove all wires currently placed on the FuseRay wiring board. Marked irreversible so the browser asks the visitor to confirm first.",
      effect: "irreversible",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {},
      },
      execute: () => {
        const bridge = getBridge();
        if (!bridge || typeof bridge.clearWires !== "function") {
          return {
            ok: false,
            reason: "FuseRay interactive board is not mounted in this frame.",
          };
        }
        return bridge.clearWires();
      },
    };
  }
}

export const registerActions = FuseRaySiteActions.registerActions;
