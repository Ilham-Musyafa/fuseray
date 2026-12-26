# FuseRay Studio Hardware Previews (Drop-In Folder)

Drop photorealistic studio product renders (`.webp`, `.jpg`, or `.png`) into this folder using the component's exact `kind` filename (for example `lamp-bulb.webp`).

**Zero code edits required:** `HardwarePickerModal.tsx` automatically discovers every image in `src/assets/hardware/` via Vite `import.meta.glob`. Any component without an image file here gracefully falls back to the built-in 2.5D vector preview.

## Recommended Image Specs
- **Format:** `.webp` (quality 82–85) — keeps PWA bundle ultra-fast (~5–20 KB each)
- **Size:** `384×384` px square (clean pure white `#FFFFFF` studio background, centered product)

## Recommended Google Colab Prompt Template
```text
Studio product photography of a single realistic {PRODUCT_DESCRIPTION},
isometric 3/4 view, centered on a pure solid white #FFFFFF background,
soft commercial catalog lighting, crisp materials, no text, no watermark,
no hands, Schneider / Philips electrical catalog style
```

## Complete Filename Checklist (35 Components)

### Lamps & Loads (Priority for Studio 3D Renders)
- [x] `lamp-downlight.webp` — Recessed LED Ceiling Downlight (white trim, frosted diffuser, orange spring clips)
- [x] `lamp-floodlight.webp` — Outdoor IP65 Black Die-Cast Aluminum LED Floodlight with U-bracket
- [x] `lamp.webp` — Standard E27 Ceiling LED Bulb + Ceramic/White E27 Batten Fitting
- [x] `lamp-tl.webp` — T8 LED Fluorescent Tube Light in Slim Aluminum Batten Housing
- [x] `lamp-panel.webp` — 60×60cm Slim Recessed White Aluminum LED Ceiling Panel
- [x] `lamp-spotlight.webp` — Matte Black Track Rail Accent Spotlight Fixture
- [x] `lamp-sconce.webp` — Architectural Up-Down Matte Black Wall Sconce Lamp
- [x] `lamp-pendant.webp` — Modern Matte Black Dome Hanging Pendant Lamp
- [x] `lamp-strip.webp` — 12V LED Strip Coil + Slim Aluminum Power Supply Driver
- [x] `lamp-bollard.webp` — Outdoor Matte Dark-Grey Metal Garden Bollard Pillar Lamp
- [x] `lamp-pju.webp` — Die-Cast Aluminum Cobra-Head LED Street Light (PJU)
- [x] `lamp-emergency.webp` — Green Illuminated Wall-Mount Emergency EXIT Backup Light
- [x] `bell.webp` — White Rectangular Electric Doorbell Chime Box
- [x] `exhaust-fan.webp` — Square White Ceiling/Wall Bathroom Exhaust Ventilation Fan
- [x] `socket.webp` — White Flush-Mount Grounded Schuko Wall Socket (16A + Earth Clips)

### Smart, Sensor & Automation Switches
- [x] `switch-timer.webp` — DIN-Rail Digital Time Switch (`06:00` LCD, programming buttons, brass screw terminals)
- [x] `switch-dimmer.webp` — White Wall Plate Rotary Dimmer Switch with Knob
- [x] `ldr.webp` — Outdoor Photocell Light Sensor (AS-10 / Selcon translucent hood + bracket)
- [x] `switch-pir.webp` — White Ceiling/Wall PIR Motion Sensor with Faceted Fresnel Dome
- [x] `switch-touch.webp` — Black Tempered Glass Capacitive Touch Wall Switch with Blue LED Ring
- [x] `switch-remote.webp` — RF 433MHz Ceiling Receiver Box + Compact Handheld Remote Control
- [x] `switch-smart.webp` — Compact White Inline Smart Wi-Fi Relay Module (Sonoff/Tuya style)
- [x] `switch-keycard.webp` — Hotel Wall Keycard Power Switch with Inserted RFID Card

### Mechanical Switches & Protection
- [x] `switch-single.webp` — White 1-Gang Wall Rocker Light Switch (86×86mm)
- [x] `switch-series.webp` — White 2-Gang Double Rocker Wall Light Switch
- [x] `switch-triple.webp` — White 3-Gang Triple Rocker Wall Light Switch
- [x] `switch-hotel.webp` — White Two-Way Staircase/Hotel Wall Rocker Switch
- [x] `switch-cross.webp` — White 4-Way Intermediate Cross Wall Switch
- [x] `switch-dpst.webp` — White 20A Double-Pole Water Heater Switch with Red Rocker & Neon LED
- [x] `switch-pullcord.webp` — White Ceiling Pull-Cord Switch with Beaded Cord & Acorn Grip
- [x] `switch-bell.webp` — White Momentary Doorbell Push Switch with Bell Icon
- [x] `switch-combo.webp` — White Horizontal Switch + Grounded Schuko Socket Combo Plate
- [x] `mcb.webp` — 1-Pole DIN-Rail Miniature Circuit Breaker (MCB C10)
- [x] `elcb.webp` — 2-Pole DIN-Rail ELCB / RCCB 30mA Residual Current Breaker with Blue Test Button
- [x] `pe-bus.webp` — DIN-Rail Green-Yellow Insulated 4-Way Brass PE Grounding Busbar
- [x] `junction-box.webp` — Grey IP55 Electrical T-Dos Junction Box with 4 Conduit Entries

### Custom Tool Cursors (`src/assets/cursors/`)
- [x] `src/assets/cursors/testpen-cursor.png` (or `.webp`, `32×32` transparent background, flathead metal tip pointing bottom-left) — Custom Neon Testpen Screwdriver cursor auto-discovered by `src/utils/testpenCursor.ts`!
