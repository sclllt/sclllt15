"""Add Scott Buckley's music (CC BY 4.0) to the motion studio.

His site does not allow downloads by scripts, so download the tracks yourself in a browser from
https://www.scottbuckley.com.au/library/ (each track page has a download button) into one folder, then:

    python tools/music/add-buckley.py PATH/TO/FOLDER

Each file is matched to a track below by its name, added to tools/music/manifest.json, encoded and
mapped by analyze.py into src/studio/animated/music/. Files that match nothing are listed and skipped.
"""
import json, os, re, subprocess, sys

TRACKS = [
 {
  "id": "sb-legionnaire",
  "title": "Legionnaire",
  "mood": "epic",
  "desc": "Brass/percussion trailer cue."
 },
 {
  "id": "sb-rise-above",
  "title": "Rise Above",
  "mood": "epic",
  "desc": "Emotional build into triumphant orchestral trailer climax."
 },
 {
  "id": "sb-the-long-dark",
  "title": "The Long Dark",
  "mood": "epic",
  "desc": "Bold brass, soaring strings, vocals, grand climax."
 },
 {
  "id": "sb-uprising",
  "title": "Uprising",
  "mood": "epic",
  "desc": "Slow-burn orchestral build into driving heroic finale."
 },
 {
  "id": "sb-starfire",
  "title": "Starfire",
  "mood": "trailer",
  "desc": "Sci-fi hybrid orchestral/electronic build."
 },
 {
  "id": "sb-hyperion",
  "title": "Hyperion",
  "mood": "trailer",
  "desc": "Brass fanfare, ethereal vocals, intense hybrid climax."
 },
 {
  "id": "sb-simulacra",
  "title": "Simulacra",
  "mood": "trailer",
  "desc": "High-energy hybrid action with arpeggiated synths and brass."
 },
 {
  "id": "sb-catalyst",
  "title": "Catalyst",
  "mood": "trailer",
  "desc": "Modern hybrid pulse and cinematic build."
 },
 {
  "id": "sb-bring-me-the-sky",
  "title": "Bring Me The Sky",
  "mood": "uplifting",
  "desc": "Gentle piano opening blossoming into soaring brass and strin"
 },
 {
  "id": "sb-where-stars-fall",
  "title": "Where Stars Fall",
  "mood": "uplifting",
  "desc": "Hopeful orchestral theme with sweeping strings, brass, and c"
 },
 {
  "id": "sb-wayfarer",
  "title": "Wayfarer",
  "mood": "uplifting",
  "desc": "Soaring adventurous theme with solo vocals."
 },
 {
  "id": "sb-the-climb",
  "title": "The Climb",
  "mood": "uplifting",
  "desc": "Slow-burning inspirational build into a big thematic chorus."
 },
 {
  "id": "sb-horizons",
  "title": "Horizons",
  "mood": "uplifting",
  "desc": "Expansive, hopeful cinematic orchestra."
 },
 {
  "id": "sb-wildflowers",
  "title": "Wildflowers",
  "mood": "emotional",
  "desc": "Delicate neoclassical piano and expressive strings with a wa"
 },
 {
  "id": "sb-snowfall",
  "title": "Snowfall",
  "mood": "emotional",
  "desc": "Heartfelt layered minimalist pianos and sustained strings."
 },
 {
  "id": "sb-amberlight",
  "title": "Amberlight",
  "mood": "emotional",
  "desc": "Soft emotional piano opening rising into warm orchestral str"
 },
 {
  "id": "sb-hiraeth",
  "title": "Hiraeth",
  "mood": "emotional",
  "desc": "Deeply reflective piano and strings."
 },
 {
  "id": "sb-solace",
  "title": "Solace",
  "mood": "emotional",
  "desc": "Intimate emotional piano and strings."
 },
 {
  "id": "sb-born-of-the-sky",
  "title": "Born Of The Sky",
  "mood": "energetic",
  "desc": "Bright, optimistic, energetic drums and guitars."
 },
 {
  "id": "sb-adrift-among-infinite-stars",
  "title": "Adrift Among Infinite Stars",
  "mood": "calm",
  "desc": "Contemplative minimalist piano, atmospheric synths, solo vio"
 },
 {
  "id": "sb-luminance",
  "title": "Luminance",
  "mood": "calm",
  "desc": "Elegant ambient soundscape for credits and thank-you reels."
 },
 {
  "id": "sb-chasing-daylight",
  "title": "Chasing Daylight",
  "mood": "calm",
  "desc": "Warm, peaceful cinematic ambient."
 },
 {
  "id": "sb-ephemera",
  "title": "Ephemera",
  "mood": "calm",
  "desc": "Delicate, elegant ambient textures."
 }
]

def key(s): return re.sub(r"[^a-z0-9]", "", s.lower().replace("sb_", ""))

def main():
    folder = sys.argv[1]
    here = os.path.dirname(os.path.abspath(__file__)); root = os.path.dirname(os.path.dirname(here))
    man_p = os.path.join(here, "manifest.json"); man = json.load(open(man_p, encoding="utf-8"))
    have = {m["id"] for m in man}; ids = []
    for f in sorted(os.listdir(folder)):
        if not re.search(r"\.(mp3|wav|flac|m4a|ogg)$", f, re.I): continue
        k = key(os.path.splitext(f)[0]); t = next((t for t in TRACKS if key(t["title"]) == k or key(t["title"]) in k), None)
        if not t: print("no match, skipped:", f); continue
        rec = {"id": t["id"], "file": f, "title": t["title"], "artist": "Scott Buckley", "mood": t["mood"], "licence": "CC BY 4.0",
               "licence_url": "https://www.scottbuckley.com.au/library/using-this-music/", "source": "https://www.scottbuckley.com.au/",
               "credit": f"'{t['title']}' by Scott Buckley, released under CC-BY 4.0. www.scottbuckley.com.au", "desc": t["desc"]}
        man = [m for m in man if m["id"] != t["id"]] + [rec]; ids.append(t["id"]); print("adding", t["title"], "(" + t["mood"] + ")")
    if not ids: print("nothing to add"); return
    json.dump(man, open(man_p, "w", encoding="utf-8"), indent=1, ensure_ascii=False)
    # the analysis reads every file from one folder: the new ones come from the folder given here
    sub = os.path.join(here, "_buckley.json"); json.dump([m for m in man if m["id"] in ids], open(sub, "w", encoding="utf-8"))
    subprocess.run([sys.executable, os.path.join(here, "analyze.py"), folder, os.path.join(root, "src/studio/animated/music"), sub], check=True)
    os.remove(sub)
    print("done:", len(ids), "tracks. Credits: add them to docs/CREDITS.md and docs/STUDIO-CREDITS.md.")

if __name__ == "__main__":
    main()
