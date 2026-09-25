# Kestrel demo plant - record catalogue

Anchor day D = 2026-09-25. 'Tonight' = Shift B of D handing over to Shift C at 22:00.

## Totals

| Section | Records |
| --- | ---: |
| departments | 7 |
| locations | 6 |
| requesters | 28 |
| obj:Plant Equipment | 18 |
| obj:Shift Calendar | 3 |
| obj:Work Rules | 7 |
| obj:Station Requirements | 8 |
| obj:Worker Skills | 23 |
| obj:Shift Roster | 101 |
| kb | 12 |
| problems | 3 |
| tickets | 65 |
| changes | 7 |
| **All** | **288** |

## departments

| ID | Name |
| --- | --- |
| DEPT-PRODUCTION | Production |
| DEPT-MAINTENANCE | Maintenance |
| DEPT-QUALITY | Quality |
| DEPT-SAFETY | Safety |
| DEPT-HR-AND-TIME-OFFICE | HR and Time Office |
| DEPT-PRODUCTION-PLANNING | Production Planning |
| DEPT-PLANT-MANAGEMENT | Plant Management |

## locations

| ID | Name |
| --- | --- |
| SITE-CBE | Kestrel Coimbatore Plant |
| SITE-PUN | Kestrel Pune Plant |
| CBE-L1 | CBE-L1 Line 1 - Cutting and Machining |
| CBE-L2 | CBE-L2 Line 2 - Welding |
| CBE-L3 | CBE-L3 Line 3 - Assembly and Packing |
| PUN-P1 | PUN-P1 Line P1 - Painting |

## requesters

| Employee ID | Name | Job | Line | Employer | Language | Role in the demo |
| --- | --- | --- | --- | --- | --- | --- |
| EMP-001 | Rajesh Menon | Plant Head | ALL | Kestrel Components (permanent) | English | Reads the morning brief |
| EMP-002 | Harish Rao | Production Planner | ALL | Kestrel Components (permanent) | English | Schedules tonight's Line 3 changeover and builds the roster |
| EMP-003 | Sangeetha Mohan | HR and Time Office Manager | ALL | Kestrel Components (permanent) | Tamil | Owns leave approvals and the labour-rule register |
| EMP-004 | Ramesh Subramanian | Shift Supervisor - Shift A | ALL | Kestrel Components (permanent) | Tamil | Takes over from the night shift at 06:00 |
| EMP-005 | Anitha Krishnan | Shift Supervisor - Shift B | ALL | Kestrel Components (permanent) | Tamil | Outgoing supervisor tonight - hands over at 22:00 |
| EMP-006 | Vikram Pillai | Shift Supervisor - Shift C | ALL | Kestrel Components (permanent) | Tamil | Incoming supervisor tonight - takes over at 22:00 |
| EMP-007 | Deepak Nair | Maintenance Lead | ALL | Kestrel Components (permanent) | Malayalam | Approves or blocks the 02:00 changeover. On call from home at night. |
| EMP-008 | Suresh Babu | Maintenance Technician - Mechanical | CBE-L3 | Kestrel Components (permanent) | Tamil | Owns the unfinished safety door sensor repair, due to finish it tomorrow afternoon - but is on approved leave tomorrow |
| EMP-009 | Manoj Kumar | Electrician | CBE-L3 | Kestrel Components (permanent) | Tamil | Assigned the power shutdown for tonight's changeover - on his 4th night shift in a row |
| EMP-010 | Arun Prasad | Electrician | CBE-L2 | Kestrel Components (permanent) | Tamil | Day-shift electrician |
| EMP-011 | Ravi Kumar | Changeover Setter | CBE-L3 | Kestrel Components (permanent) | Tamil | The only certified setter rostered tonight - calls in sick live in the demo |
| EMP-012 | Karthik Selvam | Changeover Setter | CBE-L3 | Kestrel Components (permanent) | Tamil | The other certified setter - worked 06:00-14:00 today and is at 44 hours in the last 7 days |
| EMP-013 | Prakash Iyer | Machine Operator | CBE-L3 | Kestrel Components (permanent) | Tamil | Reported the first door-sensor stop at 16:20 |
| EMP-014 | Meena Raghunathan | Machine Operator | CBE-L3 | Kestrel Components (permanent) | Tamil | Reported the second door-sensor stop at 19:45 |
| EMP-015 | Farhan Sheikh | Machine Operator | CBE-L3 | SriVel Manpower Services (contractor) | Hindi | Station 4 operator tonight - called in sick in Hindi |
| EMP-016 | Divya Shankar | Machine Operator | CBE-L3 | Kestrel Components (permanent) | Tamil | Rostered on the night shift without night-shift consent on file |
| EMP-017 | Gopal Nadar | Machine Operator | CBE-L3 | Kestrel Components (permanent) | Tamil | Night-shift operator, Stations 1-3 |
| EMP-018 | Priya Sundaram | Machine Operator | CBE-L3 | Kestrel Components (permanent) | Tamil | Morning-shift operator |
| EMP-019 | Mohan Das | Machine Operator | CBE-L3 | Kestrel Components (permanent) | Tamil | Morning-shift operator |
| EMP-020 | Kavitha Murugan | Welding Operator | CBE-L2 | Kestrel Components (permanent) | Tamil | Line 2 night operator, also certified for Line 3 Station 4 - the right backfill |
| EMP-021 | Bala Murugan | Welding Operator | CBE-L2 | Kestrel Components (permanent) | Tamil | Line 2 operator |
| EMP-022 | Rahul Verma | Welding Operator | CBE-L2 | SriVel Manpower Services (contractor) | Hindi | Line 2 night operator |
| EMP-023 | Senthil Kumar | Machine Operator | CBE-L1 | Kestrel Components (permanent) | Tamil | Line 1 operator |
| EMP-024 | Lakshmi Venkatesan | Quality Engineer | ALL | Kestrel Components (permanent) | Tamil | Placed a quality hold on a batch of Model C brackets |
| EMP-025 | Nirmala Joseph | Safety Officer | ALL | Kestrel Components (permanent) | Tamil | Audits handovers and near misses |
| EMP-026 | Arjun Menon | Shift Supervisor - Pune | PUN-P1 | Kestrel Components (permanent) | Marathi | Pune plant - unrelated to tonight's story |
| EMP-027 | Sanjay Deshpande | Maintenance Lead - Pune | PUN-P1 | Kestrel Components (permanent) | Marathi | Pune plant - unrelated to tonight's story |
| EMP-028 | Pooja Kulkarni | Paint Operator | PUN-P1 | Kestrel Components (permanent) | Marathi | Pune plant - unrelated to tonight's story |

## obj:Plant Equipment

