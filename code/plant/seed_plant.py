#!/usr/bin/env python3
"""Load the Kestrel demo plant into a Freshservice instance.

    export FRESHSERVICE_DOMAIN=freshworksservicedesk854.freshservice.com
    export FRESHSERVICE_API_KEY=...            # Profile settings -> API key
    python3 seed_plant.py --dry-run            # show what would be created
    python3 seed_plant.py                      # load everything (safe to re-run)
    python3 seed_plant.py --only tickets       # load one section
    python3 seed_plant.py --anchor 2026-09-26  # re-anchor 'tonight' to another day

Idempotent: every record has a stable Record ID, and the Freshservice id it
was created as is kept in .seed_state/<domain>.json. Re-running skips what
already exists. Standard library only.
"""
import argparse
import base64
import json
import os
import sys
import time
import urllib.error
import urllib.request
from datetime import datetime, timedelta

from kestrel.build import build
from kestrel.clock import IST
from kestrel import knowledge

ORDER = ["departments", "locations", "requesters", "obj:Plant Equipment", "obj:Shift Calendar",
         "obj:Work Rules", "obj:Station Requirements", "obj:Worker Skills", "obj:Shift Roster",
         "kb", "problems", "tickets", "changes"]

TICKET_STATUS = {"open": 2, "closed": 5}


class FS:
    def __init__(self, domain, key, dry):
        self.base = f"https://{domain}/api/v2"
        self.auth = "Basic " + base64.b64encode(f"{key}:X".encode()).decode()
        self.dry = dry
        self.calls = 0

    def call(self, method, path, body=None):
        if self.dry and method != "GET":
            return {"_dry": True, "id": 0}
        data = json.dumps(body).encode() if body is not None else None
        for attempt in range(6):
            req = urllib.request.Request(self.base + path, data=data, method=method, headers={
                "Authorization": self.auth, "Content-Type": "application/json", "Accept": "application/json"})
            try:
                with urllib.request.urlopen(req, timeout=30) as r:
                    self.calls += 1
                    raw = r.read()
                    return json.loads(raw) if raw else {}
            except urllib.error.HTTPError as e:
                if e.code == 429:
                    wait = int(e.headers.get("Retry-After", "10"))
                    print(f"    rate limited, waiting {wait}s")
                    time.sleep(wait)
                    continue
                detail = e.read().decode(errors="replace")[:600]
                raise RuntimeError(f"{method} {path} -> {e.code}: {detail}") from None
        raise RuntimeError(f"{method} {path} -> gave up after rate limits")

    def get(self, p):
        return self.call("GET", p)

    def post(self, p, b):
        time.sleep(0.25)
        return self.call("POST", p, b)

    def put(self, p, b):
        time.sleep(0.25)
        return self.call("PUT", p, b)


