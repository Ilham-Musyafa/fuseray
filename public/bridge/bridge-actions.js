// Public cross-origin read-only action bridge for FuseRay.
// Allows partner Open Agentic Websites to query FuseRay's public capabilities,
// electrical standards, and available training modules safely.

const PUBLIC_FUSERAY_CATALOG = {
  ok: true,
  site: "FuseRay — Interactive 2.5D/3D Electrical Wiring Simulator & 3-Agent AI Mentor",
  url: "https://fuseray.vercel.app",
  standards: ["IEC 60364", "IEC 60446", "IEC 60617", "PUIL"],
  catalogComponents: 54,
  beginnerExercises: 10,
  threePhaseModules: ["motor-phb-3p", "motor-dol", "motor-fwd-rev"],
  lightingModules: [
    "lighting-single",
    "lighting-series",
    "lighting-hotel",
    "lighting-intermediate",
    "lighting-dual-group",
    "lighting-elcb",
    "lighting-ldr",
    "lighting-sandbox",
  ],
  capabilities: [
    "230V 1-Phase residential lighting physics & thermal MCB simulation",
    "400V 3-Phase industrial DOL & Forward-Reverse motor control",
    "3-Agent PUIL/IEC Safety Inspector, Fault Troubleshooter & Socratic Coach",
    "Live IEC 60617 Schematic & Single-Line Diagram (SLD) synchronization",
    "Offline Blueprint & Diagram Importer (Text BOM, SVG, DXF, JSON)",
  ],
};

class BridgeActions {
  static EVERY_SITE = ["*"];

  static registerActions(actions) {
    actions.register({
      name: "get_circuit_state",
      description:
        "Read FuseRay's public electrical training modules, supported IEC/PUIL standards, 54-component studio catalog summary, and simulator capabilities. Read-only and safe for cross-origin partner agents.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: () => PUBLIC_FUSERAY_CATALOG,
    });
  }
}

export const registerActions = BridgeActions.registerActions;