| Equipment ID | Machine | Line | Station | Power circuit ID | Power circuit |
| --- | --- | --- | --- | --- | --- |
| EQ-L1-S1-CUTTER | Metal cutting machine | CBE-L1 | Station 1 | CIR-L1-MAIN | Line 1 main power |
| EQ-L1-S2-DRILL | Drilling machine | CBE-L1 | Station 2 | CIR-L1-MAIN | Line 1 main power |
| EQ-L1-S3-WASHER | Parts washing machine | CBE-L1 | Station 3 | CIR-L1-MAIN | Line 1 main power |
| EQ-L1-COMPRESSOR | Air compressor | CBE-L1 | Utility room | CIR-L1-AIR | Line 1 compressed air supply |
| EQ-L1-UPS | Control panel backup battery (UPS) | CBE-L1 | Control panel | CIR-L1-MAIN | Line 1 main power |
| EQ-L2-S1-WELDER-A | Welding robot A | CBE-L2 | Station 1 | CIR-L2-MAIN | Line 2 main power |
| EQ-L2-S2-WELDER-B | Welding robot B | CBE-L2 | Station 2 | CIR-L2-MAIN | Line 2 main power |
| EQ-L2-S3-GRINDER | Grinding machine | CBE-L2 | Station 3 | CIR-L2-MAIN | Line 2 main power |
| EQ-L2-CONVEYOR | Line 2 conveyor | CBE-L2 | Line | CIR-L2-MAIN | Line 2 main power |
| EQ-L3-S1-ROBOT | Parts loading robot | CBE-L3 | Station 1 | CIR-L3-MAIN | Line 3 main power |
| EQ-L3-S2-PRESS | Pressing machine | CBE-L3 | Station 2 | CIR-L3-MAIN | Line 3 main power |
| EQ-L3-S3-SCREW | Screw fitting station | CBE-L3 | Station 3 | CIR-L3-MAIN | Line 3 main power |
| EQ-L3-S4-DOOR | Safety door sensor | CBE-L3 | Station 4 | CIR-L3-SAFETY | Line 3 safety door and emergency stop circuit |
| EQ-L3-ESTOP | Emergency stop buttons | CBE-L3 | Line | CIR-L3-SAFETY | Line 3 safety door and emergency stop circuit |
| EQ-L3-CONVEYOR | Line 3 conveyor belt motor | CBE-L3 | Line | CIR-L3-MAIN | Line 3 main power |
| EQ-P1-BOOTH | Paint booth | PUN-P1 | Station 1 | CIR-P1-MAIN | Line P1 main power |
| EQ-P1-OVEN | Drying oven | PUN-P1 | Station 2 | CIR-P1-MAIN | Line P1 main power |
| EQ-FORKLIFT-02 | Forklift 2 | CBE-L2 | Stores | CIR-L2-MAIN | Line 2 main power |

## obj:Shift Calendar

| Shift code | Shift name | Starts | Ends | Maintenance cover |
| --- | --- | --- | --- | --- |
| SHIFT-A | Shift A (morning) | 06:00 | 14:00 | Maintenance Lead on site |
| SHIFT-B | Shift B (afternoon) | 14:00 | 22:00 | Maintenance Lead on site |
| SHIFT-C | Shift C (night) | 22:00 | 06:00 | Maintenance Lead on call from home, 45 minutes to reach the plant |

## obj:Work Rules

| Rule ID | Rule | Limit | Unit | Plain explanation |
| --- | --- | --- | --- | --- |
| RULE-01 | Maximum working hours in one day | 8 | hours | A normal shift is 8 hours. Anything more is overtime. |
| RULE-02 | Maximum working hours in any 7 days in a row | 48 | hours | No one may be rostered past 48 hours in any 7 days in a row. |
| RULE-03 | Minimum rest between two shifts | 12 | hours | A worker needs at least 12 hours off between the end of one shift and the start of the next. |
| RULE-04 | Overtime needs the worker's recorded consent | 1 | yes/no | Overtime can only be offered to workers whose overtime consent is on file. |
| RULE-05 | Night shift for women needs recorded consent and company transport | 1 | yes/no | A woman may work Shift C only if her night-shift consent is on file and company transport is arranged. |
| RULE-06 | One weekly day off | 1 | days | Every worker gets at least one full day off in the week. |
| RULE-07 | No risky task after too many night shifts in a row | 3 | nights | Power shutdown, power restart and lock-out tasks may not be given to someone on their 4th or later night shift in a row. |

## obj:Station Requirements

| Requirement ID | Line | Role | Skill needed | Skill code | Minimum level | People per shift | Note |
| --- | --- | --- | --- | --- | --- | --- | --- |
| REQ-L3-SETTER | CBE-L3 | Changeover setter | Line 3 product changeover | L3-CHANGEOVER | 4 | 1 | Needed on any shift that has a product changeover |
| REQ-L3-S4 | CBE-L3 | Station 4 operator | Line 3 Station 4 packing and safety door | L3-S4-PACKING | 3 | 1 | Every shift |
| REQ-L3-S1S3 | CBE-L3 | Station 1-3 operator | Line 3 machine operator | L3-OPERATOR | 2 | 2 | Every shift |
| REQ-L3-ELEC | CBE-L3 | Electrician | Electrical power shutdown and lock-out | POWER-ISOLATION | 3 | 1 | Needed on any shift with a power shutdown or restart |
| REQ-L2-WELD | CBE-L2 | Welding operator | Line 2 welding | L2-WELDING | 3 | 2 | Every shift |
| REQ-L1-MACH | CBE-L1 | Machine operator | Line 1 cutting and machining | L1-MACHINING | 2 | 2 | Every shift |
| REQ-P1-PAINT | PUN-P1 | Paint operator | Line P1 painting | P1-PAINTING | 2 | 1 | Every shift |
| REQ-SUPERVISOR | ALL | Shift supervisor | Supervisor |  | 0 | 1 | One per shift, covers all Coimbatore lines |

## obj:Worker Skills

