"""Everything that happened, is happening, or is planned.

Three eras:
  history  - the 13 days before tonight (closed, gives the plant a past)
  tonight  - Shift B of day D, which hands over to Shift C at 22:00
  planned  - changes scheduled for tonight and the next few days

Collisions are NOT here. The engine derives them from these facts.
"""

# ---------------------------------------------------------------- categories
# (category, sub-category) pairs, created in Freshservice's ticket form
CATEGORIES = {
    "Production": ["Machine stop", "Slow running"],
    "Maintenance": ["Repair job", "Monitoring"],
    "Quality": ["Quality hold", "Defect found"],
    "Safety": ["Near miss", "Unsafe condition"],
    "Workforce": ["Absence", "Leave", "Staffing gap"],
    "Shift Handover": ["Handover"],
    "Housekeeping and Facilities": ["Housekeeping", "Facilities"],
    "Shift Risk": [
        "Unfinished repair meets planned work",
        "Missing skill for planned work",
        "Absent owner of unfinished job",
        "Tired worker on risky task",
        "Roster breaks a labour rule",
        "Quality hold meets production plan",
    ],
}

KIND_PREFIX = {
    "stop": "STOP", "repair": "REPAIR", "monitor": "WATCH", "quality": "QUAL",
    "near_miss": "SAFE", "absence": "ABS", "leave": "LEAVE", "handover": "HND",
    "housekeeping": "HOUSE", "facility": "FAC",
}
KIND_CATEGORY = {
    "stop": ("Production", "Machine stop"),
    "repair": ("Maintenance", "Repair job"),
    "monitor": ("Maintenance", "Monitoring"),
    "quality": ("Quality", "Quality hold"),
    "near_miss": ("Safety", "Near miss"),
    "absence": ("Workforce", "Absence"),
    "leave": ("Workforce", "Leave"),
    "handover": ("Shift Handover", "Handover"),
    "housekeeping": ("Housekeeping and Facilities", "Housekeeping"),
    "facility": ("Housekeeping and Facilities", "Facilities"),
}


def ev(day, time, shift, line, kind, title, happened, done, state, reported_by,
       equipment=None, owner=None, downtime=0, open_=False, priority=1, story="background", batch=""):
    return dict(day=day, time=time, shift=shift, line=line, kind=kind, title=title,
                happened=happened, done=done, state=state, reported_by=reported_by,
                equipment=equipment, owner=owner, downtime=downtime, open=open_,
                priority=priority, story=story, batch=batch)


