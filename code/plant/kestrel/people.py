"""The people of the plant and what each of them is certified to do.

Every person has a stable Employee ID. Nothing in the plant refers to a
person by name alone - tickets carry the Employee ID in a field, so the
collision engine joins on IDs, never on text.
"""
from .master import PLANT

CONTRACTOR = "SriVel Manpower Services (contractor)"
KESTREL = "Kestrel Components (permanent)"

# emp_id, first, last, job title, department, home line, site, employer,
# language, gender, overtime consent, night consent, transport arranged, demo role
_PEOPLE = [
    ("EMP-001", "Rajesh", "Menon", "Plant Head", "Plant Management", "ALL", "SITE-CBE", KESTREL, "English", "M", True, True, True,
     "Reads the morning brief"),
    ("EMP-002", "Harish", "Rao", "Production Planner", "Production Planning", "ALL", "SITE-CBE", KESTREL, "English", "M", True, False, False,
     "Schedules tonight's Line 3 changeover and builds the roster"),
    ("EMP-003", "Sangeetha", "Mohan", "HR and Time Office Manager", "HR and Time Office", "ALL", "SITE-CBE", KESTREL, "Tamil", "F", False, False, False,
     "Owns leave approvals and the labour-rule register"),
    ("EMP-004", "Ramesh", "Subramanian", "Shift Supervisor - Shift A", "Production", "ALL", "SITE-CBE", KESTREL, "Tamil", "M", True, True, True,
     "Takes over from the night shift at 06:00"),
    ("EMP-005", "Anitha", "Krishnan", "Shift Supervisor - Shift B", "Production", "ALL", "SITE-CBE", KESTREL, "Tamil", "F", True, False, False,
     "Outgoing supervisor tonight - hands over at 22:00"),
    ("EMP-006", "Vikram", "Pillai", "Shift Supervisor - Shift C", "Production", "ALL", "SITE-CBE", KESTREL, "Tamil", "M", True, True, True,
     "Incoming supervisor tonight - takes over at 22:00"),
    ("EMP-007", "Deepak", "Nair", "Maintenance Lead", "Maintenance", "ALL", "SITE-CBE", KESTREL, "Malayalam", "M", True, True, True,
     "Approves or blocks the 02:00 changeover. On call from home at night."),
    ("EMP-008", "Suresh", "Babu", "Maintenance Technician - Mechanical", "Maintenance", "CBE-L3", "SITE-CBE", KESTREL, "Tamil", "M", True, True, True,
     "Owns the unfinished safety door sensor repair, due to finish it tomorrow afternoon - but is on approved leave tomorrow"),
    ("EMP-009", "Manoj", "Kumar", "Electrician", "Maintenance", "CBE-L3", "SITE-CBE", KESTREL, "Tamil", "M", True, True, True,
     "Assigned the power shutdown for tonight's changeover - on his 4th night shift in a row"),
    ("EMP-010", "Arun", "Prasad", "Electrician", "Maintenance", "CBE-L2", "SITE-CBE", KESTREL, "Tamil", "M", True, True, True,
     "Day-shift electrician"),
    ("EMP-011", "Ravi", "Kumar", "Changeover Setter", "Production", "CBE-L3", "SITE-CBE", KESTREL, "Tamil", "M", True, True, True,
     "The only certified setter rostered tonight - calls in sick live in the demo"),
    ("EMP-012", "Karthik", "Selvam", "Changeover Setter", "Production", "CBE-L3", "SITE-CBE", KESTREL, "Tamil", "M", True, True, True,
     "The other certified setter - worked 06:00-14:00 today and is at 44 hours in the last 7 days"),
    ("EMP-013", "Prakash", "Iyer", "Machine Operator", "Production", "CBE-L3", "SITE-CBE", KESTREL, "Tamil", "M", True, False, False,
     "Reported the first door-sensor stop at 16:20"),
    ("EMP-014", "Meena", "Raghunathan", "Machine Operator", "Production", "CBE-L3", "SITE-CBE", KESTREL, "Tamil", "F", True, False, False,
     "Reported the second door-sensor stop at 19:45"),
    ("EMP-015", "Farhan", "Sheikh", "Machine Operator", "Production", "CBE-L3", "SITE-CBE", CONTRACTOR, "Hindi", "M", True, True, True,
     "Station 4 operator tonight - called in sick in Hindi"),
    ("EMP-016", "Divya", "Shankar", "Machine Operator", "Production", "CBE-L3", "SITE-CBE", KESTREL, "Tamil", "F", True, False, False,
     "Rostered on the night shift without night-shift consent on file"),
    ("EMP-017", "Gopal", "Nadar", "Machine Operator", "Production", "CBE-L3", "SITE-CBE", KESTREL, "Tamil", "M", True, True, True,
     "Night-shift operator, Stations 1-3"),
    ("EMP-018", "Priya", "Sundaram", "Machine Operator", "Production", "CBE-L3", "SITE-CBE", KESTREL, "Tamil", "F", True, False, False,
     "Morning-shift operator"),
    ("EMP-019", "Mohan", "Das", "Machine Operator", "Production", "CBE-L3", "SITE-CBE", KESTREL, "Tamil", "M", True, True, True,
     "Morning-shift operator"),
    ("EMP-020", "Kavitha", "Murugan", "Welding Operator", "Production", "CBE-L2", "SITE-CBE", KESTREL, "Tamil", "F", True, True, True,
     "Line 2 night operator, also certified for Line 3 Station 4 - the right backfill"),
    ("EMP-021", "Bala", "Murugan", "Welding Operator", "Production", "CBE-L2", "SITE-CBE", KESTREL, "Tamil", "M", True, True, True,
     "Line 2 operator"),
    ("EMP-022", "Rahul", "Verma", "Welding Operator", "Production", "CBE-L2", "SITE-CBE", CONTRACTOR, "Hindi", "M", True, True, True,
     "Line 2 night operator"),
    ("EMP-023", "Senthil", "Kumar", "Machine Operator", "Production", "CBE-L1", "SITE-CBE", KESTREL, "Tamil", "M", True, True, True,
     "Line 1 operator"),
    ("EMP-024", "Lakshmi", "Venkatesan", "Quality Engineer", "Quality", "ALL", "SITE-CBE", KESTREL, "Tamil", "F", False, False, False,
     "Placed a quality hold on a batch of Model C brackets"),
    ("EMP-025", "Nirmala", "Joseph", "Safety Officer", "Safety", "ALL", "SITE-CBE", KESTREL, "Tamil", "F", False, False, False,
     "Audits handovers and near misses"),
    ("EMP-026", "Arjun", "Menon", "Shift Supervisor - Pune", "Production", "PUN-P1", "SITE-PUN", KESTREL, "Marathi", "M", True, True, True,
     "Pune plant - unrelated to tonight's story"),
    ("EMP-027", "Sanjay", "Deshpande", "Maintenance Lead - Pune", "Maintenance", "PUN-P1", "SITE-PUN", KESTREL, "Marathi", "M", True, True, True,
     "Pune plant - unrelated to tonight's story"),
    ("EMP-028", "Pooja", "Kulkarni", "Paint Operator", "Production", "PUN-P1", "SITE-PUN", KESTREL, "Marathi", "F", True, False, False,
     "Pune plant - unrelated to tonight's story"),
]


