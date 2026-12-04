# Telstra Dynamic 5G — Construction Living Site Demo

> A single consolidated project proposal and implementation guide for the interactive construction-site showcase.

![Telstra Dynamic 5G construction living-site concept showing the four lifecycle stages and network-prioritisation comparison](./image.png)


## 1. Proposal overview

The showcase demonstrates how **Telstra Dynamic 5G** could provide an adaptable connectivity foundation for a construction site whose connectivity needs change from mobilisation through handover.

**Core proposition: connectivity that evolves as the build evolves.**

1. Connect the site before permanent fibre is available.
2. Support fixed infrastructure and direct 5G user equipment (UEs).
3. Protect selected critical workloads during peak demand.
4. Show the trade-offs created when multiple uplink-heavy applications compete.
5. Retain wireless connectivity as a resilience option after handover.

The illustrative customer scenario is a greenfield **Northside Hospital Build**. Its workforce grows from 28 to 400 people, permanent street fibre takes months, and site systems such as CCTV, Microsoft Teams, AR/BIM, plant control, IoT sensors, worker devices, and drone surveys compete for uplink and downlink capacity.

> All throughput, latency, coverage predictions, UE counts, SLA figures, lead times, and application outcomes in this repository are illustrative demo values. This is not a live network, RF-planning, coverage, commercial, or SLA-validation tool.

## 2. Run locally

### Prerequisites

- Node.js and npm

### Install and start

```bash
npm install
npm run dev
```

The development server is configured for `http://localhost:3000` and listens on all interfaces.

### Project commands

| Command | Purpose |
|---|---|
| `npm run dev` | Start the Vite development server on port 3000 |
| `npm run build` | Create a production build in `dist/` |
| `npm run preview` | Preview the production build |
| `npm run lint` | Run TypeScript checking with `tsc --noEmit` |
| `npm test` | Run the deterministic simulation tests with Node's test runner |
| `npm run clean` | Remove `dist/` |

## 3. Experience map

The application has three screens controlled from a shared responsive header:

### Coverage Map — initial screen

- Explores six illustrative Australian construction precincts.
- Switches between `5G & 4G`, `5G Standalone (Dynamic 5G)`, `5G`, and `4G / 4GX` layers.
- Searches sites by project, city, state, or type.
- Zooms an SVG map and displays a selected-site marker.
- Compares predicted signal, mobilisation timing, recommended gateway hardware, and potential slice use.
- Opens the Living Site simulation through **Open in Living Site**.

### Living Site — interactive lifecycle simulation

- Presents four selectable lifecycle stages.
- Animates the site, people, vehicles, tower, Cradlepoint gateway, traffic heatmap, and traffic packets with a custom HTML5 Canvas renderer.
- Separates Cradlepoint Fixed Wireless workloads from direct 5G UE workloads.
- Allows any of eight workloads to be toggled.
- Lets the presenter choose a priority and activate Traffic Steering.
- Inspects degraded, adjusted, nominal, and protected workload feeds in Stage 3.
- Demonstrates fibre-cut resilience and a performance docket at handover.

### About Dynamic 5G

- Explains shared-PDU contention versus isolated slice lanes.
- Presents Fixed Wireless and Dynamic 5G for Video Calling product cards.
- Visualises an illustrative eight-hour T-Connect pay-for-performance shift.
- Distinguishes capabilities available today, connected ecosystem applications, and future slicing direction.
- Previews six cross-industry equivalents for the construction-site story.

## 4. The four-stage construction story

Lifecycle stages are defined in `src/data/constructionData.ts`.

| Step | Stage (`id`) | Timeline | Workers | Default workloads | Story outcome |
|---|---|---|---:|---|---|
| 1 | **Set up site** (`setup`) | Day 1 | 28 | `site_office`, `teams_video` | Compare Fixed Wireless mobilisation in 2–3 days with fibre at 8+ weeks. |
| 2 | **Build** (`build`) | Week 10 | 185 | Site office, Teams, CCTV, AR/BIM, IoT, autonomous crane | Add structural steel and higher traffic from digital construction applications. |
| 3 | **Adjust on demand** (`storm`) | Week 30 · 11:30 AM | 400 | All eight workloads | Create peak uplink contention, inspect an affected feed, and make a priority decision. |
| 4 | **Complete and beyond** (`handover`) | Week 70+ · Handover | 65 | Site office, Teams, CCTV, IoT | Complete the hospital, retain wireless backup, simulate a fibre cut, and open the performance docket. |