| Skill record ID | Employee ID | Worker | Skill code | Skill | Line | Level | Level meaning | Valid until |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SKL-EMP-011-L3-CHANGEOVER | EMP-011 | Ravi Kumar | L3-CHANGEOVER | Line 3 product changeover | CBE-L3 | 4 | Certified - can lead changeovers and train others | 2027-04 |
| SKL-EMP-012-L3-CHANGEOVER | EMP-012 | Karthik Selvam | L3-CHANGEOVER | Line 3 product changeover | CBE-L3 | 4 | Certified - can lead changeovers and train others | 2027-01 |
| SKL-EMP-020-L3-CHANGEOVER | EMP-020 | Kavitha Murugan | L3-CHANGEOVER | Line 3 product changeover | CBE-L3 | 3 | Can work alone | 2027-06 |
| SKL-EMP-011-L3-OPERATOR | EMP-011 | Ravi Kumar | L3-OPERATOR | Line 3 machine operator | CBE-L3 | 4 | Certified - can lead changeovers and train others | 2027-04 |
| SKL-EMP-012-L3-OPERATOR | EMP-012 | Karthik Selvam | L3-OPERATOR | Line 3 machine operator | CBE-L3 | 4 | Certified - can lead changeovers and train others | 2027-01 |
| SKL-EMP-013-L3-OPERATOR | EMP-013 | Prakash Iyer | L3-OPERATOR | Line 3 machine operator | CBE-L3 | 3 | Can work alone | 2027-03 |
| SKL-EMP-014-L3-OPERATOR | EMP-014 | Meena Raghunathan | L3-OPERATOR | Line 3 machine operator | CBE-L3 | 3 | Can work alone | 2027-02 |
| SKL-EMP-016-L3-OPERATOR | EMP-016 | Divya Shankar | L3-OPERATOR | Line 3 machine operator | CBE-L3 | 2 | Can work with help | 2027-05 |
| SKL-EMP-017-L3-OPERATOR | EMP-017 | Gopal Nadar | L3-OPERATOR | Line 3 machine operator | CBE-L3 | 3 | Can work alone | 2027-03 |
| SKL-EMP-018-L3-OPERATOR | EMP-018 | Priya Sundaram | L3-OPERATOR | Line 3 machine operator | CBE-L3 | 3 | Can work alone | 2027-02 |
| SKL-EMP-019-L3-OPERATOR | EMP-019 | Mohan Das | L3-OPERATOR | Line 3 machine operator | CBE-L3 | 2 | Can work with help | 2026-12 |
| SKL-EMP-015-L3-S4-PACKING | EMP-015 | Farhan Sheikh | L3-S4-PACKING | Line 3 Station 4 packing and safety door | CBE-L3 | 3 | Can work alone | 2027-01 |
| SKL-EMP-013-L3-S4-PACKING | EMP-013 | Prakash Iyer | L3-S4-PACKING | Line 3 Station 4 packing and safety door | CBE-L3 | 3 | Can work alone | 2027-03 |
| SKL-EMP-020-L3-S4-PACKING | EMP-020 | Kavitha Murugan | L3-S4-PACKING | Line 3 Station 4 packing and safety door | CBE-L3 | 3 | Can work alone | 2027-06 |
| SKL-EMP-016-L3-S4-PACKING | EMP-016 | Divya Shankar | L3-S4-PACKING | Line 3 Station 4 packing and safety door | CBE-L3 | 1 | Learning | 2027-05 |
| SKL-EMP-009-POWER-ISOLATION | EMP-009 | Manoj Kumar | POWER-ISOLATION | Electrical power shutdown and lock-out | ALL | 3 | Can work alone | 2027-02 |
| SKL-EMP-010-POWER-ISOLATION | EMP-010 | Arun Prasad | POWER-ISOLATION | Electrical power shutdown and lock-out | ALL | 4 | Certified - can lead changeovers and train others | 2027-08 |
| SKL-EMP-008-MECH-REPAIR | EMP-008 | Suresh Babu | MECH-REPAIR | Mechanical repair | ALL | 4 | Certified - can lead changeovers and train others | 2027-07 |
| SKL-EMP-020-L2-WELDING | EMP-020 | Kavitha Murugan | L2-WELDING | Line 2 welding | CBE-L2 | 4 | Certified - can lead changeovers and train others | 2027-06 |
| SKL-EMP-021-L2-WELDING | EMP-021 | Bala Murugan | L2-WELDING | Line 2 welding | CBE-L2 | 3 | Can work alone | 2027-01 |
| SKL-EMP-022-L2-WELDING | EMP-022 | Rahul Verma | L2-WELDING | Line 2 welding | CBE-L2 | 3 | Can work alone | 2026-11 |
| SKL-EMP-023-L1-MACHINING | EMP-023 | Senthil Kumar | L1-MACHINING | Line 1 cutting and machining | CBE-L1 | 3 | Can work alone | 2027-02 |
| SKL-EMP-028-P1-PAINTING | EMP-028 | Pooja Kulkarni | P1-PAINTING | Line P1 painting | PUN-P1 | 3 | Can work alone | 2027-03 |

## obj:Shift Roster

