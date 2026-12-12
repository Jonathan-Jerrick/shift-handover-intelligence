# Kestrel Shift Risk Engine

A Freshservice AI Actions app that finds **shift risks** at a shift boundary and raises each one as
its own Freshservice ticket.

A shift risk is two facts that are each fine on their own and dangerous together: an unfinished
repair on a power circuit, and planned work that switches that same circuit off and on. The engine
reads the plant's facts, finds every collision waiting for the next shift, and writes it up in plain
sentences with a named person who must act.

Deterministic. No LLM calls inside the app.

## The six rules

| Rule | Fires when | Who must act | Priority |
| --- | --- | --- | --- |
| Unfinished repair meets planned work | An open Repair job on power circuit X, and a change not closed on circuit X starting inside the next shift window | Maintenance Lead (EMP-007) | Urgent |
| Missing skill for planned work | A change needs skill S at level L, and nobody available on the shift that actually works it holds S at L or above | Incoming shift supervisor | High |
| Absent owner of unfinished job | An open Repair job whose owner has approved leave, or a roster row marked On leave or Absent, on a day the repair is due to continue | Maintenance Lead (EMP-007) | High |
| Tired worker on risky task | A power shutdown or lock-out task assigned to someone on their 4th consecutive night, or rostered over 10 hours that day | Incoming shift supervisor | High |
| Roster breaks a labour rule | A roster row breaching RULE-02 (48h/7 days), RULE-03 (12h rest), RULE-01/04 (overtime without consent) or RULE-05 (night shift without consent or transport) | HR and Time Office Manager (EMP-003) | High |
| Quality hold meets production plan | An open Quality hold on batch B, and a change not closed using batch B planned within 2 days | Quality Engineer (EMP-024) | High |

One ticket per risk. `sub_category` is the full rule name.

## Lifecycle

`Open` raised · `Pending` confirmed by the incoming supervisor · `Resolved` the facts no longer hold.

Confirming is not resolving. A confirmed risk stays open until something actually changes.

Each risk has a stable key built from its type and the record ids behind it. The key is written to
the ticket's Record ID and cached in the app's data storage; the tickets are the source of truth, so
a reinstall or an empty cache still finds them. Re-running a scan updates the existing ticket and
never creates a duplicate. When a risk's facts disappear, its ticket is resolved with a note saying why.

The instance runs a priority matrix, so every ticket the engine creates also sets urgency and impact;
without them Freshservice recomputes priority as Low.

## Actions

| Action | Arguments | Does |
| --- | --- | --- |
| `scan_shift_risks` | `line`, `shift_date`, `from_shift` | Runs all six rules for the boundary after `from_shift`; creates, updates and resolves tickets |
| `get_shift_picture` | `line`, `shift_date`, `shift` | Stops grouped by machine with a 14-day repeat count, open repairs, monitoring, quality holds, absences, leave, planned work, next roster, open risks, and `quiet_shift_claim_valid` |
| `check_shift_readiness` | `line`, `shift_date`, `shift` | Roster against absences against station requirements; filled and unfilled roles |
| `find_backfill` | `line`, `shift_date`, `shift`, `skill_code`, `minimum_level` | Ranks every certified worker and gives a plain reason for each |
| `record_absence` | `employee_id`, `shift_date`, `shift`, `reason`, `reported_via`, `language`, `original_words` | Creates the absence ticket, keeps the original words as a private note, sets the roster row to Absent, re-scans |
| `confirm_shift_risks` | `line`, `shift_date`, `shift`, `confirmed_by_employee_id` | Moves every open risk for that shift to Pending with a note naming who confirmed it |
| `assign_backfill` | `roster_date`, `shift`, `line`, `role`, `employee_id`, `replaces_employee_id` | Marks the replaced worker's row Replaced, marks the cover's row on any other line for that shift Reassigned (so nobody is booked twice), adds the new row, re-scans |
| `plant_brief` | `hours` | Whole-plant counts for the last N hours plus the top 3 things to act on |
| `commit_handover` | `line`, `shift_date`, `outgoing_shift`, `carryover_summary` | Writes the handover record as a Shift Handover ticket, listing every open shift risk it carries over |

Every action returns a `human_summary` the agent can read out loud.

## Automatic triggers

`onTicketCreate` and `onTicketUpdate` re-scan the ticket's line when the ticket is
Workforce (Absence or Leave), Maintenance › Repair job, or Quality › Quality hold.
Tickets in the Shift Risk category are ignored, so the engine never triggers itself.

Freshservice exposes no serverless product event for changes on Platform 3.0, so a change edited in
the UI is picked up on the next scan rather than immediately.

## Install

Requires Node 24.x and FDK 10.x.

```bash
conda activate fdkenv          # Node 24.11.1, FDK 10.1.9
cd code/shift-risk-engine
fdk validate
fdk run                        # local test page at http://localhost:10001/web/test
                               # iparams form at  http://localhost:10001/custom_configs
fdk pack --skip-coverage
```

Three installation parameters: `freshservice_domain` (for example
`acme.freshservice.com`), `api_key` (secure, an agent API key), and `workspace_id`.

`fdk pack` enforces 80% unit-test coverage across `server/`. The tests in `tests/` cover the six
rules (about 99% of their statements), the shift clock, and that every action and event in the
manifest has a handler. The actions that call Freshservice are not unit-tested, so overall coverage
is about 53%. The app is published as a Custom app, which does not go through Marketplace review, so
`--skip-coverage` is the intended path. Run the tests with `npm ci && npx vitest run --coverage`;
GitHub Actions runs them on pushes to `main` and on pull requests.

Publish as a **Custom app** in the Developer Portal, make it available to AI Agent Studio, and
install it on the target account with the three iparams filled in.

## Browser verification

On a seeded plant anchored to day D, checking `CBE-L3` at the Shift B to C boundary:

1. `scan_shift_risks(CBE-L3, D, B)` creates exactly five tickets: unfinished repair meets planned
   work, absent owner of unfinished job, tired worker on risky task, roster breaks a labour rule,
   and quality hold meets production plan.
2. Run it again. Nothing new is created and every ticket reports `unchanged`.
3. `record_absence(EMP-011, D, C, ...)` creates the absence ticket and a sixth risk appears:
   missing skill for planned work.
4. `find_backfill(CBE-L3, D, C, L3-CHANGEOVER, 4)` explains that Karthik Selvam cannot lead the
   changeover because of the rest rule and the 48-hour rule.
5. `confirm_shift_risks(CBE-L3, D, C, EMP-006)` moves the open risks to Pending, each with a note
   naming who confirmed it and when.
6. Check a risk ticket in the browser: the description carries the risk in one sentence, both facts
   with links to their records, why the two together are dangerous, who must act and by when, and
   two or three concrete options.

Nothing fires on Line 1, Line 2 or Pune.

## API cost

One full scan is **11 read calls** plus one write per risk created or updated. Freshservice allows
140 requests a minute on this plan. The five static custom objects are cached in the app's data
storage for an hour; the roster is always read live because absences and backfills change it.
