# 33/11 kV Distribution Substation (Reference Model) — Digital Image

[![Utility: APEPDCL](https://img.shields.io/badge/Utility-APEPDCL-emerald)](#)
[![Substation ID: REF-01](https://img.shields.io/badge/Substation%20ID-REF--01-cyan)](#)
[![Voltage: 33/11 kV](https://img.shields.io/badge/Voltage%20Class-33%2F11%20kV-amber)](#)
[![Mode: Simulation & Digital Image](https://img.shields.io/badge/Operating%20Mode-Simulated%20Digital%20Image-blue)](#)

> **REF-01** is a working, extensible **Digital Image** reference model for an unmanned **33/11 kV Distribution Substation**, **Prepared for APEPDCL · IIT Madras** (Eastern Power Distribution Company of Andhra Pradesh Limited).
>
> Designed for SCADA control centre monitoring and distribution engineering studies, the platform combines a calculated telemetry simulator, an interactive vector Single-Line Diagram (SLD), a compact 3D WebGL switchyard with day/night lighting, condition-based asset monitoring (DGA & Duval Triangle 1, vacuum breaker health), SCADA alarm lifecycle auditing, and SCADA / IEC 61850 integration mapping.
>
> All parameters, equipment ratings, and simulated readings in this reference model are **provisional** and strictly **read-only**.

---

## Substation Baseline & Configuration (Provisional)

| Asset Class | Provisional Quantity | Provisional Rating | Description |
| :--- | :--- | :--- | :--- |
| **Power Transformers** | 2 Units (`PTR-01`, `PTR-02`) | 8 MVA, 33/11 kV | Dyn11, ONAN/ONAF cooling, 17-tap OLTC, no tertiary winding |
| **33 kV Single Bus & Bays** | `BUS-33` + 4 VCBs (`CB-331`–`CB-334`) | 36 kV, 1250 A, 25 kA | `CB-331` Incomer-1 (closed), `CB-332` Incomer-2 (standby open), `CB-333`/`CB-334` PTR HV |
| **11 kV Split Bus & Coupler** | `BUS-11A`, `BUS-11B` + `CB-111`, `CB-112`, `CB-110` | 12 kV, 1250 A, 25 kA | PTR LV breakers (`CB-111`, `CB-112`) and normally open bus coupler (`CB-110`) |
| **11 kV Outgoing Feeders** | 6 Feeders (`F1`–`F6`) | 12 kV, 800 A, 25 kA VCBs | Section A: `F1` Residential (1.8 MW), `F2` Commercial (1.6 MW), `F3` Hospital & Water Works (1.3 MW); Section B: `F4` Industrial (2.2 MW), `F5` Agriculture (1.2 MW), `F6` Semi-urban (1.3 MW) |
| **Capacitor Banks** | 2 Units (`CAP-01`, `CAP-02`) | 1 MVAR, 11 kV | One 1 MVAR switched capacitor bank per 11 kV bus section |
| **Station Service Transformer** | 1 Unit (`ST-01`) | 100 kVA, 11/0.433 kV | Auxiliary supply for unmanned substation RTU, battery charger & yard lighting |

All substation names, ratings, feeder allocations, and bay mappings are centralized in `src/config/siteData.ts` so a real pilot substation can be configured by editing one file.

---

## Key Modules

1. **Overview Dashboard:** Displays total load (`9.4 MW` / `2.4 MVAR` normal), `33 kV` and `11 kV` bus voltages, grid frequency, two `PTR-01` / `PTR-02` transformer cards, and a live 6-feeder table reading breaker states from telemetry.
2. **3D Switchyard (Three.js):** Compact `45 m × 35 m` distribution yard with two 8 MVA transformers (radiators and conservators), `~6 m` 33 kV and `~4.5 m` 11 kV gantries, outdoor vacuum circuit breakers, two capacitor banks, station transformer, small control room, crushed gravel, and perimeter fence. Defaults to bright Day mode with physical-unit floodlights for Night mode.
3. **Single-Line Diagram (SLD):** Interactive IEC-style schematic with `33 kV` single bus at the top and `11 kV` split bus (`BUS-11A`, `BUS-11B`, `CB-110` coupler) at the bottom, dead sections shaded grey, and pinch/pan support.
4. **Calculated Telemetry & 8 Fault Scenarios:** Computes transformer loading dynamically from connected feeder loads (PF ≈ `0.906`) minus section capacitor MVAR and currents via $I = S / (\sqrt{3} \times V)$, with full-precision thermal integration and 8 demo scenarios:
   - Normal operation (`9.4 MW`, `2.4 MVAR`, `4.85 MVA` / `61%` per PTR)
   - Coastal summer peak (`42.5 °C` ambient, `~78 °C` hot-spot)
   - PTR-1 overload (`9.0 MVA`, `113%`, `~102 °C` hot-spot, alarm `> 95 °C`)
   - 33 kV Incomer-1 failure (`CB-331` opens, dead bus, `CB-332` closes after 8 steps; time compressed for demo)
   - PTR-1 trip (`CB-333` & `CB-111` open, `CB-110` closes after 5 steps, `PTR-02` at `9.7 MVA` / `121%`, `~108 °C` hot-spot alarm)
   - Feeder `F5` earth-fault trip (`F5` drops to zero, total falls to `8.2 MW`)
   - PTR-2 oil gas rise (`CH4 → 120`, `C2H4 → 90`, `C2H2 → 2 ppm`, Duval Triangle 1 Zone `T2` 300–700 °C, reduced health index & alarm)
   - RTU communication loss (`STALE` / `COMM_FAIL` telemetry quality)
5. **Alarms & Audit Trail:** Distribution protection alarms (overcurrent, earth fault, Buchholz, OTI/WTI, DGA) and operator audit logging attributed to `Control Centre Operator (Demo)`.
6. **SCADA & IEC 61850 Tab:** Documents **IEC 60870-5-104** from the RTU to the SCADA control centre alongside optional/future IEC 61850 MMS, GOOSE, and Sampled Values (`optional, future`), standard `XCBR.Pos` double-point values (`00` intermediate, `01` open, `10` closed, `11` bad), `YPTR.HPTmp` / `SIML.Tmp` mappings (marked `to verify` where unconfirmed), and an exportable `generateSubstationSCL()` `.scd` template.
7. **Asset Inventory, Trends & Site Verification:** Searchable bay/asset registry, ring-buffer trend plotting with CSV export, and provisional site verification ledger.

---

## Getting Started

```bash
# Install dependencies (use --legacy-peer-deps if npm hits the pre-existing esbuild/vite peer range)
npm install --legacy-peer-deps

# Start local development server
npm run dev

# Type check & build production bundle
npm run lint
npm run build
```

---

*Reference Digital Image Model (`REF-01`) — Prepared for APEPDCL · IIT Madras.*