| Roster ID | Date | Shift | Line | Employee ID | Worker | Role | Planned hours | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| RST-0921-A-EMP-004 | 2026-09-21 | A | ALL | EMP-004 | Ramesh Subramanian | Shift supervisor | 8 | Worked |
| RST-0921-A-EMP-007 | 2026-09-21 | A | ALL | EMP-007 | Deepak Nair | Maintenance lead (on call at night) | 8 | Worked |
| RST-0921-A-EMP-010 | 2026-09-21 | A | ALL | EMP-010 | Arun Prasad | Electrician | 8 | Worked |
| RST-0921-A-EMP-012 | 2026-09-21 | A | CBE-L3 | EMP-012 | Karthik Selvam | Changeover setter | 8 | Worked |
| RST-0921-A-EMP-018 | 2026-09-21 | A | CBE-L3 | EMP-018 | Priya Sundaram | Station 4 operator | 8 | Worked |
| RST-0921-A-EMP-019 | 2026-09-21 | A | CBE-L3 | EMP-019 | Mohan Das | Station 1-3 operator | 8 | Worked |
| RST-0921-A-EMP-028 | 2026-09-21 | A | PUN-P1 | EMP-028 | Pooja Kulkarni | Paint operator | 8 | Worked |
| RST-0921-B-EMP-005 | 2026-09-21 | B | ALL | EMP-005 | Anitha Krishnan | Shift supervisor | 8 | Worked |
| RST-0921-B-EMP-008 | 2026-09-21 | B | CBE-L3 | EMP-008 | Suresh Babu | Mechanical technician | 8 | Worked |
| RST-0921-B-EMP-011 | 2026-09-21 | B | CBE-L3 | EMP-011 | Ravi Kumar | Changeover setter | 8 | Worked |
| RST-0921-B-EMP-013 | 2026-09-21 | B | CBE-L3 | EMP-013 | Prakash Iyer | Station 1-3 operator | 8 | Worked |
| RST-0921-B-EMP-014 | 2026-09-21 | B | CBE-L3 | EMP-014 | Meena Raghunathan | Station 4 operator | 8 | Worked |
| RST-0921-B-EMP-016 | 2026-09-21 | B | CBE-L3 | EMP-016 | Divya Shankar | Station 1-3 operator | 8 | Worked |
| RST-0921-B-EMP-023 | 2026-09-21 | B | CBE-L1 | EMP-023 | Senthil Kumar | Machine operator | 8 | Worked |
| RST-0921-C-EMP-006 | 2026-09-21 | C | ALL | EMP-006 | Vikram Pillai | Shift supervisor | 8 | Worked |
| RST-0922-A-EMP-004 | 2026-09-22 | A | ALL | EMP-004 | Ramesh Subramanian | Shift supervisor | 8 | Worked |
| RST-0922-A-EMP-007 | 2026-09-22 | A | ALL | EMP-007 | Deepak Nair | Maintenance lead (on call at night) | 8 | Worked |
| RST-0922-A-EMP-010 | 2026-09-22 | A | ALL | EMP-010 | Arun Prasad | Electrician | 8 | Worked |
| RST-0922-A-EMP-012 | 2026-09-22 | A | CBE-L3 | EMP-012 | Karthik Selvam | Changeover setter | 8 | Worked |
| RST-0922-A-EMP-018 | 2026-09-22 | A | CBE-L3 | EMP-018 | Priya Sundaram | Station 4 operator | 8 | Worked |
| RST-0922-A-EMP-019 | 2026-09-22 | A | CBE-L3 | EMP-019 | Mohan Das | Station 1-3 operator | 8 | Worked |
| RST-0922-A-EMP-028 | 2026-09-22 | A | PUN-P1 | EMP-028 | Pooja Kulkarni | Paint operator | 8 | Worked |
| RST-0922-B-EMP-005 | 2026-09-22 | B | ALL | EMP-005 | Anitha Krishnan | Shift supervisor | 8 | Worked |
| RST-0922-B-EMP-008 | 2026-09-22 | B | CBE-L3 | EMP-008 | Suresh Babu | Mechanical technician | 8 | Worked |
| RST-0922-B-EMP-011 | 2026-09-22 | B | CBE-L3 | EMP-011 | Ravi Kumar | Changeover setter | 8 | Worked |
| RST-0922-B-EMP-013 | 2026-09-22 | B | CBE-L3 | EMP-013 | Prakash Iyer | Station 1-3 operator | 8 | Worked |
| RST-0922-B-EMP-014 | 2026-09-22 | B | CBE-L3 | EMP-014 | Meena Raghunathan | Station 4 operator | 8 | Worked |
| RST-0922-B-EMP-016 | 2026-09-22 | B | CBE-L3 | EMP-016 | Divya Shankar | Station 1-3 operator | 8 | Worked |
| RST-0922-B-EMP-023 | 2026-09-22 | B | CBE-L1 | EMP-023 | Senthil Kumar | Machine operator | 8 | Worked |
| RST-0922-C-EMP-006 | 2026-09-22 | C | ALL | EMP-006 | Vikram Pillai | Shift supervisor | 8 | Worked |
| RST-0922-C-EMP-009 | 2026-09-22 | C | CBE-L3 | EMP-009 | Manoj Kumar | Electrician | 8 | Worked |
| RST-0922-C-EMP-017 | 2026-09-22 | C | CBE-L3 | EMP-017 | Gopal Nadar | Station 1-3 operator | 8 | Worked |
| RST-0923-A-EMP-004 | 2026-09-23 | A | ALL | EMP-004 | Ramesh Subramanian | Shift supervisor | 8 | Worked |
| RST-0923-A-EMP-007 | 2026-09-23 | A | ALL | EMP-007 | Deepak Nair | Maintenance lead (on call at night) | 8 | Worked |
| RST-0923-A-EMP-010 | 2026-09-23 | A | ALL | EMP-010 | Arun Prasad | Electrician | 8 | Worked |
| RST-0923-A-EMP-012 | 2026-09-23 | A | CBE-L3 | EMP-012 | Karthik Selvam | Changeover setter (2 hours overtime) | 10 | Worked |
| RST-0923-A-EMP-018 | 2026-09-23 | A | CBE-L3 | EMP-018 | Priya Sundaram | Station 4 operator | 8 | Worked |
| RST-0923-A-EMP-019 | 2026-09-23 | A | CBE-L3 | EMP-019 | Mohan Das | Station 1-3 operator | 8 | Worked |
| RST-0923-A-EMP-028 | 2026-09-23 | A | PUN-P1 | EMP-028 | Pooja Kulkarni | Paint operator | 8 | Worked |
| RST-0923-B-EMP-005 | 2026-09-23 | B | ALL | EMP-005 | Anitha Krishnan | Shift supervisor | 8 | Worked |
| RST-0923-B-EMP-008 | 2026-09-23 | B | CBE-L3 | EMP-008 | Suresh Babu | Mechanical technician | 8 | Worked |
| RST-0923-B-EMP-011 | 2026-09-23 | B | CBE-L3 | EMP-011 | Ravi Kumar | Changeover setter | 8 | Worked |
| RST-0923-B-EMP-013 | 2026-09-23 | B | CBE-L3 | EMP-013 | Prakash Iyer | Station 1-3 operator | 8 | Worked |
| RST-0923-B-EMP-014 | 2026-09-23 | B | CBE-L3 | EMP-014 | Meena Raghunathan | Station 4 operator | 8 | Worked |
| RST-0923-B-EMP-016 | 2026-09-23 | B | CBE-L3 | EMP-016 | Divya Shankar | Station 1-3 operator | 8 | Worked |
| RST-0923-B-EMP-023 | 2026-09-23 | B | CBE-L1 | EMP-023 | Senthil Kumar | Machine operator | 8 | Worked |
| RST-0923-C-EMP-006 | 2026-09-23 | C | ALL | EMP-006 | Vikram Pillai | Shift supervisor | 8 | Worked |
| RST-0923-C-EMP-009 | 2026-09-23 | C | CBE-L3 | EMP-009 | Manoj Kumar | Electrician | 8 | Worked |
| RST-0923-C-EMP-015 | 2026-09-23 | C | CBE-L3 | EMP-015 | Farhan Sheikh | Station 4 operator | 8 | Worked |
| RST-0923-C-EMP-017 | 2026-09-23 | C | CBE-L3 | EMP-017 | Gopal Nadar | Station 1-3 operator | 8 | Worked |
| RST-0923-C-EMP-020 | 2026-09-23 | C | CBE-L2 | EMP-020 | Kavitha Murugan | Welding operator | 8 | Worked |
| RST-0923-C-EMP-022 | 2026-09-23 | C | CBE-L2 | EMP-022 | Rahul Verma | Welding operator | 8 | Worked |
| RST-0924-A-EMP-004 | 2026-09-24 | A | ALL | EMP-004 | Ramesh Subramanian | Shift supervisor | 8 | Worked |
| RST-0924-A-EMP-007 | 2026-09-24 | A | ALL | EMP-007 | Deepak Nair | Maintenance lead (on call at night) | 8 | Worked |
| RST-0924-A-EMP-010 | 2026-09-24 | A | ALL | EMP-010 | Arun Prasad | Electrician | 8 | Worked |
| RST-0924-A-EMP-012 | 2026-09-24 | A | CBE-L3 | EMP-012 | Karthik Selvam | Changeover setter (2 hours overtime) | 10 | Worked |
| RST-0924-A-EMP-018 | 2026-09-24 | A | CBE-L3 | EMP-018 | Priya Sundaram | Station 4 operator | 8 | Worked |
| RST-0924-A-EMP-019 | 2026-09-24 | A | CBE-L3 | EMP-019 | Mohan Das | Station 1-3 operator | 8 | Worked |
| RST-0924-A-EMP-028 | 2026-09-24 | A | PUN-P1 | EMP-028 | Pooja Kulkarni | Paint operator | 8 | Worked |
| RST-0924-B-EMP-005 | 2026-09-24 | B | ALL | EMP-005 | Anitha Krishnan | Shift supervisor | 8 | Worked |
| RST-0924-B-EMP-008 | 2026-09-24 | B | CBE-L3 | EMP-008 | Suresh Babu | Mechanical technician | 8 | Worked |
| RST-0924-B-EMP-013 | 2026-09-24 | B | CBE-L3 | EMP-013 | Prakash Iyer | Station 1-3 operator | 8 | Worked |
| RST-0924-B-EMP-014 | 2026-09-24 | B | CBE-L3 | EMP-014 | Meena Raghunathan | Station 4 operator | 8 | Worked |
| RST-0924-B-EMP-016 | 2026-09-24 | B | CBE-L3 | EMP-016 | Divya Shankar | Station 1-3 operator | 8 | Worked |
| RST-0924-B-EMP-023 | 2026-09-24 | B | CBE-L1 | EMP-023 | Senthil Kumar | Machine operator | 8 | Worked |
| RST-0924-C-EMP-006 | 2026-09-24 | C | ALL | EMP-006 | Vikram Pillai | Shift supervisor | 8 | Worked |
| RST-0924-C-EMP-009 | 2026-09-24 | C | CBE-L3 | EMP-009 | Manoj Kumar | Electrician | 8 | Worked |
| RST-0924-C-EMP-015 | 2026-09-24 | C | CBE-L3 | EMP-015 | Farhan Sheikh | Station 4 operator | 8 | Worked |
| RST-0924-C-EMP-017 | 2026-09-24 | C | CBE-L3 | EMP-017 | Gopal Nadar | Station 1-3 operator | 8 | Worked |
| RST-0924-C-EMP-020 | 2026-09-24 | C | CBE-L2 | EMP-020 | Kavitha Murugan | Welding operator | 8 | Worked |
| RST-0924-C-EMP-021 | 2026-09-24 | C | CBE-L2 | EMP-021 | Bala Murugan | Welding operator | 8 | Worked |
| RST-0924-C-EMP-022 | 2026-09-24 | C | CBE-L2 | EMP-022 | Rahul Verma | Welding operator | 8 | Worked |
| RST-0925-A-EMP-004 | 2026-09-25 | A | ALL | EMP-004 | Ramesh Subramanian | Shift supervisor | 8 | Planned |
| RST-0925-A-EMP-007 | 2026-09-25 | A | ALL | EMP-007 | Deepak Nair | Maintenance lead (on call at night) | 8 | Planned |
| RST-0925-A-EMP-010 | 2026-09-25 | A | ALL | EMP-010 | Arun Prasad | Electrician | 8 | Planned |
| RST-0925-A-EMP-012 | 2026-09-25 | A | CBE-L3 | EMP-012 | Karthik Selvam | Changeover setter | 8 | Worked |
| RST-0925-A-EMP-018 | 2026-09-25 | A | CBE-L3 | EMP-018 | Priya Sundaram | Station 4 operator | 8 | Planned |
| RST-0925-A-EMP-019 | 2026-09-25 | A | CBE-L3 | EMP-019 | Mohan Das | Station 1-3 operator | 8 | Planned |
| RST-0925-A-EMP-028 | 2026-09-25 | A | PUN-P1 | EMP-028 | Pooja Kulkarni | Paint operator | 8 | Planned |
| RST-0925-B-EMP-005 | 2026-09-25 | B | ALL | EMP-005 | Anitha Krishnan | Shift supervisor | 8 | Planned |
| RST-0925-B-EMP-008 | 2026-09-25 | B | CBE-L3 | EMP-008 | Suresh Babu | Mechanical technician | 8 | Planned |
| RST-0925-B-EMP-013 | 2026-09-25 | B | CBE-L3 | EMP-013 | Prakash Iyer | Station 1-3 operator | 8 | Planned |
| RST-0925-B-EMP-014 | 2026-09-25 | B | CBE-L3 | EMP-014 | Meena Raghunathan | Station 4 operator | 8 | Planned |
| RST-0925-B-EMP-023 | 2026-09-25 | B | CBE-L1 | EMP-023 | Senthil Kumar | Machine operator | 8 | Planned |
| RST-0925-C-EMP-006 | 2026-09-25 | C | ALL | EMP-006 | Vikram Pillai | Shift supervisor | 8 | Planned |
| RST-0925-C-EMP-009 | 2026-09-25 | C | CBE-L3 | EMP-009 | Manoj Kumar | Electrician - power shutdown for 02:00 changeover | 8 | Planned |
| RST-0925-C-EMP-011 | 2026-09-25 | C | CBE-L3 | EMP-011 | Ravi Kumar | Changeover setter - lead 02:00 changeover | 8 | Planned |
| RST-0925-C-EMP-015 | 2026-09-25 | C | CBE-L3 | EMP-015 | Farhan Sheikh | Station 4 operator | 8 | Absent |
| RST-0925-C-EMP-016 | 2026-09-25 | C | CBE-L3 | EMP-016 | Divya Shankar | Station 1-3 operator | 8 | Planned |
| RST-0925-C-EMP-017 | 2026-09-25 | C | CBE-L3 | EMP-017 | Gopal Nadar | Station 1-3 operator | 8 | Planned |
| RST-0925-C-EMP-020 | 2026-09-25 | C | CBE-L2 | EMP-020 | Kavitha Murugan | Welding operator | 8 | Planned |
| RST-0925-C-EMP-021 | 2026-09-25 | C | CBE-L2 | EMP-021 | Bala Murugan | Welding operator | 8 | Planned |
| RST-0925-C-EMP-022 | 2026-09-25 | C | CBE-L2 | EMP-022 | Rahul Verma | Welding operator | 8 | Planned |
| RST-0926-A-EMP-004 | 2026-09-26 | A | ALL | EMP-004 | Ramesh Subramanian | Shift supervisor | 8 | Planned |
| RST-0926-A-EMP-007 | 2026-09-26 | A | ALL | EMP-007 | Deepak Nair | Maintenance lead (on call at night) | 8 | Planned |
| RST-0926-A-EMP-010 | 2026-09-26 | A | ALL | EMP-010 | Arun Prasad | Electrician | 8 | Planned |
| RST-0926-A-EMP-012 | 2026-09-26 | A | CBE-L3 | EMP-012 | Karthik Selvam | Changeover setter | 8 | Planned |
| RST-0926-A-EMP-018 | 2026-09-26 | A | CBE-L3 | EMP-018 | Priya Sundaram | Station 4 operator | 8 | Planned |
| RST-0926-A-EMP-019 | 2026-09-26 | A | CBE-L3 | EMP-019 | Mohan Das | Station 1-3 operator | 8 | Planned |
| RST-0926-A-EMP-028 | 2026-09-26 | A | PUN-P1 | EMP-028 | Pooja Kulkarni | Paint operator | 8 | Planned |
| RST-0926-B-EMP-008 | 2026-09-26 | B | CBE-L3 | EMP-008 | Suresh Babu | Mechanical technician - finish safety door sensor repair | 8 | On leave |

