# Claude Code prompt - Kestrel Shift Risk Engine (Freshworks FDK AI Actions app)

Paste everything below the line into Claude Code, started in
`~/Desktop/COWORK HOMEBASE/Projects/Freshworks_Hackathon`.

---

You are building **the Kestrel Shift Risk Engine**, a Freshworks FDK app for Freshservice, from scratch in
`code/shift-risk-engine/`. Ignore the old `code/ai-actions-app/` completely: do not read it, reuse it or
delete it. **Write no unit tests.** We verify the app live in the Freshservice browser UI instead.

Read `code/plant/README.md`, `code/plant/PLANT_CATALOGUE.md` and `code/plant/kestrel/*.py` first. They
describe the synthetic plant that is already loaded into Freshservice. The engine must work on that data
exactly as it is.

## 0. Ground rules

- Freshservice instance: `freshworksservicedesk854.freshservice.com`, workspace 2.
- Before writing code, install the Freshworks agent skills and read them:
  `npx @freshworks/fw-dev-tools install`. Then check every FDK API you use against
  https://developers.freshworks.com/docs/app-sdk/v3.0/ (AI Actions:
  https://developers.freshworks.com/docs/app-sdk/v3.0/common/serverless-apps/ai-actions/). If the docs and
  this prompt disagree, the docs win. Tell me where they disagreed.
- Platform 3.0, Node 24.x, FDK 10.x. Check with `node -v` and `fdk version`. Use a conda env named
  `fdkenv` if one exists.
- AI Actions apps publish **only as Custom apps**. The app must pass `fdk validate` and `fdk pack`. If
  `fdk pack` enforces a coverage gate that needs tests, stop and tell me. Do not write tests to get past it.
- All Freshservice calls go through **request templates** (`config/requests.json`, registered under
  `modules.common.requests` in `manifest.json`). Auth is Basic with the iparam API key, and the key iparam is
  `secure: true`. Never hard-code a key. Never log a key.
- Plain language everywhere a person reads: "safety door sensor", not "interlock". No abbreviations
  like "C1" in any ticket or response. Collision types have full names (section 3).
- Deterministic code decides. No LLM calls inside the app.
- Keep the code small and readable: one file per rule, one file for data loading, one for writing tickets.
  No clever abstractions.

## 1. What already exists in Freshservice (verify with GET before relying on it)

**Ticket custom fields** (API names): `record_id`, `line`, `shift`, `shift_date` (date), `station`,
`machine_id`, `power_circuit_id`, `owner_employee_id`, `reported_by_employee_id`, `minutes_lost` (number),
`parts_batch` (may not exist yet; handle it being absent).
**Ticket categories**: `category` / `sub_category` pairs:
Production › Machine stop | Slow running · Maintenance › Repair job | Monitoring ·
Quality › Quality hold | Defect found · Safety › Near miss | Unsafe condition ·
Workforce › Absence | Leave | Staffing gap · Shift Handover › Handover ·
Housekeeping and Facilities › Housekeeping | Facilities ·
**Shift Risk › Unfinished repair meets planned work | Missing skill for planned work |
Absent owner of unfinished job | Tired worker on risky task | Roster breaks a labour rule |
Quality hold meets production plan**
**Change custom fields**: `record_id`, `line`, `power_circuit_id`, `skill_code_needed`,
`skill_level_needed` (number), `risk_type`, `lead_employee_id`, `task_owner_employee_id`, `parts_batch`.
Planned window = `planned_start_date` / `planned_end_date`.
**Requester custom fields**: `employee_id`, `employer`, `home_line`, `preferred_language`,
`overtime_consent`, `night_shift_consent`, `company_transport_arranged` (checkboxes), and
`night_shift_consent_required` (checkbox; may not exist yet).
**Custom objects** (`GET /api/v2/objects`, records at `/api/v2/objects/{id}/records`). All fields are
TEXT, so parse numbers yourself:

| Object | id | Fields |
| --- | --- | --- |
| Plant Equipment | 30000034013 | equipment_id, machine, line, station, power_circuit_id, power_circuit |
| Shift Calendar | 30000034014 | shift_code, shift_name, starts, ends, maintenance_cover |
| Work Rules | 30000034015 | rule_id, rule, limit, unit, plain_explanation |
| Station Requirements | 30000034016 | requirement_id, line, role, skill_needed, skill_code, minimum_level, people_per_shift, note |
| Worker Skills | 30000034017 | skill_record_id, employee_id, worker, skill_code, skill, line, level, level_meaning, valid_until |
| Shift Roster | 30000034018 | roster_id, date, shift, line, employee_id, worker, role, planned_hours, status (Worked / Planned / Absent / On leave / Backfilled) |

Confirm every field name with `GET /api/v2/objects/{id}` first. They were generated from the labels.

**Conventions.** Every record belongs to its **shift date**: a 02:00 event on Shift C of Fri 25 Sep is dated
Fri 25 Sep. Shifts are A 06:00-14:00, B 14:00-22:00, C 22:00-06:00, in IST. Tickets carry tags such as
`kestrel`, `line-l3`, `shift-b`, `date-2026-09-25`, `kind-repair`, `era-tonight`.
Workers are joined on `employee_id` (EMP-###), never on names.

## 2. The idea you are implementing

A **shift risk** (a "collision") is two facts that are each fine on their own but dangerous together, found at
a shift boundary. The engine reads the plant's facts, finds every shift risk for the next shift of a line,
and raises **each one as its own Freshservice ticket**, explained in full, plain sentences. A named person
must confirm each one.

**Lifecycle, using ticket status.** Open (2) = raised. Pending (3) = confirmed by the incoming supervisor
(they know about it; it is not fixed yet). Resolved (4) = the risk is gone. Confirming is **not** resolving.

**Dedupe.** Each risk has a stable key built from the type and the record IDs involved, e.g.
`RISK-REPAIR-PLAN-REPAIR-L3-0925-2010-CHG-L3-0925-0200-CHANGEOVER`. Keep key → ticket id in the app's data
storage (`$db`). Running the scan again **updates** the existing ticket (adds a note only if a fact changed),
and never creates a duplicate. When a risk's facts disappear (for example the repair is closed), set its
ticket to Resolved with a note that says why.

## 3. The six rules (plain name → exact logic)

"Next shift window" = the shift after the handover boundary being checked, from its start until 24 hours
later. "Open" = ticket status Open or Pending.

1. **Unfinished repair meets planned work.**
   Open ticket, category Maintenance › Repair job, with `power_circuit_id` = X.
   Any change not closed whose `power_circuit_id` = X, with a planned start inside the next shift window.
   Who must act: Maintenance Lead (EMP-007). Priority: Urgent.
   Explain: what the repair has left undone (read the repair's "Current state"), what the planned work does
   to that circuit, and why that is dangerous. For the safety door, the power restart may not bring a
   half-fitted sensor back, and people would work next to a door that no longer protects them.

2. **Missing skill for planned work.**
   A change in the next shift window with `skill_code_needed` S and `skill_level_needed` L.
   People available on that line and shift = Shift Roster rows with that date, shift and line (or line ALL)
   and status Planned or Worked, minus anyone with an open Workforce › Absence ticket for that shift date and
   shift, minus anyone on leave. If none of them holds Worker Skills S at level L or higher, raise the risk.
   List every other certified worker in the plant and why each one cannot cover: on leave, absent, breaks
   the rest rule, breaks the 48-hours-in-7-days rule, or no overtime consent. Use Work Rules.
   Who must act: incoming shift supervisor, with the production planner copied into the description.
   Priority: High.

3. **Absent owner of unfinished job.**
   Open Repair job with `owner_employee_id` E. E has an approved Workforce › Leave ticket, or a Shift Roster row
   with status On leave or Absent, on a date when the repair is due to continue (from its shift date up to
   2 days later). Who must act: Maintenance Lead. Priority: High.

4. **Tired worker on risky task.**
   A change in the next shift window whose `risk_type` contains "Power shutdown" or "lock-out", assigned to
   `task_owner_employee_id` W. Count W's Shift C roster rows on consecutive days ending with that shift.
   If the count is at least 4 (Work Rules RULE-07 limit 3 + 1), raise the risk. Also raise it if W will have
   worked more than 10 hours that day. Who must act: incoming shift supervisor. Priority: High.

5. **Roster breaks a labour rule.**
   For every roster row in the next shift window, check it against Work Rules. Count hours only from rows
   with status Worked, Planned or Backfilled (never On leave or Absent):
   - more than 48 planned hours in any 7 days in a row (RULE-02);
   - less than 12 hours between the end of one rostered shift and the start of the next (RULE-03);
   - planned hours above 8 without `overtime_consent` (RULE-01, RULE-04);
   - Shift C where `night_shift_consent_required` is true and either `night_shift_consent` or
     `company_transport_arranged` is false (RULE-05).

   Raise one ticket per person per rule broken. Who must act: HR and Time Office Manager (EMP-003).
   Priority: High.

6. **Quality hold meets production plan.**
   Open Quality › Quality hold ticket with `parts_batch` B (if the field is missing, read the batch from the
   subject, e.g. "batch MC-17"). Any change not closed with `parts_batch` = B, planned inside the next
   2 days. Who must act: Quality Engineer (EMP-024). Priority: High.

**Expected results on the seeded plant**, checking Line 3 at the Shift B → C boundary of day D.
Verify exactly these:
- Unfinished repair meets planned work: the Station 4 safety door sensor repair against the 02:00 changeover.
- Absent owner of unfinished job: Suresh Babu, with approved leave tomorrow, owns the repair.
- Tired worker on risky task: Manoj Kumar, on his 4th night shift in a row, has the power shutdown.
- Roster breaks a labour rule: Divya Shankar is on nights with no night-shift consent on file.
- Quality hold meets production plan: batch MC-17 against tomorrow's 06:00 production run.
- **Not** raised yet: Missing skill for planned work. Ravi Kumar is still rostered. It must appear the
  moment an Absence ticket for Ravi (EMP-011, Shift C, day D) is created.
- Must **not** fire at all: the Line 3 conveyor knocking noise (monitoring, different circuit), anything on
  Line 1, Line 2 or Pune, the Line 2 grinder check, the Line 1 compressor service.

## 4. What a shift-risk ticket looks like

- Type Incident, `category` Shift Risk, `sub_category` = the full rule name. Requester = the incoming shift
  supervisor's email.
- Subject: `[L3 | Fri 25 Sep | Shift C] Shift risk - Unfinished repair meets planned work - Station 4 safety door sensor repair still open when the 02:00 product changeover restarts the same safety circuit`
- Custom fields: `record_id` = the dedupe key, `line`, `shift` (the shift at risk), `shift_date`,
  `owner_employee_id` = who must act, `machine_id` / `power_circuit_id` when relevant.
- Tags: `kestrel`, `kind-shift-risk`, `risk-unfinished-repair-meets-planned-work` (slug of the rule name),
  `line-l3`, `shift-c`, `date-YYYY-MM-DD`.
- Description, in HTML, in this order, each section in plain sentences:
  1. **The risk in one sentence.**
  2. **Fact 1** - what, which record (its Record ID plus a link to `/a/tickets/{id}` or `/a/changes/{id}`), who, when.
  3. **Fact 2** - the same.
  4. **Why these two together are dangerous** - the mechanism, not a score.
  5. **Who must act and by when** - a name, Employee ID and role, with a deadline (the start of the planned
     work, or the start of the shift).
  6. **What would remove this risk** - 2 or 3 concrete options, e.g. "finish and test the sensor before
     02:00", "move the changeover to after the repair is signed off", "ask Karthik Selvam - but he breaks
     the rest rule, so this needs HR approval".
  7. Footer: "Raised by the Kestrel Shift Risk Engine. Confirming this risk means you know about it - it
     stays open until the facts change."
- Priority as each rule says. Never state a ticket number the API did not return.

## 5. AI Actions (for the Freddy agents in AI Agent Studio)

Each action gets an `actions.json` entry whose **description is written as an instruction to the LLM**
(when to call it, what it returns), plus a matching callback. Keep responses compact, plain and structured.
Include `human_summary` strings the agent can read out loud.

1. `scan_shift_risks(line, shift_date, from_shift)` - runs all six rules for the boundary after
   `from_shift`, creates, updates or resolves tickets, and returns them (title, type, who must act, ticket id,
   status, created or updated).
2. `get_shift_picture(line, shift_date, shift)` - everything the Handover Agent needs in one call: stops this
   shift (grouped by machine, with minutes lost and a repeat count across 14 days), open repairs, monitoring
   items, quality holds, absences and leave, planned work in the next shift, the next shift's roster, open
   shift risks, and `quiet_shift_claim_valid` (true only if there were no stops, open repairs, planned work or
   open risks).
3. `check_shift_readiness(line, shift_date, shift)` - roster against absences against Station Requirements.
   Returns filled and unfilled roles plus the open shift risks for that shift.
4. `find_backfill(line, shift_date, shift, skill_code, minimum_level)` - ranks every worker in the plant.
   Excluded: absent or on leave, below the level, breaks rest or 48-hour rules, overtime needed without
   consent, night-shift consent rules. Ranked by: already on shift on another line whose own line stays
   covered (no overtime needed) → rested → fewest hours in 7 days. Returns the reason for each person, in
   plain words.
5. `record_absence(employee_id, shift_date, shift, reason, reported_via, language, original_words)` - creates
   the Workforce › Absence ticket (Record ID `ABS-EMP-###-MMDD-S`, same description style as the seeded
   ones, original words kept as a private note), sets the roster row to Absent (update the custom object
   record), then calls `scan_shift_risks` for that line and returns the new risks.
6. `confirm_shift_risks(line, shift_date, shift, confirmed_by_employee_id)` - moves every open risk for that
   shift to Pending, with a note: "Confirmed by <name> (<EMP>) at <time IST>". Returns what was confirmed.
7. `assign_backfill(roster_date, shift, line, role, employee_id, replaces_employee_id)` - marks the replaced
   row Backfilled, adds a roster row for the new person, re-scans, and returns the result.
8. `plant_brief(hours)` - for the Insights Agent: the last N hours across all lines. Counts and plain lines
   covering stops and minutes lost, repairs opened and closed, shift risks raised, confirmed and resolved (with
   minutes from raised to confirmed), absences and how fast each was covered, labour-rule breaks, and the top
   3 things to act on today.

## 6. Automatic triggers (serverless events)

Use the FDK product events available for Freshservice in platform 3.0 (check the docs; `onTicketCreate` and
`onTicketUpdate` exist). When a ticket is created or updated with category Workforce (Absence or Leave),
Maintenance › Repair job or Quality › Quality hold, run `scan_shift_risks` for that ticket's `line` and the
current or next boundary. **Ignore tickets whose category is Shift Risk**, so the engine never triggers
itself in a loop. If a change event exists in the docs, use it for changes too. If not, say so. Scanning also
happens whenever an agent calls an action.

## 7. Build, install, verify (no unit tests)

1. Build the app, then run `fdk validate` and fix everything it reports.
2. `fdk run`. Use the local test page (`http://localhost:10001/web/test` or whatever the docs say) to
   simulate each action against the live instance, with the iparams filled in locally. I will paste the API
   key into the iparams form myself.
3. `fdk pack`, then tell me the exact steps to upload it as a **Custom app** in the Developer Portal. It must
   be available to AI Agent Studio, installed on freshworksservicedesk854 with the domain and API key iparams.
4. Verify **in the browser**, on the real instance. Give me a checklist of what to click and what I should
   see:
   - calling `scan_shift_risks(CBE-L3, <day D>, B)` from the local test page creates exactly the 5 tickets in
     section 3 and nothing else;
   - running it again creates nothing new;
   - `record_absence(EMP-011, <day D>, C, "Fever", "Phone call in Tamil", "Tamil", "...")` creates the
     absence and the Missing skill for planned work ticket;
   - `find_backfill` ranks Kavitha Murugan first for Station 4 and explains why Karthik Selvam cannot lead
     the changeover tonight;
   - `confirm_shift_risks` moves them to Pending with the note.
5. Write `code/shift-risk-engine/README.md`: what each action does, the six rules in plain words, how to
   install, and the browser verification checklist. No tutorial prose. Keep it short and exact.

## 8. How to work with me

- Before building, show me the file list and the `actions.json` action names, inputs and outputs. Wait for
  my OK.
- Explain decisions to me in chat as you go. I want to learn FDK. Keep explanations out of the code comments.
- At the end, give me a short risk report in chat: what is untested, what is fragile, and what the rate-limit
  cost of one full scan is (count the API calls).
- Commit at each milestone. Commit messages end with a `Co-Authored-By` line for Claude. Do not push.
