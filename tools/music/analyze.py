"""Music for the animated studio: loudness-match each track and write the map the studio remixes from.

Usage:  python tools/music/analyze.py SRC_DIR OUT_DIR manifest.json [--only id,id]

manifest.json is a list of {id, file, title, artist, mood, licence, licence_url, source, credit}.
For every track this writes OUT_DIR/<id>.m4a (AAC, -14 LUFS, true peak -1 dB) and OUT_DIR/<id>.json:

  beats      every beat, in seconds
  bars       the index (into beats) where each bar starts
  barE       how big each bar is, 0..1 (loudness and activity, smoothed a little)
  barLift    how much a bar rises over the two before it (big entrances, drops)
  jumps      [[i, j, cost]]: after bar i, bar j can follow instead of bar i+1 without a seam you hear
  intro      the first bar with music in it
  endBar     the bar where the track's own ending begins; tail = seconds after the last bar
  fadeOut    true when the track only fades away (the studio then makes its own ending)

and OUT_DIR/catalog.json with every track's credit and the summary the studio shows.
Beats and downbeats come from beat_this (CPJKU) when it is installed, otherwise from librosa.
"""
import json, os, subprocess, sys, tempfile
import numpy as np
import librosa

SR = 22050
HOP = 512


def beats_and_downbeats(path, y):
    try:
        from beat_this.inference import File2Beats
        import torch
        f2b = File2Beats(checkpoint_path="final0", device="cuda" if torch.cuda.is_available() else "cpu", dbn=False)
        beats, downs = f2b(path)
        beats = np.asarray(beats, dtype=float)
        downs = np.asarray(downs, dtype=float)
        if len(beats) > 16 and len(downs) > 4:
            # each downbeat as the index of the nearest beat
            idx = sorted(set(int(np.argmin(np.abs(beats - d))) for d in downs))
            return beats, idx, "beat_this"
    except Exception as e:  # noqa: BLE001
        print("  beat_this not used:", e)
    tempo, frames = librosa.beat.beat_track(y=y, sr=SR, hop_length=HOP, tightness=120)
    beats = librosa.frames_to_time(frames, sr=SR, hop_length=HOP)
    # 4/4: the downbeat phase is the one where the low end hits hardest and the harmony changes most
    low = librosa.onset.onset_strength(y=y, sr=SR, hop_length=HOP, fmax=200)
    chroma = librosa.feature.chroma_cqt(y=y, sr=SR, hop_length=HOP)
    cs = librosa.util.sync(chroma, frames, aggregate=np.median)
    change = np.r_[0, np.linalg.norm(np.diff(cs, axis=1), axis=0)]
    ls = low[np.minimum(frames, len(low) - 1)]
    score = [np.mean(ls[p::4]) / (np.mean(ls) + 1e-9) + np.mean(change[p::4]) / (np.mean(change) + 1e-9) for p in range(4)]
    p = int(np.argmax(score))
    return beats, list(range(p, len(beats), 4)), "librosa"


