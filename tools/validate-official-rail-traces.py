#!/usr/bin/env python3
"""Check the bundled IDFM geometry against the map's acceptance criteria."""

import json
import sys
from pathlib import Path


def main():
    path = Path(sys.argv[1]) if len(sys.argv) > 1 else Path("assets/official-rail-traces.json")
    data = json.loads(path.read_text(encoding="utf-8"))
    features = data.get("features")
    if data.get("type") != "FeatureCollection" or not isinstance(features, list):
        raise SystemExit("Expected an IDFM GeoJSON FeatureCollection")
    lines = set()
    for feature in features:
        geometry = feature.get("geometry") or {}
        line = (feature.get("properties") or {}).get("line")
        if not line or geometry.get("type") not in ("LineString", "MultiLineString") or not geometry.get("coordinates"):
            raise SystemExit("Invalid geometry or missing line in IDFM export")
        lines.add(line)
    print(f"IDFM: {len(features)} segments, {len(lines)} line labels")
    if len(features) < 500 or len(lines) < 20 or not {"RER C", "TRAM 6"} <= lines:
        raise SystemExit("Incomplete IDFM export: expected 500+ segments, 20+ lines, RER C and TRAM 6")


if __name__ == "__main__":
    main()
