# Shift Handover Intelligence

[![tests](https://github.com/Jonathan-Jerrick/shift-handover-intelligence/actions/workflows/tests.yml/badge.svg)](https://github.com/Jonathan-Jerrick/shift-handover-intelligence/actions/workflows/tests.yml)

Four Freddy AI agents and a rules engine on Freshservice that find every shift risk at a factory shift change, give each one an owner, and get it confirmed before the next shift starts.

Built solo by Jonathan Jerrick B (NIT Trichy) in the 24-hour final of The Great Agent Hackathon (TGPF 2026) at the Freshworks office in Bengaluru, where it won Track 2, Platform Agent Skills and Knowledge. Twenty finalists reached the final from 600+ participants.

## Demo video

[![Shift Handover Intelligence demo video](https://img.youtube.com/vi/P7PxeZefhxI/maxresdefault.jpg)](https://youtu.be/P7PxeZefhxI)

A walkthrough of the final-round build running on Freshservice. [Watch it on YouTube.](https://youtu.be/P7PxeZefhxI)

## What it is

Shift Handover Intelligence is a set of four agents in Freshservice AI Agent Studio (Handover, Coverage, Insights and Roster) backed by the **Kestrel Shift Risk Engine**, a Freshworks FDK app. Supervisors talk to the agents in the Freshservice support portal. The engine does the reasoning the agents must not guess at: it reads the plant's tickets, planned changes, roster and skills, applies six rules, and writes each shift risk to Freshservice as its own ticket.

A shift risk is two facts that are fine alone and dangerous together. On the demo plant's Line 3 tonight:

```
20:10    Maintenance   Station 4 safety door sensor repair left half done, panel open
02:00    Planning      Line 3 changeover that switches the same safety circuit off and on
Tonight  HR            The only certified changeover setter on nights calls in sick
```

Each record sits in a different place and looks routine. Together, a worker stands at an open safety door while the power cycles, and nobody on shift is qualified to run the changeover.

## What it does (business objective)

A production line changes hands three times a day, 1,095 times a year, and each handover is a ten-minute conversation run from memory. Around 40% of plant incidents start at shift change. The objective is to make every shift start with the few things that can hurt tonight found, owned and confirmed by name, inside the Freshservice the plant already runs.

| Agent | Who uses it | What it does |
| --- | --- | --- |
| Handover Agent | Outgoing and incoming shift supervisors | Opens on the most dangerous open item, refuses a false "quiet shift", asks for a watch condition on each item, commits the handover as a ticket, briefs the incoming supervisor in risk order and records who confirmed each risk |
| Coverage Agent | Shift supervisors | Records an absence, checks the next shift against station skill requirements, ranks replacements by skill, rest hours, weekly hours and consent, and assigns the person the supervisor picks |
| Insights Agent | Plant head, safety, HR | Morning brief (stops, minutes lost, risks raised and confirmed, absences, labour-rule breaks, top three actions) and questions answered from the records |
| Roster Agent | Production planner, HR and time office | Checks a roster against the plant's labour rules and says what a leave request leaves short |

Every risk ticket carries an owner, a priority and a 15-minute response SLA. A risk moves from **Open** (raised) to **Pending** (confirmed by the incoming supervisor) to **Resolved** (the facts no longer hold). The engine resolves a risk when its facts go away and reopens it when they come back. The ticket list is the audit trail.

## What it doesn't do (out of scope)

- It does not fix anything or make the call. The agents never clear a line, sign off a repair, approve leave or publish a roster. The Maintenance Lead, the supervisor and HR decide.
- It does not assign cover on its own. It ranks candidates; the supervisor picks one, and the worker can still say no.
- It does not connect to SAP PM, MES, time-and-attendance or HR systems. It reads facts that already live in Freshservice as tickets, changes, requesters and custom objects.
- It does not take phone calls. Absences reach it through the portal or as tickets. A voice channel for phoned-in absences was designed and left out of this build.
- It does not act on changes edited in the Freshservice UI straight away. Platform 3.0 has no serverless event for changes, so the next scan picks them up.
- It runs on one demo plant, Kestrel Components, with its own seeded data.

## Product integrations

Everything runs on Freshworks. No outside AI or data service is involved.

- **Freshservice AI Agent Studio (Freddy AI)** - hosts the four agents and their 13 workflows (collect info, API action and custom response blocks), and routes each supervisor message to the right workflow.
- **Freshservice support portal** - the channel supervisors use. The Handover Agent is deployed there as the front door, with the other agents' workflows shared into it.
- **Freshservice knowledge base** - the "Kestrel Plant Operations" solution articles ground all four agents in the plant's rules.
- **Freshworks FDK (App SDK, platform 3.0, Node 24)** - runs the Kestrel Shift Risk Engine as a serverless app: 9 AI actions the agents call, `onTicketCreate` and `onTicketUpdate` events that re-scan a line when an absence, leave, repair or quality hold is logged, request templates for the Freshservice API, and app data storage for the risk index.
- **Freshworks Developer Portal** - publishes each engine build as a custom app version available to AI Agent Studio.
- **Freshworks app gallery (Marketplace, custom apps)** - installs and updates the engine on the Freshservice account with its settings (domain, API key, workspace).
- **Freshservice REST API v2** - the engine reads tickets, changes, requesters and custom-object records and writes risk tickets, handover tickets, notes and roster updates through it. The plant seeder loads the demo plant through the same API.
- **Freshservice tickets, changes, requesters and custom objects** - the plant's records: stops, repairs, absences, leave and quality holds as tickets; planned work as changes; people and consents as requesters; roster, worker skills, work rules, station requirements, equipment and shift calendar as custom objects.
- **Freshservice SLA policies** - the "Shift Risk - plant floor" policy gives every risk ticket a 15-minute response target around the clock.

## System interaction diagram

```mermaid
flowchart TB
    subgraph People["Plant people"]
        OUT["Outgoing supervisor"]
        INC["Incoming supervisor"]
        MGR["Plant head, HR, planner"]
    end

    subgraph FS["Freshservice"]
        PORTAL["Support portal<br/>Ask Kestrel Handover Agent"]
        subgraph STUDIO["AI Agent Studio, Freddy AI"]
            HA["Handover Agent<br/>front door, H1 to H5"]
            CA["Coverage Agent<br/>C0 to C3"]
            IA["Insights Agent<br/>I1, I2"]
            RA["Roster Agent<br/>R1, R2"]
        end
        KB["Knowledge base<br/>Kestrel Plant Operations"]
        subgraph REC["Freshservice records"]
            TK["Tickets<br/>stops, repairs, absences, leave, holds"]
            CH["Changes<br/>planned work"]
            CO["Custom objects<br/>roster, skills, rules, stations"]
            RQ["Requesters<br/>people, consents"]
        end
        RISK["Shift Risk tickets<br/>owner, priority, SLA"]
        HND["Shift Handover tickets"]
        SLA["SLA policy<br/>Shift Risk - plant floor"]
    end

    subgraph ENGINE["Kestrel Shift Risk Engine, FDK serverless app"]
        ACT["9 AI actions"]
        RULES["6 shift-risk rules"]
        EVT["Ticket events"]
        DB["App data storage<br/>risk index"]
    end

    subgraph REL["Freshworks release path"]
        CLI["FDK CLI<br/>validate, pack"] --> DEV["Developer Portal<br/>custom app version"] --> GAL["App gallery<br/>install, settings"]
    end

    People --> PORTAL --> HA
    HA -. "shared workflows" .-> CA & IA & RA
    KB -. "grounding" .-> HA
    STUDIO -->|"API action calls"| ACT
    ACT <-->|"REST API v2"| REC
    ACT --> RULES
    RULES <--> DB
    RULES -->|"raise, update, resolve"| RISK
    ACT -->|"commit handover"| HND
    SLA --> RISK
    TK -->|"absence, leave, repair or hold logged"| EVT --> RULES
    GAL -->|"installs"| ENGINE
```

What happens when a certified setter calls in sick:

```mermaid
sequenceDiagram
    actor Sup as Night supervisor
    participant Portal as Freshservice support portal
    participant Agent as Coverage Agent (AI Agent Studio)
    participant Engine as Shift Risk Engine (FDK app)
    participant FS as Freshservice records

    Sup->>Portal: Ravi Kumar called in sick for Line 3 night shift
    Portal->>Agent: routes to "Report an absence"
    Agent->>Sup: reads the details back, asks to confirm
    Sup->>Agent: Yes
    Agent->>Engine: record_absence
    Engine->>FS: create absence ticket, mark roster row Absent
    Engine->>FS: re-scan Line 3: tickets, changes, roster, skills
    Engine->>FS: reopen "Missing skill for planned work" risk ticket
    Engine-->>Agent: absence ticket id and the risk that came back
    Agent->>Sup: absence recorded, nobody left can run the 02:00 changeover
    Sup->>Agent: Find cover for Station 4 tonight
    Agent->>Engine: find_backfill
    Engine-->>Agent: candidates ranked by skill, rest, hours and consent
    Agent->>Sup: Kavitha can cover, Prakash ruled out on rest
```

## The six rules

| Rule | Fires when | Who must act |
| --- | --- | --- |
| Unfinished repair meets planned work | An open repair on power circuit X and planned work on circuit X in the next shift | Maintenance Lead |
| Missing skill for planned work | Planned work needs skill S at level L and nobody available on that shift holds it | Incoming shift supervisor |
| Absent owner of unfinished job | An open repair whose owner is on leave or absent when the repair is due | Maintenance Lead |
| Tired worker on risky task | A power shutdown or lock-out given to someone on their 4th night in a row, or over 10 hours that day | Incoming shift supervisor |
| Roster breaks a labour rule | Over 48 hours in 7 days, under 12 hours rest, or overtime or night work without consent or transport | HR and Time Office |
| Quality hold meets production plan | A batch on quality hold and planned work that uses it within 2 days | Quality Engineer |

Each risk has a stable key built from its rule and the records behind it, so a re-scan updates the existing ticket and never raises a duplicate.

## Workflows

| # | Agent | Workflow | Engine action |
| --- | --- | --- | --- |
| H1 | Handover | Start handover | `scan_shift_risks`, `get_shift_picture` |
| H2 | Handover | Walk the carryovers | `scan_shift_risks` |
| H3 | Handover | Commit handover | `commit_handover` |
| H4 | Handover | Brief me | `scan_shift_risks`, `get_shift_picture` |
| H5 | Handover | Confirm the shift risks | `confirm_shift_risks` |
| C0 | Coverage | Report an absence | `record_absence` |
| C1 | Coverage | Readiness check | `check_shift_readiness` |
| C2 | Coverage | Find a replacement | `find_backfill` |
| C3 | Coverage | Assign the replacement | `assign_backfill` |
| I1 | Insights | Morning brief | `plant_brief` |
| I2 | Insights | Ask the records | `get_shift_picture` |
| R1 | Roster | Check the roster for rule breaks | `scan_shift_risks` |
| R2 | Roster | Leave impact | `find_backfill` |

Every reply quotes the engine's output fields, so the numbers, names and ticket ids an agent gives come from the engine. Before it records an absence or assigns cover, the agent reads the details back and waits for a yes.

## Try it

On the support portal, in order:

1. `Handing over Line 3, end of Shift B` - five risks, opening on the Station 4 safety door
2. `It is locked out. The panel is open and the old sensor is half out. Do not run Station 4 until Deepak Nair signs it off.` - the agent asks for a watch condition
3. `Yes, commit the handover` - a Shift Handover ticket listing the risks carried over
4. `Ravi Kumar EMP-011 called in sick for Line 3 night shift tonight, fever.` - an absence ticket, and the missing-skill risk comes back
5. `Find cover for Station 4 tonight` - Kavitha Murugan can cover; Prakash Iyer is ruled out on rest
6. `Brief me, I'm taking over Line 3 for the night shift` - the risks in order of danger
7. `Confirmed, I understood all of them. Vikram Pillai, EMP-006` - every risk moves to Pending with his name
8. `Morning brief` - stops, minutes lost, risks, absences and labour-rule breaks for the last 24 hours

## Screenshots

Taken on the support portal during the final, in the order of the demo.

| | |
| --- | --- |
| ![The Handover Agent opens on the most dangerous open item](docs/screenshots/01-handover-opens-on-the-top-risk.png) | ![The agent asks what the incoming shift should watch for](docs/screenshots/02-watch-condition-recorded.png) |
| **1. Handover starts.** Five open shift risks, and the agent opens on the half-repaired Station 4 safety door. | **2. Watch condition.** The supervisor describes the door's state and the agent asks what the next shift must watch for. |
| ![The handover is committed as a ticket listing every risk carried over](docs/screenshots/03-handover-committed.png) | ![An absence phoned in is read back, confirmed and recorded](docs/screenshots/04-absence-recorded.png) |
| **3. Handover committed.** A handover ticket lists every open risk carried into the next shift. | **4. Absence recorded.** The agent reads the absence back, waits for a yes, logs it and updates the roster, and the engine raises the missing-skill risk. |
| ![Replacement candidates ranked by skill, rest and hours](docs/screenshots/05-replacement-ranked.png) | ![The chosen replacement is assigned after a read-back](docs/screenshots/06-replacement-assigned.png) |
| **5. Cover found.** Kavitha Murugan can cover; Prakash Iyer is ruled out on rest and Farhan Sheikh is absent. | **6. Cover assigned.** The roster moves Kavitha to Station 4, and the reply names the line she leaves one welder short. |
| ![The incoming supervisor's brief](docs/screenshots/07-incoming-supervisor-brief.png) | ![The incoming supervisor confirms every risk by name](docs/screenshots/08-risks-confirmed-by-name.png) |
| **7. Incoming brief.** The night supervisor inherits six risks and is asked to confirm each one before taking over. | **8. Risks confirmed.** Vikram Pillai confirms all six by name, and each risk ticket moves to Pending. |
| ![The plant head's morning brief](docs/screenshots/09-morning-brief.png) | ![Risk, absence and handover tickets in the Freshservice agent portal](docs/screenshots/10-risk-tickets-in-freshservice.png) |
| **9. Morning brief.** Stops, minutes lost, risks raised and confirmed, repairs, absences and labour-rule breaks, with what to act on first. | **10. The audit trail.** Every risk, absence and handover is a Freshservice ticket with an owner and a status. |

## The demo plant

Kestrel Components is a fictional bracket maker in Coimbatore with three lines, plus a Pune plant that has nothing to do with the story, so the engine has to find relationships rather than match keywords. The seeder loads 28 people, 18 machines on named power circuits, 7 labour rules, 23 skill records, a roster from D-4 to D+1, 65 tickets and 7 planned changes, with 13 days of history. It loads facts only. The engine derives every shift risk. See [`code/plant/README.md`](code/plant/README.md) and [`code/plant/PLANT_CATALOGUE.md`](code/plant/PLANT_CATALOGUE.md).

## Lessons from the build

- App actions arrive in Agent Studio with no declared outputs, so a response block cannot see what the action returned and the model fills the gap with invented numbers. Every engine action now declares its response fields as outputs, and every reply quotes them.
- The shift picture has to include closed tickets. Tonight's two safety-door stops were already closed, and an open-only read reported zero stops. The engine reads every status for the picture and the 14-day repeat count, and the rules act on open items only.
- A plain custom-object list returns only the 100 most recently updated rows. The roster had exactly 100, so the first backfill row pushed the oldest shift out of the read and broke the 48-hour check. The engine now reads the roster as one query per shift.
- One worker can stand in one place per shift. Assigning cover from another line marks the worker's original row Reassigned, and the reply names the line left short.

## Repository layout

```
.
├── README.md
├── .gitignore
├── .github/workflows/tests.yml   runs the engine's unit tests on pushes to main and on pull requests
├── docs/
│   ├── Shift Handover Intelligence Final Presentation.pptx   the final-round deck
│   └── screenshots/            the support-portal screenshots shown above
└── code/
    ├── shift-risk-engine/          Freshworks FDK app (platform 3.0, Node 24)
    │   ├── README.md               every action, its arguments and its output fields
    │   ├── manifest.json           the 9 serverless functions, ticket events and request templates
    │   ├── actions.json            input and output schemas that AI Agent Studio reads for each action
    │   ├── package.json            test dependencies (Vitest)
    │   ├── vitest.config.js        unit-test and coverage settings
    │   ├── config/
    │   │   ├── iparams.json        install settings: Freshservice domain, API key, workspace ID
    │   │   └── requests.json       13 request templates for the Freshservice REST API v2
    │   ├── server/
    │   │   ├── server.js           entry point: the action handlers and ticket events
    │   │   ├── lib/
    │   │   │   ├── actions.js      the 9 AI actions the agents call
    │   │   │   ├── rules/          one file per shift-risk rule, registered in index.js
    │   │   │   │   ├── index.js
    │   │   │   │   ├── unfinished-repair-meets-planned-work.js
    │   │   │   │   ├── missing-skill-for-planned-work.js
    │   │   │   │   ├── absent-owner-of-unfinished-job.js
    │   │   │   │   ├── tired-worker-on-risky-task.js
    │   │   │   │   ├── roster-breaks-a-labour-rule.js
    │   │   │   │   └── quality-hold-meets-production-plan.js
    │   │   │   ├── risk-ticket.js  raises, updates, resolves and reopens risk tickets, and keeps the risk index
    │   │   │   ├── availability.js rest hours, hours in 7 days, leave and consent checks per worker
    │   │   │   ├── context.js      builds the shift picture the rules read
    │   │   │   ├── plant.js        reads and caches the plant's custom objects
    │   │   │   ├── shifts.js       shift windows A, B and C in IST
    │   │   │   ├── freshservice.js paging, statuses, priorities and API calls
    │   │   │   └── util.js         small helpers
    │   │   └── test_data/          sample arguments for each action, for local runs with `fdk run`
    │   └── tests/
    │       ├── rules.test.js       each of the six rules, raising a risk and staying quiet
    │       ├── shifts.test.js      shift windows and IST times
    │       ├── server.test.js      every action and event in the manifest has a handler
    │       ├── test-plant.js       a small plant and shift context for the rule tests
    │       └── fdk-modules.js      loads server modules the way the FDK runtime does
    └── plant/                      Kestrel demo plant (Python 3, standard library only)
        ├── README.md               Freshservice setup and what the plant contains
        ├── PLANT_CATALOGUE.md      every seeded record, as tables
        ├── seed_plant.py           loads the plant through the REST API; safe to re-run, has --dry-run
        ├── catalogue.py            prints the catalogue without touching Freshservice
        └── kestrel/
            ├── __init__.py
            ├── master.py           sites, lines, machines, power circuits, shifts and labour rules
            ├── people.py           the 28 workers and what each one is certified to do
            ├── roster.py           who works where, from D-4 to D+1
            ├── events.py           stops, repairs, absences, leave, quality holds and planned changes
            ├── knowledge.py        the knowledge-base articles the agents ground on
            ├── clock.py            every date as an offset from one anchor day
            └── build.py            turns the plant spec into an ordered list of records to load
```

## Running it

1. **Prepare Freshservice.** Add the ticket fields, categories, change fields, requester fields and six custom objects listed in [`code/plant/README.md`](code/plant/README.md).
2. **Seed the plant** (Python 3, standard library only):
   ```bash
   cd code/plant
   export FRESHSERVICE_DOMAIN=your-domain.freshservice.com
   export FRESHSERVICE_API_KEY=...        # Profile settings > View API key
   python3 seed_plant.py --dry-run
   python3 seed_plant.py                  # safe to re-run; --anchor YYYY-MM-DD moves "tonight"
   ```
3. **Pack the engine** (Node 24.x, FDK 10.x):
   ```bash
   cd code/shift-risk-engine
   fdk validate
   fdk pack --skip-coverage
   ```
   `npm ci && npx vitest run --coverage` runs the unit tests, which GitHub Actions also runs on every push to `main` and every pull request. They check each of the six rules against a small test plant, both raising a risk and staying quiet, plus the shift clock and that every action and event in the manifest has a handler. The actions that call Freshservice were verified end to end on the live instance, through the support portal, before the final.
4. **Publish and install.** Upload `dist/shift-risk-engine.zip` as a custom app version in the Freshworks Developer Portal, choose AI Agent Studio, and publish. Install it from the Freshservice app gallery with the domain (no `https://`), an agent API key and the workspace ID. [`code/shift-risk-engine/README.md`](code/shift-risk-engine/README.md) documents every action and argument.
5. **Build the agents** in AI Agent Studio: four agents on the Kestrel Plant Operations knowledge base, the 13 workflows above, and the Handover Agent deployed to the support portal.

## Tech stack

| Layer | Technology |
| --- | --- |
| Agents | Freshservice AI Agent Studio, Freddy AI, support portal |
| Engine | Freshworks FDK 10.1.9, App SDK platform 3.0, Node.js 24, serverless AI actions and ticket events |
| Records | Freshservice tickets, changes, requesters, custom objects, SLA policies, knowledge base |
| Release | FDK CLI, Freshworks Developer Portal, Freshservice app gallery |
| Demo data | Python 3 seeder over the Freshservice REST API v2 |

## Sources

- Share of plant incidents that start at shift change: Yokogawa.
- Cost of unplanned downtime: Siemens, *The True Cost of Downtime 2024*.

---

Jonathan Jerrick B, NIT Trichy · jonathanjerrick1410@gmail.com