def analyse(path):
    y, _ = librosa.load(path, sr=SR, mono=True)
    dur = len(y) / SR
    beats, bar_idx, how = beats_and_downbeats(path, y)
    bfr = librosa.time_to_frames(beats, sr=SR, hop_length=HOP)
    nfr = 1 + len(y) // HOP
    bfr = np.clip(bfr, 0, nfr - 1)

    # per-beat features: timbre (MFCC, z-scored over the track), harmony (chroma), loudness
    S = np.abs(librosa.stft(y, hop_length=HOP)) ** 2
    mel = librosa.feature.melspectrogram(S=S, sr=SR)
    mfcc = librosa.feature.mfcc(S=librosa.power_to_db(mel), n_mfcc=13)
    mfcc = (mfcc - mfcc.mean(1, keepdims=True)) / (mfcc.std(1, keepdims=True) + 1e-9)
    chroma = librosa.feature.chroma_stft(S=S, sr=SR)
    rms = librosa.feature.rms(S=np.sqrt(S))[0]
    onset = librosa.onset.onset_strength(S=librosa.power_to_db(mel), sr=SR)
    edges = list(bfr) + [nfr]
    beatF, beatL, beatO = [], [], []
    for a, b in zip(edges[:-1], edges[1:]):
        b = max(b, a + 1)
        beatF.append(np.r_[mfcc[:, a:b].mean(1) * 0.6, chroma[:, a:b].mean(1) * 2.0])
        beatL.append(20 * np.log10(np.sqrt(np.mean(rms[a:b] ** 2)) + 1e-6))
        beatO.append(float(onset[a:b].mean()))
    beatF, beatL, beatO = np.array(beatF), np.array(beatL), np.array(beatO)

    # bars: each a run of beats from one downbeat to the next
    bars = [i for i in bar_idx if i < len(beats)]
    if bars and bars[0] > 0 and bars[0] >= 2:
        bars = [0] + bars  # a pickup before the first downbeat counts as a bar of its own
    nb = len(bars)
    spans = [(bars[k], bars[k + 1] if k + 1 < nb else len(beats)) for k in range(nb)]
    L = np.array([beatL[a:b].mean() for a, b in spans])
    O = np.array([beatO[a:b].mean() for a, b in spans])
    # size of a bar: loudness (dB, by percentile) and activity (onsets), lightly smoothed
    def norm(v):
        lo, hi = np.percentile(v, 5), np.percentile(v, 98)
        return np.clip((v - lo) / (hi - lo + 1e-9), 0, 1)
    E = 0.7 * norm(L) + 0.3 * norm(O)
    E = np.convolve(np.r_[E[0], E, E[-1]], [0.25, 0.5, 0.25], mode="valid")
    lift = np.array([E[k] - (E[max(0, k - 2):k].mean() if k else E[0]) for k in range(nb)])

    # jumps: after bar i, bar j may follow when bar j sounds like bar i+1 (and j-1 like i), beat by beat
    def barfeat(k):
        a, b = spans[k]
        f = beatF[a:b]
        if len(f) < 4:
            f = np.vstack([f, np.repeat(f[-1:], 4 - len(f), 0)])
        return f[:4]
    BF = np.array([barfeat(k) for k in range(nb)])
    D = np.zeros((nb, nb))
    for i in range(nb):
        D[i] = np.linalg.norm(BF - BF[i], axis=2).mean(1)
    lens = np.array([beats[b] - beats[a] if b < len(beats) else dur - beats[a] for a, b in spans])
    jumps = []
    if nb > 4:
        cost = np.full((nb, nb), np.inf)
        for i in range(nb - 1):
            for j in range(1, nb):
                if j == i + 1 or abs(j - (i + 1)) < 2:
                    continue
                if abs(len(range(*spans[j])) - len(range(*spans[i + 1]))) > 0:
                    continue  # only bars of the same length
                cost[i, j] = D[i + 1, j] + 0.5 * D[i, j - 1] + 2.0 * abs(L[i + 1] - L[j]) / 6.0
        finite = cost[np.isfinite(cost)]
        if finite.size:
            thr = np.percentile(finite, 6)
            ref = np.median(finite)
            for i in range(nb - 1):
                order = np.argsort(cost[i])[:8]
                for j in order:
                    if np.isfinite(cost[i, j]) and cost[i, j] <= thr:
                        jumps.append([int(i), int(j), round(float(cost[i, j] / ref), 3)])

    # the start and the end
    intro = int(np.argmax(E > 0.08)) if np.any(E > 0.08) else 0
    last = beats[spans[-1][0]]
    tail = dur - last
    tailE = L[-min(nb, 12):]
    # a track that only fades away: the last bars fall steadily and there is no last hit
    fade = bool(nb > 16 and np.all(np.diff(tailE[-6:]) < 1.5) and (tailE[0] - tailE[-1]) > 12 and O[-1] < np.median(O) * 0.6)
    end_bar = nb - 1
    # the ending: the last bar that is still clearly part of the music, back to the start of its phrase
    for k in range(nb - 1, max(0, nb - 9), -1):
        if E[k] > 0.25:
            end_bar = k
            break
    end_bar = max(0, end_bar - (end_bar % 2))
    bpm = 60.0 / np.median(np.diff(beats)) if len(beats) > 2 else 0
    return {
        "duration": round(dur, 3), "bpm": round(float(bpm), 1), "how": how,
        "beats": [round(float(b), 3) for b in beats], "bars": [int(b) for b in bars],
        "barE": [round(float(e), 3) for e in E], "barLift": [round(float(v), 3) for v in lift],
        "barLen": [round(float(v), 3) for v in lens],
        "jumps": jumps, "intro": intro, "endBar": int(end_bar), "tail": round(float(tail), 3), "fadeOut": fade,
    }


