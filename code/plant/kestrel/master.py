"""Master data: the physical plant, its shifts, its rules.

Everything here is fixed reference data. Nothing here changes during a shift.
Plain words on purpose: "safety door sensor", not "interlock S2-B".
"""

PLANT = {
    "company": "Kestrel Components",
    "makes": "Metal brackets and housings for two-wheelers",
    "email_domain": "kestrel-demo.io",
}

# Freshservice departments = plant functions
DEPARTMENTS = [
    ("Production", "Runs the lines on every shift"),
    ("Maintenance", "Repairs machines and keeps them running"),
    ("Quality", "Checks parts and holds bad batches"),
    ("Safety", "Keeps people safe on the shop floor"),
    ("HR and Time Office", "Rosters, attendance, leave and labour rules"),
    ("Production Planning", "Plans what each line makes and when"),
    ("Plant Management", "Runs the plant"),
]

# Freshservice locations: plant > line (parent/child)
SITES = [
    {"id": "SITE-CBE", "name": "Kestrel Coimbatore Plant", "address": "SIDCO Industrial Estate, Coimbatore"},
    {"id": "SITE-PUN", "name": "Kestrel Pune Plant", "address": "Chakan MIDC Phase II, Pune"},
]

LINES = [
    {"id": "CBE-L1", "site": "SITE-CBE", "name": "Line 1 - Cutting and Machining"},
    {"id": "CBE-L2", "site": "SITE-CBE", "name": "Line 2 - Welding"},
    {"id": "CBE-L3", "site": "SITE-CBE", "name": "Line 3 - Assembly and Packing"},
    {"id": "PUN-P1", "site": "SITE-PUN", "name": "Line P1 - Painting"},
]

# Power and safety circuits. Two jobs "collide" physically only when they
# touch the same circuit - this is the join key for the repair-vs-plan check.
CIRCUITS = [
    {"id": "CIR-L1-MAIN", "line": "CBE-L1", "name": "Line 1 main power"},
    {"id": "CIR-L1-AIR", "line": "CBE-L1", "name": "Line 1 compressed air supply"},
    {"id": "CIR-L2-MAIN", "line": "CBE-L2", "name": "Line 2 main power"},
    {"id": "CIR-L3-MAIN", "line": "CBE-L3", "name": "Line 3 main power"},
    {"id": "CIR-L3-SAFETY", "line": "CBE-L3", "name": "Line 3 safety door and emergency stop circuit"},
    {"id": "CIR-P1-MAIN", "line": "PUN-P1", "name": "Line P1 main power"},
]

# line > station > machine > circuit
EQUIPMENT = [
    ("EQ-L1-S1-CUTTER", "CBE-L1", "Station 1", "Metal cutting machine", "CIR-L1-MAIN"),
    ("EQ-L1-S2-DRILL", "CBE-L1", "Station 2", "Drilling machine", "CIR-L1-MAIN"),
    ("EQ-L1-S3-WASHER", "CBE-L1", "Station 3", "Parts washing machine", "CIR-L1-MAIN"),
    ("EQ-L1-COMPRESSOR", "CBE-L1", "Utility room", "Air compressor", "CIR-L1-AIR"),
    ("EQ-L1-UPS", "CBE-L1", "Control panel", "Control panel backup battery (UPS)", "CIR-L1-MAIN"),
    ("EQ-L2-S1-WELDER-A", "CBE-L2", "Station 1", "Welding robot A", "CIR-L2-MAIN"),
    ("EQ-L2-S2-WELDER-B", "CBE-L2", "Station 2", "Welding robot B", "CIR-L2-MAIN"),
    ("EQ-L2-S3-GRINDER", "CBE-L2", "Station 3", "Grinding machine", "CIR-L2-MAIN"),
    ("EQ-L2-CONVEYOR", "CBE-L2", "Line", "Line 2 conveyor", "CIR-L2-MAIN"),
    ("EQ-L3-S1-ROBOT", "CBE-L3", "Station 1", "Parts loading robot", "CIR-L3-MAIN"),
    ("EQ-L3-S2-PRESS", "CBE-L3", "Station 2", "Pressing machine", "CIR-L3-MAIN"),
    ("EQ-L3-S3-SCREW", "CBE-L3", "Station 3", "Screw fitting station", "CIR-L3-MAIN"),
    ("EQ-L3-S4-DOOR", "CBE-L3", "Station 4", "Safety door sensor", "CIR-L3-SAFETY"),
    ("EQ-L3-ESTOP", "CBE-L3", "Line", "Emergency stop buttons", "CIR-L3-SAFETY"),
    ("EQ-L3-CONVEYOR", "CBE-L3", "Line", "Line 3 conveyor belt motor", "CIR-L3-MAIN"),
    ("EQ-P1-BOOTH", "PUN-P1", "Station 1", "Paint booth", "CIR-P1-MAIN"),
    ("EQ-P1-OVEN", "PUN-P1", "Station 2", "Drying oven", "CIR-P1-MAIN"),
    ("EQ-FORKLIFT-02", "CBE-L2", "Stores", "Forklift 2", "CIR-L2-MAIN"),
]

