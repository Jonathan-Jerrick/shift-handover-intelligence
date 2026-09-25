# Kestrel demo plant

One synthetic, internally consistent manufacturing plant, loaded into Freshservice as the shared
state for the Shift Handover Intelligence agents.

**Rule: seed the facts, never the consequences.** Nothing here creates a shift risk (collision).
The collision engine derives every shift risk from these facts and raises it as its own ticket.

## Run it

```bash
cd code/plant
export FRESHSERVICE_DOMAIN=freshworksservicedesk854.freshservice.com
export FRESHSERVICE_API_KEY=...          # Freshservice > Profile settings > View API key
python3 catalogue.py --out PLANT_CATALOGUE.md   # read-only: every record, as a table
python3 seed_plant.py --dry-run
python3 seed_plant.py                           # safe to re-run; skips what exists
```

`--anchor YYYY-MM-DD` moves "tonight" to another day, so the demo always happens tonight.

## The plant

| Level | What | IDs |
| --- | --- | --- |
| Sites | Coimbatore (main), Pune (unrelated control) | `SITE-CBE`, `SITE-PUN` |
| Lines | Line 1 Cutting, Line 2 Welding, Line 3 Assembly (the story), Pune Line P1 Painting | `CBE-L1..L3`, `PUN-P1` |
| Machines | 18 machines, each on one power circuit | `EQ-L3-S4-DOOR` etc. |
| Power circuits | The join key for "does this repair touch that planned work" | `CIR-L3-SAFETY` etc. |
| People | 28 workers with Employee IDs, languages, consents | `EMP-001..028` |
| Skills | 23 skill records, levels 1-4 | `SKL-EMP-011-L3-CHANGEOVER` |
| Roster | 101 shift assignments, D-4 to D+1 | `RST-0925-C-EMP-011` |
| Rules | 7 plant labour and safety rules | `RULE-01..07` |

## Naming conventions

- **Shift date**: every record belongs to the shift it happened in. A 02:00 event on Shift C of
  Fri 25 Sep is dated Fri 25 Sep.
- **Ticket subject**: `[L3 | Fri 25 Sep | Shift B | 16:20] Machine stop - safety door sensor tripped at Station 4`
- **Record ID** (custom field, also on the ticket card): `KIND-LINE-MMDD-HHMM`
  - `STOP` machine stop, `REPAIR` repair job, `WATCH` monitoring, `QUAL` quality hold,
    `SAFE` near miss, `HOUSE` housekeeping, `FAC` facilities, `ABS` absence, `LEAVE` leave,
    `HND` handover, `CHG` planned change, `PRB` problem, `RISK` shift risk (engine only)
- **Tags**: `kestrel`, `line-l3`, `shift-b`, `date-2026-09-25`, `kind-stop`,
  `era-history|tonight|planned`, `story-main|background`

## Tonight's story (all facts, no conclusions)

1. The Station 4 safety door sensor on Line 3 has tripped 4 times in 2 weeks, then twice tonight.
2. At 20:10 Suresh Babu opened the door panel to replace it. Shift ended with the panel open, old sensor half out.
   He is due to finish it tomorrow afternoon - but has approved leave tomorrow.
3. At 02:00 tonight the planner has a Line 3 product changeover that switches the same safety circuit off and on,
   led by Ravi Kumar (the only certified setter on nights), with the power shutdown given to Manoj Kumar -
   who is on his 4th night shift in a row.
4. Divya Shankar is rostered on the night shift with no night-shift consent on file.
5. Farhan Sheikh (Station 4) called in sick in Hindi. Kavitha Murugan on Line 2 is certified for Station 4.
6. Quality put parts batch MC-17 on hold yesterday; tomorrow morning's production run uses batch MC-17.
7. Live in the demo: Ravi calls in sick in Tamil. Karthik is the only other certified setter - and is
   at 44 hours in 7 days and finished a shift at 14:00.

Plus 13 days of history, background noise on every line, and a Pune plant with nothing to do with any of it -
so the engine proves it finds relationships, not keywords.

## Freshservice setup this seeder expects (done on freshworksservicedesk854, 25 Sep)

| Where | What |
| --- | --- |
| Ticket fields | Record ID, Line, Shift, Shift date, Station, Machine ID, Power circuit ID, Owner employee ID, Reported by employee ID, Minutes lost, Parts batch (to add) |
| Ticket categories | Production, Maintenance, Quality, Safety, Workforce, Shift Handover, Housekeeping and Facilities, Shift Risk (each with plain sub-categories) |
| Change fields | Record ID, Line, Power circuit ID, Skill code needed, Skill level needed, Risk type, Lead employee ID, Task owner employee ID, Parts batch |
| Problem fields | Record ID, Line, Machine ID |
| Requester fields | Employee ID, Employer, Home line, Preferred language, Overtime consent, Night shift consent, Company transport arranged |
| Custom objects | Plant Equipment, Shift Calendar, Work Rules, Station Requirements, Worker Skills, Shift Roster |

The seeder maps onto these by label, so a missing field is skipped with a note rather than failing.
