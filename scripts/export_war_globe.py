"""Build ikke-hyggeligt/events.json from exported event files.

Usage: python3 scripts/export_war_globe.py <folder with event .json files> <lastRun, ISO time in UTC>
Stops without writing if anything looks wrong.
"""
import json, re, sys
from pathlib import Path

TEXT = ["country", "role", "place", "title", "summary", "aggressor", "target", "certainty"]
KEEP = ["date", "countryId", "lat", "lng", "killed", "injured", "casualtyNote", "unclear", "sources", "updatedAt"] + TEXT
CERTAINTY = {"Confirmed", "Likely", "Claimed by one side"}

folder, last_run = Path(sys.argv[1]), sys.argv[2]
assert re.fullmatch(r"\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?Z", last_run), "bad lastRun"
events = []
for path in sorted(folder.glob("*.json")):
    d = json.loads(path.read_text(encoding="utf-8"))
    d = d.get("data", d) if isinstance(d.get("data"), dict) else d
    bad = [k for k in TEXT if not isinstance(d.get(k), str) or not d[k]]
    if not re.fullmatch(r"\d{4}-\d\d-\d\d", str(d.get("date"))): bad.append("date")
    if not re.fullmatch(r"\d{3}", str(d.get("countryId"))): bad.append("countryId")
    if d.get("certainty") not in CERTAINTY: bad.append("certainty")
    for k in ("lat", "lng"):
        if not isinstance(d.get(k), (int, float)): bad.append(k)
    for k in ("killed", "injured"):
        if d.get(k) is not None and not isinstance(d[k], int): bad.append(k)
    src = d.get("sources")
    if not src or any(not str(s.get("url")).startswith("https://") for s in src): bad.append("sources")
    if bad: sys.exit(f"{path.name}: problem with {bad}")
    events.append({"id": path.stem, **{k: d.get(k) for k in KEEP}})
if not events: sys.exit("no events found")
events.sort(key=lambda e: (e["date"], e["id"]), reverse=True)
out = Path(__file__).resolve().parent.parent / "ikke-hyggeligt" / "events.json"
out.write_text(json.dumps({"lastRun": last_run, "events": events[:300]}, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
print(len(events), "events written")
