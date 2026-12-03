#!/usr/bin/env python3
"""THE TIME SET — Pipeline step 1: Date -> Fact Cards.

No LLM anywhere in this step (grounding must be deterministic).
Retrieves real historical events for a target date from Wikipedia's
On-This-Day API, filters to the exact year, pulls article summaries as
evidence, fetches ERA5 reanalysis weather via Open-Meteo, and emits
structured fact cards with full provenance metadata. Raw API responses
are saved alongside for reproducibility.

Coverage gate (learned from live testing 2026-12-03): the events feed
does NOT cover every year for a given month/day (e.g. March 14 has 43
events but zero from 1996). When the target year is sparse, the pipeline
falls back to the dense births/deaths anniversary feeds instead of
padding with invention.

Usage: python3 factcards.py YYYY-MM-DD [city lat lon] [YYYY-MM-DD ...]
"""
import json, os, subprocess, sys, time, urllib.parse
from datetime import datetime, timezone

OUT = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(OUT, "raw")
os.makedirs(RAW, exist_ok=True)

UA = {"User-Agent": "TheTimeSet-Hackathon/0.1 (Kiroween 2026 build)"}

# Dual-host failover: Wikimedia's REST API intermittently 500s under rapid
# requests; api.wikimedia.org is the canonical mirror.
OTD_BASES = [
    "https://api.wikimedia.org/feed/v1/wikipedia/en/onthisday",
    "https://en.wikipedia.org/api/rest_v1/feed/onthisday",
]

FORBIDDEN = [
    "Casualty, injury, or monetary figures not present in the evidence",
    "Eyewitness accounts or quotes not in the evidence",
    "Descriptions of public reaction not supported by sources",
    "Exact times, durations, or magnitudes not stated in the evidence",
    "Any event, person, or place not present in the fact cards",
]


def get(url, retries=4):
    """Fetch JSON via curl with exponential backoff + jitter. Wikimedia's
    API intermittently 500s under rapid successive requests, so the whole
    pipeline is cache-first + spaced-out + retrying."""
    import random
    last = None
    for i in range(retries):
        try:
            out = subprocess.run(
                ["curl", "-sS", "-f", "--max-time", "40",
                 "-A", "TheTimeSet/0.1 (kiroween hackathon build)",
                 "-H", "Accept: application/json", url],
                capture_output=True, timeout=50)
            if out.returncode == 0 and out.stdout:
                return json.loads(out.stdout.decode("utf-8"))
            last = RuntimeError((out.stderr.decode()[:200]) or f"curl rc={out.returncode}")
        except Exception as e:
            last = e
        time.sleep(3 * (2 ** i) + random.random() * 2)
    raise last


def get_any(url_paths, retries=2):
    """Try each candidate URL (full failover across hosts) before giving up."""
    last = None
    for path in url_paths:
        try:
            return get(path, retries=retries)
        except Exception as e:
            last = e
            time.sleep(2)
    raise last


def save_raw(name, data):
    with open(os.path.join(RAW, name), "w") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)


def fetch_summary(title):
    try:
        return get("https://en.wikipedia.org/api/rest_v1/page/summary/"
                   + urllib.parse.quote(title.replace(" ", "_")), retries=3)
    except Exception:
        return None


def page_url(pages):
    if not pages:
        return None
    return ((pages[0].get("content_urls") or {}).get("desktop") or {}).get("page")