# ---------------------------------------------------------------- tonight
# Shift B of day D (14:00-22:00). Times are shift clock times.
TONIGHT = [
    ev(0, "14:20", "B", "CBE-L3", "housekeeping", "Machine oil topped up at the pressing machine",
       "Routine check found the pressing machine oil below the minimum mark.",
       "Topped up from the oil store.", "Done. No stop.", "EMP-013", "EQ-L3-S2-PRESS"),
    ev(0, "15:05", "B", "CBE-L2", "stop", "Welding robot A stopped - welding gas cylinder empty",
       "Welding robot A stopped mid-job. The shielding gas cylinder had run empty.",
       "Cylinder swapped from stores and the robot restarted.", "Running normally since 15:22.",
       "EMP-021", "EQ-L2-S1-WELDER-A", downtime=17, priority=2),
    ev(0, "16:20", "B", "CBE-L3", "stop", "Machine stop - safety door sensor tripped at Station 4",
       "Line 3 stopped without warning. The screen said the Station 4 safety door was open, but the door was closed.",
       "Door opened and closed again, fault cleared, line restarted at 16:32.",
       "Running, but the cause is not known.", "EMP-013", "EQ-L3-S4-DOOR",
       downtime=12, priority=2, story="main"),
    ev(0, "17:10", "B", "CBE-L1", "facility", "Staff entry badge reader at Gate 4 not working",
       "Workers could not badge in at Gate 4.", "Plant IT restarted the reader remotely.",
       "Working since 17:25. No production impact.", "EMP-023"),
    ev(0, "18:00", "B", "CBE-L3", "monitor", "Torque tool due for calibration in 6 days",
       "Automatic reminder: the torque tool at Station 3 is due for its calibration check.",
       "Not booked yet - needs a slot with Quality.", "Open, informational.", "EMP-013",
       "EQ-L3-S3-SCREW", open_=True),
    ev(0, "18:40", "B", "CBE-L2", "stop", "Pallet stuck on Line 2 conveyor",
       "A pallet turned sideways on the conveyor and jammed it.",
       "Pallet straightened by hand, conveyor restarted at 18:49.", "Done.", "EMP-021",
       "EQ-L2-CONVEYOR", downtime=9),
    ev(0, "19:45", "B", "CBE-L3", "stop", "Machine stop again - same safety door sensor tripped",
       "Second stop this shift with the same message. The Station 4 door was closed and nobody had touched it. "
       "Reset had to be tried twice before the line would start. Reported by a different operator from the 16:20 stop.",
       "Line restarted at 20:03.", "Running, but the sensor is clearly failing.", "EMP-014",
       "EQ-L3-S4-DOOR", downtime=18, priority=3, story="main"),
    ev(0, "20:10", "B", "CBE-L3", "repair", "Repair job - replace the Station 4 safety door sensor",
       "Raised after the second stop. The safety door sensor is failing and must be replaced.",
       "Suresh Babu opened the door panel and started removing the old sensor. The new sensor has not been fitted. "
       "Work stopped at the end of the shift with the panel open and the old sensor half removed.",
       "OPEN. The safety door is NOT in a known safe state. Plan: Suresh Babu finishes the repair tomorrow on Shift B from 14:00.",
       "EMP-008", "EQ-L3-S4-DOOR", owner="EMP-008", open_=True, priority=3, story="main"),
    ev(0, "20:55", "B", "CBE-L3", "housekeeping", "Reject bin at Station 4 nearly full",
       "Reject bin at about 80 percent.", "Not emptied yet.", "Open - empty before the end of next shift.",
       "EMP-014", "EQ-L3-S4-DOOR", open_=True),
    ev(0, "21:10", "B", "CBE-L1", "monitor", "Line 1 control panel backup battery (UPS) running low",
       "After a short power blip the control panel backup battery showed 20 percent charge and a 'replace battery' warning.",
       "New battery ordered from stores, expected tomorrow.", "Open - Line 1 is running normally on main power.",
       "EMP-023", "EQ-L1-UPS", open_=True, priority=2),
    ev(0, "21:30", "B", "CBE-L1", "monitor", "Air pressure dropped twice on Line 1",
       "Compressed air pressure dropped briefly two times and came back on its own.",
       "Flagged for watching - may be the air compressor cycling.", "Open - no stop so far.",
       "EMP-023", "EQ-L1-COMPRESSOR", open_=True, priority=2),
    ev(0, "21:50", "B", "CBE-L3", "monitor", "Knocking noise from the Line 3 conveyor belt motor",
       "An operator heard a knocking sound from the conveyor motor near the end of the shift.",
       "Not checked - reported with no time left in the shift.", "Open - no stop, no fault message.",
       "EMP-014", "EQ-L3-CONVEYOR", open_=True, priority=2),
]

# ---------------------------------------------------------------- history
def _h(day, time, shift, line, kind, title, happened, done, reported_by, equipment=None,
       downtime=0, priority=1):
    return ev(day, time, shift, line, kind, title, happened, done, "Closed.", reported_by,
              equipment, downtime=downtime, priority=priority)


