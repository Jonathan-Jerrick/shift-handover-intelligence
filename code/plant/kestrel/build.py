"""Turns the plant spec into a flat, ordered list of records to load.

Output is neutral (not Freshservice-shaped): the seeder maps it onto the API,
and the catalogue prints it. Same input -> same records, every time.
"""
from html import escape

from . import master, people, roster, events, knowledge
from .clock import Clock, SHIFTS, NEXT_SHIFT

SHORT = {"CBE-L1": "L1", "CBE-L2": "L2", "CBE-L3": "L3", "PUN-P1": "P1", "ALL": "ALL"}
LINE_NAME = {l["id"]: l["name"] for l in master.LINES}
LINE_NAME["ALL"] = "All Coimbatore lines"


def _name(emp):
    p = people.person(emp)
    return f"{p['name']} ({emp})"


def _card(rows):
    cells = "".join(
        f"<tr><td style='padding:2px 12px 2px 0;color:#667'><b>{escape(k)}</b></td><td>{escape(str(v))}</td></tr>"
        for k, v in rows if v not in (None, "", 0) or k == "Minutes lost")
    return f"<table>{cells}</table>"


def _sections(pairs):
    return "".join(f"<p><b>{escape(h)}</b><br>{escape(t)}</p>" for h, t in pairs if t)


FOOTER = "<p style='color:#889'>Kestrel demo plant - seeded record. Record IDs are stable across re-seeds.</p>"


class Plan:
    def __init__(self, clock: Clock):
        self.c = clock
        self.records = []

    def add(self, section, rid, **kw):
        kw.update(section=section, rid=rid)
        self.records.append(kw)

    def tags(self, line=None, shift=None, day=None, kind=None, era=None, story=None):
        t = ["kestrel"]
        if line:
            t.append(f"line-{SHORT[line].lower()}")
        if shift:
            t.append(f"shift-{shift.lower()}")
        if day is not None:
            t.append(f"date-{self.c.iso(self.c.day(day))}")
        if kind:
            t.append(f"kind-{kind}")
        if era:
            t.append(f"era-{era}")
        if story:
            t.append(f"story-{story}")
        return t

    def subject(self, line, day, shift, time, title):
        head = f"{SHORT[line]} | {self.c.label(self.c.day(day))} | Shift {shift}"
        if time:
            head += f" | {time}"
        return f"[{head}] {title}"


