"""Who is rostered where, day by day, from D-4 to D+1.

The roster is written as facts. Collisions are never written here - the
engine derives them from these facts (for example: Manoj's four nights in a
row, Divya on nights without consent, Karthik's hours).
"""

# emp_id -> list of (day offset, shift, line, role, planned hours, status)
# status: Worked (past) | Planned | Absent | On leave
def _block(emp, days, shift, line, role, hours=8, status_fn=None):
    rows = []
    for d in days:
        status = "Worked" if d < 0 else "Planned"
        if status_fn:
            status = status_fn(d) or status
        rows.append((emp, d, shift, line, role, hours, status))
    return rows


def roster_rows():
    R = []
    # Supervisors
    R += _block("EMP-004", range(-4, 2), "A", "ALL", "Shift supervisor")
    R += _block("EMP-005", range(-4, 1), "B", "ALL", "Shift supervisor")
    R += _block("EMP-006", range(-4, 1), "C", "ALL", "Shift supervisor")
    # Maintenance
    R += _block("EMP-007", range(-4, 2), "A", "ALL", "Maintenance lead (on call at night)")
    R += _block("EMP-008", range(-4, 1), "B", "CBE-L3", "Mechanical technician")
    R += [("EMP-008", 1, "B", "CBE-L3", "Mechanical technician - finish safety door sensor repair", 8, "On leave")]
    # Manoj: tonight is his 4th night shift in a row
    R += _block("EMP-009", range(-3, 0), "C", "CBE-L3", "Electrician")
    R += [("EMP-009", 0, "C", "CBE-L3", "Electrician - power shutdown for 02:00 changeover", 8, "Planned")]
    R += _block("EMP-010", range(-4, 2), "A", "ALL", "Electrician")
    # Setters
    R += _block("EMP-011", range(-4, -1), "B", "CBE-L3", "Changeover setter")
    R += [("EMP-011", 0, "C", "CBE-L3", "Changeover setter - lead 02:00 changeover", 8, "Planned")]
    R += [("EMP-012", -4, "A", "CBE-L3", "Changeover setter", 8, "Worked"),
          ("EMP-012", -3, "A", "CBE-L3", "Changeover setter", 8, "Worked"),
          ("EMP-012", -2, "A", "CBE-L3", "Changeover setter (2 hours overtime)", 10, "Worked"),
          ("EMP-012", -1, "A", "CBE-L3", "Changeover setter (2 hours overtime)", 10, "Worked"),
          ("EMP-012", 0, "A", "CBE-L3", "Changeover setter", 8, "Worked"),
          ("EMP-012", 1, "A", "CBE-L3", "Changeover setter", 8, "Planned")]
    # Line 3 operators
    R += _block("EMP-013", range(-4, 1), "B", "CBE-L3", "Station 1-3 operator")
    R += _block("EMP-014", range(-4, 1), "B", "CBE-L3", "Station 4 operator")
    R += _block("EMP-015", range(-2, 0), "C", "CBE-L3", "Station 4 operator")
    R += [("EMP-015", 0, "C", "CBE-L3", "Station 4 operator", 8, "Absent")]
    R += _block("EMP-016", range(-4, 0), "B", "CBE-L3", "Station 1-3 operator")
    R += [("EMP-016", 0, "C", "CBE-L3", "Station 1-3 operator", 8, "Planned")]  # no night consent on file
    R += _block("EMP-017", range(-3, 1), "C", "CBE-L3", "Station 1-3 operator")
    R += _block("EMP-018", range(-4, 2), "A", "CBE-L3", "Station 4 operator")
    R += _block("EMP-019", range(-4, 2), "A", "CBE-L3", "Station 1-3 operator")
    # Line 2
    R += _block("EMP-020", range(-2, 1), "C", "CBE-L2", "Welding operator")
    R += _block("EMP-021", range(-1, 1), "C", "CBE-L2", "Welding operator")
    R += _block("EMP-022", range(-2, 1), "C", "CBE-L2", "Welding operator")
    # Line 1
    R += _block("EMP-023", range(-4, 1), "B", "CBE-L1", "Machine operator")
    # Pune (unrelated)
    R += _block("EMP-028", range(-4, 2), "A", "PUN-P1", "Paint operator")
    return R