The current UI begins in the `setup` stage when the user enters Living Site. The high-demand `storm` stage is the scenario intended for the main prioritisation walkthrough.

## 5. The eight modelled workloads

The simulation models two radio connection paths in `SITE_TOKENS`.

| Workload (`id`) | Connection path | Baseline ↑UL / ↓DL | Role in the scenario |
|---|---|---:|---|
| **Site Office Wi-Fi & Laptops** (`site_office`) | Via Cradlepoint 5G | 6 / 18 Mbps | Day-1 site-office and general enterprise connectivity. |
| **Site Collaboration (Teams)** (`teams_video`) | Via Cradlepoint 5G | 8 / 10 Mbps | Video calling and collaboration; mapped to Dynamic 5G for Video Calling. |
| **AI Safety Cameras & CCTV** (`ai_camera`) | Via Cradlepoint 5G | 30 / 4 Mbps | Uplink-heavy perimeter safety stream and the CAM-04 demonstration. |
| **Plant & Concrete IoT Sensors** (`iot_sensors`) | Via Cradlepoint 5G | 5 / 1 Mbps | Concrete curing, plant-gate, and environmental telemetry. |
| **Field Supervisor AR / BIM Tablets** (`ar_bim`) | Direct 5G UE → tower | 6 / 22 Mbps | Cloud BIM models, clash detection, and AR overlays. |
| **Worker Wearables & BYOD Mobiles** (`wearables`) | Direct 5G UE → tower | 5 / 3 Mbps | Safety beacons and worker mobile devices. Worker count scales this UE model. |
| **Drone 4K Survey Controller** (`drone`) | Direct 5G UE → tower | 42 / 4 Mbps | High-burst orthomosaic and inspection upload that creates the main trade-off. |
| **Autonomous Crane & Plant Control** (`autonomous_crane`) | Direct 5G UE → tower | 16 / 8 Mbps | Crane cameras, anti-collision telemetry, and connected plant control. |

The canvas also renders site vehicles, a tower crane, workers, an ambulance at handover, a Cradlepoint reception zone, the 5G Standalone tower, and the 5G core. The crane truck and forklift link to the gateway, while the dump truck uses a direct 5G path.

## 6. Peak-demand walkthrough

At the `storm` stage, all eight workloads produce **136 Mbps of simulated uplink demand against 68 Mbps of available uplink capacity**. Download demand is 81 Mbps against 150 Mbps. The simulation intentionally produces a contention event to make network-priority choices visible.

### Before Traffic Steering

- Cradlepoint traffic can share one PDU session, allowing a heavy CCTV upload to contend with Teams and office traffic inside the gateway path.
- The safety message reports an alert delay.
- The camera or selected workload feed degrades to visibly congested output.
- The comparison panel shows best-effort status and reduced delivered throughput.

### Choose a priority

| Choice (`id`) | Protected tokens | Demonstrated outcome | Explicit trade-off |
|---|---|---|---|
| **Protect site safety & security** (`safety`) | `ai_camera`, `wearables` | CAM-04 returns to HD, the worker is alerted, and the reversing plant stops. | Drone upload is paced to a lower lane and completes later. |
| **Support collaboration & site ops** (`operations`) | `teams_video`, `site_office`, `autonomous_crane` | Teams remains clear and site operations continue. | Bulk survey transfer adjusts its speed. |
| **Protect digital construction (AR / BIM)** (`digital`) | `ar_bim`, `iot_sensors`, `autonomous_crane` | BIM overlays and connected construction telemetry remain usable. | Drone transfer slows; safety feed can operate at reduced quality. |
| **Prioritise drone inspection burst** (`inspection`) | `drone` | The 4K survey completes rapidly. | CAM-04 remains degraded, raising the priority decision: “Would you make that call at 11:30?” |

The `operations` choice is labelled **Available today** because it maps to Dynamic 5G for Video Calling. The Safety, Digital/AR, and Drone choices are labelled **Vision demo** rather than current product commitments.

### Inspect the consequence

The Stage 3 feed inspector in `PriorityFeedModal.tsx` can switch among:

- CAM-04 safety CCTV
- Microsoft Teams
- AR/BIM synchronisation
- Drone uplink