SHIFT_CALENDAR = [
    ("SHIFT-A", "Shift A (morning)", "06:00", "14:00", "Maintenance Lead on site"),
    ("SHIFT-B", "Shift B (afternoon)", "14:00", "22:00", "Maintenance Lead on site"),
    ("SHIFT-C", "Shift C (night)", "22:00", "06:00",
     "Maintenance Lead on call from home, 45 minutes to reach the plant"),
]

# Configurable demo values. Not legal advice - the HR head owns these.
WORK_RULES = [
    ("RULE-01", "Maximum working hours in one day", 8, "hours",
     "A normal shift is 8 hours. Anything more is overtime."),
    ("RULE-02", "Maximum working hours in any 7 days in a row", 48, "hours",
     "No one may be rostered past 48 hours in any 7 days in a row."),
    ("RULE-03", "Minimum rest between two shifts", 12, "hours",
     "A worker needs at least 12 hours off between the end of one shift and the start of the next."),
    ("RULE-04", "Overtime needs the worker's recorded consent", 1, "yes/no",
     "Overtime can only be offered to workers whose overtime consent is on file."),
    ("RULE-05", "Night shift for women needs recorded consent and company transport", 1, "yes/no",
     "A woman may work Shift C only if her night-shift consent is on file and company transport is arranged."),
    ("RULE-06", "One weekly day off", 1, "days",
     "Every worker gets at least one full day off in the week."),
    ("RULE-07", "No risky task after too many night shifts in a row", 3, "nights",
     "Power shutdown, power restart and lock-out tasks may not be given to someone on their 4th or later night shift in a row."),
]

# Skill levels in plain words
SKILL_LEVELS = {
    1: "Learning",
    2: "Can work with help",
    3: "Can work alone",
    4: "Certified - can lead changeovers and train others",
}

SKILLS = {
    "L3-OPERATOR": "Line 3 machine operator",
    "L3-S4-PACKING": "Line 3 Station 4 packing and safety door",
    "L3-CHANGEOVER": "Line 3 product changeover",
    "L2-WELDING": "Line 2 welding",
    "L1-MACHINING": "Line 1 cutting and machining",
    "POWER-ISOLATION": "Electrical power shutdown and lock-out",
    "MECH-REPAIR": "Mechanical repair",
    "P1-PAINTING": "Line P1 painting",
}

# What each role on each line needs, per shift
STATION_REQUIREMENTS = [
    # (id, line, role, skill, min level, headcount per shift, note)
    ("REQ-L3-SETTER", "CBE-L3", "Changeover setter", "L3-CHANGEOVER", 4, 1,
     "Needed on any shift that has a product changeover"),
    ("REQ-L3-S4", "CBE-L3", "Station 4 operator", "L3-S4-PACKING", 3, 1, "Every shift"),
    ("REQ-L3-S1S3", "CBE-L3", "Station 1-3 operator", "L3-OPERATOR", 2, 2, "Every shift"),
    ("REQ-L3-ELEC", "CBE-L3", "Electrician", "POWER-ISOLATION", 3, 1,
     "Needed on any shift with a power shutdown or restart"),
    ("REQ-L2-WELD", "CBE-L2", "Welding operator", "L2-WELDING", 3, 2, "Every shift"),
    ("REQ-L1-MACH", "CBE-L1", "Machine operator", "L1-MACHINING", 2, 2, "Every shift"),
    ("REQ-P1-PAINT", "PUN-P1", "Paint operator", "P1-PAINTING", 2, 1, "Every shift"),
    ("REQ-SUPERVISOR", "ALL", "Shift supervisor", None, None, 1, "One per shift, covers all Coimbatore lines"),
]


def circuit_of(equipment_id):
    for eq in EQUIPMENT:
        if eq[0] == equipment_id:
            return eq[4]
    return None


def equipment(equipment_id):
    for eq in EQUIPMENT:
        if eq[0] == equipment_id:
            return {"id": eq[0], "line": eq[1], "station": eq[2], "name": eq[3], "circuit": eq[4]}
    raise KeyError(equipment_id)