HISTORY = [
    # Line 3 safety door sensor - the pattern nobody joined up
    _h(-13, "10:40", "A", "CBE-L3", "stop", "Machine stop - safety door sensor tripped at Station 4",
       "Line stopped, screen said the Station 4 door was open. Door was closed.", "Door reset, line restarted.",
       "EMP-018", "EQ-L3-S4-DOOR", 9, 2),
    _h(-9, "03:15", "C", "CBE-L3", "stop", "Machine stop - safety door sensor tripped at Station 4",
       "Same message as last week. Door closed.", "Door reset, line restarted.", "EMP-017", "EQ-L3-S4-DOOR", 7, 2),
    _h(-6, "17:30", "B", "CBE-L3", "stop", "Machine stop - safety door sensor tripped at Station 4",
       "Third time this month. Operator says nobody touched the door.", "Door reset, line restarted.",
       "EMP-014", "EQ-L3-S4-DOOR", 11, 2),
    _h(-3, "23:50", "C", "CBE-L3", "stop", "Machine stop - safety door sensor tripped at Station 4",
       "Needed two resets. Told maintenance by word of mouth, no repair job raised.", "Door reset twice, line restarted.",
       "EMP-017", "EQ-L3-S4-DOOR", 14, 2),
    # Line 2 welding wire - a problem that got solved
    _h(-12, "15:40", "B", "CBE-L2", "stop", "Welding robot A stopped - welding wire tangled",
       "Wire tangled at the feeder.", "Re-threaded.", "EMP-021", "EQ-L2-S1-WELDER-A", 15, 2),
    _h(-10, "01:20", "C", "CBE-L2", "stop", "Welding robot B stopped - welding wire tangled",
       "Wire tangled at the feeder.", "Re-threaded.", "EMP-022", "EQ-L2-S2-WELDER-B", 21, 2),
    _h(-8, "09:05", "A", "CBE-L2", "stop", "Welding robot A stopped - welding wire tangled",
       "Third tangle in five days.", "Re-threaded. New wire feeder ordered.", "EMP-021", "EQ-L2-S1-WELDER-A", 18, 2),
    _h(-7, "11:00", "A", "CBE-L2", "repair", "Repair job - fit new wire feeders on both welding robots",
       "New wire feeders arrived.", "Fitted on robots A and B, test welds passed.", "EMP-008", "EQ-L2-S1-WELDER-A"),
    # Line 2 conveyor pallets
    _h(-11, "19:10", "B", "CBE-L2", "stop", "Pallet stuck on Line 2 conveyor", "Pallet jammed.", "Cleared by hand.",
       "EMP-021", "EQ-L2-CONVEYOR", 8),
    _h(-5, "04:30", "C", "CBE-L2", "stop", "Pallet stuck on Line 2 conveyor", "Pallet jammed.", "Cleared by hand.",
       "EMP-022", "EQ-L2-CONVEYOR", 6),
    # Line 1 air, blades, battery
    _h(-12, "22:40", "C", "CBE-L1", "monitor", "Air pressure dropped on Line 1", "Brief pressure drop, recovered.",
       "Watched for the rest of the shift.", "EMP-023", "EQ-L1-COMPRESSOR"),
    _h(-7, "16:15", "B", "CBE-L1", "monitor", "Air pressure dropped on Line 1", "Brief pressure drop, recovered.",
       "Watched for the rest of the shift.", "EMP-023", "EQ-L1-COMPRESSOR"),
    _h(-4, "18:50", "B", "CBE-L1", "monitor", "Air pressure dropped on Line 1", "Two drops in one hour.",
       "Compressor filter cleaned.", "EMP-023", "EQ-L1-COMPRESSOR"),
    _h(-10, "14:30", "B", "CBE-L1", "repair", "Repair job - cutting blade worn out, replaced",
       "Cut edges were rough.", "Blade replaced.", "EMP-023", "EQ-L1-S1-CUTTER", 25),
    _h(-3, "15:10", "B", "CBE-L1", "repair", "Repair job - cutting blade worn out, replaced",
       "Cut edges were rough.", "Blade replaced.", "EMP-023", "EQ-L1-S1-CUTTER", 22),
    _h(-6, "20:05", "B", "CBE-L1", "monitor", "Line 1 control panel backup battery (UPS) warning",
       "Backup battery warning light came on for a few minutes.", "Battery health checked, still usable.",
       "EMP-023", "EQ-L1-UPS"),
    # Forklift battery
    _h(-9, "07:20", "A", "CBE-L2", "facility", "Forklift 2 battery flat at start of shift",
       "Forklift 2 would not start - battery was not charged overnight.", "Charged for an hour, spare forklift used.",
       "EMP-021", "EQ-FORKLIFT-02"),
    _h(-2, "06:40", "A", "CBE-L2", "facility", "Forklift 2 battery flat again - charger faulty",
       "Battery flat again. The charger light was off.", "Charger replaced.", "EMP-021", "EQ-FORKLIFT-02"),
    # Line 3 other
    _h(-11, "12:15", "A", "CBE-L3", "repair", "Repair job - small oil leak at the pressing machine",
       "Oil drops under the press.", "Hose clamp tightened, floor cleaned.", "EMP-008", "EQ-L3-S2-PRESS", 20),
    _h(-8, "21:00", "B", "CBE-L3", "stop", "Line 3 conveyor belt slipping", "Belt slipping under load.",
       "Belt tension adjusted.", "EMP-013", "EQ-L3-CONVEYOR", 13),
    _h(-5, "10:10", "A", "CBE-L3", "stop", "Screw fitting station jammed", "Screw feeder jammed.", "Cleared and restarted.",
       "EMP-019", "EQ-L3-S3-SCREW", 6),
    _h(-1, "02:25", "C", "CBE-L3", "stop", "Screw fitting station jammed", "Screw feeder jammed.", "Cleared and restarted.",
       "EMP-017", "EQ-L3-S3-SCREW", 5),
    # Pune - unrelated
    _h(-10, "11:30", "A", "PUN-P1", "stop", "Drying oven temperature alarm", "Oven ran hot.", "Thermostat reset.",
       "EMP-028", "EQ-P1-OVEN", 30, 2),
    _h(-4, "13:10", "A", "PUN-P1", "stop", "Drying oven temperature alarm", "Oven ran hot again.", "Fan belt replaced.",
       "EMP-028", "EQ-P1-OVEN", 40, 2),
    _h(-6, "09:00", "A", "PUN-P1", "repair", "Repair job - paint booth filter clogged", "Poor airflow in the booth.",
       "Filter cleaned; replacement planned.", "EMP-028", "EQ-P1-BOOTH", 15),
    # Housekeeping
    _h(-12, "14:10", "B", "CBE-L3", "housekeeping", "Machine oil topped up at the pressing machine", "Oil low.",
       "Topped up.", "EMP-013", "EQ-L3-S2-PRESS"),
    _h(-7, "14:15", "B", "CBE-L3", "housekeeping", "Reject bin at Station 4 full", "Bin full.", "Emptied.",
       "EMP-014", "EQ-L3-S4-DOOR"),
    _h(-2, "06:30", "A", "CBE-L2", "housekeeping", "Welding fume filter changed", "Scheduled filter change.", "Done.",
       "EMP-021", "EQ-L2-S1-WELDER-A"),
    # Safety
    _h(-8, "11:45", "A", "CBE-L2", "near_miss", "Near miss - forklift almost hit a pallet stack",
       "Forklift turned into the Line 2 walkway and nearly hit a stacked pallet.",
       "Walkway lines repainted, drivers briefed.", "EMP-025", "EQ-FORKLIFT-02"),
    _h(-4, "19:20", "B", "CBE-L3", "near_miss", "Near miss - oil on the floor near the pressing machine",
       "An operator slipped on oil but did not fall.", "Floor cleaned, drip tray fitted.", "EMP-025",
       "EQ-L3-S2-PRESS"),
    # Quality - one released, one still on hold (feeds the quality-hold-meets-plan check)
    _h(-9, "13:00", "A", "CBE-L3", "quality", "Quality hold - batch MB-09 Model B housings (scratches)",
       "Scratches found on housings from batch MB-09.", "Sorted and released the next day.", "EMP-024"),
]