def build(anchor):
    c = Clock(anchor)
    P = Plan(c)

    # 1. organisation --------------------------------------------------
    for name, desc in master.DEPARTMENTS:
        P.add("departments", f"DEPT-{name.upper().replace(' ', '-')}", name=name, description=desc)
    for s in master.SITES:
        P.add("locations", s["id"], name=s["name"], parent=None, address=s["address"])
    for l in master.LINES:
        P.add("locations", l["id"], name=f"{l['id']} {l['name']}", parent=l["site"], address="")

    # 2. people --------------------------------------------------------
    for p in people.PEOPLE:
        P.add("requesters", p["emp_id"], person=p)

    # 3. master data tables (custom objects) ----------------------------
    circ = {x["id"]: x["name"] for x in master.CIRCUITS}
    for eq_id, line, station, name, cir in master.EQUIPMENT:
        P.add("obj:Plant Equipment", eq_id, data={
            "Equipment ID": eq_id, "Machine": name, "Line": line, "Station": station,
            "Power circuit ID": cir, "Power circuit": circ[cir]})
    for code, name, start, end, cover in master.SHIFT_CALENDAR:
        P.add("obj:Shift Calendar", code, data={
            "Shift code": code, "Shift name": name, "Starts": start, "Ends": end, "Maintenance cover": cover})
    for rid, rule, val, unit, plain in master.WORK_RULES:
        P.add("obj:Work Rules", rid, data={
            "Rule ID": rid, "Rule": rule, "Limit": val, "Unit": unit, "Plain explanation": plain})
    for rid, line, role, skill, lvl, head, note in master.STATION_REQUIREMENTS:
        P.add("obj:Station Requirements", rid, data={
            "Requirement ID": rid, "Line": line, "Role": role,
            "Skill needed": master.SKILLS.get(skill, "Supervisor") if skill else "Supervisor",
            "Skill code": skill or "", "Minimum level": lvl or 0, "People per shift": head, "Note": note})
    for emp, skill, line, lvl, until in people.SKILL_RECORDS:
        rid = f"SKL-{emp}-{skill}"
        P.add("obj:Worker Skills", rid, data={
            "Skill record ID": rid, "Employee ID": emp, "Worker": people.person(emp)["name"],
            "Skill code": skill, "Skill": master.SKILLS[skill], "Line": line, "Level": lvl,
            "Level meaning": master.SKILL_LEVELS[lvl], "Valid until": until})
    for emp, day, shift, line, role, hours, status in sorted(roster.roster_rows(), key=lambda r: (r[1], "ABC".index(r[2]), r[0])):
        d = c.day(day)
        rid = f"RST-{c.compact(d)}-{shift}-{emp}"
        P.add("obj:Shift Roster", rid, data={
            "Roster ID": rid, "Date": c.iso(d), "Shift": shift, "Line": line, "Employee ID": emp,
            "Worker": people.person(emp)["name"], "Role": role, "Planned hours": hours, "Status": status})

    # 4. knowledge base -----------------------------------------------
    for folder, arts in knowledge.KB.items():
        for i, (title, body) in enumerate(arts, 1):
            P.add("kb", f"KB-{folder[:4].upper()}-{i:02d}", folder=folder, title=title, body=body)

    # 5. problems (before tickets so tickets can mention them) ----------
    for pr in events.PROBLEMS:
        eq = master.equipment(pr["equipment"])
        desc = _card([("Record ID", pr["rid"]), ("Line", f"{pr['line']} {LINE_NAME[pr['line']]}"),
                      ("Machine", f"{eq['name']} ({eq['id']})"), ("Power circuit", eq["circuit"])]) + _sections([
            ("What keeps happening", pr["what"]), ("What we know", pr["known"]),
            ("Linked events", pr["links"])]) + FOOTER
        P.add("problems", pr["rid"], subject=f"[{SHORT[pr['line']]} | Problem] {pr['title']}",
              description=desc, open=pr["open"], priority=pr["priority"],
              fields={"Record ID": pr["rid"], "Line": pr["line"], "Machine ID": eq["id"]},
              tags=P.tags(pr["line"], kind="problem", era="history" if not pr["open"] else "tonight"))

    # 6. tickets: history, tonight, quality hold, workforce -------------
    def add_event(e, era):
        d = c.day(e["day"])
        pre = events.KIND_PREFIX[e["kind"]]
        rid = f"{pre}-{SHORT[e['line']]}-{c.compact(d)}-{e['time'].replace(':', '')}"
        eq = master.equipment(e["equipment"]) if e["equipment"] else None
        cat, sub = events.KIND_CATEGORY[e["kind"]]
        card = _card([
            ("Record ID", rid), ("Line", f"{e['line']} {LINE_NAME[e['line']]}"),
            ("Station", eq["station"] if eq else ""), ("Machine", f"{eq['name']} ({eq['id']})" if eq else ""),
            ("Power circuit", eq["circuit"] if eq else ""),
            ("Shift", SHIFTS[e["shift"]]["name"]), ("Shift date", c.label(d)), ("Time", e["time"]),
            ("Reported by", _name(e["reported_by"])), ("Owner", _name(e["owner"]) if e["owner"] else ""),
            ("Minutes lost", e["downtime"]), ("Parts batch", e.get("batch", ""))])
        desc = card + _sections([("What happened", e["happened"]), ("What was done", e["done"]),
                                 ("Current state", e["state"])]) + FOOTER
        P.add("tickets", rid, subject=P.subject(e["line"], e["day"], e["shift"], e["time"], e["title"]),
              description=desc, category=cat, sub_category=sub, open=e["open"], priority=e["priority"],
              requester=e["reported_by"],
              fields={"Record ID": rid, "Line": e["line"], "Shift": e["shift"], "Shift date": c.iso(d),
                      "Station": eq["station"] if eq else "", "Machine ID": eq["id"] if eq else "",
                      "Power circuit ID": eq["circuit"] if eq else "",
                      "Owner employee ID": e["owner"] or "", "Reported by employee ID": e["reported_by"],
                      "Minutes lost": e["downtime"], "Parts batch": e.get("batch", "")},
              tags=P.tags(e["line"], e["shift"], e["day"], e["kind"], era, e["story"]))

    for e in sorted(events.HISTORY, key=lambda x: (x["day"], x["time"])):
        add_event(e, "history")
    add_event(events.QUALITY_HOLD_OPEN, "history")
    for e in events.TONIGHT:
        add_event(e, "tonight")

    for day, shift, emp, how, reason, era in events.ABSENCES:
        d = c.day(day)
        p = people.person(emp)
        rid = f"ABS-{emp}-{c.compact(d)}-{shift}"
        line = p["home_line"]
        desc = _card([("Record ID", rid), ("Worker", _name(emp)), ("Employer", p["employer"]),
                      ("Line", f"{line} {LINE_NAME[line]}"), ("Shift", SHIFTS[shift]["name"]),
                      ("Shift date", c.label(d)), ("Reported by", how)]) + _sections([
            ("Reason given", reason),
            ("Current state", "Absence confirmed after read-back." + (" Station needs cover tonight." if era == "tonight" else " Covered at the time."))]) + FOOTER
        P.add("tickets", rid, subject=P.subject(line, day, shift, None, f"Absence - {p['name']} will not come to work"),
              description=desc, category="Workforce", sub_category="Absence", open=(era == "tonight"),
              priority=2, requester=emp,
              fields={"Record ID": rid, "Line": line, "Shift": shift, "Shift date": c.iso(d),
                      "Owner employee ID": emp, "Reported by employee ID": emp},
              tags=P.tags(line, shift, day, "absence", era, "main" if era == "tonight" else "background"))

    for day, emp, reason, approver, req_day, status in events.LEAVES:
        d = c.day(day)
        p = people.person(emp)
        rid = f"LEAVE-{emp}-{c.compact(d)}"
        line = p["home_line"] if p["home_line"] != "ALL" else "CBE-L3"
        desc = _card([("Record ID", rid), ("Worker", _name(emp)), ("Leave date", c.label(d)),
                      ("Requested on", c.label(c.day(req_day))), ("Approver", _name(approver)),
                      ("Status", status)]) + _sections([("Reason", reason)]) + FOOTER
        P.add("tickets", rid, subject=f"[{SHORT[line]} | {c.label(d)} | Leave] {p['name']} - {status.lower()}",
              description=desc, category="Workforce", sub_category="Leave", open=(status != "Approved"),
              priority=1, requester=emp,
              fields={"Record ID": rid, "Line": line, "Shift date": c.iso(d), "Owner employee ID": emp,
                      "Reported by employee ID": emp},
              tags=P.tags(line, None, day, "leave", "planned", "main" if emp == "EMP-008" else "background"))

    # 7. handover history for Line 3 (closed, acknowledged) -------------
    sup = {"A": "EMP-004", "B": "EMP-005", "C": "EMP-006"}
    notes = {
        (-3, "C"): "Door sensor tripped at 23:50, cleared after two resets. Watch Station 4.",
        (-2, "A"): "Door sensor trip from last night passed on. No repair job raised yet.",
        (-1, "B"): "Quality hold on batch MC-17 Model C parts - keep them in the hold area.",
        (-1, "C"): "Screw station jammed at 02:25, cleared.",
    }
    boundaries = []
    for day in range(-4, 1):
        for frm in ("A", "B", "C"):
            if day == 0 and frm != "A":
                continue  # tonight's B->C handover is created live by the Handover Agent
            boundaries.append((day, frm))
    for day, frm in boundaries:
        to = NEXT_SHIFT[frm]
        d = c.day(day)
        rid = f"HND-L3-{c.compact(d)}-{frm}{to}"
        summary = notes.get((day, frm), "Normal shift. No repairs left open, no planned work in the next shift.")
        ack_time = {"A": "14:06", "B": "22:05", "C": "06:04"}[frm]
        desc = _card([("Record ID", rid), ("Line", "CBE-L3 Line 3 - Assembly and Packing"),
                      ("From", f"{SHIFTS[frm]['name']} - {_name(sup[frm])}"),
                      ("To", f"{SHIFTS[to]['name']} - {_name(sup[to])}"), ("Shift date", c.label(d))]) + _sections([
            ("Carryover items", summary),
            ("Confirmation", f"All items confirmed by {people.person(sup[to])['name']} at {ack_time}.")]) + FOOTER
        P.add("tickets", rid, subject=P.subject("CBE-L3", day, f"{frm} to {to}", None, "Shift handover"),
              description=desc, category="Shift Handover", sub_category="Handover", open=False, priority=1,
              requester=sup[frm],
              fields={"Record ID": rid, "Line": "CBE-L3", "Shift": frm, "Shift date": c.iso(d),
                      "Owner employee ID": sup[to], "Reported by employee ID": sup[frm]},
              tags=P.tags("CBE-L3", frm, day, "handover", "history", "background"))

    # 8. changes -------------------------------------------------------
    for ch in events.CHANGES:
        d = c.day(ch["day"])
        rid = f"CHG-{SHORT[ch['line']]}-{c.compact(d)}-{ch['start'].replace(':', '')}-{ch['rid_suffix']}"
        start = c.on_shift(ch["day"], ch["shift"], ch["start"])
        from datetime import timedelta
        end = start + timedelta(hours=ch["hours"])
        card = _card([
            ("Record ID", rid), ("Line", f"{ch['line']} {LINE_NAME[ch['line']]}"),
            ("Window", f"{start.strftime('%a %d %b %H:%M')} for {ch['hours']} hours ({SHIFTS[ch['shift']]['name']} of {c.label(d)})"),
            ("Power circuit affected", ch["circuit"] or "None"), ("Risk type", ch["risk"]),
            ("Skill needed", f"{master.SKILLS[ch['skill']]} - level {ch['level']} or higher"),
            ("Lead", _name(ch["lead"])), ("Power shutdown / task owner", _name(ch["task_owner"])),
            ("Parts batch", ch.get("batch", ""))])
        desc = card + _sections([("What will be done", ch["what"])]) + FOOTER
        P.add("changes", rid, subject=P.subject(ch["line"], ch["day"], ch["shift"], ch["start"], ch["title"]),
              description=desc, start=start, end=end, done=ch.get("done", False), risk=ch["risk_level"],
              requester=ch["requester"],
              fields={"Record ID": rid, "Line": ch["line"], "Power circuit ID": ch["circuit"],
                      "Skill code needed": ch["skill"], "Skill level needed": ch["level"],
                      "Risk type": ch["risk"], "Lead employee ID": ch["lead"],
                      "Task owner employee ID": ch["task_owner"], "Parts batch": ch.get("batch", "")},
              tags=P.tags(ch["line"], ch["shift"], ch["day"], "change",
                          "history" if ch.get("done") else "planned", ch["story"]))
    return P