## kb

| ID | Folder | Title |
| --- | --- | --- |
| KB-SHIF-01 | Shift handover | Shift handover procedure |
| KB-SHIF-02 | Shift handover | How to sort carryover items |
| KB-SHIF-03 | Shift handover | Shift risks - the six kinds and who must act |
| KB-LINE-01 | Line procedures | Line 3 product changeover |
| KB-LINE-02 | Line procedures | Safety door sensor trips on Line 3 - what to do |
| KB-LINE-03 | Line procedures | How to report a machine stop |
| KB-PEOP-01 | People and rosters | Skill levels and who may lead a changeover |
| KB-PEOP-02 | People and rosters | Reporting an absence |
| KB-PEOP-03 | People and rosters | Finding a replacement for an absent worker |
| KB-PEOP-04 | People and rosters | Working hours, rest, overtime and night shifts |
| KB-SAFE-01 | Safety and escalation | Who to call at night |
| KB-SAFE-02 | Safety and escalation | Risky tasks - power shutdown, restart and lock-out |

## problems

| Record ID | Subject | Open | Tags |
| --- | --- | --- | --- |
| PRB-L3-DOOR-SENSOR | [L3 | Problem] Line 3 Station 4 safety door sensor keeps tripping | open | kestrel line-l3 kind-problem era-tonight |
| PRB-L1-AIR-PRESSURE | [L1 | Problem] Line 1 compressed air pressure keeps dropping | open | kestrel line-l1 kind-problem era-tonight |
| PRB-L2-WELD-WIRE | [L2 | Problem] Line 2 welding wire kept tangling | closed | kestrel line-l2 kind-problem era-history |