QUALITY_HOLD_OPEN = ev(
    -1, "16:30", "B", "CBE-L3", "quality",
    "Quality hold - batch MC-17 Model C bracket parts (holes in the wrong place)",
    "Incoming inspection found the mounting holes on batch MC-17 of Model C bracket parts are 2 mm off.",
    "Batch tagged red and moved to the hold area. Supplier informed.",
    "ON HOLD - do not use batch MC-17 until Quality releases it.", "EMP-024",
    open_=True, priority=3, story="main", batch="MC-17")

# ---------------------------------------------------------------- workforce
ABSENCES = [
    # (day, shift, emp, how reported, reason, era)
    (-11, "C", "EMP-017", "Phone call to the plant line in Tamil", "Fever", "history"),
    (-8, "C", "EMP-022", "Phone call to the plant line in Hindi", "Family emergency", "history"),
    (-6, "A", "EMP-018", "Phone call to the plant line in Tamil", "Child unwell", "history"),
    (-3, "B", "EMP-016", "Message to the supervisor", "Bus strike, could not travel", "history"),
    (0, "C", "EMP-015", "Phone call to the plant line in Hindi at 20:30", "Fever since the afternoon", "tonight"),
]

LEAVES = [
    # (leave day offset, emp, reason, approved by, requested on offset, status)
    (1, "EMP-008", "Family function", "EMP-007", -3, "Approved"),
    (2, "EMP-018", "Personal work", "EMP-004", -5, "Approved"),
    (5, "EMP-012", "Festival at home town", "EMP-004", -1, "Waiting for approval"),
]

