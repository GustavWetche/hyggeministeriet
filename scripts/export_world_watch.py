"""Build ikke-hyggeligt/news.json for World Watch.

Usage: python3 scripts/export_world_watch.py <folder with item .json files> <lastRun, ISO time in UTC>
Stops without writing if anything looks wrong.
"""
import json, re, sys
from pathlib import Path

CATS = {"war", "incident", "threat", "politics", "good", "health", "disaster"}
CERTAINTY = {"Confirmed", "Likely", "Claimed by one side"}
NEED = ["type", "country", "place", "title", "summary"]
OPTIONAL = ["role", "aggressor", "target", "casualtyNote", "unclear", "fromId", "fromLat", "fromLng", "addedAt", "threat", "warnedBy"]
number = lambda v: isinstance(v, (int, float)) and not isinstance(v, bool)

folder, last_run = Path(sys.argv[1]), sys.argv[2]
if not re.fullmatch(r"\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?Z", last_run): sys.exit("bad lastRun")
items = []
for path in sorted(folder.glob("*.json")):
    d = json.loads(path.read_text(encoding="utf-8"))
    if isinstance(d.get("data"), dict): d = d["data"]
    bad = [k for k in NEED if not isinstance(d.get(k), str) or not d[k]]
    if d.get("cat") not in CATS: bad.append("cat")
    if d.get("certainty") not in CERTAINTY: bad.append("certainty")
    if not re.fullmatch(r"\d{4}-\d\d-\d\d", str(d.get("date"))): bad.append("date")
    if not re.fullmatch(r"\d{3}|XKX", str(d.get("countryId"))): bad.append("countryId")
    bad += [k for k in ("lat", "lng") if not number(d.get(k))]
    bad += [k for k in ("killed", "injured") if d.get(k) is not None and type(d[k]) is not int]
    if d.get("threat") not in (None, "", "direct", "general"): bad.append("threat")
    if d.get("cat") == "threat" and d.get("threat") != "general" and d.get("aggressor") != "Not established" and not (number(d.get("fromLat")) and number(d.get("fromLng"))): bad.append("fromLat/fromLng")
    src = d.get("sources")
    if not isinstance(src, list) or not src or any(not str(s.get("url")).startswith("https://") or not s.get("name") or not s.get("date") for s in src): bad.append("sources")
    if bad: sys.exit(f"{path.name}: problem with {bad}")
    keep = ["cat", "date", "countryId", "lat", "lng", "killed", "injured", "certainty", "sources", "updatedAt"] + NEED + OPTIONAL
    items.append({"id": path.stem, **{k: d[k] for k in keep if d.get(k) not in (None, "")}})
if not items: sys.exit("no items found")
items.sort(key=lambda e: (e["date"], e["id"]), reverse=True)
out = Path(__file__).resolve().parent.parent / "ikke-hyggeligt" / "news.json"
out.write_text(json.dumps({"lastRun": last_run, "items": items}, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
print(len(items), "items written")