## tickets

| Record ID | Subject | Open | Tags |
| --- | --- | --- | --- |
| STOP-L3-0912-1040 | [L3 | Sat 12 Sep | Shift A | 10:40] Machine stop - safety door sensor tripped at Station 4 | closed | kestrel line-l3 shift-a date-2026-09-12 kind-stop era-history story-background |
| HOUSE-L3-0913-1410 | [L3 | Sun 13 Sep | Shift B | 14:10] Machine oil topped up at the pressing machine | closed | kestrel line-l3 shift-b date-2026-09-13 kind-housekeeping era-history story-background |
| STOP-L2-0913-1540 | [L2 | Sun 13 Sep | Shift B | 15:40] Welding robot A stopped - welding wire tangled | closed | kestrel line-l2 shift-b date-2026-09-13 kind-stop era-history story-background |
| WATCH-L1-0913-2240 | [L1 | Sun 13 Sep | Shift C | 22:40] Air pressure dropped on Line 1 | closed | kestrel line-l1 shift-c date-2026-09-13 kind-monitor era-history story-background |
| REPAIR-L3-0914-1215 | [L3 | Mon 14 Sep | Shift A | 12:15] Repair job - small oil leak at the pressing machine | closed | kestrel line-l3 shift-a date-2026-09-14 kind-repair era-history story-background |
| STOP-L2-0914-1910 | [L2 | Mon 14 Sep | Shift B | 19:10] Pallet stuck on Line 2 conveyor | closed | kestrel line-l2 shift-b date-2026-09-14 kind-stop era-history story-background |
| STOP-L2-0915-0120 | [L2 | Tue 15 Sep | Shift C | 01:20] Welding robot B stopped - welding wire tangled | closed | kestrel line-l2 shift-c date-2026-09-15 kind-stop era-history story-background |
| STOP-P1-0915-1130 | [P1 | Tue 15 Sep | Shift A | 11:30] Drying oven temperature alarm | closed | kestrel line-p1 shift-a date-2026-09-15 kind-stop era-history story-background |
| REPAIR-L1-0915-1430 | [L1 | Tue 15 Sep | Shift B | 14:30] Repair job - cutting blade worn out, replaced | closed | kestrel line-l1 shift-b date-2026-09-15 kind-repair era-history story-background |
| STOP-L3-0916-0315 | [L3 | Wed 16 Sep | Shift C | 03:15] Machine stop - safety door sensor tripped at Station 4 | closed | kestrel line-l3 shift-c date-2026-09-16 kind-stop era-history story-background |
| FAC-L2-0916-0720 | [L2 | Wed 16 Sep | Shift A | 07:20] Forklift 2 battery flat at start of shift | closed | kestrel line-l2 shift-a date-2026-09-16 kind-facility era-history story-background |
| QUAL-L3-0916-1300 | [L3 | Wed 16 Sep | Shift A | 13:00] Quality hold - batch MB-09 Model B housings (scratches) | closed | kestrel line-l3 shift-a date-2026-09-16 kind-quality era-history story-background |
| STOP-L2-0917-0905 | [L2 | Thu 17 Sep | Shift A | 09:05] Welding robot A stopped - welding wire tangled | closed | kestrel line-l2 shift-a date-2026-09-17 kind-stop era-history story-background |
| SAFE-L2-0917-1145 | [L2 | Thu 17 Sep | Shift A | 11:45] Near miss - forklift almost hit a pallet stack | closed | kestrel line-l2 shift-a date-2026-09-17 kind-near_miss era-history story-background |
| STOP-L3-0917-2100 | [L3 | Thu 17 Sep | Shift B | 21:00] Line 3 conveyor belt slipping | closed | kestrel line-l3 shift-b date-2026-09-17 kind-stop era-history story-background |
| REPAIR-L2-0918-1100 | [L2 | Fri 18 Sep | Shift A | 11:00] Repair job - fit new wire feeders on both welding robots | closed | kestrel line-l2 shift-a date-2026-09-18 kind-repair era-history story-background |
| HOUSE-L3-0918-1415 | [L3 | Fri 18 Sep | Shift B | 14:15] Reject bin at Station 4 full | closed | kestrel line-l3 shift-b date-2026-09-18 kind-housekeeping era-history story-background |
| WATCH-L1-0918-1615 | [L1 | Fri 18 Sep | Shift B | 16:15] Air pressure dropped on Line 1 | closed | kestrel line-l1 shift-b date-2026-09-18 kind-monitor era-history story-background |
| REPAIR-P1-0919-0900 | [P1 | Sat 19 Sep | Shift A | 09:00] Repair job - paint booth filter clogged | closed | kestrel line-p1 shift-a date-2026-09-19 kind-repair era-history story-background |
| STOP-L3-0919-1730 | [L3 | Sat 19 Sep | Shift B | 17:30] Machine stop - safety door sensor tripped at Station 4 | closed | kestrel line-l3 shift-b date-2026-09-19 kind-stop era-history story-background |
| WATCH-L1-0919-2005 | [L1 | Sat 19 Sep | Shift B | 20:05] Line 1 control panel backup battery (UPS) warning | closed | kestrel line-l1 shift-b date-2026-09-19 kind-monitor era-history story-background |
| STOP-L2-0920-0430 | [L2 | Sun 20 Sep | Shift C | 04:30] Pallet stuck on Line 2 conveyor | closed | kestrel line-l2 shift-c date-2026-09-20 kind-stop era-history story-background |
| STOP-L3-0920-1010 | [L3 | Sun 20 Sep | Shift A | 10:10] Screw fitting station jammed | closed | kestrel line-l3 shift-a date-2026-09-20 kind-stop era-history story-background |
| STOP-P1-0921-1310 | [P1 | Mon 21 Sep | Shift A | 13:10] Drying oven temperature alarm | closed | kestrel line-p1 shift-a date-2026-09-21 kind-stop era-history story-background |
| WATCH-L1-0921-1850 | [L1 | Mon 21 Sep | Shift B | 18:50] Air pressure dropped on Line 1 | closed | kestrel line-l1 shift-b date-2026-09-21 kind-monitor era-history story-background |
| SAFE-L3-0921-1920 | [L3 | Mon 21 Sep | Shift B | 19:20] Near miss - oil on the floor near the pressing machine | closed | kestrel line-l3 shift-b date-2026-09-21 kind-near_miss era-history story-background |
| REPAIR-L1-0922-1510 | [L1 | Tue 22 Sep | Shift B | 15:10] Repair job - cutting blade worn out, replaced | closed | kestrel line-l1 shift-b date-2026-09-22 kind-repair era-history story-background |
| STOP-L3-0922-2350 | [L3 | Tue 22 Sep | Shift C | 23:50] Machine stop - safety door sensor tripped at Station 4 | closed | kestrel line-l3 shift-c date-2026-09-22 kind-stop era-history story-background |
| HOUSE-L2-0923-0630 | [L2 | Wed 23 Sep | Shift A | 06:30] Welding fume filter changed | closed | kestrel line-l2 shift-a date-2026-09-23 kind-housekeeping era-history story-background |
| FAC-L2-0923-0640 | [L2 | Wed 23 Sep | Shift A | 06:40] Forklift 2 battery flat again - charger faulty | closed | kestrel line-l2 shift-a date-2026-09-23 kind-facility era-history story-background |
| STOP-L3-0924-0225 | [L3 | Thu 24 Sep | Shift C | 02:25] Screw fitting station jammed | closed | kestrel line-l3 shift-c date-2026-09-24 kind-stop era-history story-background |
| QUAL-L3-0924-1630 | [L3 | Thu 24 Sep | Shift B | 16:30] Quality hold - batch MC-17 Model C bracket parts (holes in the wrong place) | open | kestrel line-l3 shift-b date-2026-09-24 kind-quality era-history story-main |
| HOUSE-L3-0925-1420 | [L3 | Fri 25 Sep | Shift B | 14:20] Machine oil topped up at the pressing machine | closed | kestrel line-l3 shift-b date-2026-09-25 kind-housekeeping era-tonight story-background |
| STOP-L2-0925-1505 | [L2 | Fri 25 Sep | Shift B | 15:05] Welding robot A stopped - welding gas cylinder empty | closed | kestrel line-l2 shift-b date-2026-09-25 kind-stop era-tonight story-background |
| STOP-L3-0925-1620 | [L3 | Fri 25 Sep | Shift B | 16:20] Machine stop - safety door sensor tripped at Station 4 | closed | kestrel line-l3 shift-b date-2026-09-25 kind-stop era-tonight story-main |
| FAC-L1-0925-1710 | [L1 | Fri 25 Sep | Shift B | 17:10] Staff entry badge reader at Gate 4 not working | closed | kestrel line-l1 shift-b date-2026-09-25 kind-facility era-tonight story-background |
| WATCH-L3-0925-1800 | [L3 | Fri 25 Sep | Shift B | 18:00] Torque tool due for calibration in 6 days | open | kestrel line-l3 shift-b date-2026-09-25 kind-monitor era-tonight story-background |
| STOP-L2-0925-1840 | [L2 | Fri 25 Sep | Shift B | 18:40] Pallet stuck on Line 2 conveyor | closed | kestrel line-l2 shift-b date-2026-09-25 kind-stop era-tonight story-background |
| STOP-L3-0925-1945 | [L3 | Fri 25 Sep | Shift B | 19:45] Machine stop again - same safety door sensor tripped | closed | kestrel line-l3 shift-b date-2026-09-25 kind-stop era-tonight story-main |
| REPAIR-L3-0925-2010 | [L3 | Fri 25 Sep | Shift B | 20:10] Repair job - replace the Station 4 safety door sensor | open | kestrel line-l3 shift-b date-2026-09-25 kind-repair era-tonight story-main |
| HOUSE-L3-0925-2055 | [L3 | Fri 25 Sep | Shift B | 20:55] Reject bin at Station 4 nearly full | open | kestrel line-l3 shift-b date-2026-09-25 kind-housekeeping era-tonight story-background |
| WATCH-L1-0925-2110 | [L1 | Fri 25 Sep | Shift B | 21:10] Line 1 control panel backup battery (UPS) running low | open | kestrel line-l1 shift-b date-2026-09-25 kind-monitor era-tonight story-background |
| WATCH-L1-0925-2130 | [L1 | Fri 25 Sep | Shift B | 21:30] Air pressure dropped twice on Line 1 | open | kestrel line-l1 shift-b date-2026-09-25 kind-monitor era-tonight story-background |
| WATCH-L3-0925-2150 | [L3 | Fri 25 Sep | Shift B | 21:50] Knocking noise from the Line 3 conveyor belt motor | open | kestrel line-l3 shift-b date-2026-09-25 kind-monitor era-tonight story-background |
| ABS-EMP-017-0914-C | [L3 | Mon 14 Sep | Shift C] Absence - Gopal Nadar will not come to work | closed | kestrel line-l3 shift-c date-2026-09-14 kind-absence era-history story-background |
| ABS-EMP-022-0917-C | [L2 | Thu 17 Sep | Shift C] Absence - Rahul Verma will not come to work | closed | kestrel line-l2 shift-c date-2026-09-17 kind-absence era-history story-background |
| ABS-EMP-018-0919-A | [L3 | Sat 19 Sep | Shift A] Absence - Priya Sundaram will not come to work | closed | kestrel line-l3 shift-a date-2026-09-19 kind-absence era-history story-background |
| ABS-EMP-016-0922-B | [L3 | Tue 22 Sep | Shift B] Absence - Divya Shankar will not come to work | closed | kestrel line-l3 shift-b date-2026-09-22 kind-absence era-history story-background |
| ABS-EMP-015-0925-C | [L3 | Fri 25 Sep | Shift C] Absence - Farhan Sheikh will not come to work | open | kestrel line-l3 shift-c date-2026-09-25 kind-absence era-tonight story-main |
| LEAVE-EMP-008-0926 | [L3 | Sat 26 Sep | Leave] Suresh Babu - approved | closed | kestrel line-l3 date-2026-09-26 kind-leave era-planned story-main |
| LEAVE-EMP-018-0927 | [L3 | Sun 27 Sep | Leave] Priya Sundaram - approved | closed | kestrel line-l3 date-2026-09-27 kind-leave era-planned story-background |
| LEAVE-EMP-012-0930 | [L3 | Wed 30 Sep | Leave] Karthik Selvam - waiting for approval | open | kestrel line-l3 date-2026-09-30 kind-leave era-planned story-background |
| HND-L3-0921-AB | [L3 | Mon 21 Sep | Shift A to B] Shift handover | closed | kestrel line-l3 shift-a date-2026-09-21 kind-handover era-history story-background |
| HND-L3-0921-BC | [L3 | Mon 21 Sep | Shift B to C] Shift handover | closed | kestrel line-l3 shift-b date-2026-09-21 kind-handover era-history story-background |
| HND-L3-0921-CA | [L3 | Mon 21 Sep | Shift C to A] Shift handover | closed | kestrel line-l3 shift-c date-2026-09-21 kind-handover era-history story-background |
| HND-L3-0922-AB | [L3 | Tue 22 Sep | Shift A to B] Shift handover | closed | kestrel line-l3 shift-a date-2026-09-22 kind-handover era-history story-background |
| HND-L3-0922-BC | [L3 | Tue 22 Sep | Shift B to C] Shift handover | closed | kestrel line-l3 shift-b date-2026-09-22 kind-handover era-history story-background |
| HND-L3-0922-CA | [L3 | Tue 22 Sep | Shift C to A] Shift handover | closed | kestrel line-l3 shift-c date-2026-09-22 kind-handover era-history story-background |
| HND-L3-0923-AB | [L3 | Wed 23 Sep | Shift A to B] Shift handover | closed | kestrel line-l3 shift-a date-2026-09-23 kind-handover era-history story-background |
| HND-L3-0923-BC | [L3 | Wed 23 Sep | Shift B to C] Shift handover | closed | kestrel line-l3 shift-b date-2026-09-23 kind-handover era-history story-background |
| HND-L3-0923-CA | [L3 | Wed 23 Sep | Shift C to A] Shift handover | closed | kestrel line-l3 shift-c date-2026-09-23 kind-handover era-history story-background |
| HND-L3-0924-AB | [L3 | Thu 24 Sep | Shift A to B] Shift handover | closed | kestrel line-l3 shift-a date-2026-09-24 kind-handover era-history story-background |
| HND-L3-0924-BC | [L3 | Thu 24 Sep | Shift B to C] Shift handover | closed | kestrel line-l3 shift-b date-2026-09-24 kind-handover era-history story-background |
| HND-L3-0924-CA | [L3 | Thu 24 Sep | Shift C to A] Shift handover | closed | kestrel line-l3 shift-c date-2026-09-24 kind-handover era-history story-background |
| HND-L3-0925-AB | [L3 | Fri 25 Sep | Shift A to B] Shift handover | closed | kestrel line-l3 shift-a date-2026-09-25 kind-handover era-history story-background |

