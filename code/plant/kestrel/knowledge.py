"""Plant rulebook: the knowledge-base articles every agent grounds on.

Folder = which agent mostly reads it. Plain words throughout.
"""

KB_CATEGORY = "Kestrel Plant Operations"

KB = {
    "Shift handover": [
        ("Shift handover procedure",
         "Every shift ends with a handover between the outgoing and the incoming supervisor. "
         "A handover is complete only when the incoming supervisor has confirmed every item that needs confirmation - "
         "not when the outgoing supervisor leaves.<br><br>"
         "The handover must cover: every machine stop and whether it was fixed; every repair still open; every piece of "
         "planned work in the next shift; every quality hold; every absence and staffing gap; and every open shift risk.<br><br>"
         "'Quiet shift, nothing to report' is not accepted on a shift where any stop, open repair or planned work was recorded."),
        ("How to sort carryover items",
         "Items handed over are sorted into four groups, most important first.<br><br>"
         "<b>Group 1 - Repair still open.</b> A repair started but not finished. The machine must not be assumed safe. "
         "Needs confirmation from the incoming supervisor.<br>"
         "<b>Group 2 - Repeating problem.</b> The same fault more than once with no confirmed cause. Needs confirmation and a "
         "clear 'what to watch for' instruction.<br>"
         "<b>Group 3 - Planned work in the next shift.</b> Changeovers, planned checks, trial runs.<br>"
         "<b>Group 4 - For information.</b> Oil top-ups, bins, calibration reminders."),
        ("Shift risks - the six kinds and who must act",
         "A shift risk is two facts that are each fine on their own but dangerous together. Every shift risk is raised as "
         "its own ticket and must be confirmed by the incoming supervisor.<br><br>"
         "1. <b>Unfinished repair meets planned work</b> - an open repair and planned work touch the same machine or power circuit. "
         "Maintenance Lead decides.<br>"
         "2. <b>Missing skill for planned work</b> - the planned work needs a certified person and nobody on that shift is certified. "
         "Shift supervisor finds cover or the planner moves the work.<br>"
         "3. <b>Absent owner of unfinished job</b> - the person who must finish an open job will not be at work when it is due. "
         "Maintenance Lead reassigns it.<br>"
         "4. <b>Tired worker on risky task</b> - a power shutdown, restart or lock-out task is given to someone past the tiredness limit. "
         "Shift supervisor reassigns it.<br>"
         "5. <b>Roster breaks a labour rule</b> - hours, rest, overtime consent or night-shift consent rules are broken. HR fixes the roster.<br>"
         "6. <b>Quality hold meets production plan</b> - planned production uses a batch that Quality has put on hold. Quality decides."),
    ],
    "Line procedures": [
        ("Line 3 product changeover",
         "A product changeover stops the whole of Line 3. The safety door and emergency stop circuit is switched off and back on "
         "so the new product settings load, and tooling is changed at every station. It takes about 4 hours.<br><br>"
         "It must be led by a Level 4 certified changeover setter, and the power shutdown must be done by a Level 3 or higher electrician.<br><br>"
         "Never start a changeover while a repair on the safety door or emergency stop circuit is still open. "
         "A half-repaired safety sensor often does not come back after the power restart, so the line cannot start again, "
         "and people may be working next to a door that no longer protects them."),
        ("Safety door sensor trips on Line 3 - what to do",
         "If Line 3 stops with 'Station 4 safety door open' but the door is closed, the sensor is failing.<br><br>"
         "One trip: reset once and log a machine stop.<br>"
         "Two trips in a shift: raise a repair job - do not keep resetting.<br>"
         "Any trips across several days: raise a problem record so the pattern is visible."),
        ("How to report a machine stop",
         "Report every stop separately with: the line, the station, the machine, the time, the minutes lost and what you did. "
         "You can report by voice in your own language by calling the plant line. The system will read your report back to you "
         "before saving it. Two stops with the same cause are still two reports - that is how repeating faults get noticed."),
    ],
    "People and rosters": [
        ("Skill levels and who may lead a changeover",
         "Level 1 - Learning. Level 2 - Can work with help. Level 3 - Can work alone. "
         "Level 4 - Certified: can lead changeovers and train others.<br><br>"
         "Only Level 4 changeover setters may lead a Line 3 changeover. Only Level 3 or higher electricians may do a power shutdown."),
        ("Reporting an absence",
         "If you cannot come to work, call the plant line at least 2 hours before your shift. You can speak in Tamil, Hindi, "
         "Marathi, English or your own language. The system repeats your name, line, shift and reason back to you - say 'yes' "
         "to confirm. Your supervisor is told immediately."),
        ("Finding a replacement for an absent worker",
         "The replacement must hold the skill level the station needs, must have had at least 12 hours of rest, must not go past "
         "48 hours in 7 days, and must have agreed to overtime if it is overtime. Workers from other lines can be borrowed if their "
         "own line stays covered. A worker can always say no to an extra shift. The supervisor makes the final choice."),
        ("Working hours, rest, overtime and night shifts",
         "Plant rules (set by HR, reviewed every quarter):<br>"
         "- 8 hours is a normal shift; more is overtime.<br>"
         "- No more than 48 hours in any 7 days in a row.<br>"
         "- At least 12 hours of rest between two shifts.<br>"
         "- Overtime only with the worker's recorded consent.<br>"
         "- Women work the night shift only with their recorded consent and company transport arranged.<br>"
         "- One full day off every week."),
    ],
    "Safety and escalation": [
        ("Who to call at night",
         "Shift A runs 06:00-14:00, Shift B 14:00-22:00, Shift C 22:00-06:00.<br><br>"
         "At night the Maintenance Lead is on call from home and needs about 45 minutes to reach the plant. "
         "So an open repair handed into the night shift is more dangerous than the same repair handed into a day shift, "
         "and the handover must say so. Any line stop over 30 minutes must be reported to the Plant Head."),
        ("Risky tasks - power shutdown, restart and lock-out",
         "Switching a line's power off and on, and locking out a machine so nobody can start it, are risky tasks.<br><br>"
         "They must not be given to anyone on their 4th or later night shift in a row, or to anyone who has already worked more than "
         "10 hours that day. The shift supervisor must reassign the task if this happens."),
    ],
}
