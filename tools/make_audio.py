# Makes the app's recordings. Runs on GitHub Actions (see .github/workflows/audio.yml).
# Prayer words: a natural Arabic neural voice. Surahs: Mishary Rashid Alafasy's recitation from everyayah.com.
import asyncio, json, os, urllib.request
import edge_tts

VOICE = os.environ.get("VOICE", "ar-SA-HamedNeural")
RATE = os.environ.get("RATE", "-10%")
d = json.load(open("audio/lines.json", encoding="utf-8"))
os.makedirs("audio/w", exist_ok=True)
os.makedirs("audio/s", exist_ok=True)

async def words():
    for w in d["words"]:
        out = f"audio/w/{w['file']}"
        await edge_tts.Communicate(w["text"], VOICE, rate=RATE).save(out)
        print("made", out, os.path.getsize(out))

def surahs():
    for x in d["surahs"]:
        out = f"audio/s/{x['file']}"
        if os.path.exists(out):
            continue
        req = urllib.request.Request(f"https://everyayah.com/data/Alafasy_128kbps/{x['file']}", headers={"User-Agent": "Mozilla/5.0"})
        with urllib.request.urlopen(req, timeout=60) as r, open(out, "wb") as f:
            f.write(r.read())
        print("got", out, os.path.getsize(out))

asyncio.run(words())
surahs()