# ---------------------------------------------------------------- changes
# Planned work. circuit and skill fields are what the engine joins on.
# day = SHIFT DATE. A Shift C job at 02:00 with day=0 runs at 02:00 on D+1.
CHANGES = [
    dict(rid_suffix="CHANGEOVER", day=0, start="02:00", hours=4, shift="C", line="CBE-L3",
         title="Line 3 product changeover - switch from Model B to Model C brackets",
         what=("Line 3 moves from making Model B brackets to Model C brackets. The whole line is stopped, "
               "the safety door and emergency stop circuit is switched off and back on so the new product settings load, "
               "and tooling is changed at every station."),
         circuit="CIR-L3-SAFETY", skill="L3-CHANGEOVER", level=4, risk="Power shutdown and restart",
         lead="EMP-011", task_owner="EMP-009", requester="EMP-002", risk_level=2, story="main"),
    dict(rid_suffix="PRODUCTION-RUN", day=1, start="06:00", hours=8, shift="A", line="CBE-L3",
         title="Line 3 production run - Model C brackets using parts batch MC-17",
         what="First full production shift of Model C brackets after the changeover. Uses bracket parts from batch MC-17.",
         circuit="", skill="L3-OPERATOR", level=2, risk="Normal production", lead="EMP-004",
         task_owner="EMP-004", requester="EMP-002", risk_level=1, story="main", batch="MC-17"),
    dict(rid_suffix="GRINDER-CHECK", day=1, start="10:00", hours=2, shift="A", line="CBE-L2",
         title="Line 2 planned check - grinding machine",
         what="Routine two-hour check of the grinding machine. Line 2 keeps running on the welding stations.",
         circuit="CIR-L2-MAIN", skill="POWER-ISOLATION", level=3, risk="Power shutdown and restart",
         lead="EMP-010", task_owner="EMP-010", requester="EMP-002", risk_level=1, story="background"),
    dict(rid_suffix="COMPRESSOR-SERVICE", day=2, start="14:00", hours=3, shift="B", line="CBE-L1",
         title="Line 1 air compressor service",
         what="Service the air compressor that has been dropping pressure.",
         circuit="CIR-L1-AIR", skill="POWER-ISOLATION", level=3, risk="Power shutdown and restart",
         lead="EMP-010", task_owner="EMP-010", requester="EMP-002", risk_level=1, story="background"),
    dict(rid_suffix="BOOTH-FILTER", day=3, start="09:00", hours=2, shift="A", line="PUN-P1",
         title="Pune Line P1 paint booth filter replacement",
         what="Replace the paint booth filter.", circuit="CIR-P1-MAIN", skill="P1-PAINTING", level=2,
         risk="Normal production", lead="EMP-027", task_owner="EMP-027", requester="EMP-026",
         risk_level=1, story="background"),
    # history - completed changeovers, the plant's normal rhythm
    dict(rid_suffix="CHANGEOVER", day=-6, start="02:00", hours=4, shift="C", line="CBE-L3",
         title="Line 3 product changeover - switch from Model A to Model B brackets",
         what="Completed on time. Ravi Kumar led, Manoj Kumar did the power shutdown.",
         circuit="CIR-L3-SAFETY", skill="L3-CHANGEOVER", level=4, risk="Power shutdown and restart",
         lead="EMP-011", task_owner="EMP-009", requester="EMP-002", risk_level=2, story="history", done=True),
    dict(rid_suffix="CHANGEOVER", day=-11, start="02:00", hours=4, shift="C", line="CBE-L3",
         title="Line 3 product changeover - switch from Model C to Model A brackets",
         what="Completed. Karthik Selvam led.", circuit="CIR-L3-SAFETY", skill="L3-CHANGEOVER", level=4,
         risk="Power shutdown and restart", lead="EMP-012", task_owner="EMP-010", requester="EMP-002",
         risk_level=2, story="history", done=True),
]

# ---------------------------------------------------------------- problems
PROBLEMS = [
    dict(rid="PRB-L3-DOOR-SENSOR", line="CBE-L3", equipment="EQ-L3-S4-DOOR", open=True, priority=3,
         title="Line 3 Station 4 safety door sensor keeps tripping",
         what=("The Station 4 safety door sensor has stopped Line 3 six times in two weeks, even with the door closed. "
               "Each stop was cleared by a reset and logged as a separate event, so the pattern was missed."),
         known="Sensor is failing. Replacement started on the evening of day D and is not finished.",
         links="STOP-L3 stops on D-13, D-9, D-6, D-3 and two stops tonight (16:20, 19:45)"),
    dict(rid="PRB-L1-AIR-PRESSURE", line="CBE-L1", equipment="EQ-L1-COMPRESSOR", open=True, priority=2,
         title="Line 1 compressed air pressure keeps dropping",
         what="Air pressure on Line 1 dropped briefly on four days. No line stop so far.",
         known="Likely the air compressor. Service is planned.", links="WATCH-L1 events on D-12, D-7, D-4 and tonight"),
    dict(rid="PRB-L2-WELD-WIRE", line="CBE-L2", equipment="EQ-L2-S1-WELDER-A", open=False, priority=2,
         title="Line 2 welding wire kept tangling",
         what="Welding wire tangled three times in five days on both robots.",
         known="Fixed on D-7 by fitting new wire feeders. No tangles since.", links="STOP-L2 on D-12, D-10, D-8"),
]