class FieldMap:
    """Maps our field labels onto whatever names Freshservice generated."""

    def __init__(self, fields):
        self.by_label = {}
        for f in fields or []:
            label = (f.get("label") or f.get("label_for_agents") or "").strip().lower()
            if label:
                self.by_label[label] = f

    def build(self, values, warn):
        out = {}
        for label, value in values.items():
            if value in (None, ""):
                continue
            f = self.by_label.get(label.lower())
            if not f:
                warn.add(label)
                continue
            if f.get("default") or not str(f.get("name", "")).strip():
                continue
            ftype = (f.get("field_type") or f.get("type") or "").lower()
            if "number" in ftype or "decimal" in ftype:
                value = int(value)
            elif "checkbox" in ftype:
                value = bool(value)
            elif "dropdown" in ftype:
                choices = [c.get("value") if isinstance(c, dict) else c for c in (f.get("choices") or [])]
                if choices and value not in choices:
                    warn.add(f"{label}={value} (not a dropdown choice)")
                    continue
            else:
                value = str(value)
            out[f["name"]] = value
        return out


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--anchor", default=datetime.now(IST).date().isoformat(), help="day D, YYYY-MM-DD")
    ap.add_argument("--only", default=None, help="comma-separated sections, e.g. tickets,changes")
    ap.add_argument("--dry-run", action="store_true")
    a = ap.parse_args()

    domain = os.environ.get("FRESHSERVICE_DOMAIN", "").strip()
    key = os.environ.get("FRESHSERVICE_API_KEY", "").strip()
    if not domain or (not key and not a.dry_run):
        sys.exit("Set FRESHSERVICE_DOMAIN and FRESHSERVICE_API_KEY first (see the top of this file).")
    fs = FS(domain, key or "dry", a.dry_run)
    plan = build(datetime.fromisoformat(a.anchor).date())

    os.makedirs(".seed_state", exist_ok=True)
    state_path = f".seed_state/{domain}.json"
    state = json.load(open(state_path)) if os.path.exists(state_path) else {}

    def save():
        if not a.dry_run:
            json.dump(state, open(state_path, "w"), indent=1, sort_keys=True)

    wanted = [s.strip() for s in a.only.split(",")] if a.only else ORDER
    print(f"Kestrel demo plant -> {domain}   anchor D = {a.anchor}   {'DRY RUN' if a.dry_run else 'LIVE'}")

    # --- lookups every section may need ---------------------------------
    def schema(path, key_):
        try:
            return fs.get(path).get(key_, [])
        except RuntimeError as e:
            print(f"  (could not read {path}: {str(e)[:120]})")
            return []

    ticket_fields = FieldMap(schema("/ticket_form_fields", "ticket_fields"))
    change_fields = FieldMap(schema("/change_form_fields", "change_fields"))
    problem_fields = FieldMap(schema("/problem_form_fields", "problem_fields"))
    requester_fields = FieldMap(schema("/requester_fields", "requester_fields"))
    cat_field = ticket_fields.by_label.get("category") or {}

    def cat_ok(cat, sub):
        choices = cat_field.get("choices") or []
        for c in choices:
            if (c.get("value") if isinstance(c, dict) else c) == cat:
                subs = [n.get("value") for n in (c.get("nested_options") or [])] if isinstance(c, dict) else []
                return True, (sub in subs)
        return False, False

    email_by_emp = {r["rid"]: r["person"]["email"] for r in plan.records if r["section"] == "requesters"}
    objects = {o["title"]: o["id"] for o in schema("/objects", "custom_objects")}

    for section in [s for s in ORDER if s in wanted]:
        recs = [r for r in plan.records if r["section"] == section]
        done = state.setdefault(section, {})
        todo = [r for r in recs if r["rid"] not in done]
        print(f"\n== {section}: {len(recs)} records, {len(recs) - len(todo)} already loaded")
        warn = set()

        obj_map = None
        if section.startswith("obj:"):
            title = section[4:]
            if title not in objects:
                print(f"  SKIP - custom object '{title}' does not exist yet. Create it in Admin > Custom Objects.")
                continue
            detail = fs.get(f"/objects/{objects[title]}")
            obj = detail.get("custom_object", detail)
            obj_map = FieldMap(obj.get("fields", []))

        for r in todo:
            try:
                if section == "departments":
                    res = fs.post("/departments", {"name": r["name"], "description": r["description"]})
                    new_id = res.get("department", {}).get("id")
                elif section == "locations":
                    body = {"name": r["name"]}
                    if r["parent"]:
                        body["parent_location_id"] = state["locations"].get(r["parent"])
                    if r["address"]:
                        body["address"] = {"line1": r["address"]}
                    new_id = fs.post("/locations", body).get("location", {}).get("id")
                elif section == "requesters":
                    p = r["person"]
                    body = {"first_name": p["first"], "last_name": p["last"], "primary_email": p["email"],
                            "job_title": p["title"]}
                    dep = state.get("departments", {}).get(f"DEPT-{p['department'].upper().replace(' ', '-')}")
                    if dep:
                        body["department_ids"] = [dep]
                    loc = state.get("locations", {}).get(p["home_line"] if p["home_line"] != "ALL" else p["site"])
                    if loc:
                        body["location_id"] = loc
                    cf = requester_fields.build({
                        "Employee ID": p["emp_id"], "Employer": p["employer"], "Home line": p["home_line"],
                        "Preferred language": p["language"], "Overtime consent": p["overtime_consent"],
                        "Night shift consent": p["night_consent"],
                        "Company transport arranged": p["transport"],
                        "Night shift consent required": p["gender"] == "F"}, warn)
                    if cf:
                        body["custom_fields"] = cf
                    try:
                        new_id = fs.post("/requesters", body).get("requester", {}).get("id")
                    except RuntimeError as e:
                        if "already" in str(e).lower() or "exists" in str(e).lower():
                            found = fs.get(f"/requesters?email={p['email']}").get("requesters", [])
                            new_id = found[0]["id"] if found else None
                        else:
                            raise
                elif section.startswith("obj:"):
                    data = obj_map.build(r["data"], warn)
                    res = fs.post(f"/objects/{objects[section[4:]]}/records", {"data": data})
                    new_id = (res.get("custom_object") or res.get("record") or res.get("data") or {}).get("bo_display_id") \
                        or (res.get("custom_object") or res.get("record") or res.get("data") or {}).get("id") or True
                elif section == "kb":
                    new_id = seed_article(fs, state, r)
                elif section == "problems":
                    body = {"subject": r["subject"], "description": r["description"],
                            "email": email_by_emp.get("EMP-007"), "priority": r["priority"], "impact": 2,
                            "status": 1, "due_by": (datetime.now(IST) + timedelta(days=14)).isoformat()}
                    cf = problem_fields.build(r["fields"], warn)
                    if cf:
                        body["custom_fields"] = cf
                    new_id = fs.post("/problems", body).get("problem", {}).get("id")
                    if not r["open"] and new_id:
                        try_update(fs, f"/problems/{new_id}", {"status": 3})
                elif section == "tickets":
                    body = {"subject": r["subject"], "description": r["description"],
                            "email": email_by_emp[r["requester"]], "priority": r["priority"],
                            "status": 2, "source": 2, "type": "Incident", "tags": r["tags"]}
                    ok_cat, ok_sub = cat_ok(r["category"], r["sub_category"])
                    if ok_cat:
                        body["category"] = r["category"]
                        if ok_sub:
                            body["sub_category"] = r["sub_category"]
                    else:
                        warn.add(f"category '{r['category']}' missing")
                    cf = ticket_fields.build(r["fields"], warn)
                    if cf:
                        body["custom_fields"] = cf
                    new_id = fs.post("/tickets", body).get("ticket", {}).get("id")
                    if not r["open"] and new_id:
                        try_update(fs, f"/tickets/{new_id}", {"status": 5})
                elif section == "changes":
                    body = {"subject": r["subject"], "description": r["description"],
                            "email": email_by_emp[r["requester"]], "priority": 2, "impact": 2, "status": 1,
                            "risk": r["risk"], "change_type": 2,
                            "planned_start_date": r["start"].isoformat(), "planned_end_date": r["end"].isoformat()}
                    cf = change_fields.build(r["fields"], warn)
                    if cf:
                        body["custom_fields"] = cf
                    new_id = fs.post("/changes", body).get("change", {}).get("id")
                    if r["done"] and new_id:
                        try_update(fs, f"/changes/{new_id}", {"status": 6})
                else:
                    continue
                done[r["rid"]] = new_id
                save()
                print(f"  + {r['rid']:<44} -> {new_id}")
            except RuntimeError as e:
                print(f"  ! {r['rid']:<44} {e}")
        if warn:
            print("  note - not set because the field/choice does not exist yet: " + "; ".join(sorted(warn)))
    save()
    print(f"\nDone. {fs.calls} API calls. State in {state_path}")


def try_update(fs, path, body):
    try:
        fs.put(path, body)
    except RuntimeError as e:
        print(f"    (left open - status update refused: {str(e)[:140]})")


def seed_article(fs, state, r):
    kb_state = state.setdefault("_kb_ids", {})
    if "category" not in kb_state:
        cats = fs.get("/solutions/categories").get("categories", [])
        found = [c for c in cats if c["name"] == knowledge.KB_CATEGORY]
        kb_state["category"] = found[0]["id"] if found else fs.post(
            "/solutions/categories", {"name": knowledge.KB_CATEGORY,
                                      "description": "Kestrel plant rulebook - every agent grounds on these"}
        ).get("category", {}).get("id")
    folders = kb_state.setdefault("folders", {})
    if r["folder"] not in folders:
        folders[r["folder"]] = fs.post("/solutions/folders", {
            "name": r["folder"], "category_id": kb_state["category"], "visibility": 1}).get("folder", {}).get("id")
    return fs.post("/solutions/articles", {
        "title": r["title"], "description": r["body"], "folder_id": folders[r["folder"]],
        "status": 2, "article_type": 1, "tags": ["kestrel", "plant-rulebook"]}).get("article", {}).get("id")


if __name__ == "__main__":
    main()