## changes

| Record ID | Subject | Open | Tags |
| --- | --- | --- | --- |
| CHG-L3-0925-0200-CHANGEOVER | [L3 | Fri 25 Sep | Shift C | 02:00] Line 3 product changeover - switch from Model B to Model C brackets | open | kestrel line-l3 shift-c date-2026-09-25 kind-change era-planned story-main |
| CHG-L3-0926-0600-PRODUCTION-RUN | [L3 | Sat 26 Sep | Shift A | 06:00] Line 3 production run - Model C brackets using parts batch MC-17 | open | kestrel line-l3 shift-a date-2026-09-26 kind-change era-planned story-main |
| CHG-L2-0926-1000-GRINDER-CHECK | [L2 | Sat 26 Sep | Shift A | 10:00] Line 2 planned check - grinding machine | open | kestrel line-l2 shift-a date-2026-09-26 kind-change era-planned story-background |
| CHG-L1-0927-1400-COMPRESSOR-SERVICE | [L1 | Sun 27 Sep | Shift B | 14:00] Line 1 air compressor service | open | kestrel line-l1 shift-b date-2026-09-27 kind-change era-planned story-background |
| CHG-P1-0928-0900-BOOTH-FILTER | [P1 | Mon 28 Sep | Shift A | 09:00] Pune Line P1 paint booth filter replacement | open | kestrel line-p1 shift-a date-2026-09-28 kind-change era-planned story-background |
| CHG-L3-0919-0200-CHANGEOVER | [L3 | Sat 19 Sep | Shift C | 02:00] Line 3 product changeover - switch from Model A to Model B brackets | done | kestrel line-l3 shift-c date-2026-09-19 kind-change era-history story-history |
| CHG-L3-0914-0200-CHANGEOVER | [L3 | Mon 14 Sep | Shift C | 02:00] Line 3 product changeover - switch from Model C to Model A brackets | done | kestrel line-l3 shift-c date-2026-09-14 kind-change era-history story-history |