Each tab changes the simulated feed, telemetry, status, explanation, and traffic-steering state. The camera treatment deliberately simulates downsampling, macroblock tearing, dropped blocks, delayed AI detection, and recovery to a protected HD feed.

Selecting **Protect all?** exposes the intended constraint:

> “When everything's on one slice, nothing is prioritised. Pick one priority to protect today—multi-slice is on the roadmap and will be released soon.”

### Camera feed and traffic steering

![CAM-04 safety-camera contention and the protected 1080p HD feed after Traffic Steering is activated](./camera-view.png)

### Live construction-site simulator

![Interactive living-site simulator showing construction workloads, direct 5G devices, the Cradlepoint gateway, and the Telstra 5G tower](./live-site-simulator.png)

## 7. Handover and resilience

At `Week 70+`, the canvas changes to a completed hospital at night and adds an ambulance scene. The user can:

1. Open the **Performance Docket**.
2. Start **Simulate Fibre Cut**.
3. Toggle Dynamic 5G to compare degraded best-effort failover with a protected wireless backup state.

The performance docket presents an illustrative T-Connect receipt:

- 8 hours from 07:00 to 14:00.
- 7 of 8 hours meet the 100 Mbps example commitment (88%).
- The 12:00 block delivers 91 Mbps and is marked **Waived / Not charged**.
- Dynamic 5G mode shows an illustrative committed floor of 55 Mbps uplink and 120 Mbps downlink.

## 8. Coverage-map scenario data

`COVERAGE_SITES` contains six fictional or illustrative construction site evaluations. The source values should not be interpreted as validated Telstra coverage or feasibility predictions.

| Site | Location | 5G SA signal | Lead-time illustration vs fibre | Gateway / slice concept |
|---|---|---:|---|---|
| Northside Hospital Greenfield | Sydney, NSW | -84 dBm | 2–3 days vs 8–14 weeks | Cradlepoint W1850 / E3000 · All Traffic + Video Calling |
| Fishermans Bend Innovation Hub | Melbourne, VIC | -88 dBm | 2–4 days vs 10+ weeks | Cradlepoint W1850 Outdoor · All Traffic |
| Woolloongabba Olympic Precinct | Brisbane, QLD | -91 dBm | 3–5 days vs 12 weeks | Cradlepoint site kit · Video Calling + site slice |
| Alkimos Desalination & Corridor | Perth North, WA | -99 dBm | 4–6 days vs 16+ weeks | Cradlepoint W2005 Outdoor · external antenna |
| Osborne Naval Shipyard Expansion | Adelaide, SA | -89 dBm | 3–4 days vs 9+ weeks | Cradlepoint E3000 · All Traffic |
| Inland Rail Regional Compound | Toowoomba West, QLD | -116 dBm (5G SA unavailable) | Feasibility check vs 18+ weeks | Cradlepoint 5G/LTE multi-WAN failover |

The demo classifies dBm values as:

- **Good:** `>= -95 dBm`
- **Moderate:** `-105 dBm` to below `-95 dBm`
- **Basic:** `-115 dBm` to below `-105 dBm`
- **No Coverage:** below `-115 dBm`

## 9. Cross-industry bridge

The About screen maps the construction-site concepts to six sectors:

| Sector | Site equivalent | Priority focus |
|---|---|---|
| Mining & Resources | Remote camp, active pit, or drill pad | Worker safety, autonomous haulage, and remote operations |
| Events & Venues | Pop-up precinct or stadium perimeter | POS, broadcast uplinks, and crowd security |
| Retail & Pop-Ups | Store fit-out or seasonal pop-up | Payments and Microsoft Teams collaboration |
| Utilities & Infrastructure | Substation, water plant, or corridor works | SCADA, telemetry, and field crew communications |
| Logistics & Ports | Distribution centre, yard, or port expansion | Scanning, AI cameras, and fleet dispatch |
| Healthcare & Property | Hospital wing, clinic, or refurbishment | Clinical backup and intelligent building systems |

## 10. Product-truth guardrails

The application deliberately separates three claim layers:

### Available Today

- Dedicated Dynamic 5G slicing on 5G Standalone with a committed throughput model.
- Cradlepoint Fixed Wireless deployment where coverage and serviceability are confirmed.
- Dynamic 5G for Video Calling for Microsoft Teams.
- Pay-for-performance proof and reporting.