def loudnorm(src, dst):
    """Two-pass EBU R128 to -14 LUFS, true peak -1 dB, AAC 160k, no cover art."""
    first = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", src, "-vn", "-af", "loudnorm=I=-14:TP=-1:LRA=11:print_format=json", "-f", "null", "-"], capture_output=True, text=True)
    txt = first.stderr[first.stderr.rfind("{"):first.stderr.rfind("}") + 1]
    m = json.loads(txt)
    af = (f"loudnorm=I=-14:TP=-1:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}"
          f":measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true,aresample=48000")
    subprocess.run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", src, "-vn", "-map_metadata", "-1", "-af", af,
                    "-c:a", "aac", "-b:a", "160k", "-ac", "2", dst], check=True)


def main():
    src_dir, out_dir, man = sys.argv[1], sys.argv[2], sys.argv[3]
    only = None
    if "--only" in sys.argv:
        only = set(sys.argv[sys.argv.index("--only") + 1].split(","))
    tracks = json.load(open(man, encoding="utf-8"))
    os.makedirs(out_dir, exist_ok=True)
    cat_path = os.path.join(out_dir, "catalog.json")
    old = {t["id"]: t for t in json.load(open(cat_path, encoding="utf-8"))["tracks"]} if os.path.exists(cat_path) else {}
    for t in tracks:
        if only and t["id"] not in only:
            continue
        src = os.path.join(src_dir, t["file"])
        dst = os.path.join(out_dir, t["id"] + ".m4a")
        print(t["id"])
        loudnorm(src, dst)
        # analyse the encoded file itself (so the map matches what the studio plays), decoded to WAV
        wav = os.path.join(tempfile.gettempdir(), "sclllt-analyse.wav")
        subprocess.run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", dst, "-ac", "1", "-ar", "44100", wav], check=True)
        a = analyse(wav)
        json.dump(a, open(os.path.join(out_dir, t["id"] + ".json"), "w"), separators=(",", ":"))
        e = np.array(a["barE"])
        peak = int(np.argmax(np.convolve(e, np.ones(4) / 4, mode="same")))
        old[t["id"]] = {k: t[k] for k in ("id", "title", "artist", "mood", "licence", "licence_url", "source", "credit") if k in t} | {
            "file": t["id"] + ".m4a", "duration": a["duration"], "bpm": a["bpm"], "bars": len(a["bars"]),
            "jumps": len(a["jumps"]), "peakAt": round(a["beats"][a["bars"][peak]], 1), "fadeOut": a["fadeOut"], "desc": t.get("desc", "")}
        print(f"  {a['how']}: {a['bpm']} bpm, {len(a['bars'])} bars, {len(a['jumps'])} jumps, end bar {a['endBar']}, tail {a['tail']}s, fade {a['fadeOut']}")
    order = [t["id"] for t in tracks]
    cat = {"about": "Real recorded music, CC0 or CC BY, loudness-matched to -14 LUFS. Each track has a map (beats, bars, how big each bar is, and the joins between bars) that the studio uses to cut and remix it to any length.",
           "tracks": sorted(old.values(), key=lambda x: order.index(x["id"]) if x["id"] in order else 999)}
    json.dump(cat, open(cat_path, "w", encoding="utf-8"), indent=1, ensure_ascii=False)


if __name__ == "__main__":
    main()