def _person(row):
    (emp, first, last, title, dept, line, site, employer, lang, gender,
     ot, night, transport, role) = row
    return {
        "emp_id": emp, "first": first, "last": last, "name": f"{first} {last}",
        "email": f"{first.lower()}.{last.lower()}@{PLANT['email_domain']}",
        "title": title, "department": dept, "home_line": line, "site": site,
        "employer": employer, "language": lang, "gender": gender,
        "overtime_consent": ot, "night_consent": night, "transport": transport,
        "demo_role": role,
    }


PEOPLE = [_person(r) for r in _PEOPLE]
BY_ID = {p["emp_id"]: p for p in PEOPLE}


def person(emp_id):
    return BY_ID[emp_id]


# emp_id, skill code, line, level, valid until (YYYY-MM)
SKILL_RECORDS = [
    ("EMP-011", "L3-CHANGEOVER", "CBE-L3", 4, "2027-04"),
    ("EMP-012", "L3-CHANGEOVER", "CBE-L3", 4, "2027-01"),
    ("EMP-020", "L3-CHANGEOVER", "CBE-L3", 3, "2027-06"),   # one assessment short of certified
    ("EMP-011", "L3-OPERATOR", "CBE-L3", 4, "2027-04"),
    ("EMP-012", "L3-OPERATOR", "CBE-L3", 4, "2027-01"),
    ("EMP-013", "L3-OPERATOR", "CBE-L3", 3, "2027-03"),
    ("EMP-014", "L3-OPERATOR", "CBE-L3", 3, "2027-02"),
    ("EMP-016", "L3-OPERATOR", "CBE-L3", 2, "2027-05"),
    ("EMP-017", "L3-OPERATOR", "CBE-L3", 3, "2027-03"),
    ("EMP-018", "L3-OPERATOR", "CBE-L3", 3, "2027-02"),
    ("EMP-019", "L3-OPERATOR", "CBE-L3", 2, "2026-12"),
    ("EMP-015", "L3-S4-PACKING", "CBE-L3", 3, "2027-01"),
    ("EMP-013", "L3-S4-PACKING", "CBE-L3", 3, "2027-03"),
    ("EMP-020", "L3-S4-PACKING", "CBE-L3", 3, "2027-06"),
    ("EMP-016", "L3-S4-PACKING", "CBE-L3", 1, "2027-05"),
    ("EMP-009", "POWER-ISOLATION", "ALL", 3, "2027-02"),
    ("EMP-010", "POWER-ISOLATION", "ALL", 4, "2027-08"),
    ("EMP-008", "MECH-REPAIR", "ALL", 4, "2027-07"),
    ("EMP-020", "L2-WELDING", "CBE-L2", 4, "2027-06"),
    ("EMP-021", "L2-WELDING", "CBE-L2", 3, "2027-01"),
    ("EMP-022", "L2-WELDING", "CBE-L2", 3, "2026-11"),
    ("EMP-023", "L1-MACHINING", "CBE-L1", 3, "2027-02"),
    ("EMP-028", "P1-PAINTING", "PUN-P1", 3, "2027-03"),
]