### Connected Ecosystem

AI safety analytics, CCTV, wearables, cloud BIM, crane sequencing, drone analytics, IoT sensing, and emergency automation are customer or partner applications connected over the network. They are not represented as capabilities created by Dynamic 5G itself.

### Where This Is Heading

Granular per-workload priority switching, mobile-device slicing, concurrent multi-slice orchestration, and commercial handover to a building operator are vision concepts. They require product, network, integration, commercial, and legal validation.

The interactive React app is intentionally fixed to a **single-slice, SLA-backed** simulation mode in `src/App.tsx`. The deterministic core and tests also support `multi_slice` and `isolation_only` modes to demonstrate architectural alternatives, but those modes are not currently selectable in the main UI.

## 11. Technical implementation

### Stack

- React 19
- TypeScript
- Vite 8
- Tailwind CSS 4 through `@tailwindcss/vite`
- Lucide React icons
- Custom HTML5 Canvas 2D rendering
- Responsive inline SVG for the coverage map and product diagrams
- Node's built-in test runner via `tsx`

### Simulation design

`src/logic/networkSimulation.ts` contains pure, deterministic functions for:

- stage capacity and workload demand
- baseline versus protected workload performance
- Cradlepoint intra-device contention
- active UE counts
- safety-alert, camera-feed, and plant-stop outcomes
- dBm coverage classification
- pay-for-performance arithmetic
- workload feed inspector content

The UI passes explicit state into these functions. There is no backend, live telemetry source, RF API, or network-control integration. Fonts are requested from Google Fonts; all project images and the simulation logic are local.

The main animation honours `prefers-reduced-motion` and the interface pairs important colour states with text, icons, `aria-pressed`, `aria-current`, or `role="status"` semantics. Both modal components support backdrop dismissal and the `Escape` key.

### Repository layout

```text
.
├── image.png                         # README visual context
├── camera-view.png                   # Camera-feed and traffic-steering demo view
├── live-site-simulator.png           # Interactive site-network demo view
├── readme.md                         # Single project proposal + implementation guide
├── package.json
├── public/
│   └── assets/telstra-dynamic5g-logo.jpg
└── src/
    ├── App.tsx                       # Screen and scenario state
    ├── assets/images/                # Bundled product and industry artwork
    ├── components/
    │   ├── AboutView.tsx
    │   ├── CoverageMapScreen.tsx
    │   ├── HeroInfographicHeader.tsx
    │   ├── LivingSiteSimulator.tsx
    │   ├── PerformanceDocketModal.tsx
    │   ├── PriorityFeedModal.tsx
    │   └── SiteTrafficCanvas.tsx
    ├── data/constructionData.ts      # Stages, workloads, priorities, sites, SLA data
    ├── logic/networkSimulation.ts    # Pure simulation engine
    ├── logic/networkSimulation.test.ts
    └── types/simulation.ts
```

### Verification

The current automated suite covers 16 scenarios, including:

- storm contention and safety resolution
- honest drone/safety trade-offs
- fibre-cut resilience
- SLA billing arithmetic
- dBm classification and layer selection
- both radio connection paths
- upload and download throughput
- active UE scaling
- camera degradation and recovery
- single-PDU contention
- isolation-only operation
- multi-slice orchestration in the simulation core

The repository has been checked with:

```bash
npm run lint
npm test
npm run build
```

## 12. Sources

Reference links captured from the original proposal context:

- [Telstra Dynamic 5G — product page](https://www.telstra.com.au/business-enterprise/products/mobility-solutions/plans-and-devices/dynamic-5g)
- [Telstra Dynamic 5G on Fixed Wireless — digital brochure](https://www.telstra.com.au/content/dam/shared-component-assets/tecom/mobility/plans-devices/dynamic-5g/telstra-dynamic-5g-digital-brochure.pdf)
- [Telstra Our Coverage](https://www.telstra.com.au/coverage-networks/our-coverage)
- [techpartner.news — Dynamic 5G application slice for Microsoft Teams](https://www.techpartner.news/news/telstra-launches-dynamic-5g-application-slice-for-microsoft-teams-628749)
- [B&T — “Together Builds Better” campaign context](https://www.bandt.com.au/telstra-says-together-builds-better-in-new-gov-enterprise-campaign-via-61-bear-meets-eagle-on-fire/)