def build_cards(target_date, city, lat, lon, max_summaries=5, max_events=8, quiet_threshold=4):
    yyyy, mm, dd = [int(x) for x in target_date.split("-")]

    # --- Events (Tier B: Wikipedia On This Day, year-filtered; cache-first) ---
    events_file = os.path.join(RAW, f"onthisday_events_{mm:02d}{dd:02d}.json")
    if os.path.exists(events_file):
        with open(events_file) as f:
            events = json.load(f)
    else:
        events = get_any([f"{base}/events/{mm:02d}/{dd:02d}" for base in OTD_BASES])
        save_raw(f"onthisday_events_{mm:02d}{dd:02d}.json", events)
    year_events = [e for e in events.get("events", []) if e.get("year") == yyyy]

    cards = []
    for i, ev in enumerate(year_events[:max_events], start=1):
        text = (ev.get("text") or "").strip()
        if not text:
            continue
        evidence = [text]
        summary_title = None
        url = page_url(ev.get("pages"))
        pages = ev.get("pages") or []
        if pages and i <= max_summaries and pages[0].get("title"):
            time.sleep(1.2)  # space out summary requests (rate-limit avoidance)
            s = fetch_summary(pages[0]["title"])
            if s and s.get("extract"):
                summary_title = pages[0]["title"]
                evidence.append("Wikipedia article summary: " + s["extract"])
                url = url or ((s.get("content_urls") or {}).get("desktop") or {}).get("page")
        cards.append({
            "id": f"EVENT-{i:03d}",
            "type": "event",
            "event": text,
            "event_date": target_date,
            "source_tier": "B",
            "source": "Wikipedia On This Day API" + (f" + article summary ({summary_title})" if summary_title else ""),
            "source_url": url,
            "evidence": evidence,
            "permitted_claims": [
                f"The event as stated is recorded for {target_date}.",
                "Details explicitly present in the evidence excerpts above.",
            ],
            "forbidden_claims": FORBIDDEN,
            "confidence": "high" if len(text) > 40 else "medium",
            "retrieved_at": datetime.now(timezone.utc).isoformat(),
            "license_note": "Wikipedia text: CC BY-SA 4.0 — attribution required; adapted text must remain share-alike. Facts are not copyrightable; scripts must be rewritten, not copied.",
        })

    # --- Coverage gate: sparse year -> dense anniversary feeds (never invent) ---
    fallback_used = len(year_events) < quiet_threshold
    if fallback_used:
        for kind in ("births", "deaths"):
            try:
                ann_file = os.path.join(RAW, f"onthisday_{kind}_{mm:02d}{dd:02d}.json")
                if os.path.exists(ann_file):
                    with open(ann_file) as f:
                        ann = json.load(f)
                else:
                    ann = get_any([f"{base}/{kind}/{mm:02d}/{dd:02d}" for base in OTD_BASES])
                    save_raw(f"onthisday_{kind}_{mm:02d}{dd:02d}.json", ann)
                added = 0
                for ent in ann.get(kind, []):
                    if added >= 2:
                        break
                    text = (ent.get("text") or "").strip()
                    if not text:
                        continue
                    cards.append({
                        "id": f"ANNIV-{len(cards) + 1:03d}",
                        "type": kind[:-1],  # birth / death
                        "event": text,
                        "event_date": target_date,
                        "source_tier": "B",
                        "source": f"Wikipedia On This Day API ({kind} feed)",
                        "source_url": page_url(ent.get("pages")),
                        "evidence": [text],
                        "permitted_claims": [
                            f"The person as stated is recorded for {target_date} ({kind[:-1]}).",
                            "Details explicitly present in the evidence excerpt above.",
                        ],
                        "forbidden_claims": FORBIDDEN,
                        "confidence": "medium",
                        "retrieved_at": datetime.now(timezone.utc).isoformat(),
                        "license_note": "Wikipedia text: CC BY-SA 4.0.",
                    })
                    added += 1
            except Exception as e:
                print(f"  [warn] {kind} fetch failed: {e}")

    # --- Weather (Tier B: Open-Meteo ERA5 REANALYSIS — not station data) ---
    try:
        weather = get(
            "https://archive-api.open-meteo.com/v1/archive"
            f"?latitude={lat}&longitude={lon}&start_date={target_date}&end_date={target_date}"
            "&daily=temperature_2m_max,temperature_2m_min,precipitation_sum"
            "&timezone=Asia%2FKolkata")
        save_raw(f"weather_{city}_{target_date}.json", weather)
        d = weather.get("daily")
        if d:
            cards.append({
                "id": "WEATHER-001",
                "type": "weather",
                "event": f"Historical weather reconstruction for {city} on {target_date}",
                "event_date": target_date,
                "source_tier": "B",
                "source": "Open-Meteo Historical Weather API — ERA5/ERA5-Land reanalysis (model-based reconstruction, NOT direct station observations)",
                "source_url": "https://open-meteo.com/en/docs/historical-weather-api",
                "evidence": [
                    f"Reconstructed daily max {d['temperature_2m_max'][0]} C, "
                    f"min {d['temperature_2m_min'][0]} C, precipitation {d['precipitation_sum'][0]} mm"
                ],
                "provenance_meta": {
                    "dataset": "ERA5/ERA5-Land via Open-Meteo archive API",
                    "latitude": lat, "longitude": lon,
                    "timezone": "Asia/Kolkata",
                    "units": {"temperature": "C", "precipitation": "mm"},
                    "disclaimer": "Reanalysis estimate; must be presented as a reconstruction, never as a station measurement.",
                },
                "permitted_claims": [
                    "Report the reconstructed values exactly as retrieved.",
                    "State that the values are a model-based reanalysis estimate.",
                ],
                "forbidden_claims": [
                    "Present values as direct station observations.",
                    "Invent conditions (wind, sky, humidity) not in the API response.",
                ],
                "confidence": "medium (reanalysis)",
                "retrieved_at": datetime.now(timezone.utc).isoformat(),
            })
    except Exception as e:
        print(f"  [warn] weather fetch failed for {target_date}: {e}")

    if fallback_used:
        note = (f"COVERAGE GATE TRIGGERED: only {len(year_events)} year-matched events "
                f"(< {quiet_threshold}) — anniversary feeds added; broadcast runs in "
                f"'quiet day' mode rather than padding with invention.")
    else:
        note = f"Coverage OK: {len(year_events)} year-matched events for full news broadcast."

    out = {
        "target_date": target_date,
        "city": city,
        "year_filtered_event_count": len(year_events),
        "coverage_gate_triggered": fallback_used,
        "coverage_note": note,
        "fact_cards": cards,
    }
    path = os.path.join(OUT, f"fact_cards_{target_date}.json")
    with open(path, "w") as f:
        json.dump(out, f, indent=2, ensure_ascii=False)
    return out, path


if __name__ == "__main__":
    dates = sys.argv[1:] or ["1969-07-20", "1996-03-14"]
    for n, d in enumerate(dates):
        if n:
            time.sleep(8)  # politeness delay between dates (rate-limit avoidance)
        res, path = build_cards(d, "Surat", 21.17, 72.83)
        print(f"\n=== {d}: {res['year_filtered_event_count']} year-matched events, "
              f"{len(res['fact_cards'])} fact cards -> {os.path.basename(path)}")
        print("   ", res["coverage_note"])
        for c in res["fact_cards"]:
            print(f"  {c['id']} [{c['type']}/{c['confidence']}]: {c['event'][:86]}")
